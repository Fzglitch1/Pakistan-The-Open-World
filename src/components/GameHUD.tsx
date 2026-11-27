import React, { useState } from 'react';
import {
  BookOpen,
  Car,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Globe,
  HeartHandshake,
  MessageSquareHeart,
  Mic,
  MicOff,
  Smile,
  Smartphone,
  TreePine,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FacialExpression,
  GameMode,
  GreetingMessage,
  HudSnapshot,
  Language,
  WellnessState,
} from '../game/types';
import { PAUSE_SECONDS } from '../game/useWellness';
import { REGION_INFO, t, UI_STRINGS, WHOLESOME_GREETINGS } from '../game/localization';
import { formatMmSs } from './WellnessOverlays';

interface GameHUDProps {
  lang: Language;
  mode: GameMode;
  hud: HudSnapshot;
  wellness: WellnessState;
  muted: boolean;
  touchEnabled: boolean;
  multiConnected: boolean;
  playerCount: number;
  communityTrees: number;
  recentGreetings: GreetingMessage[];
  onToggleLang: () => void;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onOpenMap: () => void;
  onOpenJournal: () => void;
  onOpenWellness: () => void;
  onSetCameraMode: (mode: 'explore' | 'portrait') => void;
  onSetExpression: (expr: FacialExpression) => void;
  onPrimaryInteract: () => void;
  onToggleVehicle: () => void;
  onToggleSeatbelt: () => void;
  onSendGreeting: (phraseKey: string) => void;
  voiceListening: boolean;
  voiceTranscript: string;
  voiceError: string | null;
  onToggleVoice: () => void;
}

const EXPRESSIONS: { id: FacialExpression; en: string; ur: string }[] = [
  { id: 'happy', en: 'Smile', ur: 'مسکراہٹ' },
  { id: 'curious', en: 'Curious', ur: 'تجسس' },
  { id: 'speaking', en: 'Speak', ur: 'گفتگو' },
  { id: 'surprised', en: 'Surprised', ur: 'حیرت' },
  { id: 'focused', en: 'Focus', ur: 'توجہ' },
];

