import { ROOM_MAP } from '../game/data/rooms';
import {
  getLocalizedCharacter,
  getLocalizedWeapon,
  getUiStrings,
  LOCALE_OPTIONS,
} from '../game/i18n';
import type { CharacterId, LocaleCode, MetaSaveData, RunSaveData, WeaponId } from '../game/types';
import {
  BellCrestSvg,
  BookIcon,
  EmberCoinIcon,
  GearIcon,
  MapIcon,
  PlayIcon,
  TalentTreeIcon,
  TrainingIcon,
  TrophyIcon,
  UserBadgeIcon,
  VolumeIcon,
} from './Icons';

interface TitleScreenProps {
  selectedCharacter: CharacterId;
  selectedWeapon: WeaponId;
  namelessMode: boolean;
  dailyMode: boolean;
  dailyLabel: string;
  bossTrialLabel: string | null;
  savedRun: RunSaveData | null;
  meta: MetaSaveData;
  onStartGame: () => void;
  onStartTutorial: () => void;
  onContinueRun: () => void;
  onChangeLocale: (locale: LocaleCode) => void;
  onOpenCharacterSelect: () => void;
  onOpenMapPreview: () => void;
  onOpenDailyLeaderboard: () => void;
  onOpenStory: () => void;
  onOpenTalents: () => void;
  onOpenCodex: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  selectedCharacter,
  selectedWeapon,
  namelessMode,
  dailyMode,
  dailyLabel,
  bossTrialLabel,
  savedRun,
  meta,
  onStartGame,
  onStartTutorial,
  onContinueRun,
  onChangeLocale,
  onOpenCharacterSelect,
  onOpenMapPreview,
  onOpenDailyLeaderboard,
  onOpenStory,
  onOpenTalents,
  onOpenCodex,
  onOpenSettings,
  onToggleMute,
}: TitleScreenProps) {
  const locale = meta.settings.locale ?? 'zh-TW';
  const t = getUiStrings(locale);
  const charInfo = getLocalizedCharacter(selectedCharacter, locale);
  const weaponInfo = getLocalizedWeapon(selectedWeapon, locale);

  const savedNode = savedRun
    ? savedRun.allLayerMaps[savedRun.layer]?.find((n) => n.nodeId === savedRun.currentNodeId)
    : null;
  const savedRoomName = savedNode ? ROOM_MAP[savedNode.roomId]?.name ?? savedNode.roomName : '';
  const savedCharName = savedRun
    ? getLocalizedCharacter(savedRun.characterId, locale).name
    : charInfo.name;

  const modeLabel = bossTrialLabel
    ? bossTrialLabel
    : dailyMode
      ? `${t.modeDailyPrefix} ${dailyLabel}`
      : namelessMode
        ? t.modeNameless
        : t.modeStandard;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto">
      {/* Asymmetric dark atmospheric scrim concentrated on the left so the right 3D Sanctuary & Bell remain luminous */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(10,8,12,0.92) 0%, rgba(12,9,14,0.74) 40%, rgba(12,9,14,0.22) 72%, rgba(10,8,12,0.14) 100%)',
        }}
      />

      {/* Top minimal audio, locale & ash bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="flex min-w-0 items-center gap-2 text-[11px] tracking-[0.16em] text-[#c7b59e] uppercase sm:gap-3 sm:text-xs sm:tracking-[0.2em]">
          <span className="h-[1px] w-4 shrink-0 bg-[#e87a35]/60 sm:w-7" />
          <span className="truncate">{t.gameSubtitle}</span>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* 4-Language Quick Switcher */}
          <div
            data-testid="locale-switcher"
            role="group"
            aria-label={t.languageLabel}
            className="flex items-center border border-[#d49b4b]/35 bg-[#120e15]/92 p-0.5"
          >
            {LOCALE_OPTIONS.map((opt) => {
              const active = locale === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  tabIndex={-1}
                  data-locale={opt.id}
                  title={opt.label}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onChangeLocale(opt.id);
                  }}
                  className={`whitespace-nowrap px-2 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#c95b1e] text-[#fff8ee]'
                      : 'text-[#bfa991] hover:text-[#fff2df]'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 border border-[#d49b4b]/35 bg-[#120e15]/90 px-2.5 py-1.5 text-xs text-[#f1dec4] sm:gap-2 sm:px-3">
            <EmberCoinIcon size={15} className="text-[#f5b841]" />
            <span className="hidden text-[#b8a691] sm:inline">{t.ashLabel}</span>
            <span className="font-mono-num font-semibold text-[#f5b841]">{meta.ash}</span>
          </div>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={meta.settings.muted ? t.unmuteAria : t.muteAria}
            className="flex h-9 w-9 items-center justify-center border border-[#d49b4b]/35 bg-[#120e15]/90 text-[#e8d5bc] transition-colors hover:border-[#e87a35] hover:text-[#ff9c54]"
          >
            <VolumeIcon size={17} muted={meta.settings.muted} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            aria-label={t.settingsAria}
            className="flex h-9 w-9 items-center justify-center border border-[#d49b4b]/35 bg-[#120e15]/90 text-[#e8d5bc] transition-colors hover:border-[#e87a35] hover:text-[#ff9c54]"
          >
            <GearIcon size={17} />
          </button>
        </div>
      </div>

      {/* Main Left-Third Title Lockup & Action Stack */}
      <div className="relative z-10 flex flex-1 items-center px-4 py-4 sm:px-8 md:px-14">
        <div className="pointer-events-auto w-full max-w-[492px]">
          <div className="mb-3 flex items-center gap-3 sm:mb-4 sm:gap-4">
            <BellCrestSvg className="h-12 w-12 shrink-0 sm:h-16 sm:w-16" />
            <div>
              <p className="font-display text-[11px] tracking-[0.26em] text-[#e87a35] uppercase sm:text-xs sm:tracking-[0.32em]">
                EMBER ECHO
              </p>
              <h1
                data-testid="title-heading"
                className="font-display hud-text-shadow mt-0.5 text-4xl font-bold text-[#f7ebd9] sm:mt-1 sm:text-5xl md:text-6xl"
              >
                {t.gameTitle}
              </h1>
            </div>
          </div>

          <p className="hud-text-shadow mb-4 text-xs leading-relaxed text-[#d2c3af] sm:mb-5 sm:text-sm">
            {t.titleTagline}
          </p>

          {/* Compact Current Loadout Readout */}
          <div className="mb-3.5 border border-[#d49b4b]/30 bg-[#141018]/90 px-3.5 py-2.5 sm:mb-4 sm:px-4 sm:py-3">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#b5a38d] sm:text-xs">
              <span>{t.currentLoadout}</span>
              <span className="font-mono-num text-[#e87a35]">
                {modeLabel}
                {meta.settings.strictGddMode ? ` · ${t.modeStrictTag}` : ''}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-2 sm:gap-2.5">
              <span className="text-sm font-semibold text-[#f7ebd9] sm:text-base">{charInfo.name}</span>
              <span className="text-[11px] text-[#56c2e8] sm:text-xs">{charInfo.role}</span>
              <span className="text-[11px] text-[#a79784] sm:text-xs">· {weaponInfo.name}</span>
            </div>
          </div>

          {/* Conditional Continue Mid-Run Save Button */}
          {savedRun && (
            <button
              type="button"
              data-testid="continue-run-btn"
              onClick={onContinueRun}
              className="mb-2.5 flex w-full items-center justify-between border border-[#56c2e8]/75 bg-[#122230]/95 px-5 py-3 text-left text-[#e6f8ff] shadow-[0_0_20px_rgba(86,194,232,0.22)] transition-colors hover:bg-[#193044]"
            >
              <div>
                <div className="text-sm font-bold tracking-wider">{t.continueRunTitle}</div>
                <div className="font-mono-num mt-0.5 text-[11px] text-[#97daf2]">
                  {savedCharName} · {t.savedRunLayerPrefix}
                  {savedRun.layer}
                  {t.savedRunLayerSuffix}「{savedRoomName}」 · HP {savedRun.hp}
                </div>
              </div>
              <span className="whitespace-nowrap text-[11px] font-semibold tracking-wider text-[#7fe0ff]">
                {t.continueRunBadge}
              </span>
            </button>
          )}

          {/* Primary CTA */}
          <button
            type="button"
            data-start="true"
            onClick={onStartGame}
            className="group flex w-full items-center justify-between border border-[#f4a261] bg-[#c95b1e] px-5 py-3.5 text-left text-[#fff6ea] shadow-[0_0_28px_rgba(232,122,53,0.38)] transition-all hover:bg-[#dc6a28] hover:shadow-[0_0_36px_rgba(232,122,53,0.55)] sm:px-6 sm:py-4"
          >
            <div className="flex items-center gap-3">
              <PlayIcon size={20} className="shrink-0 text-[#fff6ea]" />
              <div>
                <div className="text-base font-bold tracking-wider sm:text-lg">{t.startGameTitle}</div>
                <div className="text-[11px] tracking-wide text-[#ffe2c6]">
                  {bossTrialLabel
                    ? t.startBossTrialHint.replace('{boss}', bossTrialLabel)
                    : t.startGameHint}
                </div>
              </div>
            </div>
            <span className="font-mono-num hidden shrink-0 text-xs tracking-widest text-[#ffe2c6] opacity-85 transition-transform group-hover:translate-x-0.5 sm:inline">
              ENTER
            </span>
          </button>

          {/* Interactive Tutorial Stage CTA */}
          <button
            type="button"
            data-testid="start-tutorial-btn"
            onClick={onStartTutorial}
            className="mt-2.5 flex w-full items-center justify-between border border-[#56c2e8]/60 bg-[#0f1d28]/92 px-4 py-2.5 text-left text-[#dff6ff] transition-colors hover:border-[#7ce2ff] hover:bg-[#152938] sm:px-5"
          >
            <div className="flex items-center gap-3">
              <TrainingIcon size={18} className="shrink-0 text-[#7ce2ff]" />
              <div>
                <div className="text-sm font-bold tracking-wider text-[#eefaff]">
                  {t.btnTutorialStage}
                </div>
                <div className="text-[11px] text-[#9ecde0]">{t.tutorialStageHint}</div>
              </div>
            </div>
            {meta.tutorialCompleted && (
              <span className="font-mono-num shrink-0 border border-[#56c2e8]/50 bg-[#102c3a] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#9ff0ff]">
                {t.tutorialClearedTag}
              </span>
            )}
          </button>

          {/* Secondary Action Grid (2x3 on mobile, 3x2 on desktop) */}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={onOpenCharacterSelect}
              className="flex flex-col items-start gap-1.5 border border-[#d49b4b]/30 bg-[#141018]/90 px-3 py-2.5 text-left text-[#e9dac5] transition-colors hover:border-[#e87a35] hover:bg-[#1c1622]"
            >
              <UserBadgeIcon size={16} className="text-[#e87a35]" />
              <span className="whitespace-nowrap text-xs font-semibold tracking-wide">
                {t.btnCharacterTrial}
              </span>
            </button>

            <button
              type="button"
              data-testid="title-map-btn"
              onClick={onOpenMapPreview}
              className="flex flex-col items-start gap-1.5 border border-[#d49b4b]/30 bg-[#141018]/90 px-3 py-2.5 text-left text-[#e9dac5] transition-colors hover:border-[#56c2e8] hover:bg-[#1c1622]"
            >
              <MapIcon size={16} className="text-[#56c2e8]" />
              <span className="whitespace-nowrap text-xs font-semibold tracking-wide">
                {t.btnLayerMap}
              </span>
            </button>

            <button
              type="button"
              data-testid="title-daily-btn"
              onClick={onOpenDailyLeaderboard}
              className="flex flex-col items-start gap-1.5 border border-[#d49b4b]/30 bg-[#141018]/90 px-3 py-2.5 text-left text-[#e9dac5] transition-colors hover:border-[#f5b841] hover:bg-[#1c1622]"
            >
              <TrophyIcon size={16} className="text-[#f5b841]" />
              <span className="whitespace-nowrap text-xs font-semibold tracking-wide">
                {t.btnDailyBoard}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenTalents}
              className="flex flex-col items-start gap-1.5 border border-[#d49b4b]/30 bg-[#141018]/90 px-3 py-2.5 text-left text-[#e9dac5] transition-colors hover:border-[#56c2e8] hover:bg-[#1c1622]"
            >
              <TalentTreeIcon size={16} className="text-[#56c2e8]" />
              <span className="whitespace-nowrap text-xs font-semibold tracking-wide">
                {t.btnTalents} ({meta.unlockedTalents.length}/45)
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCodex}
              className="flex flex-col items-start gap-1.5 border border-[#d49b4b]/30 bg-[#141018]/90 px-3 py-2.5 text-left text-[#e9dac5] transition-colors hover:border-[#f5b841] hover:bg-[#1c1622]"
            >
              <BookIcon size={16} className="text-[#f5b841]" />
              <span className="whitespace-nowrap text-xs font-semibold tracking-wide">
                {t.btnCodex}
              </span>
            </button>

            <button
              type="button"
              data-testid="title-story-btn"
              onClick={onOpenStory}
              className="flex flex-col items-start gap-1.5 border border-[#d49b4b]/30 bg-[#141018]/90 px-3 py-2.5 text-left text-[#e9dac5] transition-colors hover:border-[#c07cff] hover:bg-[#1c1622]"
            >
              <PlayIcon size={16} className="text-[#c07cff]" />
              <span className="whitespace-nowrap text-xs font-semibold tracking-wide">
                {t.btnStory}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom single flat borderless hint line (responsive for mobile vs desktop) */}
      <div className="relative z-10 px-4 pb-4 sm:px-8 sm:pb-5 md:px-14">
        <p className="hud-text-shadow hidden text-xs tracking-wide text-[#b5a490] md:block">
          {t.desktopControlHint}
        </p>
        <p className="hud-text-shadow text-[11px] tracking-wide text-[#b5a490] md:hidden">
          {t.mobileControlHint}
        </p>
      </div>
    </div>
  );
}
