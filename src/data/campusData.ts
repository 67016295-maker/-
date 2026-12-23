export type CampusZoneId = 'east' | 'north' | 'west' | 'center' | 'south';

export interface CampusZoneMeta {
  id: CampusZoneId;
  label: string;
  accentHex: string;
  badgeBg: string;
  badgeText: string;
}

export interface CampusLocation {
  id: string;
  name: string;
  shortName: string;
  zone: CampusZoneId;
  zoneLabel: string;
  accentHex: string;
  description: string;
  labelPosition: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  showLabelByDefault?: boolean;
}

export const CAMPUS_ZONES: CampusZoneMeta[] = [
  {
    id: 'north',
    label: 'โซนบน (ทิศเหนือ)',
    accentHex: '#ec6f94',
    badgeBg: 'rgba(236, 111, 148, 0.14)',
    badgeText: '#be185d',
  },
  {
    id: 'center',
    label: 'โซนกลาง',
    accentHex: '#2ca65a',
    badgeBg: 'rgba(44, 166, 90, 0.14)',
    badgeText: '#15803d',
  },
  {
    id: 'west',
    label: 'โซนซ้าย (ทิศตะวันตก)',
    accentHex: '#ea8a3c',
    badgeBg: 'rgba(234, 138, 60, 0.14)',
    badgeText: '#c2410c',
  },
  {
    id: 'south',
    label: 'โซนล่าง (ทิศใต้)',
    accentHex: '#d44c42',
    badgeBg: 'rgba(212, 76, 66, 0.14)',
    badgeText: '#b91c1c',
  },
  {
    id: 'east',
    label: 'ด้านหน้า (ทิศตะวันออก)',
    accentHex: '#3b82f6',
    badgeBg: 'rgba(59, 130, 246, 0.14)',
    badgeText: '#1d4ed8',
  },
];

