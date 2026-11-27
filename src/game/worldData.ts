import { InteractablePoint, MissionStep, NPCDefinition, RegionId } from './types';

export const WORLD_HALF_SIZE = 210;

export function getRegionAt(x: number, z: number): RegionId {
  if (z < -42) return 'kpk_valleys';
  if (z > 65) return 'sindh_coast';
  if (x > 52) return 'gilgit_village';
  if (x < -52) return 'balochistan_canyon';
  return 'islamabad_punjab';
}

export function isOnRoad(x: number, z: number): boolean {
  // North-South Grand Trunk Highway (x ≈ 0, z from -115 to 120)
  if (Math.abs(x) < 4.5 && z >= -118 && z <= 122) return true;
  // East-West Cross-Country Highway (z ≈ 12, x from -120 to 120)
  if (Math.abs(z - 12) < 4.5 && x >= -122 && x <= 122) return true;
  // Heritage Plaza Ring around Lahore / Minar-e-Pakistan (center 0, 0)
  const rCenter = Math.hypot(x, z);
  if (rCenter > 15 && rCenter < 22) return true;
  return false;
}

export function getSpeedLimitAt(x: number, z: number): number {
  // Urban plazas & villages have 35 km/h pedestrian-safe limit; highways allow 65 km/h
  if (Math.hypot(x, z) < 34) return 35;
  if (Math.hypot(x - 88, z - 12) < 32) return 30;
  if (Math.hypot(x, z - -82) < 30) return 30;
  if (Math.hypot(x - 6, z - 108) < 32) return 35;
  if (Math.hypot(x - -94, z - 16) < 30) return 35;
  return 65;
}

export function groundHeightAt(x: number, z: number): number {
  // Smoothly flatten roads and plazas so vehicles and buildings sit flush
  let roadFlatten = 1.0;
  if (isOnRoad(x, z)) roadFlatten = 0.05;

  // Plaza flattening zones
  const plazas = [
    { px: 0, pz: 0, r: 28 },       // Lahore & Islamabad Heritage Plaza
    { px: 0, pz: -82, r: 22 },     // KPK Valley Village
    { px: 88, pz: 12, r: 26 },     // Indus Agricultural Village
    { px: 6, pz: 108, r: 24 },     // Sindh Coastal Promenade
    { px: -94, pz: 16, r: 24 },    // Balochistan Oasis
  ];

  for (const p of plazas) {
    const d = Math.hypot(x - p.px, z - p.pz);
    if (d < p.r) {
      roadFlatten = Math.min(roadFlatten, Math.max(0, (d - p.r * 0.6) / (p.r * 0.4)) * 0.15);
    }
  }

  // Gentle natural undulation
  let h =
    Math.sin(x * 0.035) * Math.cos(z * 0.035) * 1.1 +
    Math.sin(x * 0.08 + z * 0.06) * 0.35;

  // Northern Karakoram Mountains rise dramatically for z < -55
  if (z < -55) {
    const northDist = -55 - z;
    // Keep a carved river valley corridor near x = 0 until z = -120
    const valleyCarve = Math.exp(-(x * x) / (2 * 24 * 24));
    const mountainRise = Math.pow(northDist * 0.085, 1.45) * (1 - 0.78 * valleyCarve);
    h += mountainRise;
  }

  // Riverbed channel running through northern valley (x ≈ -18..18 around z ≈ -95)
  const riverZ = -96 + Math.sin(x * 0.06) * 6;
  const distToRiver = Math.abs(z - riverZ);
  if (z < -65 && distToRiver < 10) {
    const t = 1 - distToRiver / 10;
    h -= t * t * 2.4;
  }

  // Western Balochistan Sandstone mesas & canyon ridges (x < -60)
  if (x < -60) {
    const westDist = -60 - x;
    const oasisCarve = Math.exp(-((x + 94) ** 2 + (z - 16) ** 2) / (2 * 26 * 26));
    const mesa = Math.sin(x * 0.07) * Math.cos(z * 0.09) * 3.5 + Math.pow(westDist * 0.04, 1.3);
    h += Math.max(0, mesa) * (1 - 0.9 * oasisCarve);
  }

  // Southern Arabian Sea slope (z > 120)
  if (z > 120) {
    const seaDist = z - 120;
    h = h * 0.3 - seaDist * 0.14;
  }

  // Outer perimeter natural mountain/cliff rim so player never walks into a void
  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  if (edgeDist > 165 && z < 135) {
    const rim = (edgeDist - 165) * 0.55;
    h += rim;
  }

  // Keep coastal water shallow floor
  if (z > 134) {
    return Math.min(-0.9, h);
  }

  // Keep plazas level at regional base elevation
  const basePlazaHeight =
    z < -55
      ? 2.2
      : x > 55
        ? 0.6
        : x < -55
          ? 1.4
          : z > 85
            ? 0.35
            : 0.2;

  return basePlazaHeight * (1 - roadFlatten) + (h + basePlazaHeight * 0.3) * roadFlatten;
}

