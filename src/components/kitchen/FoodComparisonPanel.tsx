import { useMemo, useState } from 'react';
import {
  Check,
  Plus,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { FoodEncyclopediaItem, IndianCityOption } from '../../types/nutriscan';
import type { CityGroceryPriceOverride } from '../../utils/affordableProteinEngine';
import {
  COMPARISON_PRESETS,
  buildUnifiedComparisonCatalog,
  computeComparisonSummary,
  searchComparisonCatalog,
  type ComparisonCatalogEntry,
} from '../../utils/smartGroceryPlannerEngine';
import { resolveIngredientToBuyListEntry } from '../../utils/kitchenAssistantEngine';

interface FoodComparisonPanelProps {
  selectedCity: IndianCityOption;
  communityPrices: Record<string, CityGroceryPriceOverride>;
  onAddSingleToBuyList: (food: FoodEncyclopediaItem, unitNote?: string) => void;
}

export function FoodComparisonPanel({
  selectedCity,
  communityPrices,
  onAddSingleToBuyList,
}: FoodComparisonPanelProps) {
  const catalog = useMemo(() => buildUnifiedComparisonCatalog(), []);

  const [selectedIds, setSelectedIds] = useState<string[]>(COMPARISON_PRESETS[0].entryIds);
  const [editingSlotIndex, setEditingSlotIndex] = useState<number | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const selectedEntries = useMemo(
    () =>
      selectedIds
        .map((id) => catalog.find((item) => item.id === id))
        .filter((item): item is ComparisonCatalogEntry => Boolean(item)),
    [selectedIds, catalog],
  );

  const summary = useMemo(
    () =>
      computeComparisonSummary({
        entries: selectedEntries,
        city: selectedCity,
        communityPrices,
      }),
    [selectedEntries, selectedCity, communityPrices],
  );

  const pickerResults = useMemo(
    () => searchComparisonCatalog(catalog, pickerQuery, 18),
    [catalog, pickerQuery],
  );

  const handleSelectPreset = (entryIds: string[]) => {
    setSelectedIds(entryIds);
    setEditingSlotIndex(null);
    setPickerQuery('');
  };

  const handleChoosePickerEntry = (entry: ComparisonCatalogEntry) => {
    if (editingSlotIndex === null) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      if (editingSlotIndex >= next.length) {
        if (!next.includes(entry.id) && next.length < 3) {
          next.push(entry.id);
        }
      } else {
        next[editingSlotIndex] = entry.id;
      }
      return next;
    });
    setEditingSlotIndex(null);
    setPickerQuery('');
  };

  const handleRemoveThirdSlot = () => {
    setSelectedIds((prev) => prev.slice(0, 2));
    setEditingSlotIndex(null);
  };

  const handleBuyComparedItem = (entry: ComparisonCatalogEntry) => {
    const { food } = resolveIngredientToBuyListEntry(entry.buyQuery || entry.name);
    onAddSingleToBuyList(
      {
        ...food,
        foodName: entry.name,
        regionalName: entry.hindiName || food.regionalName,
      },
      entry.servingLabel,
    );
    setAddedIds((prev) => ({ ...prev, [entry.id]: true }));
  };

  const colCount = summary.entries.length;
  const gridColsClass = colCount === 3 ? 'grid-cols-3' : 'grid-cols-2';

  return (
    <div className="space-y-4">
      {/* Picker & Presets Card */}
      <div className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-extrabold text-[#111827] flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-[#059669]" />
              Compare Foods & Indian Meals
            </h2>
            <p className="text-[12px] text-[#6B7280] mt-0.5">
              Pick 2 or 3 foods or meal combos to compare macros, minerals & {selectedCity.city} cost.
            </p>
          </div>
        </div>

        {/* Quick Comparison Presets */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
            Popular Indian Comparisons
          </p>
          <div className="flex flex-wrap gap-1.5">
            {COMPARISON_PRESETS.map((preset) => {
              const isActive =
                preset.entryIds.length === selectedIds.length &&
                preset.entryIds.every((id, i) => selectedIds[i] === id);
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`compare-preset-${preset.id}`}
                  onClick={() => handleSelectPreset(preset.entryIds)}
                  className={`text-left text-[11px] font-semibold px-2.5 py-1.5 rounded-[12px] border transition-colors ${
                    isActive
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:bg-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Slots Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
              Selected Items ({selectedEntries.length}/3)
            </span>
            {selectedEntries.length < 3 ? (
              <button
                type="button"
                data-testid="compare-add-third-btn"
                onClick={() => {
                  setEditingSlotIndex(selectedEntries.length);
                  setPickerQuery('');
                }}
                className="text-[11px] font-bold text-[#047857] hover:underline flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" />
                Add 3rd Item
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRemoveThirdSlot}
                className="text-[11px] font-semibold text-[#6B7280] hover:text-[#111827]"
              >
                Compare 2 Only
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2">
            {selectedEntries.map((entry, idx) => (
              <div
                key={`${entry.id}_${idx}`}
                className="flex items-center justify-between gap-2 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-[#111827] truncate">
                    {idx + 1}. {entry.name}
                  </p>
                  <p className="text-[10px] text-[#6B7280] truncate">{entry.servingLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSlotIndex(idx);
                    setPickerQuery('');
                  }}
                  className="shrink-0 text-[11px] font-bold text-[#111827] bg-white border border-[#E5E7EB] px-2.5 py-1 rounded-[8px] hover:bg-[#F3F4F6]"
                >
                  Change
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Inline Searchable Catalog Picker */}
        {editingSlotIndex !== null && (
          <div className="rounded-[16px] border border-[#111827] bg-[#F8F9FA] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-bold text-[#111827]">
                Choose Item #{editingSlotIndex + 1} (Meals or 150+ Foods)
              </p>
              <button
                type="button"
                onClick={() => setEditingSlotIndex(null)}
                className="p-1 text-[#6B7280] hover:text-[#111827]"
                aria-label="Close food picker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Search Bajra, Soya, Paneer, Amla, Eggs, Dal…"
                className="w-full pl-8 pr-3 py-2 rounded-[12px] bg-white border border-[#E5E7EB] text-[12px] text-[#111827] focus:outline-none focus:border-[#111827]"
              />
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-0.5">
              {pickerResults.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => handleChoosePickerEntry(candidate)}
                  className="w-full text-left rounded-[12px] bg-white border border-[#E5E7EB] px-3 py-2 hover:border-[#111827] transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold text-[#111827] truncate">
                      {candidate.name}
                    </p>
                    <p className="text-[10px] text-[#6B7280] truncate">
                      {candidate.kind === 'meal_combo' ? 'Kitchen Meal' : 'Encyclopedia'} ·{' '}
                      {candidate.calories} kcal · {candidate.protein}g P · {candidate.fiber}g Fib
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-[#047857] shrink-0">Pick</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Minimalist Side-by-Side Comparison Table */}
      {summary.entries.length >= 2 && (
        <div
          className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
          data-testid="food-comparison-table"
        >
          {/* Column Headers */}
          <div className={`grid ${gridColsClass} gap-2 pb-2.5 border-b border-[#E5E7EB]`}>
            {summary.entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] p-2.5 flex flex-col justify-between gap-1.5"
              >
                <div>
                  <p className="text-[12px] font-extrabold text-[#111827] leading-snug">
                    {entry.name}
                  </p>
                  <p className="text-[10px] text-[#6B7280] mt-0.5 leading-tight">
                    {entry.servingLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleBuyComparedItem(entry)}
                  className={`w-full py-1 px-2 rounded-[8px] text-[10px] font-bold border transition-colors flex items-center justify-center gap-1 ${
                    addedIds[entry.id]
                      ? 'bg-[#059669] text-white border-[#059669]'
                      : 'bg-white text-[#111827] border-[#E5E7EB] hover:bg-[#F3F4F6]'
                  }`}
                >
                  {addedIds[entry.id] ? (
                    <>
                      <Check className="w-3 h-3" /> Added
                    </>
                  ) : (
                    <>
                      <Plus className="w-3 h-3" /> Buy
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>

          {/* Metric Comparison Rows */}
          <div className="space-y-2.5">
            {/* Calories */}
            <ComparisonMetricRow
              label="Calories (kcal)"
              gridColsClass={gridColsClass}
              cells={summary.entries.map((e) => ({
                id: e.id,
                value: `${e.calories} kcal`,
                highlight: e.id === summary.lowestCaloriesId,
                sub: e.id === summary.lowestCaloriesId ? 'Lightest' : undefined,
              }))}
            />

            {/* Protein */}
            <ComparisonMetricRow
              label="Protein (g)"
              gridColsClass={gridColsClass}
              cells={summary.entries.map((e) => ({
                id: e.id,
                value: `${e.protein}g`,
                highlight: e.id === summary.highestProteinId,
                sub: e.id === summary.highestProteinId ? 'Top Protein' : undefined,
              }))}
            />

            {/* Carbs */}
            <ComparisonMetricRow
              label="Carbohydrates (g)"
              gridColsClass={gridColsClass}
              cells={summary.entries.map((e) => ({
                id: e.id,
                value: `${e.carbs}g`,
                highlight: false,
              }))}
            />

            {/* Total Fat */}
            <ComparisonMetricRow
              label="Total Fat (g)"
              gridColsClass={gridColsClass}
              cells={summary.entries.map((e) => ({
                id: e.id,
                value: `${e.fat}g`,
                highlight: false,
              }))}
            />

            {/* Dietary Fiber */}
            <ComparisonMetricRow
              label="Dietary Fiber (g)"
              gridColsClass={gridColsClass}
              cells={summary.entries.map((e) => ({
                id: e.id,
                value: `${e.fiber}g`,
                highlight: e.id === summary.highestFiberId,
                sub: e.id === summary.highestFiberId ? 'Best Fiber' : undefined,
              }))}
            />

            {/* Total Sugar */}
            <ComparisonMetricRow
              label="Total Sugar (g)"
              gridColsClass={gridColsClass}
              cells={summary.entries.map((e) => ({
                id: e.id,
                value: `${e.sugar}g`,
                highlight: e.id === summary.lowestSugarId,
                sub: e.id === summary.lowestSugarId ? 'Lowest Sugar' : undefined,
              }))}
            />

            {/* Key Minerals (Iron / Calcium) */}
            <ComparisonMetricRow
              label="Key Minerals (Iron · Calcium)"
              gridColsClass={gridColsClass}
              cells={summary.entries.map((e) => ({
                id: e.id,
                value: `${e.ironMg}mg Fe · ${e.calciumMg}mg Ca`,
                highlight: e.id === summary.highestIronId || e.id === summary.highestCalciumId,
                sub:
                  e.id === summary.highestCalciumId
                    ? 'Top Calcium'
                    : e.id === summary.highestIronId
                      ? 'Top Iron'
                      : undefined,
              }))}
            />

            {/* Estimated Local Cost */}
            <ComparisonMetricRow
              label={`Est. Local Cost (${selectedCity.city})`}
              gridColsClass={gridColsClass}
              cells={summary.entries.map((e) => ({
                id: e.id,
                value: `~₹${e.estimatedCostInr}`,
                highlight: e.id === summary.lowestCostId,
                sub: e.id === summary.lowestCostId ? 'Best Budget' : undefined,
              }))}
            />

            {/* Best Body Goal Match */}
            <div className="pt-1 space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                Best Body Goal Match
              </p>
              <div className={`grid ${gridColsClass} gap-2`}>
                {summary.entries.map((e) => (
                  <div
                    key={e.id}
                    className="rounded-[12px] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-2 text-[11px] font-bold text-[#047857] leading-snug"
                  >
                    {e.bestBodyGoalMatch}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Non-Medical Wellness Note */}
          <div className="rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] p-3 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-[11px] font-bold text-[#111827]">Balanced Nutrition Takeaway</p>
              <p className="text-[12px] text-[#4B5563] leading-relaxed">{summary.wellnessNote}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ComparisonMetricRow({
  label,
  gridColsClass,
  cells,
}: {
  label: string;
  gridColsClass: string;
  cells: Array<{ id: string; value: string; highlight: boolean; sub?: string }>;
}) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">{label}</p>
      <div className={`grid ${gridColsClass} gap-2`}>
        {cells.map((cell) => (
          <div
            key={cell.id}
            className={`rounded-[12px] px-2.5 py-2 border tabular-nums ${
              cell.highlight
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#111827]'
            }`}
          >
            <p className="text-[12px] font-extrabold leading-tight">{cell.value}</p>
            {cell.sub && (
              <p className="text-[10px] font-semibold text-[#059669] mt-0.5 leading-none">
                {cell.sub}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
