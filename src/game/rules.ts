import { CHARACTERS } from './data/characters';
import { RELIC_MAP, RELICS, WEAPON_AFFIXES } from './data/relics';
import { TALENT_MAP } from './data/progression';
import { ROOMS } from './data/rooms';
import type {
  CharacterId,
  ComputedPlayerStats,
  EchoFrame,
  ElementType,
  EquippedWeapon,
  KeybindConfig,
  LayerId,
  LeaderboardEntry,
  MetaSaveData,
  Rarity,
  RelicModifiers,
  ResistanceLevel,
  RolledAffix,
  RoomType,
  RunMapNode,
  RunSaveData,
  ShopItem,
  SkillDefinition,
} from './types';

// === Seeded PRNG (Mulberry32) ===
export function hashStringToSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyChallengeSeed(date: Date = new Date()): {
  label: string;
  seed: number;
  characterId: CharacterId;
} {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const label = `${y}-${m}-${d}`;
  const seed = hashStringToSeed(`EMBER_ECHO_DAILY_${label}`);
  const chars: CharacterId[] = ['keeper', 'weaver', 'bellringer', 'faceless'];
  const characterId = chars[seed % chars.length];
  return { label, seed, characterId };
}

// === Combat Damage Formula (GDD v1.5 §5.1) ===
export interface DamageContext {
  baseDamage: number;
  attackCoefficient: number; // 1.0 - 2.5
  elementResistance: ResistanceLevel;
  isCrit: boolean;
  critMultiplier?: number; // default 1.75
  buffMultiplier: number; // capped at 3.0
  targetMitigation: number; // 0.0 - 0.6
  armorIgnore?: number; // 0.0 - 0.8
}

export function getElementMultiplier(res: ResistanceLevel): number {
  if (res === 'weak') return 1.5;
  if (res === 'resist') return 0.75;
  return 1.0;
}

export function calculateDamage(ctx: DamageContext): number {
  const atk = Math.max(0.5, Math.min(3.5, ctx.attackCoefficient));
  const elem = getElementMultiplier(ctx.elementResistance);
  const crit = ctx.isCrit ? (ctx.critMultiplier ?? 1.75) : 1.0;
  const buff = Math.max(0.5, Math.min(3.0, ctx.buffMultiplier));
  const effectiveMit = Math.max(
    0,
    Math.min(0.6, ctx.targetMitigation * (1 - Math.min(0.8, ctx.armorIgnore ?? 0))),
  );
  const raw = ctx.baseDamage * atk * elem * crit * buff * (1 - effectiveMit);
  return Math.max(1, Math.round(raw));
}

// === Player Stats Aggregation (Base + Relics + Affixes + Talents + Run Perms) ===
export interface RunPermanentBonuses {
  maxHpDelta: number;
  maxEchoesDelta: number;
  echoDamagePct: number;
  atkDamagePct: number;
  maxSoulfireDelta: number;
}

