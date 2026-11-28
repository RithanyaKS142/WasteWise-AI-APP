import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Database,
  ListChecks,
  Mic,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import {
  AppMode,
  AppSection,
  FoodItem,
  LanguageVoiceStatus,
  MealPeriod,
  MealPlan,
  MealPlanItem,
  ParsedVoiceCommand,
  ProductionRecord,
  WorkingLanguage,
} from '../types/wastewise';
import { TranslationDictionary, getFoodDisplayName } from '../i18n/translations';
import { computeForecast, computeImpactMetric } from '../lib/forecast';
import { VoiceMicWidget } from '../components/VoiceMicWidget';
import {
  BiryaniHandiSVG,
  DosaBowlSVG,
  ProduceBasketSVG,
  WasteLoopDiagramSVG,
} from '../components/FoodIllustrations';

interface HomePageProps {
  language: WorkingLanguage;
  t: TranslationDictionary;
  activeMode: AppMode;
  foods: FoodItem[];
  mealPlans: MealPlan[];
  mealPlanItems: MealPlanItem[];
  productionRecords: ProductionRecord[];
  voiceStatus: LanguageVoiceStatus;
  serverTtsConfigured?: boolean;
  onNavigate: (section: AppSection) => void;
  onLoadDemo: () => void;
  onExecuteVoiceCommand: (cmd: ParsedVoiceCommand) => Promise<string>;
}

function getNextMealPeriod(hour: number): { period: MealPeriod; isTomorrow: boolean } {
  if (hour < 9) return { period: 'breakfast', isTomorrow: false };
  if (hour < 14) return { period: 'lunch', isTomorrow: false };
  if (hour < 17) return { period: 'snacks', isTomorrow: false };
  if (hour < 21) return { period: 'dinner', isTomorrow: false };
  return { period: 'breakfast', isTomorrow: true };
}

