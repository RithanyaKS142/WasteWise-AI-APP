import React, { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  ALLOWED_UNITS,
  AppMode,
  FoodItem,
  Forecast,
  MEAL_PERIODS,
  MealPeriod,
  PendingConfirmation,
  ProductionRecord,
  Unit,
  WorkingLanguage,
} from '../types/wastewise';
import { TranslationDictionary, getFoodDisplayName } from '../i18n/translations';
import { computeReportAnalytics } from '../lib/forecast';
import {
  DailyTrendBarChart,
  ForecastAccuracyChart,
  MostWastedChart,
} from '../components/WasteCharts';
import {
  validateDateString,
  validateProductionInput,
} from '../data/storageLayer';

interface WasteReportsPageProps {
  language: WorkingLanguage;
  t: TranslationDictionary;
  activeMode: AppMode;
  foods: FoodItem[];
  productionRecords: ProductionRecord[];
  forecasts: Forecast[];
  onRequestConfirm: (pending: PendingConfirmation) => void;
  onSaveProductionRecord: (
    data: Omit<ProductionRecord, 'id' | 'recordedAt' | 'is_demo'>,
    existingId?: string
  ) => Promise<void>;
  onDeleteProductionRecord: (id: string) => Promise<void>;
}

type ReportRangeMode = 'daily' | 'weekly' | 'monthly' | 'custom';

