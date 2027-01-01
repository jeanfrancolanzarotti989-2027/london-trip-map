import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Home,
  Inbox,
  Landmark,
  Layers,
  MapPin,
  Maximize2,
  Moon,
  Navigation,
  PlaneLanding,
  PlaneTakeoff,
  Plus,
  ShoppingBag,
  TrainFront,
  Trees,
  Users,
  Utensils,
  X,
  Mountain,
  GraduationCap,
  Castle,
  Building2,
} from 'lucide-react';
import {
  DAY_COLORS,
  HOME_PLACE,
  INITIAL_DAYS,
  INITIAL_PLACES,
  SIDE_TRIPS,
  findNearestLondonDay,
  formatDist,
  haversineKm,
  parseCoordsFromInput,
  type DayMode,
  type PlaceKind,
  type TripDay,
  type TripPlace,
} from './data/londonTrip';

type ViewSelection = 'all' | 'inbox' | string; // string = TripDay.id

const KIND_ICON: Record<PlaceKind, typeof Landmark> = {
  sight: Landmark,
  food: Utensils,
  transit: TrainFront,
  night: Moon,
  park: Trees,
  shop: ShoppingBag,
  home: Home,
};

const KIND_LABEL: Record<PlaceKind, string> = {
  sight: '景点',
  food: '餐饮',
  transit: '铁道',
  night: '夜店',
  park: '公园',
  shop: '逛街',
  home: '住处',
};

const MODE_ICON: Record<Exclude<DayMode, 'travel'>, typeof Building2> = {
  london: Building2,
  oxford: GraduationCap,
  cliffs: Mountain,
  edinburgh: Castle,
};

const MODE_LABEL: Record<Exclude<DayMode, 'travel'>, string> = {
  london: '伦敦',
  oxford: '牛津',
  cliffs: '白崖',
  edinburgh: '爱丁堡',
};

interface MapControllerProps {
  selection: ViewSelection;
  places: TripPlace[];
  selectedPlace: TripPlace | null;
  showTransit: boolean;
  fitNonce: number;
  includeFar: boolean;
}