export interface StairwellDef {
  id: string;
  x1: number;
  z1: number;
  y1: number;
  x2: number;
  z2: number;
  y2: number;
  width: number;
  steps: number;
  materialKind: 'sandstone' | 'wood' | 'stone' | 'plaster';
}

export interface ElevatedPlatformDef {
  id: string;
  shape: 'box' | 'circle';
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  radius?: number;
  topY: number;
}

export const WALKABLE_STAIRS: StairwellDef[] = [
  // 1. Minar-e-Pakistan Grand Marble Stairwell (South entrance up to base terrace)
  {
    id: 'stair_minar',
    x1: 0,
    z1: -13.8,
    y1: 0.22,
    x2: 0,
    z2: -17.6,
    y2: 1.9,
    width: 4.4,
    steps: 10,
    materialKind: 'sandstone',
  },
  // 2. Lahore Mughal Watchtower Rooftop Stairwell (adjacent to Mughal Archway)
  {
    id: 'stair_lahore_tower',
    x1: -22.5,
    z1: -4,
    y1: 0.25,
    x2: -22.5,
    z2: -10.5,
    y2: 4.1,
    width: 2.6,
    steps: 14,
    materialKind: 'sandstone',
  },
  // 3. Indus Village Schoolhouse Exterior Stairwell (climbs onto solar rooftop!)
  {
    id: 'stair_school_roof',
    x1: 91.0,
    z1: 21.8,
    y1: 0.65,
    x2: 97.5,
    z2: 21.8,
    y2: 4.6,
    width: 2.2,
    steps: 14,
    materialKind: 'plaster',
  },
  // 4. KPK Mountain Watchtower & Gandhara Terrace Stairwell
  {
    id: 'stair_kpk_lookout',
    x1: 14,
    z1: -76.5,
    y1: 2.2,
    x2: 14,
    z2: -81.0,
    y2: 3.65,
    width: 3.0,
    steps: 8,
    materialKind: 'stone',
  },
  // 5. Sindh Coastal Lighthouse Lookout Deck Stairwell
  {
    id: 'stair_sindh_deck',
    x1: 18,
    z1: 107.5,
    y1: 0.35,
    x2: 18,
    z2: 114.2,
    y2: 3.6,
    width: 2.6,
    steps: 12,
    materialKind: 'wood',
  },
  // 6. Balochistan Canyon Sandstone Lookout Steps
  {
    id: 'stair_baloch_ridge',
    x1: -104,
    z1: 24.5,
    y1: 1.4,
    x2: -104,
    z2: 17.8,
    y2: 4.8,
    width: 2.8,
    steps: 12,
    materialKind: 'sandstone',
  },
];

