import React, { useMemo, useState } from 'react';
import {
  ChefHat,
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
  ClipboardCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALLOWED_UNITS,
  AppMode,
  EVENT_FACTORS,
  EventType,
  FoodItem,
  Forecast,
  MEAL_PERIODS,
  MealPeriod,
  MealPlan,
  MealPlanItem,
  PendingConfirmation,
  ProductionRecord,
  REGIONS,
  Recipe,
  Region,
  Unit,
  WorkingLanguage,
} from '../types/wastewise';
import { TranslationDictionary, getFoodDisplayName } from '../i18n/translations';
import { computeForecast } from '../lib/forecast';
import {
  validateDateString,
  validatePositiveNumber,
  validateProductionInput,
} from '../data/storageLayer';

interface DraftPlanRow {
  tempId: string;
  foodItemId: string;
  manualQuantity: string;
  unit: Unit;
}

interface PrepareFoodPageProps {
  language: WorkingLanguage;
  t: TranslationDictionary;
  activeMode: AppMode;
  foods: FoodItem[];
  recipes: Recipe[];
  mealPlans: MealPlan[];
  mealPlanItems: MealPlanItem[];
  productionRecords: ProductionRecord[];
  onRequestConfirm: (pending: PendingConfirmation) => void;
  onSaveMealPlan: (data: {
    date: string;
    mealPeriod: MealPeriod;
    eventType: EventType;
    eventFactor: number;
    items: Array<{
      foodItemId: string;
      manualQuantity: number;
      suggestedQuantity: number | null;
      unit: Unit;
      forecast: Forecast;
    }>;
  }) => Promise<void>;
  onSaveFood: (food: Omit<FoodItem, 'id'>, existingId?: string) => Promise<void>;
  onDeleteFood: (foodId: string) => Promise<void>;
  onRecordProduction: (record: Omit<ProductionRecord, 'id' | 'recordedAt' | 'is_demo'>) => Promise<void>;
  onOpenInCooking: (foodItemId: string, desiredServings: number) => void;
  draftFromVoice?: {
    foodItemId: string;
    quantity: number;
    unit: Unit;
    date: string;
    mealPeriod: MealPeriod;
  } | null;
  onClearVoiceDraft?: () => void;
}

