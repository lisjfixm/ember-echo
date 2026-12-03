import { useState } from 'react';
import { CHARACTERS, WEAPONS } from '../game/data/characters';
import { OLD_ASH_DIALOGUES } from '../game/data/progression';
import { RELIC_MAP } from '../game/data/relics';
import { LAYER_THEMES, ROOM_MAP } from '../game/data/rooms';
import { getElementLabel, getRarityColor, getRarityLabel } from '../game/rules';
import type {
  ComputedPlayerStats,
  EventChoice,
  EventDefinition,
  EquippedWeapon,
  HudSnapshot,
  LayerId,
  RoomType,
  RunMapNode,
  ShopItem,
} from '../game/types';
import {
  BladeIcon,
  CampfireIcon,
  CloseIcon,
  EmberCoinIcon,
  FlameIcon,
  LanternIcon,
  ScrollIcon,
  ShieldIcon,
  SkullIcon,
} from './Icons';
import {
  BossCathedralCrest,
  CampfireShrineIllustration,
  EliteBountyCrest,
  EventAstrolabeCrest,
  EventTarotIllustration,
  OldAshStallIllustration,
  RestHearthCrest,
  ShopLanternCrest,
} from './RoomArtwork';

function RoomTypeIcon({ type, size = 16 }: { type: RoomType; size?: number }) {
  switch (type) {
    case 'combat':
      return <BladeIcon size={size} className="text-[#e87a35]" />;
    case 'elite':
      return <SkullIcon size={size} className="text-[#f5b841]" />;
    case 'boss':
      return <SkullIcon size={size} className="text-[#e84855]" />;
    case 'shop':
      return <LanternIcon size={size} className="text-[#f5b841]" />;
    case 'event':
      return <ScrollIcon size={size} className="text-[#b76cff]" />;
    case 'rest':
      return <CampfireIcon size={size} className="text-[#56c2e8]" />;
  }
}

function getRoomTypeLabel(type: RoomType): string {
  switch (type) {
    case 'combat':
      return '戰鬥房';
    case 'elite':
      return '菁英房';
    case 'boss':
      return '層首領';
    case 'shop':
      return '老灰商店';
    case 'event':
      return '祭壇事件';
    case 'rest':
      return '營火休整';
  }
}

function getRoomAccentHex(type: RoomType): string {
  switch (type) {
    case 'combat':
      return '#e87a35';
    case 'elite':
      return '#f5b841';
    case 'boss':
      return '#e84855';
    case 'shop':
      return '#f5b841';
    case 'event':
      return '#b76cff';
    case 'rest':
      return '#56c2e8';
  }
}

// === 1. Full 3-Layer Interactive Expedition Map Modal ===
interface NodeMapModalProps {
  layer: LayerId;
  nodes: RunMapNode[];
  allLayerMaps?: Record<LayerId, RunMapNode[]>;
  currentNodeId: string;
  canAdvance: boolean;
  isPreviewOnly?: boolean;
  onSelectNextNode: (node: RunMapNode) => void;
  onClose: () => void;
}

