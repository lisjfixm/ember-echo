import { useEffect, useRef, useState } from 'react';
import { CHARACTERS } from '../game/data/characters';
import { RELIC_MAP } from '../game/data/relics';
import { LAYER_THEMES, ROOM_MAP } from '../game/data/rooms';
import {
  getBossEpithet,
  getHazardDetail,
  getRoomUiProfile,
} from '../game/roomUiProfiles';
import {
  formatLayerShort,
  getLocalizedCharacter,
  getLocalizedElement,
  getLocalizedLayerName,
  getLocalizedRoomBadge,
  getLocalizedSkillName,
  getLocalizedWeapon,
  getUiStrings,
} from '../game/i18n';
import {
  DEFAULT_KEYBINDS,
  formatKeyCodeLabel,
  getEffectiveSkillSoulfireCost,
  getRarityColor,
  getRarityLabel,
} from '../game/rules';
import { getTutorialArenaName, TUTORIAL_STEPS } from '../game/tutorial';
import type { ElementType, HudSnapshot, SettingsData } from '../game/types';
import {
  CloseIcon,
  DetonateIcon,
  ElementGlyph,
  EmberCoinIcon,
  MapIcon,
  PauseIcon,
  PortalIcon,
  VolumeIcon,
} from './Icons';
import {
  BossCathedralCrest,
  BrassCornerFiligree,
  EliteBountyCrest,
  EventAstrolabeCrest,
  FrostBellCrest,
  FrostCornerCrystal,
  HazardCrestIcon,
  OccultCornerSigil,
  RestHearthCrest,
  ShopLanternCrest,
  VoidCornerRift,
  VoidEclipseBossCrest,
} from './RoomArtwork';

interface GameHUDProps {
  hud: HudSnapshot;
  settings: SettingsData;
  touchControlsActive: boolean;
  mapProgressText: string;
  onToggleTouchControls: () => void;
  onToggleLockOn: () => void;
  onToggleMute: () => void;
  onOpenNodeMap: () => void;
  onOpenBuild: () => void;
  onPause: () => void;
  onElementSwitch: (el: ElementType) => void;
  onTriggerSkill: (slot: 1 | 2 | 3) => void;
  onTriggerDetonate: () => void;
  onContextInteract: () => void;
}

function formatRunTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function echoAiBadge(echoType: string): { label: string; color: string } {
  switch (echoType) {
    case 'A':
      return { label: 'A嘲', color: '#56c2e8' };
    case 'B':
      return { label: 'B碎', color: '#f5b841' };
    case 'C':
      return { label: 'C視', color: '#c07cff' };
    case 'D':
      return { label: 'D奪', color: '#ff5c6c' };
    default:
      return { label: '首領', color: '#ff8a47' };
  }
}

function TouchPadIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="6" width="18" height="12" rx="3" />
      <path d="M7 12h4M9 10v4" strokeLinecap="round" />
      <circle cx="15.5" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="13" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LockOnIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <circle cx="12" cy="12" r="6.5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22" strokeLinecap="round" />
    </svg>
  );
}

