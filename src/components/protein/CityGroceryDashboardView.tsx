import { useMemo } from 'react';
import {
  Apple,
  Award,
  Droplets,
  ExternalLink,
  Globe,
  Leaf,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Wheat,
} from 'lucide-react';
import type {
  AiCoachGroundingSource,
  FoodEncyclopediaItem,
  IndianCityOption,
} from '../../types/nutriscan';
import {
  formatInrPrice,
  type ResolvedProteinRow,
} from '../../utils/affordableProteinEngine';
import {
  cityGroceryCardItemToBuyFood,
  QUICK_CITY_CHIPS,
  type CityGroceryIntelligence,
} from '../../utils/cityGroceryBudgetEngine';
import { ALL_INDIA_CITIES } from '../../utils/foodEncyclopediaEngine';

interface CityGroceryDashboardViewProps {
  selectedCity: IndianCityOption;
  intelligence: CityGroceryIntelligence;
  topProteinRows: ResolvedProteinRow[];
  refreshing: boolean;
  sources: AiCoachGroundingSource[];
  error: string | null;
  onSelectCity: (city: IndianCityOption) => void;
  onOpenAllCities: () => void;
  onRefreshIntel: () => void;
  onAddFoodToBuy: (food: FoodEncyclopediaItem) => void;
  onAddProteinRowToBuy: (row: ResolvedProteinRow) => void;
}

