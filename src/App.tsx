import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ALLOWED_UNITS,
  AppMode,
  AppSection,
  EventType,
  FoodItem,
  Forecast,
  LanguageVoiceStatus,
  MealPeriod,
  MealPlan,
  MealPlanItem,
  ParsedVoiceCommand,
  PendingConfirmation,
  ProductionRecord,
  Recipe,
  Unit,
  WorkingLanguage,
} from './types/wastewise';
import { TRANSLATIONS, getFoodDisplayName } from './i18n/translations';
import {
  AppDatabaseSnapshot,
  storageLayer,
  validateProductionInput,
} from './data/storageLayer';
import { checkVoiceCapabilities } from './lib/voice';
import { computeForecast } from './lib/forecast';
import { FoodBackground } from './components/FoodBackground';
import { Header } from './components/Header';
import { ConfirmDialog } from './components/ConfirmDialog';
import { HomePage } from './pages/HomePage';
import { PrepareFoodPage } from './pages/PrepareFoodPage';
import { CookingAssistantPage } from './pages/CookingAssistantPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { WasteReportsPage } from './pages/WasteReportsPage';

export default function App() {
  const [snapshot, setSnapshot] = useState<AppDatabaseSnapshot | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<AppSection>('home');

  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [cookingTargetFoodId, setCookingTargetFoodId] = useState<string | null>(null);
  const [cookingTargetServings, setCookingTargetServings] = useState<number | null>(null);
  const [voicePlanDraft, setVoicePlanDraft] = useState<{
    foodItemId: string;
    quantity: number;
    unit: Unit;
    date: string;
    mealPeriod: MealPeriod;
  } | null>(null);

  const [serverTtsConfigured, setServerTtsConfigured] = useState(false);
  const [voiceCapabilities, setVoiceCapabilities] = useState<
    Record<WorkingLanguage, LanguageVoiceStatus>
  >(() => checkVoiceCapabilities(false));

  useEffect(() => {
    let mounted = true;
    let ttsReady = false;

    storageLayer
      .loadAll()
      .then((data) => {
        if (mounted) setSnapshot(data);
      })
      .catch(() => {
        if (mounted) setLoadError('Unable to load persistent kitchen storage.');
      });

    const refreshVoices = () => {
      if (mounted) setVoiceCapabilities(checkVoiceCapabilities(ttsReady));
    };

    fetch('/api/health')
      .then((r) => r.json())
      .then((h: { ttsConfigured?: boolean }) => {
        if (!mounted) return;
        ttsReady = Boolean(h?.ttsConfigured);
        setServerTtsConfigured(ttsReady);
        refreshVoices();
      })
      .catch(() => {
        refreshVoices();
      });

    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    }

    return () => {
      mounted = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
      }
    };
  }, []);

  const persistSnapshot = useCallback(async (next: AppDatabaseSnapshot) => {
    await storageLayer.saveAll(next);
    setSnapshot(next);
  }, []);

  const language: WorkingLanguage = snapshot?.language ?? 'en';
  const t = TRANSLATIONS[language];
  const activeMode: AppMode = snapshot?.activeMode ?? 'real';

  const hasDemoData = useMemo(() => {
    if (!snapshot) return false;
    return (
      snapshot.productionRecords.some((r) => r.is_demo) ||
      snapshot.mealPlans.some((p) => p.is_demo)
    );
  }, [snapshot]);

  const handleSelectLanguage = async (lang: WorkingLanguage) => {
    if (!snapshot) return;
    const next = await storageLayer.setLanguage(lang);
    setSnapshot(next);
  };

  const handleSwitchMode = async (mode: AppMode) => {
    if (!snapshot) return;
    const next = await storageLayer.setMode(mode);
    setSnapshot(next);
  };

  const handleLoadDemo = async () => {
    const next = await storageLayer.loadDemoSandbox();
    setSnapshot(next);
  };

  const handleClearDemo = () => {
    setPendingConfirm({
      title: t.common.clearDemoData,
      summary:
        language === 'ta'
          ? 'மாதிரித் தரவுகள் மட்டும் அழிக்கப்படும். உங்கள் உண்மையான சமையலறைப் பதிவுகள் பாதுகாப்பாக இருக்கும்.'
          : language === 'hi'
          ? 'केवल डेमो डेटा हटाया जाएगा। आपके वास्तविक रसोई रिकॉर्ड सुरक्षित रहेंगे।'
          : 'Only demo sandbox records will be removed. Your real kitchen records remain untouched.',
      variant: 'danger',
      confirmLabel: t.common.clearDemoData,
      onConfirm: async () => {
        const next = await storageLayer.clearDemoData();
        setSnapshot(next);
      },
    });
  };

  const handleSaveMealPlan = async (data: {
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
  }) => {
    if (!snapshot) return;
    const isDemo = snapshot.activeMode === 'demo';
    const planId = `plan_${Date.now()}`;
    const newPlan: MealPlan = {
      id: planId,
      date: data.date,
      mealPeriod: data.mealPeriod,
      eventType: data.eventType,
      eventFactor: data.eventFactor,
      createdBy: snapshot.user.name,
      createdAt: new Date().toISOString(),
      is_demo: isDemo,
    };

    const newItems: MealPlanItem[] = data.items.map((item, idx) => ({
      id: `pi_${Date.now()}_${idx}`,
      planId,
      foodItemId: item.foodItemId,
      manualQuantity: item.manualQuantity,
      suggestedQuantity: item.suggestedQuantity,
      unit: item.unit,
      is_demo: isDemo,
    }));

    const newForecasts: Forecast[] = data.items.map((item) => item.forecast);

    await persistSnapshot({
      ...snapshot,
      mealPlans: [newPlan, ...snapshot.mealPlans],
      mealPlanItems: [...newItems, ...snapshot.mealPlanItems],
      forecasts: [...newForecasts, ...snapshot.forecasts],
    });
  };

  const handleSaveFood = async (foodData: Omit<FoodItem, 'id'>, existingId?: string) => {
    if (!snapshot) return;
    if (existingId) {
      const updatedFoods = snapshot.foods.map((f) =>
        f.id === existingId ? { ...f, ...foodData } : f
      );
      await persistSnapshot({ ...snapshot, foods: updatedFoods });
    } else {
      const newFood: FoodItem = {
        ...foodData,
        id: `food_custom_${Date.now()}`,
      };
      await persistSnapshot({ ...snapshot, foods: [newFood, ...snapshot.foods] });
    }
  };

  const handleDeleteFood = async (foodId: string) => {
    if (!snapshot) return;
    await persistSnapshot({
      ...snapshot,
      foods: snapshot.foods.filter((f) => f.id !== foodId),
    });
  };

  const handleSaveProductionRecord = async (
    data: Omit<ProductionRecord, 'id' | 'recordedAt' | 'is_demo'>,
    existingId?: string
  ) => {
    if (!snapshot) return;
    const isDemo = snapshot.activeMode === 'demo';

    if (existingId) {
      const updatedRecords = snapshot.productionRecords.map((r) =>
        r.id === existingId
          ? {
              ...r,
              ...data,
              recordedAt: new Date().toISOString(),
            }
          : r
      );
      await persistSnapshot({ ...snapshot, productionRecords: updatedRecords });
    } else {
      const newRec: ProductionRecord = {
        ...data,
        id: `rec_${Date.now()}`,
        recordedAt: new Date().toISOString(),
        is_demo: isDemo,
      };
      // Also attach actualQuantity to any matching forecast
      const updatedForecasts = snapshot.forecasts.map((f) =>
        f.is_demo === isDemo &&
        f.targetDate === data.date &&
        f.mealPeriod === data.mealPeriod &&
        f.foodItemId === data.foodItemId
          ? { ...f, actualQuantity: data.consumed }
          : f
      );

      await persistSnapshot({
        ...snapshot,
        productionRecords: [newRec, ...snapshot.productionRecords],
        forecasts: updatedForecasts,
      });
    }
  };

  const handleDeleteProductionRecord = async (id: string) => {
    if (!snapshot) return;
    await persistSnapshot({
      ...snapshot,
      productionRecords: snapshot.productionRecords.filter((r) => r.id !== id),
    });
  };

  const handleSaveRecipe = async (recipeData: Omit<Recipe, 'id'>, existingId?: string) => {
    if (!snapshot) return;
    if (existingId) {
      const updated = snapshot.recipes.map((r) =>
        r.id === existingId ? { ...r, ...recipeData } : r
      );
      await persistSnapshot({ ...snapshot, recipes: updated });
    } else {
      const newId = `rec_${Date.now()}`;
      const newRecipe: Recipe = {
        ...recipeData,
        id: newId,
        ingredients: recipeData.ingredients.map((ing) => ({ ...ing, recipeId: newId })),
      };
      await persistSnapshot({ ...snapshot, recipes: [newRecipe, ...snapshot.recipes] });
    }
  };

  const handleDeleteRecipe = async (recipeId: string) => {
    if (!snapshot) return;
    await persistSnapshot({
      ...snapshot,
      recipes: snapshot.recipes.filter((r) => r.id !== recipeId),
    });
  };

  // Voice Command Execution (called strictly AFTER user confirms)
  const handleExecuteVoiceCommand = async (cmd: ParsedVoiceCommand): Promise<string> => {
    if (!snapshot) throw new Error('Storage not ready.');
    const isDemo = snapshot.activeMode === 'demo';
    const todayStr = new Date().toISOString().slice(0, 10);

    const resolveFood = (): FoodItem => {
      if (cmd.matchedFoodId) {
        const byId = snapshot.foods.find((f) => f.id === cmd.matchedFoodId);
        if (byId) return byId;
      }
      const q = (cmd.foodName || '').trim().toLowerCase();
      const matched = snapshot.foods.find(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          q.includes(f.name.toLowerCase()) ||
          getFoodDisplayName(f, language).toLowerCase().includes(q)
      );
      return matched ?? snapshot.foods[0];
    };

    const resolveUnit = (fallback: Unit): Unit => {
      if (cmd.unit && ALLOWED_UNITS.includes(cmd.unit as Unit)) {
        return cmd.unit as Unit;
      }
      return fallback;
    };

    const resolvePeriod = (): MealPeriod => {
      if (
        cmd.mealPeriod === 'breakfast' ||
        cmd.mealPeriod === 'lunch' ||
        cmd.mealPeriod === 'dinner' ||
        cmd.mealPeriod === 'snacks'
      ) {
        return cmd.mealPeriod;
      }
      return 'lunch';
    };

    if (cmd.intent === 'query_waste') {
      const targetDate = cmd.date && /^\d{4}-\d{2}-\d{2}$/.test(cmd.date) ? cmd.date : todayStr;
      const dayRecords = snapshot.productionRecords.filter(
        (r) => r.is_demo === isDemo && r.date === targetDate
      );
      if (cmd.openReports) {
        setActiveSection('reports');
      }
      if (dayRecords.length === 0) {
        if (language === 'ta') return `${targetDate} தேதிக்கான பதிவுகள் எதுவும் இல்லை.`;
        if (language === 'hi') return `${targetDate} के लिए कोई रिकॉर्ड सहेजा नहीं गया है।`;
        return `No production or waste records saved for ${targetDate}.`;
      }
      const prep = dayRecords.reduce((a, b) => a + b.prepared, 0);
      const disc = dayRecords.reduce((a, b) => a + b.discarded, 0);
      if (language === 'ta') {
        return `${targetDate}: தயாரித்த ${prep} அலகுகளில் ${disc} அலகுகள் வீணானது (${dayRecords.length} பதிவுகள்).`;
      }
      if (language === 'hi') {
        return `${targetDate}: तैयार की गई ${prep} इकाइयों में से ${disc} इकाइयाँ बर्बाद हुईं (${dayRecords.length} रिकॉर्ड)।`;
      }
      return `${targetDate}: ${disc} units discarded out of ${prep} prepared across ${dayRecords.length} record(s).`;
    }

    if (cmd.intent === 'get_recipe') {
      const food = resolveFood();
      setCookingTargetFoodId(food.id);
      if (cmd.quantity && cmd.quantity > 0) {
        setCookingTargetServings(cmd.quantity);
      }
      setActiveSection('cooking');
      return `Opened ${getFoodDisplayName(food, language)} in Cooking Assistant.`;
    }

    if (cmd.intent === 'plan_meal') {
      const food = resolveFood();
      const qty = cmd.quantity && cmd.quantity > 0 ? cmd.quantity : 100;
      const unit = resolveUnit(food.defaultUnit);
      const date = cmd.date && /^\d{4}-\d{2}-\d{2}$/.test(cmd.date) ? cmd.date : todayStr;
      const period = resolvePeriod();

      const forecast = computeForecast({
        foodItemId: food.id,
        targetDate: date,
        mealPeriod: period,
        eventFactor: 1.0,
        records: snapshot.productionRecords,
        unitLabel: t.units[unit] || unit,
        language,
        isDemo,
      });

      await handleSaveMealPlan({
        date,
        mealPeriod: period,
        eventType: 'normal',
        eventFactor: 1.0,
        items: [
          {
            foodItemId: food.id,
            manualQuantity: qty,
            suggestedQuantity: forecast.predictedQuantity,
            unit,
            forecast,
          },
        ],
      });

      setVoicePlanDraft({
        foodItemId: food.id,
        quantity: qty,
        unit,
        date,
        mealPeriod: period,
      });

      return `${t.common.savedSuccess} (${getFoodDisplayName(food, language)}: ${qty} ${
        t.units[unit] || unit
      })`;
    }

    if (cmd.intent === 'record_prepared' || cmd.intent === 'record_waste') {
      const food = resolveFood();
      const qty = cmd.quantity && cmd.quantity > 0 ? cmd.quantity : 1;
      const unit = resolveUnit(food.defaultUnit);
      const date = cmd.date && /^\d{4}-\d{2}-\d{2}$/.test(cmd.date) ? cmd.date : todayStr;
      const period = resolvePeriod();

      const isDiscarded = cmd.intent === 'record_waste' || cmd.wasteField === 'discarded';

      // Look for an existing record on that date/food to update, or create a clean record
      const existing = snapshot.productionRecords.find(
        (r) => r.is_demo === isDemo && r.date === date && r.foodItemId === food.id
      );

      if (isDiscarded) {
        if (existing) {
          const check = validateProductionInput({
            prepared: existing.prepared,
            consumed: existing.consumed,
            discarded: qty,
          });
          if (!check.ok) {
            throw new Error(t.reports.validationErrorDiscarded);
          }
          await handleSaveProductionRecord(
            {
              planItemId: existing.planItemId,
              foodItemId: existing.foodItemId,
              date: existing.date,
              mealPeriod: existing.mealPeriod,
              plannedQuantity: existing.plannedQuantity,
              suggestedQuantity: existing.suggestedQuantity,
              prepared: existing.prepared,
              consumed: existing.consumed,
              discarded: qty,
              unit: existing.unit,
            },
            existing.id
          );
        } else {
          // When logging discarded standalone without prior prepared record, prepared=qty, consumed=0, leftover=qty
          await handleSaveProductionRecord({
            planItemId: null,
            foodItemId: food.id,
            date,
            mealPeriod: period,
            plannedQuantity: qty,
            suggestedQuantity: null,
            prepared: qty,
            consumed: 0,
            discarded: qty,
            unit,
          });
        }
      } else {
        await handleSaveProductionRecord({
          planItemId: null,
          foodItemId: food.id,
          date,
          mealPeriod: period,
          plannedQuantity: qty,
          suggestedQuantity: null,
          prepared: qty,
          consumed: qty,
          discarded: 0,
          unit,
        });
      }

      return `${t.common.savedSuccess} (${getFoodDisplayName(food, language)}: ${qty} ${
        t.units[unit] || unit
      })`;
    }

    return cmd.confirmationSummary || 'Done.';
  };

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-semibold text-red-700">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="space-y-2 text-center">
          <p className="font-display text-lg font-bold text-slate-900">WasteWise AI</p>
          <p className="text-sm text-slate-500">Loading kitchen records...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <FoodBackground />

      <Header
        activeSection={activeSection}
        onNavigate={setActiveSection}
        language={language}
        onSelectLanguage={handleSelectLanguage}
        activeMode={activeMode}
        hasDemoData={hasDemoData}
        onSwitchMode={handleSwitchMode}
        onClearDemoData={handleClearDemo}
        t={t}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeSection === 'home' && (
          <HomePage
            language={language}
            t={t}
            activeMode={activeMode}
            foods={snapshot.foods}
            mealPlans={snapshot.mealPlans}
            mealPlanItems={snapshot.mealPlanItems}
            productionRecords={snapshot.productionRecords}
            voiceStatus={voiceCapabilities[language]}
            serverTtsConfigured={serverTtsConfigured}
            onNavigate={setActiveSection}
            onLoadDemo={handleLoadDemo}
            onExecuteVoiceCommand={handleExecuteVoiceCommand}
          />
        )}

        {activeSection === 'prepare' && (
          <PrepareFoodPage
            language={language}
            t={t}
            activeMode={activeMode}
            foods={snapshot.foods}
            recipes={snapshot.recipes}
            mealPlans={snapshot.mealPlans}
            mealPlanItems={snapshot.mealPlanItems}
            productionRecords={snapshot.productionRecords}
            onRequestConfirm={setPendingConfirm}
            onSaveMealPlan={handleSaveMealPlan}
            onSaveFood={handleSaveFood}
            onDeleteFood={handleDeleteFood}
            onRecordProduction={handleSaveProductionRecord}
            onOpenInCooking={(foodItemId, desiredServings) => {
              setCookingTargetFoodId(foodItemId);
              setCookingTargetServings(desiredServings);
              setActiveSection('cooking');
            }}
            draftFromVoice={voicePlanDraft}
            onClearVoiceDraft={() => setVoicePlanDraft(null)}
          />
        )}

        {activeSection === 'cooking' && (
          <CookingAssistantPage
            language={language}
            t={t}
            foods={snapshot.foods}
            recipes={snapshot.recipes}
            voiceStatus={voiceCapabilities[language]}
            serverTtsConfigured={serverTtsConfigured}
            initialRecipeFoodId={cookingTargetFoodId}
            initialDesiredServings={cookingTargetServings}
            onRequestConfirm={setPendingConfirm}
            onSaveRecipe={handleSaveRecipe}
            onDeleteRecipe={handleDeleteRecipe}
          />
        )}

        {activeSection === 'voice' && (
          <VoiceAssistantPage
            language={language}
            t={t}
            foods={snapshot.foods}
            capabilities={voiceCapabilities}
            serverTtsConfigured={serverTtsConfigured}
            onExecuteCommand={handleExecuteVoiceCommand}
          />
        )}

        {activeSection === 'reports' && (
          <WasteReportsPage
            language={language}
            t={t}
            activeMode={activeMode}
            foods={snapshot.foods}
            productionRecords={snapshot.productionRecords}
            forecasts={snapshot.forecasts}
            onRequestConfirm={setPendingConfirm}
            onSaveProductionRecord={handleSaveProductionRecord}
            onDeleteProductionRecord={handleDeleteProductionRecord}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200/80 bg-white/70 px-4 py-6 text-center text-xs text-slate-500 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
          <span className="font-semibold text-slate-700">
            {t.brandName} · {t.tagline}
          </span>
          <span>FAO Reference: ~1/3 of global food produced is lost or wasted</span>
        </div>
      </footer>

      <ConfirmDialog
        pending={
          pendingConfirm
            ? {
                ...pendingConfirm,
                onConfirm: async () => {
                  setConfirmBusy(true);
                  try {
                    await pendingConfirm.onConfirm();
                    setPendingConfirm(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                },
              }
            : null
        }
        defaultConfirmLabel={t.common.yesProceed}
        defaultCancelLabel={t.common.noGoBack}
        busy={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setPendingConfirm(null);
        }}
      />
    </div>
  );
}
