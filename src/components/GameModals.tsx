import { useEffect, useRef, useState } from 'react';
import { getUiStrings, LOCALE_OPTIONS } from '../game/i18n';
import { DEFAULT_KEYBINDS, evaluateAvailableEndings, formatKeyCodeLabel } from '../game/rules';
import type { KeybindConfig, LayerId, LocaleCode, SettingsData } from '../game/types';
import {
  BellCrestSvg,
  CloseIcon,
  EmberCoinIcon,
  GearIcon,
  MapIcon,
  PlayIcon,
  SkullIcon,
  TalentTreeIcon,
} from './Icons';

// === 1. Pause Modal ===
interface PauseModalProps {
  locale?: LocaleCode;
  onResume: () => void;
  onOpenBuild: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  locale,
  onResume,
  onOpenBuild,
  onOpenSettings,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  const t = getUiStrings(locale);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/80 p-4">
      <div className="w-full max-w-sm border border-[#d49b4b]/45 bg-[#120e16] p-6 text-[#f3e6d3] shadow-2xl">
        <div className="text-center">
          <p className="font-display text-xs tracking-[0.28em] text-[#e87a35]">{t.pauseEyebrow}</p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#f7ebd9]">
            {t.pauseTitle}
          </h2>
        </div>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 border border-[#f4a261] bg-[#c95b1e] py-3 text-sm font-bold tracking-wider text-white hover:bg-[#dc6a28]"
          >
            <PlayIcon size={15} />
            <span>{t.pauseResume}</span>
          </button>

          <button
            type="button"
            onClick={onOpenBuild}
            className="flex w-full items-center justify-center gap-2 border border-[#d49b4b]/35 bg-[#18131f] py-2.5 text-xs font-semibold text-[#e8d6bf] hover:border-[#56c2e8] hover:text-white"
          >
            <MapIcon size={15} />
            <span>{t.pauseBuild}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center justify-center gap-2 border border-[#d49b4b]/35 bg-[#18131f] py-2.5 text-xs font-semibold text-[#e8d6bf] hover:border-[#e87a35] hover:text-white"
          >
            <GearIcon size={15} />
            <span>{t.pauseSettings}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full border border-[#d49b4b]/25 bg-[#15111b] py-2.5 text-xs font-medium text-[#cbb9a2] hover:border-[#e87a35] hover:text-white"
          >
            {t.pauseRestart}
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full border border-[#e84855]/35 bg-[#1d1116] py-2.5 text-xs font-medium text-[#f1a8ae] hover:bg-[#2a151d]"
          >
            {t.pauseReturnTitle}
          </button>
        </div>
      </div>
    </div>
  );
}

// === 2. 4-Tab Accessibility & System Settings Modal (GDD v1.5 §4.7–4.8) ===
interface SettingsModalProps {
  settings: SettingsData;
  touchMode: 'auto' | 'on' | 'off';
  onChangeTouchMode: (mode: 'auto' | 'on' | 'off') => void;
  onUpdate: (next: SettingsData) => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  touchMode,
  onChangeTouchMode,
  onUpdate,
  onClose,
}: SettingsModalProps) {
  const locale = settings.locale ?? 'zh-TW';
  const t = getUiStrings(locale);
  const [tab, setTab] = useState<'visual' | 'audio' | 'controls' | 'accessibility'>('visual');
  const [capturingKey, setCapturingKey] = useState<keyof KeybindConfig | null>(null);

  const keybindRows: Array<{ key: keyof KeybindConfig; label: string }> = [
    { key: 'skill1', label: t.kbSkill1 },
    { key: 'skill2', label: t.kbSkill2 },
    { key: 'ultimate', label: t.kbUltimate },
    { key: 'detonate', label: t.kbDetonate },
    { key: 'dodge', label: t.kbDodge },
    { key: 'lockOn', label: t.kbLockOn },
  ];

  const latestSettingsRef = useRef(settings);
  latestSettingsRef.current = settings;

  const patch = (partial: Partial<SettingsData>) => {
    const merged: SettingsData = { ...latestSettingsRef.current, ...partial };
    latestSettingsRef.current = merged;
    onUpdate(merged);
  };

  useEffect(() => {
    if (!capturingKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setCapturingKey(null);
        return;
      }
      onUpdate({
        ...settings,
        keybinds: {
          ...settings.keybinds,
          [capturingKey]: e.code,
        },
      });
      setCapturingKey(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturingKey, onUpdate, settings]);

  return (
    <div
      data-testid="settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08060a]/85 p-3 sm:p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col border border-[#d49b4b]/45 bg-[#120e16] text-[#f3e6d3] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#d49b4b]/25 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <GearIcon size={18} className="text-[#e87a35]" />
            <h2 className="font-display text-lg font-bold text-[#f7ebd9]">
              {t.settingsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="flex h-8 w-8 items-center justify-center border border-[#d49b4b]/30 text-[#c9b7a0] hover:text-white"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {/* 4 Category Tabs */}
        <div className="grid grid-cols-4 border-b border-[#d49b4b]/20 bg-[#16111c] text-xs font-semibold">
          {[
            { id: 'visual' as const, label: t.tabVisual },
            { id: 'audio' as const, label: t.tabAudio },
            { id: 'controls' as const, label: t.tabControls },
            { id: 'accessibility' as const, label: t.tabAccessibility },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCapturingKey(null);
                setTab(item.id);
              }}
              className={`whitespace-nowrap border-b-2 px-1 py-2.5 transition-colors ${
                tab === item.id
                  ? 'border-[#e87a35] bg-[#211826] text-[#fff1dd]'
                  : 'border-transparent text-[#a99884] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="ember-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs sm:p-6">
          {/* TAB 1: VISUAL */}
          {tab === 'visual' && (
            <div className="space-y-4 border border-[#d49b4b]/20 bg-[#16121d] p-4">
              <div className="font-bold text-[#f5b841]">{t.visualSectionTitle}</div>

              {/* Language Switcher (繁體中文 / 简体中文 / English / 日本語) */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{t.languageLabel}</span>
                <div className="flex flex-wrap justify-end gap-1.5">
                  {LOCALE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`settings-locale-${opt.id}`}
                      onClick={() => patch({ locale: opt.id })}
                      className={`whitespace-nowrap border px-2.5 py-1 transition-colors ${
                        locale === opt.id
                          ? 'border-[#f5b841] bg-[#282016] font-semibold text-white'
                          : 'border-[#d49b4b]/25 text-[#a99884] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Scale (100% / 115% / 125% / 150%) */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{t.fontScaleLabel}</span>
                <div className="flex gap-1.5">
                  {([100, 115, 125, 150] as const).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => patch({ fontScale: sc })}
                      className={`font-mono-num whitespace-nowrap border px-2.5 py-1 ${
                        settings.fontScale === sc
                          ? 'border-[#f5b841] bg-[#282016] text-white'
                          : 'border-[#d49b4b]/25 text-[#a99884] hover:text-white'
                      }`}
                    >
                      {sc}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{t.colorblindLabel}</span>
                <div className="flex flex-wrap justify-end gap-1.5">
                  {[
                    { id: 'none' as const, label: t.colorStandard },
                    { id: 'deuteranopia' as const, label: t.colorDeutan },
                    { id: 'tritanopia' as const, label: t.colorTritan },
                    { id: 'high_contrast' as const, label: t.colorHighContrast },
                  ].map((cm) => (
                    <button
                      key={cm.id}
                      type="button"
                      onClick={() => patch({ colorblindMode: cm.id })}
                      className={`whitespace-nowrap border px-2.5 py-1 ${
                        settings.colorblindMode === cm.id
                          ? 'border-[#56c2e8] bg-[#142532] text-white'
                          : 'border-[#d49b4b]/25 text-[#a99884]'
                      }`}
                    >
                      {cm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{t.damageNumbersLabel}</span>
                <div className="flex gap-1.5">
                  {[
                    { id: 'all' as const, label: t.damageAll },
                    { id: 'crit' as const, label: t.damageCrit },
                    { id: 'off' as const, label: t.damageOff },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => patch({ damageNumbers: opt.id })}
                      className={`whitespace-nowrap border px-2.5 py-1 ${
                        settings.damageNumbers === opt.id
                          ? 'border-[#e87a35] bg-[#241926] text-white'
                          : 'border-[#d49b4b]/25 text-[#a99884]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>{t.screenFlashLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.screenFlash}
                  onChange={(e) => patch({ screenFlash: e.target.checked })}
                  className="h-4 w-4 accent-[#e87a35]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>{t.executionCamLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.executionCam}
                  onChange={(e) => patch({ executionCam: e.target.checked })}
                  className="h-4 w-4 accent-[#e87a35]"
                />
              </label>
            </div>
          )}

          {/* TAB 2: AUDIO */}
          {tab === 'audio' && (
            <div className="space-y-4">
              <div className="space-y-3 border border-[#d49b4b]/20 bg-[#16121d] p-4">
                <div className="font-bold text-[#e8a968]">{t.audioSectionTitle}</div>
                <div className="flex items-center justify-between">
                  <span>
                    {t.masterVolumeLabel}（{settings.masterVolume}%）
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.masterVolume}
                    onChange={(e) => patch({ masterVolume: Number(e.target.value) })}
                    className="w-40 accent-[#e87a35]"
                  />
                </div>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>{t.muteAllLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.muted}
                    onChange={(e) => patch({ muted: e.target.checked })}
                    className="h-4 w-4 accent-[#e87a35]"
                  />
                </label>
              </div>

              <div className="border border-[#56c2e8]/25 bg-[#121922] p-4">
                <div className="font-bold text-[#7ad9fa]">{t.adaptiveMusicTitle}</div>
                <p className="mt-1.5 leading-relaxed text-[#b7cbd6]">{t.adaptiveMusicDesc}</p>
              </div>
            </div>
          )}

          {/* TAB 3: CONTROLS & CUSTOM KEYBINDS */}
          {tab === 'controls' && (
            <div className="space-y-4">
              <div className="space-y-3 border border-[#d49b4b]/20 bg-[#16121d] p-4">
                <div className="font-bold text-[#56c2e8]">{t.mobileTouchSectionTitle}</div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{t.mobileTouchLabel}</span>
                  <div className="flex gap-1.5">
                    {[
                      { id: 'auto' as const, label: t.touchAuto },
                      { id: 'on' as const, label: t.touchOn },
                      { id: 'off' as const, label: t.touchOff },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeTouchMode(opt.id)}
                        className={`whitespace-nowrap border px-2.5 py-1 ${
                          touchMode === opt.id
                            ? 'border-[#56c2e8] bg-[#142532] text-white'
                            : 'border-[#d49b4b]/25 text-[#a99884]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 border border-[#d49b4b]/20 bg-[#16121d] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#f5b841]">{t.customKeybindsTitle}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCapturingKey(null);
                      patch({ keybinds: { ...DEFAULT_KEYBINDS } });
                    }}
                    className="whitespace-nowrap border border-[#d49b4b]/35 px-2.5 py-1 text-[11px] text-[#d6c3ad] hover:border-[#e87a35] hover:text-white"
                  >
                    {t.resetKeybinds}
                  </button>
                </div>
                <p className="text-[11px] text-[#9b8b78]">{t.keybindHint}</p>
                <div className="space-y-1.5">
                  {keybindRows.map((row) => {
                    const isListening = capturingKey === row.key;
                    const code = settings.keybinds?.[row.key] ?? DEFAULT_KEYBINDS[row.key];
                    return (
                      <div
                        key={row.key}
                        className="flex items-center justify-between border border-[#d49b4b]/15 bg-[#110d15] px-3 py-2"
                      >
                        <span className="text-[#e3d4c0]">{row.label}</span>
                        <button
                          type="button"
                          onClick={() => setCapturingKey(isListening ? null : row.key)}
                          className={`font-mono-num min-w-[76px] border px-2.5 py-1 text-center text-[11px] font-bold transition-colors ${
                            isListening
                              ? 'border-[#56c2e8] bg-[#173042] text-[#a6ecff]'
                              : 'border-[#d49b4b]/35 bg-[#1b1521] text-[#f5b841] hover:border-[#e87a35]'
                          }`}
                        >
                          {isListening ? t.pressKeyPrompt : formatKeyCodeLabel(code)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ACCESSIBILITY & GDD STRICT MODE */}
          {tab === 'accessibility' && (
            <div className="space-y-3.5 border border-[#d49b4b]/20 bg-[#16121d] p-4">
              <div className="font-bold text-[#56c2e8]">{t.accessibilitySectionTitle}</div>
              <div className="flex items-center justify-between">
                <span>
                  {t.cameraShakeLabel}（{settings.cameraShake}%）
                </span>
                <input
                  type="range"
                  min={0}
                  max={150}
                  step={10}
                  value={settings.cameraShake}
                  onChange={(e) => patch({ cameraShake: Number(e.target.value) })}
                  className="w-40 accent-[#56c2e8]"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>{t.subtitlesLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.subtitlesEnabled}
                  onChange={(e) => patch({ subtitlesEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[#56c2e8]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>{t.tutorialsLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.showTutorials}
                  onChange={(e) => patch({ showTutorials: e.target.checked })}
                  className="h-4 w-4 accent-[#56c2e8]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>{t.autoDetonateLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.autoDetonateEcho}
                  onChange={(e) => patch({ autoDetonateEcho: e.target.checked })}
                  className="h-4 w-4 accent-[#56c2e8]"
                />
              </label>

              <div className="border-t border-[#d49b4b]/20 pt-3">
                <label className="flex cursor-pointer items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#f5b841]">{t.strictGddLabel}</div>
                    <p className="mt-1 leading-relaxed text-[11px] text-[#b5a38d]">
                      {t.strictGddDesc}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    data-testid="strict-gdd-toggle"
                    checked={Boolean(settings.strictGddMode)}
                    onChange={(e) => patch({ strictGddMode: e.target.checked })}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#f5b841]"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[#d49b4b]/25 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="border border-[#f4a261] bg-[#c95b1e] px-5 py-2 text-xs font-bold text-white hover:bg-[#dc6a28]"
          >
            {t.applyAndReturn}
          </button>
        </div>
      </div>
    </div>
  );
}

// === 3. Death Settlement Modal ===
export interface DeathSummarySnapshot {
  kills: number;
  deaths: number;
  layer: LayerId;
  echoesUsed: number;
  echoesDetonated: number;
  ashEarned: number;
  runTimeSec: number;
}

interface DeathSettlementModalProps {
  locale?: LocaleCode;
  summary: DeathSummarySnapshot;
  totalAsh: number;
  onRestart: () => void;
  onOpenTalents: () => void;
  onReturnTitle: () => void;
}

export function DeathSettlementModal({
  locale,
  summary,
  totalAsh,
  onRestart,
  onOpenTalents,
  onReturnTitle,
}: DeathSettlementModalProps) {
  const t = getUiStrings(locale);
  const m = Math.floor(summary.runTimeSec / 60);
  const s = Math.floor(summary.runTimeSec % 60);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/85 p-4">
      <div className="w-full max-w-lg border border-[#e84855]/50 bg-[#120d15] p-6 text-[#f3e6d3] shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <SkullIcon size={34} className="text-[#e84855]" />
          <p className="font-display mt-2 text-xs tracking-[0.28em] text-[#e84855]">
            ASHES TO ECHOES
          </p>
          <h2 className="font-display mt-1 text-3xl font-bold text-[#f7ebd9]">
            {t.deathTitle}
          </h2>
          <p className="mt-1 text-xs text-[#b5a38d]">{t.deathSubtitle}</p>
        </div>

        <div className="font-mono-num mt-6 grid grid-cols-2 gap-3 border border-[#d49b4b]/25 bg-[#17121d] p-4 text-xs">
          <div className="text-[#a99884]">{t.deathLayer}</div>
          <div className="text-right font-bold text-[#f7ebd9]">
            {t.savedRunLayerPrefix}
            {summary.layer}
            {t.savedRunLayerSuffix}
          </div>
          <div className="text-[#a99884]">{t.deathKills}</div>
          <div className="text-right font-bold text-[#f7ebd9]">{summary.kills}</div>
          <div className="text-[#a99884]">{t.deathEchoStats}</div>
          <div className="text-right font-bold text-[#56c2e8]">
            {summary.echoesUsed} / {summary.echoesDetonated}
          </div>
          <div className="text-[#a99884]">{t.deathTime}</div>
          <div className="text-right font-bold text-[#f7ebd9]">
            {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
          </div>
          <div className="border-t border-[#d49b4b]/20 pt-2 text-[#f5b841]">{t.deathAshEarned}</div>
          <div className="flex items-center justify-end gap-1.5 border-t border-[#d49b4b]/20 pt-2 font-bold text-[#f5b841]">
            <EmberCoinIcon size={14} />
            <span>
              +{summary.ashEarned}（{t.deathTotalPrefix} {totalAsh}）
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="flex w-full items-center justify-center gap-2 border border-[#f4a261] bg-[#c95b1e] py-3 text-sm font-bold tracking-wider text-white hover:bg-[#dc6a28]"
          >
            <PlayIcon size={15} />
            <span>{t.deathRestart}</span>
          </button>

          <button
            type="button"
            onClick={onOpenTalents}
            className="flex w-full items-center justify-center gap-2 border border-[#56c2e8]/55 bg-[#13222e] py-2.5 text-xs font-semibold text-[#98e4ff] hover:bg-[#1a3040]"
          >
            <TalentTreeIcon size={15} />
            <span>{t.deathOpenTalents}</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full border border-[#d49b4b]/30 py-2.5 text-xs text-[#c7b59e] hover:text-white"
          >
            {t.deathReturnTitle}
          </button>
        </div>
      </div>
    </div>
  );
}

// === 4. Boss 3 Victory & 3 Endings Choice Modal ===
interface EndingChoiceModalProps {
  locale?: LocaleCode;
  strictGddMode?: boolean;
  unlockedLoreCount: number;
  activeEchoesAtBossKill: number;
  namelessMode: boolean;
  unlockedAchievementsCount: number;
  runTimeSec: number;
  onFinishEnding: (ending: 'leave' | 'enter_bell' | 'together') => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function EndingChoiceModal({
  locale,
  strictGddMode,
  unlockedLoreCount,
  activeEchoesAtBossKill,
  namelessMode,
  unlockedAchievementsCount,
  runTimeSec,
  onFinishEnding,
  onRestart,
  onReturnTitle,
}: EndingChoiceModalProps) {
  const t = getUiStrings(locale);
  const [chosen, setChosen] = useState<'leave' | 'enter_bell' | 'together' | null>(null);
  const availability = evaluateAvailableEndings({
    unlockedLoreCount,
    activeEchoesAtBossKill,
    namelessMode,
    unlockedAchievementsCount,
    strictGddMode,
  });

  const endingTexts: Record<'leave' | 'enter_bell' | 'together', { title: string; epilogue: string }> = {
    leave: { title: t.endingLeaveTitle, epilogue: t.endingLeaveEpilogue },
    enter_bell: { title: t.endingBellTitle, epilogue: t.endingBellEpilogue },
    together: { title: t.endingTogetherTitle, epilogue: t.endingTogetherEpilogue },
  };

  const m = Math.floor(runTimeSec / 60);
  const s = Math.floor(runTimeSec % 60);

  const handleChoose = (ending: 'leave' | 'enter_bell' | 'together') => {
    setChosen(ending);
    onFinishEnding(ending);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/88 p-4">
      <div className="w-full max-w-2xl border border-[#f5b841]/55 bg-[#120e17] p-7 text-[#f3e6d3] shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <BellCrestSvg className="h-16 w-16" />
          <p className="font-display mt-2 text-xs tracking-[0.3em] text-[#f5b841]">
            THE NAMELESS BELL SILENCED
          </p>
          <h2 className="font-display mt-1 text-3xl font-bold text-[#fff2dc]">
            {chosen ? endingTexts[chosen].title : t.victoryTitle}
          </h2>
          <p className="font-mono-num mt-1 text-xs text-[#b5a38d]">
            {t.victoryMetaTime} {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')} · {t.victoryMetaEchoes}{' '}
            {activeEchoesAtBossKill} · {t.victoryMetaNameless}
          </p>
        </div>

        {chosen ? (
          <div className="mt-6 space-y-5">
            <p className="border border-[#f5b841]/35 bg-[#1a1420] p-5 text-sm leading-7 text-[#f1e3cf]">
              {endingTexts[chosen].epilogue}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="border border-[#f4a261] bg-[#c95b1e] py-3 text-xs font-bold tracking-wider text-white hover:bg-[#dc6a28]"
              >
                {t.victoryRestart}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="border border-[#d49b4b]/35 bg-[#18131f] py-3 text-xs font-semibold text-[#e6d5be] hover:text-white"
              >
                {t.victoryReturnTitle}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <p className="text-center text-xs text-[#cbb9a3]">{t.victoryChoosePrompt}</p>

            <button
              type="button"
              onClick={() => handleChoose('leave')}
              className="flex w-full flex-col border border-[#d49b4b]/40 bg-[#18131f] p-4 text-left hover:border-[#e87a35] hover:bg-[#231928]"
            >
              <span className="text-sm font-bold text-[#f7ebd9]">{t.endingLeaveBtn}</span>
              <span className="mt-1 text-xs text-[#b5a38d]">{t.endingLeaveDesc}</span>
            </button>

            <button
              type="button"
              disabled={!availability.canEnterBell}
              onClick={() => handleChoose('enter_bell')}
              className={`flex w-full flex-col border p-4 text-left ${
                availability.canEnterBell
                  ? 'border-[#56c2e8]/55 bg-[#14202b] hover:border-[#8ce2ff] hover:bg-[#1a2c3c]'
                  : 'cursor-not-allowed border-[#2d2634] bg-[#141018] opacity-50'
              }`}
            >
              <span className="text-sm font-bold text-[#d8f3ff]">
                {t.endingBellBtn}
                {!availability.canEnterBell &&
                  (strictGddMode ? t.endingBellReqStrict : t.endingBellReqNormal)}
              </span>
              <span className="mt-1 text-xs text-[#9dc4d6]">{t.endingBellDesc}</span>
            </button>

            <button
              type="button"
              disabled={!availability.canResonateTogether}
              onClick={() => handleChoose('together')}
              className={`flex w-full flex-col border p-4 text-left ${
                availability.canResonateTogether
                  ? 'border-[#f5b841]/70 bg-[#261d14] hover:border-[#ffd978] hover:bg-[#332617]'
                  : 'cursor-not-allowed border-[#2d2634] bg-[#141018] opacity-50'
              }`}
            >
              <span className="text-sm font-bold text-[#ffe6a8]">
                {t.endingTogetherBtn}
                {!availability.canResonateTogether &&
                  (strictGddMode ? t.endingTogetherReqStrict : t.endingTogetherReqNormal)}
              </span>
              <span className="mt-1 text-xs text-[#d6be8a]">{t.endingTogetherDesc}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