function applyModifierBucket(acc: Required<RelicModifiers>, mod: RelicModifiers): void {
  if (mod.echoDamagePct) acc.echoDamagePct += mod.echoDamagePct;
  if (mod.echoMaxDelta) acc.echoMaxDelta += mod.echoMaxDelta;
  if (mod.echoDurationDelta) acc.echoDurationDelta += mod.echoDurationDelta;
  if (mod.echoDetonateDmgPct) acc.echoDetonateDmgPct += mod.echoDetonateDmgPct;
  if (mod.echoDetonateRadiusDelta) acc.echoDetonateRadiusDelta += mod.echoDetonateRadiusDelta;
  if (mod.echoTauntRadiusDelta) acc.echoTauntRadiusDelta += mod.echoTauntRadiusDelta;
  if (mod.echoSpeedPct) acc.echoSpeedPct += mod.echoSpeedPct;
  if (mod.echoHealOnDissipatePct) acc.echoHealOnDissipatePct += mod.echoHealOnDissipatePct;
  if (mod.echoDrPerEchoPct) acc.echoDrPerEchoPct += mod.echoDrPerEchoPct;
  if (mod.echoShieldPerEcho) acc.echoShieldPerEcho += mod.echoShieldPerEcho;
  if (mod.echoAtkPerEchoPct) acc.echoAtkPerEchoPct += mod.echoAtkPerEchoPct;
  if (mod.echoShatterReflect) acc.echoShatterReflect += mod.echoShatterReflect;
  if (mod.echoShatterSelfDmg) acc.echoShatterSelfDmg += mod.echoShatterSelfDmg;
  if (mod.echoChaseEnemies) acc.echoChaseEnemies = true;
  if (mod.echoDoubleSpawn) acc.echoDoubleSpawn = true;
  if (mod.echoTimeSlowOnDetonate) acc.echoTimeSlowOnDetonate = true;
  if (mod.echoAwakenDelayDelta) acc.echoAwakenDelayDelta += mod.echoAwakenDelayDelta;
  if (mod.elementDamagePct) acc.elementDamagePct += mod.elementDamagePct;
  if (mod.emberDotPct) acc.emberDotPct += mod.emberDotPct;
  if (mod.frostFreezeStacksDelta) acc.frostFreezeStacksDelta += mod.frostFreezeStacksDelta;
  if (mod.voidArmorIgnorePct) acc.voidArmorIgnorePct += mod.voidArmorIgnorePct;
  if (mod.multiElementMult) acc.multiElementMult += mod.multiElementMult;
  if (mod.maxHpDelta) acc.maxHpDelta += mod.maxHpDelta;
  if (mod.atkDamagePct) acc.atkDamagePct += mod.atkDamagePct;
  if (mod.atkSpeedPct) acc.atkSpeedPct += mod.atkSpeedPct;
  if (mod.critChancePct) acc.critChancePct += mod.critChancePct;
  if (mod.critDamagePct) acc.critDamagePct += mod.critDamagePct;
  if (mod.damageReductionPct) acc.damageReductionPct += mod.damageReductionPct;
  if (mod.dodgeCdPct) acc.dodgeCdPct += mod.dodgeCdPct;
  if (mod.moveSpeedPct) acc.moveSpeedPct += mod.moveSpeedPct;
  if (mod.lifeStealPct) acc.lifeStealPct += mod.lifeStealPct;
  if (mod.killHealPct) acc.killHealPct += mod.killHealPct;
  if (mod.thornsDamage) acc.thornsDamage += mod.thornsDamage;
  if (mod.cheatDeathCount) acc.cheatDeathCount += mod.cheatDeathCount;
  if (mod.emberDropPct) acc.emberDropPct += mod.emberDropPct;
  if (mod.shopDiscountPct) acc.shopDiscountPct += mod.shopDiscountPct;
  if (mod.soulfireGainPct) acc.soulfireGainPct += mod.soulfireGainPct;
  if (mod.skillCdPct) acc.skillCdPct += mod.skillCdPct;
  if (mod.executeLowHpMult) acc.executeLowHpMult = Math.max(acc.executeLowHpMult, mod.executeLowHpMult);
  if (mod.hpDrainPerSec) acc.hpDrainPerSec += mod.hpDrainPerSec;
  if (mod.noNaturalHeal) acc.noNaturalHeal = true;
}