export const GameHUD: React.FC<GameHUDProps> = ({
  lang,
  mode,
  hud,
  wellness,
  muted,
  touchEnabled,
  multiConnected,
  playerCount,
  communityTrees,
  recentGreetings,
  onToggleLang,
  onToggleMute,
  onToggleTouch,
  onOpenMap,
  onOpenJournal,
  onOpenWellness,
  onSetCameraMode,
  onSetExpression,
  onPrimaryInteract,
  onToggleVehicle,
  onToggleSeatbelt,
  onSendGreeting,
  voiceListening,
  voiceTranscript,
  voiceError,
  onToggleVoice,
}) => {
  const [dockOpen, setDockOpen] = useState(true);
  const [greetingDrawerOpen, setGreetingDrawerOpen] = useState(false);

  const isUr = lang === 'ur';
  const regionInfo = REGION_INFO[hud.region];
  const isSpeeding = Boolean(hud.inVehicle && hud.speedKmh > hud.speedLimitKmh + 5);
  const latestGreeting = recentGreetings[recentGreetings.length - 1];

  return (
    <>
      {/* TOP BAR: Compact Left Info + Right Functional Controls (Unobstructed Center) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 p-3 md:p-4">
        {/* Top-Left: Clean Region & Wellness Status (Zero Pill Boxes, Zero Pulsing Dots) */}
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className="pointer-events-auto rounded-xl bg-[#0c1411]/90 border border-white/15 px-3.5 py-2.5 text-stone-100 shadow-lg"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <span className={isUr ? 'font-urdu' : 'font-display'}>
              {t(regionInfo.name, lang)}
            </span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-300">
            <span>{t(regionInfo.province, lang)}</span>
            <span className="text-stone-600">·</span>
            <span className="flex items-center gap-1 text-emerald-400 font-mono-tabular">
              <TreePine className="w-3 h-3" />
              {communityTrees}
            </span>
            <span className="text-stone-600">·</span>
            <span className="font-mono-tabular text-amber-300">
              {formatMmSs(wellness.sessionSeconds)} / {formatMmSs(PAUSE_SECONDS)}
            </span>
            {mode === 'multi' && (
              <>
                <span className="text-stone-600">·</span>
                <span className="flex items-center gap-1 text-sky-300">
                  <Users className="w-3 h-3" />
                  <span className="font-mono-tabular">
                    {multiConnected ? `${playerCount}` : '...'}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Right: Functional Affordances */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenMap}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c1411]/90 hover:bg-[#172620] border border-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">{t(UI_STRINGS.worldMap, lang)}</span>
          </button>

          <button
            type="button"
            onClick={onOpenJournal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c1411]/90 hover:bg-[#172620] border border-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">{t(UI_STRINGS.missionsJournal, lang)}</span>
          </button>

          <button
            type="button"
            onClick={onOpenWellness}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c1411]/90 hover:bg-[#172620] border border-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <HeartHandshake className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">{t(UI_STRINGS.wellnessBtn, lang)}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0c1411]/90 hover:bg-[#172620] border border-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-sky-400" />
            <span>{lang === 'en' ? 'اردو' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            title={lang === 'en' ? 'Voice Control (English / Urdu)' : 'وائس کنٹرول (انگریزی / اردو)'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
              voiceListening
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : 'bg-[#0c1411]/90 hover:bg-[#172620] border-white/15 text-stone-200'
            }`}
          >
            {voiceListening ? (
              <Mic className="w-3.5 h-3.5" />
            ) : (
              <MicOff className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span className="hidden sm:inline">
              {voiceListening
                ? lang === 'en'
                  ? 'Voice On'
                  : 'وائس آن'
                : lang === 'en'
                  ? 'Voice'
                  : 'وائس'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTouch}
            title="Toggle Mobile Touch Controls"
            className={`p-2 rounded-lg border cursor-pointer ${
              touchEnabled
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : 'bg-[#0c1411]/90 border-white/15 text-stone-300 hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title="Toggle Audio"
            className="p-2 rounded-lg bg-[#0c1411]/90 hover:bg-[#172620] border border-white/15 text-stone-300 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* VOICE CONTROL LIVE FEEDBACK BAR */}
      {(voiceListening || voiceError) && (
        <div className="pointer-events-none fixed top-16 left-4 z-20 max-w-sm">
          <div
            dir={isUr ? 'rtl' : 'ltr'}
            className="rounded-xl bg-[#0c1411]/92 border border-emerald-400/35 px-3.5 py-2 text-xs text-stone-100 shadow-lg"
          >
            {voiceError ? (
              <span className="text-amber-300">{voiceError}</span>
            ) : (
              <>
                <p className="font-semibold text-emerald-300">
                  {lang === 'en' ? 'Listening · Say:' : 'سن رہا ہے · بولیں:'}{' '}
                  <span className="font-normal text-stone-300">
                    {lang === 'en'
                      ? 'Walk / Chalo · Run / Bhago · Left · Right · Jump · Stop · Talk · Drive'
                      : 'چلو · بھاگو · بائیں · دائیں · چھلانگ · رکو · بات · گاڑی'}
                  </span>
                </p>
                {voiceTranscript && (
                  <p className="mt-0.5 text-[11px] text-amber-200 truncate">
                    “{voiceTranscript}”
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* VEHICLE ROAD SAFETY HUD (When Driving) */}
      {hud.inVehicle && (
        <div className="pointer-events-none fixed top-20 right-4 z-20">
          <div
            dir={isUr ? 'rtl' : 'ltr'}
            className="pointer-events-auto rounded-xl bg-[#0c1411]/92 border border-white/15 px-4 py-3 text-right shadow-xl"
          >
            <div className="flex items-baseline justify-end gap-2">
              <span
                className={`text-2xl font-bold font-mono-tabular ${
                  isSpeeding ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {hud.speedKmh}
              </span>
              <span className="text-[11px] text-stone-400">
                km/h · {lang === 'en' ? 'Limit' : 'حد'} {hud.speedLimitKmh}
              </span>
            </div>
            <p
              className={`mt-0.5 text-[11px] font-medium ${
                isSpeeding ? 'text-red-300' : 'text-stone-300'
              }`}
            >
              {isSpeeding
                ? t(UI_STRINGS.speedLimitWarning, lang)
                : t(UI_STRINGS.speedLimitSafe, lang)}
            </p>
            <button
              type="button"
              onClick={onToggleSeatbelt}
              className={`mt-2 w-full py-1 px-2.5 rounded-md text-[11px] font-semibold border cursor-pointer ${
                hud.seatbeltOn
                  ? 'bg-emerald-600/30 border-emerald-400/50 text-emerald-200'
                  : 'bg-amber-600/30 border-amber-400/50 text-amber-200'
              }`}
            >
              {hud.seatbeltOn
                ? t(UI_STRINGS.seatbeltOn, lang)
                : t(UI_STRINGS.seatbeltOff, lang)}
            </button>
          </div>
        </div>
      )}

      {/* MULTIPLAYER LATEST WHOLESOME GREETING TOAST */}
      {mode === 'multi' && latestGreeting && (
        <div className="pointer-events-none fixed top-20 left-4 z-20 max-w-xs">
          <div className="rounded-xl bg-[#0c1411]/90 border border-sky-400/30 px-3.5 py-2 text-xs text-stone-100 shadow-lg">
            <span className="font-bold text-sky-300">{latestGreeting.senderName}: </span>
            <span>
              {WHOLESOME_GREETINGS[latestGreeting.phraseKey]
                ? t(WHOLESOME_GREETINGS[latestGreeting.phraseKey], lang)
                : ''}
            </span>
          </div>
        </div>
      )}

      {/* CONTEXTUAL INTERACTION PROMPT (Above Bottom Dock) */}
      {hud.nearbyPrompt && hud.cameraMode !== 'dialogue' && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={
              hud.nearbyPrompt.type === 'vehicle'
                ? onToggleVehicle
                : onPrimaryInteract
            }
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-xl cursor-pointer whitespace-nowrap transition-transform active:scale-95"
          >
            {t(hud.nearbyPrompt.label, lang)}
          </button>
        </div>
      )}

      {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK */}
      {hud.cameraMode !== 'dialogue' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[min(900px,95vw)]">
          {/* Collapse / Expand Tab */}
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#0c1411]/92 border border-b-0 border-white/15 text-[11px] font-medium text-stone-300 hover:text-white cursor-pointer"
          >
            {dockOpen ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>{t(UI_STRINGS.hideControls, lang)}</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>{t(UI_STRINGS.showControls, lang)}</span>
              </>
            )}
          </button>

          {dockOpen && (
            <div className="w-full rounded-xl bg-[#0c1411]/92 border border-white/15 px-3 py-2.5 shadow-2xl flex flex-wrap items-center justify-center gap-2">
              {/* Camera Mode Switch (Explore vs Face Close-Up) */}
              <div className="flex items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
                <button
                  type="button"
                  onClick={() => onSetCameraMode('explore')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    hud.cameraMode === 'explore'
                      ? 'bg-emerald-600 text-white'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{t(UI_STRINGS.exploreCam, lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetCameraMode('portrait')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    hud.cameraMode === 'portrait'
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{t(UI_STRINGS.faceCam, lang)}</span>
                </button>
              </div>

              {/* Realistic Facial Expression Controls */}
              <div className="flex items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
                <Smile className="w-3.5 h-3.5 text-amber-400 mx-1 hidden sm:block" />
                {EXPRESSIONS.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onSetExpression(ex.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      hud.activeExpression === ex.id
                        ? 'bg-white text-slate-950 font-semibold'
                        : 'text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    {lang === 'en' ? ex.en : ex.ur}
                  </button>
                ))}
              </div>

              {/* Vehicle Exit/Enter Button */}
              {hud.inVehicle && (
                <button
                  type="button"
                  onClick={onToggleVehicle}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Car className="w-3.5 h-3.5" />
                  <span>{t(UI_STRINGS.exitVehicle, lang)}</span>
                </button>
              )}

              {/* Wholesome Multiplayer Preset Greetings */}
              {mode === 'multi' && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setGreetingDrawerOpen((v) => !v)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600/80 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquareHeart className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Say Salam' : 'سلام کہیں'}</span>
                  </button>

                  {greetingDrawerOpen && (
                    <div className="absolute bottom-11 right-0 w-64 rounded-xl bg-[#0c1411] border border-white/15 p-2 shadow-2xl space-y-1">
                      {Object.entries(WHOLESOME_GREETINGS).map(([key, phrase]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            onSendGreeting(key);
                            setGreetingDrawerOpen(false);
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-stone-100 cursor-pointer"
                        >
                          {t(phrase, lang)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};
