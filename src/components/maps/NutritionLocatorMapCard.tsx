import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import type { IndianCityOption } from '../../types/nutriscan';
import {
  NUTRITION_MAP_CATEGORIES,
  buildNutritionPlaceQuery,
  formatDistanceKm,
  isGmpQuotaError,
  normalizeGooglePlaceResult,
  resolveCityCoordinates,
  type LatLngLiteral,
  type NormalizedGooglePlace,
  type NutritionMapCategoryId,
} from '../../utils/googleMapsHelpers';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

interface PlaceMarkerPinProps {
  place: NormalizedGooglePlace;
  category: NutritionMapCategoryId;
  isSelected: boolean;
  onSelect: (place: NormalizedGooglePlace, marker: google.maps.marker.AdvancedMarkerElement | null) => void;
}

function PlaceMarkerPin({ place, category, isSelected, onSelect }: PlaceMarkerPinProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const catMeta =
    NUTRITION_MAP_CATEGORIES.find((c) => c.id === category) ?? NUTRITION_MAP_CATEGORIES[0];

  return (
    <AdvancedMarker
      ref={markerRef}
      position={place.position}
      title={place.displayName}
      zIndex={isSelected ? 1000 : 10}
      onClick={() => onSelect(place, marker)}
    >
      <Pin
        background={isSelected ? '#111827' : catMeta.pinColor}
        borderColor={isSelected ? '#10B981' : catMeta.pinBorder}
        glyphColor={isSelected ? '#34D399' : catMeta.pinGlyphColor}
        scale={isSelected ? 1.18 : 1.0}
      />
    </AdvancedMarker>
  );
}

function PlaceAutocompleteInput({
  cityLabel,
  center,
  onJumpToPlace,
}: {
  cityLabel: string;
  center: LatLngLiteral;
  onJumpToPlace: (coords: LatLngLiteral, label: string) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement>(null);
  const onJumpRef = useRef(onJumpToPlace);
  onJumpRef.current = onJumpToPlace;

  useEffect(() => {
    if (!placesLib || !containerRef.current) return;
    const host = containerRef.current;
    host.innerHTML = '';

    const autocomplete = new placesLib.PlaceAutocompleteElement({
      includedRegionCodes: ['in'],
    });
    autocomplete.style.width = '100%';
    autocomplete.style.display = 'block';
    autocomplete.locationBias = { center, radius: 30000 };
    host.appendChild(autocomplete);

    let boundsListener: google.maps.MapsEventListener | null = null;
    if (map) {
      const syncBounds = () => {
        const bounds = map.getBounds();
        if (bounds) {
          autocomplete.locationBias = bounds.toJSON();
        }
      };
      syncBounds();
      boundsListener = map.addListener('bounds_changed', syncBounds);
    }

    const handleSelect = (event: Event) => {
      const selectEvent = event as google.maps.places.PlacePredictionSelectEvent;
      if (!selectEvent.placePrediction) return;
      const place = selectEvent.placePrediction.toPlace();
      void place
        .fetchFields({ fields: ['location', 'viewport', 'displayName', 'formattedAddress'] })
        .then(() => {
          if (map && place.viewport) {
            map.fitBounds(place.viewport);
          } else if (map && place.location) {
            map.setCenter(place.location);
            map.setZoom(14);
          }
          const loc = place.location?.toJSON?.();
          if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) {
            onJumpRef.current(loc, place.displayName || place.formattedAddress || cityLabel);
          }
        })
        .catch((err: unknown) => {
          if (isGmpQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        });
    };

    autocomplete.addEventListener('gmp-select', handleSelect);

    return () => {
      if (boundsListener) {
        google.maps.event.removeListener(boundsListener);
      }
      autocomplete.removeEventListener('gmp-select', handleSelect);
      host.innerHTML = '';
    };
  }, [placesLib, map, center.lat, center.lng, cityLabel]);

  return (
    <div className="space-y-1">
      <label className="block text-[10.5px] font-semibold text-[#6B7280] px-0.5">
        Jump to neighborhood or market (Google Places)
      </label>
      <div
        ref={containerRef}
        data-testid="gmp-autocomplete-container"
        aria-label={`Search neighborhood or market in ${cityLabel}`}
        className="min-h-[40px] rounded-[14px] border border-[#E5E7EB] bg-[#F8F9FA] overflow-hidden"
      />
    </div>
  );
}

function ApiStatusQuotaWatcher({
  onAuthFailure,
}: {
  onAuthFailure: (failed: boolean) => void;
}) {
  const status = useApiLoadingStatus();
  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      onAuthFailure(true);
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    } else if (status === APILoadingStatus.FAILED) {
      onAuthFailure(true);
    }
  }, [status, onAuthFailure]);
  return null;
}