export function computePlayerStats(params: {
  characterId: CharacterId;
  relicIds: string[];
  weapon: EquippedWeapon;
  unlockedTalents: string[];
  runBonuses: RunPermanentBonuses;
  namelessMode?: boolean;
}): ComputedPlayerStats {
  const charDef = CHARACTERS[params.characterId];
  const acc: Required<RelicModifiers> = {
    echoDamagePct: 0,
    echoMaxDelta: 0,
    echoDurationDelta: 0,
    echoDetonateDmgPct: 0,
    echoDetonateRadiusDelta: 0,
    echoTauntRadiusDelta: 0,
    echoSpeedPct: 0,
    echoHealOnDissipatePct: 0,
    echoDrPerEchoPct: 0,
    echoShieldPerEcho: 0,
    echoAtkPerEchoPct: 0,
    echoShatterReflect: 0,
    echoShatterSelfDmg: 0,
    echoChaseEnemies: false,
    echoDoubleSpawn: false,
    echoTimeSlowOnDetonate: false,
    echoAwakenDelayDelta: 0,
    elementDamagePct: 0,
    emberDotPct: 0,
    frostFreezeStacksDelta: 0,
    voidArmorIgnorePct: 0,
    multiElementMult: 0,
    maxHpDelta: 0,
    atkDamagePct: 0,
    atkSpeedPct: 0,
    critChancePct: 0,
    critDamagePct: 0,
    damageReductionPct: 0,
    dodgeCdPct: 0,
    moveSpeedPct: 0,
    lifeStealPct: 0,
    killHealPct: 0,
    thornsDamage: 0,
    cheatDeathCount: 0,
    emberDropPct: 0,
    shopDiscountPct: 0,
    soulfireGainPct: 0,
    skillCdPct: 0,
    executeLowHpMult: 1,
    hpDrainPerSec: 0,
    noNaturalHeal: false,
  };

  // Character passive built-ins
  if (params.characterId === 'keeper') {
    acc.echoDrPerEchoPct += 10;
  } else if (params.characterId === 'weaver') {
    acc.echoDetonateDmgPct += 50;
  } else if (params.characterId === 'faceless') {
    acc.echoChaseEnemies = true;
    acc.echoDamagePct += 20;
  }

  for (const rid of params.relicIds) {
    const relic = RELIC_MAP[rid];
    if (relic) applyModifierBucket(acc, relic.modifiers);
  }
  for (const tid of params.unlockedTalents) {
    const talent = TALENT_MAP[tid];
    if (talent) applyModifierBucket(acc, talent.modifiers);
  }
  for (const affix of params.weapon.affixes) {
    const key = affix.statKey as keyof RelicModifiers;
    const partial: RelicModifiers = {};
    (partial as Record<string, number>)[key] = affix.value;
    applyModifierBucket(acc, partial);
  }

  const tierBonus =
    params.weapon.tier === 'gold'
      ? 0.25
      : params.weapon.tier === 'purple'
        ? 0.16
        : params.weapon.tier === 'blue'
          ? 0.08
          : 0;

  const maxHp = Math.max(45, Math.round(charDef.baseHp + acc.maxHpDelta + params.runBonuses.maxHpDelta));
  const maxEchoes = Math.max(
    1,
    Math.min(
      6,
      charDef.baseMaxEchoes +
        acc.echoMaxDelta +
        params.runBonuses.maxEchoesDelta +
        (params.namelessMode ? 1 : 0),
    ),
  );

  return {
    maxHp,
    maxSoulfire: 100 + params.runBonuses.maxSoulfireDelta,
    maxEchoes,
    echoDuration: Math.max(3.0, Math.min(10.0, 6.0 + acc.echoDurationDelta)),
    echoDamageRatio: Math.max(0.2, 0.3 + (acc.echoDamagePct + params.runBonuses.echoDamagePct) / 100),
    echoDetonateDamage: Math.round(35 * (1 + acc.echoDetonateDmgPct / 100)),
    echoDetonateRadius: Math.max(3.5, 4.5 + acc.echoDetonateRadiusDelta),
    echoTauntRadius: Math.max(6, 8.5 + acc.echoTauntRadiusDelta),
    echoPlaybackSpeed: Math.max(0.6, Math.min(1.8, 1 + acc.echoSpeedPct / 100)),
    echoDrPerEcho: Math.min(0.15, acc.echoDrPerEchoPct / 100),
    echoShieldPerEcho: acc.echoShieldPerEcho,
    echoAtkPerEcho: acc.echoAtkPerEchoPct / 100,
    echoShatterReflect: acc.echoShatterReflect,
    echoShatterSelfDmg: acc.echoShatterSelfDmg,
    echoHealOnDissipate: acc.echoHealOnDissipatePct / 100,
    echoChaseEnemies: acc.echoChaseEnemies,
    echoDoubleSpawn: acc.echoDoubleSpawn,
    echoTimeSlowOnDetonate: acc.echoTimeSlowOnDetonate,
    echoAwakenInterval: computeEchoAwakenInterval(maxEchoes, acc.echoAwakenDelayDelta),
    attackMultiplier: Math.max(0.6, 1 + tierBonus + (acc.atkDamagePct + params.runBonuses.atkDamagePct) / 100),
    attackSpeedMultiplier: Math.max(0.65, Math.min(2.0, 1 + acc.atkSpeedPct / 100)),
    critChance: Math.max(0.05, Math.min(0.65, 0.08 + acc.critChancePct / 100)),
    critMultiplier: 1.75 + acc.critDamagePct / 100,
    damageReduction: Math.max(-0.2, Math.min(0.55, acc.damageReductionPct / 100)),
    dodgeCooldown: Math.max(0.35, 0.8 * (1 + acc.dodgeCdPct / 100)),
    moveSpeed: Math.max(4.0, charDef.baseSpeed * (1 + acc.moveSpeedPct / 100)),
    lifeSteal: Math.min(0.15, acc.lifeStealPct / 100),
    killHealPct: Math.min(0.12, acc.killHealPct / 100),
    thornsDamage: acc.thornsDamage,
    elementDamageMultiplier: 1 + acc.elementDamagePct / 100,
    emberDotMultiplier: 1 + acc.emberDotPct / 100,
    frostFreezeStacks: Math.max(2, 5 + acc.frostFreezeStacksDelta),
    voidArmorIgnore: Math.min(0.75, 0.3 + acc.voidArmorIgnorePct / 100),
    multiElementMult: 1 + acc.multiElementMult,
    emberDropMultiplier: Math.max(0.5, 1 + acc.emberDropPct / 100),
    shopDiscount: Math.max(-0.5, Math.min(0.5, acc.shopDiscountPct / 100)),
    soulfireGainMultiplier: Math.max(0.5, 1 + acc.soulfireGainPct / 100),
    skillCooldownMultiplier: Math.max(0.45, 1 + acc.skillCdPct / 100),
    executeLowHpMult: acc.executeLowHpMult,
    hpDrainPerSec: acc.hpDrainPerSec,
    noNaturalHeal: acc.noNaturalHeal,
    cheatDeathCount: acc.cheatDeathCount,
  };
}

