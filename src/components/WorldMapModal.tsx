import React from 'react';
import { Compass, MapPin, Navigation, X } from 'lucide-react';
import { Language, RegionId } from '../game/types';
import { REGION_INFO, t, UI_STRINGS } from '../game/localization';

interface WorldMapModalProps {
  lang: Language;
  open: boolean;
  currentRegion: RegionId;
  onClose: () => void;
  onFastTravel: (region: RegionId) => void;
}

const REGION_ORDER: RegionId[] = [
  'kpk_valleys',
  'islamabad_punjab',
  'gilgit_village',
  'balochistan_canyon',
  'sindh_coast',
];

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  lang,
  open,
  currentRegion,
  onClose,
  onFastTravel,
}) => {
  if (!open) return null;
  const isUr = lang === 'ur';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div
        dir={isUr ? 'rtl' : 'ltr'}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0c1411] border border-white/15 shadow-2xl text-stone-100 overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-emerald-400" />
            <h2 className={`text-lg font-bold text-white ${isUr ? 'font-urdu' : 'font-display'}`}>
              {t(UI_STRINGS.worldMap, lang)}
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

        <div className="p-6 overflow-y-auto custom-scroll space-y-3">
          <p className={`text-xs text-stone-300 ${isUr ? 'font-urdu' : ''}`}>
            {lang === 'en'
              ? 'Walk, drive along the Grand Trunk Highway, or fast travel to explore Pakistan’s diverse provinces, languages, and natural landscapes.'
              : 'پیدل چلیں، جی ٹی روڈ پر گاڑی چلائیں، یا فوری سفر کے ذریعے پاکستان کے مختلف صوبوں، زبانوں اور قدرتی مناظر کی سیر کریں۔'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-3">
            {REGION_ORDER.map((id) => {
              const info = REGION_INFO[id];
              const isHere = currentRegion === id;
              return (
                <div
                  key={id}
                  className={`rounded-xl p-4 border transition-colors ${
                    isHere
                      ? 'bg-emerald-950/60 border-emerald-400/50'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-stone-400">
                        {t(info.province, lang)}
                        {isHere
                          ? lang === 'en'
                            ? ' · Current Location'
                            : ' · موجودہ مقام'
                          : ''}
                      </p>
                      <h3 className={`mt-0.5 text-base font-bold text-white ${isUr ? 'font-urdu' : ''}`}>
                        {t(info.name, lang)}
                      </h3>
                    </div>
                    <MapPin
                      className="w-4 h-4 shrink-0 mt-1"
                      style={{ color: info.color }}
                    />
                  </div>

                  <p className={`mt-2 text-xs text-stone-300 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                    {t(info.description, lang)}
                  </p>

                  <div className="mt-2.5 text-[11px] text-amber-300 space-y-0.5">
                    <p>
                      <span className="text-stone-400">
                        {lang === 'en' ? 'Greeting: ' : 'سلام و خوش آمدید: '}
                      </span>
                      {t(info.localGreeting, lang)}
                    </p>
                    <p>
                      <span className="text-stone-400">
                        {lang === 'en' ? 'Traditional Craft: ' : 'روایتی دستکاری: '}
                      </span>
                      {t(info.craft, lang)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onFastTravel(id);
                      onClose();
                    }}
                    className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Travel Here' : 'یہاں سفر کریں'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
