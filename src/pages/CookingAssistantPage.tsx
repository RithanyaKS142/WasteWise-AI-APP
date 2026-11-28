import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Edit3,
  Languages,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALLOWED_UNITS,
  FoodItem,
  LanguageVoiceStatus,
  PendingConfirmation,
  Recipe,
  RecipeIngredient,
  Unit,
  WorkingLanguage,
} from '../types/wastewise';
import { TranslationDictionary, getFoodDisplayName } from '../i18n/translations';
import {
  pauseActiveSpeech,
  resumeActiveSpeech,
  speakTextWithFallback,
  stopAllSpeech,
} from '../lib/voice';
import { validatePositiveNumber } from '../data/storageLayer';

interface CookingAssistantPageProps {
  language: WorkingLanguage;
  t: TranslationDictionary;
  foods: FoodItem[];
  recipes: Recipe[];
  voiceStatus: LanguageVoiceStatus;
  serverTtsConfigured?: boolean;
  initialRecipeFoodId?: string | null;
  initialDesiredServings?: number | null;
  onRequestConfirm: (pending: PendingConfirmation) => void;
  onSaveRecipe: (recipe: Omit<Recipe, 'id'>, existingId?: string) => Promise<void>;
  onDeleteRecipe: (recipeId: string) => Promise<void>;
}