export const ELEVATED_PLATFORMS: ElevatedPlatformDef[] = [
  // Minar-e-Pakistan Marble Viewing Terrace
  {
    id: 'plat_minar',
    shape: 'circle',
    cx: 0,
    cz: -24,
    halfW: 7.4,
    halfD: 7.4,
    radius: 7.4,
    topY: 1.9,
  },
  // Lahore Watchtower Rooftop Balcony
  {
    id: 'plat_lahore_tower',
    shape: 'box',
    cx: -22.5,
    cz: -13.8,
    halfW: 3.6,
    halfD: 3.5,
    topY: 4.1,
  },
  // Indus Village Schoolhouse Rooftop
  {
    id: 'plat_school_roof',
    shape: 'box',
    cx: 98,
    cz: 26,
    halfW: 4.8,
    halfD: 3.4,
    topY: 4.6,
  },
  // Gandhara Stupa Plinth Terrace
  {
    id: 'plat_gandhara',
    shape: 'box',
    cx: 14,
    cz: -84,
    halfW: 3.2,
    halfD: 3.2,
    topY: 3.65,
  },
  // Sindh Coastal Lookout Deck
  {
    id: 'plat_sindh_deck',
    shape: 'box',
    cx: 18,
    cz: 117.5,
    halfW: 3.4,
    halfD: 3.4,
    topY: 3.6,
  },
  // Balochistan Canyon Overlook Mesa
  {
    id: 'plat_baloch_ridge',
    shape: 'box',
    cx: -104,
    cz: 14.2,
    halfW: 3.8,
    halfD: 3.6,
    topY: 4.8,
  },
];

export function getWalkableHeightAt(x: number, z: number, currentY: number): number {
  let bestY = groundHeightAt(x, z);

  // Check stairwells (smooth ramp surface over steps)
  for (const s of WALKABLE_STAIRS) {
    const dx = s.x2 - s.x1;
    const dz = s.z2 - s.z1;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 0.001) continue;
    const len = Math.sqrt(lenSq);
    const ux = dx / len;
    const uz = dz / len;
    const relX = x - s.x1;
    const relZ = z - s.z1;
    const along = relX * ux + relZ * uz;
    const perp = Math.abs(-relX * uz + relZ * ux);

    if (along >= -0.35 && along <= len + 0.35 && perp <= s.width * 0.5 + 0.25) {
      const t = Math.max(0, Math.min(1, along / len));
      const stairY = s.y1 + (s.y2 - s.y1) * t;
      if (stairY <= currentY + 1.15) {
        bestY = Math.max(bestY, stairY);
      }
    }
  }

  // Check elevated platforms & rooftops
  for (const p of ELEVATED_PLATFORMS) {
    let inside = false;
    if (p.shape === 'circle' && p.radius) {
      inside = Math.hypot(x - p.cx, z - p.cz) <= p.radius;
    } else {
      inside =
        Math.abs(x - p.cx) <= p.halfW && Math.abs(z - p.cz) <= p.halfD;
    }
    if (inside && currentY >= p.topY - 1.15) {
      bestY = Math.max(bestY, p.topY);
    }
  }

  return bestY;
}

