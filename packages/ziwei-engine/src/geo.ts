// Birthplace lookup and true solar time correction.

export interface CityGeo {
  name: string;
  lng: number; // 东经
  lat: number; // 北纬
  province?: string;
}

// 主要城市经纬度(北纬/东经,城市中心近似)
export const CITIES: CityGeo[] = [
  { name: '北京', lng: 116.4, lat: 39.9 },
  { name: '上海', lng: 121.5, lat: 31.2 },
  { name: '广州', lng: 113.3, lat: 23.1 },
  { name: '深圳', lng: 114.1, lat: 22.5 },
  { name: '杭州', lng: 120.2, lat: 30.3 },
  { name: '南京', lng: 118.8, lat: 32.1 },
  { name: '成都', lng: 104.1, lat: 30.6 },
  { name: '重庆', lng: 106.6, lat: 29.6 },
  { name: '武汉', lng: 114.3, lat: 30.6 },
  { name: '西安', lng: 108.9, lat: 34.3 },
  { name: '天津', lng: 117.2, lat: 39.1 },
  { name: '苏州', lng: 120.6, lat: 31.3 },
  { name: '郑州', lng: 113.6, lat: 34.7 },
  { name: '长沙', lng: 113.0, lat: 28.2 },
  { name: '沈阳', lng: 123.4, lat: 41.8 },
  { name: '青岛', lng: 120.4, lat: 36.1 },
  { name: '大连', lng: 121.6, lat: 38.9 },
  { name: '济南', lng: 117.0, lat: 36.7 },
  { name: '厦门', lng: 118.1, lat: 24.5 },
  { name: '福州', lng: 119.3, lat: 26.1 },
  { name: '合肥', lng: 117.3, lat: 31.8 },
  { name: '昆明', lng: 102.7, lat: 25.0 },
  { name: '贵阳', lng: 106.7, lat: 26.6 },
  { name: '南宁', lng: 108.3, lat: 22.8 },
  { name: '海口', lng: 110.3, lat: 20.0 },
  { name: '三亚', lng: 109.5, lat: 18.3 },
  { name: '哈尔滨', lng: 126.5, lat: 45.8 },
  { name: '长春', lng: 125.3, lat: 43.9 },
  { name: '石家庄', lng: 114.5, lat: 38.0 },
  { name: '太原', lng: 112.6, lat: 37.9 },
  { name: '呼和浩特', lng: 111.7, lat: 40.8 },
  { name: '兰州', lng: 103.8, lat: 36.1 },
  { name: '西宁', lng: 101.8, lat: 36.6 },
  { name: '银川', lng: 106.2, lat: 38.5 },
  { name: '乌鲁木齐', lng: 87.6, lat: 43.8 },
  { name: '拉萨', lng: 91.1, lat: 29.7 },
  { name: '南昌', lng: 115.9, lat: 28.7 },
  { name: '宁波', lng: 121.5, lat: 29.9 },
  { name: '无锡', lng: 120.3, lat: 31.6 },
  { name: '温州', lng: 120.7, lat: 28.0 },
  { name: '珠海', lng: 113.6, lat: 22.3 },
  { name: '佛山', lng: 113.1, lat: 23.0 },
];

const BEIJING_TIME_LNG = 120; // 东八区标准经度

/** 匹配出生地 → 经纬度:城市名/关键词,或直接输入「纬度,经度」(如 30.6,104.1) */
export function getLatLng(
  place: string | null | undefined
): { lat: number; lng: number } | null {
  if (!place) return null;
  const p = place.trim();
  if (!p) return null;
  // 手动经纬度:纬度,经度(小数,逗号/空格分隔)
  const m = p.match(/^(-?\d+(?:\.\d+)?)\s*[,，\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (m) {
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)
      return { lat, lng };
    return null;
  }
  const found = CITIES.find((c) => p.includes(c.name));
  return found ? { lat: found.lat, lng: found.lng } : null;
}

/** 匹配出生地 → 经度(兼容旧接口) */
export function getLongitude(place: string): number | null {
  return getLatLng(place)?.lng ?? null;
}

/** 均时差(分钟):标准近似公式(确定性),年积日 N */
export function equationOfTimeMinutes(
  year: number,
  month: number,
  day: number
): number {
  const dayMs = 86400000;
  const n =
    Math.floor(Date.UTC(year, month - 1, day) / dayMs) -
    Math.floor(Date.UTC(year, 0, 1) / dayMs) +
    1;
  const b = (2 * Math.PI * (n - 81)) / 365;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

/** 小时 → 时辰序号(子=0..亥=11);23:00-1:00 归子时 */
export function hourIndexFromHour(h: number): number {
  return Math.floor(((((h + 1) % 24) + 24) % 24) / 2);
}

export interface SolarCorrection {
  original: number; // 用户选择的时辰序号
  corrected: number; // 真太阳时修正后的时辰序号
  shiftMinutes: number; // 中点偏移分钟(正=比北京时间早)
  dayShift: number; // 真太阳时相对参考中点跨过午夜:±1 表示日界前移/后移
  note: string; // 展示文案
  correctedHour: number;
  correctedMinute: number;
}

/** 任意当地民用时与时区偏移 → 真太阳时修正。 */
export function trueSolarCorrectionAt(
  place: string | null | undefined,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  utcOffsetMinutes = 480
): SolarCorrection | null {
  if (!place) return null;
  const lng = getLongitude(place);
  if (lng == null) return null;
  const standardMeridian = (utcOffsetMinutes / 60) * 15;
  const offsetMin =
    (lng - standardMeridian) * 4 + equationOfTimeMinutes(year, month, day);
  const civilMinutes = hour * 60 + minute;
  const trueMinutes = Math.round(civilMinutes + offsetMin);
  const dayShift = trueMinutes >= 1440 ? 1 : trueMinutes < 0 ? -1 : 0;
  const normalized = ((trueMinutes % 1440) + 1440) % 1440;
  const correctedHour = Math.floor(normalized / 60);
  const correctedMinute = normalized % 60;
  const original = hourIndexFromHour(hour + minute / 60);
  const corrected = hourIndexFromHour(normalized / 60);
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const dayNote =
    dayShift === 1 ? '，按次日排盘' : dayShift === -1 ? '，按前一日排盘' : '';
  const shiftMinutes = Math.round(offsetMin);
  return {
    original,
    corrected,
    correctedHour,
    correctedMinute,
    shiftMinutes,
    dayShift,
    note:
      original === corrected
        ? `出生地东经 ${lng}° 真太阳时修正：${ZHI[original]}时偏移 ${shiftMinutes >= 0 ? '+' : ''}${shiftMinutes} 分钟，时辰不变${dayNote}`
        : `出生地东经 ${lng}° 真太阳时修正：${ZHI[original]}时 → ${ZHI[corrected]}时（偏移 ${shiftMinutes >= 0 ? '+' : ''}${shiftMinutes} 分钟）${dayNote}`,
  };
}