function FssaiVegBadge({ isVeg = true }: { isVeg?: boolean }) {
  return (
    <span
      className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 ${
        isVeg ? 'border-[#10B981]' : 'border-[#DC2626]'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${isVeg ? 'bg-[#10B981]' : 'bg-[#DC2626]'}`}
      />
    </span>
  );
}

export function CityGroceryDashboardView({
  selectedCity,
  intelligence,
  topProteinRows,
  refreshing,
  sources,
  error,
  onSelectCity,
  onOpenAllCities,
  onRefreshIntel,
  onAddFoodToBuy,
  onAddProteinRowToBuy,
}: CityGroceryDashboardViewProps) {
  const quickCities = useMemo(() => {
    return QUICK_CITY_CHIPS.map((label) =>
      ALL_INDIA_CITIES.find((c) => c.label === label),
    ).filter((c): c is IndianCityOption => Boolean(c));
  }, []);

  const top5Proteins = useMemo(() => topProteinRows.slice(0, 5), [topProteinRows]);

  return (
    <div className="space-y-3" data-testid="city-grocery-dashboard">
      {/* Quick All-India City Chips & Live Refresh Bar */}
      <section className="rounded-[22px] bg-white border border-[#E5E7EB] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
              {intelligence.season} Season · Local Mandi &amp; Dairy Intel
            </p>
            <h2 className="font-display font-extrabold text-[15px] text-[#111827] truncate">
              {intelligence.cityLabel}
            </h2>
          </div>

          <button
            type="button"
            data-testid="city-grocery-refresh-btn"
            disabled={refreshing}
            onClick={onRefreshIntel}
            className="h-8 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] disabled:opacity-60 text-white text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
          >
            {refreshing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{refreshing ? 'Updating...' : 'Live Mandi Intel'}</span>
          </button>
        </div>

        {/* Quick City Chips */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          data-testid="city-quick-chips"
        >
          {quickCities.map((city) => {
            const active = selectedCity.label === city.label;
            return (
              <button
                key={city.label}
                type="button"
                data-testid={`city-chip-${city.city.toLowerCase().replace(/\s+/g, '_')}`}
                onClick={() => onSelectCity(city)}
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold border shrink-0 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F8F9FA] text-[#374151] border-[#E5E7EB] hover:border-[#111827]'
                }`}
              >
                {city.label}
              </button>
            );
          })}
          <button
            type="button"
            data-testid="city-chip-all-india"
            onClick={onOpenAllCities}
            className="h-7 px-2.5 rounded-full text-[11px] font-bold border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] shrink-0 whitespace-nowrap inline-flex items-center gap-1"
          >
            <MapPin className="w-3 h-3" />
            <span>All States ▾</span>
          </button>
        </div>

        {/* Live Grounded Note & Sources */}
        {intelligence.grounded && (
          <div
            data-testid="city-grocery-grounded-banner"
            className="rounded-2xl bg-[#ECFDF5]/70 border border-[#A7F3D0] p-2.5 space-y-1.5"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#047857]">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>Google-Grounded {intelligence.city} Mandi &amp; Retail Data</span>
            </div>
            <p className="text-[11.5px] text-[#374151] leading-snug">{intelligence.note}</p>
            {sources.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sources.map((src, idx) => (
                  <a
                    key={`${src.uri}_${idx}`}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#D1FAE5] text-[10.5px] font-semibold text-[#111827]"
                  >
                    <span className="truncate max-w-[140px]">{src.title}</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0 text-[#6B7280]" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="text-[11.5px] font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2">
            {error}
          </p>
        )}
      </section>

      {/* CARD 1: LOCAL DAIRY PRODUCTS */}
      <section
        data-testid="city-card-dairy"
        className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-[14.5px] text-[#111827]">
                1. Local Dairy Products
              </h3>
              <p
                data-testid="city-dairy-brands-summary"
                className="text-[11.5px] font-semibold text-[#1D4ED8] truncate"
              >
                {intelligence.dairyBrandsSummary}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[10.5px] font-bold shrink-0">
            State Dairy
          </span>
        </div>

        <div className="space-y-2">
          {intelligence.dairyItems.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB]/80 p-2.5 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <FssaiVegBadge isVeg />
                  <p className="text-[13px] font-bold text-[#111827] truncate">{item.name}</p>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5 leading-snug">{item.note}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#FEF2F2] text-[#B91C1C] text-[10.5px] font-bold">
                    {item.proteinPer100.toFixed(1)}g Protein
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-[#E5E7EB] text-[#111827] text-[10.5px] font-bold">
                    ~{formatInrPrice(item.priceInr)} {item.unitLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAddFoodToBuy(
                    cityGroceryCardItemToBuyFood({
                      id: item.id,
                      name: item.name,
                      regionalName: item.brandHighlight,
                      category: 'Dairy',
                      brandName: item.brandHighlight,
                      photoUrl: item.photoUrl,
                      proteinPer100: item.proteinPer100,
                      note: item.note,
                    }),
                  )
                }
                className="h-8 px-2.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <Plus className="w-3 h-3" />
                <span>Buy</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* CARD 2: SEASONAL VEGETABLES (BUDGET-FRIENDLY) */}
      <section
        data-testid="city-card-vegetables"
        className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-[14.5px] text-[#111827]">
                2. Seasonal Vegetables (Budget-Friendly)
              </h3>
              <p className="text-[11.5px] text-[#6B7280]">
                Freshest {intelligence.season.toLowerCase()} sabziyan in {intelligence.city}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-[10.5px] font-bold shrink-0">
            {intelligence.season}
          </span>
        </div>

        <div className="space-y-2">
          {intelligence.seasonalVegetables.map((veg) => (
            <div
              key={veg.id}
              className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB]/80 p-2.5 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <FssaiVegBadge isVeg />
                  <p className="text-[13px] font-bold text-[#111827] truncate">{veg.name}</p>
                </div>
                <p className="text-[11px] font-semibold text-[#047857] mt-0.5">
                  {veg.keyNutrients}
                </p>
                <p className="text-[11px] text-[#6B7280] leading-snug">{veg.benefit}</p>
              </div>

              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="px-2 py-0.5 rounded-lg bg-white border border-[#E5E7EB] text-[#111827] text-[11.5px] font-extrabold whitespace-nowrap">
                  ~₹{veg.priceInr} {veg.priceUnit.replace('₹', '')}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAddFoodToBuy(
                      cityGroceryCardItemToBuyFood({
                        id: veg.id,
                        name: veg.name,
                        regionalName: veg.regionalName,
                        category: 'Vegetables (Sabzi)',
                        brandName: `${intelligence.city} Sabzi Mandi`,
                        photoUrl: veg.photoUrl,
                        proteinPer100: veg.proteinPer100,
                        fiberPer100: veg.fiberPer100,
                        note: veg.benefit,
                      }),
                    )
                  }
                  className="h-7 px-2.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  <span>Buy</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CARD 3: SEASONAL FRUITS */}
      <section
        data-testid="city-card-fruits"
        className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
              <Apple className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-[14.5px] text-[#111827]">
                3. Seasonal Fruits
              </h3>
              <p className="text-[11.5px] text-[#6B7280]">
                Best-value vitamin &amp; fiber fruits in {intelligence.city}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] text-[10.5px] font-bold shrink-0">
            Fresh Picks
          </span>
        </div>

        <div className="space-y-2">
          {intelligence.seasonalFruits.map((fruit) => (
            <div
              key={fruit.id}
              className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB]/80 p-2.5 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <FssaiVegBadge isVeg />
                  <p className="text-[13px] font-bold text-[#111827] truncate">{fruit.name}</p>
                </div>
                <p className="text-[11px] font-semibold text-[#B45309] mt-0.5">
                  {fruit.keyNutrients}
                </p>
                <p className="text-[11px] text-[#6B7280] leading-snug">{fruit.benefit}</p>
              </div>

              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="px-2 py-0.5 rounded-lg bg-white border border-[#E5E7EB] text-[#111827] text-[11.5px] font-extrabold whitespace-nowrap">
                  ~₹{fruit.priceInr} {fruit.priceUnit.replace('₹', '')}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAddFoodToBuy(
                      cityGroceryCardItemToBuyFood({
                        id: fruit.id,
                        name: fruit.name,
                        regionalName: fruit.regionalName,
                        category: 'Fruits (Phal)',
                        brandName: `${intelligence.city} Fruit Mandi`,
                        photoUrl: fruit.photoUrl,
                        proteinPer100: fruit.proteinPer100,
                        fiberPer100: fruit.fiberPer100,
                        note: fruit.benefit,
                      }),
                    )
                  }
                  className="h-7 px-2.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  <span>Buy</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CARD 4: LOCAL GRAINS & MILLETS */}
      <section
        data-testid="city-card-grains"
        className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] flex items-center justify-center shrink-0">
              <Wheat className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-[14.5px] text-[#111827]">
                4. Local Grains &amp; Millets
              </h3>
              <p className="text-[11.5px] text-[#6B7280]">
                Regional staples &amp; high-fiber millets in {intelligence.state}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[#374151] text-[10.5px] font-bold shrink-0">
            ₹/kg Rates
          </span>
        </div>

        <div className="space-y-2">
          {intelligence.localGrains.map((grain) => (
            <div
              key={grain.id}
              className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB]/80 p-2.5 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <FssaiVegBadge isVeg />
                  <p className="text-[13px] font-bold text-[#111827] truncate">{grain.name}</p>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5 leading-snug">{grain.note}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#FEF2F2] text-[#B91C1C] text-[10.5px] font-bold">
                    {grain.proteinPer100.toFixed(1)}g Protein
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#FFFBEB] text-[#B45309] text-[10.5px] font-bold">
                    {grain.fiberPer100.toFixed(1)}g Fiber
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="px-2 py-0.5 rounded-lg bg-white border border-[#E5E7EB] text-[#111827] text-[11.5px] font-extrabold whitespace-nowrap">
                  ~₹{grain.pricePerKgInr}/kg
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAddFoodToBuy(
                      cityGroceryCardItemToBuyFood({
                        id: grain.id,
                        name: grain.name,
                        regionalName: grain.regionalName,
                        category: 'Grains & Roti',
                        brandName: `${intelligence.city} Grain Mandi`,
                        photoUrl: grain.photoUrl,
                        proteinPer100: grain.proteinPer100,
                        fiberPer100: grain.fiberPer100,
                        note: grain.note,
                      }),
                    )
                  }
                  className="h-7 px-2.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  <span>Buy</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CARD 5: TOP 5 AFFORDABLE PROTEIN SOURCES IN CITY */}
      <section
        data-testid="city-card-top-proteins"
        className="rounded-[22px] bg-white border border-[#E5E7EB] p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-[14.5px] text-[#111827]">
                5. Top 5 Affordable Protein Sources
              </h3>
              <p className="text-[11.5px] text-[#6B7280]">
                Ranked by grams of protein per ₹10 in {intelligence.city}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-[10.5px] font-bold shrink-0">
            Best / ₹10
          </span>
        </div>

        <div className="space-y-2">
          {top5Proteins.map((row, idx) => (
            <div
              key={row.item.id}
              className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB]/80 p-2.5 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-full bg-[#111827] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <FssaiVegBadge isVeg={row.item.isVeg} />
                    <p className="text-[13px] font-bold text-[#111827] truncate">
                      {row.item.name}
                    </p>
                  </div>
                  <p className="text-[11px] text-[#6B7280]">
                    {row.item.proteinPer100.toFixed(1)}g protein · ~
                    {formatInrPrice(row.pricePer100Inr)}/{row.item.unitKind === 'ml' ? '100ml' : '100g'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[11px] font-extrabold whitespace-nowrap">
                  {row.proteinPer10Inr.toFixed(1)}g/₹10
                </span>
                <button
                  type="button"
                  onClick={() => onAddProteinRowToBuy(row)}
                  className="h-7 px-2.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[10.5px] font-bold whitespace-nowrap"
                >
                  + Buy
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