function offsetIsoDate(baseIso: string, deltaDays: number): string {
  const d = new Date(`${baseIso}T12:00:00`);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const WasteReportsPage: React.FC<WasteReportsPageProps> = ({
  language,
  t,
  activeMode,
  foods,
  productionRecords,
  forecasts,
  onRequestConfirm,
  onSaveProductionRecord,
  onDeleteProductionRecord,
}) => {
  const isDemo = activeMode === 'demo';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [rangeMode, setRangeMode] = useState<ReportRangeMode>('weekly');
  const [customStart, setCustomStart] = useState(() => offsetIsoDate(todayStr, -6));
  const [customEnd, setCustomEnd] = useState(todayStr);

  // Add/Edit Production Record Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formFoodId, setFormFoodId] = useState(foods[0]?.id ?? '');
  const [formDate, setFormDate] = useState(todayStr);
  const [formPeriod, setFormPeriod] = useState<MealPeriod>('lunch');
  const [formUnit, setFormUnit] = useState<Unit>(foods[0]?.defaultUnit ?? 'plates');
  const [formPrepared, setFormPrepared] = useState('100');
  const [formConsumed, setFormConsumed] = useState('90');
  const [formDiscarded, setFormDiscarded] = useState('4');
  const [formError, setFormError] = useState<string | null>(null);

  const { startDate, endDate, prevStartDate, prevEndDate } = useMemo(() => {
    if (rangeMode === 'daily') {
      return {
        startDate: todayStr,
        endDate: todayStr,
        prevStartDate: offsetIsoDate(todayStr, -1),
        prevEndDate: offsetIsoDate(todayStr, -1),
      };
    }
    if (rangeMode === 'weekly') {
      return {
        startDate: offsetIsoDate(todayStr, -6),
        endDate: todayStr,
        prevStartDate: offsetIsoDate(todayStr, -13),
        prevEndDate: offsetIsoDate(todayStr, -7),
      };
    }
    if (rangeMode === 'monthly') {
      return {
        startDate: offsetIsoDate(todayStr, -29),
        endDate: todayStr,
        prevStartDate: offsetIsoDate(todayStr, -59),
        prevEndDate: offsetIsoDate(todayStr, -30),
      };
    }
    const s = customStart <= customEnd ? customStart : customEnd;
    const e = customStart <= customEnd ? customEnd : customStart;
    const diffDays =
      Math.max(
        1,
        Math.round(
          (new Date(`${e}T12:00:00`).getTime() - new Date(`${s}T12:00:00`).getTime()) /
            86400000
        ) + 1
      );
    return {
      startDate: s,
      endDate: e,
      prevStartDate: offsetIsoDate(s, -diffDays),
      prevEndDate: offsetIsoDate(s, -1),
    };
  }, [rangeMode, todayStr, customStart, customEnd]);

  const foodMap = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);

  const analytics = useMemo(
    () =>
      computeReportAnalytics({
        records: productionRecords,
        forecasts,
        foods,
        startDate,
        endDate,
        prevStartDate,
        prevEndDate,
        isDemo,
        getFoodName: (item) => getFoodDisplayName(item, language),
      }),
    [productionRecords, forecasts, foods, startDate, endDate, prevStartDate, prevEndDate, isDemo, language]
  );

  const filteredRecords = useMemo(
    () =>
      productionRecords
        .filter((r) => r.is_demo === isDemo && r.date >= startDate && r.date <= endDate)
        .sort((a, b) => (a.date > b.date ? -1 : a.recordedAt > b.recordedAt ? -1 : 1)),
    [productionRecords, isDemo, startDate, endDate]
  );

  const openAddModal = () => {
    setEditingId(null);
    const defaultFood = foods[0];
    setFormFoodId(defaultFood?.id ?? '');
    setFormDate(todayStr);
    setFormPeriod('lunch');
    setFormUnit(defaultFood?.defaultUnit ?? 'plates');
    setFormPrepared('100');
    setFormConsumed('92');
    setFormDiscarded('3');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (rec: ProductionRecord) => {
    setEditingId(rec.id);
    setFormFoodId(rec.foodItemId);
    setFormDate(rec.date);
    setFormPeriod(rec.mealPeriod);
    setFormUnit(rec.unit);
    setFormPrepared(String(rec.prepared));
    setFormConsumed(String(rec.consumed));
    setFormDiscarded(String(rec.discarded));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validateDateString(formDate)) {
      setFormError('Invalid date (must be 2020–2035).');
      return;
    }

    const prepared = Number(formPrepared);
    const consumed = Number(formConsumed);
    const discarded = Number(formDiscarded);
    const check = validateProductionInput({ prepared, consumed, discarded });

    if (!check.ok) {
      if (check.reason === 'consumed_gt_prepared') {
        setFormError(t.reports.validationErrorConsumed);
      } else if (check.reason === 'discarded_gt_leftover') {
        setFormError(t.reports.validationErrorDiscarded);
      } else {
        setFormError('Please enter valid numbers (Prepared > 0, Consumed >= 0, Discarded >= 0).');
      }
      return;
    }

    const food = foodMap.get(formFoodId);
    const existing = editingId ? productionRecords.find((r) => r.id === editingId) : undefined;
    const leftover = prepared - consumed;

    onRequestConfirm({
      title: editingId ? t.common.edit : t.reports.addRecord,
      summary: `${food ? getFoodDisplayName(food, language) : formFoodId} (${formDate} · ${t.mealPeriods[formPeriod]})\n${t.home.prepared}: ${prepared} ${t.units[formUnit]}\n${t.home.consumed}: ${consumed} ${t.units[formUnit]}\n${t.home.leftover}: ${leftover} ${t.units[formUnit]}\n${t.home.discarded}: ${discarded} ${t.units[formUnit]}`,
      onConfirm: async () => {
        await onSaveProductionRecord(
          {
            planItemId: existing?.planItemId ?? null,
            foodItemId: formFoodId,
            date: formDate,
            mealPeriod: formPeriod,
            plannedQuantity: existing?.plannedQuantity ?? prepared,
            suggestedQuantity: existing?.suggestedQuantity ?? null,
            prepared,
            consumed,
            discarded,
            unit: formUnit,
          },
          editingId ?? undefined
        );
        setModalOpen(false);
      },
    });
  };

  const handleDeleteClick = (rec: ProductionRecord) => {
    const food = foodMap.get(rec.foodItemId);
    onRequestConfirm({
      title: t.common.delete,
      summary: `${food ? getFoodDisplayName(food, language) : rec.foodItemId} · ${rec.date} (${rec.prepared} ${t.units[rec.unit]})`,
      variant: 'danger',
      confirmLabel: t.common.delete,
      onConfirm: async () => {
        await onDeleteProductionRecord(rec.id);
      },
    });
  };

  const handleExportCsv = () => {
    const header = [
      'Date',
      'MealPeriod',
      'FoodItem',
      'Prepared',
      'Consumed',
      'Leftover',
      'Discarded',
      'Unit',
      'IsDemo',
    ].join(',');
    const rows = filteredRecords.map((r) => {
      const f = foodMap.get(r.foodItemId);
      const name = (f ? f.name : r.foodItemId).replaceAll('"', '""');
      const leftover = Math.max(0, r.prepared - r.consumed);
      return [
        r.date,
        r.mealPeriod,
        `"${name}"`,
        r.prepared,
        r.consumed,
        leftover,
        r.discarded,
        r.unit,
        r.is_demo,
      ].join(',');
    });
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wastewise-report-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t.reports.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.reports.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddModal}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>{t.reports.addRecord}</span>
          </button>
          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={handleExportCsv}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
          >
            <Download className="h-4 w-4" />
            <span>{t.reports.exportCsv}</span>
          </button>
        </div>
      </header>

      {/* Date Range Controls */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {(['daily', 'weekly', 'monthly', 'custom'] as ReportRangeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setRangeMode(mode)}
              className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                rangeMode === mode
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.reports[mode]}
            </button>
          ))}
        </div>

        {rangeMode === 'custom' ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-600">{t.reports.startDate}:</span>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-600">{t.reports.endDate}:</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </label>
          </div>
        ) : (
          <p className="font-mono text-xs text-slate-500">
            {startDate} → {endDate}
          </p>
        )}
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs text-slate-500">{t.home.prepared}</span>
          <p className="font-mono mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {analytics.current.totalPrepared}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs text-slate-500">{t.home.consumed}</span>
          <p className="font-mono mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
            {analytics.current.totalConsumed}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs text-slate-500">{t.home.leftover}</span>
          <p className="font-mono mt-1 text-2xl font-bold text-amber-700 tabular-nums">
            {analytics.current.totalLeftover}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs text-slate-500">{t.home.discarded}</span>
          <p className="font-mono mt-1 text-2xl font-bold text-red-600 tabular-nums">
            {analytics.current.totalDiscarded}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs text-slate-500">{t.reports.wasteRate}</span>
          <p className="font-mono mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {analytics.current.wastePercentage}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {analytics.wastePctDelta !== null
              ? `${analytics.wastePctDelta > 0 ? '+' : ''}${analytics.wastePctDelta}pp ${t.reports.vsPreviousPeriod}`
              : t.reports.noPreviousData}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs text-slate-500">{t.reports.moneyLost}</span>
          <p className="font-mono mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {analytics.hasAnyCostData && analytics.totalCostLost !== null
              ? `₹${analytics.totalCostLost}`
              : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {analytics.hasAnyCostData ? t.reports.moneyLostNote : t.reports.noCostsEntered}
          </p>
        </div>
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">{t.reports.dailyTrendChart}</h2>
          {analytics.dailySeries.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">{t.reports.noRecordsInRange}</p>
          ) : (
            <div className="mt-3">
              <DailyTrendBarChart
                data={analytics.dailySeries}
                labels={{
                  prepared: t.home.prepared,
                  consumed: t.home.consumed,
                  discarded: t.home.discarded,
                }}
              />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">{t.reports.mostWastedItems}</h2>
          {analytics.mostWasted.filter((m) => m.discarded > 0).length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">{t.reports.noRecordsInRange}</p>
          ) : (
            <div className="mt-4">
              <MostWastedChart rows={analytics.mostWasted} />
            </div>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4 text-xs">
            <p className="font-semibold text-slate-700">{t.reports.potentialReduction}</p>
            <p className="font-mono mt-1 text-lg font-bold text-emerald-700 tabular-nums">
              {analytics.potentialWasteReduction !== null
                ? `${analytics.potentialWasteReduction} ${t.reports.unitsGeneric}`
                : t.common.notEnoughData}
            </p>
            <p className="text-[11px] text-slate-500">{t.reports.potentialReductionNote}</p>
          </div>
        </div>
      </section>

      {/* Forecast Accuracy Chart (shown strictly where forecasts match actual outcomes) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">{t.reports.forecastAccuracyChart}</h2>
          <span className="text-xs text-slate-500">{t.reports.forecastAccuracyNote}</span>
        </div>

        {analytics.forecastAccuracyPairs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t.reports.noForecastPairs}</p>
        ) : (
          <div className="mt-4">
            <ForecastAccuracyChart
              pairs={analytics.forecastAccuracyPairs}
              labels={{
                predicted: t.reports.predictedLabel,
                actualConsumed: t.reports.actualConsumedLabel,
              }}
            />
          </div>
        )}
      </section>

      {/* Saved Production & Waste Loop Ledger Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">{t.reports.recordsLedger}</h2>
          <span className="text-xs text-slate-500">{t.reports.leftoverFormulaNote}</span>
        </div>

        {filteredRecords.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">{t.reports.noRecordsInRange}</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3 font-semibold">{t.prepare.date}</th>
                  <th className="py-2 pr-3 font-semibold">{t.prepare.mealPeriod}</th>
                  <th className="py-2 pr-3 font-semibold">{t.prepare.foodName}</th>
                  <th className="py-2 pr-3 text-right font-semibold">{t.home.prepared}</th>
                  <th className="py-2 pr-3 text-right font-semibold">{t.home.consumed}</th>
                  <th className="py-2 pr-3 text-right font-semibold">{t.home.leftover}</th>
                  <th className="py-2 pr-3 text-right font-semibold">{t.home.discarded}</th>
                  <th className="py-2 text-right font-semibold">{t.reports.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const food = foodMap.get(rec.foodItemId);
                  const leftover = Math.max(0, rec.prepared - rec.consumed);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="font-mono py-2.5 pr-3 text-xs text-slate-600 tabular-nums">
                        {rec.date}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-700">
                        {t.mealPeriods[rec.mealPeriod]}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {food ? getFoodDisplayName(food, language) : rec.foodItemId}
                      </td>
                      <td className="font-mono py-2.5 pr-3 text-right text-slate-800 tabular-nums">
                        {rec.prepared} {t.units[rec.unit]}
                      </td>
                      <td className="font-mono py-2.5 pr-3 text-right text-emerald-700 tabular-nums">
                        {rec.consumed}
                      </td>
                      <td className="font-mono py-2.5 pr-3 text-right text-amber-700 tabular-nums">
                        {leftover}
                      </td>
                      <td className="font-mono py-2.5 pr-3 text-right font-semibold text-red-600 tabular-nums">
                        {rec.discarded}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(rec)}
                            aria-label={t.common.edit}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(rec)}
                            aria-label={t.common.delete}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Record Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveSubmit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? t.common.edit : t.reports.addRecord}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
                <select
                  value={formFoodId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setFormFoodId(id);
                    const f = foodMap.get(id);
                    if (f) setFormUnit(f.defaultUnit);
                  }}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {foods.map((f) => (
                    <option key={f.id} value={f.id}>
                      {getFoodDisplayName(f, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.prepare.date}
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.prepare.mealPeriod}
                  </label>
                  <select
                    value={formPeriod}
                    onChange={(e) => setFormPeriod(e.target.value as MealPeriod)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  >
                    {MEAL_PERIODS.map((p) => (
                      <option key={p} value={p}>
                        {t.mealPeriods[p]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.home.prepared}
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={formPrepared}
                    onChange={(e) => setFormPrepared(e.target.value)}
                    className="font-mono mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.reports.unit}
                  </label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value as Unit)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  >
                    {ALLOWED_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {t.units[u]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.home.consumed}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={formConsumed}
                    onChange={(e) => setFormConsumed(e.target.value)}
                    className="font-mono mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t.home.discarded}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={formDiscarded}
                    onChange={(e) => setFormDiscarded(e.target.value)}
                    className="font-mono mt-1 min-h-[38px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {t.home.leftover}:{' '}
                <span className="font-mono font-bold tabular-nums">
                  {Math.max(0, (Number(formPrepared) || 0) - (Number(formConsumed) || 0))}{' '}
                  {t.units[formUnit]}
                </span>
              </p>

              {formError && <p className="text-xs font-medium text-red-600">{formError}</p>}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
