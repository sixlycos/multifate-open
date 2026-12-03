// Stem and branch tables used by the Da Liu Ren engine.

export const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const ZHI = [
  '子',
  '丑',
  '寅',
  '卯',
  '辰',
  '巳',
  '午',
  '未',
  '申',
  '酉',
  '戌',
  '亥',
];

export const GAN_WUXING: Record<string, string> = {
  甲: '木',
  乙: '木',
  丙: '火',
  丁: '火',
  戊: '土',
  己: '土',
  庚: '金',
  辛: '金',
  壬: '水',
  癸: '水',
};

export const GAN_YINYANG: Record<string, '阳' | '阴'> = {
  甲: '阳',
  乙: '阴',
  丙: '阳',
  丁: '阴',
  戊: '阳',
  己: '阴',
  庚: '阳',
  辛: '阴',
  壬: '阳',
  癸: '阴',
};

export const ZHI_WUXING: Record<string, string> = {
  子: '水',
  丑: '土',
  寅: '木',
  卯: '木',
  辰: '土',
  巳: '火',
  午: '火',
  未: '土',
  申: '金',
  酉: '金',
  戌: '土',
  亥: '水',
};

/** 地支藏干（本气、中气、余气），顺序即权重 */

export const WUXING_SHENG: Record<string, string> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
};
export const WUXING_KE: Record<string, string> = {
  木: '土',
  土: '水',
  水: '火',
  火: '金',
  金: '木',
};

/** 旬空:日柱 → 空亡地支(甲子旬空戌亥) */
export function kongWangOf(dayGanzhi: string): string {
  const idx = GAN.indexOf(dayGanzhi[0]);
  const zhiIdx = ZHI.indexOf(dayGanzhi[1]);
  const xunStart = (((zhiIdx - (idx % 10)) % 12) + 12) % 12;
  const a = ZHI[(xunStart + 10) % 12];
  const b = ZHI[(xunStart + 11) % 12];
  return `${a} ${b}`;
}

