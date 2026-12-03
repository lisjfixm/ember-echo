import { useEffect, useState } from 'react';
import { STORY_CHAPTER_LIST, STORY_CHAPTERS, type StoryBeat, type StoryChapter } from '../game/data/story';
import { CloseIcon, PlayIcon } from './Icons';

interface StoryCutsceneModalProps {
  initialChapterId: StoryChapter['id'];
  allowChapterSelect: boolean;
  onFinish: () => void;
}

function CutsceneArtwork({ backdrop, accent }: { backdrop: StoryBeat['backdrop']; accent: string }) {
  switch (backdrop) {
    case 'dark_bell':
      return (
        <svg viewBox="0 0 640 240" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="sc-bell-glow" cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
              <stop offset="65%" stopColor="#1b1322" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#09070c" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="640" height="240" fill="url(#sc-bell-glow)" />
          {/* Acoustic shockwave rings */}
          <circle cx="320" cy="116" r="54" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="320" cy="116" r="88" fill="none" stroke={accent} strokeOpacity="0.22" strokeWidth="1" strokeDasharray="5 7" />
          <circle cx="320" cy="116" r="126" fill="none" stroke={accent} strokeOpacity="0.12" strokeWidth="1" />
          {/* Giant Hanging Bell */}
          <line x1="320" y1="0" x2="320" y2="54" stroke="#8a745c" strokeWidth="4" />
          <path
            d="M276 154 C278 106 290 62 320 56 C350 62 362 106 364 154 L378 168 L262 168 Z"
            fill="#1e1720"
            stroke={accent}
            strokeWidth="2"
          />
          <path d="M312 88 L322 114 L314 134 L326 156" fill="none" stroke="#ff9c54" strokeWidth="1.6" opacity="0.85" />
          <circle cx="320" cy="176" r="7" fill={accent} />
          {/* Drifting embers */}
          <circle cx="192" cy="82" r="2" fill="#f5b841" opacity="0.7" />
          <circle cx="445" cy="64" r="2.2" fill="#ff9c54" opacity="0.8" />
          <circle cx="410" cy="178" r="1.8" fill="#56c2e8" opacity="0.65" />
          <circle cx="228" cy="166" r="1.6" fill="#f5b841" opacity="0.5" />
        </svg>
      );
    case 'ember_ruins':
      return (
        <svg viewBox="0 0 640 240" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sc-ember-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#140b12" />
              <stop offset="55%" stopColor="#2e1416" />
              <stop offset="100%" stopColor="#0f090d" />
            </linearGradient>
          </defs>
          <rect width="640" height="240" fill="url(#sc-ember-sky)" />
          {/* Distant shattered bell tower silhouette */}
          <polygon points="295,200 304,52 336,52 346,200" fill="#130d15" stroke="#e87a35" strokeOpacity="0.35" strokeWidth="1.5" />
          <polygon points="300,54 320,26 340,54" fill="#18101b" stroke="#f5b841" strokeOpacity="0.4" strokeWidth="1.2" />
          <polygon points="110,210 130,118 168,138 182,210" fill="#160f16" />
          <polygon points="455,210 478,108 525,126 544,210" fill="#160f16" />
          {/* Ground glowing fissures */}
          <path d="M0 202 L640 202 L640 240 L0 240 Z" fill="#0d090f" />
          <path d="M90 214 L220 206 L310 218 L430 205 L560 216" fill="none" stroke="#e87a35" strokeWidth="2" opacity="0.7" />
          {/* Rising sparks */}
          <circle cx="180" cy="140" r="2.2" fill="#ff9c54" />
          <circle cx="264" cy="96" r="1.8" fill="#f5b841" />
          <circle cx="386" cy="110" r="2.5" fill="#ff783d" />
          <circle cx="468" cy="84" r="1.6" fill="#ffd17a" />
          <circle cx="318" cy="152" r="2.4" fill="#ff9c54" />
        </svg>
      );
    case 'echo_awakening':
      return (
        <svg viewBox="0 0 640 240" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="sc-echo-glow" cx="56%" cy="52%" r="54%">
              <stop offset="0%" stopColor="#38d6ff" stopOpacity="0.32" />
              <stop offset="60%" stopColor="#121c28" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#09070e" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="640" height="240" fill="url(#sc-echo-glow)" />
          {/* Time ribbon connecting player and 6s echo */}
          <path
            d="M170 176 C245 110 355 152 435 128"
            fill="none"
            stroke="#56c2e8"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            opacity="0.85"
          />
          {/* Solid Wanderer figure (left) */}
          <circle cx="215" cy="96" r="13" fill="#231922" stroke="#e87a35" strokeWidth="2" />
          <path d="M196 178 L206 114 L224 114 L236 178 Z" fill="#1e151e" stroke="#e87a35" strokeWidth="1.6" />
          <line x1="234" y1="138" x2="264" y2="104" stroke="#f5b841" strokeWidth="3" strokeLinecap="round" />
          {/* Translucent Cyan Echo silhouette (right) */}
          <circle cx="425" cy="92" r="14" fill="rgba(56,214,255,0.22)" stroke="#56c2e8" strokeWidth="2" />
          <path d="M402 178 L415 112 L435 112 L448 178 Z" fill="rgba(56,214,255,0.16)" stroke="#56c2e8" strokeWidth="1.8" />
          <circle cx="425" cy="134" r="46" fill="none" stroke="#56c2e8" strokeOpacity="0.35" strokeDasharray="4 5" />
          <line x1="80" y1="184" x2="560" y2="184" stroke="#56c2e8" strokeOpacity="0.28" strokeWidth="1.2" />
        </svg>
      );
    case 'frost_cloister':
      return (
        <svg viewBox="0 0 640 240" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sc-frost-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0a1622" />
              <stop offset="60%" stopColor="#162d40" />
              <stop offset="100%" stopColor="#0b111a" />
            </linearGradient>
          </defs>
          <rect width="640" height="240" fill="url(#sc-frost-bg)" />
          {/* Cathedral gothic frost arches */}
          <path d="M120 220 L120 84 Q165 36 210 84 L210 220" fill="none" stroke="#78d7f5" strokeOpacity="0.35" strokeWidth="2" />
          <path d="M250 220 L250 66 Q320 14 390 66 L390 220" fill="none" stroke="#9be8ff" strokeOpacity="0.52" strokeWidth="2.4" />
          <path d="M430 220 L430 84 Q475 36 520 84 L520 220" fill="none" stroke="#78d7f5" strokeOpacity="0.35" strokeWidth="2" />
          {/* Shattered ice bell shards */}
          <polygon points="320,70 344,122 320,152 296,122" fill="rgba(130,224,255,0.22)" stroke="#b3f0ff" strokeWidth="1.8" />
          <polygon points="274,116 286,102 292,130" fill="#8ce3ff" opacity="0.7" />
          <polygon points="366,112 354,132 372,138" fill="#8ce3ff" opacity="0.7" />
          <line x1="0" y1="214" x2="640" y2="214" stroke="#85dfff" strokeOpacity="0.35" strokeWidth="1.5" />
        </svg>
      );
    case 'void_campfire':
      return (
        <svg viewBox="0 0 640 240" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="sc-camp-fire" cx="50%" cy="76%" r="56%">
              <stop offset="0%" stopColor="#ff9c42" stopOpacity="0.48" />
              <stop offset="45%" stopColor="#35194a" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#08060e" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="640" height="240" fill="url(#sc-camp-fire)" />
          {/* Void floating monoliths */}
          <polygon points="88,42 114,54 106,126 80,114" fill="#181024" stroke="#b76cff" strokeOpacity="0.35" />
          <polygon points="532,34 560,48 548,122 522,108" fill="#181024" stroke="#b76cff" strokeOpacity="0.35" />
          {/* Campfire flame center */}
          <path d="M320 128 C334 150 338 172 320 184 C302 172 306 150 320 128 Z" fill="#f5b841" opacity="0.92" />
          <path d="M320 144 C328 158 330 172 320 180 C310 172 312 158 320 144 Z" fill="#fff2cc" />
          <line x1="294" y1="188" x2="346" y2="180" stroke="#5a3b2a" strokeWidth="4" strokeLinecap="round" />
          <line x1="298" y1="180" x2="344" y2="190" stroke="#472d20" strokeWidth="4" strokeLinecap="round" />
          {/* Ash (left) & Shadow (right) sitting across the fire */}
          <circle cx="222" cy="130" r="12" fill="#21161e" stroke="#ff9c54" strokeWidth="1.8" />
          <path d="M204 192 L212 146 L234 146 L246 192 Z" fill="#1a1219" stroke="#ff9c54" strokeWidth="1.5" />
          <circle cx="418" cy="130" r="12" fill="rgba(183,108,255,0.22)" stroke="#c07cff" strokeWidth="1.8" />
          <path d="M394 192 L406 146 L428 146 L436 192 Z" fill="rgba(183,108,255,0.16)" stroke="#c07cff" strokeWidth="1.5" />
          <ellipse cx="320" cy="196" rx="185" ry="18" fill="none" stroke="#c07cff" strokeOpacity="0.28" />
        </svg>
      );
    case 'nameless_bell':
    default:
      return (
        <svg viewBox="0 0 640 240" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="sc-nameless-bg" cx="50%" cy="48%" r="58%">
              <stop offset="0%" stopColor="#f5b841" stopOpacity="0.34" />
              <stop offset="48%" stopColor="#261336" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#07050b" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="640" height="240" fill="url(#sc-nameless-bg)" />
          {/* Astral halo behind Nameless Bell */}
          <circle cx="320" cy="112" r="96" fill="none" stroke="#f5b841" strokeOpacity="0.28" strokeWidth="1.4" />
          <circle cx="320" cy="112" r="74" fill="none" stroke="#b76cff" strokeOpacity="0.38" strokeWidth="1.2" strokeDasharray="3 6" />
          {/* Cracked colossal bell without clapper */}
          <path
            d="M258 172 C264 98 282 40 320 34 C358 40 376 98 382 172 L398 188 L242 188 Z"
            fill="#191220"
            stroke="#f5b841"
            strokeWidth="2.2"
          />
          {/* Luminous central fracture */}
          <path d="M320 52 L310 92 L328 120 L314 156 L324 186" fill="none" stroke="#fff0b8" strokeWidth="2.4" />
          {/* Echo silhouettes standing around the base */}
          <circle cx="176" cy="164" r="7" fill="rgba(86,194,232,0.5)" />
          <rect x="171" y="173" width="10" height="26" fill="rgba(86,194,232,0.35)" />
          <circle cx="464" cy="164" r="7" fill="rgba(192,124,255,0.5)" />
          <rect x="459" y="173" width="10" height="26" fill="rgba(192,124,255,0.35)" />
          <circle cx="212" cy="172" r="6" fill="rgba(245,184,65,0.45)" />
          <rect x="208" y="180" width="8" height="22" fill="rgba(245,184,65,0.3)" />
          <circle cx="428" cy="172" r="6" fill="rgba(86,194,232,0.45)" />
          <rect x="424" y="180" width="8" height="22" fill="rgba(86,194,232,0.3)" />
        </svg>
      );
  }
}

