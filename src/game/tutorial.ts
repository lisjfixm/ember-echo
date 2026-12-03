// 互動式教學關（鐘樓演武場）純邏輯狀態機與四語系文本
import type { LocaleCode, RoomDefinition } from './types';

export type TutorialStepId =
  | 'move_dodge'
  | 'combo_strike'
  | 'element_skill'
  | 'echo_awaken'
  | 'echo_detonate'
  | 'final_spar';

export interface TutorialStepWave {
  enemies: Array<{ enemyId: string; count: number }>;
}

export interface TutorialStepSpec {
  id: TutorialStepId;
  index: number;
  wave: TutorialStepWave | null;
}

export const TUTORIAL_ROOM: RoomDefinition = {
  id: 'TUT-01',
  layer: 1,
  name: '鐘樓演武場',
  type: 'combat',
  size: 'M',
  widthMeters: 26,
  depthMeters: 26,
  terrainFeature: '寬闊青石演武場，無地形陷阱，專供行者修習步伐、連段、元素與殘影共鳴。',
  hazard: 'none',
  obstacleStyle: 'pillars',
  waves: [],
  emberReward: 0,
  relicDropChance: 0,
};

export const TUTORIAL_STEPS: TutorialStepSpec[] = [
  { id: 'move_dodge', index: 0, wave: null },
  {
    id: 'combo_strike',
    index: 1,
    wave: { enemies: [{ enemyId: 'ash_moth', count: 2 }] },
  },
  {
    id: 'element_skill',
    index: 2,
    wave: { enemies: [{ enemyId: 'slag_golem', count: 1 }, { enemyId: 'ash_moth', count: 1 }] },
  },
  {
    id: 'echo_awaken',
    index: 3,
    wave: { enemies: [{ enemyId: 'ash_moth', count: 2 }] },
  },
  {
    id: 'echo_detonate',
    index: 4,
    wave: { enemies: [{ enemyId: 'ash_moth', count: 2 }] },
  },
  {
    id: 'final_spar',
    index: 5,
    wave: { enemies: [{ enemyId: 'ash_moth', count: 2 }, { enemyId: 'ember_hound', count: 1 }] },
  },
];

export const TUTORIAL_MOVE_TARGET_METERS = 2.5;
export const TUTORIAL_LIGHT_TARGET = 3;
export const TUTORIAL_HEAVY_TARGET = 1;
export const TUTORIAL_FINAL_SPAR_KILLS = 3;
export const TUTORIAL_FIRST_CLEAR_ASH = 60;

export interface TutorialProgressState {
  stepIndex: number;
  completed: boolean;
  distanceMoved: number;
  dodges: number;
  lightAttacks: number;
  heavyAttacks: number;
  elementSwitches: number;
  skillsCast: number;
  echoesAwakened: number;
  resonanceTouched: boolean;
  echoesDetonated: number;
  finalKills: number;
}

export type TutorialEvent =
  | { type: 'move'; meters: number }
  | { type: 'dodge' }
  | { type: 'light_attack' }
  | { type: 'heavy_attack' }
  | { type: 'element_switch' }
  | { type: 'skill_cast' }
  | { type: 'echo_awaken' }
  | { type: 'resonance' }
  | { type: 'echo_detonate' }
  | { type: 'enemy_kill' };

export interface TutorialAdvanceResult {
  state: TutorialProgressState;
  stepJustAdvanced: boolean;
  justCompleted: boolean;
  newStep: TutorialStepSpec | null;
}

export function createInitialTutorialState(): TutorialProgressState {
  return {
    stepIndex: 0,
    completed: false,
    distanceMoved: 0,
    dodges: 0,
    lightAttacks: 0,
    heavyAttacks: 0,
    elementSwitches: 0,
    skillsCast: 0,
    echoesAwakened: 0,
    resonanceTouched: false,
    echoesDetonated: 0,
    finalKills: 0,
  };
}