export function NodeMapModal({
  layer,
  nodes,
  allLayerMaps,
  currentNodeId,
  canAdvance,
  isPreviewOnly = false,
  onSelectNextNode,
  onClose,
}: NodeMapModalProps) {
  const [viewedLayer, setViewedLayer] = useState<LayerId>(layer);
  const displayedNodes = allLayerMaps?.[viewedLayer] ?? (viewedLayer === layer ? nodes : []);
  const isViewingCurrentLayer = !isPreviewOnly && viewedLayer === layer;
  const currentNode = isViewingCurrentLayer
    ? displayedNodes.find((n) => n.nodeId === currentNodeId)
    : undefined;
  const selectableIds = new Set(
    isViewingCurrentLayer && canAdvance && currentNode ? currentNode.nextNodeIds : [],
  );

  const [inspectedNodeId, setInspectedNodeId] = useState<string>(
    currentNode?.nextNodeIds[0] ?? currentNodeId ?? displayedNodes[0]?.nodeId ?? '',
  );

  const inspectedNode =
    displayedNodes.find((n) => n.nodeId === inspectedNodeId) ??
    currentNode ??
    displayedNodes[0] ??
    null;
  const inspectedRoom = inspectedNode ? ROOM_MAP[inspectedNode.roomId] : null;
  const maxStep = Math.max(1, ...displayedNodes.map((n) => n.step));
  const steps = Array.from({ length: maxStep + 1 }, (_, i) => i);

  const nodePos = (n: RunMapNode) => {
    const x = 86 + (n.step / Math.max(1, maxStep)) * 728;
    const sameStep = displayedNodes.filter((m) => m.step === n.step);
    const y = sameStep.length === 1 ? 148 : n.lane === 0 ? 82 : 214;
    return { x, y };
  };

  return (
    <div
      data-testid="expedition-map-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/85 p-3 sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col border border-[#d49b4b]/45 bg-[#120e16] text-[#f3e6d3] shadow-2xl">
        {/* Header + 3-Layer Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d49b4b]/25 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-display text-base font-bold tracking-wider text-[#f7ebd9] sm:text-lg">
              深淵三層遠征地圖 — {LAYER_THEMES[viewedLayer].name}
            </h2>
            <p className="mt-0.5 text-[11px] text-[#a99884] sm:text-xs">
              {isPreviewOnly
                ? '預覽深淵三層的節點分布、地形與層首領位置'
                : isViewingCurrentLayer && canAdvance
                  ? '當前房間已肅清，點擊高亮的相連節點即可傳送前往'
                  : '點擊任意節點檢視房間地形與敵人波次，可自由切換檢視三層路線'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex border border-[#d49b4b]/30 bg-[#0d0a11] p-0.5">
              {([1, 2, 3] as LayerId[]).map((ly) => {
                const active = viewedLayer === ly;
                const isHere = !isPreviewOnly && layer === ly;
                const shortName = ly === 1 ? '層1 餘燼' : ly === 2 ? '層2 霜鎖' : '層3 虛空';
                return (
                  <button
                    key={ly}
                    type="button"
                    onClick={() => {
                      setViewedLayer(ly);
                      const first = allLayerMaps?.[ly]?.[0];
                      if (first) setInspectedNodeId(first.nodeId);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#c95b1e] text-white'
                        : 'text-[#b5a38d] hover:text-[#f7ebd9]'
                    }`}
                  >
                    {shortName}
                    {isHere ? '·今' : ''}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉路線圖"
              className="flex h-8 w-8 items-center justify-center border border-[#d49b4b]/30 text-[#c9b7a0] hover:border-[#e87a35] hover:text-white"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>

        <div className="ember-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {/* Interactive SVG Expedition Graph */}
          <div className="relative overflow-x-auto border border-[#d49b4b]/25 bg-[#0c0910] p-3 sm:p-4">
            <svg viewBox="0 0 900 300" className="h-[245px] w-full min-w-[660px] sm:h-[270px]">
              {/* Subtle layer atmosphere grid */}
              <defs>
                <radialGradient id="mapGlow" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor={LAYER_THEMES[viewedLayer].accentHex} stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#0c0910" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect x="0" y="0" width="900" height="300" fill="url(#mapGlow)" />

              {/* Connection routes */}
              {displayedNodes.map((node) => {
                const from = nodePos(node);
                return node.nextNodeIds.map((nextId) => {
                  const target = displayedNodes.find((m) => m.nodeId === nextId);
                  if (!target) return null;
                  const to = nodePos(target);
                  const activeEdge = isViewingCurrentLayer && node.nodeId === currentNodeId && canAdvance;
                  const midX = (from.x + to.x) * 0.5;
                  const pathD = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
                  return (
                    <path
                      key={`${node.nodeId}-${nextId}`}
                      d={pathD}
                      fill="none"
                      stroke={activeEdge ? '#56c2e8' : node.cleared ? '#d49b4b' : '#3a3242'}
                      strokeWidth={activeEdge ? 2.8 : 1.7}
                      strokeDasharray={activeEdge ? '7 5' : undefined}
                      className={activeEdge ? 'animate-map-dash' : undefined}
                    />
                  );
                });
              })}

              {/* Step footer labels */}
              {steps.map((s) => {
                const x = 86 + (s / Math.max(1, maxStep)) * 728;
                return (
                  <text
                    key={s}
                    x={x}
                    y={284}
                    textAnchor="middle"
                    fill="#877867"
                    fontSize="11"
                  >
                    {s === maxStep ? '首領決戰' : `第 ${s + 1} 站`}
                  </text>
                );
              })}

              {/* Interactive Room Nodes */}
              {displayedNodes.map((node) => {
                const { x, y } = nodePos(node);
                const isCurrent = isViewingCurrentLayer && node.nodeId === currentNodeId;
                const isSelectable = selectableIds.has(node.nodeId);
                const isInspected = inspectedNode?.nodeId === node.nodeId;
                const accent = getRoomAccentHex(node.type);
                const fill = isCurrent
                  ? '#2e1c17'
                  : isSelectable
                    ? '#142634'
                    : node.cleared
                      ? '#1f1a17'
                      : '#15101c';
                const stroke = isCurrent
                  ? '#e87a35'
                  : isSelectable
                    ? '#56c2e8'
                    : isInspected
                      ? accent
                      : node.cleared
                        ? '#8d714a'
                        : '#41374c';
                return (
                  <g
                    key={node.nodeId}
                    onClick={() => {
                      setInspectedNodeId(node.nodeId);
                      if (isSelectable) onSelectNextNode(node);
                    }}
                    onMouseEnter={() => setInspectedNodeId(node.nodeId)}
                    className="cursor-pointer"
                  >
                    {(isCurrent || isSelectable) && (
                      <rect
                        x={x - 62}
                        y={y - 34}
                        width={124}
                        height={68}
                        rx={4}
                        fill="none"
                        stroke={isSelectable ? '#56c2e8' : '#e87a35'}
                        strokeOpacity="0.45"
                        strokeWidth="1.5"
                      />
                    )}
                    <rect
                      x={x - 58}
                      y={y - 30}
                      width={116}
                      height={60}
                      rx={3}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isSelectable || isCurrent || isInspected ? 2.2 : 1.2}
                    />
                    <rect
                      x={x - 58}
                      y={y - 30}
                      width={116}
                      height={4}
                      fill={accent}
                      fillOpacity={node.cleared && !isCurrent ? 0.45 : 0.9}
                    />
                    <text
                      x={x}
                      y={y - 4}
                      textAnchor="middle"
                      fill={isSelectable ? '#a6ebff' : '#f7ebd9'}
                      fontSize="12"
                      fontWeight="700"
                    >
                      {node.roomName}
                    </text>
                    <text
                      x={x}
                      y={y + 15}
                      textAnchor="middle"
                      fill={isCurrent ? '#ff9d5c' : isSelectable ? '#56c2e8' : '#a89782'}
                      fontSize="10"
                    >
                      {isCurrent
                        ? '目前所在'
                        : isSelectable
                          ? '點擊前往'
                          : node.cleared
                            ? '已肅清'
                            : getRoomTypeLabel(node.type)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Room Type Legend + Inspected Node Detail Panel */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Inspected Room Intelligence Card */}
            {inspectedNode && (
              <div className="flex flex-col justify-between border border-[#d49b4b]/30 bg-[#17121e] p-4 lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <RoomTypeIcon type={inspectedNode.type} size={18} />
                      <span className="font-display text-base font-bold text-[#f7ebd9]">
                        {inspectedNode.roomName}
                      </span>
                      <span
                        className="border px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          borderColor: getRoomAccentHex(inspectedNode.type),
                          color: getRoomAccentHex(inspectedNode.type),
                        }}
                      >
                        {getRoomTypeLabel(inspectedNode.type)}
                      </span>
                    </div>
                    {inspectedRoom && (
                      <span className="font-mono-num text-xs text-[#b5a38d]">
                        尺寸 {inspectedRoom.size} · {inspectedRoom.widthMeters}×{inspectedRoom.depthMeters}m
                      </span>
                    )}
                  </div>
                  {inspectedRoom && (
                    <>
                      <p className="mt-2 text-xs leading-relaxed text-[#cbb9a2]">
                        地形特色：{inspectedRoom.terrainFeature}
                      </p>
                      <div className="font-mono-num mt-3 flex flex-wrap gap-3 text-[11px] text-[#e8d5bc]">
                        <span>敵人波次：{inspectedRoom.waves.length} 波</span>
                        <span className="text-[#f5b841]">通關獎勵：{inspectedRoom.emberReward} 餘燼</span>
                        <span className="text-[#56c2e8]">
                          遺物掉率：{Math.round(inspectedRoom.relicDropChance * 100)}%
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {selectableIds.has(inspectedNode.nodeId) && (
                  <button
                    type="button"
                    onClick={() => onSelectNextNode(inspectedNode)}
                    className="mt-3 w-full border border-[#56c2e8] bg-[#173245] py-2.5 text-xs font-bold tracking-wider text-[#e6f9ff] transition-colors hover:bg-[#1f445d]"
                  >
                    立即傳送前往「{inspectedNode.roomName}」
                  </button>
                )}
              </div>
            )}

            {/* Quick Selectable Next Rooms OR Legend */}
            <div className="border border-[#d49b4b]/25 bg-[#15111b] p-4 lg:col-span-5">
              {isViewingCurrentLayer && canAdvance && selectableIds.size > 0 ? (
                <div>
                  <div className="mb-2 text-xs font-semibold tracking-wider text-[#56c2e8]">
                    可前往的下一個節點：
                  </div>
                  <div className="space-y-2">
                    {displayedNodes
                      .filter((n) => selectableIds.has(n.nodeId))
                      .map((node) => (
                        <button
                          key={node.nodeId}
                          type="button"
                          onClick={() => onSelectNextNode(node)}
                          className="flex w-full items-center justify-between border border-[#56c2e8]/55 bg-[#14222f] px-3 py-2.5 text-left transition-colors hover:border-[#8ce4ff] hover:bg-[#1c3042]"
                        >
                          <div className="flex items-center gap-2">
                            <RoomTypeIcon type={node.type} size={16} />
                            <div>
                              <div className="text-xs font-bold text-[#f7ebd9]">{node.roomName}</div>
                              <div className="text-[10px] text-[#8ec8de]">{getRoomTypeLabel(node.type)}</div>
                            </div>
                          </div>
                          <span className="border border-[#56c2e8]/55 px-2 py-0.5 text-[10px] font-bold text-[#8ce4ff]">
                            前往
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="mb-2 text-xs font-semibold text-[#e8a968]">節點圖例</div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-[#cbb9a2]">
                    {(['combat', 'elite', 'boss', 'shop', 'event', 'rest'] as RoomType[]).map((rt) => (
                      <div key={rt} className="flex items-center gap-1.5">
                        <RoomTypeIcon type={rt} size={14} />
                        <span>{getRoomTypeLabel(rt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// === 1B. 3-Choose-1 Relic Blessing Draft Modal (Morphed by Room Reward Source) ===
interface RelicDraftModalProps {
  candidateIds: string[];
  embers: number;
  rerollCost: number;
  source?: 'combat' | 'elite' | 'boss';
  onSelectRelic: (relicId: string) => void;
  onReroll: () => void;
  onSkipForEmbers: () => void;
}

export function RelicDraftModal({
  candidateIds,
  embers,
  rerollCost,
  source = 'combat',
  onSelectRelic,
  onReroll,
  onSkipForEmbers,
}: RelicDraftModalProps) {
  const canReroll = embers >= rerollCost;
  const isBoss = source === 'boss';
  const isElite = source === 'elite';

  const shellClass = isBoss
    ? 'border-2 border-[#f3c66a]/70 bg-gradient-to-b from-[#1a0d12] via-[#12090e] to-[#0a060a] shadow-[0_0_60px_rgba(243,198,106,0.22)]'
    : isElite
      ? 'clip-jagged-badge border border-[#e03e52]/65 bg-gradient-to-b from-[#1d0b10] via-[#13080c] to-[#0d0609] shadow-[0_0_45px_rgba(224,62,82,0.22)]'
      : 'clip-tactical border border-[#e87a35]/55 bg-[#120e16] shadow-2xl';

  const headerBorderClass = isBoss
    ? 'border-b border-[#f3c66a]/35 bg-[radial-gradient(ellipse_at_top,rgba(243,198,106,0.16),transparent_70%)]'
    : isElite
      ? 'border-b border-[#e03e52]/35 bg-[repeating-linear-gradient(135deg,rgba(224,62,82,0.09)_0px,rgba(224,62,82,0.09)_10px,transparent_10px,transparent_22px)]'
      : 'border-b border-[#e87a35]/28 bg-[#18121a]';

  const kickerText = isBoss
    ? 'SOVEREIGN CATHEDRAL VAULT · 首領聖庫'
    : isElite
      ? 'ELITE BOUNTY RELIQUARY · 菁英賞金匣'
      : 'TACTICAL SPOILS CACHE · 戰利品共鳴';

  const modalTitle = isBoss
    ? '層首領聖遺物三選一'
    : isElite
      ? '菁英討伐賞金遺物'
      : '餘燼遺物三選一';

  const kickerColor = isBoss ? 'text-[#f8d78b]' : isElite ? 'text-[#ff7888]' : 'text-[#f5b841]';

  const cardSurfaceClass = isBoss
    ? 'bg-gradient-to-b from-[#211319] to-[#130b10] hover:from-[#2c1921] hover:to-[#180d14]'
    : isElite
      ? 'bg-gradient-to-b from-[#220e14] to-[#14080c] hover:from-[#2d121a] hover:to-[#1a0b10]'
      : 'bg-[#17121f] hover:bg-[#22192c]';

  const ctaLabel = isBoss ? '承接首領聖遺物' : isElite ? '奪取賞金遺物' : '銘刻此遺物';

  return (
    <div
      data-testid="relic-draft-modal"
      data-draft-source={source}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/88 p-3 sm:p-4"
    >
      <div className={`flex max-h-[92vh] w-full max-w-4xl flex-col text-[#f3e6d3] ${shellClass}`}>
        <div className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${headerBorderClass}`}>
          <div className="flex items-center gap-3">
            {isBoss ? (
              <div className="shrink-0">
                <BossCathedralCrest size={38} />
              </div>
            ) : isElite ? (
              <div className="shrink-0">
                <EliteBountyCrest size={34} />
              </div>
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#e87a35]/50 bg-[#241610] text-[#f5b841]">
                <FlameIcon size={18} />
              </div>
            )}
            <div>
              <p className={`font-display text-[11px] font-semibold tracking-[0.24em] ${kickerColor}`}>
                {kickerText}
              </p>
              <h2 className="font-display mt-0.5 text-lg font-bold tracking-wider text-[#fff2dc] sm:text-xl">
                {modalTitle}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 border border-[#f5b841]/45 bg-[#1c1610] px-3 py-1.5 text-xs">
              <EmberCoinIcon size={14} className="text-[#f5b841]" />
              <span className="font-mono-num font-bold text-[#f5b841]">{embers} 餘燼</span>
            </div>
          </div>
        </div>

        <div className="ember-scroll flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {candidateIds.map((rid) => {
              const relic = RELIC_MAP[rid];
              if (!relic) return null;
              const rarityHex = getRarityColor(relic.rarity);
              return (
                <button
                  key={rid}
                  type="button"
                  onClick={() => onSelectRelic(rid)}
                  className={`group flex flex-col justify-between border p-4 text-left transition-all hover:-translate-y-0.5 ${cardSurfaceClass}`}
                  style={{ borderColor: rarityHex }}
                >
                  <div>
                    <div
                      className="mb-3 h-1 w-full"
                      style={{ backgroundColor: rarityHex }}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-display text-base font-bold"
                        style={{ color: rarityHex }}
                      >
                        {relic.name}
                      </span>
                      <span className="border border-white/15 px-1.5 py-0.5 text-[10px] text-[#cbb9a2]">
                        {getRarityLabel(relic.rarity)}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[#ece0cf]">
                      {relic.effectText}
                    </p>
                    {relic.tradeoffText !== '無' && (
                      <p className="mt-2.5 border-l-2 border-[#e84855]/70 bg-[#241319] px-2.5 py-1.5 text-[11px] text-[#f59ea6]">
                        代價：{relic.tradeoffText}
                      </p>
                    )}
                  </div>
                  <div
                    className={`mt-4 border-t border-white/10 pt-3 text-center text-xs font-bold tracking-wider transition-colors ${
                      isBoss
                        ? 'text-[#f8d78b] group-hover:text-white'
                        : isElite
                          ? 'text-[#ff9aa6] group-hover:text-white'
                          : 'text-[#ffe2b3] group-hover:text-white'
                    }`}
                  >
                    {ctaLabel}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#d49b4b]/20 pt-4">
            <button
              type="button"
              disabled={!canReroll}
              onClick={onReroll}
              className={`border px-4 py-2 text-xs font-semibold transition-colors ${
                canReroll
                  ? 'border-[#56c2e8]/60 bg-[#13222d] text-[#9be4ff] hover:bg-[#1a3040]'
                  : 'cursor-not-allowed border-[#322b38] bg-[#15111a] text-[#776a5c]'
              }`}
            >
              重骰三件遺物（消耗 {rerollCost} 餘燼）
            </button>
            <button
              type="button"
              onClick={onSkipForEmbers}
              className="border border-[#d49b4b]/35 bg-[#18131d] px-4 py-2 text-xs font-medium text-[#cbb9a2] hover:border-[#f5b841] hover:text-[#ffe4a8]"
            >
              放棄遺物並改領 35 餘燼
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// === 2. Event Room Modal — Illustrated Tarot Grimoire Spread ===
interface EventModalProps {
  event: EventDefinition;
  resolvedMessage: string | null;
  onChoose: (choice: EventChoice) => void;
  onClose: () => void;
}

export function EventModal({ event, resolvedMessage, onChoose, onClose }: EventModalProps) {
  return (
    <div
      data-testid="event-grimoire-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090512]/86 p-3 sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col border border-[#d8b36a]/75 bg-[#120b1f] p-1 text-[#f3e9ff] shadow-[0_24px_70px_rgba(68,20,130,0.55)]">
        <div className="flex max-h-[calc(92vh-8px)] flex-col border border-[#b975ff]/40 bg-[#150d24]">
          {/* Ceremonial Header */}
          <div className="flex items-center justify-between border-b border-[#d8b36a]/30 px-5 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <EventAstrolabeCrest size={30} />
              <div>
                <div className="text-[10px] font-semibold tracking-[0.26em] text-[#e0bd72]">
                  深淵異象 · 秘儀塔羅祭壇
                </div>
                <h2 className="font-display text-lg font-bold tracking-wider text-[#faf2ff] sm:text-xl">
                  {event.title}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉事件"
              className="flex h-8 w-8 items-center justify-center border border-[#d8b36a]/45 bg-[#1e1233] text-[#dcc8f5] transition-colors hover:border-[#f0d592] hover:text-white"
            >
              <CloseIcon size={16} />
            </button>
          </div>

          {/* Two-Column Tarot Spread Body */}
          <div className="ember-scroll grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-12 sm:p-6">
            {/* Left Column: Bespoke Tarot Artwork Card */}
            <div className="flex flex-col items-center justify-center border border-[#d8b36a]/30 bg-[#0f091b] p-4 md:col-span-5">
              <EventTarotIllustration eventId={event.id} layer={event.layer} />
              <div className="mt-3 text-center">
                <div className="text-[10px] tracking-[0.24em] text-[#d8b36a]">
                  第 {event.layer} 層異象啟示
                </div>
                <div className="mt-0.5 text-[11px] text-[#aa92c9]">
                  命運天平已傾，擇一契約以刻入回聲
                </div>
              </div>
            </div>

            {/* Right Column: Narrative Grimoire Prose + Pact Cards */}
            <div className="flex flex-col justify-between gap-4 md:col-span-7">
              <div>
                <div className="flex items-center gap-2 text-[10px] tracking-[0.22em] text-[#c68cff]">
                  <span className="h-[1px] flex-1 bg-[#d8b36a]/35" />
                  <span>祭壇銘文</span>
                  <span className="h-[1px] flex-1 bg-[#d8b36a]/35" />
                </div>
                <p className="font-display mt-3 text-sm leading-relaxed text-[#ece0fa] sm:text-[15px]">
                  {event.description}
                </p>
                <div className="mt-3 h-[1px] w-full bg-gradient-to-r from-transparent via-[#d8b36a]/45 to-transparent" />
              </div>

              {resolvedMessage ? (
                <div className="space-y-4">
                  <div className="border border-[#e0bd72]/60 bg-[#1e1433] p-4">
                    <div className="text-[10px] font-bold tracking-[0.22em] text-[#e0bd72]">
                      契約回響已成
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#f7eeff]">
                      {resolvedMessage}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full border border-[#e0bd72] bg-gradient-to-r from-[#3a1f63] to-[#522b8a] py-3 text-xs font-bold tracking-[0.2em] text-[#fff6e0] transition-all hover:brightness-110"
                  >
                    收起星象祭壇並繼續前行
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-semibold tracking-widest text-[#d8b36a]">
                    締結契約（擇一回應）：
                  </div>
                  {event.choices.map((ch, idx) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onChoose(ch)}
                      className="group flex w-full items-start gap-3 border border-[#c07cff]/35 bg-[#1b112e] px-4 py-3 text-left transition-all hover:border-[#e0bd72] hover:bg-[#281845]"
                    >
                      <span className="font-display mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border border-[#d8b36a]/55 bg-[#130b21] text-xs font-bold text-[#e0bd72] group-hover:bg-[#e0bd72] group-hover:text-[#150d24]">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#fbf4ff] group-hover:text-[#ffe9b8]">
                          {ch.label}
                        </div>
                        <div className="mt-0.5 text-xs leading-snug text-[#bca7d9]">
                          {ch.summary}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// === 3. Shop Modal — Warm Brass & Walnut Split-Pane Bazaar Ledger ===
interface ShopModalProps {
  embers: number;
  items: ShopItem[];
  dialogueCount: number;
  feedbackText: string | null;
  onTalkToOldAsh: () => void;
  onBuyItem: (item: ShopItem) => void;
  onClose: () => void;
}

export function ShopModal({
  embers,
  items,
  dialogueCount,
  feedbackText,
  onTalkToOldAsh,
  onBuyItem,
  onClose,
}: ShopModalProps) {
  const currentDialogue =
    OLD_ASH_DIALOGUES[Math.min(OLD_ASH_DIALOGUES.length - 1, Math.max(0, dialogueCount - 1))] ??
    OLD_ASH_DIALOGUES[0];

  return (
    <div
      data-testid="shop-bazaar-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0805]/84 p-3 sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-[#e5b454]/70 bg-[#1c140d] text-[#fdf2dc] shadow-[0_24px_70px_rgba(0,0,0,0.78)]">
        {/* Warm Brass Lantern Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5b454]/30 bg-[#251a10] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <ShopLanternCrest size={32} />
            <div>
              <div className="text-[10px] font-bold tracking-[0.24em] text-[#e5b454]">
                OLD ASH LANTERN BAZAAR · 爐邊市集帳冊
              </div>
              <h2 className="font-display text-lg font-bold tracking-wider text-[#fff6e3] sm:text-xl">
                老灰的爐邊商鋪
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-[#f5c663]/65 bg-[#332314] px-3.5 py-1.5 shadow-inner">
              <EmberCoinIcon size={16} className="text-[#f5b841]" />
              <span className="text-[11px] text-[#e6cca0]">餘燼金庫</span>
              <span className="font-mono-num text-base font-bold text-[#ffd873]">{embers}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="離開商店"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e5b454]/45 bg-[#2d1f14] text-[#e8d1ab] hover:border-[#ffd780] hover:text-white"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>

        {/* Split-Pane Bazaar Layout */}
        <div className="ember-scroll grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12 sm:p-6">
          {/* Left Column: Old Ash Stall Illustration & Chronicle */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#e5b454]/35 bg-[#23180f] p-4 lg:col-span-4">
            <div>
              <div className="overflow-hidden rounded-lg border border-[#e5b454]/40">
                <OldAshStallIllustration />
              </div>
              <div className="mt-4 rounded-lg border border-[#e5b454]/30 bg-[#1a120b] p-3.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold tracking-wider text-[#f0b849]">掌櫃・老灰</span>
                  <span className="font-mono-num text-[#b59d79]">閒談紀錄 {dialogueCount}/10</span>
                </div>
                <p className="font-display mt-2 text-xs leading-relaxed text-[#f2e2c4]">
                  {currentDialogue}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onTalkToOldAsh}
              className="w-full rounded-lg border border-[#f5c663]/70 bg-gradient-to-b from-[#4a3219] to-[#362311] py-2.5 text-xs font-bold tracking-wider text-[#ffe7ad] transition-all hover:from-[#5c3f20] hover:to-[#452e16]"
            >
              向老灰打聽深淵秘辛（{dialogueCount}/10）
            </button>
          </div>

          {/* Right Column: Hanging Price-Tag Ledger Goods */}
          <div className="flex flex-col gap-3.5 lg:col-span-8">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-[0.2em] text-[#e5b454]">
                今日上架貨品與鍛造服務
              </span>
              <span className="text-[11px] text-[#bfa786]">點擊貨牌即可成交</span>
            </div>

            {feedbackText && (
              <div className="rounded-lg border border-[#f5c663]/60 bg-[#332413] px-4 py-2.5 text-xs font-medium text-[#ffebc2]">
                {feedbackText}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {items.map((item) => {
                const affordable = embers >= item.price && !item.purchased;
                const rarityHex = item.rarity ? getRarityColor(item.rarity) : '#f0b849';
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!affordable}
                    onClick={() => onBuyItem(item)}
                    className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                      item.purchased
                        ? 'border-[#3d2e21] bg-[#18120d] opacity-45'
                        : affordable
                          ? 'border-[#e5b454]/45 bg-[#271c12] hover:-translate-y-0.5 hover:border-[#ffd780] hover:bg-[#322417] hover:shadow-[0_8px_20px_rgba(0,0,0,0.4)]'
                          : 'border-[#3b2c20] bg-[#1d150e] opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: rarityHex }}
                          />
                          <span
                            className="font-display text-sm font-bold"
                            style={{ color: item.rarity ? rarityHex : '#fff2d6' }}
                          >
                            {item.name}
                          </span>
                        </div>
                        {item.rarity && (
                          <span
                            className="rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                            style={{ borderColor: `${rarityHex}66`, color: rarityHex }}
                          >
                            {getRarityLabel(item.rarity)}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#d4bfa0]">
                        {item.description}
                      </p>
                    </div>

                    {/* Perforated Brass Receipt Divider */}
                    <div className="mt-3.5 flex items-center justify-between border-t border-dashed border-[#e5b454]/30 pt-2.5 text-xs">
                      <span className="font-mono-num flex items-center gap-1 font-bold text-[#ffd670]">
                        <EmberCoinIcon size={13} className="text-[#f5b841]" />
                        {item.purchased ? '已售罄' : `${item.price} 餘燼`}
                      </span>
                      {!item.purchased && (
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                            affordable
                              ? 'bg-[#b3741c] text-[#fffaf0] group-hover:bg-[#d18a24]'
                              : 'bg-[#2a1f16] text-[#8c775c]'
                          }`}
                        >
                          {affordable ? '購買成交' : '餘燼不足'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// === 4. Rest Campfire Modal — Panoramic Hearth Sanctuary Shrine & 3 Tall Ritual Pillars ===
interface RestModalProps {
  hp: number;
  maxHp: number;
  weapon: EquippedWeapon;
  used: boolean;
  feedbackText: string | null;
  onRestAction: (action: 'heal' | 'upgrade_weapon' | 'meditate') => void;
  onClose: () => void;
}

export function RestModal({
  hp,
  maxHp,
  weapon,
  used,
  feedbackText,
  onRestAction,
  onClose,
}: RestModalProps) {
  const wDef = WEAPONS[weapon.weaponId];
  const healedHp = Math.min(maxHp, hp + Math.round(maxHp * 0.4));
  const nextTier =
    weapon.tier === 'white'
      ? 'blue'
      : weapon.tier === 'blue'
        ? 'purple'
        : 'gold';

  return (
    <div
      data-testid="rest-sanctuary-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d14]/84 p-3 sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#9ec4d6]/40 bg-[#131822] text-[#f4ede3] shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
        {/* Panoramic Animated Campfire Shrine Header */}
        <div className="relative border-b border-[#f08b49]/30 bg-[#121721]">
          <CampfireShrineIllustration />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4 sm:p-5">
            <div className="flex items-center gap-2.5 rounded-full border border-[#f08b49]/45 bg-[#121721]/85 px-3.5 py-1.5 backdrop-blur-xs">
              <RestHearthCrest size={22} />
              <div>
                <div className="text-[10px] font-semibold tracking-[0.2em] text-[#f09a54]">
                  SANCTUARY HEARTH
                </div>
                <h2 className="font-display text-sm font-bold tracking-wider text-[#fff4e6] sm:text-base">
                  餘燼營火 · 庇護所休整
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉營火"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#9ec4d6]/40 bg-[#141a24]/85 text-[#d4e3f0] hover:border-[#f08b49] hover:text-white"
            >
              <CloseIcon size={16} />
            </button>
          </div>
          <div className="border-t border-white/5 bg-[#10151f] px-4 py-2 text-center text-xs text-[#d6e2ec]">
            爐火將寒霜與深淵低語暫時隔絕在外，請從三座庇護儀式柱中擇一整備。
          </div>
        </div>

        {/* 3 Tall Side-by-Side Ritual Pillars */}
        <div className="ember-scroll flex-1 overflow-y-auto p-5 sm:p-6">
          {feedbackText && (
            <div className="mb-4 rounded-2xl border border-[#9ec4d6]/50 bg-[#1a2433] px-4 py-3 text-center text-xs font-medium text-[#e6f5ff]">
              {feedbackText}
            </div>
          )}

          {!used ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Pillar 1: Hearth Healing */}
              <button
                type="button"
                onClick={() => onRestAction('heal')}
                className="group flex flex-col items-center justify-between rounded-2xl border border-[#f08b49]/40 bg-gradient-to-b from-[#211b1b] to-[#161a24] p-5 text-center transition-all hover:-translate-y-1 hover:border-[#ffae70] hover:shadow-[0_12px_28px_rgba(240,139,73,0.2)]"
              >
                <div className="flex flex-col items-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#f08b49]/50 bg-[#2d1e18] text-[#ff9f5e]">
                    <FlameIcon size={26} />
                  </div>
                  <h3 className="font-display mt-3.5 text-base font-bold text-[#fff1e3]">
                    圍爐療傷
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#c6b9ad]">
                    藉溫暖餘燼重塑血肉，立即回復 40% 最大生命值。
                  </p>
                </div>
                <div className="mt-5 w-full space-y-2.5">
                  <div className="rounded-xl bg-[#11151e] px-3 py-2 text-xs">
                    <div className="text-[10px] text-[#9fb1c2]">生命值預覽</div>
                    <div className="font-mono-num mt-0.5 font-bold text-[#ffd6a3]">
                      {hp} → {healedHp} / {maxHp}
                    </div>
                  </div>
                  <div className="rounded-full bg-[#c95b1e]/85 py-2 text-xs font-bold text-white group-hover:bg-[#e06d28]">
                    選擇圍爐療傷
                  </div>
                </div>
              </button>

              {/* Pillar 2: Forge Upgrade */}
              <button
                type="button"
                onClick={() => onRestAction('upgrade_weapon')}
                className="group flex flex-col items-center justify-between rounded-2xl border border-[#f5b841]/40 bg-gradient-to-b from-[#231e16] to-[#161a24] p-5 text-center transition-all hover:-translate-y-1 hover:border-[#ffd778] hover:shadow-[0_12px_28px_rgba(245,184,65,0.2)]"
              >
                <div className="flex flex-col items-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#f5b841]/50 bg-[#2e2516] text-[#ffd46b]">
                    <BladeIcon size={26} />
                  </div>
                  <h3 className="font-display mt-3.5 text-base font-bold text-[#fff4de]">
                    淬火鍛造
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#c6bcac]">
                    以營火鐵砧重鑄 {wDef.name}，晉升品階並銘刻一條全新詞條。
                  </p>
                </div>
                <div className="mt-5 w-full space-y-2.5">
                  <div className="rounded-xl bg-[#11151e] px-3 py-2 text-xs">
                    <div className="text-[10px] text-[#9fb1c2]">兵器晉階預覽</div>
                    <div className="mt-0.5 font-bold">
                      <span style={{ color: getRarityColor(weapon.tier) }}>
                        {getRarityLabel(weapon.tier)}
                      </span>
                      <span className="mx-1.5 text-[#8a9aad]">→</span>
                      <span style={{ color: getRarityColor(nextTier) }}>
                        {getRarityLabel(nextTier)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-full bg-[#b37d1b]/90 py-2 text-xs font-bold text-white group-hover:bg-[#cf9425]">
                    選擇淬火鍛造
                  </div>
                </div>
              </button>

              {/* Pillar 3: Bell Meditation */}
              <button
                type="button"
                onClick={() => onRestAction('meditate')}
                className="group flex flex-col items-center justify-between rounded-2xl border border-[#72c7e8]/40 bg-gradient-to-b from-[#16212c] to-[#161a24] p-5 text-center transition-all hover:-translate-y-1 hover:border-[#9be4ff] hover:shadow-[0_12px_28px_rgba(86,194,232,0.2)]"
              >
                <div className="flex flex-col items-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#72c7e8]/50 bg-[#162736] text-[#8be2ff]">
                    <ShieldIcon size={26} />
                  </div>
                  <h3 className="font-display mt-3.5 text-base font-bold text-[#edf8ff]">
                    聆聽鐘鳴
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#b2c4d4]">
                    於靜謐中回溯回聲，瞬間充滿魂火並永久強化本局潛能。
                  </p>
                </div>
                <div className="mt-5 w-full space-y-2.5">
                  <div className="rounded-xl bg-[#11151e] px-3 py-2 text-xs">
                    <div className="text-[10px] text-[#9fb1c2]">鐘鳴祝福</div>
                    <div className="font-mono-num mt-0.5 font-bold text-[#9be4ff]">
                      生命上限 +12 · 殘影傷 +8%
                    </div>
                  </div>
                  <div className="rounded-full bg-[#246e8f]/90 py-2 text-xs font-bold text-white group-hover:bg-[#2f8ab3]">
                    選擇聆聽鐘鳴
                  </div>
                </div>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center py-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full max-w-md rounded-full border border-[#ffbe85] bg-gradient-to-r from-[#c95b1e] to-[#e07d38] py-3 text-xs font-bold tracking-[0.2em] text-white shadow-lg transition-all hover:brightness-110"
              >
                熄滅營火並前往下一站
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// === 5. Build Summary Modal ([B]) ===
interface BuildSummaryModalProps {
  hud: HudSnapshot;
  stats: ComputedPlayerStats;
  onOpenNodeMap: () => void;
  onClose: () => void;
}

export function BuildSummaryModal({
  hud,
  stats,
  onOpenNodeMap,
  onClose,
}: BuildSummaryModalProps) {
  const [tab, setTab] = useState<'stats' | 'relics'>('stats');
  const charDef = CHARACTERS[hud.characterId];
  const weaponDef = WEAPONS[hud.weapon.weaponId];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#08060a]/82 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col border border-[#d49b4b]/40 bg-[#120e16] text-[#f3e6d3] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#d49b4b]/25 px-6 py-4">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-lg font-bold tracking-wider text-[#f7ebd9]">
              當前構築總覽
            </h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setTab('stats')}
                className={`border px-3 py-1 text-xs ${
                  tab === 'stats'
                    ? 'border-[#e87a35] bg-[#241926] text-white'
                    : 'border-[#d49b4b]/25 text-[#a99884]'
                }`}
              >
                屬性與兵器
              </button>
              <button
                type="button"
                onClick={() => setTab('relics')}
                className={`border px-3 py-1 text-xs ${
                  tab === 'relics'
                    ? 'border-[#e87a35] bg-[#241926] text-white'
                    : 'border-[#d49b4b]/25 text-[#a99884]'
                }`}
              >
                持有遺物 ({hud.relics.length})
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenNodeMap}
              className="border border-[#56c2e8]/50 bg-[#13222d] px-3 py-1 text-xs font-semibold text-[#8be2ff] hover:bg-[#1a3040]"
            >
              檢視路線圖
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉構築"
              className="flex h-8 w-8 items-center justify-center border border-[#d49b4b]/30 text-[#c9b7a0] hover:text-white"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>

        <div className="ember-scroll flex-1 overflow-y-auto p-6">
          {tab === 'stats' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="border border-[#d49b4b]/25 bg-[#16121c] p-4">
                <div className="text-xs font-semibold text-[#e8a968]">行者與兵器</div>
                <div className="mt-2 text-base font-bold text-[#f7ebd9]">
                  {charDef.name} · {weaponDef.name}
                </div>
                <div className="mt-1 flex gap-2 text-xs">
                  <span style={{ color: getRarityColor(hud.weapon.tier) }}>
                    {getRarityLabel(hud.weapon.tier)}
                  </span>
                  <span className="text-[#56c2e8]">
                    附魔：{getElementLabel(hud.weapon.element)}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="text-[11px] text-[#9b8c78]">武器詞條：</div>
                  {hud.weapon.affixes.length === 0 ? (
                    <div className="text-xs text-[#7d6f60]">尚未鍛造額外詞條（可於營火或商店鍛造）</div>
                  ) : (
                    hud.weapon.affixes.map((af, idx) => (
                      <div
                        key={`${af.id}-${idx}`}
                        className="flex justify-between border border-[#d49b4b]/20 bg-[#110e15] px-2.5 py-1.5 text-xs"
                      >
                        <span style={{ color: getRarityColor(af.rarity) }}>{af.name}</span>
                        <span className="font-mono-num text-[#f3e4d0]">
                          +{af.value}
                          {af.unit === 'flat' ? '' : af.unit}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="border border-[#d49b4b]/25 bg-[#16121c] p-4">
                <div className="text-xs font-semibold text-[#56c2e8]">核心戰鬥數值</div>
                <div className="font-mono-num mt-2 grid grid-cols-2 gap-y-2 text-xs">
                  <span className="text-[#a99884]">生命上限</span>
                  <span className="text-right text-[#f7ebd9]">{stats.maxHp}</span>
                  <span className="text-[#a99884]">攻擊倍率</span>
                  <span className="text-right text-[#f7ebd9]">{Math.round(stats.attackMultiplier * 100)}%</span>
                  <span className="text-[#a99884]">攻擊速度</span>
                  <span className="text-right text-[#f7ebd9]">{Math.round(stats.attackSpeedMultiplier * 100)}%</span>
                  <span className="text-[#a99884]">暴擊率 / 暴傷</span>
                  <span className="text-right text-[#f7ebd9]">
                    {Math.round(stats.critChance * 100)}% / {Math.round(stats.critMultiplier * 100)}%
                  </span>
                  <span className="text-[#a99884]">殘影上限 / 時長</span>
                  <span className="text-right text-[#56c2e8]">
                    {stats.maxEchoes} / {stats.echoDuration.toFixed(1)}s
                  </span>
                  <span className="text-[#a99884]">殘影傷害倍率</span>
                  <span className="text-right text-[#56c2e8]">{Math.round(stats.echoDamageRatio * 100)}%</span>
                  <span className="text-[#a99884]">引爆傷害 / 半徑</span>
                  <span className="text-right text-[#e87a35]">
                    {stats.echoDetonateDamage} / {stats.echoDetonateRadius.toFixed(1)}m
                  </span>
                  <span className="text-[#a99884]">全傷害減免</span>
                  <span className="text-right text-[#f7ebd9]">{Math.round(stats.damageReduction * 100)}%</span>
                </div>
              </div>
            </div>
          ) : hud.relics.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#8d7d6a]">
              本局尚未獲得任何遺物。擊敗菁英、首領或造訪老灰商店即可收集遺物。
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {hud.relics.map((rid, idx) => {
                const relic = RELIC_MAP[rid];
                if (!relic) return null;
                return (
                  <div
                    key={`${rid}-${idx}`}
                    className="border border-[#d49b4b]/25 bg-[#16121c] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-sm font-bold"
                        style={{ color: getRarityColor(relic.rarity) }}
                      >
                        {relic.name}
                      </span>
                      <span className="text-[10px] text-[#9b8c79]">
                        {getRarityLabel(relic.rarity)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#d6c6b2]">{relic.effectText}</p>
                    {relic.tradeoffText !== '無' && (
                      <p className="mt-1 text-[11px] text-[#e8767e]">
                        代價：{relic.tradeoffText}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
