import { BilingualText, Language, RegionId } from './types';

export const WHOLESOME_GREETINGS: Record<string, BilingualText> = {
  salam: {
    en: 'Assalam-o-Alaikum, friends!',
    ur: 'السلام علیکم دوستو!',
  },
  welcome: {
    en: 'Khush Amdeed! Welcome to Pakistan.',
    ur: 'خوش آمدید! پاکستان میں خوش آمدید۔',
  },
  plant_trees: {
    en: 'Let us plant more trees together!',
    ur: 'آئیے مل کر مزید درخت لگائیں!',
  },
  safe_driving: {
    en: 'Great safe driving and kindness!',
    ur: 'بہترین محفوظ ڈرائیونگ اور خوش اخلاقی!',
  },
  heritage: {
    en: 'Our history and crafts are amazing.',
    ur: 'ہماری تاریخ اور دستکاری شاندار ہیں۔',
  },
  teamwork: {
    en: 'Teamwork makes every village shine!',
    ur: 'مل جل کر کام کرنے سے ہر گاؤں چمکتا ہے!',
  },
};

export const REGION_INFO: Record<
  RegionId,
  {
    name: BilingualText;
    province: BilingualText;
    localGreeting: BilingualText;
    craft: BilingualText;
    description: BilingualText;
    color: string;
    spawn: { x: number; z: number; rotY: number };
  }
> = {
  islamabad_punjab: {
    name: {
      en: 'Lahore & Margalla Heartland',
      ur: 'لاہور اور مارگلہ کا دلکش مرکز',
    },
    province: {
      en: 'Punjab & Islamabad',
      ur: 'پنجاب اور اسلام آباد',
    },
    localGreeting: {
      en: 'Sat Sri Akal / Ji Aayan Nu (Punjabi) · Assalam-o-Alaikum',
      ur: 'جی آیاں نوں (پنجابی) · السلام علیکم',
    },
    craft: {
      en: 'Pakistani Truck Art & Pietra Dura Stonework',
      ur: 'پاکستانی ٹرک آرٹ اور سنگ مرمر کی نقاشی',
    },
    description: {
      en: 'Home to Minar-e-Pakistan, Mughal sandstone arches, bustling chai dhabas, and lush Margalla parklands.',
      ur: 'مینارِ پاکستان، مغل طرز کی محرابیں، چائے کے ڈھابے اور مارگلہ کے سرسبز باغات کا مرکز۔',
    },
    color: '#10b981',
    spawn: { x: 0, z: 22, rotY: Math.PI },
  },
  kpk_valleys: {
    name: {
      en: 'Swat & Karakoram Alpine Valley',
      ur: 'سوات اور قراقرم کی حسین وادیاں',
    },
    province: {
      en: 'Khyber Pakhtunkhwa',
      ur: 'خیبر پختونخوا',
    },
    localGreeting: {
      en: 'Starray Mashay / Pa Khair Raghlay (Pashto)',
      ur: 'پخیر راغلے (پشتو خوش آمدید)',
    },
    craft: {
      en: 'Swati Wood Carving & Chitrali Pakol Wool',
      ur: 'سواتی لکڑی کی کندہ کاری اور چترالی پکول',
    },
    description: {
      en: 'Snow-crowned peaks, glacial emerald rivers, wooden suspension bridges, and ancient Gandhara heritage.',
      ur: 'برف پوش چوٹیاں، نیلگوں دریا، لکڑی کے معلق پل اور گندھارا کی قدیم تہذیب۔',
    },
    color: '#38bdf8',
    spawn: { x: 0, z: -82, rotY: 0 },
  },
  gilgit_village: {
    name: {
      en: 'Indus Agricultural Village',
      ur: 'سندھ زراعتی گاؤں اور باغات',
    },
    province: {
      en: 'Gilgit-Baltistan & Rural Plains',
      ur: 'گلگت بلتستان اور دیہی علاقہ',
    },
    localGreeting: {
      en: 'Juley / Khush Amdeed (Shina & Balti)',
      ur: 'جولے / خوش آمدید (شینا اور بلتی)',
    },
    craft: {
      en: 'Solar Irrigation, Handwoven Shawls & Pottery',
      ur: 'شمسی آبپاشی، ہینڈلوم شال اور مٹی کے برتن',
    },
    description: {
      en: 'Golden mustard fields, community schoolhouse, solar water wells, and welcoming village elders.',
      ur: 'سرسوں کے سنہری کھیت، گاؤں کا اسکول، شمسی کنواں اور مہمان نواز دیہاتی۔',
    },
    color: '#eab308',
    spawn: { x: 88, z: 12, rotY: -Math.PI / 2 },
  },
  sindh_coast: {
    name: {
      en: 'Karachi Coast & Thatta Heritage',
      ur: 'کراچی کا ساحل اور ٹھٹہ ورثہ',
    },
    province: {
      en: 'Sindh',
      ur: 'سندھ',
    },
    localGreeting: {
      en: 'Bhali Karey Aaya (Sindhi Welcome)',
      ur: 'ڀلي ڪري آيا (سندھی خوش آمدید)',
    },
    craft: {
      en: 'Sindhi Ajrak Block Printing & Boat Building',
      ur: 'سندھی اجرک کی چھپائی اور لکڑی کی کشتیاں',
    },
    description: {
      en: 'Arabian Sea waves, coastal lighthouse, traditional wooden dhow boats, and vibrant Ajrak craft pavilions.',
      ur: 'بحیرہ عرب کی لہریں، ساحلی لائٹ ہاؤس، روایتی کشتیاں اور اجرک کی خوبصورت دستکاری۔',
    },
    color: '#0ea5e9',
    spawn: { x: 6, z: 108, rotY: Math.PI },
  },
  balochistan_canyon: {
    name: {
      en: 'Hingol Canyon & Ziarat Oasis',
      ur: 'ہنگول کی چٹانیں اور زیارت نخلستان',
    },
    province: {
      en: 'Balochistan',
      ur: 'بلوچستان',
    },
    localGreeting: {
      en: 'Wash Aatkey (Balochi Welcome)',
      ur: 'وش آتکے (بلوچی خوش آمدید)',
    },
    craft: {
      en: 'Balochi Mirror-Work Embroidery & Date Palms',
      ur: 'بلوچی شیشہ کاری کڑھائی اور کھجور کے باغات',
    },
    description: {
      en: 'Sculpted golden sandstone arches, ancient juniper groves, and desert oasis hospitality.',
      ur: 'سنہری چٹانوں کی قدرتی محراب، قدیم صنوبر کے درخت اور صحرائی نخلستان۔',
    },
    color: '#f59e0b',
    spawn: { x: -94, z: 16, rotY: Math.PI / 2 },
  },
};

