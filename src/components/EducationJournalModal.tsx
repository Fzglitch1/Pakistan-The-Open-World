import React from 'react';
import { Award, BookOpen, CheckCircle2, Circle, ShieldCheck, X } from 'lucide-react';
import { Language, MissionStep } from '../game/types';
import { REGION_INFO, t, UI_STRINGS } from '../game/localization';

interface EducationJournalModalProps {
  lang: Language;
  open: boolean;
  missions: MissionStep[];
  roadSafetyScore: number;
  onClose: () => void;
}

export const EducationJournalModal: React.FC<EducationJournalModalProps> = ({
  lang,
  open,
  missions,
  roadSafetyScore,
  onClose,
}) => {
  if (!open) return null;
  const isUr = lang === 'ur';
  const completedCount = missions.filter((m) => m.completed).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div
        dir={isUr ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0c1411] border border-white/15 shadow-2xl text-stone-100 overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className={`text-lg font-bold text-white ${isUr ? 'font-urdu' : 'font-display'}`}>
              {t(UI_STRINGS.missionsJournal, lang)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scroll space-y-4">
          {/* Summary Stats Row (Unboxed clean typography) */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-300 pb-3 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              <span>
                {lang === 'en' ? 'Badges Earned:' : 'حاصل کردہ بیجز:'}{' '}
                <strong className="font-mono-tabular text-white">
                  {completedCount}/{missions.length}
                </strong>
              </span>
            </div>
            <span className="text-stone-600">·</span>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>
                {lang === 'en' ? 'Road Safety Score:' : 'روڈ سیفٹی اسکور:'}{' '}
                <strong className="font-mono-tabular text-emerald-400">
                  {roadSafetyScore}%
                </strong>
              </span>
            </div>
          </div>

          {/* Family-friendly Missions List */}
          <div className="space-y-3">
            {missions.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-4 border ${
                  m.completed
                    ? 'bg-emerald-950/45 border-emerald-500/40'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {m.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-stone-500 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-[11px] text-stone-400">
                        {t(REGION_INFO[m.region].province, lang)} ·{' '}
                        {t(m.rewardBadge, lang)}
                      </p>
                      <h3 className={`text-sm font-bold text-white ${isUr ? 'font-urdu' : ''}`}>
                        {t(m.title, lang)}
                      </h3>
                    </div>
                  </div>
                  <span className="text-xs font-mono-tabular font-semibold text-amber-300 shrink-0">
                    {m.currentCount}/{m.targetCount}
                  </span>
                </div>

                <p className={`mt-2 text-xs text-stone-300 ${isUr ? 'font-urdu' : ''}`}>
                  {t(m.description, lang)}
                </p>

                <div className="mt-2.5 pt-2.5 border-t border-white/10 text-[11px] text-emerald-200/90">
                  <span className="font-semibold text-emerald-400">
                    {lang === 'en' ? 'Did You Know? ' : 'کیا آپ جانتے ہیں؟ '}
                  </span>
                  <span className={isUr ? 'font-urdu' : ''}>
                    {t(m.educationalFact, lang)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
