import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { PakistanWorldEngine } from './game/engine';
import { gameAudio } from './game/audio';
import { REGION_INFO, t } from './game/localization';
import {
  CameraMode,
  FacialExpression,
  HudSnapshot,
  InteractablePoint,
  Language,
  MissionStep,
  PlayerConfig,
  RegionId,
} from './game/types';
import { useMultiplayer } from './game/useMultiplayer';
import { useVoiceControl, VoiceAction } from './game/useVoiceControl';
import { useWellness } from './game/useWellness';
import {
  INITIAL_INTERACTABLES,
  INITIAL_MISSIONS,
  NPCS,
} from './game/worldData';
import { DialoguePanel } from './components/DialoguePanel';
import { EducationJournalModal } from './components/EducationJournalModal';
import { GameHUD } from './components/GameHUD';
import { LobbyModal } from './components/LobbyModal';
import { TouchControls } from './components/TouchControls';
import {
  WellnessGateOverlay,
  WellnessReminderBanner,
  WellnessSettingsModal,
} from './components/WellnessOverlays';
import { WorldMapModal } from './components/WorldMapModal';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PakistanWorldEngine | null>(null);

  const [lang, setLang] = useState<Language>('en');
  const [inLobby, setInLobby] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const [config, setConfig] = useState<PlayerConfig>({
    name: 'Ayaan',
    gender: 'male',
    outfit: 'emerald',
    mode: 'single',
    roomId: 'pakistan-central',
  });

  const [missions, setMissions] = useState<MissionStep[]>(INITIAL_MISSIONS);
  const [interactables, setInteractables] = useState<InteractablePoint[]>(
    INITIAL_INTERACTABLES,
  );
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [wellnessModalOpen, setWellnessModalOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [touchEnabled, setTouchEnabled] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768
      : false,
  );

  const [toastFact, setToastFact] = useState<{
    title: string;
    body: string;
  } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    region: 'islamabad_punjab',
    speedKmh: 0,
    speedLimitKmh: 35,
    inVehicle: null,
    seatbeltOn: true,
    roadSafetyScore: 100,
    nearbyPrompt: null,
    activeExpression: 'happy',
    cameraMode: 'explore',
    playerCoords: { x: 0, z: 22 },
  });

  // Healthy Gaming Wellness System (40m reminder, 45m auto-pause, 15m rest, daily limit)
  const isActivePlay = !inLobby;
  const {
    wellness,
    dailyLimitReached,
    showReminderBanner,
    setDailyLimitMinutes,
    takeBreakNow,
    dismissReminder,
    preview40MinReminder,
    preview45MinPause,
    completeRestForTest,
  } = useWellness(isActivePlay);

  const isWellnessBlocked = wellness.isResting || dailyLimitReached;

  // Real-time WebSocket Multiplayer
  const multi = useMultiplayer(
    !inLobby && config.mode === 'multi',
    {
      name: config.name || (config.gender === 'male' ? 'Ayaan' : 'Zoya'),
      gender: config.gender,
      outfit: config.outfit,
      roomId: config.roomId,
    },
  );

  // Sync rest status to Multiplayer room so friends know player is resting
  useEffect(() => {
    if (config.mode === 'multi' && multi.connected) {
      multi.sendRestStatus(isWellnessBlocked);
    }
  }, [config.mode, multi.connected, isWellnessBlocked, multi.sendRestStatus]);

  // Ref-backed callbacks for stable Three.js lifecycle
  const interactNpcRef = useRef<(npcId: string) => void>(() => {});
  const interactPointRef = useRef<(pointId: string) => void>(() => {});
  const moveBroadcastRef = useRef<typeof multi.sendMove>(() => {});
  const langRef = useRef<Language>(lang);
  langRef.current = lang;
  moveBroadcastRef.current = multi.sendMove;

  const showEducationToast = useCallback((title: string, body: string) => {
    setToastFact({ title, body });
    window.setTimeout(() => {
      setToastFact((prev) => (prev?.title === title ? null : prev));
    }, 6500);
  }, []);

  interactNpcRef.current = (npcId: string) => {
    const npc = NPCS.find((n) => n.id === npcId);
    if (!npc) return;
    setActiveNpcId(npcId);
    engineRef.current?.setCameraMode('dialogue', npcId);
    gameAudio.playDiscoveryChord();
  };

  interactPointRef.current = (pointId: string) => {
    setInteractables((prev) => {
      const target = prev.find((p) => p.id === pointId);
      if (!target || target.completed) return prev;

      const updated = prev.map((p) =>
        p.id === pointId ? { ...p, completed: true } : p,
      );

      // Update mission progress
      setMissions((mPrev) =>
        mPrev.map((m) => {
          if (m.id !== target.missionId) return m;
          const nextCount = Math.min(m.targetCount, m.currentCount + 1);
          const nowCompleted = nextCount >= m.targetCount;
          if (nowCompleted && !m.completed) {
            showEducationToast(
              t(m.rewardBadge, langRef.current),
              t(m.educationalFact, langRef.current),
            );
          } else if (target.fact) {
            showEducationToast(
              t(target.label, langRef.current),
              t(target.fact, langRef.current),
            );
          }
          return { ...m, currentCount: nextCount, completed: nowCompleted };
        }),
      );

      if (target.kind === 'sapling_spot') {
        gameAudio.playPlantChime();
        multi.sendPlantTree();
      } else if (target.kind === 'lantern_post') {
        gameAudio.playDiscoveryChord();
        multi.sendLightLantern();
      } else {
        gameAudio.playDiscoveryChord();
      }

      engineRef.current?.triggerGreetingWave();
      return updated;
    });
  };

  // Mount Three.js engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new PakistanWorldEngine(mount, config.gender, config.outfit, {
      onHudUpdate: (snap) => setHud(snap),
      onInteractNpc: (id) => interactNpcRef.current(id),
      onInteractPoint: (id) => interactPointRef.current(id),
      onPlayerMoveBroadcast: (state) => moveBroadcastRef.current(state),
      onContextLost: (lost) => setContextLost(lost),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync character gender / outfit changes
  useEffect(() => {
    engineRef.current?.rebuildPlayerCharacter(config.gender, config.outfit);
  }, [config.gender]);

  useEffect(() => {
    engineRef.current?.setOutfit(config.outfit);
  }, [config.outfit]);

  // Sync pause & lobby state
  useEffect(() => {
    engineRef.current?.setLobbyOrbit(inLobby);
    engineRef.current?.setPaused(
      inLobby || isWellnessBlocked || mapOpen || journalOpen || wellnessModalOpen,
    );
  }, [inLobby, isWellnessBlocked, mapOpen, journalOpen, wellnessModalOpen]);

  // Sync interactables & multiplayer trees/avatars to 3D scene
  useEffect(() => {
    engineRef.current?.syncInteractablesVisuals(interactables);
  }, [interactables]);

  useEffect(() => {
    const localTrees = interactables.filter(
      (p) => p.kind === 'sapling_spot' && p.completed,
    ).length;
    const totalTrees =
      config.mode === 'multi' ? multi.roomState.treesPlanted : localTrees;
    engineRef.current?.syncCommunityTrees(totalTrees);
  }, [config.mode, multi.roomState.treesPlanted, interactables]);

  useEffect(() => {
    if (config.mode === 'multi') {
      engineRef.current?.syncRemotePlayers(multi.roomState.players, multi.selfId);
    } else {
      engineRef.current?.syncRemotePlayers([], null);
    }
  }, [config.mode, multi.roomState.players, multi.selfId]);

  const handleCloseDialogue = () => {
    setActiveNpcId(null);
    engineRef.current?.setCameraMode('explore', null);
  };

  const handleFastTravel = (region: RegionId) => {
    const sp = REGION_INFO[region].spawn;
    engineRef.current?.teleportTo(sp.x, sp.z, sp.rotY);
    gameAudio.playDiscoveryChord();
  };

  const handleSetCameraMode = (mode: CameraMode) => {
    engineRef.current?.setCameraMode(mode, null);
  };

  const handleSetExpression = (expr: FacialExpression) => {
    engineRef.current?.setPlayerExpression(expr);
  };

  const handleVoiceAction = useCallback((action: VoiceAction) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (action.type === 'move') {
      engine.setVoiceInput(action.forward, action.turn, action.run);
    } else if (action.type === 'stop') {
      engine.setVoiceInput(0, 0, false);
    } else if (action.type === 'jump') {
      engine.triggerJump();
    } else if (action.type === 'interact') {
      engine.triggerPrimaryInteract();
    } else if (action.type === 'drive_toggle') {
      engine.toggleVehicle();
    } else if (action.type === 'horn') {
      gameAudio.playHorn();
    } else if (action.type === 'expression') {
      engine.setPlayerExpression(action.expression);
    } else if (action.type === 'travel') {
      const sp = REGION_INFO[action.region].spawn;
      engine.teleportTo(sp.x, sp.z, sp.rotY);
      gameAudio.playDiscoveryChord();
    }
  }, []);

  const voice = useVoiceControl(lang, handleVoiceAction);

  useEffect(() => {
    if (isWellnessBlocked && voice.listening) {
      voice.stopListening();
      engineRef.current?.setVoiceInput(0, 0, false);
    }
  }, [isWellnessBlocked, voice.listening, voice.stopListening]);

  const activeNpc = NPCS.find((n) => n.id === activeNpcId) || null;
  const activeNpcMission = activeNpc
    ? missions.find((m) => m.id === activeNpc.missionId)
    : undefined;

  const localTreesPlanted = interactables.filter(
    (p) => p.kind === 'sapling_spot' && p.completed,
  ).length;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1310]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1411] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-white/15 bg-black/50 p-6">
            <h2 className="text-lg font-bold text-white font-display">
              {lang === 'en' ? 'Restoring 3D Graphics...' : '3D گرافکس بحال ہو رہے ہیں...'}
            </h2>
            <p className="mt-2 text-xs text-stone-300">
              {lang === 'en'
                ? 'Your WebGL graphics context paused briefly. It will resume automatically.'
                : 'آپ کا 3D منظر عارضی طور پر رکا ہے۔ یہ خودکار طور پر بحال ہو جائے گا۔'}
            </p>
          </div>
        </div>
      )}

      {/* Lobby / Title Screen (3D World rotates live in background) */}
      {inLobby && (
        <LobbyModal
          lang={lang}
          onToggleLang={() => setLang((l) => (l === 'en' ? 'ur' : 'en'))}
          config={config}
          onChangeConfig={setConfig}
          dailyLimitMinutes={wellness.dailyLimitMinutes}
          onChangeDailyLimit={setDailyLimitMinutes}
          onStart={() => {
            setInLobby(false);
            gameAudio.playDiscoveryChord();
          }}
          isBlockedByRest={isWellnessBlocked}
        />
      )}

      {/* Active In-Game HUD */}
      {!inLobby && (
        <GameHUD
          lang={lang}
          mode={config.mode}
          hud={hud}
          wellness={wellness}
          muted={muted}
          touchEnabled={touchEnabled}
          multiConnected={multi.connected}
          playerCount={multi.roomState.players.length}
          communityTrees={
            config.mode === 'multi'
              ? multi.roomState.treesPlanted
              : localTreesPlanted
          }
          recentGreetings={multi.roomState.greetings}
          onToggleLang={() => setLang((l) => (l === 'en' ? 'ur' : 'en'))}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            gameAudio.setMuted(next);
          }}
          onToggleTouch={() => setTouchEnabled((v) => !v)}
          onOpenMap={() => setMapOpen(true)}
          onOpenJournal={() => setJournalOpen(true)}
          onOpenWellness={() => setWellnessModalOpen(true)}
          onSetCameraMode={handleSetCameraMode}
          onSetExpression={handleSetExpression}
          onPrimaryInteract={() => engineRef.current?.triggerPrimaryInteract()}
          onToggleVehicle={() => engineRef.current?.toggleVehicle()}
          onToggleSeatbelt={() => engineRef.current?.toggleSeatbelt()}
          onSendGreeting={(key) => {
            multi.sendGreeting(key);
            engineRef.current?.triggerGreetingWave();
          }}
          voiceListening={voice.listening}
          voiceTranscript={voice.lastTranscript}
          voiceError={voice.errorMsg}
          onToggleVoice={voice.toggleListening}
        />
      )}

      {/* Mobile Touch Controls */}
      {!inLobby && touchEnabled && !activeNpc && !isWellnessBlocked && (
        <TouchControls
          lang={lang}
          inVehicle={hud.inVehicle}
          hasNearbyPrompt={Boolean(hud.nearbyPrompt)}
          onJoystickMove={(x, y) => engineRef.current?.setJoystick(x, y)}
          onRunToggle={(r) => engineRef.current?.setTouchRun(r)}
          onJump={() => engineRef.current?.triggerJump()}
          onInteract={() => engineRef.current?.triggerPrimaryInteract()}
          onDriveToggle={() => engineRef.current?.toggleVehicle()}
          onHorn={() => gameAudio.playHorn()}
        />
      )}

      {/* Educational / Badge Discovery Toast */}
      {toastFact && !inLobby && (
        <div
          dir={lang === 'ur' ? 'rtl' : 'ltr'}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-30 w-[min(460px,92vw)] rounded-xl bg-[#0e1d17]/95 border border-emerald-400/45 p-4 shadow-2xl"
        >
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className={`text-xs font-bold text-amber-300 ${lang === 'ur' ? 'font-urdu' : ''}`}>
                {toastFact.title}
              </h4>
              <p className={`mt-1 text-xs text-stone-200 leading-relaxed ${lang === 'ur' ? 'font-urdu' : ''}`}>
                {toastFact.body}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* NPC Close-Up Facial Animation Dialogue */}
      <DialoguePanel
        lang={lang}
        npc={activeNpc}
        mission={activeNpcMission}
        onClose={handleCloseDialogue}
      />

      {/* World Map & Fast Travel */}
      <WorldMapModal
        lang={lang}
        open={mapOpen}
        currentRegion={hud.region}
        onClose={() => setMapOpen(false)}
        onFastTravel={handleFastTravel}
      />

      {/* Educational Missions & Road Safety Journal */}
      <EducationJournalModal
        lang={lang}
        open={journalOpen}
        missions={missions}
        roadSafetyScore={hud.roadSafetyScore}
        onClose={() => setJournalOpen(false)}
      />

      {/* Healthy Gaming System Overlays */}
      <WellnessReminderBanner
        lang={lang}
        visible={!inLobby && showReminderBanner && !isWellnessBlocked}
        onTakeBreak={takeBreakNow}
        onDismiss={dismissReminder}
      />

      <WellnessSettingsModal
        lang={lang}
        open={wellnessModalOpen}
        wellness={wellness}
        onClose={() => setWellnessModalOpen(false)}
        onChangeDailyLimit={setDailyLimitMinutes}
        onPreview40Min={preview40MinReminder}
        onPreview45Min={preview45MinPause}
      />

      <WellnessGateOverlay
        lang={lang}
        wellness={wellness}
        dailyLimitReached={dailyLimitReached}
        onCompleteRestForTest={completeRestForTest}
      />
    </div>
  );
}