// === 殘影自動覺醒節奏計算（基礎 6 秒，上限高者略縮短，並支援遺物/詞條/天賦加減）===
export const BASE_ECHO_AWAKEN_DELAY = 6.0;

export function computeEchoAwakenInterval(maxEchoes: number, delayDelta: number): number {
  // 基礎上限為 3；每額外多出 1 格殘影上限，覺醒間隔自然縮短 0.35 秒以維持流暢覆蓋率
  const capSynergyDelta = Math.max(0, maxEchoes - 3) * -0.35;
  const raw = BASE_ECHO_AWAKEN_DELAY + capSynergyDelta + delayDelta;
  return Math.round(Math.max(2.8, Math.min(9.0, raw)) * 100) / 100;
}

// === Echo Ring Buffer Recorder (6 seconds @ 30Hz = 180 frames) ===
export class EchoRecorderBuffer {
  private frames: EchoFrame[] = [];
  private maxDuration: number;

  constructor(maxDuration = 6.0) {
    this.maxDuration = maxDuration;
  }

  setMaxDuration(duration: number): void {
    this.maxDuration = Math.max(3.0, duration);
  }

  pushFrame(frame: EchoFrame): void {
    this.frames.push(frame);
    const cutoff = frame.timestamp - this.maxDuration;
    while (this.frames.length > 2 && this.frames[0].timestamp < cutoff) {
      this.frames.shift();
    }
  }

  clear(): void {
    this.frames = [];
  }

  snapshot(): EchoFrame[] {
    if (this.frames.length === 0) return [];
    const baseTime = this.frames[0].timestamp;
    return this.frames.map((f) => ({
      ...f,
      timestamp: f.timestamp - baseTime,
    }));
  }

  getLength(): number {
    return this.frames.length;
  }
}

export function sampleEchoFrameAt(frames: EchoFrame[], elapsed: number): EchoFrame | null {
  if (frames.length === 0) return null;
  if (frames.length === 1 || elapsed <= frames[0].timestamp) return frames[0];
  const last = frames[frames.length - 1];
  if (elapsed >= last.timestamp) return last;

  // Binary search for bracketing frames
  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].timestamp <= elapsed) lo = mid;
    else hi = mid;
  }
  const a = frames[lo];
  const b = frames[hi];
  const span = Math.max(0.0001, b.timestamp - a.timestamp);
  const t = Math.max(0, Math.min(1, (elapsed - a.timestamp) / span));

  // Shortest angle lerp for rotY
  let dRot = b.rotY - a.rotY;
  while (dRot > Math.PI) dRot -= Math.PI * 2;
  while (dRot < -Math.PI) dRot += Math.PI * 2;

  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    rotY: a.rotY + dRot * t,
    action: t < 0.5 ? a.action : b.action,
    attackTriggered: a.attackTriggered || b.attackTriggered,
    damageScale: Math.max(a.damageScale, b.damageScale),
    timestamp: elapsed,
  };
}