export const OVERVIEW_CAMERA = {
  position: [64, 58, 76] as [number, number, number],
  target: [-2, 0, -1] as [number, number, number],
};

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  {
    id: 'building-1',
    name: 'อาคารเฉลิมพระเกียรติ',
    shortName: 'อาคารเฉลิมพระเกียรติ',
    zone: 'north',
    zoneLabel: 'โซนบน · ทิศเหนือ',
    accentHex: '#ec6f94',
    description: 'อาคารเรียน 4 ชั้นสีชมพูอ่อนทางทิศเหนือ (เดิมอาคาร 1) ด้านหน้ามีลานต้นไม้ร่มรื่นและศาลาพักผ่อนมองเห็นสนามฟุตบอลได้ชัดเจน',
    labelPosition: [-6, 18.8, -46.8],
    cameraPosition: [10, 19, -18],
    cameraTarget: [-6, 6, -46.8],
    showLabelByDefault: true,
  },
  {
    id: 'discipline-office',
    name: 'ห้องปกครอง',
    shortName: 'ห้องปกครอง',
    zone: 'east',
    zoneLabel: 'ด้านหน้า · ใกล้ประตูทางเข้า',
    accentHex: '#d44c42',
    description: 'อาคารชั้นเดียวหลังคาสีแดงอบอุ่น ตั้งอยู่บริเวณมุมตะวันออกเฉียงเหนือแยกจากอาคารเฉลิมพระเกียรติอย่างเป็นสัดส่วน ใกล้ประตูทางเข้าโรงเรียน',
    labelPosition: [18.2, 8.2, -37.2],
    cameraPosition: [30, 12, -21],
    cameraTarget: [18.2, 2.5, -37.2],
    showLabelByDefault: true,
  },
  {
    id: 'canteen',
    name: 'โรงอาหาร',
    shortName: 'โรงอาหาร',
    zone: 'west',
    zoneLabel: 'โซนซ้าย · ทิศตะวันตกเฉียงเหนือ',
    accentHex: '#3b97ab',
    description: 'โรงอาหารหลังคากว้างโทนฟ้า-เทา บรรยากาศโปร่งสบาย รองรับนักเรียนในช่วงพักกลางวันพร้อมที่นั่งเป็นระเบียบ',
    labelPosition: [-41, 10.5, -30.5],
    cameraPosition: [-18, 17, -14],
    cameraTarget: [-41, 3, -30.5],
    showLabelByDefault: true,
  },
  {
    id: 'music-building',
    name: 'อาคารดนตรีและการงาน',
    shortName: 'อาคารดนตรีฯ',
    zone: 'west',
    zoneLabel: 'โซนซ้าย · ระหว่างโรงอาหารและอาคารเฉลิมพระเกียรติ',
    accentHex: '#4f86b5',
    description: 'อาคารเรียนแนวยาวปฏิบัติการด้านดนตรี ศิลปะ และการงานอาชีพ ตั้งอยู่เชื่อมต่อระหว่างโรงอาหารและอาคารเฉลิมพระเกียรติ',
    labelPosition: [-37.0, 12.2, -45.4],
    cameraPosition: [-22, 16, -24],
    cameraTarget: [-37.0, 4, -45.4],
    showLabelByDefault: true,
  },
  {
    id: 'building-3',
    name: 'อาคาร 3 (สีส้มอ่อน)',
    shortName: 'อาคาร 3',
    zone: 'west',
    zoneLabel: 'โซนซ้าย · ทิศตะวันตก',
    accentHex: '#ea8a3c',
    description: 'อาคารเรียน 3 ชั้นแนวยาวโทนสีส้มอ่อนหลังคาสีแดงโดดเด่น ด้านหน้ามีอัฒจันทร์อาคารรวมใจทอดตัวขนานกับสนามฟุตบอล',
    labelPosition: [-29, 16.5, 3],
    cameraPosition: [4, 21, 12],
    cameraTarget: [-29, 5.5, 3],
    showLabelByDefault: true,
  },
  {
    id: 'ruamjai-stand',
    name: 'อัฒจันทร์อาคารรวมใจ',
    shortName: 'อาคารรวมใจ',
    zone: 'west',
    zoneLabel: 'โซนซ้าย · หน้าอาคาร 3',
    accentHex: '#2563eb',
    description: 'อัฒจันทร์เชียร์กีฬามีหลังคาคลุมสีฟ้า-ขาว ตั้งอยู่ด้านหน้าอาคาร 3 หันหน้าเข้าสู่สนามฟุตบอลสำหรับรับชมการแข่งขันและกิจกรรมโรงเรียน',
    labelPosition: [-19.4, 8.6, -8.5],
    cameraPosition: [2, 12, -2],
    cameraTarget: [-19.4, 2.5, -8.5],
    showLabelByDefault: true,
  },
  {
    id: 'walkway-b3',
    name: 'ทางเดินหลังอาคาร 3',
    shortName: 'ทางเดินหลังอาคาร 3',
    zone: 'west',
    zoneLabel: 'โซนซ้าย · ด้านหลังอาคาร 3',
    accentHex: '#d99b18',
    description: 'ทางเดินมีหลังคาคลุมสีเหลืองสดใส ช่วยบังแดดและฝนเชื่อมต่อไปยังพื้นที่ด้านหลังอาคาร 3 และบ้านพักครู',
    labelPosition: [-38.5, 7.2, 2],
    cameraPosition: [-57, 15, 19],
    cameraTarget: [-38.5, 2, 2],
    showLabelByDefault: true,
  },
  {
    id: 'teacher-houses',
    name: 'บ้านพักครู',
    shortName: 'บ้านพักครู',
    zone: 'west',
    zoneLabel: 'โซนซ้าย · แนวริมรั้วตะวันตก',
    accentHex: '#6b7d65',
    description: 'กลุ่มบ้านพักครูสไตล์ไทยบรรยากาศสงบ ร่มรื่นด้วยต้นไม้สีเขียว ตั้งอยู่ด้านหลังทางเดินอาคาร 3',
    labelPosition: [-47.5, 8.2, -3],
    cameraPosition: [-66, 17, 14],
    cameraTarget: [-47.5, 2.5, -3],
    showLabelByDefault: true,
  },
  {
    id: 'football-field',
    name: 'สนามฟุตบอล',
    shortName: 'สนามฟุตบอล',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    accentHex: '#2ca65a',
    description: 'สนามหญ้าสีเขียวขจีขนาดมาตรฐานใจกลางโรงเรียน ล้อมรอบด้วยอัฒจันทร์อาคารรวมใจและอาคารเรียนทั้ง 4 ด้าน',
    labelPosition: [2.2, 5.5, -10.5],
    cameraPosition: [26, 26, 18],
    cameraTarget: [2.2, 0.5, -10.5],
    showLabelByDefault: true,
  },
  {
    id: 'dome',
    name: 'โดมวชิรานุวัตร',
    shortName: 'โดมวชิรานุวัตร',
    zone: 'south',
    zoneLabel: 'โซนล่าง · ทิศใต้',
    accentHex: '#d44c42',
    description: 'โดมอเนกประสงค์หลังคาโค้งสีแดงขนาดใหญ่ ใช้สำหรับกิจกรรมหน้าเสาธง กีฬาในร่ม และงานพิธีสำคัญของโรงเรียน',
    labelPosition: [-2, 15.6, 19.8],
    cameraPosition: [24, 17, 0],
    cameraTarget: [-2, 4.5, 19.8],
    showLabelByDefault: true,
  },
  {
    id: 'flagpole',
    name: 'เสาธงชาติ',
    shortName: 'เสาธง',
    zone: 'south',
    zoneLabel: 'โซนล่าง · ระหว่างอาคาร 2 กับโดม',
    accentHex: '#2563eb',
    description: 'เสาธงโรงเรียนบนฐานแปดเหลี่ยมสีขาว ประดับธงชาติไทยโบกสะบัดอยู่ตรงลานระหว่างอาคาร 2 และโดมวชิรานุวัตร',
    labelPosition: [-2, 16.5, 31.4],
    cameraPosition: [18, 12, 24],
    cameraTarget: [-2, 6.2, 31.4],
    showLabelByDefault: true,
  },
  {
    id: 'building-2',
    name: 'อาคาร 2 (สีขาว)',
    shortName: 'อาคาร 2',
    zone: 'south',
    zoneLabel: 'โซนล่าง · ทิศใต้',
    accentHex: '#b55342',
    description: 'อาคารเรียน 3 ชั้นสีขาวสะอาดตาตัดกับหลังคาสีอิฐส้มแดง ด้านหน้าเรียงรายไปด้วยต้นไม้สีเขียวตลอดแนวกำแพง',
    labelPosition: [-6, 15.5, 40.2],
    cameraPosition: [18, 17, 67],
    cameraTarget: [-6, 5, 40.2],
    showLabelByDefault: true,
  },
  {
    id: 'entrance-gate',
    name: 'ประตูทางเข้า',
    shortName: 'ประตูทางเข้า',
    zone: 'east',
    zoneLabel: 'ด้านหน้า · ป้ายชื่อโรงเรียนสามพรานวิทยา',
    accentHex: '#3b82f6',
    description: 'ประตูทางเข้าหลักฝั่งซอยสระพนอม 10 ประดับป้ายชื่อโรงเรียนสามพรานวิทยา พร้อมป้อมยามและซุ้มเสาสีชมพู-ขาว',
    labelPosition: [24.8, 8.8, -40],
    cameraPosition: [46, 11, -46],
    cameraTarget: [24.5, 3, -40],
    showLabelByDefault: true,
  },
  {
    id: 'exit-gate',
    name: 'ประตูทางออก',
    shortName: 'ประตูทางออก',
    zone: 'east',
    zoneLabel: 'ด้านหน้า · ทิศตะวันออกเฉียงใต้',
    accentHex: '#2563eb',
    description: 'ประตูทางออกฝั่งทิศตะวันออกเฉียงใต้ เชื่อมระหว่างซอยสระพนอม 10 กับถนนใหญ่ด้านหน้าโรงเรียน',
    labelPosition: [24.8, 8.5, 40.2],
    cameraPosition: [46, 13, 53],
    cameraTarget: [24.5, 2.8, 40.2],
    showLabelByDefault: true,
  },
  {
    id: 'alley-road',
    name: 'ถนนในซอย (ซอยสระพนอม 10)',
    shortName: 'ถนนในซอย',
    zone: 'east',
    zoneLabel: 'ด้านหน้า · ทิศตะวันออก',
    accentHex: '#475569',
    description: 'ถนนในซอยฝั่งทิศตะวันออกของโรงเรียน มีไฟส่องสว่างตลอดสาย ทางม้าลาย และรถยนต์สัญจรไปมา',
    labelPosition: [31, 4.8, -6],
    cameraPosition: [44, 15, 22],
    cameraTarget: [31, 0.5, -10],
    showLabelByDefault: false,
  },
  {
    id: 'community',
    name: 'ชุมชนรอบโรงเรียน',
    shortName: 'ชุมชน',
    zone: 'east',
    zoneLabel: 'ด้านหน้า · ฝั่งตรงข้ามซอย',
    accentHex: '#8b5e3c',
    description: 'ย่านที่อยู่อาศัยและบ้านเรือนชุมชนฝั่งตรงข้ามถนนซอยสระพนอม 10 สร้างสีสันและชีวิตชีวาให้บริเวณโดยรอบ',
    labelPosition: [52, 10.5, -5],
    cameraPosition: [82, 26, 22],
    cameraTarget: [52, 3, -5],
    showLabelByDefault: true,
  },
];

export function formatThaiTime(hourFloat: number): {
  clockText: string;
  phaseLabel: string;
  isNight: boolean;
} {
  const normalized = ((hourFloat % 24) + 24) % 24;
  const hours = Math.floor(normalized);
  const minutes = Math.floor((normalized - hours) * 60);
  const clockText = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} น.`;

  let phaseLabel = 'กลางวัน';
  if (normalized < 5.5 || normalized >= 19.5) {
    phaseLabel = 'กลางคืน';
  } else if (normalized < 7.5) {
    phaseLabel = 'รุ่งสาง';
  } else if (normalized < 11) {
    phaseLabel = 'ยามเช้า';
  } else if (normalized < 15.5) {
    phaseLabel = 'กลางวัน';
  } else if (normalized < 17.5) {
    phaseLabel = 'ยามบ่าย';
  } else {
    phaseLabel = 'ยามเย็น';
  }

  return {
    clockText,
    phaseLabel,
    isNight: normalized < 6.1 || normalized >= 18.4,
  };
}
