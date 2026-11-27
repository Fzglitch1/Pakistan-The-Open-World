import React from 'react';
import {
  Globe,
  ShieldCheck,
  Users,
  User,
  Play,
  HeartHandshake,
} from 'lucide-react';
import {
  GameMode,
  Gender,
  Language,
  OutfitTheme,
  PlayerConfig,
} from '../game/types';
import { t, UI_STRINGS } from '../game/localization';

interface LobbyModalProps {
  lang: Language;
  onToggleLang: () => void;
  config: PlayerConfig;
  onChangeConfig: (next: PlayerConfig) => void;
  dailyLimitMinutes: number;
  onChangeDailyLimit: (mins: number) => void;
  onStart: () => void;
  isBlockedByRest: boolean;
}

const OUTFIT_OPTIONS: { id: OutfitTheme; labelEn: string; labelUr: string; hex: string }[] = [
  { id: 'emerald', labelEn: 'Emerald', labelUr: 'سبز زمرد', hex: '#0f766e' },
  { id: 'sandstone', labelEn: 'Sandstone', labelUr: 'سنہری مٹی', hex: '#b45309' },
  { id: 'royal_indigo', labelEn: 'Ajrak Indigo', labelUr: 'اجرک نیلا', hex: '#1e3a8a' },
  { id: 'saffron', labelEn: 'Marigold', labelUr: 'گیندے کا پیلا', hex: '#d97706' },
];

const ROOM_OPTIONS = [
  { id: 'pakistan-central', en: 'Lahore & Islamabad Hub', ur: 'لاہور اور اسلام آباد مرکز' },
  { id: 'northern-valleys', en: 'Karakoram & Swat Valley', ur: 'قراقرم اور سوات وادی' },
  { id: 'sindh-coast', en: 'Karachi Coast & Ajrak', ur: 'کراچی ساحل اور اجرک' },
];