export function isCurrentTutorialStepSatisfied(state: TutorialProgressState): boolean {
  if (state.completed) return true;
  const spec = TUTORIAL_STEPS[state.stepIndex];
  if (!spec) return true;

  switch (spec.id) {
    case 'move_dodge':
      return state.distanceMoved >= TUTORIAL_MOVE_TARGET_METERS && state.dodges >= 1;
    case 'combo_strike':
      return state.lightAttacks >= TUTORIAL_LIGHT_TARGET && state.heavyAttacks >= TUTORIAL_HEAVY_TARGET;
    case 'element_skill':
      return state.elementSwitches >= 1 && state.skillsCast >= 1;
    case 'echo_awaken':
      return state.echoesAwakened >= 1;
    case 'echo_detonate':
      return state.echoesDetonated >= 1;
    case 'final_spar':
      return state.finalKills >= TUTORIAL_FINAL_SPAR_KILLS;
    default:
      return false;
  }
}

export function advanceTutorialProgress(
  prev: TutorialProgressState,
  event: TutorialEvent,
): TutorialAdvanceResult {
  if (prev.completed) {
    return { state: prev, stepJustAdvanced: false, justCompleted: false, newStep: null };
  }

  const next: TutorialProgressState = { ...prev };
  const activeStep = TUTORIAL_STEPS[prev.stepIndex];
  if (!activeStep) {
    return { state: prev, stepJustAdvanced: false, justCompleted: false, newStep: null };
  }

  switch (event.type) {
    case 'move':
      if (activeStep.id === 'move_dodge' && event.meters > 0) {
        next.distanceMoved = Math.min(TUTORIAL_MOVE_TARGET_METERS, next.distanceMoved + event.meters);
      }
      break;
    case 'dodge':
      if (activeStep.id === 'move_dodge') {
        next.dodges += 1;
      }
      break;
    case 'light_attack':
      if (activeStep.id === 'combo_strike') {
        next.lightAttacks = Math.min(TUTORIAL_LIGHT_TARGET, next.lightAttacks + 1);
      }
      break;
    case 'heavy_attack':
      if (activeStep.id === 'combo_strike') {
        next.heavyAttacks = Math.min(TUTORIAL_HEAVY_TARGET, next.heavyAttacks + 1);
      }
      break;
    case 'element_switch':
      if (activeStep.id === 'element_skill') {
        next.elementSwitches += 1;
      }
      break;
    case 'skill_cast':
      if (activeStep.id === 'element_skill') {
        next.skillsCast += 1;
      }
      break;
    case 'echo_awaken':
      if (activeStep.id === 'echo_awaken') {
        next.echoesAwakened += 1;
      }
      break;
    case 'resonance':
      if (activeStep.id === 'echo_detonate') {
        next.resonanceTouched = true;
      }
      break;
    case 'echo_detonate':
      if (activeStep.id === 'echo_detonate') {
        next.echoesDetonated += 1;
      }
      break;
    case 'enemy_kill':
      if (activeStep.id === 'final_spar') {
        next.finalKills = Math.min(TUTORIAL_FINAL_SPAR_KILLS, next.finalKills + 1);
      }
      break;
  }

  if (isCurrentTutorialStepSatisfied(next)) {
    if (next.stepIndex + 1 >= TUTORIAL_STEPS.length) {
      next.completed = true;
      return {
        state: next,
        stepJustAdvanced: true,
        justCompleted: true,
        newStep: null,
      };
    }
    next.stepIndex += 1;
    return {
      state: next,
      stepJustAdvanced: true,
      justCompleted: false,
      newStep: TUTORIAL_STEPS[next.stepIndex],
    };
  }

  return {
    state: next,
    stepJustAdvanced: false,
    justCompleted: false,
    newStep: null,
  };
}

export interface TutorialChecklistItem {
  label: string;
  done: boolean;
  progressText: string;
}