export function StoryCutsceneModal({
  initialChapterId,
  allowChapterSelect,
  onFinish,
}: StoryCutsceneModalProps) {
  const [chapterId, setChapterId] = useState<StoryChapter['id']>(initialChapterId);
  const [beatIdx, setBeatIdx] = useState(0);

  const chapter = STORY_CHAPTERS[chapterId];
  const beat = chapter.beats[Math.min(beatIdx, chapter.beats.length - 1)];
  const isLastBeat = beatIdx >= chapter.beats.length - 1;

  useEffect(() => {
    setChapterId(initialChapterId);
    setBeatIdx(0);
  }, [initialChapterId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onFinish();
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight') {
        e.preventDefault();
        if (beatIdx < chapter.beats.length - 1) {
          setBeatIdx((i) => i + 1);
        } else {
          onFinish();
        }
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setBeatIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beatIdx, chapter.beats.length, onFinish]);

  return (
    <div
      data-testid="story-cutscene-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060408]/92 p-3 sm:p-5"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col border border-[#d49b4b]/45 bg-[#100c15] text-[#f3e6d3] shadow-2xl">
        {/* Top Letterbox Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d49b4b]/25 bg-[#0b080f] px-4 py-3 sm:px-6">
          <div>
            <div className="text-[11px] tracking-[0.22em] text-[#e8a968]">{chapter.actLabel}</div>
            <h2 className="font-display text-lg font-bold tracking-wider text-[#f8ecd9] sm:text-xl">
              {chapter.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-num text-xs text-[#9f8f7c]">
              {beatIdx + 1} / {chapter.beats.length}
            </span>
            <button
              type="button"
              onClick={onFinish}
              aria-label="關閉劇情"
              className="flex h-8 w-8 items-center justify-center border border-[#d49b4b]/30 text-[#c9b7a0] hover:border-[#e87a35] hover:text-white"
            >
              <CloseIcon size={15} />
            </button>
          </div>
        </div>

        {/* Theater Mode Chapter Selector */}
        {allowChapterSelect && (
          <div className="flex flex-wrap gap-1.5 border-b border-[#d49b4b]/20 bg-[#14101a] px-4 py-2.5 sm:px-6">
            {STORY_CHAPTER_LIST.map((ch) => {
              const active = ch.id === chapterId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setChapterId(ch.id);
                    setBeatIdx(0);
                  }}
                  className={`border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-[#e87a35] bg-[#261a28] text-[#fff1dd]'
                      : 'border-[#d49b4b]/20 bg-[#120e16] text-[#a99884] hover:text-white'
                  }`}
                >
                  {ch.title}
                </button>
              );
            })}
          </div>
        )}

        {/* Cinematic Visual Frame */}
        <div className="relative h-48 w-full overflow-hidden border-b border-[#d49b4b]/25 bg-[#09070d] sm:h-64">
          <CutsceneArtwork backdrop={beat.backdrop} accent={beat.speakerColor} />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-[#09070d]/90 to-transparent px-4 py-2.5 sm:px-6">
            <span className="font-mono-num text-[11px] tracking-widest text-[#cbb9a3]">
              {beat.shotLabel}
            </span>
            <span className="text-[11px] text-[#8f8171]">{chapter.subtitle}</span>
          </div>
          {/* Beat Progress Bar */}
          <div className="absolute inset-x-0 bottom-0 flex gap-1 px-4 pb-2 sm:px-6">
            {chapter.beats.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                aria-label={`跳至第 ${idx + 1} 幕`}
                onClick={() => setBeatIdx(idx)}
                className="h-1 flex-1 transition-colors"
                style={{
                  backgroundColor: idx <= beatIdx ? beat.speakerColor : 'rgba(255,255,255,0.16)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Script & Dialogue Box */}
        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 shrink-0"
                style={{ backgroundColor: beat.speakerColor }}
              />
              <span className="text-sm font-bold tracking-wider" style={{ color: beat.speakerColor }}>
                {beat.speaker}
              </span>
            </div>
            <p className="mt-3 min-h-[68px] text-base leading-relaxed text-[#f7ebd9] sm:text-lg">
              {beat.text}
            </p>
            <p className="mt-3 border-l-2 border-[#d49b4b]/40 pl-3 text-xs italic text-[#a89884]">
              {beat.stageNote}
            </p>
          </div>

          {/* Controls */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#d49b4b]/20 pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={beatIdx === 0}
                onClick={() => setBeatIdx((i) => Math.max(0, i - 1))}
                className="border border-[#d49b4b]/30 px-3.5 py-2 text-xs text-[#cbb9a3] hover:border-[#e87a35] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                上一分鏡
              </button>
              <button
                type="button"
                onClick={onFinish}
                className="border border-[#d49b4b]/25 px-3.5 py-2 text-xs text-[#9f8f7d] hover:border-[#d49b4b]/60 hover:text-white"
              >
                {allowChapterSelect ? '關閉劇場' : '略過過場'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (isLastBeat) onFinish();
                else setBeatIdx((i) => i + 1);
              }}
              className="flex items-center gap-2 border border-[#f4a261] bg-[#c95b1e] px-5 py-2 text-xs font-bold tracking-wider text-white hover:bg-[#dc6a28]"
            >
              <PlayIcon size={13} />
              <span>{isLastBeat ? (allowChapterSelect ? '完成觀賞' : '踏入深淵') : '下一分鏡'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