export const PrepareFoodPage: React.FC<PrepareFoodPageProps> = ({
  language,
  t,
  activeMode,
  foods,
  recipes,
  mealPlans,
  mealPlanItems,
  productionRecords,
  onRequestConfirm,
  onSaveMealPlan,
  onSaveFood,
  onDeleteFood,
  onRecordProduction,
  onOpenInCooking,
  draftFromVoice,
  onClearVoiceDraft,
}) => {
  const isDemo = activeMode === 'demo';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [targetDate, setTargetDate] = useState(draftFromVoice?.date || todayStr);
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>(
    draftFromVoice?.mealPeriod || 'lunch'
  );
  const [eventType, setEventType] = useState<EventType>('normal');
  const [customFactor, setCustomFactor] = useState<string>('1.0');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<Region | 'ALL'>('ALL');

  const [draftItems, setDraftItems] = useState<DraftPlanRow[]>(() =>
    draftFromVoice
      ? [
          {
            tempId: `row_${Date.now()}`,
            foodItemId: draftFromVoice.foodItemId,
            manualQuantity: String(draftFromVoice.quantity),
            unit: draftFromVoice.unit,
          },
        ]
      : []
  );

  // Food Manager Modal State
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingFoodId, setEditingFoodId] = useState<string | null>(null);
  const [foodNameInput, setFoodNameInput] = useState('');
  const [foodRegionInput, setFoodRegionInput] = useState<Region>('Tamil Nadu');
  const [foodUnitInput, setFoodUnitInput] = useState<Unit>('plates');
  const [foodCostInput, setFoodCostInput] = useState('');
  const [foodFormError, setFoodFormError] = useState<string | null>(null);

  // Waste Loop Inline Logger Modal
  const [loggingItem, setLoggingItem] = useState<{
    plan: MealPlan;
    item: MealPlanItem;
    food: FoodItem | undefined;
  } | null>(null);
  const [logPrepared, setLogPrepared] = useState('');
  const [logConsumed, setLogConsumed] = useState('');
  const [logDiscarded, setLogDiscarded] = useState('0');
  const [logError, setLogError] = useState<string | null>(null);

  const [planError, setPlanError] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const effectiveFactor = useMemo(() => {
    if (eventType === 'custom') {
      const parsed = Number(customFactor);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 1.0;
    }
    return EVENT_FACTORS[eventType];
  }, [eventType, customFactor]);

  const foodMap = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);
  const recipeByFoodMap = useMemo(() => {
    const m = new Map<string, Recipe>();
    recipes.forEach((r) => {
      if (!m.has(r.foodItemId)) m.set(r.foodItemId, r);
    });
    return m;
  }, [recipes]);

  const filteredFoodsByRegion = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const grouped = new Map<Region, FoodItem[]>();
    REGIONS.forEach((reg) => grouped.set(reg, []));

    foods.forEach((f) => {
      if (selectedRegion !== 'ALL' && f.region !== selectedRegion) return;
      const localized = getFoodDisplayName(f, language).toLowerCase();
      if (q && !f.name.toLowerCase().includes(q) && !localized.includes(q)) return;
      const arr = grouped.get(f.region) ?? [];
      arr.push(f);
      grouped.set(f.region, arr);
    });

    return Array.from(grouped.entries()).filter(([, list]) => list.length > 0);
  }, [foods, selectedRegion, searchQuery, language]);

  const handleAddDishToDraft = (food: FoodItem) => {
    setPlanError(null);
    if (draftItems.some((r) => r.foodItemId === food.id)) return;
    setDraftItems((prev) => [
      ...prev,
      {
        tempId: `row_${Date.now()}_${food.id}`,
        foodItemId: food.id,
        manualQuantity: '100',
        unit: food.defaultUnit,
      },
    ]);
  };

  const handleSavePlanClick = () => {
    setPlanError(null);
    if (!validateDateString(targetDate)) {
      setPlanError('Please enter a valid target date (2020–2035).');
      return;
    }
    if (draftItems.length === 0) {
      setPlanError(t.prepare.noDishesPlanned);
      return;
    }

    const preparedRows: Array<{
      foodItemId: string;
      manualQuantity: number;
      suggestedQuantity: number | null;
      unit: Unit;
      forecast: Forecast;
    }> = [];

    for (const row of draftItems) {
      const qty = validatePositiveNumber(row.manualQuantity);
      if (qty === null) {
        const food = foodMap.get(row.foodItemId);
        setPlanError(
          `Please enter a positive quantity for ${
            food ? getFoodDisplayName(food, language) : row.foodItemId
          }.`
        );
        return;
      }
      const forecast = computeForecast({
        foodItemId: row.foodItemId,
        targetDate,
        mealPeriod,
        eventFactor: effectiveFactor,
        records: productionRecords,
        unitLabel: t.units[row.unit] || row.unit,
        language,
        isDemo,
      });
      preparedRows.push({
        foodItemId: row.foodItemId,
        manualQuantity: qty,
        suggestedQuantity: forecast.predictedQuantity,
        unit: row.unit,
        forecast,
      });
    }

    const summaryLines = preparedRows.map((r) => {
      const food = foodMap.get(r.foodItemId);
      const name = food ? getFoodDisplayName(food, language) : r.foodItemId;
      return `• ${name}: ${r.manualQuantity} ${t.units[r.unit] || r.unit}`;
    });

    onRequestConfirm({
      title: t.prepare.saveMealPlan,
      summary: `${targetDate} · ${t.mealPeriods[mealPeriod]} (E=${effectiveFactor})\n${summaryLines.join('\n')}`,
      onConfirm: async () => {
        await onSaveMealPlan({
          date: targetDate,
          mealPeriod,
          eventType,
          eventFactor: effectiveFactor,
          items: preparedRows,
        });
        setDraftItems([]);
        onClearVoiceDraft?.();
        setStatusToast(t.common.savedSuccess);
      },
    });
  };

  const openAddFoodModal = () => {
    setEditingFoodId(null);
    setFoodNameInput('');
    setFoodRegionInput('Tamil Nadu');
    setFoodUnitInput('plates');
    setFoodCostInput('');
    setFoodFormError(null);
    setFoodModalOpen(true);
  };

  const openEditFoodModal = (food: FoodItem) => {
    setEditingFoodId(food.id);
    setFoodNameInput(food.name);
    setFoodRegionInput(food.region);
    setFoodUnitInput(food.defaultUnit);
    setFoodCostInput(food.costPerUnit ? String(food.costPerUnit) : '');
    setFoodFormError(null);
    setFoodModalOpen(true);
  };

  const handleSaveFoodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFoodFormError(null);
    const trimmed = foodNameInput.trim();
    if (trimmed.length < 2) {
      setFoodFormError('Food name must be at least 2 characters.');
      return;
    }
    let costPerUnit: number | undefined;
    if (foodCostInput.trim() !== '') {
      const parsedCost = validatePositiveNumber(foodCostInput);
      if (parsedCost === null) {
        setFoodFormError('Cost per unit must be a positive number.');
        return;
      }
      costPerUnit = parsedCost;
    }

    const existing = editingFoodId ? foodMap.get(editingFoodId) : undefined;
    onRequestConfirm({
      title: editingFoodId ? t.common.edit : t.prepare.addCustomFood,
      summary: `${trimmed} (${t.regions[foodRegionInput]}, ${t.units[foodUnitInput]})${
        costPerUnit ? ` · ₹${costPerUnit}/${t.units[foodUnitInput]}` : ''
      }`,
      onConfirm: async () => {
        await onSaveFood(
          {
            name: trimmed,
            nameTa: existing?.nameTa,
            nameHi: existing?.nameHi,
            region: foodRegionInput,
            defaultUnit: foodUnitInput,
            isCustom: existing ? existing.isCustom : true,
            costPerUnit,
          },
          editingFoodId ?? undefined
        );
        setFoodModalOpen(false);
        setStatusToast(t.common.savedSuccess);
      },
    });
  };

  const handleDeleteFoodClick = (food: FoodItem) => {
    onRequestConfirm({
      title: t.common.delete,
      summary: `${getFoodDisplayName(food, language)} (${t.regions[food.region]})`,
      variant: 'danger',
      confirmLabel: t.common.delete,
      onConfirm: async () => {
        await onDeleteFood(food.id);
        setDraftItems((prev) => prev.filter((r) => r.foodItemId !== food.id));
        setStatusToast(t.common.deletedSuccess);
      },
    });
  };

  const openLogModal = (plan: MealPlan, item: MealPlanItem) => {
    const food = foodMap.get(item.foodItemId);
    setLoggingItem({ plan, item, food });
    setLogPrepared(String(item.manualQuantity));
    setLogConsumed(String(item.manualQuantity));
    setLogDiscarded('0');
    setLogError(null);
  };

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggingItem) return;
    setLogError(null);

    const prepared = Number(logPrepared);
    const consumed = Number(logConsumed);
    const discarded = Number(logDiscarded);

    const check = validateProductionInput({ prepared, consumed, discarded });
    if (!check.ok) {
      if (check.reason === 'consumed_gt_prepared') {
        setLogError(t.reports.validationErrorConsumed);
      } else if (check.reason === 'discarded_gt_leftover') {
        setLogError(t.reports.validationErrorDiscarded);
      } else {
        setLogError('Please enter valid positive/non-negative numbers.');
      }
      return;
    }

    const leftover = prepared - consumed;
    const foodName = loggingItem.food
      ? getFoodDisplayName(loggingItem.food, language)
      : loggingItem.item.foodItemId;

    onRequestConfirm({
      title: t.prepare.recordProductionTitle,
      summary: `${foodName} (${loggingItem.plan.date} · ${t.mealPeriods[loggingItem.plan.mealPeriod]})\n${t.home.prepared}: ${prepared} ${loggingItem.item.unit}\n${t.home.consumed}: ${consumed} ${loggingItem.item.unit}\n${t.home.leftover}: ${leftover} ${loggingItem.item.unit}\n${t.home.discarded}: ${discarded} ${loggingItem.item.unit}`,
      onConfirm: async () => {
        await onRecordProduction({
          planItemId: loggingItem.item.id,
          foodItemId: loggingItem.item.foodItemId,
          date: loggingItem.plan.date,
          mealPeriod: loggingItem.plan.mealPeriod,
          plannedQuantity: loggingItem.item.manualQuantity,
          suggestedQuantity: loggingItem.item.suggestedQuantity,
          prepared,
          consumed,
          discarded,
          unit: loggingItem.item.unit,
        });
        setLoggingItem(null);
        setStatusToast(t.common.savedSuccess);
      },
    });
  };

  const scopedPlans = useMemo(
    () =>
      mealPlans
        .filter((p) => p.is_demo === isDemo)
        .sort((a, b) => (a.date > b.date ? -1 : a.createdAt > b.createdAt ? -1 : 1)),
    [mealPlans, isDemo]
  );

  const itemsByPlan = useMemo(() => {
    const map = new Map<string, MealPlanItem[]>();
    mealPlanItems
      .filter((i) => i.is_demo === isDemo)
      .forEach((item) => {
        const list = map.get(item.planId) ?? [];
        list.push(item);
        map.set(item.planId, list);
      });
    return map;
  }, [mealPlanItems, isDemo]);

  const recordedByPlanItem = useMemo(() => {
    const map = new Map<string, ProductionRecord>();
    productionRecords
      .filter((r) => r.is_demo === isDemo && r.planItemId)
      .forEach((r) => map.set(r.planItemId!, r));
    return map;
  }, [productionRecords, isDemo]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t.prepare.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.prepare.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openAddFoodModal}
          className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
        >
          <Plus className="h-4 w-4 text-emerald-600" />
          <span>{t.prepare.manageFoods}</span>
        </button>
      </header>

      {statusToast && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-700" />
            {statusToast}
          </span>
          <button
            type="button"
            onClick={() => setStatusToast(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Split: Regional Dish Selector + Meal Plan Builder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Searchable Regional Dish Selector */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">{t.prepare.foodSelectorTitle}</h2>

          <div className="mt-3 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.prepare.searchFoodsPlaceholder}
                className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              aria-label={t.prepare.region}
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value as Region | 'ALL')}
              className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">{t.prepare.allRegions}</option>
              {REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  {t.regions[reg]}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 max-h-[460px] space-y-4 overflow-y-auto pr-1">
            {filteredFoodsByRegion.map(([region, list]) => (
              <div key={region}>
                <h3 className="text-xs font-bold tracking-wide text-slate-500">
                  {t.regions[region]}
                </h3>
                <div className="mt-1.5 space-y-1.5">
                  {list.map((food) => {
                    const alreadyAdded = draftItems.some((d) => d.foodItemId === food.id);
                    return (
                      <div
                        key={food.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 hover:border-emerald-200 hover:bg-emerald-50/30"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {getFoodDisplayName(food, language)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {t.units[food.defaultUnit]}
                            {food.costPerUnit ? ` · ₹${food.costPerUnit}` : ''}
                            {food.isCustom ? ` · ${t.prepare.customTag}` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditFoodModal(food)}
                            aria-label={`Edit ${food.name}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFoodClick(food)}
                            aria-label={`Delete ${food.name}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={alreadyAdded}
                            onClick={() => handleAddDishToDraft(food)}
                            className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                              alreadyAdded
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {alreadyAdded ? t.prepare.added : t.prepare.addToPlan}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Meal Plan Builder & Transparent Forecast */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">{t.prepare.planDetails}</h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="plan-date" className="block text-xs font-semibold text-slate-600">
                {t.prepare.date}
              </label>
              <input
                id="plan-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="plan-period" className="block text-xs font-semibold text-slate-600">
                {t.prepare.mealPeriod}
              </label>
              <select
                id="plan-period"
                value={mealPeriod}
                onChange={(e) => setMealPeriod(e.target.value as MealPeriod)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {MEAL_PERIODS.map((p) => (
                  <option key={p} value={p}>
                    {t.mealPeriods[p]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="plan-event" className="block text-xs font-semibold text-slate-600">
                {t.prepare.eventFactor}
              </label>
              <select
                id="plan-event"
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                <option value="normal">{t.events.normal}</option>
                <option value="exam">{t.events.exam}</option>
                <option value="holiday">{t.events.holiday}</option>
                <option value="rain">{t.events.rain}</option>
                <option value="festival">{t.events.festival}</option>
                <option value="custom">{t.events.custom}</option>
              </select>
              {eventType === 'custom' && (
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="5"
                  value={customFactor}
                  onChange={(e) => setCustomFactor(e.target.value)}
                  aria-label={t.prepare.factorMultiplier}
                  className="mt-1.5 min-h-[36px] w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                />
              )}
            </div>
          </div>

          {/* Draft Dishes */}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-bold text-slate-900">{t.prepare.plannedDishes}</h3>

            {draftItems.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-500">
                {t.prepare.noDishesPlanned}
              </p>
            ) : (
              <div className="mt-3 space-y-4">
                {draftItems.map((row) => {
                  const food = foodMap.get(row.foodItemId);
                  if (!food) return null;
                  const forecast = computeForecast({
                    foodItemId: row.foodItemId,
                    targetDate,
                    mealPeriod,
                    eventFactor: effectiveFactor,
                    records: productionRecords,
                    unitLabel: t.units[row.unit] || row.unit,
                    language,
                    isDemo,
                  });

                  const recipe = recipeByFoodMap.get(row.foodItemId);
                  const desiredNum = Number(row.manualQuantity) > 0 ? Number(row.manualQuantity) : 0;

                  return (
                    <div
                      key={row.tempId}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            {getFoodDisplayName(food, language)}
                          </h4>
                          <p className="text-xs text-slate-500">{t.regions[food.region]}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftItems((prev) =>
                              prev.filter((d) => d.tempId !== row.tempId)
                            )
                          }
                          aria-label={t.common.delete}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Manual vs AI Suggestion (Strictly Separate) */}
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <label className="block text-xs font-semibold text-slate-600">
                            {t.prepare.manualQuantity}
                          </label>
                          <div className="mt-1.5 flex gap-2">
                            <input
                              type="number"
                              min="1"
                              step="any"
                              value={row.manualQuantity}
                              onChange={(e) =>
                                setDraftItems((prev) =>
                                  prev.map((d) =>
                                    d.tempId === row.tempId
                                      ? { ...d, manualQuantity: e.target.value }
                                      : d
                                  )
                                )
                              }
                              className="font-mono min-h-[38px] w-full rounded-lg border border-slate-300 px-2.5 py-1 text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-500 focus:outline-none"
                            />
                            <select
                              value={row.unit}
                              onChange={(e) =>
                                setDraftItems((prev) =>
                                  prev.map((d) =>
                                    d.tempId === row.tempId
                                      ? { ...d, unit: e.target.value as Unit }
                                      : d
                                  )
                                )
                              }
                              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800"
                            >
                              {ALLOWED_UNITS.map((u) => (
                                <option key={u} value={u}>
                                  {t.units[u]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-900">
                              <Sparkles className="h-3.5 w-3.5" />
                              {t.prepare.aiSuggested}
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-800">
                              {t.confidence[forecast.confidence]}
                            </span>
                          </div>

                          {forecast.isColdStart ? (
                            <p className="mt-1.5 text-xs font-medium text-amber-800">
                              {forecast.explanation}
                            </p>
                          ) : (
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              <div>
                                <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                                  {forecast.predictedQuantity} {t.units[row.unit]}
                                </p>
                                <p className="text-[11px] text-slate-600">{forecast.explanation}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftItems((prev) =>
                                    prev.map((d) =>
                                      d.tempId === row.tempId
                                        ? {
                                            ...d,
                                            manualQuantity: String(forecast.predictedQuantity),
                                          }
                                        : d
                                    )
                                  )
                                }
                                className="shrink-0 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                              >
                                {t.prepare.useSuggestion}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Scaled Recipe Preview */}
                      {recipe && desiredNum > 0 && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3 text-xs">
                          <div className="text-slate-700">
                            <span className="font-semibold">{t.prepare.ingredientPreview}: </span>
                            {recipe.ingredients
                              .filter((ing) => ing.weightType === 'raw')
                              .slice(0, 3)
                              .map((ing) => {
                                const scaled = Number(
                                  (
                                    (ing.standardQuantity * desiredNum) /
                                    recipe.standardServings
                                  ).toFixed(2)
                                );
                                return `${getFoodDisplayName(ing, language)}: ${scaled} ${
                                  t.units[ing.unit] || ing.unit
                                }`;
                              })
                              .join(' · ')}
                            {' · '}
                            <span className="font-semibold text-slate-900">
                              {t.prepare.batchesNeeded}:{' '}
                              {Math.ceil(desiredNum / Math.max(1, recipe.equipmentCapacity))}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenInCooking(food.id, desiredNum)}
                            className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                          >
                            <ChefHat className="h-3.5 w-3.5" />
                            <span>{t.nav.cooking}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {planError && (
              <p role="alert" className="mt-3 text-xs font-medium text-red-600">
                {planError}
              </p>
            )}

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleSavePlanClick}
                disabled={draftItems.length === 0}
                className="flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>{t.prepare.saveMealPlan}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Saved Meal Plans & Waste Loop Recording */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">{t.prepare.savedPlansTitle}</h2>
        {scopedPlans.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t.prepare.noSavedPlans}</p>
        ) : (
          <div className="mt-4 space-y-4">
            {scopedPlans.slice(0, 10).map((plan) => {
              const items = itemsByPlan.get(plan.id) ?? [];
              return (
                <div
                  key={plan.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 text-xs">
                    <span className="font-bold text-slate-900">
                      {plan.date} · {t.mealPeriods[plan.mealPeriod]}
                    </span>
                    <span className="text-slate-500">
                      E = {plan.eventFactor} · {plan.createdBy}
                    </span>
                  </div>
                  <div className="mt-3 divide-y divide-slate-200/70">
                    {items.map((item) => {
                      const food = foodMap.get(item.foodItemId);
                      const logged = recordedByPlanItem.get(item.id);
                      return (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {food ? getFoodDisplayName(food, language) : item.foodItemId}
                            </p>
                            <div className="font-mono mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                              <span>
                                {t.prepare.manualQuantity.split(' ')[0]}: {item.manualQuantity}{' '}
                                {t.units[item.unit]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {t.prepare.aiSuggested.split(' ')[0]}:{' '}
                                {item.suggestedQuantity !== null
                                  ? `${item.suggestedQuantity} ${t.units[item.unit]}`
                                  : '—'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-slate-800">
                                {t.prepare.actualPreparedLabel}:{' '}
                                {logged ? `${logged.prepared} ${t.units[logged.unit]}` : '—'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {logged ? (
                              <span className="font-mono text-xs text-emerald-800 tabular-nums">
                                {t.home.prepared}: {logged.prepared} · {t.home.consumed}:{' '}
                                {logged.consumed} · {t.home.leftover.split(' ')[0]}:{' '}
                                {Math.max(0, logged.prepared - logged.consumed)} ·{' '}
                                {t.home.discarded.split(' ')[0]}: {logged.discarded}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openLogModal(plan, item)}
                                className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                              >
                                <ClipboardCheck className="h-3.5 w-3.5" />
                                <span>{t.prepare.recordWasteButton}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Food Add / Edit Modal */}
      {foodModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveFoodSubmit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingFoodId ? t.common.edit : t.prepare.addCustomFood}
              </h3>
              <button
                type="button"
                onClick={() => setFoodModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.prepare.foodName}
                </label>
                <input
                  type="text"
                  required
                  value={foodNameInput}
                  onChange={(e) => setFoodNameInput(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.prepare.region}
                </label>
                <select
                  value={foodRegionInput}
                  onChange={(e) => setFoodRegionInput(e.target.value as Region)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {t.regions[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.prepare.defaultUnit}
                </label>
                <select
                  value={foodUnitInput}
                  onChange={(e) => setFoodUnitInput(e.target.value as Unit)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {ALLOWED_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {t.units[u]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.prepare.costPerUnitOptional}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={foodCostInput}
                  onChange={(e) => setFoodCostInput(e.target.value)}
                  placeholder="e.g., 45"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {foodFormError && (
                <p className="text-xs font-medium text-red-600">{foodFormError}</p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFoodModalOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Waste Loop Logger Modal */}
      {loggingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleLogSubmit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {t.prepare.recordProductionTitle}
              </h3>
              <button
                type="button"
                onClick={() => setLoggingItem(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-1 text-xs text-slate-600">
              {loggingItem.food
                ? getFoodDisplayName(loggingItem.food, language)
                : loggingItem.item.foodItemId}{' '}
              · {loggingItem.plan.date} · {t.mealPeriods[loggingItem.plan.mealPeriod]} (
              {t.units[loggingItem.item.unit]})
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.home.prepared} ({t.units[loggingItem.item.unit]})
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={logPrepared}
                  onChange={(e) => setLogPrepared(e.target.value)}
                  className="font-mono mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.home.consumed} ({t.units[loggingItem.item.unit]})
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={logConsumed}
                  onChange={(e) => setLogConsumed(e.target.value)}
                  className="font-mono mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-xl bg-amber-50/70 p-3 text-xs text-amber-950">
                <span className="font-semibold">{t.home.leftover}: </span>
                <span className="font-mono font-bold tabular-nums">
                  {Math.max(0, (Number(logPrepared) || 0) - (Number(logConsumed) || 0))}{' '}
                  {t.units[loggingItem.item.unit]}
                </span>
                <p className="mt-0.5 text-[11px] text-amber-800">{t.reports.leftoverFormulaNote}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.home.discarded} ({t.units[loggingItem.item.unit]})
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={logDiscarded}
                  onChange={(e) => setLogDiscarded(e.target.value)}
                  className="font-mono mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {logError && <p className="text-xs font-medium text-red-600">{logError}</p>}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLoggingItem(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
