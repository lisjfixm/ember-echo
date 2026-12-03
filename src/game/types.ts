import type { TutorialProgressState } from './tutorial';

export type ElementType = 'ember' | 'frost' | 'void';
export type ResistanceLevel = 'weak' | 'neutral' | 'resist';
export type EchoInteractionType = 'A' | 'B' | 'C' | 'D' | 'BOSS_MIXED';
export type Rarity = 'white' | 'blue' | 'purple' | 'gold' | 'cursed';
export type CharacterId = 'keeper' | 'weaver' | 'bellringer' | 'faceless';
export type WeaponId = 'heavy_blade' | 'twin_blades' | 'spear';
export type RoomType = 'combat' | 'event' | 'shop' | 'rest' | 'elite' | 'boss';
export type RoomSize = 'S' | 'M' | 'L' | 'XL' | 'Corridor';
export type LayerId = 1 | 2 | 3;

export type GameScreenState =
  | 'title'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'victory';

export type ActiveOverlay =
  | 'none'
  | 'character_select'
  | 'node_map'
  | 'event'
  | 'shop'
  | 'rest'
  | 'codex'
  | 'talents'
  | 'settings'
  | 'build_summary'
  | 'relic_draft'
  | 'story_cutscene'
  | 'daily_leaderboard'
  | 'ending_choice';

export interface SkillDefinition {
  id: string;
  slot: 'skill1' | 'skill2' | 'ultimate' | 'passive';
  name: string;
  typeLabel: string;
  description: string;
  damage: number;
  soulfireCost: number;
  cooldown: number;
  range: number;
  radius: number;
}

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  realName: string;
  role: string;
  accentHex: string;
  echoHex: string;
  baseHp: number;
  baseSpeed: number;
  baseMaxEchoes: number;
  defaultWeapon: WeaponId;
  bio: string;
  quote: string;
  unlockHint: string;
  skills: SkillDefinition[];
  voiceLines: Record<string, string>;
}

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  style: string;
  lightDamage: [number, number, number];
  heavyDamage: number;
  attackInterval: number;
  range: number;
  arcRad: number;
  pierceCount: number;
  description: string;
}

export interface WeaponAffix {
  id: string;
  pool: 'attack' | 'element' | 'echo' | 'survival';
  name: string;
  rarity: 'white' | 'blue' | 'purple';
  statKey: string;
  minValue: number;
  maxValue: number;
  unit: '%' | 'flat' | 's';
}

export interface RolledAffix {
  id: string;
  name: string;
  statKey: string;
  value: number;
  unit: '%' | 'flat' | 's';
  rarity: 'white' | 'blue' | 'purple';
}

export interface EquippedWeapon {
  weaponId: WeaponId;
  tier: Rarity;
  element: ElementType;
  affixes: RolledAffix[];
}

export interface EnemyDefinition {
  id: string;
  name: string;
  enName: string;
  tier: 'minion' | 'elite' | 'boss';
  layers: LayerId[];
  hp: number;
  shield: number;
  damage: number;
  secondaryDamage?: number;
  moveSpeed: number;
  dashSpeed?: number;
  telegraphSec: number;
  attackCooldown: number;
  attackRange: number;
  poise: number;
  echoInteraction: EchoInteractionType;
  resistances: Record<ElementType, ResistanceLevel>;
  emberDrop: number;
  maxSimultaneous: number;
  behaviorSummary: string;
  counterTip: string;
  archetype:
    | 'moth'
    | 'hound'
    | 'golem'
    | 'scavenger'
    | 'gnawer'
    | 'sentinel'
    | 'wraith'
    | 'drifter'
    | 'crawler'
    | 'shade'
    | 'thief'
    | 'bellguard'
    | 'butcher'
    | 'molten_colossus'
    | 'warden'
    | 'weaver_boss'
    | 'devourer'
    | 'ember_colossus'
    | 'frostbell_sentinel'
    | 'nameless_bell';
  accentHex: string;
  scale: number;
}