export const INITIAL_MISSIONS: MissionStep[] = [
  {
    id: 'mission_heritage_lahore',
    title: {
      en: 'Guardians of Heritage & Truck Art',
      ur: 'ورثے اور ٹرک آرٹ کے محافظ',
    },
    description: {
      en: 'Inspect 3 historical & cultural plaques across Lahore, Gandhara, and Sindh to preserve Pakistan’s heritage.',
      ur: 'پاکستان کے ورثے کو محفوظ رکھنے کے لیے لاہور، گندھارا اور سندھ میں 3 تاریخی تختیوں کا مشاہدہ کریں۔',
    },
    region: 'islamabad_punjab',
    category: 'history',
    targetCount: 3,
    currentCount: 0,
    completed: false,
    rewardBadge: {
      en: 'Heritage Scholar Badge',
      ur: 'ماہرِ ورثہ بیج',
    },
    educationalFact: {
      en: 'Minar-e-Pakistan was built in Iqbal Park, Lahore (1960–1968), blending Mughal floral geometry with modern engineering.',
      ur: 'مینارِ پاکستان 1960 سے 1968 کے درمیان اقبال پارک لاہور میں تعمیر ہوا جو مغل طرزِ تعمیر اور جدید انجینئرنگ کا حسین امتزاج ہے۔',
    },
  },
  {
    id: 'mission_eco_trees',
    title: {
      en: 'Green Pakistan Reforestation',
      ur: 'سرسبز پاکستان شجرکاری مہم',
    },
    description: {
      en: 'Plant 4 native Deodar Pine & Shisham saplings in Margalla Park and the Northern Valleys.',
      ur: 'مارگلہ پارک اور شمالی وادیوں میں دیودار اور شیشم کے 4 مقامی پودے لگائیں۔',
    },
    region: 'kpk_valleys',
    category: 'environment',
    targetCount: 4,
    currentCount: 0,
    completed: false,
    rewardBadge: {
      en: 'Eco Steward Badge',
      ur: 'ماحول دوست محافظ بیج',
    },
    educationalFact: {
      en: 'Pakistan’s northern Deodar cedar forests shelter snow leopards, markhor, and protect mountain watersheds.',
      ur: 'پاکستان کے شمالی دیودار کے جنگلات برفانی چیتے، مارخور اور پہاڑی آبی ذخائر کی حفاظت کرتے ہیں۔',
    },
  },
  {
    id: 'mission_road_safety',
    title: {
      en: 'Safe Roads & Solar Aid Delivery',
      ur: 'محفوظ ڈرائیونگ اور شمسی امداد کی فراہمی',
    },
    description: {
      en: 'Drive carefully with your seatbelt fastened (respecting speed limits) and deliver 2 solar book/water kits to the Indus Village & Balochistan Oasis.',
      ur: 'سیٹ بیلٹ باندھ کر اور رفتار کی حد کا خیال رکھتے ہوئے انڈس گاؤں اور بلوچستان نخلستان میں 2 شمسی کتاب و پانی کٹس پہنچائیں۔',
    },
    region: 'gilgit_village',
    category: 'road_safety',
    targetCount: 2,
    currentCount: 0,
    completed: false,
    rewardBadge: {
      en: 'Road Safety & Service Star',
      ur: 'محفوظ ڈرائیونگ اور خدمتِ خلق ستارہ',
    },
    educationalFact: {
      en: 'Fastening seatbelts and slowing down near village schools reduces road injuries by more than half.',
      ur: 'سیٹ بیلٹ باندھنا اور اسکولوں کے قریب رفتار کم رکھنا سڑک کے حادثات کو نمایاں طور پر کم کرتا ہے۔',
    },
  },
  {
    id: 'mission_festival_lanterns',
    title: {
      en: 'Festival of Unity & Crafts',
      ur: 'اتحاد اور دستکاری کا تہوار',
    },
    description: {
      en: 'Light 3 cultural festival lanterns across the Sindhi Ajrak Pavilion and Balochi Oasis to celebrate regional crafts.',
      ur: 'علاقائی دستکاری منانے کے لیے سندھی اجرک پویلین اور بلوچستان نخلستان میں 3 ثقافتی فانوس روشن کریں۔',
    },
    region: 'sindh_coast',
    category: 'culture',
    targetCount: 3,
    currentCount: 0,
    completed: false,
    rewardBadge: {
      en: 'Cultural Ambassador',
      ur: 'ثقافتی سفیر بیج',
    },
    educationalFact: {
      en: 'Sindhi Ajrak uses natural indigo, madder, and block-printing techniques passed down for over 4,000 years since Mohenjo-Daro.',
      ur: 'سندھی اجرک میں قدرتی نیل اور بلاک پرنٹنگ کی 4 ہزار سال قدیم موہنجوداڑو کی روایت زندہ ہے۔',
    },
  },
  {
    id: 'mission_cricket_teamwork',
    title: {
      en: 'Lahore Friendship Cricket Cup',
      ur: 'لاہور دوستی کرکٹ کپ',
    },
    description: {
      en: 'Visit the 2 community sports wickets at the Lahore Cricket Ground to practice teamwork and fair play.',
      ur: 'ٹیم ورک اور اسپورٹس مین شپ کے فروغ کے لیے لاہور کرکٹ گراؤنڈ کے 2 وکٹ اسٹیشنز پر مشق کریں۔',
    },
    region: 'islamabad_punjab',
    category: 'sports',
    targetCount: 2,
    currentCount: 0,
    completed: false,
    rewardBadge: {
      en: 'Fair Play Captain',
      ur: 'کھیلوں اور ٹیم ورک کا کپتان',
    },
    educationalFact: {
      en: 'Sialkot, Punjab produces over half of the world’s hand-stitched footballs and world-class cricket gear!',
      ur: 'پنجاب کا شہر سیالکوٹ دنیا بھر کے آدھے سے زیادہ ہاتھ سے بنے فٹ بال اور معیاری کرکٹ سامان تیار کرتا ہے!',
    },
  },
];

