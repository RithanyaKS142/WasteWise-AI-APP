import {
  ConfidenceLevel,
  FoodItem,
  Forecast,
  MealPeriod,
  ProductionRecord,
  WorkingLanguage,
} from '../types/wastewise';

const WEEKDAY_NAMES: Record<WorkingLanguage, string[]> = {
  en: ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'],
  ta: ['ஞாயிறுகள்', 'திங்கள்கள்', 'செவ்வாய்கள்', 'புதன்கள்', 'வியாழன்கள்', 'வெள்ளிகள்', 'சனிகள்'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
};

const PERIOD_LABELS: Record<WorkingLanguage, Record<MealPeriod, string>> = {
  en: { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' },
  ta: { breakfast: 'காலை உணவு', lunch: 'மதிய உணவு', dinner: 'இரவு உணவு', snacks: 'சிற்றுண்டி' },
  hi: { breakfast: 'नाश्ता', lunch: 'दोपहर भोजन', dinner: 'रात भोजन', snacks: 'स्नैक्स' },
};

/**
 * Computes transparent consumption forecast using weighted matching weekday & meal period records:
 * Forecast = (Sum(w_i * C_i) / Sum(w_i)) * E
 * Weights fall with age: [4, 3, 2, 1] for the 4 most recent matching days (and 0.5 for older ones if present).
 * Confidence: Low (<3), Medium (3..5), High (>=6).
 * Cold Start: 0 matching days -> returns isColdStart: true, predictedQuantity: null.
 */
export function computeForecast(params: {
  foodItemId: string;
  targetDate: string;
  mealPeriod: MealPeriod;
  eventFactor: number;
  records: ProductionRecord[];
  unitLabel: string;
  language: WorkingLanguage;
  isDemo: boolean;
}): Forecast {
  const {
    foodItemId,
    targetDate,
    mealPeriod,
    eventFactor,
    records,
    unitLabel,
    language,
    isDemo,
  } = params;

  const targetObj = new Date(`${targetDate}T12:00:00`);
  const targetWeekday = Number.isNaN(targetObj.getTime()) ? new Date().getDay() : targetObj.getDay();

  // Filter strictly to matching food, meal period, weekday, and prior dates (before targetDate)
  const matching = records
    .filter((r) => {
      if (r.is_demo !== isDemo) return false;
      if (r.foodItemId !== foodItemId || r.mealPeriod !== mealPeriod) return false;
      if (r.date >= targetDate) return false;
      const d = new Date(`${r.date}T12:00:00`);
      return !Number.isNaN(d.getTime()) && d.getDay() === targetWeekday;
    })
    .sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0));

  const count = matching.length;
  const confidence: ConfidenceLevel =
    count >= 6 ? 'high' : count >= 3 ? 'medium' : 'low';

  if (count === 0) {
    const coldMsg =
      language === 'ta'
        ? 'மேலாளர் மதிப்பீடு, பழைய வரலாறு இல்லை'
        : language === 'hi'
        ? 'प्रबंधक का अनुमान, अभी कोई इतिहास नहीं'
        : 'Manager estimate, no history yet';
    return {
      id: `fc_${targetDate}_${mealPeriod}_${foodItemId}`,
      foodItemId,
      targetDate,
      mealPeriod,
      eventFactor,
      predictedQuantity: null,
      confidence: 'low',
      matchingDaysCount: 0,
      weightedAverage: null,
      isColdStart: true,
      explanation: coldMsg,
      actualQuantity: null,
      is_demo: isDemo,
    };
  }

  // Descending age weights: 4, 3, 2, 1 for top 4 most recent matching days
  const sample = matching.slice(0, 4);
  const baseWeights = [4, 3, 2, 1];
  let weightedSum = 0;
  let totalWeight = 0;

  sample.forEach((rec, idx) => {
    const w = baseWeights[idx] ?? 1;
    weightedSum += w * rec.consumed;
    totalWeight += w;
  });

  const weightedAverage = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
  const predictedQuantity = Math.max(1, Math.round(weightedAverage * eventFactor));

  const weekdayName = WEEKDAY_NAMES[language][targetWeekday];
  const periodName = PERIOD_LABELS[language][mealPeriod];
  const usedCount = sample.length;

  let explanation = '';
  if (language === 'ta') {
    explanation = `கடந்த ${usedCount} ${weekdayName} (${periodName}) அடிப்படையில், சராசரி ${weightedAverage} ${unitLabel}${
      eventFactor !== 1 ? ` × ${eventFactor} நிகழ்வுக் காரணி` : ''
    } (மொத்த வரலாறு: ${count} நாட்கள்)`;
  } else if (language === 'hi') {
    explanation = `पिछले ${usedCount} ${weekdayName} (${periodName}) के आधार पर, औसत ${weightedAverage} ${unitLabel}${
      eventFactor !== 1 ? ` × ${eventFactor} इवेंट कारक` : ''
    } (कुल इतिहास: ${count} दिन)`;
  } else {
    explanation = `Based on the last ${usedCount} ${weekdayName} (${periodName}), weighted average ${weightedAverage} ${unitLabel}${
      eventFactor !== 1 ? ` × ${eventFactor} event factor` : ''
    } (${count} matching day${count === 1 ? '' : 's'} in history)`;
  }

  return {
    id: `fc_${targetDate}_${mealPeriod}_${foodItemId}`,
    foodItemId,
    targetDate,
    mealPeriod,
    eventFactor,
    predictedQuantity,
    confidence,
    matchingDaysCount: count,
    weightedAverage,
    isColdStart: false,
    explanation,
    actualQuantity: null,
    is_demo: isDemo,
  };
}