// === Procedural 3-Layer Run Node Map Generator (GDD v1.1 §2.5 & v1.6 §4.1) ===
export function generateLayerMap(layer: LayerId, seed: number): RunMapNode[] {
  const rng = createRng(seed + layer * 9973);
  const layerRooms = ROOMS.filter((r) => r.layer === layer);
  const usedIds = new Set<string>();

  const pickRoom = (type: RoomType, preferredId?: string) => {
    if (preferredId) {
      const exact = layerRooms.find((r) => r.id === preferredId && !usedIds.has(r.id));
      if (exact) {
        usedIds.add(exact.id);
        return exact;
      }
    }
    const candidates = layerRooms.filter((r) => r.type === type && !usedIds.has(r.id));
    if (candidates.length === 0) {
      const fallback = layerRooms.find((r) => r.type === type) ?? layerRooms[0];
      return fallback;
    }
    const chosen = candidates[Math.floor(rng() * candidates.length)];
    usedIds.add(chosen.id);
    return chosen;
  };

  // Layer step counts: Layer 1 = 5 steps, Layer 2 = 6 steps, Layer 3 = 6 steps
  // Step 0: Start Combat (single node)
  // Middle steps: 2 parallel branching lanes (combat / event / shop / elite)
  // Penultimate step: Rest (guaranteed before Boss)
  // Final step: Boss
  const middleSteps = layer === 1 ? 2 : 3;
  const nodes: RunMapNode[] = [];

  // Step 0: Opening Combat
  const startRoom = pickRoom('combat', `R${layer}-01`);
  const startId = `L${layer}_S0_0`;
  nodes.push({
    nodeId: startId,
    layer,
    step: 0,
    lane: 0,
    roomId: startRoom.id,
    roomName: startRoom.name,
    type: 'combat',
    nextNodeIds: [],
    cleared: false,
  });

  // Plan parallel lane types obeying GDD constraints:
  // - Elite guaranteed once (not step 0)
  // - Shop guaranteed once
  // - Event guaranteed once
  // - No consecutive duplicate non-combat types on same lane
  const lanePlans: [RoomType[], RoomType[]] =
    layer === 1
      ? [
          ['combat', 'elite'],
          ['event', 'shop'],
        ]
      : layer === 2
        ? [
            ['combat', 'elite', 'combat'],
            ['shop', 'combat', 'event'],
          ]
        : [
            ['combat', 'combat', 'elite'],
            ['event', 'shop', 'combat'],
          ];

  let prevLayerIds: string[] = [startId];

  for (let step = 1; step <= middleSteps; step++) {
    const currentIds: string[] = [];
    for (let lane = 0; lane < 2; lane++) {
      const targetType = lanePlans[lane][step - 1];
      const room = pickRoom(targetType);
      const nodeId = `L${layer}_S${step}_${lane}`;
      nodes.push({
        nodeId,
        layer,
        step,
        lane: lane as 0 | 1,
        roomId: room.id,
        roomName: room.name,
        type: room.type,
        nextNodeIds: [],
        cleared: false,
      });
      currentIds.push(nodeId);
    }

    // Wire edges from previous step
    if (prevLayerIds.length === 1) {
      const parent = nodes.find((n) => n.nodeId === prevLayerIds[0])!;
      parent.nextNodeIds.push(...currentIds);
    } else {
      const p0 = nodes.find((n) => n.nodeId === prevLayerIds[0])!;
      const p1 = nodes.find((n) => n.nodeId === prevLayerIds[1])!;
      p0.nextNodeIds.push(currentIds[0]);
      p1.nextNodeIds.push(currentIds[1]);
      // Cross-branch option so players have meaningful route choices
      if (rng() > 0.35) p0.nextNodeIds.push(currentIds[1]);
      if (rng() > 0.35) p1.nextNodeIds.push(currentIds[0]);
    }
    prevLayerIds = currentIds;
  }

  // Penultimate step: Guaranteed Rest before Boss
  const restStep = middleSteps + 1;
  const restRoom = pickRoom('rest', layer === 1 ? 'R1-06' : layer === 2 ? 'R2-08' : 'R3-08');
  const restId = `L${layer}_S${restStep}_0`;
  nodes.push({
    nodeId: restId,
    layer,
    step: restStep,
    lane: 0,
    roomId: restRoom.id,
    roomName: restRoom.name,
    type: 'rest',
    nextNodeIds: [],
    cleared: false,
  });
  for (const pid of prevLayerIds) {
    const p = nodes.find((n) => n.nodeId === pid)!;
    p.nextNodeIds.push(restId);
  }

  // Final step: Boss
  const bossStep = middleSteps + 2;
  const bossRoom = pickRoom('boss', `B${layer}`);
  const bossId = `L${layer}_S${bossStep}_0`;
  nodes.push({
    nodeId: bossId,
    layer,
    step: bossStep,
    lane: 0,
    roomId: bossRoom.id,
    roomName: bossRoom.name,
    type: 'boss',
    nextNodeIds: [],
    cleared: false,
  });
  nodes.find((n) => n.nodeId === restId)!.nextNodeIds.push(bossId);

  return nodes;
}