export const NPCS: NPCDefinition[] = [
  {
    id: 'npc_tariq',
    name: { en: 'Ustad Tariq', ur: 'استاد طارق' },
    role: { en: 'Master Truck Artist & Historian', ur: 'ماہر ٹرک آرٹسٹ اور مؤرخ' },
    region: 'islamabad_punjab',
    x: -10,
    z: 8,
    rotY: 0.4,
    gender: 'male',
    outfitColor: 0x0f766e,
    accentColor: 0xf59e0b,
    skinTone: 0xc99672,
    greeting: {
      en: 'Assalam-o-Alaikum! Welcome to the Lahore Heritage Plaza. Every floral brushstroke on our trucks tells a story of joy and poetry.',
      ur: 'السلام علیکم! لاہور ہیرٹیج پلازہ میں خوش آمدید۔ ہمارے ٹرکوں پر بنا ہر پھول اور نقش خوشی اور شاعری کی کہانی سناتا ہے۔',
    },
    story: {
      en: 'Look toward Minar-e-Pakistan and the red sandstone Mughal arch behind me. Explore the heritage plaques across Punjab, KPK, and Sindh to unlock the Heritage Scholar Badge!',
      ur: 'میرے پیچھے مینارِ پاکستان اور مغل طرز کی سرخ محراب دیکھیں۔ پنجاب، خیبر پختونخوا اور سندھ کی تاریخی تختیوں کا مشاہدہ کر کے ماہرِ ورثہ بیج حاصل کریں!',
    },
    educationalLesson: {
      en: 'Pakistani Truck Art (Phool Patti) combines Mughal floral geometry, calligraphy, and reflective metalwork to spread positivity along highways.',
      ur: 'پاکستانی ٹرک آرٹ (پھول پتی) مغل نقاشی، خطاطی اور چمکدار دھاتی کام کا حسین امتزاج ہے جو شاہراہوں پر مسکراہٹیں بکھیرتا ہے۔',
    },
    missionId: 'mission_heritage_lahore',
  },
  {
    id: 'npc_sara',
    name: { en: 'Dr. Sara', ur: 'ڈاکٹر سارہ' },
    role: { en: 'Margalla & Karakoram Ecologist', ur: 'ماہرِ ماحولیات (مارگلہ و قراقرم)' },
    region: 'kpk_valleys',
    x: -8,
    z: -78,
    rotY: 0.6,
    gender: 'female',
    outfitColor: 0x15803d,
    accentColor: 0xfef3c7,
    skinTone: 0xd7a886,
    greeting: {
      en: 'Pa Khair Raghlay! Breathing the crisp pine air of the northern valleys reminds us why protecting nature matters.',
      ur: 'پخیر راغلے! شمالی وادیوں کی تازہ ہوا ہمیں یاد دلاتی ہے کہ فطرت کا تحفظ ہم سب کی ذمہ داری ہے۔',
    },
    story: {
      en: 'We are planting native Deodar and Shisham saplings along the valley and parklands. Interact with the glowing sapling spots to grow our forest—even with friends in Multiplayer!',
      ur: 'ہم وادی اور پارکوں میں دیودار اور شیشم کے مقامی پودے لگا رہے ہیں۔ پودے لگانے کے مقامات پر جا کر درخت اگائیں—ملٹی پلیئر میں دوستوں کے ساتھ بھی!',
    },
    educationalLesson: {
      en: 'One mature tree can absorb up to 22 kg of carbon dioxide per year while cooling soil and preventing mountain landslides.',
      ur: 'ایک تناور درخت سالانہ تقریباً 22 کلوگرام کاربن ڈائی آکسائیڈ جذب کرتا ہے اور پہاڑی تودوں کو روکنے میں مدد دیتا ہے۔',
    },
    missionId: 'mission_eco_trees',
  },
  {
    id: 'npc_karim',
    name: { en: 'Chacha Karim', ur: 'چاچا کریم' },
    role: { en: 'Village Elder & Road Safety Mentor', ur: 'بزرگِ دیہات اور روڈ سیفٹی رہنما' },
    region: 'gilgit_village',
    x: 82,
    z: 6,
    rotY: -0.5,
    gender: 'male',
    outfitColor: 0xb45309,
    accentColor: 0xfef08a,
    skinTone: 0xc28e69,
    greeting: {
      en: 'Khush Amdeed, my young friend! Our Indus village runs on solar water pumps and community teamwork.',
      ur: 'خوش آمدید میرے نوجوان دوست! ہمارا گاؤں شمسی پانی کے پمپوں اور باہمی تعاون کی روشن مثال ہے۔',
    },
    story: {
      en: 'Take a rickshaw or cultural jeep, fasten your seatbelt (B), obey the 30 km/h village speed limit, and deliver solar learning kits to our schoolhouse and Balochistan!',
      ur: 'رکشہ یا جیپ چلائیں، سیٹ بیلٹ (B) باندھیں، گاؤں میں 30 کلومیٹر فی گھنٹہ کی حدِ رفتار کا خیال رکھیں اور اسکول و بلوچستان تک شمسی کٹس پہنچائیں!',
    },
    educationalLesson: {
      en: 'In rural Pakistan, solar-powered micro-grids and clean water wells help students study safely after sunset.',
      ur: 'دیہی پاکستان میں شمسی توانائی اور صاف پانی کے کنویں طلبہ کو سورج غروب ہونے کے بعد بھی تعلیم جاری رکھنے میں مدد دیتے ہیں۔',
    },
    missionId: 'mission_road_safety',
  },
  {
    id: 'npc_bano',
    name: { en: 'Bano Apa', ur: 'بانو آپا' },
    role: { en: 'Sindhi Ajrak & Pottery Artisan', ur: 'سندھی اجرک اور کمہار فنکارہ' },
    region: 'sindh_coast',
    x: -4,
    z: 102,
    rotY: 0.3,
    gender: 'female',
    outfitColor: 0x991b1b,
    accentColor: 0x1e3a8a,
    skinTone: 0xc58d6b,
    greeting: {
      en: 'Bhali Karey Aaya! Listen to the gentle Arabian Sea breeze here along the Sindh coast.',
      ur: 'ڀلي ڪري آيا! سندھ کے ساحل پر بحیرہ عرب کی ٹھنڈی ہواؤں کا لطف اٹھائیں۔',
    },
    story: {
      en: 'We are preparing lanterns for the Festival of Unity! Light the cultural lanterns here at the Ajrak Pavilion and out in the Balochistan oasis.',
      ur: 'ہم اتحاد کے تہوار کے لیے فانوس سجا رہے ہیں! اجرک پویلین اور بلوچستان نخلستان میں ثقافتی فانوس روشن کریں۔',
    },
    educationalLesson: {
      en: 'Sindhi Ajrak patterns symbolize the stars, river waves, and harmony with nature using 16 traditional hand-carved wooden blocks.',
      ur: 'سندھی اجرک کے نقش ستاروں، دریا کی لہروں اور فطرت سے ہم آہنگی کی علامت ہیں جو لکڑی کے 16 روایتی بلاکس سے چھپتے ہیں۔',
    },
    missionId: 'mission_festival_lanterns',
  },
  {
    id: 'npc_bilal',
    name: { en: 'Coach Bilal', ur: 'کوچ بلال' },
    role: { en: 'Youth Cricket & Fair Play Coach', ur: 'نوجوان کرکٹ اور اسپورٹس کوچ' },
    region: 'islamabad_punjab',
    x: 24,
    z: 18,
    rotY: -1.1,
    gender: 'male',
    outfitColor: 0x047857,
    accentColor: 0xffffff,
    skinTone: 0xc8936f,
    greeting: {
      en: 'Assalam-o-Alaikum! Ready for friendly cricket practice? Respecting teammates and opponents alike is the true victory.',
      ur: 'السلام علیکم! دوستانہ کرکٹ مشق کے لیے تیار ہیں؟ ساتھیوں اور حریفوں کا احترام ہی اصل جیت ہے۔',
    },
    story: {
      en: 'Visit both wickets on our community pitch to test your agility and cheer on teamwork across Pakistan!',
      ur: 'ہمارے کمیونٹی گراؤنڈ کی دونوں وکٹوں کا چکر لگائیں اور پورے پاکستان میں ٹیم ورک کا جذبہ بڑھائیں!',
    },
    educationalLesson: {
      en: 'From street tape-ball cricket in Karachi and Lahore to polo in Shandur Pass, sports unite every province of Pakistan.',
      ur: 'کراچی و لاہور کی گلی کرکٹ سے شندور کے پولو گراؤنڈ تک، کھیل پاکستان کے تمام صوبوں کو محبت کے رشتے میں جوڑتے ہیں۔',
    },
    missionId: 'mission_cricket_teamwork',
  },
  {
    id: 'npc_amina',
    name: { en: 'Amina Baloch', ur: 'آمنہ بلوچ' },
    role: { en: 'Geographer & Canyon Guide', ur: 'ماہرِ جغرافیہ اور بلوچستان گائیڈ' },
    region: 'balochistan_canyon',
    x: -88,
    z: 12,
    rotY: 0.9,
    gender: 'female',
    outfitColor: 0x92400e,
    accentColor: 0xfbbf24,
    skinTone: 0xd09e7c,
    greeting: {
      en: 'Wash Aatkey! Welcome to Balochistan’s golden sandstone canyons and ancient juniper oasis.',
      ur: 'وش آتکے! بلوچستان کی سنہری چٹانوں اور قدیم صنوبر کے نخلستان میں خوش آمدید۔',
    },
    story: {
      en: 'Look at the natural sandstone arch carved by wind over millennia. Deliver solar kits or light the festival lantern here to share hope across provinces!',
      ur: 'ہواؤں سے صدیوں میں تراشی گئی قدرتی چٹانی محراب دیکھیں۔ یہاں شمسی کٹ پہنچائیں اور تہوار کا فانوس روشن کریں!',
    },
    educationalLesson: {
      en: 'Balochistan makes up 44% of Pakistan’s landmass and hosts the world-famous Ziarat juniper forests and Hingol National Park.',
      ur: 'بلوچستان رقبے کے لحاظ سے پاکستان کا سب سے بڑا صوبہ (44%) ہے جہاں زیارت کے قدیم صنوبر اور ہنگول نیشنل پارک واقع ہیں۔',
    },
    missionId: 'mission_festival_lanterns',
  },
];

