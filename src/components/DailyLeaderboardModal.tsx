import { useMemo, useState } from 'react';
import { CHARACTERS } from '../game/data/characters';
import { getLocalizedCharacter, getUiStrings } from '../game/i18n';
import { loadLeaderboard } from '../game/rules';
import type { CharacterId, LeaderboardEntry, LocaleCode } from '../game/types';
import { CloseIcon, EmberCoinIcon, PlayIcon, TrophyIcon } from './Icons';

interface DailyLeaderboardModalProps {
  locale?: LocaleCode;
  dailyLabel: string;
  dailySeed: number;
  dailyCharId: CharacterId;
  onStartDailyChallenge: () => void;
  onClose: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DailyLeaderboardModal({
  locale,
  dailyLabel,
  dailySeed,
  dailyCharId,
  onStartDailyChallenge,
  onClose,
}: DailyLeaderboardModalProps) {
  const t = getUiStrings(locale);
  const [category, setCategory] = useState<LeaderboardEntry['category']>('daily');
  const dailyChar = CHARACTERS[dailyCharId];
  const dailyCharLoc = getLocalizedCharacter(dailyCharId, locale);

  const categoryTabs: Array<{ id: LeaderboardEntry['category']; label: string; metricHint: string }> = [
    { id: 'daily', label: t.lbTabDaily, metricHint: t.lbTabDailyHint },
    { id: 'speedrun', label: t.lbTabSpeedrun, metricHint: t.lbTabSpeedrunHint },
    { id: 'no_hit', label: t.lbTabNoHit, metricHint: t.lbTabNoHitHint },
    { id: 'echo_master', label: t.lbTabEcho, metricHint: t.lbTabEchoHint },
  ];

  const entries = useMemo(() => {
    const all = loadLeaderboard(dailyLabel).filter((e) => e.category === category);
    return [...all].sort((a, b) => {
      if (category === 'echo_master') {
        return b.echoesDetonated - a.echoesDetonated || a.clearTimeSec - b.clearTimeSec;
      }
      if (category === 'no_hit') {
        return a.damageTaken - b.damageTaken || a.clearTimeSec - b.clearTimeSec;
      }
      return a.clearTimeSec - b.clearTimeSec;
    });
  }, [category, dailyLabel]);

  const activeTab = categoryTabs.find((tab) => tab.id === category) ?? categoryTabs[0];

  return (
    <div
      data-testid="daily-leaderboard-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/85 p-3 sm:p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col border border-[#f5b841]/45 bg-[#120e16] text-[#f3e6d3] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#d49b4b]/25 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <TrophyIcon size={20} className="text-[#f5b841]" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-wider text-[#f8ecd9] sm:text-xl">
                {t.lbTitle}
              </h2>
              <p className="text-xs text-[#a99884]">{t.lbSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.lbCloseAria}
            className="flex h-8 w-8 items-center justify-center border border-[#d49b4b]/30 text-[#c9b7a0] hover:border-[#e87a35] hover:text-white"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {/* Today's Daily Challenge Briefing Card */}
        <div className="border-b border-[#d49b4b]/25 bg-[#18121f] px-5 py-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-[#f5b841]/60 bg-[#2a2012] px-2 py-0.5 text-[10px] font-bold text-[#ffe399]">
                  {t.lbSeedBadge} {dailyLabel}
                </span>
                <span className="font-mono-num text-[11px] text-[#9e8e7b]">
                  SEED #{dailySeed}
                </span>
              </div>
              <div className="text-sm font-bold text-[#f7ebd9]">
                {t.lbAssignedChar}：<span style={{ color: dailyChar.accentHex }}>{dailyCharLoc.name}</span>
                <span className="ml-2 text-xs font-normal text-[#56c2e8]">{dailyCharLoc.role}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#cbb9a3]">
                <span className="flex items-center gap-1 text-[#f5b841]">
                  <EmberCoinIcon size={13} />
                  {t.lbDailyBonus}
                </span>
                <span>· {t.lbDailyRule}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartDailyChallenge}
              className="flex shrink-0 items-center justify-center gap-2 border border-[#f5b841] bg-[#c95b1e] px-5 py-3 text-xs font-bold tracking-wider text-white shadow-[0_0_24px_rgba(232,122,53,0.35)] hover:bg-[#dc6a28]"
            >
              <PlayIcon size={14} />
              <span>{t.lbStartDaily}</span>
            </button>
          </div>
        </div>

        {/* 4-Category Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d49b4b]/20 bg-[#14101a] px-5 py-3 sm:px-6">
          <div className="flex flex-wrap gap-1.5">
            {categoryTabs.map((tab) => {
              const active = tab.id === category;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#f5b841] bg-[#282016] text-[#fff1cb]'
                      : 'border-[#d49b4b]/20 bg-[#120e16] text-[#a99884] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#9b8b78]">{activeTab.metricHint}</span>
        </div>

        {/* Ranked Entries Table */}
        <div className="ember-scroll flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="overflow-x-auto border border-[#d49b4b]/25">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#d49b4b]/25 bg-[#181320] text-[11px] text-[#b4a38d]">
                  <th className="px-3 py-2.5">{t.lbColRank}</th>
                  <th className="px-3 py-2.5">{t.lbColPlayer}</th>
                  <th className="px-3 py-2.5">{t.lbColChar}</th>
                  <th className="px-3 py-2.5 text-right">{t.lbColTime}</th>
                  <th className="px-3 py-2.5 text-right">{t.lbColDmg}</th>
                  <th className="px-3 py-2.5 text-right">{t.lbColDetonate}</th>
                  <th className="px-3 py-2.5 text-right">{t.lbColKills}</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((row, idx) => {
                  const char = CHARACTERS[row.characterId] ?? CHARACTERS.keeper;
                  const charLoc = getLocalizedCharacter(char.id, locale);
                  return (
                    <tr
                      key={row.id}
                      className={`border-b border-[#d49b4b]/15 ${
                        row.isPlayer ? 'bg-[#261a14] text-[#fff2dc]' : 'bg-[#130f18] text-[#e5d5c0]'
                      }`}
                    >
                      <td className="font-mono-num px-3 py-2.5 font-bold text-[#f5b841]">
                        #{idx + 1}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">
                        <span>{row.playerName}</span>
                        {row.isPlayer && (
                          <span className="ml-2 border border-[#56c2e8]/60 bg-[#132533] px-1.5 py-0.5 text-[10px] text-[#8be3ff]">
                            {t.lbSelfBadge}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5" style={{ color: char.accentHex }}>
                        {charLoc.name}
                      </td>
                      <td className="font-mono-num px-3 py-2.5 text-right font-semibold">
                        {formatTime(row.clearTimeSec)}
                      </td>
                      <td className="font-mono-num px-3 py-2.5 text-right">
                        {row.damageTaken === 0 ? (
                          <span className="font-bold text-[#56c2e8]">{t.lbNoHitTag}</span>
                        ) : (
                          row.damageTaken
                        )}
                      </td>
                      <td className="font-mono-num px-3 py-2.5 text-right text-[#56c2e8]">
                        {row.echoesDetonated}
                      </td>
                      <td className="font-mono-num px-3 py-2.5 text-right">{row.kills}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-[#8f8070]">{t.lbFooterNote}</p>
        </div>
      </div>
    </div>
  );
}