function MapController({
  selection,
  places,
  selectedPlace,
  showTransit,
  fitNonce,
  includeFar,
}: MapControllerProps) {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const transitRef = useRef<google.maps.TransitLayer | null>(null);

  // Transit layer
  useEffect(() => {
    if (!map) return;
    if (!transitRef.current) transitRef.current = new google.maps.TransitLayer();
    transitRef.current.setMap(showTransit ? map : null);
    return () => transitRef.current?.setMap(null);
  }, [map, showTransit]);

  // Route polylines for active day (or all London days when 'all')
  useEffect(() => {
    if (!map) return;
    polylinesRef.current.forEach((l) => l.setMap(null));
    polylinesRef.current = [];

    const dayGroups = new Map<string, TripPlace[]>();
    places.forEach((p) => {
      if (p.dayId === 'inbox') return;
      if (selection !== 'all' && p.dayId !== selection) return;
      const arr = dayGroups.get(p.dayId) ?? [];
      arr.push(p);
      dayGroups.set(p.dayId, arr);
    });

    dayGroups.forEach((stops, dId) => {
      if (stops.length < 2) return;
      const line = new google.maps.Polyline({
        path: stops.map((s) => s.position),
        geodesic: true,
        strokeColor: DAY_COLORS[dId] ?? '#2563eb',
        strokeOpacity: selection === 'all' ? 0.5 : 0.85,
        strokeWeight: selection === 'all' ? 2.5 : 3.5,
        map,
      });
      polylinesRef.current.push(line);
    });

    return () => {
      polylinesRef.current.forEach((l) => l.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, places, selection]);

  // Auto-fit bounds on day change or manual fit
  useEffect(() => {
    if (!map) return;
    let targets: TripPlace[] = [];
    if (selection === 'all') {
      targets = includeFar ? places : places.filter((p) => p.id !== 17);
    } else if (selection === 'inbox') {
      targets = places.filter((p) => p.dayId === 'inbox');
    } else {
      targets = places.filter((p) => p.dayId === selection);
    }
    if (!targets.length) {
      map.panTo(HOME_PLACE.position);
      map.setZoom(13);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    targets.forEach((p) => bounds.extend(p.position));
    if (targets.length === 1) {
      bounds.extend(HOME_PLACE.position);
    }
    map.fitBounds(bounds, { top: 72, right: 48, bottom: 72, left: 48 });
  }, [map, selection, fitNonce, includeFar]);

  // Pan on specific stop click
  useEffect(() => {
    if (!map || !selectedPlace) return;
    map.panTo(selectedPlace.position);
    if ((map.getZoom() ?? 13) < 14) map.setZoom(15);
  }, [map, selectedPlace]);

  return null;
}

export default function App() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

  const [authError, setAuthError] = useState<string | null>(null);
  const [days, setDays] = useState<TripDay[]>(INITIAL_DAYS);
  const [places, setPlaces] = useState<TripPlace[]>(INITIAL_PLACES);
  const [selection, setSelection] = useState<ViewSelection>('02-01');
  const [kindFilter, setKindFilter] = useState<PlaceKind | 'all'>('all');
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);

  // Map UI state
  const [showTransit, setShowTransit] = useState(true);
  const [showContextDots, setShowContextDots] = useState(true);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [fitNonce, setFitNonce] = useState(0);
  const [includeFar, setIncludeFar] = useState(false);

  // Add place drawer + click-on-map pick mode
  const [addOpen, setAddOpen] = useState(false);
  const [pickOnMap, setPickOnMap] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftKind, setDraftKind] = useState<PlaceKind>('sight');
  const [draftLink, setDraftLink] = useState('');
  const [draftCoords, setDraftCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [draftDay, setDraftDay] = useState<string>('inbox');

  // Reassign dropdown open state
  const [movingId, setMovingId] = useState<number | null>(null);

  useEffect(() => {
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
      setAuthError('Google Maps 鉴权失败，请检查密钥限制或配额。');
    };
  }, []);

  const currentDay = useMemo(
    () => days.find((d) => d.id === selection) ?? null,
    [days, selection]
  );

  const selectedPlace = useMemo(() => {
    if (selectedPlaceId === HOME_PLACE.id) return HOME_PLACE;
    return places.find((p) => p.id === selectedPlaceId) ?? null;
  }, [places, selectedPlaceId]);

  const inboxCount = useMemo(
    () => places.filter((p) => p.dayId === 'inbox').length,
    [places]
  );

  const activeStops = useMemo(() => {
    let list: TripPlace[];
    if (selection === 'all') list = places;
    else list = places.filter((p) => p.dayId === selection);
    if (kindFilter !== 'all') list = list.filter((p) => p.kind === kindFilter);
    return list;
  }, [places, selection, kindFilter]);

  const activeRouteKm = useMemo(() => {
    if (selection === 'all' || selection === 'inbox' || activeStops.length < 2) return 0;
    let sum = 0;
    for (let i = 1; i < activeStops.length; i++) {
      sum += haversineKm(activeStops[i - 1].position, activeStops[i].position);
    }
    return sum;
  }, [activeStops, selection]);

  const nearestSuggestion = useMemo(() => {
    if (!draftCoords) return null;
    return findNearestLondonDay(draftCoords, places, days);
  }, [draftCoords, places, days]);

  // Actions
  const toggleVisited = (id: number) => {
    setPlaces((prev) => prev.map((p) => (p.id === id ? { ...p, visited: !p.visited } : p)));
  };

  const moveStopOrder = (id: number, dir: -1 | 1) => {
    setPlaces((prev) => {
      const target = prev.find((p) => p.id === id);
      if (!target) return prev;
      const sameDayIndices = prev
        .map((p, idx) => (p.dayId === target.dayId ? idx : -1))
        .filter((i) => i !== -1);
      const posInDay = sameDayIndices.indexOf(prev.findIndex((p) => p.id === id));
      const swapPos = posInDay + dir;
      if (swapPos < 0 || swapPos >= sameDayIndices.length) return prev;
      const next = [...prev];
      const iA = sameDayIndices[posInDay];
      const iB = sameDayIndices[swapPos];
      [next[iA], next[iB]] = [next[iB], next[iA]];
      return next;
    });
  };

  const reassignPlaceDay = (id: number, newDayId: string) => {
    setPlaces((prev) => prev.map((p) => (p.id === id ? { ...p, dayId: newDayId } : p)));
    setMovingId(null);
  };

  const setDayMode = (dayId: string, mode: DayMode) => {
    setDays((prev) => prev.map((d) => (d.id === dayId ? { ...d, mode } : d)));
  };

  const handleLinkInput = (val: string) => {
    setDraftLink(val);
    const parsed = parseCoordsFromInput(val);
    if (parsed) {
      setDraftCoords(parsed);
      const near = findNearestLondonDay(parsed, places, days);
      if (near) setDraftDay(near.dayId);
    }
  };

  const handleCreatePlace = () => {
    if (!draftName.trim() || !draftCoords) return;
    const newId = Math.max(...places.map((p) => p.id), 100) + 1;
    const item: TripPlace = {
      id: newId,
      name: draftName.trim(),
      cn: '',
      kind: draftKind,
      addr: `${draftCoords.lat.toFixed(4)}, ${draftCoords.lng.toFixed(4)}`,
      position: draftCoords,
      url:
        draftLink.startsWith('http')
          ? draftLink.trim()
          : `https://www.google.com/maps/search/?api=1&query=${draftCoords.lat},${draftCoords.lng}`,
      dayId: draftDay,
    };
    setPlaces((prev) => [...prev, item]);
    setSelection(draftDay);
    setSelectedPlaceId(newId);
    setAddOpen(false);
    setPickOnMap(false);
    setDraftName('');
    setDraftLink('');
    setDraftCoords(null);
  };

  const getDirUrl = (place: TripPlace) => {
    const dayStops = places.filter((p) => p.dayId === place.dayId);
    const idx = dayStops.findIndex((p) => p.id === place.id);
    const origin = idx > 0 ? dayStops[idx - 1].position : HOME_PLACE.position;
    const dist = haversineKm(origin, place.position);
    const mode = dist < 1.5 ? 'walking' : 'transit';
    return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${place.position.lat},${place.position.lng}&travelmode=${mode}`;
  };

  const londonDays = useMemo(() => days.filter((d) => d.mode === 'london'), [days]);

  return (
    <div className="h-full flex flex-col lg:flex-row bg-white text-zinc-900 overflow-hidden">
      {/* ==================== LEFT WORKSPACE SIDEBAR ==================== */}
      <aside className="order-2 lg:order-1 h-[46vh] lg:h-full lg:w-[390px] xl:w-[410px] shrink-0 border-t lg:border-t-0 lg:border-r border-zinc-200 flex flex-col bg-white z-20">
        {/* Minimal Header */}
        <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-zinc-900">London</h1>
              <span className="text-xs text-zinc-400 font-medium">1/31 – 2/10</span>
            </div>
            <div className="flex items-center gap-2.5 mt-0.5 text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <PlaneLanding className="w-3 h-3" /> LHR 18:35
              </span>
              <span className="inline-flex items-center gap-1">
                <PlaneTakeoff className="w-3 h-3" /> LGW 11:35
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              setAddOpen((v) => !v);
              setPickOnMap(false);
            }}
            title="添加地点"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
              addOpen
                ? 'bg-zinc-900 text-white'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            {addOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </button>
        </div>

        {/* Inline Quick-Add Drawer (Only visible when + clicked) */}
        {addOpen && (
          <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-200 space-y-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="地点名称"
                className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-white border border-zinc-200 focus:outline-none focus:border-zinc-900"
              />
              <select
                value={draftKind}
                onChange={(e) => setDraftKind(e.target.value as PlaceKind)}
                className="text-xs px-2 py-1.5 rounded-lg bg-white border border-zinc-200 text-zinc-700"
              >
                {(['sight', 'food', 'shop', 'transit', 'park', 'night'] as PlaceKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={draftLink}
                onChange={(e) => handleLinkInput(e.target.value)}
                placeholder="粘贴 Google Maps 链接或坐标"
                className="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-white border border-zinc-200 focus:outline-none focus:border-zinc-900"
              />
              <button
                onClick={() => setPickOnMap((v) => !v)}
                title="在地图上点选位置"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 shrink-0 transition ${
                  pickOnMap
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{pickOnMap ? '点地图' : '选点'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <select
                  value={draftDay}
                  onChange={(e) => setDraftDay(e.target.value)}
                  className="text-xs px-2 py-1 rounded-md bg-white border border-zinc-200 text-zinc-700"
                >
                  <option value="inbox">待排</option>
                  {londonDays.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.dateLabel} 周{d.weekday}
                    </option>
                  ))}
                </select>
                {nearestSuggestion && (
                  <button
                    onClick={() => setDraftDay(nearestSuggestion.dayId)}
                    className="text-[11px] text-blue-600 hover:underline truncate"
                  >
                    近 {days.find((d) => d.id === nearestSuggestion.dayId)?.dateLabel} ({formatDist(nearestSuggestion.distKm)})
                  </button>
                )}
              </div>

              <button
                onClick={handleCreatePlace}
                disabled={!draftName.trim() || !draftCoords}
                className="text-xs font-medium px-3 py-1 rounded-md bg-zinc-900 text-white disabled:opacity-30 hover:bg-zinc-700 transition shrink-0"
              >
                加入
              </button>
            </div>
          </div>
        )}

        {/* Horizontal Day Strip */}
        <div className="px-3 py-2 border-b border-zinc-100 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          <button
            onClick={() => {
              setSelection('all');
              setSelectedPlaceId(null);
              setIncludeFar(false);
              setFitNonce((n) => n + 1);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ${
              selection === 'all'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            全部
          </button>

          <button
            onClick={() => {
              setSelection('inbox');
              setSelectedPlaceId(null);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition shrink-0 inline-flex items-center gap-1 ${
              selection === 'inbox'
                ? 'bg-zinc-900 text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>{inboxCount}</span>
          </button>

          <div className="w-px h-4 bg-zinc-200 mx-0.5 shrink-0" />

          {days.map((d) => {
            const active = selection === d.id;
            const ModeIcon = d.mode !== 'travel' ? MODE_ICON[d.mode] : null;
            const stopCount = places.filter((p) => p.dayId === d.id).length;

            return (
              <button
                key={d.id}
                onClick={() => {
                  setSelection(d.id);
                  setSelectedPlaceId(null);
                  setFitNonce((n) => n + 1);
                }}
                title={d.friendFree ? `${d.dateLabel} 周${d.weekday} · 朋友无课` : `${d.dateLabel} 周${d.weekday}`}
                className={`relative flex flex-col items-center justify-center min-w-[46px] py-1.5 px-2 rounded-lg transition shrink-0 ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-xs font-semibold leading-none">{d.dateLabel}</span>
                  {d.friendFree && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        active ? 'bg-emerald-400' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                </div>
                <div className="flex items-center gap-0.5 mt-1 text-[10px] opacity-75 leading-none">
                  <span>{d.weekday}</span>
                  {d.mode !== 'london' && ModeIcon && (
                    <ModeIcon className="w-2.5 h-2.5 ml-0.5" />
                  )}
                  {d.mode === 'london' && stopCount > 0 && (
                    <span className="ml-0.5 font-mono">{stopCount}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Day Context Header + Category Icon Filter */}
        <div className="px-4 py-2.5 border-b border-zinc-100 flex items-center justify-between gap-2 shrink-0">
          {currentDay ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold text-zinc-900">
                {currentDay.dateLabel} 周{currentDay.weekday}
              </span>
              {currentDay.friendFree && (
                <span
                  title="朋友无课"
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700"
                >
                  <Users className="w-3 h-3" />
                </span>
              )}
              {currentDay.mode === 'london' && activeRouteKm > 0 && (
                <span className="text-xs text-zinc-400 font-mono">
                  {formatDist(activeRouteKm)}
                </span>
              )}
            </div>
          ) : (
            <div className="text-sm font-semibold text-zinc-900">
              {selection === 'inbox' ? '待安排' : `全部 ${places.length}`}
            </div>
          )}

          {/* Day Mode Switcher (for middle days) OR Category Icon Filters (for London / All) */}
          {currentDay && currentDay.mode !== 'travel' ? (
            <div className="flex items-center gap-0.5 bg-zinc-100 p-0.5 rounded-lg">
              {(['london', 'oxford', 'cliffs', 'edinburgh'] as const).map((m) => {
                const Icon = MODE_ICON[m];
                const isActive = currentDay.mode === m;
                return (
                  <button
                    key={m}
                    onClick={() => setDayMode(currentDay.id, m)}
                    title={MODE_LABEL[m]}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition ${
                      isActive
                        ? 'bg-white text-zinc-900 shadow-2xs'
                        : 'text-zinc-500 hover:text-zinc-900'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {isActive && <span>{MODE_LABEL[m]}</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-0.5">
              {(['all', 'sight', 'food', 'transit', 'night'] as const).map((k) => {
                const Icon = k === 'all' ? null : KIND_ICON[k];
                const active = kindFilter === k;
                return (
                  <button
                    key={k}
                    onClick={() => setKindFilter(k)}
                    title={k === 'all' ? '全部类型' : KIND_LABEL[k]}
                    className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-medium transition ${
                      active
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100'
                    }`}
                  >
                    {Icon ? <Icon className="w-3.5 h-3.5" /> : '全'}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Category filter bar for London day */}
        {currentDay?.mode === 'london' && (
          <div className="px-4 py-1.5 border-b border-zinc-100 flex items-center gap-1 shrink-0">
            {(['all', 'sight', 'food', 'shop', 'transit', 'park', 'night'] as const).map((k) => {
              const Icon = k === 'all' ? null : KIND_ICON[k];
              const active = kindFilter === k;
              return (
                <button
                  key={k}
                  onClick={() => setKindFilter(k)}
                  title={k === 'all' ? '全部' : KIND_LABEL[k]}
                  className={`h-6 px-2 rounded-md inline-flex items-center gap-1 text-[11px] transition ${
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-500 hover:bg-zinc-100'
                  }`}
                >
                  {Icon ? <Icon className="w-3 h-3" /> : <span>全部</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* ==================== MAIN LIST BODY ==================== */}
        <div className="flex-1 overflow-y-auto">
          {/* Travel Day (Arrival / Departure) */}
          {currentDay?.mode === 'travel' && (
            <div className="p-4 space-y-3">
              <div className="rounded-xl border border-zinc-200 p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-zinc-900 text-white flex items-center justify-center">
                    {currentDay.id === '01-31' ? (
                      <PlaneLanding className="w-4 h-4" />
                    ) : (
                      <PlaneTakeoff className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{currentDay.flightTag}</div>
                    <div className="text-xs text-zinc-500">
                      {currentDay.id === '01-31' ? 'CZ673 · 希思罗 T4 → 5 Morris Court' : 'CA852 · 5 Morris Court → 盖特威克北'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-600 pt-2 border-t border-zinc-100">
                  <TrainFront className="w-3.5 h-3.5 text-zinc-400" />
                  <span>
                    {currentDay.id === '01-31'
                      ? 'Elizabeth Line / 地铁 · 约 60 分钟'
                      : '08:00 出发 · Thameslink 直达 · 约 38 分钟'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Out-of-London Side Trip Card */}
          {currentDay &&
            currentDay.mode !== 'london' &&
            currentDay.mode !== 'travel' && (
              <div className="p-4 space-y-3">
                {(() => {
                  const info = SIDE_TRIPS[currentDay.mode];
                  const Icon = MODE_ICON[currentDay.mode];
                  return (
                    <div className="rounded-xl border border-zinc-200 p-4 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-lg bg-violet-600 text-white flex items-center justify-center">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-zinc-900">
                              {info.title}
                            </div>
                            <div className="text-xs text-zinc-500">{info.tag}</div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-zinc-600 py-2 border-y border-zinc-100">
                        <span className="inline-flex items-center gap-1.5">
                          <TrainFront className="w-3.5 h-3.5 text-zinc-400" />
                          {info.station}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-zinc-400" />
                          {info.duration}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {info.spots.map((s) => (
                          <span
                            key={s}
                            className="text-xs px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-700"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

          {/* London Stops List / All / Inbox */}
          {(!currentDay || currentDay.mode === 'london') && (
            <div className="divide-y divide-zinc-100">
              {activeStops.length === 0 ? (
                <div className="py-16 text-center text-xs text-zinc-400 space-y-2">
                  <Inbox className="w-6 h-6 mx-auto text-zinc-300" />
                  <div>暂无地点</div>
                </div>
              ) : (
                activeStops.map((stop, idx) => {
                  const Icon = KIND_ICON[stop.kind];
                  const isSel = selectedPlaceId === stop.id;
                  const legKm =
                    selection !== 'all' && selection !== 'inbox' && idx > 0
                      ? haversineKm(activeStops[idx - 1].position, stop.position)
                      : null;
                  const dotColor = DAY_COLORS[stop.dayId] ?? '#2563eb';
                  const stopDayObj = days.find((d) => d.id === stop.dayId);

                  return (
                    <div
                      key={stop.id}
                      className={`group px-4 py-2.5 transition ${
                        isSel ? 'bg-blue-50/60' : 'hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {/* Check / Index Badge */}
                        <button
                          onClick={() => toggleVisited(stop.id)}
                          title={stop.visited ? '取消已去' : '标记已去'}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 transition"
                          style={{
                            backgroundColor: stop.visited ? '#10b981' : dotColor,
                            color: '#ffffff',
                            opacity: stop.visited ? 0.85 : 1,
                          }}
                        >
                          {stop.visited ? (
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                          ) : selection === 'all' || selection === 'inbox' ? (
                            <Icon className="w-3 h-3" />
                          ) : (
                            idx + 1
                          )}
                        </button>

                        {/* Name & Meta */}
                        <button
                          onClick={() => setSelectedPlaceId(stop.id)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-sm font-medium truncate ${
                                stop.visited
                                  ? 'line-through text-zinc-400'
                                  : 'text-zinc-900'
                              }`}
                            >
                              {stop.name}
                            </span>
                            <Icon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </div>
                          <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
                            {stop.cn && <span className="truncate">{stop.cn}</span>}
                            {stop.note && (
                              <span className="text-[11px] text-amber-600 shrink-0">
                                · {stop.note}
                              </span>
                            )}
                            {selection === 'all' && stopDayObj && (
                              <span className="text-[11px] font-mono shrink-0">
                                · {stopDayObj.dateLabel}
                              </span>
                            )}
                          </div>
                        </button>

                        {/* Right Meta / Hover Actions */}
                        <div className="flex items-center gap-0.5 shrink-0">
                          {legKm !== null && (
                            <span className="text-[11px] font-mono text-zinc-400 mr-1 group-hover:hidden">
                              {formatDist(legKm)}
                            </span>
                          )}

                          <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                            {selection !== 'all' && selection !== 'inbox' && (
                              <>
                                <button
                                  onClick={() => moveStopOrder(stop.id, -1)}
                                  title="上移"
                                  className="w-6 h-6 rounded hover:bg-zinc-200/70 flex items-center justify-center text-zinc-500"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => moveStopOrder(stop.id, 1)}
                                  title="下移"
                                  className="w-6 h-6 rounded hover:bg-zinc-200/70 flex items-center justify-center text-zinc-500"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() =>
                                setMovingId((cur) => (cur === stop.id ? null : stop.id))
                              }
                              title="改期"
                              className={`px-1.5 h-6 rounded text-[11px] font-medium transition ${
                                movingId === stop.id
                                  ? 'bg-zinc-900 text-white'
                                  : 'text-zinc-500 hover:bg-zinc-200/70'
                              }`}
                            >
                              {stopDayObj ? stopDayObj.dateLabel : '待排'}
                            </button>
                            <a
                              href={getDirUrl(stop)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="导航"
                              className="w-6 h-6 rounded hover:bg-zinc-200/70 flex items-center justify-center text-zinc-500"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      </div>

                      {/* Quick Day Reassignment Pill Row */}
                      {movingId === stop.id && (
                        <div className="mt-2 ml-8 flex flex-wrap items-center gap-1">
                          <button
                            onClick={() => reassignPlaceDay(stop.id, 'inbox')}
                            className={`text-[11px] px-2 py-0.5 rounded-md border ${
                              stop.dayId === 'inbox'
                                ? 'bg-zinc-900 text-white border-zinc-900'
                                : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                            }`}
                          >
                            待排
                          </button>
                          {londonDays.map((d) => (
                            <button
                              key={d.id}
                              onClick={() => reassignPlaceDay(stop.id, d.id)}
                              className={`text-[11px] px-2 py-0.5 rounded-md border ${
                                stop.dayId === d.id
                                  ? 'bg-zinc-900 text-white border-zinc-900'
                                  : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                              }`}
                            >
                              {d.dateLabel}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </aside>

      {/* ==================== RIGHT FULL-BLEED GOOGLE MAP ==================== */}
      <main className="order-1 lg:order-2 flex-1 relative min-h-[54vh] lg:min-h-0">
        {!apiKey || authError ? (
          <div
            role="alert"
            className="h-full flex items-center justify-center p-6 bg-zinc-50 text-zinc-800"
          >
            <div className="max-w-sm bg-white border border-zinc-200 rounded-xl p-4 text-xs space-y-1 shadow-xs">
              <div className="font-semibold text-sm">地图暂不可用</div>
              <p className="text-zinc-500">
                {authError ?? '缺少 VITE_GOOGLE_MAPS_API_KEY 配置。'}
              </p>
            </div>
          </div>
        ) : (
          <APIProvider apiKey={apiKey} language="zh-CN" region="GB">
            <div className="w-full h-full relative">
              <GoogleMap
                defaultCenter={{ lat: 51.512, lng: -0.118 }}
                defaultZoom={13}
                mapId={mapId}
                mapTypeId={mapTypeId}
                internalUsageAttributionIds={['gmp_git_agentskills_v1']}
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={true}
                fullscreenControl={false}
                clickableIcons={true}
                style={{ width: '100%', height: '100%' }}
                onClick={(ev) => {
                  if (pickOnMap && ev.detail.latLng) {
                    const c = { lat: ev.detail.latLng.lat, lng: ev.detail.latLng.lng };
                    setDraftCoords(c);
                    setDraftLink(`${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`);
                    const near = findNearestLondonDay(c, places, days);
                    if (near) setDraftDay(near.dayId);
                    setPickOnMap(false);
                  } else {
                    setSelectedPlaceId(null);
                  }
                }}
              >
                <MapController
                  selection={selection}
                  places={places}
                  selectedPlace={selectedPlace}
                  showTransit={showTransit}
                  fitNonce={fitNonce}
                  includeFar={includeFar}
                />

                {/* Home Marker (5 Morris Court) */}
                <AdvancedMarker
                  position={HOME_PLACE.position}
                  title="5 Morris Court"
                  zIndex={120}
                  onClick={() => setSelectedPlaceId(HOME_PLACE.id)}
                >
                  <div className="w-7 h-7 rounded-lg bg-zinc-900 text-white border-2 border-white shadow-md flex items-center justify-center hover:scale-110 transition">
                    <Home className="w-3.5 h-3.5" />
                  </div>
                </AdvancedMarker>

                {/* Draft New Pin Preview */}
                {draftCoords && addOpen && (
                  <AdvancedMarker position={draftCoords} zIndex={140}>
                    <div className="w-7 h-7 rounded-full bg-blue-600 text-white border-2 border-white shadow-lg flex items-center justify-center animate-bounce">
                      <Plus className="w-4 h-4" />
                    </div>
                  </AdvancedMarker>
                )}

                {/* All Place Markers: Crisp Numbered Circles for Active Day, Quiet Dots for Context */}
                {places.map((place) => {
                  const isActive =
                    selection === 'all'
                      ? kindFilter === 'all' || place.kind === kindFilter
                      : place.dayId === selection &&
                        (kindFilter === 'all' || place.kind === kindFilter);

                  if (!isActive && !showContextDots) return null;

                  const isSel = selectedPlaceId === place.id;
                  const dayIdx =
                    selection !== 'all' && selection !== 'inbox'
                      ? activeStops.findIndex((s) => s.id === place.id)
                      : -1;
                  const color = place.visited
                    ? '#10b981'
                    : DAY_COLORS[place.dayId] ?? '#2563eb';
                  const Icon = KIND_ICON[place.kind];

                  return (
                    <AdvancedMarker
                      key={place.id}
                      position={place.position}
                      title={place.name}
                      zIndex={isSel ? 130 : isActive ? 60 : 10}
                      onClick={() => setSelectedPlaceId(place.id)}
                    >
                      {isActive ? (
                        <div
                          className={`rounded-full border-2 border-white shadow-md flex items-center justify-center text-white font-bold transition ${
                            isSel ? 'w-8 h-8 scale-115' : 'w-6 h-6 hover:scale-110'
                          }`}
                          style={{ backgroundColor: color, fontSize: '11px' }}
                        >
                          {place.visited ? (
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                          ) : dayIdx >= 0 ? (
                            dayIdx + 1
                          ) : (
                            <Icon className="w-3 h-3" />
                          )}
                        </div>
                      ) : (
                        <div
                          className={`rounded-full border border-white shadow-xs transition ${
                            isSel
                              ? 'w-4 h-4 bg-zinc-900'
                              : 'w-2.5 h-2.5 bg-zinc-400/75 hover:bg-zinc-700 hover:scale-150'
                          }`}
                        />
                      )}
                    </AdvancedMarker>
                  );
                })}

                {/* Compact InfoWindow */}
                {selectedPlace && (
                  <InfoWindow
                    position={selectedPlace.position}
                    pixelOffset={[0, -18]}
                    onCloseClick={() => setSelectedPlaceId(null)}
                  >
                    <div className="min-w-[210px] max-w-[240px] text-zinc-900 space-y-2 pr-4">
                      <div>
                        <div className="text-sm font-semibold leading-snug">
                          {selectedPlace.name}
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1.5">
                          <span>{selectedPlace.cn || KIND_LABEL[selectedPlace.kind]}</span>
                          {selectedPlace.id !== HOME_PLACE.id && (
                            <>
                              <span>·</span>
                              <span className="font-mono">
                                {formatDist(
                                  haversineKm(HOME_PLACE.position, selectedPlace.position)
                                )}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {selectedPlace.note && (
                        <div className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-1 rounded-md inline-block">
                          {selectedPlace.note}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 pt-1">
                        {selectedPlace.id !== HOME_PLACE.id && (
                          <a
                            href={getDirUrl(selectedPlace)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium py-1.5 px-2.5 rounded-lg bg-zinc-900 text-white hover:bg-zinc-700 transition"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>导航</span>
                          </a>
                        )}
                        <a
                          href={selectedPlace.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 text-xs font-medium py-1.5 px-2.5 rounded-lg bg-zinc-100 text-zinc-700 hover:bg-zinc-200 transition"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Maps</span>
                        </a>
                      </div>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>

              {/* Pick-on-map subtle top pill */}
              {pickOnMap && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-zinc-900 text-white text-xs font-medium px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-2 z-20">
                  <MapPin className="w-3.5 h-3.5 text-blue-400" />
                  <span>点击地图选定位置</span>
                  <button onClick={() => setPickOnMap(false)} className="opacity-70 hover:opacity-100">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Floating Minimalist Icon Toolbar (Top Right) */}
              <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
                <button
                  onClick={() => setShowTransit((v) => !v)}
                  title="地铁/铁路网图层"
                  className={`w-9 h-9 rounded-xl shadow-md border flex items-center justify-center transition ${
                    showTransit
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  <TrainFront className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setShowContextDots((v) => !v)}
                  title={showContextDots ? '隐藏其他天点位' : '显示其他天点位'}
                  className={`w-9 h-9 rounded-xl shadow-md border flex items-center justify-center transition ${
                    showContextDots
                      ? 'bg-white text-zinc-900 border-zinc-200 hover:bg-zinc-50'
                      : 'bg-white text-zinc-400 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  {showContextDots ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => setMapTypeId((t) => (t === 'roadmap' ? 'hybrid' : 'roadmap'))}
                  title="切换卫星图"
                  className={`w-9 h-9 rounded-xl shadow-md border flex items-center justify-center transition ${
                    mapTypeId === 'hybrid'
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setSelectedPlaceId(HOME_PLACE.id)}
                  title="定位住处 5 Morris Court"
                  className="w-9 h-9 rounded-xl shadow-md border bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50 flex items-center justify-center transition"
                >
                  <Home className="w-4 h-4" />
                </button>

                <button
                  onClick={() => {
                    setSelection('all');
                    setIncludeFar((v) => !v);
                    setFitNonce((n) => n + 1);
                  }}
                  title="全览视野"
                  className="w-9 h-9 rounded-xl shadow-md border bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50 flex items-center justify-center transition"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </APIProvider>
        )}
      </main>
    </div>
  );
}
