export type PlaceKind = 'sight' | 'food' | 'transit' | 'night' | 'park' | 'shop' | 'home';

export type DayMode = 'london' | 'oxford' | 'cliffs' | 'edinburgh' | 'travel';

export interface TripPlace {
  id: number;
  name: string;
  cn: string;
  kind: PlaceKind;
  addr: string;
  position: { lat: number; lng: number };
  note?: string; // ultra-short actionable tag only (<= 14 chars)
  url: string;
  dayId: string; // 'inbox' | '02-01' ... '02-09' | 'home'
  visited?: boolean;
}

export interface TripDay {
  id: string;
  dateLabel: string; // '2/1'
  weekday: string; // '一'
  friendFree: boolean;
  mode: DayMode;
  flightTag?: string;
}

export interface SideTripInfo {
  mode: Exclude<DayMode, 'london' | 'travel'>;
  title: string;
  station: string;
  duration: string;
  spots: string[];
  tag: string;
}

export const HOME_PLACE: TripPlace = {
  id: 33,
  name: '5 Morris Court',
  cn: '住处',
  kind: 'home',
  addr: 'Rodney Rd, SE17 1AW',
  position: { lat: 51.4918569, lng: -0.0923457 },
  note: 'Elephant & Castle',
  url: 'https://www.google.com/maps/place/Morris+Court/@51.4918569,-0.0923457,16z',
  dayId: 'home',
};

export const DAY_COLORS: Record<string, string> = {
  '02-01': '#2563eb', // Cobalt
  '02-02': '#d97706', // Amber
  '02-04': '#e11d48', // Rose
  '02-08': '#059669', // Emerald
  '02-09': '#0284c7', // Sky
  '02-03': '#7c3aed',
  '02-05': '#7c3aed',
  '02-06': '#7c3aed',
  '02-07': '#7c3aed',
  '01-31': '#475569',
  '02-10': '#475569',
  inbox: '#71717a',
};

export const SIDE_TRIPS: Record<Exclude<DayMode, 'london' | 'travel'>, SideTripInfo> = {
  oxford: {
    mode: 'oxford',
    title: '牛津 Oxford',
    station: 'Paddington',
    duration: '55m 火车',
    spots: ['基督教堂学院', '博德利图书馆', '拉德克利夫相机', '阿什莫林博物馆'],
    tag: '雨天友好',
  },
  cliffs: {
    mode: 'cliffs',
    title: '七姐妹白崖 Seven Sisters',
    station: 'London Bridge → Seaford',
    duration: '1h30m + 公交',
    spots: ['Seaford Head 观景台', 'Cuckmere Haven', 'Birling Gap'],
    tag: '晴天优先 · 日落 16:55',
  },
  edinburgh: {
    mode: 'edinburgh',
    title: '爱丁堡 Edinburgh',
    station: "King's Cross (LNER)",
    duration: '4h20m 高铁',
    spots: ['爱丁堡城堡', '皇家一英里', '卡尔顿山日落', '迪恩村', '亚瑟王座'],
    tag: '建议住 1–2 晚',
  },
};

export const INITIAL_DAYS: TripDay[] = [
  { id: '01-31', dateLabel: '1/31', weekday: '日', friendFree: true, mode: 'travel', flightTag: 'LHR T4 18:35 抵达' },
  { id: '02-01', dateLabel: '2/1', weekday: '一', friendFree: false, mode: 'london' },
  { id: '02-02', dateLabel: '2/2', weekday: '二', friendFree: false, mode: 'london' },
  { id: '02-03', dateLabel: '2/3', weekday: '三', friendFree: true, mode: 'cliffs' },
  { id: '02-04', dateLabel: '2/4', weekday: '四', friendFree: false, mode: 'london' },
  { id: '02-05', dateLabel: '2/5', weekday: '五', friendFree: true, mode: 'edinburgh' },
  { id: '02-06', dateLabel: '2/6', weekday: '六', friendFree: true, mode: 'edinburgh' },
  { id: '02-07', dateLabel: '2/7', weekday: '日', friendFree: true, mode: 'oxford' },
  { id: '02-08', dateLabel: '2/8', weekday: '一', friendFree: false, mode: 'london' },
  { id: '02-09', dateLabel: '2/9', weekday: '二', friendFree: false, mode: 'london' },
  { id: '02-10', dateLabel: '2/10', weekday: '三', friendFree: true, mode: 'travel', flightTag: 'LGW 北 11:35 起飞' },
];