export interface ImpactMetricResult {
  ready: boolean;
  distinctDays: number;
  firstWeekWastePct: number | null;
  recentWastePct: number | null;
  deltaPercent: number | null; // negative means reduction, e.g., -42%
}

/**
 * Computes "Waste vs. your first-week baseline: -X%" strictly from saved records of the requested mode.
 * Returns ready: false ("Not enough data yet") until at least 7 distinct days exist.
 */
export function computeImpactMetric(
  records: ProductionRecord[],
  isDemo: boolean
): ImpactMetricResult {
  const scoped = records.filter((r) => r.is_demo === isDemo && r.prepared > 0);
  const distinctDates = Array.from(new Set(scoped.map((r) => r.date))).sort();

  if (distinctDates.length < 7) {
    return {
      ready: false,
      distinctDays: distinctDates.length,
      firstWeekWastePct: null,
      recentWastePct: null,
      deltaPercent: null,
    };
  }

  const firstWeekDates = new Set(distinctDates.slice(0, 7));
  const recentDates = new Set(distinctDates.slice(-7));

  const sumGroup = (dateSet: Set<string>) => {
    let prep = 0;
    let disc = 0;
    scoped.forEach((r) => {
      if (dateSet.has(r.date)) {
        prep += r.prepared;
        disc += r.discarded;
      }
    });
    return prep > 0 ? (disc / prep) * 100 : 0;
  };

  const firstWeekWastePct = sumGroup(firstWeekDates);
  const recentWastePct = sumGroup(recentDates);

  if (firstWeekWastePct <= 0) {
    return {
      ready: true,
      distinctDays: distinctDates.length,
      firstWeekWastePct: Number(firstWeekWastePct.toFixed(1)),
      recentWastePct: Number(recentWastePct.toFixed(1)),
      deltaPercent: 0,
    };
  }

  const relativeChange = ((recentWastePct - firstWeekWastePct) / firstWeekWastePct) * 100;
  return {
    ready: true,
    distinctDays: distinctDates.length,
    firstWeekWastePct: Number(firstWeekWastePct.toFixed(1)),
    recentWastePct: Number(recentWastePct.toFixed(1)),
    deltaPercent: Math.round(relativeChange),
  };
}

export interface PeriodSummary {
  totalPrepared: number;
  totalConsumed: number;
  totalLeftover: number;
  totalDiscarded: number;
  wastePercentage: number;
  recordCount: number;
}

export interface MostWastedRow {
  foodItemId: string;
  foodName: string;
  unit: string;
  prepared: number;
  discarded: number;
  wastePercentage: number;
  costLost: number | null;
}

export interface DailySeriesPoint {
  date: string;
  prepared: number;
  consumed: number;
  leftover: number;
  discarded: number;
}

export interface ForecastAccuracyPoint {
  date: string;
  foodItemId: string;
  predicted: number;
  actualConsumed: number;
  unit: string;
  accuracyPct: number;
}

export interface WasteReportAnalytics {
  current: PeriodSummary;
  previous: PeriodSummary | null;
  wastePctDelta: number | null; // percentage point change
  mostWasted: MostWastedRow[];
  dailySeries: DailySeriesPoint[];
  potentialWasteReduction: number | null;
  potentialReductionCount: number;
  totalCostLost: number | null;
  hasAnyCostData: boolean;
  forecastAccuracyPairs: ForecastAccuracyPoint[];
}

function summarizeRecords(records: ProductionRecord[]): PeriodSummary {
  let totalPrepared = 0;
  let totalConsumed = 0;
  let totalDiscarded = 0;
  records.forEach((r) => {
    totalPrepared += r.prepared;
    totalConsumed += r.consumed;
    totalDiscarded += r.discarded;
  });
  const totalLeftover = Math.max(0, totalPrepared - totalConsumed);
  const wastePercentage =
    totalPrepared > 0 ? Number(((totalDiscarded / totalPrepared) * 100).toFixed(1)) : 0;

  return {
    totalPrepared,
    totalConsumed,
    totalLeftover,
    totalDiscarded,
    wastePercentage,
    recordCount: records.length,
  };
}