export interface RelicModifiers {
  echoDamagePct?: number;
  echoMaxDelta?: number;
  echoDurationDelta?: number;
  echoDetonateDmgPct?: number;
  echoDetonateRadiusDelta?: number;
  echoTauntRadiusDelta?: number;
  echoSpeedPct?: number;
  echoHealOnDissipatePct?: number;
  echoDrPerEchoPct?: number;
  echoShieldPerEcho?: number;
  echoAtkPerEchoPct?: number;
  echoShatterReflect?: number;
  echoShatterSelfDmg?: number;
  echoChaseEnemies?: boolean;
  echoDoubleSpawn?: boolean;
  echoTimeSlowOnDetonate?: boolean;
  /** 殘影自動覺醒間隔調整（秒，負值縮短冷卻、正值延長冷卻） */
  echoAwakenDelayDelta?: number;
  elementDamagePct?: number;
  emberDotPct?: number;
  frostFreezeStacksDelta?: number;
  voidArmorIgnorePct?: number;
  multiElementMult?: number;
  maxHpDelta?: number;
  atkDamagePct?: number;
  atkSpeedPct?: number;
  critChancePct?: number;
  critDamagePct?: number;
  damageReductionPct?: number;
  dodgeCdPct?: number;
  moveSpeedPct?: number;
  lifeStealPct?: number;
  killHealPct?: number;
  thornsDamage?: number;
  cheatDeathCount?: number;
  emberDropPct?: number;
  shopDiscountPct?: number;
  soulfireGainPct?: number;
  skillCdPct?: number;
  executeLowHpMult?: number;
  hpDrainPerSec?: number;
  noNaturalHeal?: boolean;
}

export interface RelicDefinition {
  id: string;
  name: string;
  category: 'echo' | 'element' | 'survival' | 'economy' | 'weapon' | 'cursed';
  rarity: Rarity;
  effectText: string;
  tradeoffText: string;
  modifiers: RelicModifiers;
}

export interface TalentNode {
  id: string;
  branch: 'survival' | 'echo' | 'element';
  tier: 1 | 2 | 3 | 4 | 5;
  col: 0 | 1 | 2;
  name: string;
  description: string;
  cost: number;
  modifiers: RelicModifiers;
}

export interface EventChoice {
  id: string;
  label: string;
  summary: string;
  effectType:
    | 'hp_for_purple_relic'
    | 'embers_for_reforge'
    | 'gain_embers'
    | 'blueprint_forge'
    | 'melt_relic'
    | 'embers_add_affix'
    | 'echo_cap_for_hp'
    | 'hp_for_echo_dmg'
    | 'embers_ambush'
    | 'void_relic_minus_hp'
    | 'gain_affix_stone'
    | 'scavenge_random'
    | 'relic_ambush'
    | 'sacrifice_weapon_purple'
    | 'echo_cap_upgrade_weapon'
    | 'echo_cap2_gold_relic'
    | 'gain_echo_dmg_perm'
    | 'echo_cap_for_atk'
    | 'hp_cap_for_soulfire'
    | 'embers_for_purple_relic'
    | 'feed_relic_double_embers'
    | 'feed_all_echoes'
    | 'hp40_gold_relic'
    | 'leave';
  amount?: number;
}

export interface EventDefinition {
  id: string;
  roomId: string;
  title: string;
  layer: LayerId;
  description: string;
  choices: EventChoice[];
}

export interface AchievementDefinition {
  id: string;
  category: 'progress' | 'challenge' | 'hidden';
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  name: string;
  condition: string;
  targetValue: number;
  statKey: string;
}

export interface LoreFragment {
  id: string;
  category: 'bell' | 'last_words' | 'echo_notes';
  title: string;
  summary: string;
  sourceHint: string;
  fullText: string;
}

export interface RoomWave {
  enemies: Array<{ enemyId: string; count: number }>;
}

export interface RoomDefinition {
  id: string;
  layer: LayerId;
  name: string;
  type: RoomType;
  size: RoomSize;
  widthMeters: number;
  depthMeters: number;
  terrainFeature: string;
  hazard?: 'none' | 'blood_slow' | 'ice_slide' | 'void_edges' | 'fire_lanes' | 'lava_pit';
  obstacleStyle: 'bazaar' | 'forge' | 'slaughter' | 'pillars' | 'ice_pillars' | 'bridges' | 'void_platform' | 'sanctuary';
  waves: RoomWave[];
  emberReward: number;
  relicDropChance: number;
  eventId?: string;
}