export interface NutritionLocatorMapCardProps {
  selectedCity: IndianCityOption;
  defaultCategory?: NutritionMapCategoryId;
  lockedCategory?: NutritionMapCategoryId;
  compact?: boolean;
  onOpenCityPicker?: () => void;
  onNotify?: (message: string) => void;
}

function InnerNutritionLocatorMap({
  selectedCity,
  defaultCategory = 'all_stores',
  lockedCategory,
  compact = false,
  onOpenCityPicker,
  onNotify,
}: NutritionLocatorMapCardProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const cityCenter = useMemo(
    () => resolveCityCoordinates(selectedCity),
    [selectedCity],
  );

  const [category, setCategory] = useState<NutritionMapCategoryId>(
    lockedCategory ?? defaultCategory,
  );
  const [searchCenter, setSearchCenter] = useState<LatLngLiteral>(cityCenter);
  const [areaLabel, setAreaLabel] = useState<string>(selectedCity.label);
  const [userGpsLocation, setUserGpsLocation] = useState<LatLngLiteral | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);

  const [customInput, setCustomInput] = useState('');
  const [submittedCustomQuery, setSubmittedCustomQuery] = useState('');
  const [manualRetryNonce, setManualRetryNonce] = useState(0);

  const [places, setPlaces] = useState<NormalizedGooglePlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [apiAuthError, setApiAuthError] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState<NormalizedGooglePlace | null>(null);
  const [infoAnchorMarker, setInfoAnchorMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const requestIdRef = useRef(0);
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  // Reset center cleanly when user switches city in app settings/picker
  useEffect(() => {
    setSearchCenter(cityCenter);
    setAreaLabel(selectedCity.label);
    setUserGpsLocation(null);
    setSelectedPlace(null);
    setInfoAnchorMarker(null);
    if (map) {
      map.panTo(cityCenter);
      map.setZoom(13);
    }
  }, [cityCenter.lat, cityCenter.lng, selectedCity.label, map]);

  useEffect(() => {
    if (lockedCategory) {
      setCategory(lockedCategory);
    }
  }, [lockedCategory]);

  const activeCategory = lockedCategory ?? category;

  const requestKey = `${activeCategory}|${searchCenter.lat.toFixed(4)},${searchCenter.lng.toFixed(
    4,
  )}|${areaLabel}|${submittedCustomQuery}|${manualRetryNonce}`;

  useEffect(() => {
    if (!placesLib) return;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    const requestId = ++requestIdRef.current;

    const executeSearch = async () => {
      setLoadingPlaces(true);
      setSearchError(null);
      setSelectedPlace(null);
      setInfoAnchorMarker(null);

      try {
        const textQuery = buildNutritionPlaceQuery(
          activeCategory,
          areaLabel,
          submittedCustomQuery,
        );
        const response = await placesLib.Place.searchByText({
          textQuery,
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'businessStatus',
            'rating',
            'userRatingCount',
            'nationalPhoneNumber',
            'googleMapsURI',
          ],
          locationBias: {
            center: { lat: searchCenter.lat, lng: searchCenter.lng },
            radius: 8000,
          },
          maxResultCount: compact ? 6 : 10,
          language: 'en',
          region: 'in',
          internalUsageAttributionIds: ATTRIBUTION_IDS,
        });

        if (cancelled || requestId !== requestIdRef.current) return;
        lastFetchedKeyRef.current = requestKey;

        const rawList = Array.isArray(response?.places) ? response.places : [];
        const normalized = rawList
          .map((p: google.maps.places.Place, idx: number) => normalizeGooglePlaceResult(p, idx))
          .filter((p: NormalizedGooglePlace | null): p is NormalizedGooglePlace => Boolean(p));

        setPlaces(normalized);
        setSearchError(null);
      } catch (err: unknown) {
        if (cancelled || requestId !== requestIdRef.current) return;
        // Latch failed requestKey so reactive renders never auto-retry failed / 429 requests
        lastFetchedKeyRef.current = requestKey;
        setPlaces([]);

        if (isGmpQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setSearchError(
            'Google Maps Places quota limit reached. Please try again later or check your Maps account.',
          );
        } else {
          setSearchError(
            err instanceof Error && err.message
              ? `Could not load live places (${err.message}).`
              : 'Could not load nearby places from Google Maps right now.',
          );
        }
      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          setLoadingPlaces(false);
        }
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
      }
    };

    if (inFlightRef.current?.key === requestKey) {
      return () => {
        cancelled = true;
      };
    }

    const promise = executeSearch();
    inFlightRef.current = { key: requestKey, promise };

    return () => {
      cancelled = true;
    };
  }, [
    placesLib,
    requestKey,
    activeCategory,
    areaLabel,
    submittedCustomQuery,
    searchCenter.lat,
    searchCenter.lng,
    compact,
  ]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      onNotifyRef.current?.('GPS location is not available on this browser.');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserGpsLocation(coords);
        setSearchCenter(coords);
        setAreaLabel('My Current Location');
        setSubmittedCustomQuery('');
        setCustomInput('');
        setLocatingGps(false);
        if (map) {
          map.panTo(coords);
          map.setZoom(14);
        }
        onNotifyRef.current?.('Centered Google Map on your current GPS location');
      },
      () => {
        setLocatingGps(false);
        onNotifyRef.current?.('Location permission was declined. Showing city results instead.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  const handleManualRetry = () => {
    lastFetchedKeyRef.current = null;
    setManualRetryNonce((n) => n + 1);
  };

  const handleSubmitKeywordSearch = (e: React.FormEvent) => {
    e.preventDefault();
    lastFetchedKeyRef.current = null;
    setSubmittedCustomQuery(customInput.trim());
  };

  const handleSelectPlaceFromCard = useCallback(
    (place: NormalizedGooglePlace) => {
      setSelectedPlace(place);
      setInfoAnchorMarker(null);
      if (map) {
        map.panTo(place.position);
        map.setZoom(15);
      }
    },
    [map],
  );

  const visiblePlaces = compact ? places.slice(0, 4) : places;

  return (
    <div
      data-testid="nutrition-locator-map-card"
      className="bg-white rounded-[22px] border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.03)] p-3.5 sm:p-4 space-y-3"
    >
      <ApiStatusQuotaWatcher onAuthFailure={setApiAuthError} />

      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="w-7 h-7 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </span>
            <h3 className="font-display font-bold text-[14.5px] text-[#111827] leading-tight">
              {lockedCategory === 'dietitian'
                ? 'Nearby Registered Dietitians & Clinics'
                : 'Live Google Maps · Healthy Stores & Dietitians'}
            </h3>
          </div>
          <p className="text-[11.5px] text-[#6B7280] mt-1">
            Showing live Google Places around{' '}
            <strong className="text-[#111827]">{areaLabel}</strong>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locatingGps}
            data-testid="gmp-use-gps-btn"
            aria-label="Center map on my GPS location"
            className="h-8 px-2.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:border-[#111827] text-[#111827] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
          >
            {locatingGps ? (
              <Loader2 className="w-3 h-3 animate-spin text-[#059669]" />
            ) : (
              <Compass className="w-3 h-3 text-[#059669]" />
            )}
            <span>GPS</span>
          </button>

          {onOpenCityPicker && (
            <button
              type="button"
              onClick={onOpenCityPicker}
              data-testid="gmp-change-city-btn"
              className="h-8 px-2.5 rounded-full bg-white border border-[#E5E7EB] hover:border-[#111827] text-[#111827] text-[11px] font-semibold transition-colors"
            >
              City
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Chips (unless locked to dietitians) */}
      {!lockedCategory && (
        <div
          role="tablist"
          aria-label="Map place categories"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {NUTRITION_MAP_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`gmp-cat-${cat.id}`}
                onClick={(e) => {
                  setCategory(cat.id);
                  setSubmittedCustomQuery('');
                  e.currentTarget.scrollIntoView({
                    behavior: 'smooth',
                    inline: 'center',
                    block: 'nearest',
                  });
                }}
                className={`h-7.5 px-2.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#F8F9FA] text-[#374151] border border-[#E5E7EB] hover:bg-[#F3F4F6]'
                }`}
              >
                {cat.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Search Area Autocomplete + Custom Keyword Filter */}
      <div className="space-y-2">
        <PlaceAutocompleteInput
          cityLabel={selectedCity.label}
          center={searchCenter}
          onJumpToPlace={(coords, label) => {
            setSearchCenter(coords);
            setAreaLabel(label);
            setSubmittedCustomQuery('');
            onNotifyRef.current?.(`Exploring places near ${label}`);
          }}
        />

        <div className="space-y-1">
          <label
            htmlFor="gmp-keyword-filter-input"
            className="block text-[10.5px] font-semibold text-[#6B7280] px-0.5"
          >
            Filter nearby results by item or specialty
          </label>
          <form onSubmit={handleSubmitKeywordSearch} className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="gmp-keyword-filter-input"
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder={
                  activeCategory === 'dietitian'
                    ? 'e.g. clinical nutritionist, diabetes diet...'
                    : 'e.g. chakki atta, organic dairy, millets...'
                }
                aria-label="Filter nearby places by keyword"
                data-testid="gmp-keyword-input"
                className="w-full h-9 pl-8 pr-3 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-[12px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827]"
              />
            </div>
            <button
              type="submit"
              data-testid="gmp-keyword-submit-btn"
              className="h-9 px-3.5 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11.5px] font-semibold shrink-0 transition-colors"
            >
              Find
            </button>
          </form>
        </div>
      </div>

      {/* Explicit-Height Interactive Google Map Canvas */}
      <div
        data-testid="gmp-map-canvas-wrapper"
        className={`relative w-full overflow-hidden rounded-[18px] border border-[#E5E7EB] bg-[#F3F4F6] ${
          compact ? 'h-[260px] sm:h-[290px]' : 'h-[310px] sm:h-[360px]'
        }`}
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={cityCenter}
          defaultZoom={13}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={!compact}
          internalUsageAttributionIds={ATTRIBUTION_IDS}
          className="w-full h-full"
          style={{ width: '100%', height: '100%' }}
        >
          {/* Optional User GPS Pin */}
          {userGpsLocation && (
            <AdvancedMarker position={userGpsLocation} title="Your GPS location" zIndex={900}>
              <Pin background="#2563EB" borderColor="#FFFFFF" glyphColor="#FFFFFF" scale={0.9} />
            </AdvancedMarker>
          )}

          {/* Live Google Places Markers */}
          {places.map((place) => (
            <PlaceMarkerPin
              key={place.id}
              place={place}
              category={activeCategory}
              isSelected={selectedPlace?.id === place.id}
              onSelect={(p, marker) => {
                setSelectedPlace(p);
                setInfoAnchorMarker(marker);
                if (map) {
                  map.panTo(p.position);
                }
              }}
            />
          ))}

          {/* Interactive InfoWindow for Selected Place */}
          {selectedPlace && (
            <InfoWindow
              anchor={infoAnchorMarker ?? undefined}
              position={infoAnchorMarker ? undefined : selectedPlace.position}
              onCloseClick={() => {
                setSelectedPlace(null);
                setInfoAnchorMarker(null);
              }}
            >
              <div className="max-w-[230px] p-0.5 space-y-1.5 text-[#111827]">
                <p className="font-display font-bold text-[13px] leading-snug">
                  {selectedPlace.displayName}
                </p>
                <p className="text-[11px] text-[#4B5563] leading-snug">
                  {selectedPlace.formattedAddress}
                </p>
                <div className="flex items-center gap-2 flex-wrap text-[11px]">
                  {selectedPlace.rating !== null && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-[#B45309]">
                      <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                      {selectedPlace.rating.toFixed(1)}
                      {selectedPlace.userRatingCount !== null
                        ? ` (${selectedPlace.userRatingCount})`
                        : ''}
                    </span>
                  )}
                  <span className="text-[#059669] font-semibold">
                    {formatDistanceKm(searchCenter, selectedPlace.position)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 pt-0.5">
                  <a
                    href={selectedPlace.googleMapsURI}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111827] text-white text-[10.5px] font-semibold"
                  >
                    <Navigation className="w-2.5 h-2.5" />
                    <span>Directions</span>
                  </a>
                  {selectedPlace.telHref && (
                    <a
                      href={selectedPlace.telHref}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F3F4F6] text-[#111827] text-[10.5px] font-semibold"
                    >
                      <Phone className="w-2.5 h-2.5" />
                      <span>Call</span>
                    </a>
                  )}
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>

        {loadingPlaces && (
          <div className="absolute top-2.5 right-2.5 z-10 px-2.5 py-1 rounded-full bg-white/95 border border-[#E5E7EB] shadow-xs text-[11px] font-semibold text-[#111827] inline-flex items-center gap-1.5">
            <Loader2 className="w-3 h-3 animate-spin text-[#059669]" />
            <span>Loading Places...</span>
          </div>
        )}
      </div>

      {/* Live Places Status & Cards List */}
      {apiAuthError && (
        <div
          data-testid="gmp-auth-error-card"
          className="rounded-[16px] bg-[#FEF2F2] border border-[#FECACA] p-3 text-[12px] text-[#991B1B]"
        >
          Unable to authorize Google Maps Platform right now. Please verify the API key or quota.
        </div>
      )}

      {searchError && (
        <div
          data-testid="gmp-search-error-card"
          className="rounded-[16px] bg-[#FFFBEB] border border-[#FDE68A] p-3 flex items-center justify-between gap-2 text-[12px] text-[#92400E]"
        >
          <span>{searchError}</span>
          <button
            type="button"
            onClick={handleManualRetry}
            className="h-7 px-2.5 rounded-full bg-[#111827] text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loadingPlaces && !searchError && visiblePlaces.length === 0 && (
        <div
          data-testid="gmp-empty-places-card"
          className="rounded-[16px] bg-[#F8F9FA] border border-[#E5E7EB] p-3 text-center text-[12px] text-[#6B7280]"
        >
          No matching Google Places found right here. Try another category or broader area search.
        </div>
      )}

      {visiblePlaces.length > 0 && (
        <div className="space-y-2" data-testid="gmp-places-results-list">
          <div className="flex items-center justify-between px-0.5 text-[11px] text-[#6B7280]">
            <span>
              {places.length} live Google {places.length === 1 ? 'Place' : 'Places'} found
            </span>
            <button
              type="button"
              onClick={handleManualRetry}
              className="inline-flex items-center gap-1 font-semibold text-[#111827] hover:text-[#059669]"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
            {visiblePlaces.map((place) => {
              const isSelected = selectedPlace?.id === place.id;
              return (
                <article
                  key={place.id}
                  data-testid={`gmp-place-card-${place.id}`}
                  className={`rounded-[16px] border p-3 transition-colors space-y-2 ${
                    isSelected
                      ? 'bg-[#ECFDF5]/60 border-[#10B981]'
                      : 'bg-[#F8F9FA] border-[#E5E7EB]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectPlaceFromCard(place)}
                      className="text-left min-w-0 flex-1"
                    >
                      <h4 className="font-display font-bold text-[13px] text-[#111827] leading-snug truncate">
                        {place.displayName}
                      </h4>
                      <p className="text-[11px] text-[#6B7280] truncate mt-0.5">
                        {place.formattedAddress}
                      </p>
                    </button>

                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      {place.rating !== null && (
                        <span className="rounded-full bg-white border border-[#E5E7EB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309] inline-flex items-center gap-0.5 tabular-nums">
                          <span>{place.rating.toFixed(1)}</span>
                          <Star className="w-2.5 h-2.5 fill-[#F59E0B] text-[#F59E0B]" />
                        </span>
                      )}
                      <span className="text-[10.5px] font-semibold text-[#059669] tabular-nums">
                        {formatDistanceKm(searchCenter, place.position)}
                      </span>
                    </div>
                  </div>

                  {place.attributions.length > 0 && (
                    <p className="text-[10px] text-[#6B7280]">
                      Source:{' '}
                      {place.attributions.map((attr, idx) => (
                        <span key={`${attr.provider}_${idx}`}>
                          {idx > 0 ? ', ' : ''}
                          {attr.providerURI ? (
                            <a
                              href={attr.providerURI}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline"
                            >
                              {attr.provider}
                            </a>
                          ) : (
                            attr.provider
                          )}
                        </span>
                      ))}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectPlaceFromCard(place)}
                      className="h-7 px-3 rounded-full bg-white border border-[#E5E7EB] hover:border-[#111827] text-[#111827] text-[11px] font-semibold transition-colors"
                    >
                      Pin on Map
                    </button>
                    {place.telHref && (
                      <a
                        href={place.telHref}
                        className="h-7 px-3 rounded-full bg-white border border-[#E5E7EB] hover:border-[#111827] text-[#111827] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Call</span>
                      </a>
                    )}
                    <a
                      href={place.googleMapsURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7 px-3 rounded-full bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-semibold inline-flex items-center gap-1 ml-auto transition-colors"
                    >
                      <span>Open Maps</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function NutritionLocatorMapCard(props: NutritionLocatorMapCardProps) {
  if (!MAPS_API_KEY) {
    return (
      <div
        data-testid="gmp-missing-key-card"
        className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 space-y-2 text-[12.5px] text-[#374151]"
      >
        <div className="flex items-center gap-2 font-display font-bold text-[#111827]">
          <MapPin className="w-4 h-4 text-[#059669]" />
          <span>Interactive Google Maps Setup Pending</span>
        </div>
        <p className="text-[12px] text-[#6B7280]">
          Google Maps Platform API key is not configured in this build environment yet. Once
          configured, live nearby grocery stores, sabzi mandis, dairy booths, and Registered
          Dietitians will load here.
        </p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
      <InnerNutritionLocatorMap {...props} />
    </APIProvider>
  );
}