export function computeReportAnalytics(params: {
  records: ProductionRecord[];
  forecasts: Forecast[];
  foods: FoodItem[];
  startDate: string;
  endDate: string;
  prevStartDate: string;
  prevEndDate: string;
  isDemo: boolean;
  getFoodName: (item: FoodItem) => string;
}): WasteReportAnalytics {
  const {
    records,
    forecasts,
    foods,
    startDate,
    endDate,
    prevStartDate,
    prevEndDate,
    isDemo,
    getFoodName,
  } = params;

  const scoped = records.filter((r) => r.is_demo === isDemo);
  const currentRecs = scoped.filter((r) => r.date >= startDate && r.date <= endDate);
  const prevRecs = scoped.filter((r) => r.date >= prevStartDate && r.date <= prevEndDate);

  const current = summarizeRecords(currentRecs);
  const previous = prevRecs.length > 0 ? summarizeRecords(prevRecs) : null;
  const wastePctDelta =
    previous !== null
      ? Number((current.wastePercentage - previous.wastePercentage).toFixed(1))
      : null;

  const foodMap = new Map<string, FoodItem>();
  foods.forEach((f) => foodMap.set(f.id, f));

  // Group by foodItemId for Most Wasted
  const byFood = new Map<
    string,
    { prepared: number; discarded: number; unit: string; costLost: number | null }
  >();
  let totalCostLostAccum = 0;
  let hasAnyCostData = false;

  currentRecs.forEach((r) => {
    const food = foodMap.get(r.foodItemId);
    const existing = byFood.get(r.foodItemId) ?? {
      prepared: 0,
      discarded: 0,
      unit: r.unit,
      costLost: null,
    };
    existing.prepared += r.prepared;
    existing.discarded += r.discarded;

    if (food && typeof food.costPerUnit === 'number' && food.costPerUnit > 0) {
      hasAnyCostData = true;
      const itemLoss = r.discarded * food.costPerUnit;
      existing.costLost = (existing.costLost ?? 0) + itemLoss;
      totalCostLostAccum += itemLoss;
    }

    byFood.set(r.foodItemId, existing);
  });

  const mostWasted: MostWastedRow[] = Array.from(byFood.entries())
    .map(([foodItemId, agg]) => {
      const food = foodMap.get(foodItemId);
      return {
        foodItemId,
        foodName: food ? getFoodName(food) : foodItemId,
        unit: agg.unit,
        prepared: agg.prepared,
        discarded: agg.discarded,
        wastePercentage:
          agg.prepared > 0 ? Number(((agg.discarded / agg.prepared) * 100).toFixed(1)) : 0,
        costLost: agg.costLost !== null ? Math.round(agg.costLost) : null,
      };
    })
    .filter((row) => row.discarded > 0 || row.prepared > 0)
    .sort((a, b) => b.discarded - a.discarded);

  // Daily trend
  const byDate = new Map<string, DailySeriesPoint>();
  currentRecs.forEach((r) => {
    const pt = byDate.get(r.date) ?? {
      date: r.date,
      prepared: 0,
      consumed: 0,
      leftover: 0,
      discarded: 0,
    };
    pt.prepared += r.prepared;
    pt.consumed += r.consumed;
    pt.leftover += Math.max(0, r.prepared - r.consumed);
    pt.discarded += r.discarded;
    byDate.set(r.date, pt);
  });
  const dailySeries = Array.from(byDate.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Match forecasts (either stored forecasts or suggestedQuantity saved on records)
  const forecastLookup = new Map<string, number>();
  forecasts
    .filter((f) => f.is_demo === isDemo && f.predictedQuantity !== null)
    .forEach((f) => {
      forecastLookup.set(`${f.targetDate}_${f.mealPeriod}_${f.foodItemId}`, f.predictedQuantity!);
    });

  let potentialReductionSum = 0;
  let potentialReductionCount = 0;
  const forecastAccuracyPairs: ForecastAccuracyPoint[] = [];

  currentRecs.forEach((r) => {
    const key = `${r.date}_${r.mealPeriod}_${r.foodItemId}`;
    const predicted =
      r.suggestedQuantity !== null && r.suggestedQuantity > 0
        ? r.suggestedQuantity
        : forecastLookup.get(key) ?? null;

    if (predicted !== null && predicted > 0) {
      potentialReductionCount++;
      potentialReductionSum += Math.max(0, r.prepared - predicted);
      const err = Math.abs(predicted - r.consumed);
      const acc = r.consumed > 0 ? Math.max(0, Math.round((1 - err / r.consumed) * 100)) : 0;
      forecastAccuracyPairs.push({
        date: r.date,
        foodItemId: r.foodItemId,
        predicted,
        actualConsumed: r.consumed,
        unit: r.unit,
        accuracyPct: acc,
      });
    }
  });

  return {
    current,
    previous,
    wastePctDelta,
    mostWasted,
    dailySeries,
    potentialWasteReduction: potentialReductionCount > 0 ? Math.round(potentialReductionSum) : null,
    potentialReductionCount,
    totalCostLost: hasAnyCostData ? Math.round(totalCostLostAccum) : null,
    hasAnyCostData,
    forecastAccuracyPairs: forecastAccuracyPairs.slice(-14),
  };
}