export const HomePage: React.FC<HomePageProps> = ({
  language,
  t,
  activeMode,
  foods,
  mealPlans,
  mealPlanItems,
  productionRecords,
  voiceStatus,
  serverTtsConfigured = false,
  onNavigate,
  onLoadDemo,
  onExecuteVoiceCommand,
}) => {
  const [showJudgeGuide, setShowJudgeGuide] = useState(false);
  const isDemo = activeMode === 'demo';
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  const formattedDate = now.toLocaleDateString(
    language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-IN',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
  );

  const scopedPlans = mealPlans.filter((p) => p.is_demo === isDemo);
  const scopedRecords = productionRecords.filter((r) => r.is_demo === isDemo);

  const todayPlanIds = new Set(
    scopedPlans.filter((p) => p.date === todayStr).map((p) => p.id)
  );
  const todayPlanned = mealPlanItems
    .filter((i) => i.is_demo === isDemo && todayPlanIds.has(i.planId))
    .reduce((acc, i) => acc + i.manualQuantity, 0);

  const todayRecords = scopedRecords.filter((r) => r.date === todayStr);
  const todayPrepared = todayRecords.reduce((acc, r) => acc + r.prepared, 0);
  const todayConsumed = todayRecords.reduce((acc, r) => acc + r.consumed, 0);
  const todayLeftover = Math.max(0, todayPrepared - todayConsumed);
  const todayDiscarded = todayRecords.reduce((acc, r) => acc + r.discarded, 0);

  // Impact metric computed strictly from saved records
  const impact = computeImpactMetric(productionRecords, isDemo);

  // Next meal forecast preview
  const { period: nextPeriod, isTomorrow } = getNextMealPeriod(now.getHours());
  const nextDateObj = new Date(now);
  if (isTomorrow) nextDateObj.setDate(nextDateObj.getDate() + 1);
  const nextDateStr = nextDateObj.toISOString().slice(0, 10);

  const sampleDish =
    foods.find((f) =>
      nextPeriod === 'breakfast'
        ? f.id === 'food_idli'
        : nextPeriod === 'lunch'
        ? f.id === 'food_hyderabadi_chicken_biryani'
        : f.id === 'food_chapati'
    ) ?? foods[0];

  const nextForecast = sampleDish
    ? computeForecast({
        foodItemId: sampleDish.id,
        targetDate: nextDateStr,
        mealPeriod: nextPeriod,
        eventFactor: 1.0,
        records: productionRecords,
        unitLabel: t.units[sampleDish.defaultUnit] || sampleDish.defaultUnit,
        language,
        isDemo,
      })
    : null;

  const recentActivity = [...scopedRecords]
    .sort((a, b) => (a.recordedAt > b.recordedAt ? -1 : 1))
    .slice(0, 5);

  const foodMap = new Map(foods.map((f) => [f.id, f]));

  return (
    <div className="space-y-8">
      {/* Top Hero Split: Welcome + Today Overview & Prominent TAP TO SPEAK */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <CalendarDays className="h-4 w-4 text-emerald-600" />
              <span className="font-medium text-slate-700">{formattedDate}</span>
              <span aria-hidden="true">·</span>
              <span>{isDemo ? t.common.demoModeLabel : t.common.realModeLabel}</span>
            </div>

            <h1 className="font-display mt-3 max-w-2xl text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl" style={{ textWrap: 'balance' }}>
              {t.home.welcome}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {t.home.subtitle}
            </p>
          </div>

          {/* Today's Kitchen Overview */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="text-xs font-bold tracking-wide text-slate-500">
              {t.home.todayOverview}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-xs text-slate-500">{t.home.planned}</span>
                <span className="font-mono mt-1 block text-xl font-bold text-slate-900 tabular-nums">
                  {todayPlanned}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-xs text-slate-500">{t.home.prepared}</span>
                <span className="font-mono mt-1 block text-xl font-bold text-slate-900 tabular-nums">
                  {todayPrepared}
                </span>
              </div>
              <div className="rounded-xl bg-emerald-50/70 p-3">
                <span className="block text-xs text-emerald-800">{t.home.consumed}</span>
                <span className="font-mono mt-1 block text-xl font-bold text-emerald-800 tabular-nums">
                  {todayConsumed}
                </span>
              </div>
              <div className="rounded-xl bg-amber-50/70 p-3">
                <span className="block text-xs text-amber-800">{t.home.leftover}</span>
                <span className="font-mono mt-1 block text-xl font-bold text-amber-900 tabular-nums">
                  {todayLeftover}
                </span>
              </div>
              <div className="rounded-xl bg-red-50/70 p-3 col-span-2 sm:col-span-1">
                <span className="block text-xs text-red-700">{t.home.discarded}</span>
                <span className="font-mono mt-1 block text-xl font-bold text-red-700 tabular-nums">
                  {todayDiscarded}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onNavigate('prepare')}
              className="flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <ClipboardList className="h-4 w-4" />
              <span>{t.home.planTomorrow}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cooking')}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <ChefHat className="h-4 w-4 text-amber-600" />
              <span>{t.home.openCooking}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('voice')}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <Mic className="h-4 w-4 text-emerald-700" />
              <span>{t.nav.voice}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <TrendingDown className="h-4 w-4 text-emerald-700" />
              <span>{t.home.recordWaste}</span>
            </button>
            {!isDemo && (
              <button
                type="button"
                onClick={onLoadDemo}
                className="flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100"
              >
                <Database className="h-4 w-4" />
                <span>{t.common.tryDemoData}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowJudgeGuide((v) => !v)}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              <ListChecks className="h-4 w-4 text-emerald-700" />
              <span>
                {language === 'ta'
                  ? '9-படி வழிகாட்டி'
                  : language === 'hi'
                  ? '9-चरणीय डेमो गाइड'
                  : '9-Step Judge Guide'}
              </span>
            </button>
          </div>

          {showJudgeGuide && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <p className="text-xs font-bold text-emerald-900">
                {language === 'ta'
                  ? '3 நிமிட செயல்விளக்கப் படிகள்'
                  : language === 'hi'
                  ? '3-मिनट जज डेमो प्रवाह'
                  : '3-Minute Judge Walkthrough'}
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {[
                  { n: 1, label: language === 'ta' ? 'முகப்புப் பலகை' : language === 'hi' ? 'होम डैशबोर्ड खोलें' : 'Open home dashboard', sec: 'home' as AppSection, done: true },
                  { n: 2, label: language === 'ta' ? 'ஆங்கிலம் / தமிழ் / இந்தி' : language === 'hi' ? 'अंग्रेज़ी / तमिल / हिंदी चुनें' : 'Select English / Tamil / Hindi', sec: 'home' as AppSection, done: true },
                  { n: 3, label: language === 'ta' ? 'உணவுத் தேவையை உள்ளிடு' : language === 'hi' ? 'भोजन आवश्यकता दर्ज करें' : 'Enter or speak meal plan', sec: 'prepare' as AppSection, done: scopedPlans.length > 0 },
                  { n: 4, label: language === 'ta' ? 'பொருட்கள் கணக்கீடு' : language === 'hi' ? 'सामग्री मात्रा देखें' : 'View calculated ingredients', sec: 'prepare' as AppSection, done: scopedPlans.length > 0 },
                  { n: 5, label: language === 'ta' ? 'சமையல் உதவியாளர்' : language === 'hi' ? 'कुकिंग असिस्टेंट खोलें' : 'Open Cooking Assistant', sec: 'cooking' as AppSection, done: false },
                  { n: 6, label: language === 'ta' ? 'சமையல் படிகள்' : language === 'hi' ? 'पकाने के निर्देश देखें' : 'View cooking instructions', sec: 'cooking' as AppSection, done: false },
                  { n: 7, label: language === 'ta' ? 'தயாரிப்பு & நுகர்வு பதிவு' : language === 'hi' ? 'तैयार व खपत दर्ज करें' : 'Record prepared & consumed', sec: 'prepare' as AppSection, done: scopedRecords.length > 0 },
                  { n: 8, label: language === 'ta' ? 'மீதம் & வீணானதைப் பதிவு செய்' : language === 'hi' ? 'बचा व फेंका दर्ज करें' : 'Record leftover & discarded', sec: 'reports' as AppSection, done: scopedRecords.some((r) => r.discarded > 0) },
                  { n: 9, label: language === 'ta' ? 'வீணாக்க அறிக்கைகளைப் பார்' : language === 'hi' ? 'बर्बादी रिपोर्ट देखें' : 'View Waste Reports results', sec: 'reports' as AppSection, done: scopedRecords.length > 0 },
                ].map((step) => (
                  <button
                    key={step.n}
                    type="button"
                    onClick={() => onNavigate(step.sec)}
                    className="flex items-center gap-2 rounded-lg border border-white bg-white/80 px-2.5 py-1.5 text-left text-xs text-slate-800 transition-colors hover:border-emerald-300"
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        step.done ? 'text-emerald-600' : 'text-slate-300'
                      }`}
                    />
                    <span className="truncate font-medium">
                      {step.n}. {step.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Most Prominent Position: TAP TO SPEAK */}
        <div className="flex flex-col justify-center lg:col-span-5">
          <VoiceMicWidget
            language={language}
            voiceStatus={voiceStatus}
            serverTtsConfigured={serverTtsConfigured}
            foods={foods}
            t={t}
            onExecuteCommand={onExecuteVoiceCommand}
          />
        </div>
      </section>

      {/* Row 2: Next Meal Forecast + Impact Metric */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-700">
                {t.home.nextMealForecast} · {t.mealPeriods[nextPeriod]} ({nextDateStr})
              </p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {sampleDish ? getFoodDisplayName(sampleDish, language) : '—'}
              </h2>
            </div>
            <BiryaniHandiSVG className="h-12 w-12 shrink-0" />
          </div>

          {nextForecast && (
            <div className="mt-4 space-y-2">
              {nextForecast.isColdStart ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                  <p className="font-semibold">{t.common.managerEstimateNotice}</p>
                  <p className="mt-1 text-xs text-amber-800">{nextForecast.explanation}</p>
                </div>
              ) : (
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                    {nextForecast.predictedQuantity}{' '}
                    <span className="text-base font-medium text-slate-500">
                      {sampleDish ? t.units[sampleDish.defaultUnit] : ''}
                    </span>
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      nextForecast.confidence === 'high'
                        ? 'text-emerald-700'
                        : nextForecast.confidence === 'medium'
                        ? 'text-amber-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {t.confidence[nextForecast.confidence]}
                  </span>
                </div>
              )}
              {!nextForecast.isColdStart && (
                <p className="text-xs text-slate-600">{nextForecast.explanation}</p>
              )}
              <button
                type="button"
                onClick={() => onNavigate('prepare')}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
              >
                <span>{t.home.planTomorrow}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">{t.home.impactMetricTitle}</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {t.home.impactBaselinePrefix}
              </h2>
            </div>
            <ProduceBasketSVG className="h-12 w-12 shrink-0" />
          </div>

          <div className="mt-4">
            {impact.ready && impact.deltaPercent !== null ? (
              <div>
                <p className="font-mono text-3xl font-extrabold text-emerald-700 tabular-nums">
                  {impact.deltaPercent > 0 ? `+${impact.deltaPercent}%` : `${impact.deltaPercent}%`}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  First week avg waste: {impact.firstWeekWastePct}% · Recent 7-day avg:{' '}
                  {impact.recentWastePct}% ({impact.distinctDays} days tracked)
                </p>
                {isDemo && (
                  <p className="mt-1 text-xs font-semibold text-amber-700">
                    {t.common.demoBanner}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">{t.common.notEnoughData}</p>
                <p className="mt-1 text-xs text-slate-600">
                  {t.home.impactNeed7Days} ({impact.distinctDays}/7)
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Row 3: Recent Activity + About WasteWise & Waste Loop SVG */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">{t.home.recentActivity}</h2>
            <DosaBowlSVG className="h-9 w-9" />
          </div>

          {recentActivity.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              {t.home.noRecentActivity}
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {recentActivity.map((rec) => {
                const food = foodMap.get(rec.foodItemId);
                const leftover = Math.max(0, rec.prepared - rec.consumed);
                return (
                  <div key={rec.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {food ? getFoodDisplayName(food, language) : rec.foodItemId}
                      </p>
                      <p className="text-slate-500">
                        {rec.date} · {t.mealPeriods[rec.mealPeriod]}
                      </p>
                    </div>
                    <div className="font-mono shrink-0 text-right tabular-nums">
                      <p className="text-slate-800">
                        {rec.consumed}/{rec.prepared} {t.units[rec.unit] || rec.unit}
                      </p>
                      <p className={rec.discarded > 0 ? 'text-red-600 font-semibold' : 'text-emerald-700'}>
                        {t.home.leftover.split(' ')[0]}: {leftover} · {t.home.discarded.split(' ')[0]}: {rec.discarded}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* About Panel + Waste Loop Diagram */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">{t.home.aboutTitle}</h2>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-6 md:grid-cols-2">
            <div className="space-y-4 text-sm">
              <div>
                <h3 className="font-bold text-slate-900">{t.home.aboutProblemTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t.home.aboutProblemBody}
                </p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{t.home.aboutSolutionTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t.home.aboutSolutionBody}
                </p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{t.home.aboutInnovationTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t.home.aboutInnovationBody}
                </p>
              </div>
            </div>

            <div>
              <WasteLoopDiagramSVG steps={t.home.wasteLoopSteps} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
