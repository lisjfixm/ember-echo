import { getUiStrings } from '../game/i18n';
import { DEFAULT_KEYBINDS, formatKeyCodeLabel } from '../game/rules';
import {
  getTutorialStepDisplay,
  TUTORIAL_FIRST_CLEAR_ASH,
  TUTORIAL_STEPS,
  type TutorialProgressState,
} from '../game/tutorial';
import type { LocaleCode, SettingsData } from '../game/types';
import { BellCrestSvg, EmberCoinIcon, PlayIcon } from './Icons';

interface TutorialHudTrackerProps {
  progress: TutorialProgressState;
  settings: SettingsData;
  touchControlsActive: boolean;
  onStartMainRun: () => void;
  onExitTutorial: () => void;
}

/** 教學關專屬：上方中央精煉試煉指引卡（不遮蔽中央 3D 戰場） */
export function TutorialHudTracker({
  progress,
  settings,
  touchControlsActive,
  onStartMainRun,
  onExitTutorial,
}: TutorialHudTrackerProps) {
  const locale: LocaleCode = settings.locale ?? 'zh-TW';
  const t = getUiStrings(locale);
  const kb = settings.keybinds ?? DEFAULT_KEYBINDS;

  const display = getTutorialStepDisplay(
    progress,
    locale,
    {
      dodge: formatKeyCodeLabel(kb.dodge),
      skill1: formatKeyCodeLabel(kb.skill1),
      skill2: formatKeyCodeLabel(kb.skill2),
      ult: formatKeyCodeLabel(kb.ultimate),
      detonate: formatKeyCodeLabel(kb.detonate),
    },
    touchControlsActive,
  );

  if (progress.completed) return null;

  return (
    <div
      data-testid="tutorial-tracker"
      data-tutorial-step={progress.stepIndex + 1}
      className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center px-2.5 sm:px-3 ${
        touchControlsActive
          ? 'bottom-[216px] top-auto md:bottom-auto md:top-4'
          : 'top-14 md:top-4'
      }`}
    >
      <div className="pointer-events-auto w-full max-w-[380px] border border-[#56c2e8]/60 bg-[#0d141d]/94 px-3 py-2 text-[#edf7fc] shadow-[0_12px_34px_rgba(0,0,0,0.68)] md:max-w-[460px] md:px-4 md:py-3">
        {/* Header Row + 6-Step Progress Segments */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-num text-[10px] font-bold tracking-[0.18em] text-[#7ce2ff] uppercase">
            {display.eyebrow}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="tutorial-skip-main-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartMainRun();
              }}
              className="border border-[#e87a35]/50 bg-[#241610] px-2 py-0.5 text-[10px] font-semibold text-[#ffd7b3] transition-colors hover:border-[#f4a261] hover:text-white"
            >
              {t.tutorialSkipToMain}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="tutorial-exit-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onExitTutorial();
              }}
              className="border border-[#56c2e8]/30 bg-[#121d2a] px-2 py-0.5 text-[10px] font-medium text-[#a9c8d9] transition-colors hover:border-[#7ce2ff] hover:text-white"
            >
              {t.tutorialExitBtn}
            </button>
          </div>
        </div>

        {/* 6-step segmented progress rail */}
        <div className="mt-1.5 grid grid-cols-6 gap-1">
          {TUTORIAL_STEPS.map((st) => {
            const done = st.index < progress.stepIndex;
            const current = st.index === progress.stepIndex;
            return (
              <div
                key={st.id}
                className="h-1 transition-all"
                style={{
                  backgroundColor: done
                    ? '#56c2e8'
                    : current
                      ? '#f5b841'
                      : 'rgba(124, 226, 255, 0.16)',
                }}
              />
            );
          })}
        </div>

        {/* Title & Concise Instruction */}
        <div className="mt-1.5 flex items-baseline justify-between gap-2 md:mt-2">
          <h2 className="font-display text-sm font-bold text-[#fff5e4] md:text-base">
            {display.title}
          </h2>
          <span className="hidden text-[10px] text-[#8eb2c7] md:inline">{display.arenaName}</span>
        </div>
        <p className="mt-0.5 text-[11px] leading-snug text-[#d4e7f2] md:mt-1 md:text-xs md:leading-relaxed">
          {display.instruction}
        </p>

        {/* Live Sub-Objective Checklist */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 md:mt-2 md:gap-2">
          {display.checklist.map((item) => (
            <div
              key={item.label}
              className={`flex items-center gap-1.5 border px-2 py-0.5 text-[10px] font-semibold md:py-1 md:text-[11px] ${
                item.done
                  ? 'border-[#56c2e8]/75 bg-[#102b38] text-[#9ff0ff]'
                  : 'border-[#d49b4b]/35 bg-[#151c26] text-[#f3e3cc]'
              }`}
            >
              <svg
                width="11"
                height="11"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="shrink-0"
              >
                {item.done ? (
                  <path d="M3 8.5 6.5 12 13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <rect x="2.5" y="2.5" width="11" height="11" />
                )}
              </svg>
              <span>{item.label}</span>
              <span className="font-mono-num text-[10px] opacity-90">{item.progressText}</span>
            </div>
          ))}
        </div>

        <p className="mt-1.5 hidden text-[10px] text-[#8fb4c9] md:block">{display.tip}</p>
      </div>
    </div>
  );
}

interface TutorialCompleteModalProps {
  locale?: LocaleCode;
  firstTimeRewarded: boolean;
  onStartMainRun: () => void;
  onReplay: () => void;
  onReturnTitle: () => void;
}

/** 教學關結業彈窗：領取首次灰燼獎勵並一鍵銜接主線遠征 */
export function TutorialCompleteModal({
  locale,
  firstTimeRewarded,
  onStartMainRun,
  onReplay,
  onReturnTitle,
}: TutorialCompleteModalProps) {
  const t = getUiStrings(locale);

  return (
    <div
      data-testid="tutorial-complete-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07060b]/84 p-4"
    >
      <div className="w-full max-w-md border border-[#f5b841]/60 bg-[#120e17] p-6 text-center text-[#f3e6d3] shadow-[0_20px_56px_rgba(0,0,0,0.82)]">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center border border-[#56c2e8]/55 bg-[#0e1b26]">
          <BellCrestSvg className="h-10 w-10" />
        </div>
        <div className="font-mono-num text-[11px] font-bold tracking-[0.28em] text-[#7ce2ff] uppercase">
          {t.tutorialCompleteEyebrow}
        </div>
        <h2 className="font-display mt-1 text-2xl font-bold text-[#fff3de]">
          {t.tutorialCompleteTitle}
        </h2>
        <p className="mt-2.5 text-xs leading-relaxed text-[#cbb9a3] sm:text-sm">
          {t.tutorialCompleteDesc}
        </p>

        {/* Reward / Mastery Banner */}
        <div className="mt-4 flex items-center justify-center gap-2 border border-[#d49b4b]/35 bg-[#1b141f] px-4 py-2.5 text-xs font-semibold text-[#f5c663]">
          <EmberCoinIcon size={16} />
          <span>
            {firstTimeRewarded
              ? t.tutorialRewardAsh.replace('{ash}', String(TUTORIAL_FIRST_CLEAR_ASH))
              : t.tutorialAlreadyCleared}
          </span>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            data-testid="tutorial-complete-start-btn"
            onClick={onStartMainRun}
            className="flex w-full items-center justify-center gap-2 border border-[#f4a261] bg-[#c95b1e] py-3 text-sm font-bold tracking-wider text-white transition-colors hover:bg-[#dc6a28]"
          >
            <PlayIcon size={16} />
            <span>{t.tutorialStartMainRun}</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="border border-[#56c2e8]/45 bg-[#111e2b] py-2.5 text-xs font-semibold text-[#cbeeff] transition-colors hover:border-[#7ce2ff]"
            >
              {t.tutorialReplay}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="border border-[#d49b4b]/35 bg-[#17121d] py-2.5 text-xs font-semibold text-[#d9c7b0] transition-colors hover:border-[#e87a35] hover:text-white"
            >
              {t.tutorialReturnTitle}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