export const LobbyModal: React.FC<LobbyModalProps> = ({
  lang,
  onToggleLang,
  config,
  onChangeConfig,
  dailyLimitMinutes,
  onChangeDailyLimit,
  onStart,
  isBlockedByRest,
}) => {
  const isUr = lang === 'ur';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/45 overflow-y-auto custom-scroll">
      <div
        dir={isUr ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl rounded-2xl bg-[#0c1411]/95 border border-white/15 p-6 md:p-8 shadow-2xl text-stone-100"
      >
        {/* Top Row: Title & Language Switch */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <p className="text-xs font-medium tracking-wide text-emerald-400">
              {t(UI_STRINGS.familyPolicyBanner, lang)}
            </p>
            <h1
              className={`mt-1.5 text-2xl md:text-3xl font-bold text-white ${
                isUr ? 'font-urdu' : 'font-display'
              }`}
            >
              {t(UI_STRINGS.appTitle, lang)}
            </h1>
            <p className={`mt-1 text-sm text-stone-300 ${isUr ? 'font-urdu' : ''}`}>
              {t(UI_STRINGS.appSubtitle, lang)}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleLang}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Globe className="w-4 h-4 text-emerald-400" />
            <span>{lang === 'en' ? 'اردو' : 'English'}</span>
          </button>
        </div>

        {/* Mode & Character Grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Mode Selection */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-2">
              {lang === 'en' ? 'Adventure Mode' : 'گیم موڈ منتخب کریں'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['single', 'multi'] as GameMode[]).map((mode) => {
                const active = config.mode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, mode })}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-white/5 border-white/15 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    {mode === 'single' ? (
                      <User className="w-4 h-4 shrink-0" />
                    ) : (
                      <Users className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {mode === 'single'
                        ? t(UI_STRINGS.singlePlayer, lang)
                        : t(UI_STRINGS.multiPlayer, lang)}
                    </span>
                  </button>
                );
              })}
            </div>

            {config.mode === 'multi' && (
              <div className="mt-3">
                <label className="block text-xs font-medium text-stone-400 mb-1.5">
                  {t(UI_STRINGS.roomLabel, lang)}
                </label>
                <select
                  value={config.roomId}
                  onChange={(e) =>
                    onChangeConfig({ ...config, roomId: e.target.value })
                  }
                  className="w-full rounded-lg bg-[#14201b] border border-white/15 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-emerald-400"
                >
                  {ROOM_OPTIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {lang === 'en' ? r.en : r.ur}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Explorer Name */}
            <div className="mt-3">
              <label className="block text-xs font-medium text-stone-400 mb-1.5">
                {t(UI_STRINGS.playerNameLabel, lang)}
              </label>
              <input
                type="text"
                maxLength={20}
                value={config.name}
                onChange={(e) =>
                  onChangeConfig({ ...config, name: e.target.value })
                }
                placeholder={config.gender === 'male' ? 'Ayaan' : 'Zoya'}
                className="w-full rounded-lg bg-[#14201b] border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          {/* Playable Character (Male / Female) & Attire */}
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-2">
              {t(UI_STRINGS.chooseCharacter, lang)}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['male', 'female'] as Gender[]).map((g) => {
                const active = config.gender === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        gender: g,
                        name:
                          config.name === 'Ayaan' || config.name === 'Zoya' || !config.name
                            ? g === 'male'
                              ? 'Ayaan'
                              : 'Zoya'
                            : config.name,
                      })
                    }
                    className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-amber-600 border-amber-400 text-white'
                        : 'bg-white/5 border-white/15 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    {g === 'male'
                      ? t(UI_STRINGS.maleName, lang)
                      : t(UI_STRINGS.femaleName, lang)}
                  </button>
                );
              })}
            </div>

            {/* Outfit Swatches */}
            <div className="mt-3">
              <label className="block text-xs font-medium text-stone-400 mb-1.5">
                {t(UI_STRINGS.outfitLabel, lang)}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {OUTFIT_OPTIONS.map((o) => {
                  const active = config.outfit === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, outfit: o.id })}
                      className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-white bg-white/15 text-white'
                          : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/30"
                        style={{ backgroundColor: o.hex }}
                      />
                      <span className="truncate max-w-full">
                        {lang === 'en' ? o.labelEn : o.labelUr}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Healthy Gaming Daily Limit */}
            <div className="mt-3">
              <label className="block text-xs font-medium text-stone-400 mb-1.5">
                {lang === 'en'
                  ? 'Daily Playtime Limit (Healthy Gaming)'
                  : 'روزانہ کھیلنے کی حد (صحت مند گیمنگ)'}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[45, 60, 90, 120].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChangeDailyLimit(m)}
                    className={`py-1.5 rounded-md border text-xs font-mono-tabular transition-colors cursor-pointer ${
                      dailyLimitMinutes === m
                        ? 'bg-emerald-600/80 border-emerald-400 text-white'
                        : 'bg-white/5 border-white/10 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Healthy Gaming & Family Policy Summary */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 text-xs text-stone-300">
            <HeartHandshake className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className={isUr ? 'font-urdu' : ''}>
              <span className="font-semibold text-white">
                {lang === 'en' ? 'Healthy Gaming & Family Safe:' : 'صحت مند اور خاندانی گیمنگ:'}
              </span>{' '}
              {lang === 'en'
                ? '40m gentle reminder · 45m auto-pause · 15m rest · Kindness, history, crafts & nature only.'
                : '40 منٹ پر یاد دہانی · 45 منٹ پر خودکار وقفہ · 15 منٹ آرام · صرف نیکی، تاریخ، دستکاری اور فطرت۔'}
            </div>
          </div>

          <button
            type="button"
            disabled={isBlockedByRest}
            onClick={onStart}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-700 disabled:text-stone-400 text-slate-950 font-bold text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t(UI_STRINGS.enterWorld, lang)}</span>
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 text-[11px] text-stone-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            {lang === 'en'
              ? 'Controls: WASD / Arrows or Touch Joystick · Shift Run · Space Jump · E Talk / Assist · F Drive · Drag to Look'
              : 'کنٹرولز: WASD یا جوائ اسٹک سے چلیں · Shift دوڑیں · Space چھلانگ · E بات/مدد · F گاڑی چلائیں'}
          </span>
        </div>
      </div>
    </div>
  );
};