export interface TutorialStepDisplay {
  arenaName: string;
  eyebrow: string;
  title: string;
  instruction: string;
  tip: string;
  checklist: TutorialChecklistItem[];
}

export interface TutorialKeyHints {
  dodge: string;
  skill1: string;
  skill2: string;
  ult: string;
  detonate: string;
}

const ARENA_NAMES: Record<LocaleCode, string> = {
  'zh-TW': '鐘樓演武場',
  'zh-CN': '钟楼演武场',
  en: 'Belfry Proving Grounds',
  ja: '鐘楼の演武場',
};

export function getTutorialArenaName(locale?: LocaleCode): string {
  const loc = locale && locale in ARENA_NAMES ? locale : 'zh-TW';
  return ARENA_NAMES[loc];
}

export interface TutorialFloatingCopy {
  stepClear: string;
  complete: string;
  bellHeal: string;
  resonanceActive: string;
}

const TUTORIAL_FLOATING_COPY: Record<LocaleCode, TutorialFloatingCopy> = {
  'zh-TW': {
    stepClear: '試煉通過！',
    complete: '演武結業！',
    bellHeal: '演武護佑・生命回復',
    resonanceActive: '共鳴增傷 +20%！',
  },
  'zh-CN': {
    stepClear: '试炼通过！',
    complete: '演武结业！',
    bellHeal: '演武护佑・生命回复',
    resonanceActive: '共鸣增伤 +20%！',
  },
  en: {
    stepClear: 'TRIAL CLEARED!',
    complete: 'TRAINING COMPLETE!',
    bellHeal: 'BELFRY WARD · HP RESTORED',
    resonanceActive: 'RESONANCE +20% DMG!',
  },
  ja: {
    stepClear: '試練達成！',
    complete: '演習修了！',
    bellHeal: '鐘楼の加護・体力回復',
    resonanceActive: '共鳴強化 +20%！',
  },
};

export function getTutorialFloatingCopy(locale?: LocaleCode): TutorialFloatingCopy {
  const loc = locale && locale in TUTORIAL_FLOATING_COPY ? locale : 'zh-TW';
  return TUTORIAL_FLOATING_COPY[loc];
}