export interface RunMapNode {
  nodeId: string;
  layer: LayerId;
  step: number;
  lane: 0 | 1;
  roomId: string;
  roomName: string;
  type: RoomType;
  nextNodeIds: string[];
  cleared: boolean;
}

export interface EchoFrame {
  x: number;
  y: number;
  z: number;
  rotY: number;
  action: 'idle' | 'move' | 'light' | 'heavy' | 'skill1' | 'skill2' | 'dodge';
  attackTriggered: boolean;
  damageScale: number;
  timestamp: number;
}

export interface RecordedEchoData {
  id: string;
  frames: EchoFrame[];
  duration: number;
  element: ElementType;
  originX: number;
  originZ: number;
}

export interface ComputedPlayerStats {
  maxHp: number;
  maxSoulfire: number;
  maxEchoes: number;
  echoDuration: number;
  echoDamageRatio: number;
  echoDetonateDamage: number;
  echoDetonateRadius: number;
  echoTauntRadius: number;
  echoPlaybackSpeed: number;
  echoDrPerEcho: number;
  echoShieldPerEcho: number;
  echoAtkPerEcho: number;
  echoShatterReflect: number;
  echoShatterSelfDmg: number;
  echoHealOnDissipate: number;
  echoChaseEnemies: boolean;
  echoDoubleSpawn: boolean;
  echoTimeSlowOnDetonate: boolean;
  /** 殘影自動覺醒鑄成間隔（秒） */
  echoAwakenInterval: number;
  attackMultiplier: number;
  attackSpeedMultiplier: number;
  critChance: number;
  critMultiplier: number;
  damageReduction: number;
  dodgeCooldown: number;
  moveSpeed: number;
  lifeSteal: number;
  killHealPct: number;
  thornsDamage: number;
  elementDamageMultiplier: number;
  emberDotMultiplier: number;
  frostFreezeStacks: number;
  voidArmorIgnore: number;
  multiElementMult: number;
  emberDropMultiplier: number;
  shopDiscount: number;
  soulfireGainMultiplier: number;
  skillCooldownMultiplier: number;
  executeLowHpMult: number;
  hpDrainPerSec: number;
  noNaturalHeal: boolean;
  cheatDeathCount: number;
}

export interface KeybindConfig {
  skill1: string;
  skill2: string;
  ultimate: string;
  detonate: string;
  dodge: string;
  lockOn: string;
}

export type LocaleCode = 'zh-TW' | 'zh-CN' | 'en' | 'ja';

export interface SettingsData {
  cameraShake: number; // 0 - 150
  screenFlash: boolean;
  autoDetonateEcho: boolean;
  damageNumbers: 'all' | 'crit' | 'off';
  muted: boolean;
  masterVolume: number; // 0 - 100
  fontScale: 100 | 115 | 125 | 150;
  colorblindMode: 'none' | 'deuteranopia' | 'tritanopia' | 'high_contrast';
  showTutorials: boolean;
  subtitlesEnabled: boolean;
  executionCam: boolean;
  locale?: LocaleCode;
  /** GDD 原典嚴格模式（套用原典三結局門檻與無面者技能二 35 魂火消耗） */
  strictGddMode?: boolean;
  keybinds: KeybindConfig;
}

export interface RunSaveData {
  savedAtIso: string;
  characterId: CharacterId;
  weapon: EquippedWeapon;
  layer: LayerId;
  currentNodeId: string;
  allLayerMaps: Record<LayerId, RunMapNode[]>;
  hp: number;
  soulfire: number;
  embers: number;
  relicIds: string[];
  blueprints: number;
  affixStones: number;
  revivesLeft: number;
  namelessMode: boolean;
  dailySeedLabel: string | null;
  runTimeSec: number;
  kills: number;
  deaths: number;
  echoesUsed: number;
  echoesDetonated: number;
  runSeed: number;
  runBonuses: {
    maxHpDelta: number;
    maxEchoesDelta: number;
    echoDamagePct: number;
    atkDamagePct: number;
    maxSoulfireDelta: number;
  };
  /** 存檔當下場上活躍的友善殘影數量（用於讀檔復原） */
  savedEchoCount?: number;
  /** 存檔當下自動覺醒進度計時（秒） */
  echoAwakenTimer?: number;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  characterId: CharacterId;
  category: 'daily' | 'speedrun' | 'no_hit' | 'echo_master';
  clearTimeSec: number;
  damageTaken: number;
  echoesDetonated: number;
  kills: number;
  layerReached: LayerId;
  seedLabel: string;
  isPlayer: boolean;
}