// === Relic Roller (GDD v1.6 §4.3) ===
export function rollRelic(
  layer: LayerId,
  source: 'combat' | 'elite' | 'boss' | 'shop' | 'cursed',
  ownedRelicIds: string[],
  rng: () => number = Math.random,
  forcedRarity?: Rarity,
): string | null {
  const ownedSet = new Set(ownedRelicIds);

  if (source === 'cursed') {
    const pool = RELICS.filter((r) => r.rarity === 'cursed' && !ownedSet.has(r.id));
    if (pool.length === 0) return null;
    return pool[Math.floor(rng() * pool.length)].id;
  }

  let targetRarity: Rarity = forcedRarity ?? 'white';
  if (!forcedRarity) {
    const weights =
      layer === 1
        ? { white: 50, blue: 30, purple: 15, gold: 5 }
        : layer === 2
          ? { white: 42, blue: 33, purple: 19, gold: 6 }
          : { white: 32, blue: 32, purple: 25, gold: 11 };

    if (source === 'elite') {
      weights.white = 0;
      weights.purple += 12;
      weights.gold += 5;
    } else if (source === 'boss') {
      weights.white = 0;
      weights.blue = 10;
      weights.purple += 20;
      weights.gold += 15;
    }

    const total = weights.white + weights.blue + weights.purple + weights.gold;
    let roll = rng() * total;
    if ((roll -= weights.white) < 0) targetRarity = 'white';
    else if ((roll -= weights.blue) < 0) targetRarity = 'blue';
    else if ((roll -= weights.purple) < 0) targetRarity = 'purple';
    else targetRarity = 'gold';
  }

  let pool = RELICS.filter((r) => r.rarity === targetRarity && !ownedSet.has(r.id));
  if (pool.length === 0) {
    pool = RELICS.filter((r) => r.rarity !== 'cursed' && !ownedSet.has(r.id));
  }
  if (pool.length === 0) return null;
  return pool[Math.floor(rng() * pool.length)].id;
}

export function rollWeaponAffix(
  existingAffixIds: string[],
  rng: () => number = Math.random,
): RolledAffix {
  const used = new Set(existingAffixIds);
  const candidates = WEAPON_AFFIXES.filter((a) => !used.has(a.id));
  const def =
    candidates.length > 0
      ? candidates[Math.floor(rng() * candidates.length)]
      : WEAPON_AFFIXES[Math.floor(rng() * WEAPON_AFFIXES.length)];
  const rawVal = def.minValue + rng() * (def.maxValue - def.minValue);
  const value = def.unit === 's' ? Math.round(rawVal * 10) / 10 : Math.round(rawVal);
  return {
    id: def.id,
    name: def.name,
    statKey: def.statKey,
    value,
    unit: def.unit,
    rarity: def.rarity,
  };
}

export function buildShopInventory(
  layer: LayerId,
  ownedRelics: string[],
  discount: number,
  rng: () => number = Math.random,
): ShopItem[] {
  const applyPrice = (base: number) => Math.max(20, Math.round(base * (1 - discount)));
  const items: ShopItem[] = [];
  const picked = [...ownedRelics];

  for (let i = 0; i < 3; i++) {
    const forced: Rarity | undefined = layer === 3 && i === 0 ? 'gold' : undefined;
    const rid = rollRelic(layer, 'shop', picked, rng, forced);
    if (rid) {
      picked.push(rid);
      const relic = RELIC_MAP[rid];
      const basePrice =
        relic.rarity === 'gold'
          ? 210
          : relic.rarity === 'purple'
            ? 155
            : relic.rarity === 'blue'
              ? 115
              : 85;
      items.push({
        id: `shop_relic_${i}_${rid}`,
        kind: 'relic',
        name: relic.name,
        description: `${relic.effectText}${relic.tradeoffText !== '無' ? `（代價：${relic.tradeoffText}）` : ''}`,
        price: applyPrice(basePrice),
        relicId: rid,
        rarity: relic.rarity,
        purchased: false,
      });
    }
  }

  items.push({
    id: 'shop_heal',
    kind: 'heal',
    name: '餘燼藥劑（回復 35% 生命）',
    description: '飲下溫熱灰水，立即回復 35% 最大生命值。',
    price: applyPrice(80),
    purchased: false,
  });

  items.push({
    id: 'shop_reforge',
    kind: 'reforge',
    name: '武器詞條重鑄',
    description: '以爐火重新鍛造武器詞條並追加 1 條新詞條（最多 3 條）。',
    price: applyPrice(60),
    purchased: false,
  });

  if (ownedRelics.length > 0) {
    items.push({
      id: 'shop_remove',
      kind: 'remove_relic',
      name: '剝離遺物',
      description: '移除最後一件不需要或帶詛咒的遺物。',
      price: applyPrice(100),
      purchased: false,
    });
  }

  if (layer === 2) {
    items.push({
      id: 'shop_frost_weapon',
      kind: 'frost_weapon',
      name: '寒霜淬鍊兵器',
      description: '將當前武器晉升為霜系史詩兵器，並附加隨機詞條。',
      price: applyPrice(140),
      purchased: false,
    });
  }

  if (layer === 3) {
    items.push({
      id: 'shop_revive',
      kind: 'revive',
      name: '回聲復生契印',
      description: '本局額外獲得 1 次免死復生機會。',
      price: applyPrice(190),
      purchased: false,
    });
  }

  return items;
}

