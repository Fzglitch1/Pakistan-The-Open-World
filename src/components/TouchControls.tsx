import React, { useRef, useState } from 'react';
import { Car, Hand, ArrowUp, Zap, Volume2 } from 'lucide-react';
import { Language, VehicleType } from '../game/types';

interface TouchControlsProps {
  lang: Language;
  inVehicle: VehicleType | null;
  hasNearbyPrompt: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onRunToggle: (running: boolean) => void;
  onJump: () => void;
  onInteract: () => void;
  onDriveToggle: () => void;
  onHorn: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  lang,
  inVehicle,
  hasNearbyPrompt,
  onJoystickMove,
  onRunToggle,
  onJump,
  onInteract,
  onDriveToggle,
  onHorn,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [running, setRunning] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex items-end justify-between px-4 md:px-8">
      {/* Left Virtual Thumbstick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#0c1411]/75 border border-white/20 flex items-center justify-center touch-none"
        aria-label="Movement Joystick"
      >
        <div
          className="w-12 h-12 rounded-full bg-emerald-500/85 border border-white/40 shadow-lg"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right Ergonomic Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-2.5">
          {!inVehicle && (
            <button
              type="button"
              onClick={() => {
                const next = !running;
                setRunning(next);
                onRunToggle(next);
              }}
              className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center text-[10px] font-bold transition-colors cursor-pointer ${
                running
                  ? 'bg-amber-500 border-amber-300 text-slate-950'
                  : 'bg-[#0c1411]/85 border-white/20 text-white'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>{lang === 'en' ? 'Run' : 'دوڑ'}</span>
            </button>
          )}

          {!inVehicle ? (
            <button
              type="button"
              onClick={onJump}
              className="w-12 h-12 rounded-full bg-[#0c1411]/85 border border-white/20 text-white flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
              <span>{lang === 'en' ? 'Jump' : 'کود'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onHorn}
              className="w-12 h-12 rounded-full bg-amber-600 border border-amber-300 text-white flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>{lang === 'en' ? 'Horn' : 'ہارن'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onDriveToggle}
            className="w-13 h-13 rounded-full bg-[#0c1411]/90 border border-white/25 text-white flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer"
          >
            <Car className="w-4 h-4 text-emerald-400" />
            <span>{inVehicle ? (lang === 'en' ? 'Exit' : 'اتریں') : lang === 'en' ? 'Drive' : 'گاڑی'}</span>
          </button>

          {hasNearbyPrompt && (
            <button
              type="button"
              onClick={onInteract}
              className="w-14 h-14 rounded-full bg-emerald-500 border border-emerald-200 text-slate-950 flex flex-col items-center justify-center text-[10px] font-bold shadow-lg cursor-pointer"
            >
              <Hand className="w-5 h-5" />
              <span>{lang === 'en' ? 'Action' : 'تعاون'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