export interface MetaSaveData {
  version: string;
  ash: number;
  unlockedTalents: string[];
  unlockedCharacters: CharacterId[];
  discoveredEnemies: string[];
  collectedRelics: string[];
  unlockedLore: string[];
  unlockedAchievements: string[];
  namelessModeUnlocked: boolean;
  shopDialogueCount: number;
  hasSeenIntro?: boolean;
  tutorialCompleted?: boolean;
  stats: {
    runsPlayed: number;
    totalKills: number;
    totalDeaths: number;
    totalEchoesSpawned: number;
    totalEchoesDetonated: number;
    totalAshEarned: number;
    bestClearTimeSec: number | null;
    clearsLayer1: number;
    clearsLayer2: number;
    clearsLayer3: number;
    selfClonesDefeated: number;
  };
  settings: SettingsData;
}

export interface ShopItem {
  id: string;
  kind: 'relic' | 'heal' | 'remove_relic' | 'reforge' | 'frost_weapon' | 'revive';
  name: string;
  description: string;
  price: number;
  relicId?: string;
  rarity?: Rarity;
  purchased: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  shield: number;
  soulfire: number;
  maxSoulfire: number;
  embers: number;
  layer: LayerId;
  roomId: string;
  roomName: string;
  roomType: RoomType;
  roomCleared: boolean;
  waveIndex: number;
  waveTotal: number;
  enemiesRemaining: number;
  element: ElementType;
  characterId: CharacterId;
  weapon: EquippedWeapon;
  relics: string[];
  activeEchoes: Array<{
    id: string;
    progress: number;
    remainingSec: number;
    isStolen: boolean;
  }>;
  maxEchoes: number;
  /** 自動覺醒進度（0 ~ 1） */
  echoAwakenProgress: number;
  /** 距離下次自動覺醒剩餘秒數 */
  echoAwakenRemainingSec: number;
  /** 當前自動覺醒總間隔秒數 */
  echoAwakenIntervalSec: number;
  /** 是否正處於戰鬥中且正在自動蓄能覺醒 */
  echoAwakenActive: boolean;
  inResonance: boolean;
  dodgeCharges: number;
  maxDodgeCharges: number;
  skill1Cd: number;
  skill1MaxCd: number;
  skill2Cd: number;
  skill2MaxCd: number;
  ultCd: number;
  ultMaxCd: number;
  comboCount: number;
  bossBar: {
    name: string;
    hp: number;
    maxHp: number;
    shield: number;
    maxShield: number;
    phase: number;
    tier: 'elite' | 'boss';
  } | null;
  lockedEnemyName: string | null;
  copiedEnemyName: string | null;
  activePrompt: string | null;
  voiceSubtitle: { speaker: string; text: string } | null;
  damageFlash: number;
  runTimeSec: number;
  kills: number;
  deaths: number;
  echoesUsed: number;
  echoesDetonated: number;
  blueprints: number;
  affixStones: number;
  revivesLeft: number;
  namelessMode: boolean;
  dailySeedLabel: string | null;
  playerNormX: number;
  playerNormZ: number;
  minimapEntities: Array<{ x: number; z: number; kind: 'enemy' | 'echo' | 'boss' | 'portal' }>;
  floatingTexts: Array<{
    id: number;
    text: string;
    screenX: number;
    screenY: number;
    color: string;
    isCrit: boolean;
    age: number;
  }>;
  enemyBars: Array<{
    uid: number;
    name: string;
    hp: number;
    maxHp: number;
    shield: number;
    maxShield: number;
    echoType: EchoInteractionType;
    screenX: number;
    screenY: number;
    isBurning: boolean;
    frostStacks: number;
    isFrozen: boolean;
    isChanneling: boolean;
    isStaggered: boolean;
    isLocked: boolean;
  }>;
  /** 教學關即時試煉狀態（一般對局為 null） */
  tutorialProgress?: TutorialProgressState | null;
}