export const UI_STRINGS = {
  appTitle: {
    en: 'Pakistan – The Open World',
    ur: 'پاکستان – اوپن ورلڈ ایڈونچر',
  },
  appSubtitle: {
    en: 'Family-Friendly 3D Cultural & Environmental Exploration',
    ur: 'خاندانی و تعلیمی 3D ثقافتی اور ماحولیاتی سفر',
  },
  enterWorld: {
    en: 'Enter Pakistan',
    ur: 'پاکستان کی سیر شروع کریں',
  },
  singlePlayer: {
    en: 'Single Player',
    ur: 'سنگل پلیئر',
  },
  multiPlayer: {
    en: 'Multiplayer World',
    ur: 'ملٹی پلیئر دنیا',
  },
  chooseCharacter: {
    en: 'Choose Explorer',
    ur: 'اپنا کردار منتخب کریں',
  },
  maleName: {
    en: 'Ayaan (Male)',
    ur: 'ایان (لڑکا)',
  },
  femaleName: {
    en: 'Zoya (Female)',
    ur: 'زویا (لڑکی)',
  },
  playerNameLabel: {
    en: 'Explorer Name',
    ur: 'کھلاڑی کا نام',
  },
  outfitLabel: {
    en: 'Traditional Attire Color',
    ur: 'لباس کا رنگ',
  },
  roomLabel: {
    en: 'Multiplayer Region Channel',
    ur: 'ملٹی پلیئر چینل',
  },
  languageLabel: {
    en: 'Language / زبان',
    ur: 'زبان / Language',
  },
  hideControls: {
    en: 'Hide Dock',
    ur: 'پینل چھپائیں',
  },
  showControls: {
    en: 'Show Dock',
    ur: 'پینل دکھائیں',
  },
  exploreCam: {
    en: 'Explore View',
    ur: 'سیر کیمرہ',
  },
  faceCam: {
    en: 'Face Close-Up',
    ur: 'چہرے کا کلوز اپ',
  },
  worldMap: {
    en: 'World Map',
    ur: 'پاکستان کا نقشہ',
  },
  missionsJournal: {
    en: 'Journal & Quests',
    ur: 'تعلیمی مشنز',
  },
  wellnessBtn: {
    en: 'Healthy Gaming',
    ur: 'صحت مند گیمنگ',
  },
  talkAction: {
    en: 'Talk (E)',
    ur: 'بات کریں (E)',
  },
  driveAction: {
    en: 'Drive Vehicle (F)',
    ur: 'گاڑی چلائیں (F)',
  },
  exitVehicle: {
    en: 'Exit Vehicle (F)',
    ur: 'گاڑی سے اتریں (F)',
  },
  interactAction: {
    en: 'Interact (E)',
    ur: 'تعاون کریں (E)',
  },
  seatbeltOn: {
    en: 'Seatbelt Fastened',
    ur: 'سیٹ بیلٹ بند ہے',
  },
  seatbeltOff: {
    en: 'Fasten Seatbelt (B)',
    ur: 'سیٹ بیلٹ باندھیں (B)',
  },
  speedLimitSafe: {
    en: 'Safe Speed',
    ur: 'محفوظ رفتار',
  },
  speedLimitWarning: {
    en: 'Slow Down for Pedestrians!',
    ur: 'پیدل چلنے والوں کے لیے رفتار کم کریں!',
  },
  reminder40Title: {
    en: '40-Minute Healthy Gaming Reminder',
    ur: '40 منٹ کی صحت مند گیمنگ یاد دہانی',
  },
  reminder40Body: {
    en: 'You have been exploring for 40 minutes. Gameplay will automatically pause in 5 minutes for a refreshing 15-minute break.',
    ur: 'آپ 40 منٹ سے کھیل رہے ہیں۔ 5 منٹ بعد گیم خودکار طور پر 15 منٹ کے آرام کے لیے رک جائے گی۔',
  },
  takeBreakNow: {
    en: 'Take Break Now',
    ur: 'ابھی آرام کریں',
  },
  dismiss: {
    en: 'Got It',
    ur: 'سمجھ گیا',
  },
  restTitle: {
    en: 'Time for a 15-Minute Healthy Rest',
    ur: '15 منٹ کے صحت مند آرام کا وقت',
  },
  restBody: {
    en: 'You reached 45 minutes of active play. Both Single Player and Multiplayer are paused so you can rest your eyes, drink water, and stretch.',
    ur: 'آپ نے 45 منٹ کا کھیل مکمل کر لیا ہے۔ آنکھوں کے آرام، پانی پینے اور چہل قدمی کے لیے سنگل اور ملٹی پلیئر دونوں عارضی طور پر روک دیے گئے ہیں۔',
  },
  dailyLimitReachedTitle: {
    en: 'Daily Playtime Limit Reached',
    ur: 'روزانہ کھیلنے کی حد مکمل ہو گئی',
  },
  dailyLimitReachedBody: {
    en: 'You have completed your configured daily playtime goal. Great teamwork today — come back tomorrow for more adventures!',
    ur: 'آپ نے آج کے مقررہ وقت تک بہترین انداز میں کھیل مکمل کر لیا ہے۔ باقی مہم جوئی کل جاری رکھیں!',
  },
  familyPolicyBanner: {
    en: '100% Family-Friendly · Educational · Kindness, History & Nature',
    ur: '100% خاندانی و محفوظ · تعلیمی · نیکی، تاریخ اور فطرت سے محبت',
  },
};

export function t(text: BilingualText, lang: Language): string {
  return text[lang];
}
