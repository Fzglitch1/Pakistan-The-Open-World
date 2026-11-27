import React from 'react';
import { BookOpen, CheckCircle2, MessageCircle, X } from 'lucide-react';
import { Language, MissionStep, NPCDefinition } from '../game/types';
import { t } from '../game/localization';

interface DialoguePanelProps {
  lang: Language;
  npc: NPCDefinition | null;
  mission: MissionStep | undefined;
  onClose: () => void;
}

export const DialoguePanel: React.FC<DialoguePanelProps> = ({
  lang,
  npc,
  mission,
  onClose,
}) => {
  if (!npc) return null;
  const isUr = lang === 'ur';

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[min(740px,94vw)]">
      <div
        dir={isUr ? 'rtl' : 'ltr'}
        className="rounded-2xl bg-[#0c1411]/95 border border-amber-400/35 p-5 shadow-2xl text-stone-100"
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-400 font-medium">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t(npc.role, lang)}</span>
            </div>
            <h3 className={`mt-0.5 text-xl font-bold text-white ${isUr ? 'font-urdu' : 'font-display'}`}>
              {t(npc.name, lang)}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-stone-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className={`mt-3 text-sm text-stone-100 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
          “{t(npc.greeting, lang)}”
        </p>

        <p className={`mt-2 text-xs text-stone-300 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
          {t(npc.story, lang)}
        </p>

        <div className="mt-3 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/25 flex items-start gap-2.5">
          <BookOpen className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className={`text-xs text-emerald-100 ${isUr ? 'font-urdu' : ''}`}>
            <span className="font-semibold text-emerald-300">
              {lang === 'en' ? 'Cultural & Heritage Insight: ' : 'ثقافتی و تعلیمی معلومات: '}
            </span>
            {t(npc.educationalLesson, lang)}
          </div>
        </div>

        {mission && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
            <div className="flex items-center gap-2 text-stone-200">
              {mission.completed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : null}
              <span className="font-semibold">{t(mission.title, lang)}</span>
              <span className="text-stone-400">·</span>
              <span className="font-mono-tabular text-amber-300">
                {mission.currentCount}/{mission.targetCount}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer whitespace-nowrap"
            >
              {lang === 'en' ? 'Continue Adventure' : 'سفر جاری رکھیں'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