// === 技能實際魂火消耗計算（支援 GDD 原典嚴格模式將技能二統一對齊 35 點）===
export function getEffectiveSkillSoulfireCost(
  skill: Pick<SkillDefinition, 'slot' | 'soulfireCost'>,
  strictGddMode?: boolean,
): number {
  if (strictGddMode && skill.slot === 'skill2') {
    return 35;
  }
  return skill.soulfireCost;
}

// === Ending Evaluator (GDD v1.2 §6.4 & v1.4 §2.4) ===
export function evaluateAvailableEndings(params: {
  unlockedLoreCount: number;
  activeEchoesAtBossKill: number;
  namelessMode: boolean;
  unlockedAchievementsCount: number;
  strictGddMode?: boolean;
}): {
  canLeave: boolean;
  canEnterBell: boolean;
  canResonateTogether: boolean;
} {
  if (params.strictGddMode) {
    // GDD 原典嚴格門檻：真結局需全 30 則碎片且終戰場上至少 3 殘影；隱藏結局需無名模式＋全 40 成就＋真結局條件
    const canEnterBell =
      params.unlockedLoreCount >= 30 && params.activeEchoesAtBossKill >= 3;
    const canResonateTogether =
      canEnterBell && params.namelessMode && params.unlockedAchievementsCount >= 40;
    return {
      canLeave: true,
      canEnterBell,
      canResonateTogether,
    };
  }

  const canEnterBell =
    params.activeEchoesAtBossKill >= 2 || params.unlockedLoreCount >= 12;
  const canResonateTogether =
    params.namelessMode ||
    (params.unlockedLoreCount >= 20 && params.activeEchoesAtBossKill >= 3) ||
    params.unlockedAchievementsCount >= 25;
  return {
    canLeave: true,
    canEnterBell,
    canResonateTogether,
  };
}

// === Default Save & Storage ===
export const SAVE_STORAGE_KEY = 'ember_echo_save_v1';
export const RUN_SAVE_STORAGE_KEY = 'ember_echo_run_save_v1';
export const LEADERBOARD_STORAGE_KEY = 'ember_echo_leaderboard_v1';

export const DEFAULT_KEYBINDS: KeybindConfig = {
  skill1: 'KeyQ',
  skill2: 'KeyE',
  ultimate: 'KeyR',
  detonate: 'KeyX',
  dodge: 'Space',
  lockOn: 'Tab',
};

export function formatKeyCodeLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'SPACE';
  if (code === 'Tab') return 'TAB';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  return code.toUpperCase();
}

export function createDefaultSave(): MetaSaveData {
  return {
    version: '1.8',
    ash: 320, // Give players starter ash so they can try Talent Tree upgrades right away
    unlockedTalents: [],
    unlockedCharacters: ['keeper', 'weaver', 'bellringer', 'faceless'],
    discoveredEnemies: ['ash_moth', 'ember_hound'],
    collectedRelics: [],
    unlockedLore: ['L01'],
    unlockedAchievements: [],
    namelessModeUnlocked: false,
    shopDialogueCount: 0,
    hasSeenIntro: false,
    stats: {
      runsPlayed: 0,
      totalKills: 0,
      totalDeaths: 0,
      totalEchoesSpawned: 0,
      totalEchoesDetonated: 0,
      totalAshEarned: 320,
      bestClearTimeSec: null,
      clearsLayer1: 0,
      clearsLayer2: 0,
      clearsLayer3: 0,
      selfClonesDefeated: 0,
    },
    settings: {
      cameraShake: 100,
      screenFlash: true,
      autoDetonateEcho: false,
      damageNumbers: 'all',
      muted: false,
      masterVolume: 75,
      fontScale: 100,
      colorblindMode: 'none',
      showTutorials: true,
      subtitlesEnabled: true,
      executionCam: true,
      locale: 'zh-TW',
      strictGddMode: false,
      keybinds: { ...DEFAULT_KEYBINDS },
    },
  };
}

