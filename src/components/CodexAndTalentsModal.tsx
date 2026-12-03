import { useMemo, useState } from 'react';
import { ENEMY_LIST } from '../game/data/enemies';
import { ACHIEVEMENTS, LORE_FRAGMENTS, TALENT_NODES } from '../game/data/progression';
import { RELICS, WEAPON_AFFIXES } from '../game/data/relics';
import { LAYER_THEMES, ROOMS } from '../game/data/rooms';
import { getRarityColor, getRarityLabel } from '../game/rules';
import type { LayerId, MetaSaveData, Rarity, RelicDefinition, TalentNode, WeaponAffix } from '../game/types';
import {
  BookIcon,
  CloseIcon,
  EmberCoinIcon,
  PlayIcon,
  SkullIcon,
  TalentTreeIcon,
  TrophyIcon,
} from './Icons';

interface CodexAndTalentsModalProps {
  initialMode: 'talents' | 'codex';
  meta: MetaSaveData;
  onUnlockTalent: (node: TalentNode) => void;
  onResetTalents: () => void;
  onOpenStoryTheater?: () => void;
  onClose: () => void;
}

const ECHO_INTERACTION_LABELS: Record<string, { label: string; color: string }> = {
  A: { label: 'A 型 · 被殘影嘲諷吸引', color: '#56c2e8' },
  B: { label: 'B 型 · 主動擊碎殘影', color: '#e87a35' },
  C: { label: 'C 型 · 無視殘影直擊本體', color: '#c07cff' },
  D: { label: 'D 型 · 引導奪取殘影（可打斷）', color: '#e84855' },
  BOSS_MIXED: { label: '首領 · 多階段複合殘影反制', color: '#f5b841' },
};

const RELIC_CAT_LABELS: Record<RelicDefinition['category'] | 'all', string> = {
  all: '全部',
  echo: '殘影強化',
  element: '元素強化',
  survival: '防禦生存',
  economy: '經濟資源',
  weapon: '武器技能',
  cursed: '詛咒遺物',
};

const AFFIX_POOL_LABELS: Record<WeaponAffix['pool'] | 'all', string> = {
  all: '全部詞條',
  attack: '攻擊強化',
  element: '元素附魔',
  echo: '殘影聯動',
  survival: '防禦生存',
};

const ROOM_TYPE_LABELS: Record<string, string> = {
  combat: '戰鬥',
  elite: '菁英',
  event: '事件',
  shop: '商店',
  rest: '休息',
  boss: '首領',
};

