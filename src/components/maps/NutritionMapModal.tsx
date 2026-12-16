import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, MapPin, Search, X } from 'lucide-react';
import {
  getSelectedCityForUser,
  saveSelectedCityForUser,
} from '../../services/buyListService';
import type { IndianCityOption, UserAccount } from '../../types/nutriscan';
import { ALL_INDIA_CITIES } from '../../utils/foodEncyclopediaEngine';
import type { NutritionMapCategoryId } from '../../utils/googleMapsHelpers';
import { NutritionLocatorMapCard } from './NutritionLocatorMapCard';

interface NutritionMapModalProps {
  account: UserAccount;
  initialCategory?: NutritionMapCategoryId;
  onClose: () => void;
}

export function NutritionMapModal({
  account,
  initialCategory = 'all_stores',
  onClose,
}: NutritionMapModalProps) {
  const [selectedCity, setSelectedCity] = useState<IndianCityOption>(() =>
    getSelectedCityForUser(account.id),
  );
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cityPickerOpen) setCityPickerOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cityPickerOpen, onClose]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filteredCities = ALL_INDIA_CITIES.filter((c) => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.city.toLowerCase().includes(q) ||
      c.state.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q)
    );
  });

  const handleSelectCity = (city: IndianCityOption) => {
    setSelectedCity(city);
    saveSelectedCityForUser(account.id, city);
    setCityPickerOpen(false);
    setCitySearch('');
    setToast(`Map updated for ${city.label}`);
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#ECEEF2]/95 flex justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nutrition-map-modal-title"
      data-testid="nutrition-map-modal"
    >
      <div className="w-full max-w-[430px] h-full bg-[#F8F9FA] flex flex-col overflow-hidden sm:my-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[32px] sm:shadow-2xl sm:border sm:border-[#E5E7EB] relative">
        {/* Sticky White Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Dashboard"
              data-testid="nutrition-map-back-btn"
              className="w-9 h-9 rounded-full bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1
              id="nutrition-map-modal-title"
              className="font-display font-bold text-[15.5px] sm:text-[16.5px] text-[#111827] tracking-tight truncate"
            >
              Stores &amp; RD Map
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setCityPickerOpen(true)}
            data-testid="nutrition-map-city-btn"
            className="h-8 px-3 rounded-full bg-white border border-[#E5E7EB] hover:border-[#9CA3AF] text-[#111827] text-[12px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
            <span className="max-w-[115px] truncate">{selectedCity.label}</span>
            <ChevronDown className="w-3 h-3 text-[#6B7280] shrink-0" />
          </button>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          <NutritionLocatorMapCard
            selectedCity={selectedCity}
            defaultCategory={initialCategory}
            onOpenCityPicker={() => setCityPickerOpen(true)}
            onNotify={setToast}
          />
        </main>

        {/* Toast Notification */}
        {toast && (
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-[#111827] text-white text-[12px] font-semibold shadow-lg whitespace-nowrap">
            {toast}
          </div>
        )}

        {/* City Picker Sheet */}
        {cityPickerOpen && (
          <div
            className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
            role="dialog"
            aria-modal="true"
            aria-label="Choose Indian city for map"
          >
            <div className="w-full max-w-[400px] max-h-[82vh] bg-white rounded-[26px] border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
                <h2 className="font-display font-bold text-[15.5px] text-[#111827]">
                  Select Indian City
                </h2>
                <button
                  type="button"
                  onClick={() => setCityPickerOpen(false)}
                  aria-label="Close city picker"
                  className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111827]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 border-b border-[#E5E7EB]">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    placeholder="Search city or state..."
                    className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] text-[#111827]"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filteredCities.map((city) => {
                  const active = city.label === selectedCity.label;
                  return (
                    <button
                      key={city.label}
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className={`w-full px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between text-[13px] transition-colors ${
                        active
                          ? 'bg-[#111827] text-white font-semibold'
                          : 'hover:bg-[#F3F4F6] text-[#111827]'
                      }`}
                    >
                      <span>{city.label}</span>
                      <span
                        className={`text-[11px] ${
                          active ? 'text-[#34D399]' : 'text-[#6B7280]'
                        }`}
                      >
                        {city.state}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