export function GameHUD({
  hud,
  settings,
  touchControlsActive,
  mapProgressText,
  onToggleTouchControls,
  onToggleLockOn,
  onToggleMute,
  onOpenNodeMap,
  onOpenBuild,
  onPause,
  onElementSwitch,
  onTriggerSkill,
  onTriggerDetonate,
  onContextInteract,
}: GameHUDProps) {
  const kb = settings.keybinds ?? DEFAULT_KEYBINDS;
  const keySkill1 = formatKeyCodeLabel(kb.skill1);
  const keySkill2 = formatKeyCodeLabel(kb.skill2);
  const keyUlt = formatKeyCodeLabel(kb.ultimate);
  const keyDet = formatKeyCodeLabel(kb.detonate);
  const keyDodge = formatKeyCodeLabel(kb.dodge);
  const keyLock = formatKeyCodeLabel(kb.lockOn);

  const charDef = CHARACTERS[hud.characterId];
  const charInfo = getLocalizedCharacter(hud.characterId, settings.locale);
  const weaponInfo = getLocalizedWeapon(hud.weapon.weaponId, settings.locale);
  const t = getUiStrings(settings.locale);
  const layerName = getLocalizedLayerName(hud.layer, settings.locale);
  const layerShort = formatLayerShort(hud.layer, settings.locale);
  const roomBadgeTitle = getLocalizedRoomBadge(hud.roomType, hud.layer, settings.locale);
  const displayRoomName = hud.tutorialProgress
    ? getTutorialArenaName(settings.locale)
    : hud.roomName;
  const roomDef = ROOM_MAP[hud.roomId];
  const profile = getRoomUiProfile(hud.roomType, hud.layer, hud.roomId);
  const hazardDetail = getHazardDetail(roomDef?.hazard);
  const bossEpithet = getBossEpithet(hud.roomId, hud.layer);

  // Layer-distinct combat card geometry & surface classes
  const combatPanelClass =
    profile.layerTheme === 'glacier'
      ? 'clip-crystal border border-[#7ce2ff]/65 bg-[#0b1b29]/84 backdrop-blur-md shadow-[0_8px_28px_rgba(24,132,184,0.22)]'
      : profile.layerTheme === 'void'
        ? 'clip-void-rift border border-[#c27dff]/65 bg-[#10081c]/92 ring-1 ring-[#e0bd72]/25 shadow-[0_8px_28px_rgba(92,32,168,0.3)]'
        : 'clip-tactical border border-[#e87a35]/65 bg-[#120e16]/92 shadow-lg';

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxHp)) * 100));
  const sfPct = Math.max(0, Math.min(100, (hud.soulfire / Math.max(1, hud.maxSoulfire)) * 100));
  const healPreviewHp = Math.min(hud.maxHp, hud.hp + Math.round(hud.maxHp * 0.4));

  // Trailing ghost damage bar
  const [ghostHpPct, setGhostHpPct] = useState(hpPct);
  const ghostTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (hpPct < ghostHpPct) {
      if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
      ghostTimerRef.current = window.setTimeout(() => {
        setGhostHpPct(hpPct);
      }, 260);
    } else {
      setGhostHpPct(hpPct);
    }
    return () => {
      if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
    };
  }, [hpPct, ghostHpPct]);

  // Distinct Room Entry Banner animation trigger
  const [bannerKey, setBannerKey] = useState(0);
  const [showBanner, setShowBanner] = useState(true);
  const prevRoomRef = useRef<string>('');
  useEffect(() => {
    if (hud.roomId !== prevRoomRef.current) {
      prevRoomRef.current = hud.roomId;
      setBannerKey((k) => k + 1);
      setShowBanner(true);
      const t = window.setTimeout(() => setShowBanner(false), 2450);
      return () => window.clearTimeout(t);
    }
  }, [hud.roomId]);

  const lowHpDanger = hpPct <= 28;
  const [hoveredRelicId, setHoveredRelicId] = useState<string | null>(null);
  const hoveredRelic = hoveredRelicId ? RELIC_MAP[hoveredRelicId] : null;
  const [tutorialDismissed, setTutorialDismissed] = useState(false);

  // Progressive non-blocking tutorial (shown only in standard combat rooms, suppressed during dedicated Tutorial Stage)
  const tutorialHint = (() => {
    if (!settings.showTutorials || tutorialDismissed || hud.roomType !== 'combat' || hud.tutorialProgress) return null;
    if (hud.roomCleared) {
      return {
        step: t.tutorialRouteTitle,
        body: t.tutorialRouteBody,
      };
    }
    if (hud.echoesUsed === 0) {
      return {
        step: t.tutorial1Title,
        body: touchControlsActive ? t.tutorial1BodyTouch : t.tutorial1BodyDesktop,
      };
    }
    if (hud.echoesDetonated === 0) {
      return {
        step: t.tutorial2Title,
        body: touchControlsActive
          ? t.tutorial2BodyTouch
          : t.tutorial2BodyDesktop.replace('{key}', keyDet),
      };
    }
    if (hud.kills < 3) {
      return {
        step: t.tutorial3Title,
        body: touchControlsActive
          ? t.tutorial3BodyTouch
          : t.tutorial3BodyDesktop.replace('{lock}', keyLock).replace('{dodge}', keyDodge),
      };
    }
    return null;
  })();

  // Room-specific utility button theme
  const utilBtnClass = (() => {
    switch (hud.roomType) {
      case 'elite':
        return 'border-[#e83b48]/60 bg-[#210b10]/92 text-[#ffd8db] hover:border-[#f5c04e] hover:text-white';
      case 'boss':
        if (profile.bossTheme === 'frozen_bell') {
          return 'border-[#7ce2ff]/55 bg-[#0a1a28]/88 text-[#dcf7ff] hover:border-[#c2f2ff] hover:text-white';
        }
        if (profile.bossTheme === 'nameless_eclipse') {
          return 'border-[#c68cff]/55 bg-[#120a1f]/92 text-[#f0e3ff] hover:border-[#e0bd72] hover:text-white';
        }
        return 'border-[#e2b254]/45 bg-[#120d0e]/90 text-[#f5e3bf] hover:border-[#ffd985] hover:text-white';
      case 'shop':
        return 'rounded-md border-[#e5b454]/55 bg-[#241910]/92 text-[#fbe8c3] hover:border-[#ffd780] hover:bg-[#322215]';
      case 'rest':
        return 'rounded-full border-[#9ec4d6]/40 bg-[#1a202b]/88 text-[#ddeaf2] hover:border-[#f08b49] hover:text-[#ffe3c7]';
      case 'event':
        return 'border-[#c07cff]/55 bg-[#191029]/92 text-[#ebd9ff] hover:border-[#e0bd72] hover:text-white';
      default:
        if (profile.layerTheme === 'glacier') {
          return 'border-[#7ce2ff]/50 bg-[#0b1b29]/85 text-[#d7f5ff] hover:border-[#c2f2ff] hover:text-white';
        }
        if (profile.layerTheme === 'void') {
          return 'border-[#c27dff]/55 bg-[#120920]/90 text-[#edd9ff] hover:border-[#e0bd72] hover:text-white';
        }
        return 'border-[#d49b4b]/35 bg-[#120d16]/90 text-[#e8d5bc] hover:border-[#e87a35] hover:text-[#ff9c54]';
    }
  })();

  // Room-specific top padding (Boss has cinematic letterbox bar at very top!)
  const topContainerPad =
    hud.roomType === 'boss'
      ? 'px-2.5 pt-9 sm:px-5 sm:pt-11'
      : hud.roomType === 'elite'
        ? 'px-2.5 pt-4 sm:px-5 sm:pt-5'
        : hud.roomType === 'event'
          ? 'px-3.5 pt-3.5 sm:px-7 sm:pt-6'
          : 'px-2.5 pt-2.5 sm:px-5 sm:pt-4';

  return (
    <div
      data-testid="game-hud"
      data-room-type={hud.roomType}
      data-room-paradigm={profile.paradigmId}
      className="pointer-events-none fixed inset-0 z-20 select-none overflow-hidden"
    >
      {/* =====================================================================
          1. ROOM-SPECIFIC ATMOSPHERIC PERIMETER & ARCHITECTURAL FRAMING
         ===================================================================== */}

      {/* COMBAT: 3 Distinct Layer Perimeter Architectures (Forge Iron / Glacial Crystal / Void Rift) */}
      {hud.roomType === 'combat' && (
        <div className="pointer-events-none fixed inset-0">
          {profile.layerTheme === 'glacier' ? (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, transparent 56%, rgba(88,213,247,0.22) 100%)',
                }}
              />
              <FrostCornerCrystal className="absolute left-1.5 top-1.5" />
              <FrostCornerCrystal className="absolute right-1.5 top-1.5 -scale-x-100" />
              <FrostCornerCrystal className="absolute bottom-1.5 left-1.5 -scale-y-100" />
              <FrostCornerCrystal className="absolute bottom-1.5 right-1.5 -scale-x-100 -scale-y-100" />
            </>
          ) : profile.layerTheme === 'void' ? (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, transparent 54%, rgba(128,48,214,0.28) 100%)',
                }}
              />
              <VoidCornerRift className="absolute left-1.5 top-1.5" />
              <VoidCornerRift className="absolute right-1.5 top-1.5 -scale-x-100" />
              <VoidCornerRift className="absolute bottom-1.5 left-1.5 -scale-y-100" />
              <VoidCornerRift className="absolute bottom-1.5 right-1.5 -scale-x-100 -scale-y-100" />
            </>
          ) : (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, transparent 64%, rgba(232,122,53,0.14) 100%)',
                }}
              />
              <div className="absolute left-2 top-2 h-4 w-4 border-l-2 border-t-2 border-[#e87a35]/75" />
              <div className="absolute right-2 top-2 h-4 w-4 border-r-2 border-t-2 border-[#e87a35]/75" />
              <div className="absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-[#e87a35]/75" />
              <div className="absolute bottom-2 right-2 h-4 w-4 border-b-2 border-r-2 border-[#e87a35]/75" />
            </>
          )}
        </div>
      )}

      {/* ELITE: High-Alert Crimson Caution Chevron Strips + Crimson Edge Threat Aura */}
      {hud.roomType === 'elite' && (
        <div className="pointer-events-none fixed inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at center, rgba(0,0,0,0) 56%, rgba(168,20,34,0.34) 100%)',
            }}
          />
          <div className="elite-chevron-strip absolute inset-x-0 top-0 h-2.5 border-b border-[#e83b48]/75" />
          <div className="elite-chevron-strip absolute inset-x-0 bottom-0 h-2.5 border-t border-[#e83b48]/75" />
          <div className="absolute left-3 top-4 h-6 w-6 border-l-2 border-t-2 border-[#f5c04e]/85" />
          <div className="absolute right-3 top-4 h-6 w-6 border-r-2 border-t-2 border-[#f5c04e]/85" />
          <div className="absolute bottom-4 left-3 h-6 w-6 border-b-2 border-l-2 border-[#f5c04e]/85" />
          <div className="absolute bottom-4 right-3 h-6 w-6 border-b-2 border-r-2 border-[#f5c04e]/85" />
        </div>
      )}

      {/* BOSS: 3 Distinct Sovereign Cinema Arenas (B1 Molten Forge / B2 Frozen Belltower / B3 Nameless Eclipse) */}
      {hud.roomType === 'boss' && (
        <div className="pointer-events-none fixed inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                profile.bossTheme === 'frozen_bell'
                  ? 'radial-gradient(circle at center, transparent 55%, rgba(30,118,168,0.38) 100%)'
                  : profile.bossTheme === 'nameless_eclipse'
                    ? 'radial-gradient(circle at center, transparent 52%, rgba(92,32,168,0.42) 100%)'
                    : 'radial-gradient(circle at center, transparent 58%, rgba(140,34,20,0.38) 100%)',
            }}
          />
          {profile.bossTheme === 'frozen_bell' && (
            <>
              <FrostCornerCrystal className="absolute bottom-7 left-1.5 -scale-y-100 opacity-75" />
              <FrostCornerCrystal className="absolute bottom-7 right-1.5 -scale-x-100 -scale-y-100 opacity-75" />
            </>
          )}
          {profile.bossTheme === 'nameless_eclipse' && (
            <>
              <VoidCornerRift className="absolute bottom-7 left-1.5 -scale-y-100 opacity-80" />
              <VoidCornerRift className="absolute bottom-7 right-1.5 -scale-x-100 -scale-y-100 opacity-80" />
            </>
          )}
          {/* Top Cinema Letterbox */}
          <div
            className="absolute inset-x-0 top-0 flex h-7 items-center justify-between border-b px-4 text-[10px] tracking-[0.22em] sm:h-8 sm:px-6 sm:text-[11px]"
            style={{
              backgroundColor:
                profile.bossTheme === 'frozen_bell'
                  ? 'rgba(7, 15, 24, 0.95)'
                  : profile.bossTheme === 'nameless_eclipse'
                    ? 'rgba(9, 5, 16, 0.96)'
                    : 'rgba(10, 7, 8, 0.95)',
              borderColor: `${profile.accentHex}75`,
              color: profile.accentHex,
            }}
          >
            <span className="font-display font-semibold">
              {layerShort} · {layerName}
            </span>
            <span className="font-display hidden font-bold tracking-[0.28em] text-[#fff6e6] sm:inline">
              {bossEpithet}
            </span>
            <div className="font-mono-num flex items-center gap-3 text-[#d9c39e]">
              <span className="flex items-center gap-1 text-[#f5b841]">
                <EmberCoinIcon size={12} />
                {hud.embers}
              </span>
              <span>{formatRunTime(hud.runTimeSec)}</span>
            </div>
          </div>
          {/* Bottom Cinema Letterbox */}
          <div
            className="absolute inset-x-0 bottom-0 flex h-6 items-center justify-between border-t px-4 text-[10px] tracking-[0.2em] sm:h-7 sm:px-6"
            style={{
              backgroundColor:
                profile.bossTheme === 'frozen_bell'
                  ? 'rgba(7, 15, 24, 0.95)'
                  : profile.bossTheme === 'nameless_eclipse'
                    ? 'rgba(9, 5, 16, 0.96)'
                    : 'rgba(10, 7, 8, 0.95)',
              borderColor: `${profile.accentHex}60`,
              color: profile.secondaryHex,
            }}
          >
            <span>{roomBadgeTitle}</span>
            <span className="hidden opacity-80 sm:inline">擊碎三階段防線・開啟深淵下一層</span>
            <span className="font-mono-num">{hud.roomId}</span>
          </div>
        </div>
      )}

      {/* SHOP: Warm Honey-Gold Lantern Vignette & Ornate Brass Corner Filigrees */}
      {hud.roomType === 'shop' && (
        <div className="pointer-events-none fixed inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 18%, rgba(245,184,65,0.16) 0%, rgba(0,0,0,0) 52%, rgba(44,24,10,0.42) 100%)',
            }}
          />
          <BrassCornerFiligree className="absolute left-2.5 top-2.5" />
          <BrassCornerFiligree className="absolute right-2.5 top-2.5 -scale-x-100" />
          <BrassCornerFiligree className="absolute bottom-2.5 left-2.5 -scale-y-100" />
          <BrassCornerFiligree className="absolute bottom-2.5 right-2.5 -scale-x-100 -scale-y-100" />
        </div>
      )}

      {/* REST: Serene Warm Hearth Glow + Moonlit Twilight Mist */}
      {hud.roomType === 'rest' && (
        <div className="pointer-events-none fixed inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 95%, rgba(240,139,73,0.28) 0%, rgba(240,139,73,0.06) 38%, rgba(16,24,38,0.28) 100%)',
            }}
          />
          <div className="pointer-events-none absolute inset-3 rounded-[28px] border border-[#9ec4d6]/18 sm:inset-4" />
        </div>
      )}

      {/* EVENT: Occult Double-Hairline Celestial Grimoire Frame */}
      {hud.roomType === 'event' && (
        <div className="pointer-events-none fixed inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at center, rgba(0,0,0,0) 54%, rgba(92,38,168,0.34) 100%)',
            }}
          />
          <div className="absolute inset-2 border border-[#d8b36a]/30 sm:inset-3" />
          <OccultCornerSigil className="absolute left-2 top-2 sm:left-3 sm:top-3" />
          <OccultCornerSigil className="absolute right-2 top-2 -scale-x-100 sm:right-3 sm:top-3" />
          <OccultCornerSigil className="absolute bottom-2 left-2 -scale-y-100 sm:bottom-3 sm:left-3" />
          <OccultCornerSigil className="absolute bottom-2 right-2 -scale-x-100 -scale-y-100 sm:bottom-3 sm:right-3" />
        </div>
      )}

      {/* Low-HP & Hit-Flash Peripheral Vignette */}
      {(lowHpDanger || (hud.damageFlash > 0.02 && settings.screenFlash)) && (
        <div
          className="pointer-events-none fixed inset-0 transition-opacity duration-150"
          style={{
            background:
              'radial-gradient(circle at center, rgba(0,0,0,0) 56%, rgba(168,26,34,0.48) 100%)',
            opacity: Math.max(lowHpDanger ? 0.65 : 0, Math.min(1, hud.damageFlash * 1.4)),
          }}
        />
      )}

      {/* World-Projected Enemy Overhead HP / Shield / Echo-AI Bars */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {hud.enemyBars.map((eb) => {
          const eHpPct = Math.max(0, Math.min(100, (eb.hp / Math.max(1, eb.maxHp)) * 100));
          const eShPct =
            eb.maxShield > 0
              ? Math.max(0, Math.min(100, (eb.shield / Math.max(1, eb.maxShield)) * 100))
              : 0;
          const ai = echoAiBadge(eb.echoType);
          return (
            <div
              key={eb.uid}
              className="absolute flex w-24 flex-col items-center"
              style={{
                left: `${eb.screenX}px`,
                top: `${eb.screenY}px`,
                transform: 'translate(-50%, -100%)',
              }}
            >
              {eb.isLocked && (
                <div className="mb-1 flex items-center gap-1 border border-[#f5b841] bg-[#2a1c10]/90 px-1.5 py-0.5 text-[9px] font-bold text-[#ffe299]">
                  <LockOnIcon size={10} />
                  <span>已鎖定</span>
                </div>
              )}
              <div className="mb-0.5 flex items-center gap-1 whitespace-nowrap">
                <span
                  className="px-1 text-[9px] font-bold leading-tight text-[#0d0a10]"
                  style={{ backgroundColor: ai.color }}
                >
                  {ai.label}
                </span>
                <span className="hud-text-shadow text-[10px] font-semibold text-[#f5e7d3]">
                  {eb.name}
                </span>
              </div>
              <div className="relative h-1.5 w-full overflow-hidden border border-black/70 bg-[#1a131e]/90">
                <div
                  className="h-full bg-[#d64040] transition-all duration-100"
                  style={{ width: `${eHpPct}%` }}
                />
                {eShPct > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-[#56c2e8]/75"
                    style={{ width: `${eShPct}%` }}
                  />
                )}
              </div>
              {(eb.isBurning || eb.isFrozen || eb.frostStacks > 0 || eb.isChanneling || eb.isStaggered) && (
                <div className="mt-0.5 flex items-center gap-1 text-[9px] font-bold">
                  {eb.isBurning && <span className="bg-[#a83214]/90 px-1 text-[#ffd7b8]">燃</span>}
                  {eb.isFrozen ? (
                    <span className="bg-[#1b6482]/95 px-1 text-[#d4f5ff]">冰凍</span>
                  ) : (
                    eb.frostStacks > 0 && (
                      <span className="bg-[#154259]/90 px-1 text-[#9fe6ff]">霜×{eb.frostStacks}</span>
                    )
                  )}
                  {eb.isChanneling && <span className="bg-[#6d193d]/95 px-1 text-[#ffb3d1]">竊影！</span>}
                  {eb.isStaggered && <span className="bg-[#946312]/95 px-1 text-[#fff0bf]">破綻</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Projected Floating Damage Numbers */}
      {settings.damageNumbers !== 'off' && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {hud.floatingTexts.map((ft) => {
            if (settings.damageNumbers === 'crit' && !ft.isCrit) return null;
            return (
              <div
                key={ft.id}
                className="font-mono-num hud-text-shadow absolute font-bold"
                style={{
                  left: `${ft.screenX}px`,
                  top: `${ft.screenY}px`,
                  transform: `translate(-50%, -50%) scale(${ft.isCrit ? 1.18 : 0.96})`,
                  color: ft.color,
                  opacity: Math.max(0, 1 - ft.age),
                  fontSize: ft.isCrit ? '17px' : '13px',
                }}
              >
                {ft.text}
              </div>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          2. DISTINCT ROOM ENTRY BANNER (Morphs per Room Type!)
         ===================================================================== */}
      {showBanner && !hud.tutorialProgress && (
        <div
          key={bannerKey}
          className={`animate-room-banner pointer-events-none fixed left-1/2 z-25 flex max-w-[90vw] flex-col items-center text-center shadow-[0_12px_36px_rgba(0,0,0,0.7)] ${
            hud.roomType === 'boss'
              ? 'top-44 sm:top-48'
              : 'top-28 sm:top-32'
          } ${
            hud.roomType === 'elite'
              ? 'clip-jagged border-2 border-[#e83b48] bg-[#240a0f]/94 px-8 py-3'
              : hud.roomType === 'boss'
                ? profile.bossTheme === 'frozen_bell'
                  ? 'clip-crystal border-y-2 border-[#6ee0ff]/80 bg-[#081522]/94 px-10 py-3.5'
                  : profile.bossTheme === 'nameless_eclipse'
                    ? 'clip-void-rift border-y-2 border-[#c27dff]/80 bg-[#10061a]/94 px-10 py-3.5'
                    : 'border-y-2 border-[#e2b254]/80 bg-[#0d090b]/94 px-10 py-3.5'
                : hud.roomType === 'shop'
                  ? 'rounded-xl border-2 border-[#e5b454]/80 bg-[#24180f]/95 px-8 py-3'
                  : hud.roomType === 'rest'
                    ? 'rounded-3xl border border-[#f08b49]/65 bg-[#161b24]/92 px-9 py-3'
                    : hud.roomType === 'event'
                      ? 'border border-[#d8b36a]/75 bg-[#180f29]/95 px-9 py-3 ring-1 ring-[#c07cff]/45 ring-offset-2 ring-offset-[#120b1f]'
                      : profile.layerTheme === 'glacier'
                        ? 'clip-crystal border border-[#58d5f7]/65 bg-[#091824]/92 px-8 py-2.5'
                        : profile.layerTheme === 'void'
                          ? 'clip-void-rift border border-[#c27dff]/65 bg-[#11081d]/92 px-8 py-2.5'
                          : 'clip-tactical border border-[#e87a35]/60 bg-[#110e17]/92 px-8 py-2.5'
          }`}
        >
          <span
            className="text-[10px] font-bold tracking-[0.28em]"
            style={{ color: profile.secondaryHex }}
          >
            {roomBadgeTitle} · {layerShort}
          </span>
          <span className="font-display mt-0.5 text-lg font-bold tracking-[0.16em] text-[#fff4e4] sm:text-xl">
            {displayRoomName}
          </span>
        </div>
      )}

      {/* =====================================================================
          3. TOP HUD BAND — 6 COMPLETELY DIFFERENT SILHOUETTES & FOCAL POINTS
         ===================================================================== */}
      <div className={`flex items-start justify-between gap-2 ${topContainerPad}`}>
        {/* -------------------------------------------------------------------
            TOP-LEFT ZONE (Morphs radically per room type)
           ------------------------------------------------------------------- */}
        <div className="flex max-w-[196px] flex-col gap-1.5 sm:max-w-[290px] sm:gap-2">
          {/* COMBAT TOP-LEFT: Layer-Driven Architecture (Forge Iron / Glacial Crystal / Void Rift) */}
          {hud.roomType === 'combat' && (
            <div className={`${combatPanelClass} px-3 py-2`}>
              <div className="flex items-center justify-between gap-2 text-[10px] tracking-wider">
                <span
                  className="truncate font-bold"
                  style={{ color: hud.tutorialProgress ? '#7ce2ff' : profile.accentHex }}
                >
                  {hud.tutorialProgress ? t.btnTutorialStage : `${roomBadgeTitle} · ${layerName}`}
                </span>
                <span className="font-mono-num shrink-0 text-[#9f9182]">{formatRunTime(hud.runTimeSec)}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-1.5">
                <span className="font-display text-xs font-bold text-[#f7ebd9] sm:text-sm">
                  {displayRoomName}
                </span>
                <span className="flex items-center gap-1 font-mono-num text-xs font-bold text-[#f5b841]">
                  <EmberCoinIcon size={12} />
                  {hud.embers}
                </span>
              </div>
              {/* Layer-Styled Segmented Wave Gauge */}
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex flex-1 items-center gap-1.5">
                  {Array.from({
                    length: hud.tutorialProgress
                      ? TUTORIAL_STEPS.length
                      : Math.max(1, hud.waveTotal),
                  }).map((_, i) => {
                    const activeWave = hud.tutorialProgress
                      ? i <= hud.tutorialProgress.stepIndex
                      : i + 1 <= hud.waveIndex;
                    if (profile.layerTheme === 'glacier') {
                      return (
                        <div
                          key={i}
                          className="h-2.5 w-2.5 rotate-45 border transition-all"
                          style={{
                            borderColor: activeWave || hud.roomCleared ? '#9ef0ff' : '#2a4a5e',
                            backgroundColor: hud.roomCleared
                              ? '#56c2e8'
                              : activeWave
                                ? '#6ee7ff'
                                : 'transparent',
                          }}
                        />
                      );
                    }
                    return (
                      <div
                        key={i}
                        className="h-1.5 flex-1 transition-all"
                        style={{
                          backgroundColor: hud.roomCleared
                            ? '#56c2e8'
                            : activeWave
                              ? hud.tutorialProgress
                                ? '#56c2e8'
                                : profile.accentHex
                              : '#2c2536',
                        }}
                      />
                    );
                  })}
                </div>
                <span className="font-mono-num text-[10px] font-semibold text-[#e6d5c0]">
                  {hud.tutorialProgress
                    ? `${Math.min(hud.tutorialProgress.stepIndex + 1, TUTORIAL_STEPS.length)}/${TUTORIAL_STEPS.length}`
                    : hud.roomCleared
                      ? t.roomClearedLabel
                      : `${t.wavePrefix} ${hud.waveIndex}/${hud.waveTotal} · ${t.enemyPrefix} ${hud.enemiesRemaining}`}
                </span>
              </div>
              {hazardDetail && (
                <div
                  className="mt-1.5 flex items-center gap-1 border-t border-white/10 pt-1 text-[10px] font-semibold"
                  style={{ color: hazardDetail.accentHex }}
                >
                  <HazardCrestIcon size={12} color={hazardDetail.accentHex} />
                  <span>{hazardDetail.title}</span>
                </div>
              )}
            </div>
          )}

          {/* ELITE TOP-LEFT: Armored Crimson Hunter Intel Plate */}
          {hud.roomType === 'elite' && (
            <div className="clip-jagged border border-[#e83b48]/75 bg-[#220a0f]/94 px-3 py-2 shadow-[0_0_24px_rgba(232,59,72,0.2)]">
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-[0.16em] text-[#ff7a84]">
                <span>高危獵殺區</span>
                <span className="font-mono-num text-[#f5c04e]">
                  <EmberCoinIcon size={11} className="mr-0.5 inline" />
                  {hud.embers}
                </span>
              </div>
              <div className="font-display mt-0.5 text-xs font-bold text-[#fff0f1] sm:text-sm">
                {hud.roomName}
              </div>
              <div className="font-mono-num mt-1 flex items-center justify-between text-[10px] text-[#e8b4b8]">
                <span>{hud.roomCleared ? '懸賞目標已討伐' : `剩餘敵群：${hud.enemiesRemaining}`}</span>
                <span>{formatRunTime(hud.runTimeSec)}</span>
              </div>
            </div>
          )}

          {/* BOSS TOP-LEFT: Minimalist Gold-Hairline Mode Badges & Echo Summary */}
          {hud.roomType === 'boss' && (
            <div className="flex flex-wrap items-center gap-1.5 border border-[#e2b254]/35 bg-[#110c0e]/85 px-2.5 py-1.5 text-[10px] text-[#e8d5b3]">
              <span className="font-display font-bold text-[#f5d48a]">{hud.roomName}</span>
              {hud.namelessMode && (
                <span className="border border-[#c07cff]/60 px-1 text-[9px] text-[#e2c2ff]">無名模式</span>
              )}
              {hud.dailySeedLabel && (
                <span className="border border-[#f5b841]/60 px-1 text-[9px] text-[#ffe19c]">每日挑戰</span>
              )}
            </div>
          )}

          {/* SHOP TOP-LEFT: Warm Walnut & Brass Peaceful Bazaar Plaque */}
          {hud.roomType === 'shop' && (
            <div className="rounded-lg border border-[#e5b454]/55 bg-[#231810]/94 px-3 py-2 shadow-[0_6px_22px_rgba(0,0,0,0.45)]">
              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#f0b849]">
                <span>{t.shopSafeLabel} · {layerName}</span>
              </div>
              <div className="font-display mt-0.5 text-xs font-bold text-[#fff3dd] sm:text-sm">
                {hud.roomName}
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[10px] text-[#d9c4a3]">
                <span>{t.hpLabel}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#38271a]">
                  <div className="h-full rounded-full bg-[#d9534f]" style={{ width: `${hpPct}%` }} />
                </div>
                <span className="font-mono-num text-[#fce7c3]">{hud.hp}/{hud.maxHp}</span>
              </div>
            </div>
          )}

          {/* REST TOP-LEFT: Soft Rounded Slate-and-Ember Sanctuary Card */}
          {hud.roomType === 'rest' && (
            <div className="rounded-2xl border border-[#9ec4d6]/35 bg-[#161b24]/92 px-3.5 py-2 shadow-lg">
              <div className="text-[10px] font-semibold tracking-wider text-[#9ec4d6]">
                {t.restSafeLabel} · {layerName}
              </div>
              <div className="font-display mt-0.5 text-xs font-bold text-[#f7efe4] sm:text-sm">
                {hud.roomName}
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[10px] text-[#c4d3e0]">
                <EmberCoinIcon size={12} className="text-[#f5b841]" />
                <span className="font-mono-num font-bold text-[#f5b841]">{hud.embers}</span>
                <span className="opacity-40">|</span>
                <span className="font-mono-num">{formatRunTime(hud.runTimeSec)}</span>
              </div>
            </div>
          )}

          {/* EVENT TOP-LEFT: Double-Line Occult Grimoire Status Plate */}
          {hud.roomType === 'event' && (
            <div className="border border-[#d8b36a]/55 bg-[#170f26]/94 p-0.5 shadow-lg">
              <div className="border border-[#c07cff]/35 px-3 py-1.5">
                <div className="text-[10px] tracking-[0.18em] text-[#d8b36a]">
                  {t.eventRealmLabel} · {layerName}
                </div>
                <div className="font-display mt-0.5 text-xs font-bold text-[#f5ebff] sm:text-sm">
                  {hud.roomName}
                </div>
                <div className="font-mono-num mt-1 flex items-center gap-2.5 text-[10px] text-[#cbb6e6]">
                  <span className="text-[#ff8f99]">{t.hpLabel} {hud.hp}/{hud.maxHp}</span>
                  <span className="text-[#f5c663]">{t.embersLabel} {hud.embers}</span>
                </div>
              </div>
            </div>
          )}

          {/* ECHO RESONANCE SOCKETS + AUTO-AWAKENING PROGRESS BAR — Shown in Combat, Elite, and Boss */}
          {!profile.isPeacefulRoom && (() => {
            const awakenPct = Math.round(Math.max(0, Math.min(1, hud.echoAwakenProgress)) * 100);
            const isAtEchoCap = hud.activeEchoes.length >= hud.maxEchoes;
            const tutHighlightEcho = Boolean(hud.tutorialProgress && !hud.tutorialProgress.completed && hud.tutorialProgress.stepIndex === 3);
            return (
              <div
                data-testid="echo-awaken-bar"
                className={`flex flex-col gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 ${
                  tutHighlightEcho
                    ? 'ring-2 ring-[#7ce2ff] shadow-[0_0_18px_rgba(86,194,232,0.55)] animate-pulse'
                    : ''
                } ${
                  hud.roomType === 'elite'
                    ? 'clip-tactical-sm border border-[#e83b48]/45 bg-[#1e0b10]/90'
                    : hud.roomType === 'boss'
                      ? 'border border-[#e2b254]/30 bg-[#120d0f]/82'
                      : 'clip-tactical-sm border border-[#56c2e8]/30 bg-[#110e17]/88'
                }`}
              >
                <div className="flex items-center gap-1.5 sm:gap-2.5">
                  <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                    {Array.from({ length: hud.maxEchoes }).map((_, idx) => {
                      const echo = hud.activeEchoes[idx];
                      const radius = 10;
                      const circ = 2 * Math.PI * radius;
                      const dashOffset = echo ? circ * (1 - echo.progress) : circ;
                      const strokeColor = echo
                        ? echo.isStolen
                          ? '#e84855'
                          : '#56c2e8'
                        : '#3a3242';
                      return (
                        <div
                          key={idx}
                          className="relative flex h-5 w-5 items-center justify-center sm:h-7 sm:w-7"
                          title={echo ? `殘影剩餘 ${echo.remainingSec.toFixed(1)} 秒` : '空殘影槽（自動覺醒鑄成）'}
                        >
                          <svg width="20" height="20" viewBox="0 0 26 26" className="-rotate-90 sm:h-7 sm:w-7">
                            <circle
                              cx="13"
                              cy="13"
                              r={radius}
                              fill={echo ? 'rgba(86,194,232,0.14)' : 'rgba(20,16,24,0.8)'}
                              stroke="#2d2635"
                              strokeWidth="2.4"
                            />
                            {echo && (
                              <circle
                                cx="13"
                                cy="13"
                                r={radius}
                                fill="none"
                                stroke={strokeColor}
                                strokeWidth="2.4"
                                strokeDasharray={circ}
                                strokeDashoffset={dashOffset}
                                strokeLinecap="round"
                              />
                            )}
                          </svg>
                          <span className="font-mono-num absolute text-[8px] font-bold text-[#e2f5ff] sm:text-[10px]">
                            {echo ? Math.ceil(echo.remainingSec) : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="min-w-0 flex-1 text-[10px] sm:text-[11px]">
                    <div className="whitespace-nowrap font-semibold text-[#d7e8f0]">
                      {t.echoCountLabel} {hud.activeEchoes.length}/{hud.maxEchoes}
                    </div>
                    <div
                      className={`whitespace-nowrap text-[9px] sm:text-[10px] ${
                        hud.inResonance
                          ? 'font-bold text-[#56c2e8]'
                          : isAtEchoCap
                            ? 'font-semibold text-[#f5b841]'
                            : 'text-[#9bd8f0]'
                      }`}
                    >
                      {hud.inResonance
                        ? t.echoResonanceActive
                        : isAtEchoCap
                          ? touchControlsActive
                            ? t.echoAtCapTouch
                            : t.echoAtCapKey.replace('{key}', keyDet)
                          : hud.echoAwakenActive
                            ? t.echoAwakeningPct.replace('{pct}', String(awakenPct))
                            : t.echoStandby}
                    </div>
                  </div>
                  {hud.comboCount >= 3 && (
                    <div className="ml-1 border-l border-[#d49b4b]/30 pl-2 text-right">
                      <div className="font-mono-num text-xs font-bold text-[#f4b36c] sm:text-sm">
                        {hud.comboCount} {t.comboSuffix}
                      </div>
                    </div>
                  )}
                </div>

                {/* 自動覺醒蓄能進度條 */}
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden bg-[#1e1a28]">
                    <div
                      className={`h-full transition-all duration-100 ${
                        isAtEchoCap
                          ? 'bg-[#f5b841]'
                          : 'bg-gradient-to-r from-[#2e8fb8] via-[#56c2e8] to-[#a6f0ff]'
                      }`}
                      style={{ width: `${isAtEchoCap ? 100 : awakenPct}%` }}
                    />
                  </div>
                  <span className="font-mono-num min-w-[34px] text-right text-[9px] text-[#9bd8f0]">
                    {isAtEchoCap
                      ? t.echoCapShort
                      : hud.echoAwakenActive
                        ? `${hud.echoAwakenRemainingSec.toFixed(1)}s`
                        : t.echoStandbyShort}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Faceless Mimic Passive Badge (Combat / Elite / Boss) */}
          {!profile.isPeacefulRoom && hud.characterId === 'faceless' && (
            <div className="flex items-center gap-2 border border-[#e066ff]/45 bg-[#1d1126]/88 px-2.5 py-1 text-[10px] text-[#f4ccff] sm:text-[11px]">
              <span className="h-2 w-2 bg-[#e066ff]" />
              <span>
                無面擬態：{hud.copiedEnemyName ? `${hud.copiedEnemyName}（已複製）` : `按 ${keySkill1} 或擊殺複製`}
              </span>
            </div>
          )}

          {/* Progressive Non-Blocking Tutorial Hint Card (Combat Desktop only) */}
          {tutorialHint && !touchControlsActive && (
            <div
              data-testid="tutorial-hint-card"
              className="pointer-events-auto flex max-w-[290px] items-start justify-between gap-2 border border-[#56c2e8]/45 bg-[#101822]/90 px-3 py-2 text-[11px] text-[#d6effa] shadow-lg"
            >
              <div>
                <div className="font-bold text-[#7ad9fa]">{tutorialHint.step}</div>
                <p className="mt-0.5 leading-snug text-[#c6dce6]">{tutorialHint.body}</p>
              </div>
              <button
                type="button"
                tabIndex={-1}
                aria-label="關閉教學提示"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setTutorialDismissed(true);
                }}
                className="mt-0.5 shrink-0 text-[#86a9ba] hover:text-white"
              >
                <CloseIcon size={12} />
              </button>
            </div>
          )}

          {/* Mobile Compact Vitality + Soulfire + Element Strip (Combat / Elite / Boss only) */}
          {touchControlsActive && !profile.isPeacefulRoom && (
            <div
              className={`pointer-events-auto w-[192px] border p-2 sm:w-[212px] ${
                hud.roomType === 'elite'
                  ? 'border-[#e83b48]/55 bg-[#200a0f]/92'
                  : profile.layerTheme === 'glacier'
                    ? 'clip-crystal border-[#58d5f7]/55 bg-[#091824]/92'
                    : profile.layerTheme === 'void'
                      ? 'clip-void-rift border-[#c27dff]/55 bg-[#12081e]/92'
                      : 'border-[#d49b4b]/35 bg-[#110d15]/90'
              }`}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-[#f3e4d0]">{charInfo.name}</span>
                <span className={`font-mono-num ${lowHpDanger ? 'font-bold text-[#ff6b76]' : 'text-[#f3e4d0]'}`}>
                  {hud.hp}/{hud.maxHp}
                  {hud.shield > 0 ? ` +${hud.shield}` : ''}
                </span>
              </div>
              <div className="relative mt-1 h-2 w-full overflow-hidden bg-[#251b26]">
                <div className="absolute inset-y-0 left-0 bg-[#f6d9b8] transition-all duration-300" style={{ width: `${ghostHpPct}%` }} />
                <div className="absolute inset-y-0 left-0 bg-[#cf3d38]" style={{ width: `${hpPct}%` }} />
                {shieldPct > 0 && (
                  <div className="absolute inset-y-0 left-0 bg-[#56c2e8]/60" style={{ width: `${shieldPct}%` }} />
                )}
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-[9px] text-[#b4a38d]">{t.soulfireLabel}</span>
                <div className="h-1.5 flex-1 overflow-hidden bg-[#1e1b29]">
                  <div className="h-full bg-[#e87a35]" style={{ width: `${sfPct}%` }} />
                </div>
                <span className="font-mono-num text-[9px] text-[#e8a968]">{hud.soulfire}</span>
              </div>
              <div
                className={`mt-1.5 grid grid-cols-3 gap-1 ${
                  hud.tutorialProgress && !hud.tutorialProgress.completed && hud.tutorialProgress.stepIndex === 2 && hud.tutorialProgress.elementSwitches < 1
                    ? 'ring-2 ring-[#7ce2ff] shadow-[0_0_14px_rgba(86,194,232,0.55)] animate-pulse'
                    : ''
                }`}
              >
                {(['ember', 'frost', 'void'] as ElementType[]).map((el) => {
                  const active = hud.element === el;
                  const accent = el === 'ember' ? '#e87a35' : el === 'frost' ? '#56c2e8' : '#b76cff';
                  return (
                    <button
                      key={el}
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onElementSwitch(el);
                      }}
                      className={`flex items-center justify-center gap-0.5 border py-0.5 text-[10px] font-semibold ${
                        active ? 'bg-[#231929] text-white' : 'border-[#d49b4b]/20 bg-[#15111b] text-[#9c8c78]'
                      }`}
                      style={active ? { borderColor: accent } : undefined}
                    >
                      <ElementGlyph element={el} size={10} />
                      <span>{getLocalizedElement(el, settings.locale)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* -------------------------------------------------------------------
            TOP-CENTER HERO CENTERPIECE (Desktop md+, radically distinct per room!)
           ------------------------------------------------------------------- */}

        {/* COMBAT ENVIRONMENTAL HAZARD CENTERPIECE (Shown in combat rooms with active terrain hazard!) */}
        {hud.roomType === 'combat' && hazardDetail && (
          <div
            data-testid="hazard-tactical-plaque"
            className={`hidden items-center gap-2.5 border px-4 py-2 shadow-lg md:flex ${
              profile.layerTheme === 'glacier'
                ? 'clip-crystal backdrop-blur-md'
                : profile.layerTheme === 'void'
                  ? 'clip-void-rift'
                  : 'clip-tactical-sm'
            }`}
            style={{
              backgroundColor: hazardDetail.bgHex,
              borderColor: `${hazardDetail.accentHex}85`,
            }}
          >
            <HazardCrestIcon size={20} color={hazardDetail.accentHex} />
            <div>
              <div
                className="text-[10px] font-bold tracking-[0.2em]"
                style={{ color: hazardDetail.accentHex }}
              >
                環境異變 · {hazardDetail.title}
              </div>
              <div className="text-[11px] text-[#edf4fa]">{hazardDetail.effect}</div>
            </div>
          </div>
        )}

        {/* ELITE CENTERPIECE: Crimson & Gilded-Gold Bounty Hunter Plate */}
        {hud.roomType === 'elite' && (
          <div
            data-testid="elite-bounty-plate"
            className="clip-jagged hidden w-full max-w-lg flex-col border-2 border-[#e83b48] bg-[#21080d]/95 px-5 py-2.5 shadow-[0_0_32px_rgba(232,59,72,0.32)] md:flex"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <EliteBountyCrest size={30} />
                <div>
                  <div className="text-[10px] font-bold tracking-[0.24em] text-[#f5c04e]">
                    菁英獵殺令 · 必落稀有或史詩遺物
                  </div>
                  <div className="font-display text-base font-bold tracking-wider text-[#fff2f3]">
                    {hud.bossBar ? hud.bossBar.name : hud.roomCleared ? '菁英目標已肅清' : hud.roomName}
                  </div>
                </div>
              </div>
              {hud.bossBar && (
                <div className="text-right">
                  <div className="font-mono-num text-sm font-bold text-[#ff9da4]">
                    {hud.bossBar.hp} / {hud.bossBar.maxHp}
                  </div>
                  {hud.bossBar.maxShield > 0 && (
                    <div className="font-mono-num text-[10px] text-[#7be0ff]">
                      護盾 {hud.bossBar.shield}
                    </div>
                  )}
                </div>
              )}
            </div>
            {hud.bossBar && (
              <>
                <div className="relative mt-2 h-3 w-full overflow-hidden border border-[#f5c04e]/45 bg-[#120407]">
                  <div
                    className="h-full bg-gradient-to-r from-[#a81924] via-[#e83b48] to-[#ff725c] transition-all duration-150"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100))}%`,
                    }}
                  />
                  <div className="absolute inset-y-0 left-1/4 w-[1px] bg-black/55" />
                  <div className="absolute inset-y-0 left-1/2 w-[1px] bg-black/55" />
                  <div className="absolute inset-y-0 left-3/4 w-[1px] bg-black/55" />
                </div>
                {hud.bossBar.maxShield > 0 && (
                  <div className="mt-1 h-1.5 w-full overflow-hidden bg-[#17212b]">
                    <div
                      className="h-full bg-[#56c2e8] transition-all duration-150"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.bossBar.shield / hud.bossBar.maxShield) * 100))}%`,
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* BOSS CENTERPIECE: 3 Sovereign Cathedral Boss Bars (B1 Molten / B2 Glacial / B3 Nameless Eclipse) */}
        {hud.roomType === 'boss' && (
          <div
            data-testid="boss-cathedral-bar"
            data-boss-theme={profile.bossTheme}
            className="hidden w-full max-w-2xl flex-col items-center px-3 md:flex"
          >
            <div className="flex w-full items-center justify-center gap-3">
              <div
                className="h-[1px] flex-1"
                style={{
                  background: `linear-gradient(to right, transparent, ${profile.accentHex}bf)`,
                }}
              />
              {profile.bossTheme === 'frozen_bell' ? (
                <FrostBellCrest size={36} />
              ) : profile.bossTheme === 'nameless_eclipse' ? (
                <VoidEclipseBossCrest size={38} />
              ) : (
                <BossCathedralCrest size={34} />
              )}
              <div className="text-center">
                <div className="font-display text-lg font-bold tracking-[0.2em] text-[#fff6e6]">
                  {hud.bossBar ? hud.bossBar.name : hud.roomName}
                </div>
                <div
                  className="text-[10px] tracking-[0.26em]"
                  style={{ color: profile.accentHex }}
                >
                  {hud.bossBar ? `首領階段 ${hud.bossBar.phase} / 3 · ${bossEpithet}` : bossEpithet}
                </div>
              </div>
              {profile.bossTheme === 'frozen_bell' ? (
                <FrostBellCrest size={36} />
              ) : profile.bossTheme === 'nameless_eclipse' ? (
                <VoidEclipseBossCrest size={38} />
              ) : (
                <BossCathedralCrest size={34} />
              )}
              <div
                className="h-[1px] flex-1"
                style={{
                  background: `linear-gradient(to left, transparent, ${profile.accentHex}bf)`,
                }}
              />
            </div>

            {hud.bossBar && (
              <div
                className={`mt-2 w-full border p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.75)] ${
                  profile.bossTheme === 'frozen_bell'
                    ? 'clip-crystal backdrop-blur-md'
                    : profile.bossTheme === 'nameless_eclipse'
                      ? 'ring-1 ring-[#c68cff]/45'
                      : ''
                }`}
                style={{
                  borderColor: `${profile.accentHex}99`,
                  backgroundColor: profile.surfaceBg,
                }}
              >
                <div className="relative h-3.5 w-full overflow-hidden bg-[#19121a]">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100))}%`,
                      background:
                        profile.bossTheme === 'frozen_bell'
                          ? 'linear-gradient(90deg, #165e8a 0%, #3ab8e8 55%, #b5f3ff 100%)'
                          : profile.bossTheme === 'nameless_eclipse'
                            ? 'linear-gradient(90deg, #4b1d7a 0%, #9b4de0 55%, #f0c975 100%)'
                            : 'linear-gradient(90deg, #7d181e 0%, #c93338 55%, #e86b42 100%)',
                    }}
                  />
                  {/* 3-Phase Threshold Markers */}
                  <div
                    className="absolute inset-y-0 left-1/3 w-[2px]"
                    style={{ backgroundColor: profile.secondaryHex }}
                  />
                  <div
                    className="absolute inset-y-0 left-2/3 w-[2px]"
                    style={{ backgroundColor: profile.secondaryHex }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between px-1 text-[10px]">
                  <span className="font-display tracking-widest" style={{ color: profile.accentHex }}>
                    階段 I · II · III
                  </span>
                  <span className="font-mono-num font-bold text-[#f7f0e4]">
                    {hud.bossBar.hp} / {hud.bossBar.maxHp}
                  </span>
                </div>
                {hud.bossBar.maxShield > 0 && (
                  <div className="mt-1 h-1.5 w-full overflow-hidden bg-[#17212b]">
                    <div
                      className="h-full bg-[#56c2e8] transition-all duration-150"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.bossBar.shield / hud.bossBar.maxShield) * 100))}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* SHOP CENTERPIECE: Hanging Brass Lantern Bazaar Signboard + Large Ember Vault */}
        {hud.roomType === 'shop' && (
          <div
            data-testid="shop-bazaar-banner"
            className="pointer-events-auto hidden w-full max-w-xl items-center justify-between gap-4 rounded-xl border-2 border-[#e5b454]/75 bg-[#23180f]/95 px-5 py-2.5 shadow-[0_10px_32px_rgba(0,0,0,0.65)] md:flex"
          >
            <div className="flex items-center gap-3">
              <ShopLanternCrest size={34} />
              <div>
                <div className="text-[10px] font-bold tracking-[0.22em] text-[#e5b454]">
                  老灰的爐邊商鋪 · 自由交易
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-xs text-[#d6be9a]">餘燼金庫</span>
                  <span className="font-mono-num flex items-center gap-1 text-xl font-bold text-[#ffd670]">
                    <EmberCoinIcon size={17} className="text-[#f5b841]" />
                    {hud.embers}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              data-testid="room-primary-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onContextInteract();
              }}
              className="shrink-0 rounded-lg border border-[#ffd780] bg-gradient-to-b from-[#c98827] to-[#9b6114] px-4 py-2 text-xs font-bold tracking-wider text-[#fffaf0] shadow-md transition-all hover:from-[#de9b33] hover:to-[#b37018]"
            >
              開啟老灰貨櫃
            </button>
          </div>
        )}

        {/* REST CENTERPIECE: Soft Curved Hearth Sanctuary Plaque */}
        {hud.roomType === 'rest' && (
          <div
            data-testid="rest-sanctuary-banner"
            className="pointer-events-auto hidden w-full max-w-xl items-center justify-between gap-4 rounded-3xl border border-[#f08b49]/55 bg-[#161c26]/92 px-6 py-2.5 shadow-[0_10px_32px_rgba(0,0,0,0.55)] md:flex"
          >
            <div className="flex items-center gap-3">
              <RestHearthCrest size={34} />
              <div>
                <div className="text-[10px] font-semibold tracking-[0.2em] text-[#f09a54]">
                  餘燼營火庇護所 · 戰前整備
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#e5eef5]">
                  <span>
                    療傷預覽 <strong className="font-mono-num text-[#ffd699]">{hud.hp} → {healPreviewHp}</strong>
                  </span>
                  <span className="opacity-35">·</span>
                  <span>
                    兵器 <strong style={{ color: getRarityColor(hud.weapon.tier) }}>{weaponInfo.name}</strong>
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              data-testid="room-primary-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onContextInteract();
              }}
              className="shrink-0 rounded-full border border-[#ffbe85] bg-gradient-to-r from-[#cc5f25] to-[#e07d38] px-4 py-2 text-xs font-bold tracking-wider text-white shadow-md transition-all hover:brightness-110"
            >
              圍坐營火休整
            </button>
          </div>
        )}

        {/* EVENT CENTERPIECE: Occult Double-Bordered Astrolabe Oracle Plaque */}
        {hud.roomType === 'event' && (
          <div
            data-testid="event-oracle-banner"
            className="pointer-events-auto hidden w-full max-w-xl border border-[#d8b36a]/75 bg-[#160e26]/95 p-1 shadow-[0_10px_34px_rgba(72,24,132,0.45)] md:block"
          >
            <div className="flex items-center justify-between gap-4 border border-[#c07cff]/45 px-5 py-2">
              <div className="flex items-center gap-3">
                <EventAstrolabeCrest size={36} />
                <div>
                  <div className="text-[10px] font-semibold tracking-[0.24em] text-[#e0bd72]">
                    深淵異象 · 命運祭壇
                  </div>
                  <div className="font-display mt-0.5 text-sm font-bold text-[#f6ebff]">
                    {hud.roomName}
                  </div>
                  <div className="text-[11px] text-[#baa4d9]">
                    每一次凝視，皆須以血肉、餘燼或回聲作答
                  </div>
                </div>
              </div>
              <button
                type="button"
                tabIndex={-1}
                data-testid="room-primary-action-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onContextInteract();
                }}
                className="shrink-0 border border-[#e0bd72] bg-[#361c5c] px-4 py-2 text-xs font-bold tracking-wider text-[#fff2d6] transition-colors hover:bg-[#49277a]"
              >
                凝視祭壇抉擇
              </button>
            </div>
          </div>
        )}

        {/* -------------------------------------------------------------------
            TOP-RIGHT ZONE: Utility Controls + Room-Styled Minimap
           ------------------------------------------------------------------- */}
        <div className="flex shrink-0 flex-col items-end gap-1.5 sm:gap-2">
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
            {!profile.isPeacefulRoom && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="toggle-lockon-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleLockOn();
                }}
                title={`鎖定最近敵人 [${keyLock}]`}
                aria-label="鎖定目標"
                className={`flex h-7 w-7 items-center justify-center border transition-colors sm:h-8 sm:w-8 ${
                  hud.lockedEnemyName
                    ? 'border-[#f5b841] bg-[#2c2112]/95 text-[#ffe191]'
                    : utilBtnClass
                }`}
              >
                <LockOnIcon size={14} />
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-testid="toggle-touch-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleTouchControls();
              }}
              title="切換觸控搖桿與按鍵"
              aria-label="切換觸控搖桿"
              className={`flex h-7 w-7 items-center justify-center border transition-colors sm:h-8 sm:w-8 ${
                touchControlsActive
                  ? 'border-[#56c2e8] bg-[#152533]/92 text-[#8ae1ff]'
                  : utilBtnClass
              }`}
            >
              <TouchPadIcon size={14} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              title="靜音 [M]"
              aria-label="靜音"
              className={`flex h-7 w-7 items-center justify-center border transition-colors sm:h-8 sm:w-8 ${utilBtnClass}`}
            >
              <VolumeIcon size={14} muted={settings.muted} />
            </button>
            {!hud.tutorialProgress && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="open-map-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenNodeMap();
                }}
                title="深淵三層地圖 [Tab / 點擊小地圖]"
                aria-label="深淵地圖"
                className={`flex h-7 items-center gap-1 border px-1.5 text-[11px] font-semibold transition-colors sm:h-8 sm:px-2 ${utilBtnClass}`}
              >
                <MapIcon size={13} />
                <span className="hidden sm:inline">{t.mapBtn}</span>
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenBuild();
              }}
              title={`${t.buildBtn} [B]`}
              aria-label={t.buildBtn}
              className={`hidden h-8 items-center border px-2 text-[11px] font-semibold transition-colors sm:flex ${utilBtnClass}`}
            >
              {t.buildBtn}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              title="Esc"
              aria-label={t.pauseTitle}
              className={`flex h-7 w-7 items-center justify-center border transition-colors sm:h-8 sm:w-8 ${utilBtnClass}`}
            >
              <PauseIcon size={14} />
            </button>
          </div>

          {/* Clickable Minimap — Morphed Shape & Palette per Room Type (Hidden in Boss & mobile tutorial for clean stage) */}
          {profile.showMinimap && !(hud.tutorialProgress && touchControlsActive) && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="live-minimap"
              onClick={(e) => {
                e.currentTarget.blur();
                if (!hud.tutorialProgress) onOpenNodeMap();
              }}
              title={hud.tutorialProgress ? displayRoomName : t.mapBtn}
              className={`pointer-events-auto group flex flex-col items-center border p-1.5 transition-colors ${
                hud.tutorialProgress ? 'cursor-default' : ''
              } ${
                hud.roomType === 'rest'
                  ? 'rounded-2xl border-[#9ec4d6]/40 bg-[#151b24]/90 hover:border-[#f08b49]'
                  : hud.roomType === 'shop'
                    ? 'rounded-xl border-[#e5b454]/55 bg-[#23180f]/92 hover:border-[#ffd780]'
                    : hud.roomType === 'elite'
                      ? 'clip-tactical-sm border-[#e83b48]/65 bg-[#200a0f]/92 hover:border-[#f5c04e]'
                      : hud.roomType === 'event'
                        ? 'border-[#d8b36a]/60 bg-[#170f26]/92 hover:border-[#c07cff]'
                        : 'clip-tactical-sm border-[#d49b4b]/40 bg-[#100c14]/90 hover:border-[#56c2e8]'
              }`}
            >
              <div className="mb-1 flex w-full items-center justify-between px-0.5 text-[9px]">
                <span className="font-mono-num" style={{ color: hud.tutorialProgress ? '#7ce2ff' : profile.secondaryHex }}>
                  {hud.tutorialProgress
                    ? `${Math.min(hud.tutorialProgress.stepIndex + 1, TUTORIAL_STEPS.length)}/${TUTORIAL_STEPS.length}`
                    : mapProgressText}
                </span>
                {!hud.tutorialProgress && (
                  <span className="text-[#8ad9f5] group-hover:underline">{t.fullMapBtn}</span>
                )}
              </div>
              <svg
                width="86"
                height="86"
                viewBox="-1.15 -1.15 2.3 2.3"
                className={`block h-[72px] w-[72px] sm:h-[88px] sm:w-[88px] ${
                  hud.roomType === 'rest' ? 'rounded-full' : ''
                }`}
              >
                {hud.roomType === 'rest' ? (
                  <circle
                    cx="0"
                    cy="0"
                    r="1.02"
                    fill="#161f2b"
                    stroke="#9ec4d6"
                    strokeOpacity="0.5"
                    strokeWidth="0.06"
                  />
                ) : (
                  <rect
                    x="-1"
                    y="-1"
                    width="2"
                    height="2"
                    rx={hud.roomType === 'shop' ? '0.18' : '0'}
                    fill={
                      hud.roomType === 'shop'
                        ? '#2b1e14'
                        : hud.roomType === 'elite'
                          ? '#260d12'
                          : hud.roomType === 'event'
                            ? '#1d1230'
                            : '#17121d'
                    }
                    stroke={profile.accentHex}
                    strokeOpacity="0.55"
                    strokeWidth="0.06"
                  />
                )}
                <line x1="-1" y1="0" x2="1" y2="0" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="0.03" />
                <line x1="0" y1="-1" x2="0" y2="1" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="0.03" />

                {hud.minimapEntities.map((ent, idx) => {
                  if (ent.kind === 'portal') {
                    return (
                      <rect
                        key={`p-${idx}`}
                        x={ent.x - 0.18}
                        y={ent.z - 0.08}
                        width="0.36"
                        height="0.16"
                        fill="#56c2e8"
                      />
                    );
                  }
                  if (ent.kind === 'echo') {
                    return (
                      <g key={`ec-${idx}`}>
                        <circle
                          cx={ent.x}
                          cy={ent.z}
                          r="0.28"
                          fill="rgba(86,194,232,0.12)"
                          stroke="#56c2e8"
                          strokeOpacity="0.45"
                          strokeWidth="0.025"
                        />
                        <circle cx={ent.x} cy={ent.z} r="0.09" fill="#38d6ff" />
                      </g>
                    );
                  }
                  return (
                    <circle
                      key={`en-${idx}`}
                      cx={ent.x}
                      cy={ent.z}
                      r={ent.kind === 'boss' ? 0.15 : 0.085}
                      fill={ent.kind === 'boss' ? '#f5b841' : '#e84855'}
                    />
                  );
                })}

                <circle
                  cx={Math.max(-0.95, Math.min(0.95, hud.playerNormX))}
                  cy={Math.max(-0.95, Math.min(0.95, hud.playerNormZ))}
                  r="0.11"
                  fill="#f8ecd9"
                  stroke={profile.accentHex}
                  strokeWidth="0.05"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          4. MOBILE COMPACT ROOM CENTER STRIP (< md)
             Ensures every room's distinctive focal UI also shines on 390px mobile!
         ===================================================================== */}
      {hud.roomType === 'elite' && hud.bossBar && (
        <div className="mx-2.5 mt-1.5 flex flex-col border border-[#e83b48] bg-[#21080d]/95 px-3 py-1.5 md:hidden">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-display font-bold text-[#ffd6da]">
              菁英獵殺 · {hud.bossBar.name}
            </span>
            <span className="font-mono-num text-[10px] text-[#f5c04e]">
              {hud.bossBar.hp}/{hud.bossBar.maxHp}
            </span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden bg-[#120407]">
            <div
              className="h-full bg-[#e83b48]"
              style={{ width: `${Math.max(0, Math.min(100, (hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {hud.roomType === 'boss' && hud.bossBar && (
        <div className="mx-2.5 mt-1.5 flex flex-col border-y border-[#e2b254]/70 bg-[#0f090a]/94 px-3 py-1.5 md:hidden">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-display font-bold text-[#fff0cf]">
              首領 P{hud.bossBar.phase} · {hud.bossBar.name}
            </span>
            <span className="font-mono-num text-[10px] text-[#e2b254]">
              {hud.bossBar.hp}/{hud.bossBar.maxHp}
            </span>
          </div>
          <div className="relative mt-1 h-2.5 w-full overflow-hidden bg-[#211518]">
            <div
              className="h-full bg-[#c93338]"
              style={{ width: `${Math.max(0, Math.min(100, (hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100))}%` }}
            />
            <div className="absolute inset-y-0 left-1/3 w-[1.5px] bg-[#f5d48a]" />
            <div className="absolute inset-y-0 left-2/3 w-[1.5px] bg-[#f5d48a]" />
          </div>
        </div>
      )}

      {profile.isPeacefulRoom && (
        <div className="pointer-events-auto mx-2.5 mt-2 flex items-center justify-between gap-2 px-3 py-2 md:hidden"
          style={{
            backgroundColor: profile.surfaceBg,
            border: `1px solid ${profile.accentHex}88`,
            borderRadius: hud.roomType === 'rest' ? '18px' : hud.roomType === 'shop' ? '10px' : '2px',
          }}
        >
          <div className="min-w-0">
            <div className="truncate text-[10px] font-bold tracking-wider" style={{ color: profile.secondaryHex }}>
              {profile.badgeTitle}
            </div>
            <div className="truncate text-xs text-[#f5ece0]">
              {hud.roomType === 'shop'
                ? `餘燼金庫：${hud.embers}`
                : hud.roomType === 'rest'
                  ? `療傷可至 ${healPreviewHp}/${hud.maxHp}`
                  : hud.roomName}
            </div>
          </div>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onContextInteract();
            }}
            className="shrink-0 px-3 py-1.5 text-[11px] font-bold text-white"
            style={{
              backgroundColor: profile.accentHex,
              borderRadius: hud.roomType === 'rest' ? '999px' : hud.roomType === 'shop' ? '6px' : '2px',
            }}
          >
            {profile.primaryActionLabel}
          </button>
        </div>
      )}

      {/* =====================================================================
          5. CENTER-BOTTOM: Voice Subtitles + Contextual World Interact Button
         ===================================================================== */}
      <div
        className={`fixed inset-x-0 flex flex-col items-center gap-2 px-4 ${
          touchControlsActive
            ? 'bottom-60 sm:bottom-52'
            : hud.roomType === 'boss'
              ? 'bottom-28'
              : 'bottom-28'
        }`}
      >
        {hud.voiceSubtitle && (
          <div className="max-w-[92vw] border border-[#d49b4b]/35 bg-[#100c14]/92 px-3.5 py-2 text-center text-xs text-[#f0dec8] sm:max-w-lg sm:px-4">
            <span className="mr-2 font-bold text-[#e87a35]">{hud.voiceSubtitle.speaker}：</span>
            <span>「{hud.voiceSubtitle.text}」</span>
          </div>
        )}

        {hud.activePrompt && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onContextInteract();
            }}
            className={`pointer-events-auto flex items-center gap-2 border px-4 py-2 text-xs font-bold tracking-wider transition-all ${
              hud.roomType === 'shop'
                ? 'rounded-lg border-[#f5c663] bg-[#2a1c11]/95 text-[#ffebc2] hover:bg-[#3a2718]'
                : hud.roomType === 'rest'
                  ? 'rounded-full border-[#f09a54] bg-[#1a222e]/95 text-[#ffe6cf] hover:bg-[#243040]'
                  : hud.roomType === 'event'
                    ? 'border-[#d8b36a] bg-[#24143c]/95 text-[#f6e8ff] hover:bg-[#331d54]'
                    : 'border-[#56c2e8] bg-[#121a24]/95 text-[#e3f7ff] shadow-[0_0_20px_rgba(86,194,232,0.28)] hover:bg-[#192836]'
            }`}
          >
            <PortalIcon size={15} className="text-current" />
            <span>{hud.activePrompt}</span>
          </button>
        )}
      </div>

      {/* =====================================================================
          6. DESKTOP BOTTOM BAR — RADICALLY DIFFERENT PER ROOM PARADIGM
         ===================================================================== */}
      {!touchControlsActive && (
        <>
          {/* === A. PEACEFUL SHOP BOTTOM STRIP: Brass Merchant Inventory & Build Showcase === */}
          {hud.roomType === 'shop' && (
            <div className="fixed inset-x-0 bottom-4 flex justify-center px-6">
              <div className="pointer-events-auto flex w-full max-w-4xl items-center justify-between gap-4 rounded-xl border border-[#e5b454]/55 bg-[#20160e]/94 px-5 py-3 shadow-[0_8px_28px_rgba(0,0,0,0.65)]">
                <div className="flex items-center gap-4">
                  <div>
                    <div className="text-[10px] font-bold tracking-widest text-[#e5b454]">行者行囊</div>
                    <div className="font-display text-sm font-bold text-[#fff1d6]">
                      {charInfo.name} · {weaponInfo.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#cbb696]">
                      <span style={{ color: getRarityColor(hud.weapon.tier) }}>
                        {getRarityLabel(hud.weapon.tier)}
                      </span>
                      {' · '}
                      <span>{getLocalizedElement(hud.weapon.element, settings.locale)}</span>
                      {' · '}
                      <span className="font-mono-num">詞條 {hud.weapon.affixes.length}</span>
                    </div>
                  </div>
                  <div className="h-9 w-[1px] bg-[#e5b454]/25" />
                  <div>
                    <div className="text-[10px] text-[#cbb696]">已持有遺物 ({hud.relics.length})</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {hud.relics.length === 0 ? (
                        <span className="text-[11px] text-[#8f7b62]">尚無遺物，可向老灰選購</span>
                      ) : (
                        hud.relics.slice(-6).map((rid, idx) => {
                          const r = RELIC_MAP[rid];
                          if (!r) return null;
                          return (
                            <span
                              key={`${rid}-${idx}`}
                              className="rounded border bg-[#2d1f14] px-2 py-0.5 text-[10px] text-[#f9e8c8]"
                              style={{ borderColor: getRarityColor(r.rarity) }}
                            >
                              {r.name}
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenNodeMap();
                  }}
                  className="shrink-0 rounded-lg border border-[#e5b454]/50 bg-[#2f2115] px-4 py-2 text-xs font-semibold text-[#f8dfb0] transition-colors hover:border-[#ffd780] hover:bg-[#3f2c1b]"
                >
                  啟程前往下一站
                </button>
              </div>
            </div>
          )}

          {/* === B. PEACEFUL REST BOTTOM STRIP: Tranquil Rounded Sanctuary Readiness Bar === */}
          {hud.roomType === 'rest' && (
            <div className="fixed inset-x-0 bottom-5 flex justify-center px-6">
              <div className="pointer-events-auto flex w-full max-w-3xl items-center justify-between gap-5 rounded-3xl border border-[#9ec4d6]/35 bg-[#151a24]/92 px-6 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.55)]">
                <div className="flex flex-1 items-center gap-4">
                  <div className="min-w-[140px]">
                    <div className="flex justify-between text-[11px] text-[#c7d7e6]">
                      <span className="font-semibold">{charInfo.name}</span>
                      <span className="font-mono-num">{hud.hp} / {hud.maxHp}</span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#242c3b]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#cf4b42] to-[#f08b49]"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="h-8 w-[1px] bg-[#9ec4d6]/20" />
                  <div className="text-xs text-[#c7d7e6]">
                    <div className="text-[10px] text-[#9ec4d6]">當前鍛造兵器</div>
                    <div className="font-semibold text-[#f7efe4]">
                      {weaponInfo.name}（<span style={{ color: getRarityColor(hud.weapon.tier) }}>{getRarityLabel(hud.weapon.tier)}</span>）
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenBuild();
                    }}
                    className="rounded-full border border-[#9ec4d6]/40 bg-[#1e2636] px-3.5 py-1.5 text-xs font-medium text-[#dcebf7] hover:border-[#f08b49]"
                  >
                    檢視構築
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenNodeMap();
                    }}
                    className="rounded-full border border-[#f08b49]/60 bg-[#2e201b] px-3.5 py-1.5 text-xs font-semibold text-[#ffd9b5] hover:bg-[#3f2a22]"
                  >
                    離開營火
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* === C. PEACEFUL EVENT BOTTOM STRIP: Occult Pact Resource Ledger === */}
          {hud.roomType === 'event' && (
            <div className="fixed inset-x-0 bottom-5 flex justify-center px-6">
              <div className="pointer-events-auto w-full max-w-3xl border border-[#d8b36a]/65 bg-[#160e26]/95 p-0.5 shadow-xl">
                <div className="flex items-center justify-between gap-4 border border-[#c07cff]/35 px-5 py-2.5">
                  <div className="flex items-center gap-6 text-xs">
                    <div>
                      <div className="text-[10px] tracking-widest text-[#d8b36a]">可交易籌碼</div>
                      <div className="font-display font-bold text-[#f7eeff]">{charInfo.name}</div>
                    </div>
                    <div className="h-7 w-[1px] bg-[#c07cff]/30" />
                    <div className="font-mono-num flex items-center gap-5 text-xs">
                      <div>
                        <span className="text-[10px] text-[#b49ed4]">生命值</span>
                        <div className="font-bold text-[#ff96a1]">{hud.hp} / {hud.maxHp}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#b49ed4]">餘燼</span>
                        <div className="font-bold text-[#f5c663]">{hud.embers}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#b49ed4]">殘影上限</span>
                        <div className="font-bold text-[#7ad9fa]">{hud.maxEchoes} 槽</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#b49ed4]">持有遺物</span>
                        <div className="font-bold text-[#dfbeff]">{hud.relics.length} 件</div>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenNodeMap();
                    }}
                    className="border border-[#c07cff]/55 bg-[#24163d] px-3.5 py-1.5 text-xs font-semibold text-[#ebd9ff] hover:border-[#e0bd72]"
                  >
                    繼續探索
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* === D. COMBAT / ELITE / BOSS BOTTOM BAR (3 Distinct Combat Silhouettes!) === */}
          {profile.showCombatSkillBar && (
            <div
              className={`fixed inset-x-0 flex items-end justify-between px-5 ${
                hud.roomType === 'boss' ? 'bottom-9' : hud.roomType === 'elite' ? 'bottom-5' : 'bottom-4'
              }`}
            >
              {/* Bottom-Left Vitality Console */}
              <div
                className={
                  hud.roomType === 'elite'
                    ? 'clip-jagged w-[312px] border-2 border-[#e83b48]/70 bg-[#20090e]/94 p-3 shadow-[0_0_24px_rgba(232,59,72,0.2)]'
                    : hud.roomType === 'boss'
                      ? `w-[296px] border px-3 py-2 backdrop-blur-xs ${
                          profile.bossTheme === 'frozen_bell'
                            ? 'clip-crystal border-[#7ce2ff]/55 bg-[#091826]/86'
                            : profile.bossTheme === 'nameless_eclipse'
                              ? 'border-[#c68cff]/50 bg-[#10081c]/88'
                              : 'border-[#e2b254]/40 bg-[#0f0a0b]/84'
                        }`
                      : `w-[310px] p-3 ${combatPanelClass}`
                }
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#f3e4d0]">{charInfo.name}</span>
                  <div className="font-mono-num flex items-center gap-2">
                    <span className={lowHpDanger ? 'font-bold text-[#ff6b76]' : 'text-[#f3e4d0]'}>
                      {hud.hp} / {hud.maxHp}
                    </span>
                    {hud.shield > 0 && <span className="text-[#56c2e8]">+{hud.shield}</span>}
                    {hud.revivesLeft > 0 && (
                      <span className="border border-[#f5b841]/50 px-1 text-[10px] text-[#f5b841]">
                        ×{hud.revivesLeft}
                      </span>
                    )}
                  </div>
                </div>

                {/* Vitality Bar */}
                <div className={`relative mt-1.5 w-full overflow-hidden bg-[#251b26] ${hud.roomType === 'boss' ? 'h-2' : 'h-3'}`}>
                  <div
                    className="absolute inset-y-0 left-0 bg-[#f6d9b8] transition-all duration-300"
                    style={{ width: `${ghostHpPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 transition-all duration-100"
                    style={{
                      width: `${hpPct}%`,
                      backgroundColor: hud.roomType === 'elite' ? '#e83b48' : '#cf3d38',
                    }}
                  />
                  {shieldPct > 0 && (
                    <div
                      className="absolute inset-y-0 left-0 border-r border-[#a3e6ff] bg-[#56c2e8]/55"
                      style={{ width: `${shieldPct}%` }}
                    />
                  )}
                </div>

                {/* Soulfire + Dodge Charges */}
                <div className="mt-1.5 flex items-center gap-2.5">
                  <div className="flex-1">
                    <div className="flex justify-between text-[10px] text-[#b4a38d]">
                      <span>{t.soulfireLabel}</span>
                      <span className="font-mono-num">{hud.soulfire}/{hud.maxSoulfire}</span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full overflow-hidden bg-[#1e1b29]">
                      <div
                        className="h-full transition-all duration-100"
                        style={{ width: `${sfPct}%`, backgroundColor: profile.accentHex }}
                      />
                    </div>
                  </div>

                  <div
                    className={`flex flex-col items-end px-1 py-0.5 ${
                      hud.tutorialProgress && !hud.tutorialProgress.completed && hud.tutorialProgress.stepIndex === 0 && hud.tutorialProgress.dodges < 1
                        ? 'ring-2 ring-[#7ce2ff] shadow-[0_0_12px_rgba(86,194,232,0.5)] animate-pulse'
                        : ''
                    }`}
                  >
                    <span className="text-[10px] text-[#b4a38d]">
                      {t.dodgeLabel} [{keyDodge}]
                    </span>
                    <div className="mt-1 flex gap-1">
                      {Array.from({ length: hud.maxDodgeCharges }).map((_, i) => (
                        <span
                          key={i}
                          className="h-1.5 w-5"
                          style={{
                            backgroundColor: i < hud.dodgeCharges ? profile.secondaryHex : '#2b2433',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Element Stance Switcher */}
                <div
                  className={`pointer-events-auto mt-2 grid grid-cols-3 gap-1.5 ${
                    hud.tutorialProgress && !hud.tutorialProgress.completed && hud.tutorialProgress.stepIndex === 2 && hud.tutorialProgress.elementSwitches < 1
                      ? 'ring-2 ring-[#7ce2ff] shadow-[0_0_14px_rgba(86,194,232,0.55)] animate-pulse'
                      : ''
                  }`}
                >
                  {(['ember', 'frost', 'void'] as ElementType[]).map((el, idx) => {
                    const active = hud.element === el;
                    const accent = el === 'ember' ? '#e87a35' : el === 'frost' ? '#56c2e8' : '#b76cff';
                    return (
                      <button
                        key={el}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onElementSwitch(el);
                        }}
                        className={`flex items-center justify-center gap-1 border py-1 text-[11px] font-semibold transition-colors ${
                          active ? 'bg-[#231929] text-white' : 'border-white/15 bg-[#15111b]/85 text-[#9c8c78] hover:text-[#e9dac6]'
                        }`}
                        style={active ? { borderColor: accent } : undefined}
                      >
                        <span className="font-mono-num text-[10px] opacity-75">{idx + 1}</span>
                        <ElementGlyph element={el} size={12} />
                        <span>{getLocalizedElement(el, settings.locale)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom-Right Equipped Relics + Skill Dock */}
              <div className="flex flex-col items-end gap-2">
                {hud.relics.length > 0 && hud.roomType !== 'boss' && (
                  <div className="pointer-events-auto relative flex max-w-[420px] flex-wrap justify-end gap-1">
                    {hoveredRelic && (
                      <div className="pointer-events-none absolute bottom-10 right-0 z-30 w-64 border border-[#d49b4b]/50 bg-[#120e17] p-2.5 text-left shadow-xl">
                        <div
                          className="text-xs font-bold"
                          style={{ color: getRarityColor(hoveredRelic.rarity) }}
                        >
                          {hoveredRelic.name}
                        </div>
                        <div className="mt-1 text-[11px] text-[#dfd1be]">{hoveredRelic.effectText}</div>
                        {hoveredRelic.tradeoffText !== '無' && (
                          <div className="mt-1 text-[10px] text-[#e8767e]">
                            代價：{hoveredRelic.tradeoffText}
                          </div>
                        )}
                      </div>
                    )}
                    {hud.relics.slice(-10).map((rid, idx) => {
                      const relic = RELIC_MAP[rid];
                      if (!relic) return null;
                      return (
                        <button
                          key={`${rid}-${idx}`}
                          type="button"
                          tabIndex={-1}
                          onMouseEnter={() => setHoveredRelicId(rid)}
                          onMouseLeave={() => setHoveredRelicId(null)}
                          className="flex h-7 items-center border bg-[#120e17]/92 px-2 text-[10px] font-medium text-[#e9dac6]"
                          style={{ borderColor: getRarityColor(relic.rarity) }}
                        >
                          {relic.name.slice(0, 4)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Action Skill & Echo Bar */}
                <div
                  className={`pointer-events-auto flex items-stretch gap-2 p-2 ${
                    hud.roomType === 'elite'
                      ? 'clip-jagged border-2 border-[#e83b48]/70 bg-[#20090e]/94'
                      : hud.roomType === 'boss'
                        ? `border px-2.5 py-1.5 backdrop-blur-xs ${
                            profile.bossTheme === 'frozen_bell'
                              ? 'clip-crystal border-[#7ce2ff]/55 bg-[#091826]/86'
                              : profile.bossTheme === 'nameless_eclipse'
                                ? 'border-[#c68cff]/50 bg-[#10081c]/88'
                                : 'border-[#e2b254]/40 bg-[#0f0a0b]/84'
                          }`
                        : combatPanelClass
                  }`}
                >
                  {[
                    { slot: 1 as const, keyLabel: keySkill1, def: charDef.skills[0], cd: hud.skill1Cd },
                    { slot: 2 as const, keyLabel: keySkill2, def: charDef.skills[1], cd: hud.skill2Cd },
                    { slot: 3 as const, keyLabel: keyUlt, def: charDef.skills[2], cd: hud.ultCd },
                  ].map((item) => {
                    const onCd = item.cd > 0.05;
                    const effectiveCost = getEffectiveSkillSoulfireCost(
                      item.def,
                      settings.strictGddMode,
                    );
                    const noFuel = hud.soulfire < effectiveCost;
                    const disabled = onCd || noFuel;
                    const skillName = getLocalizedSkillName(
                      item.def.id,
                      item.def.name,
                      settings.locale,
                    );
                    return (
                      <button
                        key={item.slot}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onTriggerSkill(item.slot);
                        }}
                        title={`${skillName}：${item.def.description}`}
                        className={`relative flex w-20 flex-col items-center justify-between border px-1.5 py-1.5 transition-colors ${
                          hud.roomType === 'boss' ? 'h-12' : 'h-14'
                        } ${
                          !disabled && hud.tutorialProgress && !hud.tutorialProgress.completed && hud.tutorialProgress.stepIndex === 2 && hud.tutorialProgress.skillsCast < 1
                            ? 'ring-2 ring-[#7ce2ff] shadow-[0_0_16px_rgba(86,194,232,0.55)] animate-pulse'
                            : ''
                        } ${
                          disabled
                            ? 'border-[#3a3142] bg-[#17121d] text-[#7a6d5e]'
                            : hud.roomType === 'elite'
                              ? 'border-[#f5c04e]/50 bg-[#2c1117] text-[#ffecee] hover:border-[#ff6b76]'
                              : hud.roomType === 'boss'
                                ? 'border-[#e2b254]/45 bg-[#171012] text-[#faf0d9] hover:border-[#f5d48a]'
                                : 'border-[#d49b4b]/45 bg-[#1b1421] text-[#f5e7d4] hover:border-[#e87a35]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between text-[10px]">
                          <span className="font-mono-num font-bold" style={{ color: profile.secondaryHex }}>
                            {item.keyLabel}
                          </span>
                          {effectiveCost > 0 && (
                            <span className="font-mono-num" style={{ color: profile.accentHex }}>
                              {effectiveCost}
                            </span>
                          )}
                        </div>
                        <span className="w-full truncate text-center text-[10px] font-semibold">
                          {skillName}
                        </span>
                        {onCd && (
                          <div className="font-mono-num absolute inset-0 flex items-center justify-center bg-[#0c0910]/78 text-sm font-bold text-[#f5e7d4]">
                            {item.cd.toFixed(1)}
                          </div>
                        )}
                      </button>
                    );
                  })}

                  <div className="w-[1px] bg-white/15" />

                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={hud.activeEchoes.length === 0}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTriggerDetonate();
                    }}
                    title={t.detonateTooltip}
                    className={`flex w-20 flex-col items-center justify-between border px-1.5 py-1.5 transition-colors ${
                      hud.roomType === 'boss' ? 'h-12' : 'h-14'
                    } ${
                      hud.activeEchoes.length > 0 && hud.tutorialProgress && !hud.tutorialProgress.completed && hud.tutorialProgress.stepIndex === 4
                        ? 'ring-2 ring-[#7ce2ff] shadow-[0_0_18px_rgba(86,194,232,0.65)] animate-pulse'
                        : ''
                    } ${
                      hud.activeEchoes.length > 0
                        ? 'border-[#e87a35] bg-[#2a1714] text-[#ffe5cc] hover:bg-[#3a1f19]'
                        : 'border-[#332b3b] bg-[#16121b] text-[#75685b]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between text-[10px]">
                      <span className="font-mono-num font-bold text-[#f4b36c]">{keyDet}</span>
                      <DetonateIcon size={12} />
                    </div>
                    <span className="text-[11px] font-semibold">{t.detonateLabel}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