export const INITIAL_INTERACTABLES: InteractablePoint[] = [
  // Heritage plaques (3)
  {
    id: 'plaque_minar',
    kind: 'heritage_plaque',
    region: 'islamabad_punjab',
    x: 4,
    z: -12,
    label: { en: 'Minar-e-Pakistan Plaque', ur: 'مینارِ پاکستان تعلیمی تختی' },
    fact: {
      en: 'Minar-e-Pakistan stands 62 meters tall in Greater Iqbal Park, Lahore, commemorating the 1940 Lahore Resolution.',
      ur: 'مینارِ پاکستان گریٹر اقبال پارک لاہور میں 62 میٹر بلند ہے جو 1940 کی قراردادِ لاہور کی یادگار ہے۔',
    },
    missionId: 'mission_heritage_lahore',
    completed: false,
  },
  {
    id: 'plaque_gandhara',
    kind: 'heritage_plaque',
    region: 'kpk_valleys',
    x: 12,
    z: -86,
    label: { en: 'Gandhara Heritage Stupa Plaque', ur: 'گندھارا تہذیب کی تختی' },
    fact: {
      en: 'Gandhara (Taxila & Swat) was a renowned ancient center of learning, sculpture, and Silk Road cultural exchange.',
      ur: 'گندھارا (ٹیکسلا اور سوات) قدیم زمانے میں علم، سنگ تراشی اور شاہراہِ ریشم کے ثقافتی تبادلے کا عظیم مرکز تھا۔',
    },
    missionId: 'mission_heritage_lahore',
    completed: false,
  },
  {
    id: 'plaque_indus',
    kind: 'heritage_plaque',
    region: 'sindh_coast',
    x: 16,
    z: 102,
    label: { en: 'Indus Valley Terracotta Plaque', ur: 'وادیِ سندھ کی تہذیب تختی' },
    fact: {
      en: 'Mohenjo-Daro in Sindh (2500 BCE) pioneered urban grid streets, covered drainage, and artisan pottery.',
      ur: 'سندھ میں موہنجوداڑو (2500 قبل مسیح) نے دنیا کو منظم شہری منصوبہ بندی اور ڈھکی ہوئی نالیوں کا نظام دیا۔',
    },
    missionId: 'mission_heritage_lahore',
    completed: false,
  },

  // Eco Sapling Spots (4)
  {
    id: 'sapling_1',
    kind: 'sapling_spot',
    region: 'islamabad_punjab',
    x: -22,
    z: -14,
    label: { en: 'Plant Shisham Sapling (Margalla)', ur: 'شیشم کا پودا لگائیں (مارگلہ)' },
    missionId: 'mission_eco_trees',
    completed: false,
  },
  {
    id: 'sapling_2',
    kind: 'sapling_spot',
    region: 'islamabad_punjab',
    x: 22,
    z: -18,
    label: { en: 'Plant Pine Sapling (Parkland)', ur: 'صنوبر کا پودا لگائیں (پارک)' },
    missionId: 'mission_eco_trees',
    completed: false,
  },
  {
    id: 'sapling_3',
    kind: 'sapling_spot',
    region: 'kpk_valleys',
    x: -14,
    z: -86,
    label: { en: 'Plant Deodar Cedar (Swat)', ur: 'دیودار کا پودا لگائیں (سوات)' },
    missionId: 'mission_eco_trees',
    completed: false,
  },
  {
    id: 'sapling_4',
    kind: 'sapling_spot',
    region: 'kpk_valleys',
    x: 10,
    z: -108,
    label: { en: 'Plant Apricot Tree (Hunza)', ur: 'خوبانی کا درخت لگائیں (ہنزہ)' },
    missionId: 'mission_eco_trees',
    completed: false,
  },

  // Solar Aid Delivery Drops (2)
  {
    id: 'delivery_school',
    kind: 'delivery_drop',
    region: 'gilgit_village',
    x: 96,
    z: 20,
    label: { en: 'Deliver Solar School Kits (Indus Village)', ur: 'شمسی تعلیمی کٹ اسکول میں دیں' },
    missionId: 'mission_road_safety',
    completed: false,
  },
  {
    id: 'delivery_oasis',
    kind: 'delivery_drop',
    region: 'balochistan_canyon',
    x: -100,
    z: 22,
    label: { en: 'Deliver Clean Water Filter (Balochistan)', ur: 'صاف پانی فلٹر پہنچائیں (بلوچستان)' },
    missionId: 'mission_road_safety',
    completed: false,
  },

  // Cultural Festival Lanterns (3)
  {
    id: 'lantern_ajrak',
    kind: 'lantern_post',
    region: 'sindh_coast',
    x: -10,
    z: 112,
    label: { en: 'Light Sindhi Ajrak Lantern', ur: 'سندھی اجرک فانوس روشن کریں' },
    missionId: 'mission_festival_lanterns',
    completed: false,
  },
  {
    id: 'lantern_coast',
    kind: 'lantern_post',
    region: 'sindh_coast',
    x: 14,
    z: 116,
    label: { en: 'Light Clifton Harbour Lantern', ur: 'کلفٹن ساحل فانوس روشن کریں' },
    missionId: 'mission_festival_lanterns',
    completed: false,
  },
  {
    id: 'lantern_baloch',
    kind: 'lantern_post',
    region: 'balochistan_canyon',
    x: -92,
    z: 26,
    label: { en: 'Light Hingol Oasis Lantern', ur: 'ہنگول نخلستان فانوس روشن کریں' },
    missionId: 'mission_festival_lanterns',
    completed: false,
  },

  // Cricket Practice Wickets (2)
  {
    id: 'cricket_1',
    kind: 'cricket_target',
    region: 'islamabad_punjab',
    x: 28,
    z: 24,
    label: { en: 'Bowling End Practice', ur: 'باؤلنگ اینڈ پریکٹس' },
    missionId: 'mission_cricket_teamwork',
    completed: false,
  },
  {
    id: 'cricket_2',
    kind: 'cricket_target',
    region: 'islamabad_punjab',
    x: 28,
    z: 10,
    label: { en: 'Batting Crease Teamwork', ur: 'بیٹنگ کریز ٹیم ورک' },
    missionId: 'mission_cricket_teamwork',
    completed: false,
  },
];