export function loadMetaSave(): MetaSaveData {
  const defaults = createDefaultSave();
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<MetaSaveData>;
    return {
      ...defaults,
      ...parsed,
      unlockedCharacters: Array.from(
        new Set([...defaults.unlockedCharacters, ...(parsed.unlockedCharacters ?? [])]),
      ),
      stats: { ...defaults.stats, ...(parsed.stats ?? {}) },
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
        keybinds: {
          ...DEFAULT_KEYBINDS,
          ...(parsed.settings?.keybinds ?? {}),
        },
      },
    };
  } catch {
    return defaults;
  }
}

export function persistMetaSave(save: MetaSaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function loadRunSave(): RunSaveData | null {
  try {
    const raw = localStorage.getItem(RUN_SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RunSaveData;
    if (!parsed || !parsed.currentNodeId || !parsed.allLayerMaps) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistRunSave(run: RunSaveData): void {
  try {
    localStorage.setItem(RUN_SAVE_STORAGE_KEY, JSON.stringify(run));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearRunSave(): void {
  try {
    localStorage.removeItem(RUN_SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function getSeededBenchmarks(seedLabel: string): LeaderboardEntry[] {
  return [
    {
      id: 'bench_daily_1',
      playerName: '守鐘人・燼影',
      characterId: 'weaver',
      category: 'daily',
      clearTimeSec: 842,
      damageTaken: 65,
      echoesDetonated: 24,
      kills: 76,
      layerReached: 3,
      seedLabel,
      isPlayer: false,
    },
    {
      id: 'bench_daily_2',
      playerName: '灰燼行者・零',
      characterId: 'keeper',
      category: 'daily',
      clearTimeSec: 1025,
      damageTaken: 110,
      echoesDetonated: 18,
      kills: 71,
      layerReached: 3,
      seedLabel,
      isPlayer: false,
    },
    {
      id: 'bench_speed_1',
      playerName: '影刃速通・玖',
      characterId: 'weaver',
      category: 'speedrun',
      clearTimeSec: 714,
      damageTaken: 90,
      echoesDetonated: 31,
      kills: 64,
      layerReached: 3,
      seedLabel: '全層競速',
      isPlayer: false,
    },
    {
      id: 'bench_nohit_1',
      playerName: '霜鐘聽者・玄',
      characterId: 'bellringer',
      category: 'no_hit',
      clearTimeSec: 1180,
      damageTaken: 0,
      echoesDetonated: 27,
      kills: 82,
      layerReached: 3,
      seedLabel: '無傷殿堂',
      isPlayer: false,
    },
    {
      id: 'bench_echo_1',
      playerName: '千面傀儡師',
      characterId: 'faceless',
      category: 'echo_master',
      clearTimeSec: 1090,
      damageTaken: 80,
      echoesDetonated: 48,
      kills: 88,
      layerReached: 3,
      seedLabel: '殘影大師',
      isPlayer: false,
    },
  ];
}

export function loadLeaderboard(todaySeedLabel: string): LeaderboardEntry[] {
  const benchmarks = getSeededBenchmarks(todaySeedLabel);
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return benchmarks;
    const saved = JSON.parse(raw) as LeaderboardEntry[];
    return [...benchmarks, ...saved];
  } catch {
    return benchmarks;
  }
}

export function recordLeaderboardRun(entry: Omit<LeaderboardEntry, 'id' | 'isPlayer'>): void {
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    const existing: LeaderboardEntry[] = raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
    const next: LeaderboardEntry = {
      ...entry,
      id: `plr_${Date.now()}`,
      isPlayer: true,
    };
    const merged = [next, ...existing].slice(0, 40);
    localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage errors
  }
}

export function getElementLabel(el: ElementType): string {
  if (el === 'ember') return '燼火';
  if (el === 'frost') return '寒霜';
  return '影蝕';
}

export function getRarityColor(rarity: Rarity): string {
  switch (rarity) {
    case 'white':
      return '#cbd5e1';
    case 'blue':
      return '#56c2e8';
    case 'purple':
      return '#c07cff';
    case 'gold':
      return '#f5b841';
    case 'cursed':
      return '#e84855';
  }
}

export function getRarityLabel(rarity: Rarity): string {
  switch (rarity) {
    case 'white':
      return '普通';
    case 'blue':
      return '稀有';
    case 'purple':
      return '史詩';
    case 'gold':
      return '傳說';
    case 'cursed':
      return '詛咒';
  }
}