// All 32 non-home verified places from the user's Google Maps list ("London, on&on")
export const INITIAL_PLACES: TripPlace[] = [
  // 2/1 Mon — Holborn / Bloomsbury / Covent Garden (10)
  {
    id: 26,
    name: 'The British Museum',
    cn: '大英博物馆',
    kind: 'sight',
    addr: 'Great Russell St, WC1B 3DG',
    position: { lat: 51.5194133, lng: -0.1269566 },
    note: '免费需预约 10:00',
    url: 'https://www.google.com/maps/place/The+British+Museum/@51.5194133,-0.1269566,16z',
    dayId: '02-01',
  },
  {
    id: 27,
    name: 'Brampton House',
    cn: 'Red Lion Sq',
    kind: 'sight',
    addr: 'Red Lion Square, WC1R 4RA',
    position: { lat: 51.5191716, lng: -0.1178705 },
    url: 'https://www.google.com/maps/place/Brampton+House,+Red+Lion+Square,+London+WC1R+4RA,+UK/@51.5191716,-0.1178705,16z',
    dayId: '02-01',
  },
  {
    id: 31,
    name: 'Farmer J Holborn',
    cn: '烤碗午餐',
    kind: 'food',
    addr: '127-128 High Holborn, WC1V 6PQ',
    position: { lat: 51.5175437, lng: -0.1216923 },
    note: '12:30 错峰',
    url: 'https://www.google.com/maps/place/Farmer+J+Holborn/@51.5175437,-0.1216923,16z',
    dayId: '02-01',
  },
  {
    id: 16,
    name: 'LSE',
    cn: '伦敦政经',
    kind: 'sight',
    addr: 'Houghton St, WC2A 2AE',
    position: { lat: 51.5144388, lng: -0.1164513 },
    url: 'https://www.google.com/maps/place/London+School+of+Economics+and+Political+Science/@51.5144388,-0.1164513,16z',
    dayId: '02-01',
  },
  {
    id: 15,
    name: 'Wasabi Sushi & Bento',
    cn: '日式快餐',
    kind: 'food',
    addr: '19 Kingsway, WC2B 6UN',
    position: { lat: 51.5138529, lng: -0.1181894 },
    url: 'https://www.google.com/maps/place/Wasabi+Sushi+%26+Bento/@51.5138529,-0.1181894,16z',
    dayId: '02-01',
  },
  {
    id: 23,
    name: 'Aldwych Tube Station',
    cn: '废弃幽灵站',
    kind: 'transit',
    addr: '3 India Pl, WC2B 4NA',
    position: { lat: 51.5120545, lng: -0.1156813 },
    note: '入内需预约导览',
    url: 'https://www.google.com/maps/place/Aldwych+tube+station/@51.5120545,-0.1156813,16z',
    dayId: '02-01',
  },
  {
    id: 25,
    name: 'London Transport Museum',
    cn: '交通博物馆',
    kind: 'sight',
    addr: 'Covent Garden, WC2E 7BB',
    position: { lat: 51.5119031, lng: -0.1215852 },
    url: 'https://www.google.com/maps/place/London+Transport+Museum/@51.5119031,-0.1215852,16z',
    dayId: '02-01',
  },
  {
    id: 13,
    name: 'Covent Garden',
    cn: '考文特花园',
    kind: 'shop',
    addr: 'Covent Garden, WC2E',
    position: { lat: 51.5116571, lng: -0.1240436 },
    url: 'https://www.google.com/maps/place/Covent+Garden,+London,+UK/@51.5116571,-0.1240436,16z',
    dayId: '02-01',
  },
  {
    id: 32,
    name: 'atis Covent Garden',
    cn: '健康沙拉碗',
    kind: 'food',
    addr: '90 Long Acre, WC2E 9RZ',
    position: { lat: 51.5141854, lng: -0.1228257 },
    url: 'https://www.google.com/maps/place/atis+Covent+Garden/@51.5141854,-0.1228257,16z',
    dayId: '02-01',
  },
  {
    id: 6,
    name: 'Tesco Express',
    cn: '便利补给',
    kind: 'food',
    addr: '22-25 Bedford St, WC2E 9EQ',
    position: { lat: 51.5111163, lng: -0.1251733 },
    url: 'https://www.google.com/maps/place/Tesco+Express/@51.5111163,-0.1251733,16z',
    dayId: '02-01',
  },

  // 2/2 Tue — East / City of London / Tower Bridge (8)
  {
    id: 1,
    name: 'Bakerloo London Rd Depot',
    cn: '贝克卢车辆段',
    kind: 'transit',
    addr: '2 London Rd, SE1 6JZ',
    position: { lat: 51.4982344, lng: -0.1045179 },
    note: '距住处步行 12m',
    url: 'https://www.google.com/maps/place/Bakerloo+Line+London+Road+Underground+Train+Depot/@51.4982344,-0.1045179,16z',
    dayId: '02-02',
  },
  {
    id: 2,
    name: 'Museum of the Home',
    cn: '家居博物馆',
    kind: 'sight',
    addr: '136 Kingsland Rd, E2 8EA',
    position: { lat: 51.5315265, lng: -0.07644 },
    note: '周一闭馆 · 免费',
    url: 'https://www.google.com/maps/place/Museum+of+the+Home/@51.5315265,-0.07644,16z',
    dayId: '02-02',
  },
  {
    id: 19,
    name: 'Liverpool Street Station',
    cn: '利物浦街站',
    kind: 'transit',
    addr: 'Liverpool St, EC2M',
    position: { lat: 51.5180005, lng: -0.0814614 },
    url: 'https://www.google.com/maps/place/Liverpool+Street+Station/@51.5180005,-0.0814614,16z',
    dayId: '02-02',
  },
  {
    id: 18,
    name: 'Bank Station',
    cn: '银行站',
    kind: 'transit',
    addr: 'Princes St, EC3V 3LA',
    position: { lat: 51.5133643, lng: -0.0888847 },
    url: 'https://www.google.com/maps/place/Bank+Station/@51.5133643,-0.0888847,16z',
    dayId: '02-02',
  },
  {
    id: 7,
    name: "St. Paul's Cathedral",
    cn: '圣保罗大教堂',
    kind: 'sight',
    addr: "St. Paul's Churchyard, EC4M 8AD",
    position: { lat: 51.5138453, lng: -0.0983506 },
    note: '周日不观光',
    url: "https://www.google.com/maps/place/St.+Paul's+Cathedral/@51.5138453,-0.0983506,16z",
    dayId: '02-02',
  },
  {
    id: 20,
    name: 'Old Blackfriars Railway Bridge',
    cn: '老黑衣修士桥墩',
    kind: 'transit',
    addr: '179 Queen Victoria St, EC4V 4DY',
    position: { lat: 51.5101748, lng: -0.103723 },
    url: 'https://www.google.com/maps/place/Old+Blackfriars+Railway+Bridge/@51.5101748,-0.103723,16z',
    dayId: '02-02',
  },
  {
    id: 9,
    name: 'Tower of London',
    cn: '伦敦塔',
    kind: 'sight',
    addr: 'London EC3N 4AB',
    position: { lat: 51.5081124, lng: -0.0759493 },
    note: '16:30 闭馆',
    url: 'https://www.google.com/maps/place/Tower+of+London/@51.5081124,-0.0759493,16z',
    dayId: '02-02',
  },
  {
    id: 30,
    name: 'Tower Bridge',
    cn: '伦敦塔桥',
    kind: 'sight',
    addr: 'Tower Bridge Rd, SE1 2UP',
    position: { lat: 51.5054564, lng: -0.0753565 },
    note: '16:50 日落蓝调',
    url: 'https://www.google.com/maps/place/Tower+Bridge/@51.5054564,-0.0753565,16z',
    dayId: '02-02',
  },

  // 2/4 Thu — Battersea / Westminster / West End / Soho (9)
  {
    id: 24,
    name: 'Battersea Power Station',
    cn: '巴特西发电站',
    kind: 'sight',
    addr: 'Nine Elms, SW11 8DD',
    position: { lat: 51.4820203, lng: -0.1444907 },
    note: 'Northern 线直达',
    url: 'https://www.google.com/maps/place/Battersea+Power+Station/@51.4820203,-0.1444907,16z',
    dayId: '02-04',
  },
  {
    id: 28,
    name: 'Hyde Park',
    cn: '海德公园',
    kind: 'park',
    addr: 'Hyde Park, W2',
    position: { lat: 51.5073638, lng: -0.1641135 },
    url: 'https://www.google.com/maps/place/Hyde+Park/@51.5073638,-0.1641135,15z',
    dayId: '02-04',
  },
  {
    id: 22,
    name: 'Buckingham Palace',
    cn: '白金汉宫',
    kind: 'sight',
    addr: 'London SW1A 1AA',
    position: { lat: 51.501364, lng: -0.14189 },
    url: 'https://www.google.com/maps/place/Buckingham+Palace/@51.501364,-0.14189,16z',
    dayId: '02-04',
  },
  {
    id: 5,
    name: 'Big Ben',
    cn: '大本钟',
    kind: 'sight',
    addr: 'London SW1A 0AA',
    position: { lat: 51.5007292, lng: -0.1246254 },
    url: 'https://www.google.com/maps/place/Big+Ben/@51.5007292,-0.1246254,16z',
    dayId: '02-04',
  },
  {
    id: 14,
    name: 'Charing Cross Station',
    cn: '查令十字站',
    kind: 'transit',
    addr: 'Strand, WC2N 5HS',
    position: { lat: 51.5079131, lng: -0.1263211 },
    url: 'https://www.google.com/maps/place/Charing+Cross+Station/@51.5079131,-0.1263211,16z',
    dayId: '02-04',
  },
  {
    id: 21,
    name: 'Piccadilly Circus',
    cn: '皮卡迪利广场',
    kind: 'sight',
    addr: 'Piccadilly Circus, W1J',
    position: { lat: 51.5098395, lng: -0.1343533 },
    url: 'https://www.google.com/maps/place/Piccadilly+Circus,+London,+UK/@51.5098395,-0.1343533,16z',
    dayId: '02-04',
  },
  {
    id: 3,
    name: 'Soho',
    cn: '苏豪区',
    kind: 'shop',
    addr: 'Soho, W1F',
    position: { lat: 51.5136143, lng: -0.1365486 },
    url: 'https://www.google.com/maps/place/Soho,+London,+UK/@51.5136143,-0.1365486,16z',
    dayId: '02-04',
  },
  {
    id: 4,
    name: 'Oxford St',
    cn: '牛津街',
    kind: 'shop',
    addr: 'Oxford St, W1C',
    position: { lat: 51.5152526, lng: -0.142023 },
    url: 'https://www.google.com/maps/place/Oxford+St,+London,+UK/@51.5152526,-0.142023,16z',
    dayId: '02-04',
  },
  {
    id: 12,
    name: 'Heaven',
    cn: '夜店',
    kind: 'night',
    addr: '9 Villiers St, WC2N 6NG',
    position: { lat: 51.508129, lng: -0.124035 },
    note: '周四/六经典 · 带ID',
    url: 'https://www.google.com/maps/place/Heaven/@51.508129,-0.124035,16z',
    dayId: '02-04',
  },

  // 2/8 Mon — North London: Baker St → Camden → King's Cross → Angel (4)
  {
    id: 29,
    name: 'Baker Street Station',
    cn: '贝克街老月台',
    kind: 'transit',
    addr: 'Marylebone Rd, NW1',
    position: { lat: 51.5223319, lng: -0.1576912 },
    note: 'Bakerloo 直达',
    url: 'https://www.google.com/maps/place/Baker+Street+Station/@51.5223319,-0.1576912,16z',
    dayId: '02-08',
  },
  {
    id: 10,
    name: 'Camden Lock Market',
    cn: '卡姆登集市',
    kind: 'shop',
    addr: 'Camden Lock Pl, NW1 8AF',
    position: { lat: 51.5412554, lng: -0.1450175 },
    url: 'https://www.google.com/maps/place/Camden+Lock+Market/@51.5412554,-0.1450175,16z',
    dayId: '02-08',
  },
  {
    id: 11,
    name: "King's Cross",
    cn: '国王十字站',
    kind: 'transit',
    addr: 'Euston Rd, N1C 4AP',
    position: { lat: 51.5316034, lng: -0.1235978 },
    note: '运河步行 22m',
    url: "https://www.google.com/maps/place/King%E2%80%99s+Cross/@51.5316034,-0.1235978,16z",
    dayId: '02-08',
  },
  {
    id: 8,
    name: 'Electrowerkz',
    cn: 'Livehouse',
    kind: 'night',
    addr: '7 Torrens St, EC1V 1NQ',
    position: { lat: 51.5325368, lng: -0.1050417 },
    note: '查当晚演出',
    url: 'https://www.google.com/maps/place/Electrowerkz/@51.5325368,-0.1050417,16z',
    dayId: '02-08',
  },

  // 2/9 Tue — Greenwich + Open Buffer (1)
  {
    id: 17,
    name: 'Greenwich Park',
    cn: '格林威治天文台',
    kind: 'park',
    addr: 'London SE10 8QY',
    position: { lat: 51.4769095, lng: 0.0014643 },
    note: '坐河船 · 16:50 日落',
    url: 'https://www.google.com/maps/place/Greenwich+Park/@51.4769095,0.0014643,15z',
    dayId: '02-09',
  },
];

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export function formatDist(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

/** Parse lat/lng from a pasted Google Maps URL or "lat, lng" string */
export function parseCoordsFromInput(raw: string): { lat: number; lng: number } | null {
  const s = raw.trim();
  const bang = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (bang) return { lat: Number(bang[1]), lng: Number(bang[2]) };
  const at = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (at) return { lat: Number(at[1]), lng: Number(at[2]) };
  const plain = s.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (plain) return { lat: Number(plain[1]), lng: Number(plain[2]) };
  return null;
}

/** Find which scheduled London day has the nearest stop to a given position */
export function findNearestLondonDay(
  pos: { lat: number; lng: number },
  places: TripPlace[],
  days: TripDay[]
): { dayId: string; distKm: number; nearestName: string } | null {
  const londonDayIds = new Set(days.filter((d) => d.mode === 'london').map((d) => d.id));
  let best: { dayId: string; distKm: number; nearestName: string } | null = null;
  for (const p of places) {
    if (!londonDayIds.has(p.dayId)) continue;
    const d = haversineKm(pos, p.position);
    if (!best || d < best.distKm) {
      best = { dayId: p.dayId, distKm: d, nearestName: p.cn || p.name };
    }
  }
  return best;
}