export const CookingAssistantPage: React.FC<CookingAssistantPageProps> = ({
  language,
  t,
  foods,
  recipes,
  voiceStatus,
  serverTtsConfigured = false,
  initialRecipeFoodId,
  initialDesiredServings,
  onRequestConfirm,
  onSaveRecipe,
  onDeleteRecipe,
}) => {
  const [search, setSearch] = useState('');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(() => {
    if (initialRecipeFoodId) {
      const matched = recipes.find((r) => r.foodItemId === initialRecipeFoodId);
      if (matched) return matched.id;
    }
    return recipes[0]?.id ?? '';
  });
  const [desiredServings, setDesiredServings] = useState<string>(() =>
    initialDesiredServings && initialDesiredServings > 0 ? String(initialDesiredServings) : '600'
  );
  const [capacityOverride, setCapacityOverride] = useState<string>('');

  // Read-Aloud Player State
  const [spokenLines, setSpokenLines] = useState<string[]>([]);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const playSessionRef = useRef<number>(0);

  // Dynamic translation & AI recipe suggestion state
  const [dynamicNotice, setDynamicNotice] = useState<string | null>(null);
  const [translatedCache, setTranslatedCache] = useState<
    Record<string, { name: string; equipment: string; ingredients: string[]; steps: string[] }>
  >({});
  const [isTranslating, setIsTranslating] = useState(false);

  const [suggestModalOpen, setSuggestModalOpen] = useState(false);
  const [suggestDishName, setSuggestDishName] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  // Create/Edit Recipe Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [edName, setEdName] = useState('');
  const [edFoodId, setEdFoodId] = useState(foods[0]?.id ?? '');
  const [edServings, setEdServings] = useState('100');
  const [edPrepMin, setEdPrepMin] = useState('20');
  const [edCookMin, setEdCookMin] = useState('30');
  const [edEquip, setEdEquip] = useState('Commercial Kettle');
  const [edCap, setEdCap] = useState('150');
  const [edCapUnit, setEdCapUnit] = useState<Unit>('plates');
  const [edStatus, setEdStatus] = useState<'verified' | 'suggested'>('verified');
  const [edIngredientsText, setEdIngredientsText] = useState(
    'Rice | 10 | kilograms | raw\nOil | 1 | litres | raw'
  );
  const [edStepsText, setEdStepsText] = useState(
    'Wash and soak ingredients.\nCook until tender.'
  );
  const [edError, setEdError] = useState<string | null>(null);

  useEffect(() => {
    if (initialRecipeFoodId) {
      const matched = recipes.find((r) => r.foodItemId === initialRecipeFoodId);
      if (matched) setSelectedRecipeId(matched.id);
    }
    if (initialDesiredServings && initialDesiredServings > 0) {
      setDesiredServings(String(initialDesiredServings));
    }
  }, [initialRecipeFoodId, initialDesiredServings, recipes]);

  useEffect(() => {
    return () => {
      playSessionRef.current++;
      stopAllSpeech();
    };
  }, []);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      const localName = getFoodDisplayName(r, language).toLowerCase();
      return !q || r.name.toLowerCase().includes(q) || localName.includes(q);
    });
  }, [recipes, search, language]);

  const activeRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? recipes[0] ?? null,
    [recipes, selectedRecipeId]
  );

  const desiredNum = Math.max(1, Number(desiredServings) || 1);
  const equipmentCap = activeRecipe
    ? Math.max(1, Number(capacityOverride) || activeRecipe.equipmentCapacity || 1)
    : 1;
  const batchesCount = Math.ceil(desiredNum / equipmentCap);

  const getLocalizedRecipeName = (r: Recipe) => {
    const cached = translatedCache[`${r.id}_${language}`];
    if (cached) return cached.name;
    return getFoodDisplayName(r, language);
  };

  const getLocalizedEquipment = (r: Recipe) => {
    const cached = translatedCache[`${r.id}_${language}`];
    if (cached) return cached.equipment;
    if (language === 'ta' && r.equipmentTa) return r.equipmentTa;
    if (language === 'hi' && r.equipmentHi) return r.equipmentHi;
    return r.equipment;
  };

  const getLocalizedSteps = (r: Recipe): string[] => {
    const cached = translatedCache[`${r.id}_${language}`];
    if (cached) return cached.steps;
    if (language === 'ta' && r.stepsTa && r.stepsTa.length > 0) return r.stepsTa;
    if (language === 'hi' && r.stepsHi && r.stepsHi.length > 0) return r.stepsHi;
    return r.steps;
  };

  const getLocalizedIngName = (r: Recipe, ing: RecipeIngredient, idx: number) => {
    const cached = translatedCache[`${r.id}_${language}`];
    if (cached && cached.ingredients[idx]) return cached.ingredients[idx];
    return getFoodDisplayName(ing, language);
  };

  const canSpeak = voiceStatus.ttsSupported || serverTtsConfigured;

  // Speak queue runner that cancels prior audio cleanly and highlights current step
  const speakQueueAt = (lines: string[], startIndex: number, rate: number) => {
    stopAllSpeech();
    if (!canSpeak || startIndex < 0 || startIndex >= lines.length) {
      setIsPlaying(false);
      setIsPaused(false);
      setActiveLineIdx(-1);
      return;
    }

    const sessionId = ++playSessionRef.current;
    setSpokenLines(lines);
    setActiveLineIdx(startIndex);
    setIsPlaying(true);
    setIsPaused(false);

    void speakTextWithFallback(
      lines[startIndex],
      language,
      rate,
      serverTtsConfigured,
      () => {
        if (playSessionRef.current !== sessionId) return;
        if (startIndex + 1 < lines.length) {
          speakQueueAt(lines, startIndex + 1, rate);
        } else {
          setIsPlaying(false);
          setIsPaused(false);
          setActiveLineIdx(-1);
        }
      }
    );
  };

  const startReadMode = (mode: 'ingredients' | 'steps' | 'all') => {
    if (!activeRecipe) return;
    const ingLines = activeRecipe.ingredients.map((ing, idx) => {
      const scaled = Number(
        ((ing.standardQuantity * desiredNum) / activeRecipe.standardServings).toFixed(2)
      );
      return `${getLocalizedIngName(activeRecipe, ing, idx)}: ${scaled} ${
        t.units[ing.unit] || ing.unit
      }`;
    });
    const stepLines = getLocalizedSteps(activeRecipe);
    const lines =
      mode === 'ingredients'
        ? ingLines
        : mode === 'steps'
        ? stepLines
        : [...ingLines, ...stepLines];
    speakQueueAt(lines, 0, playbackRate);
  };

  const handlePauseResume = () => {
    if (isPaused) {
      resumeActiveSpeech();
      setIsPaused(false);
    } else if (isPlaying) {
      pauseActiveSpeech();
      setIsPaused(true);
    } else if (activeRecipe) {
      startReadMode('steps');
    }
  };

  const handleStopSpeech = () => {
    playSessionRef.current++;
    stopAllSpeech();
    setIsPlaying(false);
    setIsPaused(false);
    setActiveLineIdx(-1);
  };

  const handleDynamicTranslate = async () => {
    if (!activeRecipe) return;
    setDynamicNotice(null);
    setIsTranslating(true);
    try {
      const texts = [
        activeRecipe.name,
        activeRecipe.equipment,
        ...activeRecipe.ingredients.map((i) => i.name),
        ...activeRecipe.steps,
      ];
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts, targetLanguage: language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDynamicNotice(t.common.translationNotConfigured);
        return;
      }
      const tr = data.translations as string[];
      const ingCount = activeRecipe.ingredients.length;
      setTranslatedCache((prev) => ({
        ...prev,
        [`${activeRecipe.id}_${language}`]: {
          name: tr[0] || activeRecipe.name,
          equipment: tr[1] || activeRecipe.equipment,
          ingredients: tr.slice(2, 2 + ingCount),
          steps: tr.slice(2 + ingCount),
        },
      }));
    } catch {
      setDynamicNotice(t.common.translationNotConfigured);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSuggestRecipeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuggestError(null);
    if (suggestDishName.trim().length < 2) {
      setSuggestError('Please enter a dish name.');
      return;
    }
    setIsSuggesting(true);
    try {
      const res = await fetch('/api/recipes/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dishName: suggestDishName.trim(),
          servings: desiredNum,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSuggestError(data.error || 'AI recipe suggestion unavailable.');
        return;
      }

      const draftRecipe: Omit<Recipe, 'id'> = {
        foodItemId: foods[0]?.id ?? 'custom',
        name: data.name || suggestDishName.trim(),
        standardServings: Number(data.standardServings) || desiredNum,
        prepMinutes: Number(data.prepMinutes) || 25,
        cookMinutes: Number(data.cookMinutes) || 35,
        equipment: data.equipment || 'Commercial Cooking Vessel',
        equipmentCapacity: Number(data.equipmentCapacity) || 100,
        equipmentCapacityUnit: (data.equipmentCapacityUnit as Unit) || 'plates',
        status: 'suggested', // ALWAYS suggested until manager verifies
        ingredients: (Array.isArray(data.ingredients) ? data.ingredients : []).map(
          (ing: { name: string; standardQuantity: number; unit: string; weightType: string }, idx: number) => ({
            id: `ing_sug_${Date.now()}_${idx}`,
            recipeId: '',
            name: ing.name,
            standardQuantity: Number(ing.standardQuantity) || 1,
            unit: ALLOWED_UNITS.includes(ing.unit as Unit) ? (ing.unit as Unit) : 'kilograms',
            weightType: ing.weightType === 'cooked' ? 'cooked' : 'raw',
          })
        ),
        steps: Array.isArray(data.steps) ? data.steps : [],
      };

      setSuggestModalOpen(false);
      onRequestConfirm({
        title: t.cooking.suggestedBadge,
        summary: `${draftRecipe.name} (${draftRecipe.standardServings} servings)\n${t.cooking.suggestedBadge}`,
        onConfirm: async () => {
          await onSaveRecipe(draftRecipe);
        },
      });
    } catch {
      setSuggestError('Failed to reach recipe suggestion service.');
    } finally {
      setIsSuggesting(false);
    }
  };

  const openRecipeEditor = (existing?: Recipe) => {
    setEdError(null);
    if (existing) {
      setEditingRecipeId(existing.id);
      setEdName(existing.name);
      setEdFoodId(existing.foodItemId);
      setEdServings(String(existing.standardServings));
      setEdPrepMin(String(existing.prepMinutes));
      setEdCookMin(String(existing.cookMinutes));
      setEdEquip(existing.equipment);
      setEdCap(String(existing.equipmentCapacity));
      setEdCapUnit(existing.equipmentCapacityUnit);
      setEdStatus(existing.status);
      setEdIngredientsText(
        existing.ingredients
          .map((i) => `${i.name} | ${i.standardQuantity} | ${i.unit} | ${i.weightType}`)
          .join('\n')
      );
      setEdStepsText(existing.steps.join('\n'));
    } else {
      setEditingRecipeId(null);
      setEdName('');
      setEdFoodId(foods[0]?.id ?? '');
      setEdServings('100');
      setEdPrepMin('25');
      setEdCookMin('35');
      setEdEquip('Commercial Kettle');
      setEdCap('150');
      setEdCapUnit('plates');
      setEdStatus('verified');
      setEdIngredientsText('Rice | 10 | kilograms | raw\nCooked Yield | 26 | kilograms | cooked');
      setEdStepsText('Prepare and wash ingredients.\nCook thoroughly in batches.');
    }
    setEditorOpen(true);
  };

  const handleSaveEditorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEdError(null);
    const stdServ = validatePositiveNumber(edServings);
    const prep = validatePositiveNumber(edPrepMin);
    const cook = validatePositiveNumber(edCookMin);
    const cap = validatePositiveNumber(edCap);

    if (!edName.trim() || !stdServ || !prep || !cook || !cap) {
      setEdError('Please fill valid positive numbers for servings, times, and capacity.');
      return;
    }

    const parsedIngredients: RecipeIngredient[] = edIngredientsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const parts = line.split('|').map((p) => p.trim());
        const qty = Number(parts[1]) > 0 ? Number(parts[1]) : 1;
        const unit = ALLOWED_UNITS.includes(parts[2] as Unit) ? (parts[2] as Unit) : 'kilograms';
        const weightType = parts[3] === 'cooked' ? 'cooked' : 'raw';
        return {
          id: `ing_${Date.now()}_${idx}`,
          recipeId: editingRecipeId ?? '',
          name: parts[0] || `Ingredient ${idx + 1}`,
          standardQuantity: qty,
          unit,
          weightType,
        };
      });

    const parsedSteps = edStepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (parsedIngredients.length === 0 || parsedSteps.length === 0) {
      setEdError('Please include at least one ingredient and one cooking step.');
      return;
    }

    const existing = editingRecipeId ? recipes.find((r) => r.id === editingRecipeId) : undefined;
    const payload: Omit<Recipe, 'id'> = {
      foodItemId: edFoodId,
      name: edName.trim(),
      nameTa: existing?.nameTa,
      nameHi: existing?.nameHi,
      standardServings: stdServ,
      prepMinutes: prep,
      cookMinutes: cook,
      equipment: edEquip.trim() || 'Commercial Vessel',
      equipmentTa: existing?.equipmentTa,
      equipmentHi: existing?.equipmentHi,
      equipmentCapacity: cap,
      equipmentCapacityUnit: edCapUnit,
      status: edStatus,
      ingredients: parsedIngredients,
      steps: parsedSteps,
      stepsTa: existing?.stepsTa,
      stepsHi: existing?.stepsHi,
    };

    setEditorOpen(false);
    onRequestConfirm({
      title: editingRecipeId ? t.common.edit : t.cooking.createRecipe,
      summary: `${payload.name} (${payload.standardServings} servings · ${parsedIngredients.length} ingredients)`,
      onConfirm: async () => {
        await onSaveRecipe(payload, editingRecipeId ?? undefined);
      },
    });
  };

  const handleDeleteRecipeClick = (r: Recipe) => {
    onRequestConfirm({
      title: t.common.delete,
      summary: getLocalizedRecipeName(r),
      variant: 'danger',
      confirmLabel: t.common.delete,
      onConfirm: async () => {
        await onDeleteRecipe(r.id);
      },
    });
  };

  const localizedSteps = activeRecipe ? getLocalizedSteps(activeRecipe) : [];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t.cooking.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.cooking.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSuggestModalOpen(true)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
          >
            <Sparkles className="h-4 w-4 text-amber-700" />
            <span>{t.cooking.suggestWithAI}</span>
          </button>
          <button
            type="button"
            onClick={() => openRecipeEditor()}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>{t.cooking.createRecipe}</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recipe Selector Sidebar */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.cooking.searchRecipes}
              className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-3 max-h-[520px] space-y-1.5 overflow-y-auto">
            {filteredRecipes.map((r) => {
              const selected = activeRecipe?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    handleStopSpeech();
                    setSelectedRecipeId(r.id);
                    setCapacityOverride('');
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-emerald-500 bg-emerald-50/70'
                      : 'border-slate-100 bg-slate-50/60 hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-semibold text-slate-900">{getLocalizedRecipeName(r)}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {r.standardServings} {t.units.servings} ·{' '}
                    {r.status === 'verified' ? t.cooking.verifiedBadge : t.cooking.suggestedBadge}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Recipe Detail & Scaling Workspace */}
        <main className="space-y-6 lg:col-span-8">
          {!activeRecipe ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              {t.cooking.noRecipeSelected}
            </div>
          ) : (
            <>
              {/* Header + Scaling Controls */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p
                      className={`text-xs font-bold ${
                        activeRecipe.status === 'verified' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {activeRecipe.status === 'verified'
                        ? t.cooking.verifiedBadge
                        : t.cooking.suggestedBadge}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                      {getLocalizedRecipeName(activeRecipe)}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {t.cooking.prepTime}: {activeRecipe.prepMinutes} {t.cooking.minutes}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.cooking.cookTime}: {activeRecipe.cookMinutes} {t.cooking.minutes}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.cooking.equipment}: {getLocalizedEquipment(activeRecipe)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {language !== 'en' && (
                      <button
                        type="button"
                        onClick={handleDynamicTranslate}
                        disabled={isTranslating}
                        className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Languages className="h-3.5 w-3.5 text-emerald-600" />
                        <span>
                          {isTranslating ? t.common.translating : t.common.translateDynamic}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openRecipeEditor(activeRecipe)}
                      aria-label={t.common.edit}
                      className="min-h-[36px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecipeClick(activeRecipe)}
                      aria-label={t.common.delete}
                      className="min-h-[36px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {dynamicNotice && (
                  <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {dynamicNotice}
                  </p>
                )}

                {/* Servings & Batch Capacity Calculator */}
                <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="desired-servings-input"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      {t.cooking.desiredServings}
                    </label>
                    <input
                      id="desired-servings-input"
                      type="number"
                      min="1"
                      step="1"
                      value={desiredServings}
                      onChange={(e) => setDesiredServings(e.target.value)}
                      className="font-mono mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-bold text-slate-900 tabular-nums"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      {t.cooking.standardServings}: {activeRecipe.standardServings}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="equipment-cap-input"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      {t.cooking.equipmentCapacity} ({t.units[activeRecipe.equipmentCapacityUnit]})
                    </label>
                    <input
                      id="equipment-cap-input"
                      type="number"
                      min="1"
                      step="1"
                      value={capacityOverride || activeRecipe.equipmentCapacity}
                      onChange={(e) => setCapacityOverride(e.target.value)}
                      className="font-mono mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-bold text-slate-900 tabular-nums"
                    />
                  </div>

                  <div className="flex flex-col justify-center rounded-xl bg-emerald-50 p-3">
                    <span className="text-xs font-semibold text-emerald-900">
                      {t.cooking.batchesTitle}
                    </span>
                    <span className="font-mono mt-1 text-2xl font-extrabold text-emerald-800 tabular-nums">
                      {batchesCount}{' '}
                      <span className="text-xs font-normal text-emerald-700">
                        ({Math.ceil(desiredNum / batchesCount)} / batch)
                      </span>
                    </span>
                    <span className="mt-0.5 text-[11px] text-emerald-700">
                      {t.cooking.batchFormulaNote}
                    </span>
                  </div>
                </div>

                {(batchesCount > 1 || desiredNum >= 200) && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
                    <p className="font-bold">
                      {language === 'ta'
                        ? 'பெரிய அளவு சமையல் வழிகாட்டுதல்'
                        : language === 'hi'
                        ? 'बड़े बैच की कुकिंग मार्गदर्शिका'
                        : 'Large-Batch Cooking Guidance'}
                    </p>
                    <p className="mt-1 leading-relaxed">
                      {language === 'ta'
                        ? `${desiredNum} பரிமாறல்களை ${getLocalizedEquipment(
                            activeRecipe
                          )} மூலம் ${batchesCount} தொகுதிகளாகப் பிரித்து சமைக்கவும் (ஒரு தொகுதிக்கு சுமார் ${Math.ceil(
                            desiredNum / batchesCount
                          )}). அடிபிடிப்பதைத் தவிர்க்கவும், உணவுச் சூட்டை 65°C மேல் வைத்திருக்கவும்.`
                        : language === 'hi'
                        ? `${desiredNum} सर्विंग्स को ${getLocalizedEquipment(
                            activeRecipe
                          )} में ${batchesCount} बैचों में पकाएं (लगभग ${Math.ceil(
                            desiredNum / batchesCount
                          )} प्रति बैच)। तले में लगने से बचाने और 65°C+ तापमान बनाए रखने के लिए क्रमिक रूप से तैयार करें।`
                        : `Split ${desiredNum} servings into ${batchesCount} staggered batches of ~${Math.ceil(
                            desiredNum / batchesCount
                          )} using ${getLocalizedEquipment(
                            activeRecipe
                          )} to prevent scorching, keep textures consistent, and hold finished food above 65°C.`}
                    </p>
                  </div>
                )}
              </section>

              {/* Scaled Ingredients Table (Raw vs Cooked Weight Separated) */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900">{t.cooking.ingredientsTitle}</h3>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 pr-4 font-semibold">
                          {language === 'ta' ? 'பொருள்' : language === 'hi' ? 'सामग्री' : 'Ingredient'}
                        </th>
                        <th className="py-2 pr-4 font-semibold">
                          {language === 'ta' ? 'எடை வகை' : language === 'hi' ? 'वज़न प्रकार' : 'Weight Type'}
                        </th>
                        <th className="py-2 pr-4 text-right font-semibold">
                          {t.cooking.standardServings} ({activeRecipe.standardServings})
                        </th>
                        <th className="py-2 text-right font-semibold">
                          {t.cooking.desiredServings} ({desiredNum})
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeRecipe.ingredients.map((ing, idx) => {
                        const scaled = Number(
                          (
                            (ing.standardQuantity * desiredNum) /
                            activeRecipe.standardServings
                          ).toFixed(2)
                        );
                        return (
                          <tr key={ing.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 pr-4 font-medium text-slate-900">
                              {getLocalizedIngName(activeRecipe, ing, idx)}
                            </td>
                            <td className="py-2.5 pr-4 text-xs">
                              <span
                                className={`font-semibold ${
                                  ing.weightType === 'cooked'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {ing.weightType === 'cooked'
                                  ? t.cooking.cookedWeight
                                  : t.cooking.rawWeight}
                              </span>
                            </td>
                            <td className="font-mono py-2.5 pr-4 text-right text-xs text-slate-500 tabular-nums">
                              {ing.standardQuantity} {t.units[ing.unit] || ing.unit}
                            </td>
                            <td className="font-mono py-2.5 text-right font-bold text-slate-900 tabular-nums">
                              {scaled} {t.units[ing.unit] || ing.unit}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Cooking Steps & Read-Aloud Controller */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-slate-900">{t.cooking.stepsTitle}</h3>
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Volume2 className="h-4 w-4 text-emerald-600" />
                    <span className="font-semibold">{t.cooking.readAloudTitle}</span>
                    {!canSpeak && (
                      <span className="text-amber-700">· {t.voice.voiceUnavailable}</span>
                    )}
                  </div>
                </div>

                {/* Audio Controls Bar */}
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <button
                    type="button"
                    disabled={!canSpeak}
                    onClick={() => startReadMode('ingredients')}
                    className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-45"
                  >
                    {t.cooking.readIngredients}
                  </button>
                  <button
                    type="button"
                    disabled={!canSpeak}
                    onClick={() => startReadMode('steps')}
                    className="min-h-[36px] rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-45"
                  >
                    {t.cooking.readSteps}
                  </button>
                  <button
                    type="button"
                    disabled={!canSpeak}
                    onClick={() => startReadMode('all')}
                    className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-45"
                  >
                    {t.cooking.readAll}
                  </button>

                  <div className="mx-1 h-5 w-px bg-slate-300" />

                  <button
                    type="button"
                    disabled={!canSpeak}
                    onClick={handlePauseResume}
                    aria-label={isPaused ? t.cooking.resume : isPlaying ? t.cooking.pause : t.cooking.play}
                    className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-45"
                  >
                    {isPlaying && !isPaused ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!canSpeak || spokenLines.length === 0}
                    onClick={() => speakQueueAt(spokenLines, 0, playbackRate)}
                    className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-45"
                  >
                    {t.cooking.restart}
                  </button>

                  <button
                    type="button"
                    disabled={!canSpeak || spokenLines.length === 0}
                    onClick={() => speakQueueAt(spokenLines, Math.max(0, activeLineIdx - 1), playbackRate)}
                    aria-label={t.cooking.prevStep}
                    className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-45"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={!canSpeak || spokenLines.length === 0}
                    onClick={() => speakQueueAt(spokenLines, Math.max(0, activeLineIdx), playbackRate)}
                    aria-label={t.cooking.repeatStep}
                    className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-45"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={!canSpeak || spokenLines.length === 0}
                    onClick={() =>
                      speakQueueAt(
                        spokenLines,
                        Math.min(spokenLines.length - 1, activeLineIdx + 1),
                        playbackRate
                      )
                    }
                    aria-label={t.cooking.nextStep}
                    className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 disabled:opacity-45"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={!isPlaying}
                    onClick={handleStopSpeech}
                    aria-label={t.cooking.stop}
                    className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 disabled:opacity-45"
                  >
                    <Square className="h-4 w-4" />
                  </button>

                  <label className="ml-auto flex items-center gap-1.5 text-xs font-medium text-slate-700">
                    <span>{t.cooking.speed}:</span>
                    <select
                      value={playbackRate}
                      onChange={(e) => {
                        const newRate = Number(e.target.value);
                        setPlaybackRate(newRate);
                        if (isPlaying && activeLineIdx >= 0) {
                          speakQueueAt(spokenLines, activeLineIdx, newRate);
                        }
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value={0.75}>0.75x</option>
                      <option value={1}>1.0x</option>
                      <option value={1.25}>1.25x</option>
                      <option value={1.5}>1.5x</option>
                    </select>
                  </label>
                </div>

                {/* Step-by-Step List with Active Spoken Highlight */}
                <ol className="mt-4 space-y-2.5">
                  {localizedSteps.map((step, idx) => {
                    const currentLineText = activeLineIdx >= 0 ? spokenLines[activeLineIdx] : null;
                    const isHighlighted = currentLineText === step;
                    return (
                      <li
                        key={idx}
                        onClick={() => {
                          if (voiceStatus.ttsSupported) {
                            speakQueueAt(localizedSteps, idx, playbackRate);
                          }
                        }}
                        className={`cursor-pointer rounded-xl border p-3.5 text-sm transition-colors ${
                          isHighlighted
                            ? 'border-emerald-500 bg-emerald-50 font-medium text-emerald-950 shadow-xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="mr-2 font-mono text-xs font-bold text-emerald-700">
                          {t.cooking.stepLabel} {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </>
          )}
        </main>
      </div>

      {/* AI Draft Recipe Modal */}
      {suggestModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSuggestRecipeSubmit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{t.cooking.suggestWithAI}</h3>
              <button
                type="button"
                onClick={() => setSuggestModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-amber-800">{t.cooking.suggestedBadge}</p>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={suggestDishName}
                onChange={(e) => setSuggestDishName(e.target.value)}
                placeholder="e.g., Paneer Butter Masala"
                className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              {suggestError && <p className="text-xs text-red-600">{suggestError}</p>}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuggestModalOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isSuggesting}
                className="min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSuggesting ? '...' : t.cooking.suggestWithAI}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create / Edit Recipe Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEditorSubmit}
            className="my-8 w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingRecipeId ? t.common.edit : t.cooking.createRecipe}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Recipe Name</label>
                <input
                  type="text"
                  required
                  value={edName}
                  onChange={(e) => setEdName(e.target.value)}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Linked Dish</label>
                <select
                  value={edFoodId}
                  onChange={(e) => setEdFoodId(e.target.value)}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {foods.map((f) => (
                    <option key={f.id} value={f.id}>
                      {getFoodDisplayName(f, language)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={edStatus}
                  onChange={(e) => setEdStatus(e.target.value as 'verified' | 'suggested')}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="verified">{t.cooking.verifiedBadge}</option>
                  <option value="suggested">{t.cooking.suggestedBadge}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.cooking.standardServings}
                </label>
                <input
                  type="number"
                  min="1"
                  value={edServings}
                  onChange={(e) => setEdServings(e.target.value)}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.cooking.prepTime}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={edPrepMin}
                    onChange={(e) => setEdPrepMin(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.cooking.cookTime}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={edCookMin}
                    onChange={(e) => setEdCookMin(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.cooking.equipment}
                </label>
                <input
                  type="text"
                  value={edEquip}
                  onChange={(e) => setEdEquip(e.target.value)}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    value={edCap}
                    onChange={(e) => setEdCap(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Unit</label>
                  <select
                    value={edCapUnit}
                    onChange={(e) => setEdCapUnit(e.target.value as Unit)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-sm"
                  >
                    {ALLOWED_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {t.units[u]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Ingredients (one per line: Name | Quantity | Unit | raw/cooked)
                </label>
                <textarea
                  rows={4}
                  value={edIngredientsText}
                  onChange={(e) => setEdIngredientsText(e.target.value)}
                  className="font-mono mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Steps (one step per line)
                </label>
                <textarea
                  rows={4}
                  value={edStepsText}
                  onChange={(e) => setEdStepsText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                />
              </div>
              {edError && <p className="sm:col-span-2 text-xs text-red-600">{edError}</p>}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-sm"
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
