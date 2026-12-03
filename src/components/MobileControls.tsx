import { useCallback, useRef, useState } from 'react';
import { CHARACTERS } from '../game/data/characters';
import { getLocalizedSkillName, getUiStrings } from '../game/i18n';
import { getRoomUiProfile } from '../game/roomUiProfiles';
import { getEffectiveSkillSoulfireCost } from '../game/rules';
import type { HudSnapshot, LocaleCode } from '../game/types';
import {
  BladeIcon,
  CampfireIcon,
  DetonateIcon,
  LanternIcon,
  PortalIcon,
  EchoAwakenIcon,
  ScrollIcon,
} from './Icons';

interface MobileControlsProps {
  hud: HudSnapshot;
  locale?: LocaleCode;
  strictGddMode?: boolean;
  onMove: (dx: number, dz: number) => void;
  onAttackHold: (held: boolean) => void;
  onHeavyAttack: () => void;
  onDodge: () => void;
  onTriggerSkill: (slot: 1 | 2 | 3) => void;
  onTriggerDetonate: () => void;
  onContextInteract: () => void;
  onOpenNodeMap: () => void;
}

const MAX_STICK_RADIUS = 42;

export function MobileControls({
  hud,
  locale,
  strictGddMode,
  onMove,
  onAttackHold,
  onHeavyAttack,
  onDodge,
  onTriggerSkill,
  onTriggerDetonate,
  onContextInteract,
  onOpenNodeMap,
}: MobileControlsProps) {
  const charDef = CHARACTERS[hud.characterId];
  const t = getUiStrings(locale);
  const profile = getRoomUiProfile(hud.roomType, hud.layer, hud.roomId);
  const stickRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const [attackPressed, setAttackPressed] = useState(false);

  const updateStickFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = stickRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_STICK_RADIUS) {
        dx = (dx / dist) * MAX_STICK_RADIUS;
        dy = (dy / dist) * MAX_STICK_RADIUS;
      }
      setKnob({ x: dx, y: dy, active: true });
      const nx = dx / MAX_STICK_RADIUS;
      const ny = dy / MAX_STICK_RADIUS;
      const mag = Math.hypot(nx, ny);
      if (mag < 0.12) {
        onMove(0, 0);
      } else {
        onMove(nx, ny);
      }
    },
    [onMove],
  );

  const resetStick = useCallback(() => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  }, [onMove]);

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
  };

  const skillButtons = [
    { slot: 1 as const, key: 'Q', def: charDef.skills[0], cd: hud.skill1Cd },
    { slot: 2 as const, key: 'E', def: charDef.skills[1], cd: hud.skill2Cd },
    { slot: 3 as const, key: 'R', def: charDef.skills[2], cd: hud.ultCd },
  ];

  // Room-themed joystick surface & ring color
  const stickSurface =
    hud.roomType === 'shop'
      ? 'bg-[#21160e]/85'
      : hud.roomType === 'rest'
        ? 'bg-[#141a24]/85'
        : hud.roomType === 'event'
          ? 'bg-[#170e26]/88'
          : hud.roomType === 'elite'
            ? 'bg-[#21090e]/85'
            : profile.layerTheme === 'glacier'
              ? 'bg-[#0b1b29]/82 backdrop-blur-xs'
              : profile.layerTheme === 'void'
                ? 'bg-[#11081e]/86'
                : 'bg-[#0f0c14]/78';

  const primaryAttackBg =
    hud.roomType === 'elite'
      ? attackPressed
        ? 'scale-95 border-[#ffd580] bg-[#d92638] text-white'
        : 'border-[#ff6b76] bg-[#9e1a27]/94 text-[#fff2f3]'
      : profile.layerTheme === 'glacier'
        ? attackPressed
          ? 'scale-95 border-[#e0faff] bg-[#2a9ec4] text-white'
          : 'border-[#7ce2ff] bg-[#16658a]/92 text-[#eefcff]'
        : profile.layerTheme === 'void'
          ? attackPressed
            ? 'scale-95 border-[#ffe6a3] bg-[#7c35c4] text-white'
            : 'border-[#c68cff] bg-[#4c1d7d]/92 text-[#f7ebff]'
          : attackPressed
            ? 'scale-95 border-[#ffd59e] bg-[#e06a24] text-white'
            : 'border-[#f4a261] bg-[#c95b1e]/92 text-[#fff5e8]';

  const tut = hud.tutorialProgress && !hud.tutorialProgress.completed ? hud.tutorialProgress : null;
  const tutSpot = 'ring-2 ring-[#7ce2ff] shadow-[0_0_20px_rgba(86,194,232,0.65)] animate-pulse';

  return (
    <div
      data-testid="mobile-controls"
      data-room-mode={profile.isPeacefulRoom ? 'peaceful' : 'combat'}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-4 pb-5 sm:px-6 sm:pb-6"
      style={{
        paddingBottom:
          hud.roomType === 'boss'
            ? 'max(2.2rem, env(safe-area-inset-bottom))'
            : 'max(1.25rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Left-Bottom: Room-Styled Virtual Analog Joystick */}
      <div className="pointer-events-auto flex flex-col items-start gap-1.5">
        <div
          ref={stickRef}
          data-testid="virtual-joystick"
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          onLostPointerCapture={resetStick}
          className={`relative flex h-32 w-32 touch-none items-center justify-center rounded-full border-2 shadow-[0_0_24px_rgba(0,0,0,0.65)] ${stickSurface} ${
            tut && tut.stepIndex === 0 && tut.distanceMoved < 2.5 ? tutSpot : ''
          }`}
          style={{ borderColor: `${profile.accentHex}99` }}
        >
          {/* Directional Compass Ticks */}
          <svg
            viewBox="0 0 128 128"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
          >
            <circle
              cx="64"
              cy="64"
              r="52"
              fill="none"
              stroke={profile.secondaryHex}
              strokeWidth="1"
              strokeDasharray={hud.roomType === 'event' ? '2 4' : '4 6'}
            />
            <polygon points="64,10 60,18 68,18" fill={profile.accentHex} />
            <polygon points="64,118 60,110 68,110" fill={profile.secondaryHex} />
            <polygon points="10,64 18,60 18,68" fill={profile.secondaryHex} />
            <polygon points="118,64 110,60 110,68" fill={profile.secondaryHex} />
          </svg>

          {/* Draggable Thumb Nub */}
          <div
            className="pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 transition-colors"
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
              borderColor: knob.active ? profile.secondaryHex : `${profile.accentHex}bb`,
              backgroundColor: knob.active ? `${profile.accentHex}dd` : 'rgba(26, 20, 32, 0.92)',
              boxShadow: knob.active ? `0 0 18px ${profile.accentHex}99` : 'none',
            }}
          >
            <div className="h-3 w-3 rounded-full bg-[#fff3e0]/85" />
          </div>
        </div>
      </div>

      {/* Right-Bottom: PEACEFUL ROOM INTERACTION CLUSTER vs COMBAT ACTION ARC */}
      {profile.isPeacefulRoom ? (
        <div
          data-testid="mobile-peaceful-actions"
          className="pointer-events-auto flex flex-col items-end gap-2.5 touch-none"
        >
          <button
            type="button"
            tabIndex={-1}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenNodeMap();
            }}
            className={`flex items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold shadow-lg active:scale-95 ${
              hud.roomType === 'rest'
                ? 'rounded-full border-[#9ec4d6]/55 bg-[#17202e]/92 text-[#dcebf7]'
                : hud.roomType === 'shop'
                  ? 'rounded-lg border-[#e5b454]/55 bg-[#261a10]/92 text-[#f9e4bc]'
                  : 'border-[#c07cff]/55 bg-[#1e1233]/92 text-[#ecd9ff]'
            }`}
          >
            <PortalIcon size={14} />
            <span>{t.mobileNextRoom}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-room-interact"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onContextInteract();
            }}
            className={`flex h-20 w-24 flex-col items-center justify-center gap-1 border-2 text-center shadow-xl active:scale-95 ${
              hud.roomType === 'shop'
                ? 'rounded-2xl border-[#ffd780] bg-gradient-to-b from-[#b87b20] to-[#875310] text-[#fffaf0]'
                : hud.roomType === 'rest'
                  ? 'rounded-3xl border-[#ffc187] bg-gradient-to-b from-[#d96928] to-[#a84916] text-white'
                  : 'border-[#e0bd72] bg-gradient-to-b from-[#4c247a] to-[#2e154d] text-[#fff3d6]'
            }`}
          >
            {hud.roomType === 'shop' ? (
              <LanternIcon size={22} />
            ) : hud.roomType === 'rest' ? (
              <CampfireIcon size={22} />
            ) : (
              <ScrollIcon size={22} />
            )}
            <span className="text-[11px] font-bold tracking-wider">
              {hud.roomType === 'shop'
                ? t.mobileShopInteract
                : hud.roomType === 'rest'
                  ? t.mobileRestInteract
                  : t.mobileEventInteract}
            </span>
          </button>
        </div>
      ) : (
        <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
          {/* Top Row: Q / E / R Skills */}
          <div className="flex items-center gap-1.5">
            {skillButtons.map((item) => {
              const onCd = item.cd > 0.05;
              const noFuel =
                hud.soulfire < getEffectiveSkillSoulfireCost(item.def, strictGddMode);
              const disabled = onCd || noFuel;
              return (
                <button
                  key={item.key}
                  type="button"
                  tabIndex={-1}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onTriggerSkill(item.slot);
                  }}
                  className={`relative flex h-11 w-12 touch-none flex-col items-center justify-center rounded border text-center transition-colors ${
                    !disabled && tut && tut.stepIndex === 2 && tut.skillsCast < 1 ? tutSpot : ''
                  } ${
                    disabled
                      ? 'border-[#3a3142] bg-[#15111b]/88 text-[#7d7061]'
                      : 'bg-[#1a1320]/92 text-[#f7ebd9] active:brightness-125'
                  }`}
                  style={!disabled ? { borderColor: `${profile.accentHex}99` } : undefined}
                >
                  <span
                    className="font-mono-num text-[9px] font-bold"
                    style={{ color: disabled ? '#7d7061' : profile.secondaryHex }}
                  >
                    {item.key}
                  </span>
                  <span className="max-w-full truncate px-0.5 text-[10px] font-semibold">
                    {getLocalizedSkillName(item.def.id, item.def.name, locale).slice(0, locale === 'en' ? 6 : 3)}
                  </span>
                  {onCd && (
                    <span className="font-mono-num absolute inset-0 flex items-center justify-center rounded bg-[#0c0910]/82 text-xs font-bold text-[#f7ebd9]">
                      {item.cd.toFixed(1)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Middle Row: Auto-Awaken Status Indicator + Detonate (X) + Heavy */}
          <div className="flex items-center gap-2">
            {(() => {
              const awakenPct = Math.round(Math.max(0, Math.min(1, hud.echoAwakenProgress)) * 100);
              const isFull = hud.activeEchoes.length >= hud.maxEchoes;
              const ringR = 20;
              const ringCirc = 2 * Math.PI * ringR;
              const dashOff = isFull ? 0 : ringCirc * (1 - hud.echoAwakenProgress);
              return (
                <div
                  data-testid="mobile-echo-awaken-status"
                  aria-label={isFull ? '殘影已滿編' : `殘影覺醒中 ${awakenPct}%`}
                  className={`relative flex h-12 w-12 select-none flex-col items-center justify-center rounded-full bg-[#101c27]/92 text-[#dff6ff] shadow-[0_0_12px_rgba(86,194,232,0.22)] ${
                    tut && tut.stepIndex === 3 ? tutSpot : ''
                  }`}
                >
                  <svg width="48" height="48" viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
                    <circle
                      cx="24"
                      cy="24"
                      r={ringR}
                      fill="none"
                      stroke="#253445"
                      strokeWidth="3"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r={ringR}
                      fill="none"
                      stroke={isFull ? '#f5b841' : '#56c2e8'}
                      strokeWidth="3"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={dashOff}
                      strokeLinecap="round"
                    />
                  </svg>
                  <EchoAwakenIcon
                    size={13}
                    className={isFull ? 'text-[#f5b841]' : 'text-[#56c2e8]'}
                  />
                  <span className="font-mono-num text-[8px] font-bold leading-none">
                    {isFull ? t.mobileEchoCap : `${awakenPct}%`}
                  </span>
                </div>
              );
            })()}

            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-detonate"
              disabled={hud.activeEchoes.length === 0}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTriggerDetonate();
              }}
              className={`relative flex h-12 w-12 touch-none flex-col items-center justify-center rounded-full border-2 active:scale-95 ${
                hud.activeEchoes.length > 0 && tut && tut.stepIndex === 4 ? tutSpot : ''
              } ${
                hud.activeEchoes.length > 0
                  ? 'border-[#ff9642] bg-[#2e1812]/92 text-[#ffe5cc] shadow-[0_0_14px_rgba(232,122,53,0.45)]'
                  : 'border-[#3a3142] bg-[#16121b]/82 text-[#75685b]'
              }`}
            >
              <DetonateIcon size={15} />
              <span className="text-[9px] font-bold">{t.mobileDetonate}</span>
              {hud.activeEchoes.length > 0 && (
                <span className="font-mono-num absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#e87a35] text-[9px] font-bold text-white">
                  {hud.activeEchoes.length}
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-heavy"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onHeavyAttack();
              }}
              className={`flex h-12 w-12 touch-none flex-col items-center justify-center rounded-full border-2 bg-[#231914]/92 text-[#ffe8b3] active:scale-95 ${
                tut && tut.stepIndex === 1 && tut.heavyAttacks < 1 ? tutSpot : ''
              }`}
              style={{ borderColor: `${profile.secondaryHex}bb` }}
            >
              <BladeIcon size={15} className="text-[#f5b841]" />
              <span className="text-[9px] font-bold">{t.mobileHeavy}</span>
            </button>
          </div>

          {/* Bottom Primary Row: Dodge + Primary Attack (Hold for Combo) */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-dodge"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDodge();
              }}
              className={`flex h-13 w-13 touch-none flex-col items-center justify-center rounded-full border-2 bg-[#191420]/92 text-[#f3e4d0] active:scale-95 ${
                tut && tut.stepIndex === 0 && tut.dodges < 1 ? tutSpot : ''
              }`}
              style={{ borderColor: `${profile.accentHex}aa` }}
            >
              <span className="text-[11px] font-bold">{t.mobileDodge}</span>
              <div className="mt-0.5 flex gap-1">
                {Array.from({ length: hud.maxDodgeCharges }).map((_, i) => (
                  <span
                    key={i}
                    className="h-1.5 w-2.5 rounded-sm"
                    style={{
                      backgroundColor: i < hud.dodgeCharges ? profile.secondaryHex : '#332b3b',
                    }}
                  />
                ))}
              </div>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-attack"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setAttackPressed(true);
                onAttackHold(true);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                setAttackPressed(false);
                onAttackHold(false);
              }}
              onPointerCancel={() => {
                setAttackPressed(false);
                onAttackHold(false);
              }}
              onPointerLeave={() => {
                if (attackPressed) {
                  setAttackPressed(false);
                  onAttackHold(false);
                }
              }}
              className={`flex h-16 w-16 touch-none flex-col items-center justify-center rounded-full border-2 shadow-[0_0_22px_rgba(0,0,0,0.5)] transition-transform ${primaryAttackBg} ${
                tut && tut.stepIndex === 1 && tut.lightAttacks < 3 ? tutSpot : ''
              }`}
            >
              <BladeIcon size={22} />
              <span className="mt-0.5 text-[10px] font-bold tracking-wider">{t.mobileLight}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