export function getTutorialStepDisplay(
  state: TutorialProgressState,
  locale: LocaleCode | undefined,
  keys: TutorialKeyHints,
  isTouch: boolean,
): TutorialStepDisplay {
  const loc: LocaleCode = locale && locale in ARENA_NAMES ? locale : 'zh-TW';
  const spec = TUTORIAL_STEPS[Math.min(state.stepIndex, TUTORIAL_STEPS.length - 1)];
  const stepNum = Math.min(state.stepIndex + 1, TUTORIAL_STEPS.length);
  const total = TUTORIAL_STEPS.length;
  const arenaName = ARENA_NAMES[loc];

  const eyebrowMap: Record<LocaleCode, string> = {
    'zh-TW': `教學演武 · 試煉 ${stepNum}/${total}`,
    'zh-CN': `教学演武 · 试炼 ${stepNum}/${total}`,
    en: `TRAINING · TRIAL ${stepNum}/${total}`,
    ja: `チュートリアル · 試練 ${stepNum}/${total}`,
  };

  if (spec.id === 'move_dodge') {
    const moveDone = state.distanceMoved >= TUTORIAL_MOVE_TARGET_METERS;
    const dodgeDone = state.dodges >= 1;
    const copy: Record<LocaleCode, { title: string; desktop: string; touch: string; tip: string; c1: string; c2: string }> = {
      'zh-TW': {
        title: '步伐與無敵閃避',
        desktop: `按 WASD 移動走位，並按 [${keys.dodge}] 發動一次帶無敵幀的衝刺閃避。`,
        touch: '拖動左下角虛擬搖桿移動，並點擊右下「閃避」發動無敵衝刺。',
        tip: '閃避可穿過敵人紅圈預警，並有兩格充能。',
        c1: '移動步伐',
        c2: '發動閃避衝刺',
      },
      'zh-CN': {
        title: '步伐与无敌闪避',
        desktop: `按 WASD 移动走位，并按 [${keys.dodge}] 发动一次带无敌帧的冲刺闪避。`,
        touch: '拖动左下角虚拟摇杆移动，并点击右下“闪避”发动无敌冲刺。',
        tip: '闪避可穿过敌人红圈预警，并有两格充能。',
        c1: '移动步伐',
        c2: '发动闪避冲刺',
      },
      en: {
        title: 'Footwork & Invulnerable Dodge',
        desktop: `Move with WASD and press [${keys.dodge}] to dash with invulnerability frames.`,
        touch: 'Drag the left joystick to move, then tap Dodge to dash cleanly.',
        tip: 'Dodge grants i-frames against red attack telegraphs and holds 2 charges.',
        c1: 'Move across arena',
        c2: 'Perform a Dodge dash',
      },
      ja: {
        title: '歩法と無敵回避',
        desktop: `WASD で移動し、[${keys.dodge}] キーで無敵フレーム付きの回避ステップを発動しましょう。`,
        touch: '左下の仮想スティックで移動し、右下の「回避」をタップしてください。',
        tip: '回避は赤い攻撃予告をすり抜けられ、最大2回分までチャージされます。',
        c1: '演武場を移動する',
        c2: '回避ステップを発動',
      },
    };
    const c = copy[loc];
    return {
      arenaName,
      eyebrow: eyebrowMap[loc],
      title: c.title,
      instruction: isTouch ? c.touch : c.desktop,
      tip: c.tip,
      checklist: [
        {
          label: c.c1,
          done: moveDone,
          progressText: `${Math.min(TUTORIAL_MOVE_TARGET_METERS, state.distanceMoved).toFixed(1)}/${TUTORIAL_MOVE_TARGET_METERS.toFixed(1)}m`,
        },
        {
          label: c.c2,
          done: dodgeDone,
          progressText: `${Math.min(1, state.dodges)}/1`,
        },
      ],
    };
  }

  if (spec.id === 'combo_strike') {
    const copy: Record<LocaleCode, { title: string; desktop: string; touch: string; tip: string; c1: string; c2: string }> = {
      'zh-TW': {
        title: '輕重連段與破防',
        desktop: '點擊左鍵（或 J）施展輕擊連段累積魂火，再點擊右鍵（或 K）揮出重擊震盪。',
        touch: '點擊「揮刃」施展三段輕擊，再點擊「重擊」打出破防震盪。',
        tip: '命中敵人會快速累積左下角「魂火」，用來施放強大技能。',
        c1: '施展輕擊',
        c2: '施展重擊',
      },
      'zh-CN': {
        title: '轻重连段与破防',
        desktop: '点击左键（或 J）施展轻击连段累积魂火，再点击右键（或 K）挥出重击震荡。',
        touch: '点击“挥刃”施展三段轻击，再点击“重击”打出破防震荡。',
        tip: '命中敌人会快速累积左下角“魂火”，用来施放强大技能。',
        c1: '施展轻击',
        c2: '施展重击',
      },
      en: {
        title: 'Light Combo & Heavy Cleave',
        desktop: 'Strike 3 times with LMB (or J) to build Soulfire, then cleave with RMB (or K).',
        touch: 'Tap Strike 3 times for a combo, then tap Heavy for a stagger cleave.',
        tip: 'Landing strikes fills Soulfire in the bottom-left bar to power skills.',
        c1: 'Light strikes',
        c2: 'Heavy cleave',
      },
      ja: {
        title: '弱連撃と強撃ブレイク',
        desktop: '左クリック（または J）で弱攻撃を3回繋ぎ、右クリック（または K）で強撃を放ちましょう。',
        touch: '「斬撃」で3連撃を放ち、「強撃」で敵の体勢を崩してください。',
        tip: '攻撃を当てると魂火が溜まり、強力なスキルを発動できます。',
        c1: '弱攻撃を放つ',
        c2: '強撃を放つ',
      },
    };
    const c = copy[loc];
    return {
      arenaName,
      eyebrow: eyebrowMap[loc],
      title: c.title,
      instruction: isTouch ? c.touch : c.desktop,
      tip: c.tip,
      checklist: [
        {
          label: c.c1,
          done: state.lightAttacks >= TUTORIAL_LIGHT_TARGET,
          progressText: `${Math.min(TUTORIAL_LIGHT_TARGET, state.lightAttacks)}/${TUTORIAL_LIGHT_TARGET}`,
        },
        {
          label: c.c2,
          done: state.heavyAttacks >= TUTORIAL_HEAVY_TARGET,
          progressText: `${Math.min(TUTORIAL_HEAVY_TARGET, state.heavyAttacks)}/${TUTORIAL_HEAVY_TARGET}`,
        },
      ],
    };
  }

  if (spec.id === 'element_skill') {
    const copy: Record<LocaleCode, { title: string; desktop: string; touch: string; tip: string; c1: string; c2: string }> = {
      'zh-TW': {
        title: '元素克制與魂火技能',
        desktop: `按 [1 / 2 / 3] 切換元素附魔（寒霜克制爐渣傀儡），並按 [${keys.skill1} / ${keys.skill2} / ${keys.ult}] 施放技能。`,
        touch: '點擊左上「燼火／寒霜／影蝕」切換屬性，並點擊技能格施放魂火技能。',
        tip: '克制敵人弱點元素可造成 1.3× 傷害，並附加燃燒、凍結或破甲。',
        c1: '切換一次元素',
        c2: '施放魂火技能',
      },
      'zh-CN': {
        title: '元素克制与魂火技能',
        desktop: `按 [1 / 2 / 3] 切换元素附魔（寒霜克制炉渣傀儡），并按 [${keys.skill1} / ${keys.skill2} / ${keys.ult}] 施放技能。`,
        touch: '点击左上“烬火／寒霜／影蚀”切换属性，并点击技能格施放魂火技能。',
        tip: '克制敌人弱点元素可造成 1.3× 伤害，并附加燃烧、冻结或破甲。',
        c1: '切换一次元素',
        c2: '施放魂火技能',
      },
      en: {
        title: 'Elements & Soulfire Skills',
        desktop: `Press [1 / 2 / 3] to swap elements (Frost counters Golems), then cast [${keys.skill1} / ${keys.skill2} / ${keys.ult}].`,
        touch: 'Tap Ember/Frost/Void top-left to swap elements, then tap any Skill button.',
        tip: 'Weakness hits deal 1.3x damage and inflict Burn, Freeze, or Armor Break.',
        c1: 'Switch element stance',
        c2: 'Cast a Soulfire skill',
      },
      ja: {
        title: '属性切替と魂火スキル',
        desktop: `[1 / 2 / 3] で属性を切替え（寒霜はゴーレムの弱点）、[${keys.skill1} / ${keys.skill2} / ${keys.ult}] でスキルを発動しましょう。`,
        touch: '左上の属性ボタンで属性を切替え、スキルボタンを押してください。',
        tip: '弱点属性なら1.3倍ダメージに加え、燃焼・凍結・防御貫通が発生します。',
        c1: '属性を切替える',
        c2: '魂火スキルを発動',
      },
    };
    const c = copy[loc];
    return {
      arenaName,
      eyebrow: eyebrowMap[loc],
      title: c.title,
      instruction: isTouch ? c.touch : c.desktop,
      tip: c.tip,
      checklist: [
        { label: c.c1, done: state.elementSwitches >= 1, progressText: `${Math.min(1, state.elementSwitches)}/1` },
        { label: c.c2, done: state.skillsCast >= 1, progressText: `${Math.min(1, state.skillsCast)}/1` },
      ],
    };
  }

  if (spec.id === 'echo_awaken') {
    const copy: Record<LocaleCode, { title: string; desktop: string; touch: string; tip: string; c1: string }> = {
      'zh-TW': {
        title: '戰鬥軌跡與殘影自動覺醒',
        desktop: '持續走位與揮刃——系統會自動錄製你的戰鬥軌跡，當左上角覺醒條蓄滿時自動鑄成殘影重演攻勢！',
        touch: '持續移動與揮刃，觀察殘影覺醒環蓄滿至 100%，自動喚出你的過去分身！',
        tip: '無須消耗生命或按鍵召喚；你的走位與出招越精彩，殘影重演就越強大。',
        c1: '觸發一次殘影自動覺醒',
      },
      'zh-CN': {
        title: '战斗轨迹与残影自动觉醒',
        desktop: '持续走位与挥刃——系统会自动录制你的战斗轨迹，当左上角觉醒条蓄满时自动铸成残影重演攻势！',
        touch: '持续移动与挥刃，观察残影觉醒环蓄满至 100%，自动唤出你的过去分身！',
        tip: '无须消耗生命或按键召唤；你的走位与出招越精彩，残影重演就越强大。',
        c1: '触发一次残影自动觉醒',
      },
      en: {
        title: 'Combat Trace & Auto-Awaken Echo',
        desktop: 'Keep moving and attacking—your last 6s trace records automatically and awakens into a fighting Echo when the cyan bar fills!',
        touch: 'Keep moving and attacking until the cyan Echo ring fills to 100% and awakens your Echo!',
        tip: 'No HP cost or summon button needed—every strike you record replays through your Echo.',
        c1: 'Awaken an Echo automatically',
      },
      ja: {
        title: '戦闘軌跡と残影の自動覚醒',
        desktop: '移動と攻撃を続けましょう。過去6秒の軌跡が自動記録され、ゲージ満タンで残影が自動覚醒します！',
        touch: '移動と攻撃を続け、青い残影リングが100%になるまで待ちましょう！',
        tip: 'HP消費や召喚ボタンは不要。刻んだ動きがそのまま残影の連撃になります。',
        c1: '残影を自動覚醒させる',
      },
    };
    const c = copy[loc];
    return {
      arenaName,
      eyebrow: eyebrowMap[loc],
      title: c.title,
      instruction: isTouch ? c.touch : c.desktop,
      tip: c.tip,
      checklist: [
        { label: c.c1, done: state.echoesAwakened >= 1, progressText: `${Math.min(1, state.echoesAwakened)}/1` },
      ],
    };
  }

  if (spec.id === 'echo_detonate') {
    const copy: Record<LocaleCode, { title: string; desktop: string; touch: string; tip: string; c1: string }> = {
      'zh-TW': {
        title: '共鳴增傷與殘影引爆',
        desktop: `靠近青色殘影可獲得 +20%「共鳴」增傷；趁敵人在殘影附近時按 [${keys.detonate}] 引爆所有殘影造成爆發傷害！`,
        touch: '貼近青色殘影觸發共鳴增傷，再點擊「引爆」按鈕引爆所有殘影造成大範圍共振爆破！',
        tip: '場上同時存在多個殘影時引爆，將觸發最高 1.6× 連鎖倍率。',
        c1: '引爆場上殘影',
      },
      'zh-CN': {
        title: '共鸣增伤与残影引爆',
        desktop: `靠近青色残影可获得 +20%“共鸣”增伤；趁敌人在残影附近时按 [${keys.detonate}] 引爆所有残影造成爆发伤害！`,
        touch: '贴近青色残影触发共鸣增伤，再点击“引爆”按钮引爆所有残影造成大范围共振爆破！',
        tip: '场上同时存在多个残影时引爆，将触发最高 1.6× 连锁倍率。',
        c1: '引爆场上残影',
      },
      en: {
        title: 'Resonance & Echo Detonation',
        desktop: `Stand near cyan Echoes for +20% Resonance DMG, then press [${keys.detonate}] to detonate all active Echoes!`,
        touch: 'Stand near cyan Echoes for Resonance bonus, then tap Burst to detonate them!',
        tip: 'Detonating 2+ Echoes together triggers chain blast multipliers up to 1.6x.',
        c1: 'Detonate active Echoes',
      },
      ja: {
        title: '共鳴強化と残影起爆',
        desktop: `青い残影の近くで共鳴（火力+20%）が発動。敵を巻き込む位置で [${keys.detonate}] を押して全残影を起爆しましょう！`,
        touch: '青い残影の近くで共鳴を発動し、「起爆」ボタンで広範囲爆発を起こしましょう！',
        tip: '複数の残影を同時に起爆すると最大1.6倍の連鎖ボーナスが乗ります。',
        c1: '残影を起爆する',
      },
    };
    const c = copy[loc];
    const resonanceLabel: Record<LocaleCode, string> = {
      'zh-TW': '共鳴領域（選修）',
      'zh-CN': '共鸣领域（选修）',
      en: 'Resonance Aura (Bonus)',
      ja: '共鳴エリア（任意）',
    };
    return {
      arenaName,
      eyebrow: eyebrowMap[loc],
      title: c.title,
      instruction: isTouch ? c.touch : c.desktop,
      tip: c.tip,
      checklist: [
        {
          label: resonanceLabel[loc],
          done: state.resonanceTouched,
          progressText: state.resonanceTouched ? '+20%' : '—',
        },
        { label: c.c1, done: state.echoesDetonated >= 1, progressText: `${Math.min(1, state.echoesDetonated)}/1` },
      ],
    };
  }

  // Step 6: final_spar
  const copy: Record<LocaleCode, { title: string; desktop: string; touch: string; tip: string; c1: string }> = {
    'zh-TW': {
      title: '結業實戰演練',
      desktop: '運用走位、連段、技能與殘影引爆，擊敗演武場最後一批魔物以完成教學試煉！',
      touch: '綜合運用走位、連擊、技能與殘影引爆，肅清演武場敵人完成結業！',
      tip: '演武場內若生命過低將自動獲得鐘聲護佑，盡情嘗試連招吧。',
      c1: '擊敗演練魔物',
    },
    'zh-CN': {
      title: '结业实战演练',
      desktop: '运用走位、连段、技能与残影引爆，击败演武场最后一批魔物以完成教学试炼！',
      touch: '综合运用走位、连击、技能与残影引爆，肃清演武场敌人完成结业！',
      tip: '演武场内若生命过低将自动获得钟声护佑，尽情尝试连招吧。',
      c1: '击败演练魔物',
    },
    en: {
      title: 'Final Proving Skirmish',
      desktop: 'Combine movement, combos, skills, and Echo bursts to clear the final training wave!',
      touch: 'Combine combos, skills, and Echo bursts to clear the final training wave!',
      tip: 'The Belfry Bell protects you from defeat during training—experiment freely.',
      c1: 'Defeat training foes',
    },
    ja: {
      title: '卒業実戦演習',
      desktop: '回避・連撃・スキル・残影起爆を駆使して、最後の演習エネミーを殲滅しましょう！',
      touch: '回避・連撃・スキル・残影起爆を駆使して、演習エネミーを殲滅しましょう！',
      tip: '演武場では体力が低下すると自動で鐘の加護が働き回復します。',
      c1: '演習エネミーを撃破',
    },
  };
  const c = copy[loc];
  return {
    arenaName,
    eyebrow: eyebrowMap[loc],
    title: c.title,
    instruction: isTouch ? c.touch : c.desktop,
    tip: c.tip,
    checklist: [
      {
        label: c.c1,
        done: state.finalKills >= TUTORIAL_FINAL_SPAR_KILLS,
        progressText: `${Math.min(TUTORIAL_FINAL_SPAR_KILLS, state.finalKills)}/${TUTORIAL_FINAL_SPAR_KILLS}`,
      },
    ],
  };
}
