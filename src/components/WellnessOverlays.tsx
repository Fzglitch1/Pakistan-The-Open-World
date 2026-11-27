import React from 'react';
import { Clock, Coffee, HeartHandshake, ShieldAlert, X } from 'lucide-react';
import { Language, WellnessState } from '../game/types';
import { PAUSE_SECONDS, REMINDER_SECONDS } from '../game/useWellness';
import { t, UI_STRINGS } from '../game/localization';

export function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ReminderBannerProps {
  lang: Language;
  visible: boolean;
  onTakeBreak: () => void;
  onDismiss: () => void;
}

export const WellnessReminderBanner: React.FC<ReminderBannerProps> = ({
  lang,
  visible,
  onTakeBreak,
  onDismiss,
}) => {
  if (!visible) return null;
  const isUr = lang === 'ur';

  return (
    <div
      dir={isUr ? 'rtl' : 'ltr'}
      className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[min(560px,94vw)] rounded-xl bg-[#182620] border border-amber-400/50 p-4 shadow-2xl text-stone-100"
    >
      <div className="flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h3 className={`text-sm font-bold text-amber-300 ${isUr ? 'font-urdu' : ''}`}>
            {t(UI_STRINGS.reminder40Title, lang)}
          </h3>
          <p className={`mt-1 text-xs text-stone-200 ${isUr ? 'font-urdu' : ''}`}>
            {t(UI_STRINGS.reminder40Body, lang)}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onTakeBreak}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {t(UI_STRINGS.takeBreakNow, lang)}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-stone-200 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              {t(UI_STRINGS.dismiss, lang)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface WellnessGateOverlayProps {
  lang: Language;
  wellness: WellnessState;
  dailyLimitReached: boolean;
  onCompleteRestForTest: () => void;
}

export const WellnessGateOverlay: React.FC<WellnessGateOverlayProps> = ({
  lang,
  wellness,
  dailyLimitReached,
  onCompleteRestForTest,
}) => {
  if (!wellness.isResting && !dailyLimitReached) return null;
  const isUr = lang === 'ur';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070d0a]/95">
      <div
        dir={isUr ? 'rtl' : 'ltr'}
        className="w-full max-w-lg rounded-2xl bg-[#0e1a15] border border-emerald-500/35 p-6 md:p-8 text-center shadow-2xl"
      >
        <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center mb-4">
          {dailyLimitReached ? (
            <ShieldAlert className="w-7 h-7 text-amber-400" />
          ) : (
            <Coffee className="w-7 h-7 text-emerald-400" />
          )}
        </div>

        <h2 className={`text-2xl font-bold text-white ${isUr ? 'font-urdu' : 'font-display'}`}>
          {dailyLimitReached
            ? t(UI_STRINGS.dailyLimitReachedTitle, lang)
            : t(UI_STRINGS.restTitle, lang)}
        </h2>

        <p className={`mt-2 text-sm text-stone-300 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
          {dailyLimitReached
            ? t(UI_STRINGS.dailyLimitReachedBody, lang)
            : t(UI_STRINGS.restBody, lang)}
        </p>

        {wellness.isResting && !dailyLimitReached && (
          <div className="mt-6 py-4 px-6 rounded-xl bg-black/35 border border-white/10">
            <p className="text-xs text-stone-400">
              {lang === 'en' ? 'Mandatory Rest Remaining' : 'لازمی آرام کا باقی وقت'}
            </p>
            <p className="mt-1 text-4xl font-bold text-emerald-400 font-mono-tabular">
              {formatMmSs(wellness.restRemainingSeconds)}
            </p>
          </div>
        )}

        <div className="mt-5 text-xs text-stone-400 space-y-1">
          <p>
            {lang === 'en'
              ? 'Stretch your shoulders · Look 20 feet away · Drink a glass of water'
              : 'کندھوں کو ہلکا سا پھیلائیں · دور کسی چیز کو دیکھیں · ایک گلاس پانی پئیں'}
          </p>
          <p className="font-mono-tabular text-stone-500">
            {lang === 'en' ? 'Daily Playtime Used:' : 'آج کا استعمال شدہ وقت:'}{' '}
            {formatMmSs(wellness.dailyUsedSeconds)} / {wellness.dailyLimitMinutes}:00
          </p>
        </div>

        {/* Parent / QA Override purely labeled for verification */}
        {wellness.isResting && !dailyLimitReached && (
          <button
            type="button"
            onClick={onCompleteRestForTest}
            className="mt-5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-stone-300 cursor-pointer"
          >
            {lang === 'en'
              ? 'Parent / Demo: End Rest Early'
              : 'والدین / ڈیمو: آرام جلدی ختم کریں'}
          </button>
        )}
      </div>
    </div>
  );
};

interface WellnessSettingsModalProps {
  lang: Language;
  open: boolean;
  wellness: WellnessState;
  onClose: () => void;
  onChangeDailyLimit: (mins: number) => void;
  onPreview40Min: () => void;
  onPreview45Min: () => void;
}

export const WellnessSettingsModal: React.FC<WellnessSettingsModalProps> = ({
  lang,
  open,
  wellness,
  onClose,
  onChangeDailyLimit,
  onPreview40Min,
  onPreview45Min,
}) => {
  if (!open) return null;
  const isUr = lang === 'ur';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div
        dir={isUr ? 'rtl' : 'ltr'}
        className="w-full max-w-md rounded-2xl bg-[#0c1411] border border-white/15 p-6 shadow-2xl text-stone-100"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-emerald-400" />
            <h2 className={`text-lg font-bold text-white ${isUr ? 'font-urdu' : 'font-display'}`}>
              {t(UI_STRINGS.wellnessBtn, lang)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
            <div>
              <p className="text-stone-400">
                {lang === 'en' ? 'Current Cycle' : 'موجودہ سیشن'}
              </p>
              <p className="mt-0.5 text-base font-bold font-mono-tabular text-white">
                {formatMmSs(wellness.sessionSeconds)} / {formatMmSs(PAUSE_SECONDS)}
              </p>
              <p className="text-[11px] text-emerald-400">
                {lang === 'en'
                  ? `Reminder at ${formatMmSs(REMINDER_SECONDS)}`
                  : `${formatMmSs(REMINDER_SECONDS)} پر یاد دہانی`}
              </p>
            </div>
            <div>
              <p className="text-stone-400">
                {lang === 'en' ? 'Daily Total' : 'آج کا کل وقت'}
              </p>
              <p className="mt-0.5 text-base font-bold font-mono-tabular text-white">
                {formatMmSs(wellness.dailyUsedSeconds)} / {wellness.dailyLimitMinutes}:00
              </p>
              <p className="text-[11px] text-stone-400">
                {lang === 'en' ? 'Single & Multiplayer' : 'سنگل اور ملٹی پلیئر'}
              </p>
            </div>
          </div>

          <div>
            <p className="font-semibold text-stone-200 mb-2">
              {lang === 'en'
                ? 'Configurable Daily Playtime Limit'
                : 'روزانہ کھیلنے کی حد مقرر کریں'}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[45, 60, 90, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeDailyLimit(m)}
                  className={`py-2 rounded-lg border font-mono-tabular font-semibold cursor-pointer ${
                    wellness.dailyLimitMinutes === m
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-white/5 border-white/15 text-stone-300 hover:bg-white/10'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10">
            <p className="font-semibold text-stone-300 mb-2">
              {lang === 'en'
                ? 'Test Healthy Gaming Rules Immediately'
                : 'صحت مند گیمنگ قوانین کا فوری تجربہ کریں'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onPreview40Min();
                  onClose();
                }}
                className="py-2 px-3 rounded-lg bg-amber-600/25 hover:bg-amber-600/40 border border-amber-400/40 text-amber-200 font-semibold cursor-pointer"
              >
                {lang === 'en' ? 'Trigger 40m Reminder' : '40 منٹ یاد دہانی چلائیں'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onPreview45Min();
                  onClose();
                }}
                className="py-2 px-3 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/40 text-emerald-200 font-semibold cursor-pointer"
              >
                {lang === 'en' ? 'Trigger 45m Rest Pause' : '45 منٹ آرام وقفہ چلائیں'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