export function CodexAndTalentsModal({
  initialMode,
  meta,
  onUnlockTalent,
  onResetTalents,
  onOpenStoryTheater,
  onClose,
}: CodexAndTalentsModalProps) {
  const [mode, setMode] = useState<'talents' | 'codex'>(initialMode);
  const [talentBranch, setTalentBranch] = useState<'survival' | 'echo' | 'element'>('echo');
  const [codexTab, setCodexTab] = useState<
    'enemies' | 'relics' | 'affixes' | 'rooms' | 'lore' | 'achievements'
  >('enemies');
  const [relicCat, setRelicCat] = useState<RelicDefinition['category'] | 'all'>('all');
  const [relicRarity, setRelicRarity] = useState<Rarity | 'all'>('all');
  const [affixPool, setAffixPool] = useState<WeaponAffix['pool'] | 'all'>('all');
  const [roomLayerFilter, setRoomLayerFilter] = useState<LayerId | 'all'>('all');
  const [selectedLoreId, setSelectedLoreId] = useState<string>(LORE_FRAGMENTS[0].id);

  const unlockedTalentSet = useMemo(() => new Set(meta.unlockedTalents), [meta.unlockedTalents]);
  const discoveredEnemySet = useMemo(() => new Set(meta.discoveredEnemies), [meta.discoveredEnemies]);
  const collectedRelicSet = useMemo(() => new Set(meta.collectedRelics), [meta.collectedRelics]);
  const unlockedLoreSet = useMemo(() => new Set(meta.unlockedLore), [meta.unlockedLore]);
  const unlockedAchSet = useMemo(() => new Set(meta.unlockedAchievements), [meta.unlockedAchievements]);

  const branchNodes = useMemo(
    () => TALENT_NODES.filter((n) => n.branch === talentBranch),
    [talentBranch],
  );

  const filteredRelics = useMemo(() => {
    return RELICS.filter((r) => {
      if (relicCat !== 'all' && r.category !== relicCat) return false;
      if (relicRarity !== 'all' && r.rarity !== relicRarity) return false;
      return true;
    });
  }, [relicCat, relicRarity]);

  const filteredAffixes = useMemo(() => {
    if (affixPool === 'all') return WEAPON_AFFIXES;
    return WEAPON_AFFIXES.filter((a) => a.pool === affixPool);
  }, [affixPool]);

  const filteredRooms = useMemo(() => {
    if (roomLayerFilter === 'all') return ROOMS;
    return ROOMS.filter((rm) => rm.layer === roomLayerFilter);
  }, [roomLayerFilter]);

  const activeLore = LORE_FRAGMENTS.find((l) => l.id === selectedLoreId) ?? LORE_FRAGMENTS[0];

  const isTierUnlocked = (branch: TalentNode['branch'], tier: number) => {
    if (tier === 1) return true;
    return TALENT_NODES.some(
      (n) => n.branch === branch && n.tier === tier - 1 && unlockedTalentSet.has(n.id),
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/85 p-4">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col border border-[#d49b4b]/40 bg-[#120e16] text-[#f3e6d3] shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d49b4b]/25 px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMode('talents')}
              className={`flex items-center gap-2 border px-4 py-2 text-xs font-bold tracking-wider transition-colors ${
                mode === 'talents'
                  ? 'border-[#56c2e8] bg-[#162734] text-[#e0f6ff]'
                  : 'border-[#d49b4b]/25 bg-[#17121d] text-[#b4a38d] hover:text-white'
              }`}
            >
              <TalentTreeIcon size={15} />
              <span>天賦樹 ({meta.unlockedTalents.length}/45)</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('codex')}
              className={`flex items-center gap-2 border px-4 py-2 text-xs font-bold tracking-wider transition-colors ${
                mode === 'codex'
                  ? 'border-[#f5b841] bg-[#2a2114] text-[#fff0c8]'
                  : 'border-[#d49b4b]/25 bg-[#17121d] text-[#b4a38d] hover:text-white'
              }`}
            >
              <BookIcon size={15} />
              <span>深淵圖鑑與成就</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border border-[#f5b841]/40 bg-[#1c1610] px-3 py-1.5 text-xs">
              <EmberCoinIcon size={15} className="text-[#f5b841]" />
              <span className="text-[#c5b39c]">持有灰燼</span>
              <span className="font-mono-num font-bold text-[#f5b841]">{meta.ash}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉"
              className="flex h-8 w-8 items-center justify-center border border-[#d49b4b]/30 text-[#c9b7a0] hover:border-[#e87a35] hover:text-white"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>

        {/* Content */}
        {mode === 'talents' ? (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Branch Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d49b4b]/20 bg-[#15111b] px-6 py-3">
              <div className="flex gap-2">
                {[
                  { id: 'survival' as const, label: '生存分支（生命與護盾）', color: '#e87a35' },
                  { id: 'echo' as const, label: '殘影分支（共鳴與爆破）', color: '#56c2e8' },
                  { id: 'element' as const, label: '元素分支（燼霜影精通）', color: '#c07cff' },
                ].map((br) => {
                  const count = TALENT_NODES.filter(
                    (n) => n.branch === br.id && unlockedTalentSet.has(n.id),
                  ).length;
                  const active = talentBranch === br.id;
                  return (
                    <button
                      key={br.id}
                      type="button"
                      onClick={() => setTalentBranch(br.id)}
                      className={`border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active ? 'bg-[#211a29] text-white' : 'border-[#d49b4b]/20 text-[#a99884] hover:text-white'
                      }`}
                      style={active ? { borderColor: br.color } : undefined}
                    >
                      {br.label} ({count}/15)
                    </button>
                  );
                })}
              </div>

              {meta.unlockedTalents.length > 0 && (
                <button
                  type="button"
                  onClick={onResetTalents}
                  className="border border-[#e84855]/45 bg-[#261218] px-3 py-1.5 text-xs text-[#ffb3b9] hover:bg-[#381822]"
                >
                  重置天賦並退還全額灰燼
                </button>
              )}
            </div>

            {/* 5 Tiers × 3 Columns Tree */}
            <div className="ember-scroll flex-1 overflow-y-auto p-6">
              <div className="mx-auto max-w-4xl space-y-3">
                {[1, 2, 3, 4, 5].map((tier) => {
                  const tierReady = isTierUnlocked(talentBranch, tier);
                  const rowNodes = branchNodes
                    .filter((n) => n.tier === tier)
                    .sort((a, b) => a.col - b.col);
                  return (
                    <div key={tier} className="grid grid-cols-12 items-center gap-3">
                      <div className="col-span-12 sm:col-span-2">
                        <div className="font-mono-num text-xs font-bold text-[#c7b59e]">
                          第 {tier} 層
                        </div>
                        <div className="text-[10px] text-[#857666]">
                          {tierReady ? '可解鎖' : '需先解鎖上層'}
                        </div>
                      </div>
                      <div className="col-span-12 grid grid-cols-1 gap-2.5 sm:col-span-10 sm:grid-cols-3">
                        {rowNodes.map((node) => {
                          const owned = unlockedTalentSet.has(node.id);
                          const canBuy = !owned && tierReady && meta.ash >= node.cost;
                          return (
                            <button
                              key={node.id}
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onUnlockTalent(node)}
                              className={`flex flex-col justify-between border p-3 text-left transition-colors ${
                                owned
                                  ? 'border-[#56c2e8] bg-[#14232e] text-[#e8f8ff]'
                                  : canBuy
                                    ? 'border-[#d49b4b]/55 bg-[#1b1522] text-[#f5e7d3] hover:border-[#f5b841] hover:bg-[#261d2f]'
                                    : 'border-[#2f2736] bg-[#141019] text-[#8d7f70] opacity-70'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold">{node.name}</span>
                                  <span
                                    className={`font-mono-num text-[11px] font-semibold ${
                                      owned
                                        ? 'text-[#56c2e8]'
                                        : canBuy
                                          ? 'text-[#f5b841]'
                                          : 'text-[#786b5e]'
                                    }`}
                                  >
                                    {owned ? '已精通' : `${node.cost} 灰燼`}
                                  </span>
                                </div>
                                <p className="mt-1.5 text-[11px] leading-snug opacity-90">
                                  {node.description}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* CODEX VIEW */
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Codex Subtabs (All 6 GDD Catalogs) */}
            <div className="flex flex-wrap gap-2 border-b border-[#d49b4b]/20 bg-[#15111b] px-6 py-3">
              {[
                { id: 'enemies' as const, label: `敵人名錄 (${discoveredEnemySet.size}/${ENEMY_LIST.length})` },
                { id: 'relics' as const, label: `遺物圖鑑 (${collectedRelicSet.size}/${RELICS.length})` },
                { id: 'affixes' as const, label: `武器詞條 (${WEAPON_AFFIXES.length})` },
                { id: 'rooms' as const, label: `手工房間 (${ROOMS.length})` },
                { id: 'lore' as const, label: `敘事檔案 (${unlockedLoreSet.size}/${LORE_FRAGMENTS.length})` },
                { id: 'achievements' as const, label: `成就獎盃 (${unlockedAchSet.size}/${ACHIEVEMENTS.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCodexTab(t.id)}
                  className={`border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    codexTab === t.id
                      ? 'border-[#e87a35] bg-[#241926] text-white'
                      : 'border-[#d49b4b]/20 text-[#a99884] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="ember-scroll flex-1 overflow-y-auto p-6">
              {/* Enemies Tab (All 20) */}
              {codexTab === 'enemies' && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {ENEMY_LIST.map((en) => {
                    const seen = discoveredEnemySet.has(en.id);
                    const echoInfo = ECHO_INTERACTION_LABELS[en.echoInteraction];
                    return (
                      <div
                        key={en.id}
                        className="border border-[#d49b4b]/25 bg-[#16121d] p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <SkullIcon size={16} style={{ color: en.accentHex }} />
                            <div>
                              <div className="text-sm font-bold text-[#f7ebd9]">
                                {en.name}{' '}
                                <span className="text-[11px] font-normal text-[#8e7f6f]">
                                  {en.enName}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#a99884]">
                                {en.tier === 'boss'
                                  ? '層首領'
                                  : en.tier === 'elite'
                                    ? '菁英敵人'
                                    : '普通敵人'}{' '}
                                · 出沒於第 {en.layers.join(' / ')} 層
                                {seen ? ' · 已遭遇' : ' · 檔案預覽'}
                              </div>
                            </div>
                          </div>
                          <div className="font-mono-num text-right text-[11px] text-[#d9c7b0]">
                            <div>HP {en.hp}</div>
                            <div>ATK {en.damage}</div>
                          </div>
                        </div>

                        <div
                          className="mt-2 inline-block border px-2 py-0.5 text-[10px] font-semibold"
                          style={{ borderColor: echoInfo.color, color: echoInfo.color }}
                        >
                          {echoInfo.label}
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-[#cbb9a3]">
                          {en.behaviorSummary}
                        </p>
                        <p className="mt-1.5 border-l-2 border-[#56c2e8]/60 pl-2 text-[11px] text-[#9ad9f2]">
                          克制要點：{en.counterTip}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Relics Tab (All 86) */}
              {codexTab === 'relics' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {(Object.keys(RELIC_CAT_LABELS) as Array<RelicDefinition['category'] | 'all'>).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setRelicCat(cat)}
                          className={`border px-2.5 py-1 text-xs ${
                            relicCat === cat
                              ? 'border-[#e87a35] bg-[#241926] text-white'
                              : 'border-[#d49b4b]/20 text-[#a99884]'
                          }`}
                        >
                          {RELIC_CAT_LABELS[cat]}
                        </button>
                      ),
                    )}
                    <div className="mx-2 h-4 w-[1px] bg-[#d49b4b]/25" />
                    {(['all', 'white', 'blue', 'purple', 'gold', 'cursed'] as const).map((rar) => (
                      <button
                        key={rar}
                        type="button"
                        onClick={() => setRelicRarity(rar)}
                        className={`border px-2.5 py-1 text-xs ${
                          relicRarity === rar
                            ? 'border-[#f5b841] bg-[#282016] text-white'
                            : 'border-[#d49b4b]/20 text-[#a99884]'
                        }`}
                      >
                        {rar === 'all' ? '全稀有度' : getRarityLabel(rar)}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredRelics.map((r) => {
                      const owned = collectedRelicSet.has(r.id);
                      return (
                        <div
                          key={r.id}
                          className="border border-[#d49b4b]/25 bg-[#16121d] p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="text-xs font-bold"
                              style={{ color: getRarityColor(r.rarity) }}
                            >
                              {r.name}
                            </span>
                            <span className="text-[10px] text-[#8d7f6e]">
                              {owned ? '已收集' : getRarityLabel(r.rarity)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-[#ddd0be]">{r.effectText}</p>
                          {r.tradeoffText !== '無' && (
                            <p className="mt-1 text-[11px] text-[#e8767e]">
                              代價：{r.tradeoffText}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Weapon Affixes Tab (All 50) */}
              {codexTab === 'affixes' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(AFFIX_POOL_LABELS) as Array<WeaponAffix['pool'] | 'all'>).map((pl) => (
                      <button
                        key={pl}
                        type="button"
                        onClick={() => setAffixPool(pl)}
                        className={`border px-3 py-1 text-xs ${
                          affixPool === pl
                            ? 'border-[#e87a35] bg-[#241926] text-white'
                            : 'border-[#d49b4b]/20 text-[#a99884]'
                        }`}
                      >
                        {AFFIX_POOL_LABELS[pl]}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredAffixes.map((af) => (
                      <div key={af.id} className="border border-[#d49b4b]/25 bg-[#16121d] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-xs font-bold"
                            style={{ color: getRarityColor(af.rarity) }}
                          >
                            [{af.id}] {af.name}
                          </span>
                          <span className="text-[10px] text-[#9b8c78]">
                            {AFFIX_POOL_LABELS[af.pool]} · {getRarityLabel(af.rarity)}
                          </span>
                        </div>
                        <div className="font-mono-num mt-1.5 text-xs text-[#e5d6c2]">
                          數值區間：+{af.minValue} ~ +{af.maxValue}
                          {af.unit === 'flat' ? '' : af.unit}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Handcrafted Rooms Tab (All 49) */}
              {codexTab === 'rooms' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(['all', 1, 2, 3] as const).map((ly) => (
                      <button
                        key={String(ly)}
                        type="button"
                        onClick={() => setRoomLayerFilter(ly)}
                        className={`border px-3 py-1 text-xs ${
                          roomLayerFilter === ly
                            ? 'border-[#56c2e8] bg-[#142532] text-white'
                            : 'border-[#d49b4b]/20 text-[#a99884]'
                        }`}
                      >
                        {ly === 'all' ? '全部三層 (49)' : `第 ${ly} 層 · ${LAYER_THEMES[ly].name}`}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {filteredRooms.map((rm) => (
                      <div key={rm.id} className="border border-[#d49b4b]/25 bg-[#16121d] p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono-num mr-1.5 text-[11px] text-[#e8a968]">
                              {rm.id}
                            </span>
                            <span className="text-xs font-bold text-[#f7ebd9]">{rm.name}</span>
                          </div>
                          <span className="border border-[#56c2e8]/45 px-1.5 py-0.5 text-[10px] text-[#95e2ff]">
                            {ROOM_TYPE_LABELS[rm.type] ?? rm.type} · {rm.size}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-[#c7b59e]">{rm.terrainFeature}</p>
                        <div className="font-mono-num mt-2 flex flex-wrap gap-3 text-[10px] text-[#928270]">
                          <span>場地 {rm.widthMeters}m × {rm.depthMeters}m</span>
                          <span>波次 {rm.waves.length}</span>
                          <span>餘燼獎勵 {rm.emberReward}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lore Tab (All 30) */}
              {codexTab === 'lore' && (
                <div className="space-y-4">
                  {onOpenStoryTheater && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border border-[#c07cff]/35 bg-[#1b1326] px-4 py-3">
                      <div>
                        <div className="text-xs font-bold text-[#ebd3ff]">主線劇情與過場動畫劇場</div>
                        <div className="text-[11px] text-[#b49ec7]">
                          隨時重溫開場 7 分鏡、第一／二幕終章、虛空營火真相對話與無名之鐘決戰劇本
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenStoryTheater}
                        className="flex items-center gap-1.5 border border-[#c07cff] bg-[#311d4a] px-3.5 py-1.5 text-xs font-semibold text-[#f3e5ff] hover:bg-[#412761]"
                      >
                        <PlayIcon size={12} />
                        <span>開啟劇情劇場</span>
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="space-y-1.5 lg:col-span-5">
                      {LORE_FRAGMENTS.map((lore) => {
                        const unlocked = unlockedLoreSet.has(lore.id);
                        const active = lore.id === activeLore.id;
                        return (
                          <button
                            key={lore.id}
                            type="button"
                            onClick={() => setSelectedLoreId(lore.id)}
                            className={`flex w-full items-center justify-between border px-3 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'border-[#e87a35] bg-[#241926] text-white'
                                : 'border-[#d49b4b]/20 bg-[#15111b] text-[#c7b59e] hover:border-[#d49b4b]/50'
                            }`}
                          >
                            <span className="truncate font-semibold">
                              [{lore.id}] {lore.title}
                            </span>
                            <span
                              className={`ml-2 shrink-0 text-[10px] ${
                                unlocked ? 'text-[#56c2e8]' : 'text-[#7c6e5e]'
                              }`}
                            >
                              {unlocked ? '已解鎖' : '線索'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="border border-[#d49b4b]/30 bg-[#16121d] p-5 lg:col-span-7">
                      <div className="text-xs tracking-wider text-[#e8a968]">
                        檔案編號 {activeLore.id} · 來源：{activeLore.sourceHint}
                      </div>
                      <h3 className="font-display mt-1 text-xl font-bold text-[#f7ebd9]">
                        {activeLore.title}
                      </h3>
                      <p className="mt-2 text-xs italic text-[#9ecbe0]">{activeLore.summary}</p>
                      <div className="mt-4 border-t border-[#d49b4b]/20 pt-4 text-sm leading-7 text-[#e6d7c3]">
                        {unlockedLoreSet.has(activeLore.id)
                          ? activeLore.fullText
                          : `${activeLore.fullText}\n\n（提示：於實戰中達成「${activeLore.sourceHint}」可將此檔案正式登錄至永久收藏進度。）`}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Achievements Tab (All 40) */}
              {codexTab === 'achievements' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const done = unlockedAchSet.has(ach.id);
                    const tierColor =
                      ach.tier === 'platinum'
                        ? '#7be3ff'
                        : ach.tier === 'gold'
                          ? '#f5b841'
                          : ach.tier === 'silver'
                            ? '#cbd5e1'
                            : '#cd8b59';
                    return (
                      <div
                        key={ach.id}
                        className={`flex items-start justify-between gap-3 border p-3.5 ${
                          done
                            ? 'border-[#f5b841]/55 bg-[#201a16]'
                            : 'border-[#d49b4b]/20 bg-[#15111b]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <TrophyIcon size={17} style={{ color: done ? tierColor : '#5e5348' }} />
                          <div>
                            <div className="text-xs font-bold text-[#f7ebd9]">{ach.name}</div>
                            <div className="mt-0.5 text-[11px] text-[#b4a38d]">{ach.condition}</div>
                          </div>
                        </div>
                        <span
                          className="shrink-0 font-mono-num text-[10px] font-semibold"
                          style={{ color: done ? tierColor : '#7c6e5e' }}
                        >
                          {done ? '已達成' : '未達成'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
