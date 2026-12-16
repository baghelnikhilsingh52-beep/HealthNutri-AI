import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Apple,
  Check,
  ExternalLink,
  Flame,
  Globe,
  Leaf,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Sparkles,
  Sun,
  Wheat,
} from 'lucide-react';
import type {
  AiCoachGroundingSource,
  FoodEncyclopediaItem,
  IndianCityOption,
} from '../../types/nutriscan';
import {
  SEASONAL_GROUP_META,
  getBaselineSeasonalRecommendations,
  type SeasonalFoodGuideResult,
  type SeasonalFoodRecommendation,
  type SeasonalGroupId,
} from '../../utils/smartGroceryPlannerEngine';
import { resolveIngredientToBuyListEntry } from '../../utils/kitchenAssistantEngine';
import { requestLiveSeasonalFoods } from '../../services/smartGroceryService';

interface SeasonalFoodsPanelProps {
  selectedCity: IndianCityOption;
  onOpenCityPicker: () => void;
  onAddSingleToBuyList: (food: FoodEncyclopediaItem, unitNote?: string) => void;
}

function SeasonalGroupIcon({ groupId }: { groupId: SeasonalGroupId }) {
  switch (groupId) {
    case 'vegetables':
      return <Leaf className="w-4 h-4 text-[#059669]" />;
    case 'fruits':
      return <Apple className="w-4 h-4 text-[#DC2626]" />;
    case 'grains_millets':
      return <Wheat className="w-4 h-4 text-[#B45309]" />;
    case 'spices':
      return <Flame className="w-4 h-4 text-[#D97706]" />;
  }
}

