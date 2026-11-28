export type WorkingLanguage = 'en' | 'ta' | 'hi';

export interface LanguageOption {
  code: string;
  englishName: string;
  nativeName: string;
  supported: boolean;
}

export type AppSection =
  | 'home'
  | 'prepare'
  | 'cooking'
  | 'voice'
  | 'reports';

export type AppMode = 'real' | 'demo';

export type Unit =
  | 'customers'
  | 'plates'
  | 'servings'
  | 'kilograms'
  | 'grams'
  | 'litres'
  | 'millilitres'
  | 'pieces';

export const ALLOWED_UNITS: Unit[] = [
  'customers',
  'plates',
  'servings',
  'kilograms',
  'grams',
  'litres',
  'millilitres',
  'pieces',
];

export type MealPeriod = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export const MEAL_PERIODS: MealPeriod[] = [
  'breakfast',
  'lunch',
  'dinner',
  'snacks',
];

export type Region =
  | 'Tamil Nadu'
  | 'Kerala'
  | 'Karnataka'
  | 'Andhra Pradesh'
  | 'Telangana'
  | 'Maharashtra'
  | 'Gujarat'
  | 'Rajasthan'
  | 'Punjab'
  | 'West Bengal'
  | 'Uttar Pradesh'
  | 'Other Regions';

export const REGIONS: Region[] = [
  'Tamil Nadu',
  'Kerala',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Maharashtra',
  'Gujarat',
  'Rajasthan',
  'Punjab',
  'West Bengal',
  'Uttar Pradesh',
  'Other Regions',
];

export type EventType = 'normal' | 'exam' | 'holiday' | 'rain' | 'festival' | 'custom';

export const EVENT_FACTORS: Record<Exclude<EventType, 'custom'>, number> = {
  normal: 1.0,
  exam: 1.15,
  holiday: 0.75,
  rain: 0.85,
  festival: 1.25,
};

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  preferredLanguage: WorkingLanguage;
}

export interface FoodItem {
  id: string;
  name: string;
  nameTa?: string;
  nameHi?: string;
  region: Region;
  defaultUnit: Unit;
  isCustom: boolean;
  costPerUnit?: number;
}

export interface RecipeIngredient {
  id: string;
  recipeId: string;
  name: string;
  nameTa?: string;
  nameHi?: string;
  standardQuantity: number;
  unit: Unit;
  weightType: 'raw' | 'cooked';
}

export interface Recipe {
  id: string;
  foodItemId: string;
  name: string;
  nameTa?: string;
  nameHi?: string;
  standardServings: number;
  prepMinutes: number;
  cookMinutes: number;
  equipment: string;
  equipmentTa?: string;
  equipmentHi?: string;
  equipmentCapacity: number;
  equipmentCapacityUnit: Unit;
  status: 'verified' | 'suggested';
  ingredients: RecipeIngredient[];
  steps: string[];
  stepsTa?: string[];
  stepsHi?: string[];
}

export interface MealPlan {
  id: string;
  date: string; // YYYY-MM-DD
  mealPeriod: MealPeriod;
  eventType: EventType;
  eventFactor: number;
  createdBy: string;
  createdAt: string;
  is_demo: boolean;
}

export interface MealPlanItem {
  id: string;
  planId: string;
  foodItemId: string;
  manualQuantity: number;
  suggestedQuantity: number | null;
  unit: Unit;
  is_demo: boolean;
}

export interface ProductionRecord {
  id: string;
  planItemId: string | null;
  foodItemId: string;
  date: string; // YYYY-MM-DD
  mealPeriod: MealPeriod;
  plannedQuantity: number;
  suggestedQuantity: number | null;
  prepared: number;
  consumed: number;
  discarded: number;
  unit: Unit;
  recordedAt: string;
  is_demo: boolean;
}

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export interface Forecast {
  id: string;
  foodItemId: string;
  targetDate: string; // YYYY-MM-DD
  mealPeriod: MealPeriod;
  eventFactor: number;
  predictedQuantity: number | null;
  confidence: ConfidenceLevel;
  matchingDaysCount: number;
  weightedAverage: number | null;
  isColdStart: boolean;
  explanation: string;
  actualQuantity: number | null;
  is_demo: boolean;
}

export interface LanguageVoiceStatus {
  language: WorkingLanguage;
  recognitionSupported: boolean;
  ttsSupported: boolean;
  matchedVoiceName: string | null;
  available: boolean;
}

export type VoiceState = 'ready' | 'listening' | 'processing' | 'speaking';

export interface ParsedVoiceCommand {
  intent:
    | 'plan_meal'
    | 'record_prepared'
    | 'record_waste'
    | 'query_waste'
    | 'get_recipe'
    | 'clarify'
    | 'unknown';
  foodName: string;
  matchedFoodId?: string;
  quantity?: number | null;
  unit?: Unit | string | null;
  date?: string | null;
  mealPeriod?: MealPeriod | string | null;
  wasteField?: 'prepared' | 'consumed' | 'discarded' | string | null;
  missingFields: string[];
  followUpQuestion?: string;
  confirmationSummary: string;
  openReports?: boolean;
}

export interface PendingConfirmation {
  title: string;
  summary: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  onConfirm: () => Promise<void> | void;
}