export function SeasonalFoodsPanel({
  selectedCity,
  onOpenCityPicker,
  onAddSingleToBuyList,
}: SeasonalFoodsPanelProps) {
  const baselineSeasonal = useMemo(
    () => getBaselineSeasonalRecommendations(selectedCity),
    [selectedCity],
  );

  const [liveSeasonal, setLiveSeasonal] = useState<SeasonalFoodGuideResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [grounded, setGrounded] = useState(false);
  const [sources, setSources] = useState<AiCoachGroundingSource[]>([]);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const activeGuide =
    liveSeasonal && liveSeasonal.cityLabel === selectedCity.label
      ? liveSeasonal
      : baselineSeasonal;

  const handleRefreshLive = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await requestLiveSeasonalFoods({
        city: selectedCity,
        baselineSeasonal,
      });
      setLiveSeasonal(res.seasonal);
      setGrounded(res.grounded);
      setSources(res.sources);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to refresh live seasonal picks right now.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBuyItem = (item: SeasonalFoodRecommendation) => {
    const { food } = resolveIngredientToBuyListEntry(item.buyQuery || item.name);
    onAddSingleToBuyList(
      {
        ...food,
        foodName: item.name,
        regionalName: item.hindiName || food.regionalName,
      },
      `Seasonal Pick (${item.indicativeRateLabel})`,
    );
    setAddedIds((prev) => ({ ...prev, [item.id]: true }));
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner Card */}
      <div className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#047857] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-[10px]">
                <Sun className="w-3 h-3" />
                {activeGuide.monthLabel} · {activeGuide.season} Season
              </span>
              <span className="text-[11px] font-semibold text-[#6B7280]">
                {activeGuide.regionLabel}
              </span>
            </div>
            <h2 className="text-[16px] font-extrabold text-[#111827] mt-2 leading-snug">
              Current Season Best Indian Foods
            </h2>
            <p className="text-[12px] font-medium text-[#4B5563] mt-0.5">
              {activeGuide.whySeasonalHeadline}
            </p>
          </div>
        </div>

        {/* City Sync Row */}
        <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2">
          <div className="flex items-center gap-1.5 text-[12px] text-[#374151] min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span className="truncate font-semibold">
              {selectedCity.city}, {selectedCity.state}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenCityPicker}
            className="text-[11px] font-bold text-[#111827] hover:underline shrink-0"
          >
            Switch City
          </button>
        </div>

        {/* Why Eat Seasonal (Non-Medical Educational Bullets) */}
        <div className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-3 space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
            Why In-Season Foods Work Better
          </p>
          <ul className="space-y-1.5">
            {activeGuide.whySeasonalBullets.map((bullet, idx) => (
              <li
                key={idx}
                className="text-[12px] text-[#374151] leading-relaxed flex items-start gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0 mt-1.5" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Refresh Live Seasonal Picks Button */}
        <button
          type="button"
          data-testid="refresh-live-seasonal-btn"
          disabled={loading}
          onClick={() => void handleRefreshLive()}
          className="w-full py-2.5 px-4 rounded-[14px] bg-[#111827] text-white text-[12px] font-bold flex items-center justify-center gap-2 hover:bg-[#1F2937] disabled:opacity-60 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Fetching {selectedCity.city} Seasonal Mandi Picks…
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-[#34D399]" />
              Refresh Live Seasonal Picks
            </>
          )}
        </button>

        {activeGuide.isLiveAi && (
          <div className="flex items-center justify-between flex-wrap gap-1.5 text-[11px] text-[#047857]">
            <span className="font-bold">
              {grounded
                ? 'Updated via Gemini 2.5 Flash + Google Search'
                : 'Updated via Gemini 2.5 Flash (ICMR-NIN)'}
            </span>
            {sources.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                {sources.slice(0, 2).map((s, idx) => (
                  <a
                    key={`${s.uri}_${idx}`}
                    href={s.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 hover:underline"
                  >
                    <Globe className="w-3 h-3" />
                    {s.title.slice(0, 20)}
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-[14px] border border-[#FECACA] bg-[#FEF2F2] p-3 flex items-start justify-between gap-2"
          >
            <div className="flex items-start gap-2 text-[12px] text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleRefreshLive()}
              className="shrink-0 text-[11px] font-bold text-[#991B1B] bg-white border border-[#FECACA] px-2.5 py-1 rounded-[8px] flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        )}
      </div>

      {/* 4 Seasonal Food Group Cards */}
      <div className="space-y-3" data-testid="seasonal-groups-list">
        {SEASONAL_GROUP_META.map((groupMeta) => {
          const items = activeGuide.groups[groupMeta.id] ?? [];
          return (
            <div
              key={groupMeta.id}
              className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-3"
            >
              <div className="flex items-center gap-2 border-b border-[#F3F4F6] pb-2">
                <div className="w-8 h-8 rounded-[12px] bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center shrink-0">
                  <SeasonalGroupIcon groupId={groupMeta.id} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[14px] font-extrabold text-[#111827] leading-tight">
                    {groupMeta.label}
                  </h3>
                  <p className="text-[11px] text-[#6B7280]">{groupMeta.subtitle}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {items.map((item) => {
                  const isAdded = Boolean(addedIds[item.id]);
                  return (
                    <div
                      key={item.id}
                      className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-[#111827] leading-snug">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {item.hindiName} ·{' '}
                            <span className="font-semibold text-[#047857] tabular-nums">
                              {item.indicativeRateLabel}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`seasonal-buy-${item.id}`}
                          onClick={() => handleBuyItem(item)}
                          className={`shrink-0 px-2.5 py-1.5 rounded-[10px] text-[11px] font-bold border transition-colors flex items-center gap-1 ${
                            isAdded
                              ? 'bg-[#059669] text-white border-[#059669]'
                              : 'bg-[#111827] text-white border-[#111827] hover:bg-[#1F2937]'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3 h-3" />
                              Added
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3" />
                              Buy
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-[11px] font-semibold text-[#047857]">
                        Key Nutrients: {item.keyNutrients}
                      </p>
                      <p className="text-[12px] text-[#374151] leading-relaxed">
                        {item.whyEatNow}
                      </p>
                      <p className="text-[11px] text-[#6B7280]">
                        <span className="font-semibold text-[#111827]">Best way:</span>{' '}
                        {item.bestWayToUse}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
