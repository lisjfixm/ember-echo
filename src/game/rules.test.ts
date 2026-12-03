import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BASE_ECHO_AWAKEN_DELAY,
  buildShopInventory,
  calculateDamage,
  clearRunSave,
  computeEchoAwakenInterval,
  computePlayerStats,
  createDefaultSave,
  createRng,
  DEFAULT_KEYBINDS,
  EchoRecorderBuffer,
  evaluateAvailableEndings,
  formatKeyCodeLabel,
  generateLayerMap,
  getDailyChallengeSeed,
  getEffectiveSkillSoulfireCost,
  loadMetaSave,
  loadRunSave,
  persistMetaSave,
  persistRunSave,
  rollRelic,
  sampleEchoFrameAt,
} from './rules';
import { CHARACTER_LIST, CHARACTERS } from './data/characters';
import { getUiStrings, LOCALE_OPTIONS, UI_STRINGS } from './i18n';
import {
  advanceTutorialProgress,
  createInitialTutorialState,
  getTutorialFloatingCopy,
  getTutorialStepDisplay,
  TUTORIAL_MOVE_TARGET_METERS,
  TUTORIAL_ROOM,
  TUTORIAL_STEPS,
} from './tutorial';
import { RELIC_MAP, RELICS, WEAPON_AFFIXES } from './data/relics';
import { ENEMY_LIST } from './data/enemies';
import { ROOMS } from './data/rooms';
import { STORY_CHAPTER_LIST } from './data/story';
import { ACHIEVEMENTS, EVENTS, LORE_FRAGMENTS, TALENT_NODES } from './data/progression';
import {
  getBossArenaTheme,
  getBossEpithet,
  getHazardDetail,
  getHazardLabel,
  getLayerVisualTheme,
  getRoomUiProfile,
} from './roomUiProfiles';

test('GDD catalog counts match specification exactly', () => {
  assert.equal(CHARACTER_LIST.length, 4, 'Should have all 4 playable characters including Faceless');
  assert.equal(ENEMY_LIST.length, 20, 'Should have 20 enemies (12 minions, 5 elites, 3 bosses)');
  assert.equal(ROOMS.length, 49, 'Should have 49 handcrafted rooms');
  assert.equal(RELICS.length, 86, 'Should have 86 relics');
  assert.equal(WEAPON_AFFIXES.length, 50, 'Should have 50 weapon affixes');
  assert.equal(TALENT_NODES.length, 45, 'Should have 45 talent tree nodes');
  assert.equal(Object.keys(EVENTS).length, 9, 'Should have 9 event rooms');
  assert.equal(ACHIEVEMENTS.length, 40, 'Should have 40 achievements');
  assert.equal(LORE_FRAGMENTS.length, 30, 'Should have 30 lore fragments');
  assert.equal(STORY_CHAPTER_LIST.length, 5, 'Should have all 5 canonical story chapters');
});

test('Damage formula applies elemental multipliers, crit, buff cap, and armor ignore accurately', () => {
  // Base light hit: 10 * 1.0 * 1.0 * 1.0 * 1.0 * 1.0 = 10
  assert.equal(
    calculateDamage({
      baseDamage: 10,
      attackCoefficient: 1.0,
      elementResistance: 'neutral',
      isCrit: false,
      buffMultiplier: 1.0,
      targetMitigation: 0,
    }),
    10,
  );

  // Example B from GDD v1.5: 10 * 1.15 * 1.5 (weak) * 1.75 (crit) = 30.1875 -> 30
  assert.equal(
    calculateDamage({
      baseDamage: 10,
      attackCoefficient: 1.15,
      elementResistance: 'weak',
      isCrit: true,
      buffMultiplier: 1.0,
      targetMitigation: 0,
    }),
    30,
  );

  // Buff multiplier capped at 3.0x
  const capped = calculateDamage({
    baseDamage: 10,
    attackCoefficient: 1.0,
    elementResistance: 'neutral',
    isCrit: false,
    buffMultiplier: 5.0,
    targetMitigation: 0,
  });
  assert.equal(capped, 30);

  // Resistance applies 0.75x
  assert.equal(
    calculateDamage({
      baseDamage: 20,
      attackCoefficient: 1.0,
      elementResistance: 'resist',
      isCrit: false,
      buffMultiplier: 1.0,
      targetMitigation: 0,
    }),
    15,
  );
});

test('EchoRecorderBuffer keeps 6 seconds sliding window and interpolates frames cleanly', () => {
  const buf = new EchoRecorderBuffer(6.0);
  for (let i = 0; i <= 100; i++) {
    const t = i * 0.1; // 0.0 to 10.0s
    buf.pushFrame({
      x: t * 2,
      y: 0,
      z: t,
      rotY: 0.5,
      action: i % 10 === 0 ? 'light' : 'move',
      attackTriggered: i % 10 === 0,
      damageScale: 1,
      timestamp: t,
    });
  }

  const snap = buf.snapshot();
  assert.ok(snap.length > 0);
  assert.equal(snap[0].timestamp, 0);
  const totalDur = snap[snap.length - 1].timestamp;
  assert.ok(totalDur <= 6.15 && totalDur >= 5.9, `Expected ~6s window, got ${totalDur}`);

  const mid = sampleEchoFrameAt(snap, 3.0);
  assert.ok(mid !== null);
  assert.ok(Math.abs(mid.x - (snap[0].x + 6.0)) < 0.25);
});

test('Procedural 3-layer map generator enforces GDD constraints with deterministic seed', () => {
  for (const layer of [1, 2, 3] as const) {
    const mapA = generateLayerMap(layer, 424242);
    const mapB = generateLayerMap(layer, 424242);
    assert.deepEqual(mapA, mapB, 'Same seed must produce identical node graph');

    // First node must be combat
    assert.equal(mapA[0].type, 'combat');
    // Penultimate node must be rest
    assert.equal(mapA[mapA.length - 2].type, 'rest');
    // Final node must be boss
    assert.equal(mapA[mapA.length - 1].type, 'boss');

    // No duplicate room IDs within the layer
    const roomIds = mapA.map((n) => n.roomId);
    assert.equal(new Set(roomIds).size, roomIds.length);
  }
});

test('Player stats aggregate character passive, relics, talents, weapon affixes, and v1.8 auto-awaken interval', () => {
  assert.equal(BASE_ECHO_AWAKEN_DELAY, 6.0);
  assert.equal(computeEchoAwakenInterval(3, 0), 6.0);
  assert.equal(computeEchoAwakenInterval(4, 0), 5.65);
  assert.equal(computeEchoAwakenInterval(6, -5.0), 2.8, 'Auto-awaken interval must clamp to min 2.8s');
  assert.equal(computeEchoAwakenInterval(3, 8.0), 9.0, 'Auto-awaken interval must clamp to max 9.0s');

  const stats = computePlayerStats({
    characterId: 'keeper',
    relicIds: ['R01', 'R04', 'S01', 'R20'], // R01: +25% echo dmg, -1 max; R04: +2 max, -25 hp; S01: +25 hp; R20: -1.2s awaken delay
    weapon: {
      weaponId: 'heavy_blade',
      tier: 'purple',
      element: 'ember',
      affixes: [{ id: 'A01', name: '攻擊力', statKey: 'atkDamagePct', value: 10, unit: '%', rarity: 'white' }],
    },
    unlockedTalents: ['TE_3_0', 'TE_1_2'], // +1 max echo, -0.5s awaken delay
    runBonuses: { maxHpDelta: 0, maxEchoesDelta: 0, echoDamagePct: 0, atkDamagePct: 0, maxSoulfireDelta: 0 },
  });

  assert.equal(stats.maxHp, 100); // 100 - 25 + 25
  assert.equal(stats.maxEchoes, 6); // Keeper base 4 - 1 + 2 + 1 = 6
  assert.ok(Math.abs(stats.echoDamageRatio - 0.55) < 0.001);
  assert.ok(Math.abs(stats.attackMultiplier - 1.26) < 0.001); // 1 + 0.16 purple + 0.10 affix
  // Base 6.0 - 3*0.35 (cap 6 vs 3) - 1.2 (R20) - 0.5 (TE_1_2) = 3.25s
  assert.ok(Math.abs(stats.echoAwakenInterval - 3.25) < 0.001, `Expected 3.25s, got ${stats.echoAwakenInterval}`);

  // Verify base weaver (maxEchoes=3) has 6.0s interval and Faceless passive works
  const facelessStats = computePlayerStats({
    characterId: 'faceless',
    relicIds: [],
    weapon: { weaponId: 'twin_blades', tier: 'white', element: 'void', affixes: [] },
    unlockedTalents: [],
    runBonuses: { maxHpDelta: 0, maxEchoesDelta: 0, echoDamagePct: 0, atkDamagePct: 0, maxSoulfireDelta: 0 },
  });
  assert.equal(facelessStats.echoChaseEnemies, true);
  assert.ok(facelessStats.echoDamageRatio >= 0.49);
  assert.equal(facelessStats.echoAwakenInterval, 6.0);
});

test('Daily challenge seed, keybind labels, relic roller, shop builder, and endings work cleanly', () => {
  const d1 = getDailyChallengeSeed(new Date('2026-11-30T08:00:00Z'));
  const d2 = getDailyChallengeSeed(new Date('2026-11-30T23:59:00Z'));
  assert.equal(d1.seed, d2.seed);

  assert.equal(formatKeyCodeLabel(DEFAULT_KEYBINDS.skill1), 'Q');
  assert.equal(formatKeyCodeLabel(DEFAULT_KEYBINDS.dodge), 'SPACE');
  assert.equal(formatKeyCodeLabel(DEFAULT_KEYBINDS.lockOn), 'TAB');
  assert.equal('sacrifice' in DEFAULT_KEYBINDS, false, 'v1.8 must not retain active sacrifice keybind');

  const rng = createRng(12345);
  const rolled = rollRelic(3, 'boss', ['R01'], rng);
  assert.ok(rolled !== null && rolled !== 'R01');

  const shop = buildShopInventory(3, [], 0, rng);
  assert.ok(shop.some((i) => i.kind === 'revive'));
  assert.ok(shop.filter((i) => i.kind === 'relic').length === 3);

  const endings = evaluateAvailableEndings({
    unlockedLoreCount: 22,
    activeEchoesAtBossKill: 3,
    namelessMode: false,
    unlockedAchievementsCount: 10,
  });
  assert.equal(endings.canLeave, true);
  assert.equal(endings.canEnterBell, true);
  assert.equal(endings.canResonateTogether, true);

  // Strict GDD ending gates & Faceless Skill 2 soulfire alignment
  const strictBlocked = evaluateAvailableEndings({
    unlockedLoreCount: 22,
    activeEchoesAtBossKill: 3,
    namelessMode: true,
    unlockedAchievementsCount: 39,
    strictGddMode: true,
  });
  assert.equal(strictBlocked.canLeave, true);
  assert.equal(strictBlocked.canEnterBell, false);
  assert.equal(strictBlocked.canResonateTogether, false);

  const strictUnlocked = evaluateAvailableEndings({
    unlockedLoreCount: 30,
    activeEchoesAtBossKill: 3,
    namelessMode: true,
    unlockedAchievementsCount: 40,
    strictGddMode: true,
  });
  assert.equal(strictUnlocked.canEnterBell, true);
  assert.equal(strictUnlocked.canResonateTogether, true);

  const facelessS2 = CHARACTERS.faceless.skills[1];
  assert.equal(getEffectiveSkillSoulfireCost(facelessS2, false), 25);
  assert.equal(getEffectiveSkillSoulfireCost(facelessS2, true), 35);

  // 預設存檔與集中式四語本地化鍵表一致性（四語皆具相同非空鍵值，且不得含獻祭文案）
  const defSave = createDefaultSave();
  assert.equal(defSave.settings.locale, 'zh-TW');
  assert.equal(defSave.settings.strictGddMode, false);
  const baseKeys = Object.keys(UI_STRINGS['zh-TW']).sort();
  for (const loc of LOCALE_OPTIONS) {
    const table = getUiStrings(loc.id);
    assert.deepEqual(Object.keys(table).sort(), baseKeys);
    for (const [k, val] of Object.entries(table)) {
      if (k !== 'savedRunLayerSuffix') {
        assert.ok(val.length > 0, `Empty i18n string in ${loc.id}.${k}`);
      }
      assert.equal(/獻祭|献祭|sacrifice/i.test(val), false, `Forbidden sacrifice text in ${loc.id}: ${val}`);
    }
  }
});

test('All 6 room types map to 6 distinct UI paradigms and visibility rules', () => {
  const types = ['combat', 'elite', 'boss', 'shop', 'rest', 'event'] as const;
  const profiles = types.map((t) => getRoomUiProfile(t, 1));
  const paradigms = new Set(profiles.map((p) => p.paradigmId));
  assert.equal(paradigms.size, 6, 'Each room type must have its own distinct UI paradigm');

  const badges = new Set(profiles.map((p) => p.badgeTitle));
  assert.equal(badges.size, 6, 'Each room type must have a unique Chinese badge title');

  assert.equal(getRoomUiProfile('shop', 1).showCombatSkillBar, false);
  assert.equal(getRoomUiProfile('rest', 1).showCombatSkillBar, false);
  assert.equal(getRoomUiProfile('event', 1).showCombatSkillBar, false);
  assert.equal(getRoomUiProfile('boss', 1).showMinimap, false);
  assert.equal(getRoomUiProfile('combat', 1).layerTheme, 'forge');
  assert.equal(getRoomUiProfile('combat', 2).layerTheme, 'glacier');
  assert.equal(getRoomUiProfile('combat', 3).layerTheme, 'void');
  assert.equal(getLayerVisualTheme(1), 'forge');
  assert.equal(getLayerVisualTheme(2), 'glacier');
  assert.equal(getLayerVisualTheme(3), 'void');
  assert.equal(getRoomUiProfile('combat', 2).accentHex, '#58d5f7');
  assert.equal(getRoomUiProfile('combat', 3).accentHex, '#c27dff');
  assert.equal(getRoomUiProfile('boss', 1, 'B1').bossTheme, 'molten_colossus');
  assert.equal(getRoomUiProfile('boss', 2, 'B2').bossTheme, 'frozen_bell');
  assert.equal(getRoomUiProfile('boss', 3, 'B3').bossTheme, 'nameless_eclipse');
  assert.equal(getBossArenaTheme('B1', 1), 'molten_colossus');
  assert.equal(getBossArenaTheme('B2', 2), 'frozen_bell');
  assert.equal(getBossArenaTheme('B3', 3), 'nameless_eclipse');
  assert.ok(getHazardLabel('ice_slide')?.includes('寒冰'));
  assert.equal(getHazardLabel('none'), null);
  assert.ok(getHazardDetail('ice_slide')?.title.includes('冰'));
  assert.ok(getHazardDetail('lava_pit')?.effect.length);
  assert.equal(getHazardDetail('none'), null);
  assert.ok(getBossEpithet('B2', 2).includes('冰封鐘塔'));
});

test('4-language localization (zh-TW, zh-CN, en, ja) and strict GDD ruleset work cleanly', async () => {
  const {
    LOCALE_OPTIONS,
    UI_STRINGS,
    getLocaleMeta,
    getLocalizedCharacter,
    getLocalizedElement,
    getLocalizedLayerName,
    getLocalizedWeapon,
    getUiStrings,
  } = await import('./i18n');
  const { getEffectiveSkillSoulfireCost } = await import('./rules');

  assert.equal(LOCALE_OPTIONS.length, 4, 'Should support 4 locales: zh-TW, zh-CN, en, ja');
  const expectedLangs = new Map([
    ['zh-TW', 'zh-Hant'],
    ['zh-CN', 'zh-Hans'],
    ['en', 'en'],
    ['ja', 'ja'],
  ]);
  for (const opt of LOCALE_OPTIONS) {
    assert.equal(getLocaleMeta(opt.id).htmlLang, expectedLangs.get(opt.id));
    const table = getUiStrings(opt.id);
    assert.ok(table.gameTitle.length > 0, `Missing gameTitle for ${opt.id}`);
    assert.ok(table.echoAwakeningPct.includes('{pct}'), `Missing {pct} token for ${opt.id}`);
    assert.ok(table.settingsTitle.length > 0);
    assert.ok(getLocalizedCharacter('keeper', opt.id).name.length > 0);
    assert.ok(getLocalizedWeapon('heavy_blade', opt.id).name.length > 0);
    assert.ok(getLocalizedElement('ember', opt.id).length > 0);
    assert.ok(getLocalizedLayerName(1, opt.id).length > 0);
  }
  assert.equal(Object.keys(UI_STRINGS).length, 4);

  // Strict GDD skill 2 cost alignment
  assert.equal(getEffectiveSkillSoulfireCost({ slot: 'skill2', soulfireCost: 25 }, false), 25);
  assert.equal(getEffectiveSkillSoulfireCost({ slot: 'skill2', soulfireCost: 25 }, true), 35);
  assert.equal(getEffectiveSkillSoulfireCost({ slot: 'skill1', soulfireCost: 20 }, true), 20);

  // Strict GDD ending gates vs standard web gates
  const relaxed = evaluateAvailableEndings({
    unlockedLoreCount: 15,
    activeEchoesAtBossKill: 2,
    namelessMode: true,
    unlockedAchievementsCount: 10,
    strictGddMode: false,
  });
  assert.equal(relaxed.canEnterBell, true);
  assert.equal(relaxed.canResonateTogether, true);

  const strictBlocked = evaluateAvailableEndings({
    unlockedLoreCount: 15,
    activeEchoesAtBossKill: 2,
    namelessMode: true,
    unlockedAchievementsCount: 10,
    strictGddMode: true,
  });
  assert.equal(strictBlocked.canLeave, true);
  assert.equal(strictBlocked.canEnterBell, false);
  assert.equal(strictBlocked.canResonateTogether, false);

  const strictUnlocked = evaluateAvailableEndings({
    unlockedLoreCount: 30,
    activeEchoesAtBossKill: 3,
    namelessMode: true,
    unlockedAchievementsCount: 40,
    strictGddMode: true,
  });
  assert.equal(strictUnlocked.canEnterBell, true);
  assert.equal(strictUnlocked.canResonateTogether, true);
});

test('Tutorial Stage 6-step state machine progresses cleanly and localizes across all 4 languages', () => {
  assert.equal(TUTORIAL_ROOM.id, 'TUT-01');
  assert.equal(TUTORIAL_STEPS.length, 6);

  let state = createInitialTutorialState();
  assert.equal(state.stepIndex, 0);
  assert.equal(state.completed, false);

  // Step 1: Move & Dodge
  let res = advanceTutorialProgress(state, { type: 'move', meters: TUTORIAL_MOVE_TARGET_METERS });
  state = res.state;
  assert.equal(res.stepJustAdvanced, false);
  res = advanceTutorialProgress(state, { type: 'dodge' });
  state = res.state;
  assert.equal(res.stepJustAdvanced, true);
  assert.equal(state.stepIndex, 1);

  // Step 2: Light x3 + Heavy x1
  for (let i = 0; i < 3; i++) {
    state = advanceTutorialProgress(state, { type: 'light_attack' }).state;
  }
  res = advanceTutorialProgress(state, { type: 'heavy_attack' });
  state = res.state;
  assert.equal(res.stepJustAdvanced, true);
  assert.equal(state.stepIndex, 2);

  // Step 3: Element switch + Skill cast
  state = advanceTutorialProgress(state, { type: 'element_switch' }).state;
  res = advanceTutorialProgress(state, { type: 'skill_cast' });
  state = res.state;
  assert.equal(res.stepJustAdvanced, true);
  assert.equal(state.stepIndex, 3);

  // Step 4: Auto Echo Awaken
  res = advanceTutorialProgress(state, { type: 'echo_awaken' });
  state = res.state;
  assert.equal(res.stepJustAdvanced, true);
  assert.equal(state.stepIndex, 4);

  // Step 5: Optional Resonance touch + Detonate Echo
  res = advanceTutorialProgress(state, { type: 'resonance' });
  state = res.state;
  assert.equal(state.resonanceTouched, true);
  assert.equal(res.stepJustAdvanced, false);
  res = advanceTutorialProgress(state, { type: 'echo_detonate' });
  state = res.state;
  assert.equal(res.stepJustAdvanced, true);
  assert.equal(state.stepIndex, 5);

  // Step 6: Final Spar 3 kills -> Completed!
  state = advanceTutorialProgress(state, { type: 'enemy_kill' }).state;
  state = advanceTutorialProgress(state, { type: 'enemy_kill' }).state;
  res = advanceTutorialProgress(state, { type: 'enemy_kill' });
  state = res.state;
  assert.equal(res.justCompleted, true);
  assert.equal(state.completed, true);

  // Verify 4-language localized copy for every step & floating banners
  const keyHints = { dodge: 'SPACE', skill1: 'Q', skill2: 'E', ult: 'R', detonate: 'X' };
  for (const opt of LOCALE_OPTIONS) {
    const floatCopy = getTutorialFloatingCopy(opt.id);
    assert.ok(floatCopy.stepClear.length > 0 && floatCopy.complete.length > 0 && floatCopy.bellHeal.length > 0 && floatCopy.resonanceActive.length > 0);
    for (let idx = 0; idx < TUTORIAL_STEPS.length; idx++) {
      const display = getTutorialStepDisplay(
        { ...createInitialTutorialState(), stepIndex: idx },
        opt.id,
        keyHints,
        false,
      );
      assert.ok(display.title.length > 0, `Missing title for ${opt.id} step ${idx}`);
      assert.ok(display.instruction.length > 0, `Missing instruction for ${opt.id} step ${idx}`);
      assert.ok(display.checklist.length >= 1, `Missing checklist for ${opt.id} step ${idx}`);
    }
  }
});

test('TTK matrix & Layer 1-3 difficulty curve stay monotonic with 30% echo damage invariant', () => {
  const baseLight = calculateDamage({
    baseDamage: 10,
    attackCoefficient: 1.0,
    elementResistance: 'neutral',
    isCrit: false,
    buffMultiplier: 1.0,
    targetMitigation: 0,
  });
  const baseHeavy = calculateDamage({
    baseDamage: 25,
    attackCoefficient: 1.0,
    elementResistance: 'neutral',
    isCrit: false,
    buffMultiplier: 1.0,
    targetMitigation: 0,
  });
  const baseEchoLight = calculateDamage({
    baseDamage: 10 * 0.3,
    attackCoefficient: 1.0,
    elementResistance: 'neutral',
    isCrit: false,
    buffMultiplier: 1.0,
    targetMitigation: 0,
  });
  assert.equal(baseLight, 10);
  assert.equal(baseHeavy, 25);
  assert.equal(baseEchoLight, 3, 'Base echo light hit must equal 30% of 10');

  // 驗證一至三層各有至少 4 種登場雜兵，且各層原生雜兵傷害/獎勵與 Boss 血量/餘燼皆呈遞增難度曲線
  const nativeMinionStats = (layer: 1 | 2 | 3) => {
    const allInLayer = ENEMY_LIST.filter((e) => e.tier === 'minion' && e.layers.includes(layer));
    assert.ok(allInLayer.length >= 4, `Layer ${layer} must have at least 4 minion archetypes`);
    const native = ENEMY_LIST.filter((e) => e.tier === 'minion' && e.layers[0] === layer);
    assert.equal(native.length, 4, `Layer ${layer} must introduce 4 signature minions`);
    const avgEhp = native.reduce((sum, e) => sum + e.hp + e.shield, 0) / native.length;
    const avgDmg = native.reduce((sum, e) => sum + e.damage, 0) / native.length;
    const avgEmber = native.reduce((sum, e) => sum + e.emberDrop, 0) / native.length;
    return { avgEhp, avgDmg, avgEmber };
  };
  const l1 = nativeMinionStats(1);
  const l2 = nativeMinionStats(2);
  const l3 = nativeMinionStats(3);
  assert.ok(l1.avgEmber <= l2.avgEmber && l2.avgEmber <= l3.avgEmber, `Native minion ember drops should scale: ${l1.avgEmber} <= ${l2.avgEmber} <= ${l3.avgEmber}`);
  assert.ok(l3.avgEhp >= l1.avgEhp, `Layer 3 native minions (${l3.avgEhp}) must be at least as durable as Layer 1 (${l1.avgEhp})`);
  assert.ok(l3.avgDmg >= l1.avgDmg, `Layer 3 native minion damage (${l3.avgDmg}) must be at least as high as Layer 1 (${l1.avgDmg})`);

  // 基礎 DPS（每秒約 2.1 次輕擊 + 1 次重擊週期 ≒ 32 DPS）計算首層雜兵擊殺時間在 0.5s～5.0s 內
  const baselineDps = 32;
  for (const m of ENEMY_LIST.filter((e) => e.tier === 'minion' && e.layers[0] === 1)) {
    const ttk = (m.hp + m.shield) / baselineDps;
    assert.ok(ttk >= 0.5 && ttk <= 5.0, `Layer 1 minion ${m.id} TTK out of range: ${ttk.toFixed(2)}s`);
  }

  const bosses = ([1, 2, 3] as const).map((layer) => ENEMY_LIST.find((e) => e.tier === 'boss' && e.layers.includes(layer))!);
  assert.ok(bosses.every(Boolean), 'All 3 layer bosses must exist');
  assert.ok(bosses[0].hp < bosses[1].hp && bosses[1].hp < bosses[2].hp, 'Boss HP must rise monotonically across layers 1-3');
  assert.ok(bosses[0].emberDrop <= bosses[1].emberDrop && bosses[1].emberDrop <= bosses[2].emberDrop, 'Boss ember reward must scale monotonically');
});

test('Relic drop table rarity pools, deduplication, and shop discount economy behave deterministically', () => {
  const rng = createRng(20261202);
  const eliteRarities = new Set<string>();
  const bossRarities = new Set<string>();
  const cursedRarities = new Set<string>();

  for (let i = 0; i < 200; i++) {
    const eliteId = rollRelic(2, 'elite', [], rng);
    assert.ok(eliteId && RELIC_MAP[eliteId]);
    eliteRarities.add(RELIC_MAP[eliteId].rarity);

    const bossId = rollRelic(3, 'boss', [], rng);
    assert.ok(bossId && RELIC_MAP[bossId]);
    bossRarities.add(RELIC_MAP[bossId].rarity);

    const cursedId = rollRelic(2, 'cursed', [], rng);
    assert.ok(cursedId && RELIC_MAP[cursedId]);
    cursedRarities.add(RELIC_MAP[cursedId].rarity);
  }

  assert.equal(eliteRarities.has('white'), false, 'Elite drop pool must never emit white relics');
  assert.equal(bossRarities.has('white'), false, 'Boss drop pool must never emit white relics');
  assert.equal(bossRarities.has('gold'), true, 'Boss drop pool should emit gold relics over 200 rolls');
  assert.deepEqual([...cursedRarities], ['cursed'], 'Cursed pool must exclusively emit cursed relics');

  // 不重複抽取：將已擁有遺物排除
  const owned: string[] = [];
  for (let i = 0; i < 20; i++) {
    const pick = rollRelic(1, 'combat', owned, rng);
    assert.ok(pick !== null && !owned.includes(pick), 'rollRelic must not return already owned relic');
    owned.push(pick);
  }

  // 商店折扣下限（20 餘燼）與分層商品驗證
  const normalShop = buildShopInventory(2, ['R01'], 0, createRng(99));
  const discountedShop = buildShopInventory(2, ['R01'], 0.9, createRng(99));
  assert.ok(normalShop.some((item) => item.kind === 'frost_weapon'), 'Layer 2 shop must sell frost weapon');
  assert.ok(normalShop.some((item) => item.kind === 'remove_relic'), 'Shop with owned relic must offer removal');
  for (let i = 0; i < normalShop.length; i++) {
    assert.ok(discountedShop[i].price < normalShop[i].price, 'Discount must lower prices');
    assert.ok(discountedShop[i].price >= 20, 'Shop discount must respect minimum 20 ember floor');
  }
});

test('Save/load round-trip, strict ending boundaries, and tutorial mid-step reset stay reliable', () => {
  // 建立記憶體 localStorage 替身測試存讀檔往返
  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.get(k) ?? null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, v);
    },
  };

  try {
    const meta = createDefaultSave();
    meta.ash = 777;
    meta.settings.locale = 'ja';
    meta.settings.strictGddMode = true;
    meta.settings.colorblindMode = 'deuteranopia';
    meta.settings.fontScale = 115;
    meta.unlockedLore = ['L01', 'L02', 'L03'];
    persistMetaSave(meta);

    const loadedMeta = loadMetaSave();
    assert.equal(loadedMeta.ash, 777);
    assert.equal(loadedMeta.settings.locale, 'ja');
    assert.equal(loadedMeta.settings.strictGddMode, true);
    assert.equal(loadedMeta.settings.colorblindMode, 'deuteranopia');
    assert.equal(loadedMeta.settings.fontScale, 115);
    assert.deepEqual(loadedMeta.unlockedLore, ['L01', 'L02', 'L03']);

    const layer1Map = generateLayerMap(1, 777);
    persistRunSave({
      savedAtIso: '2026-12-02T06:00:00.000Z',
      characterId: 'faceless',
      layer: 1,
      allLayerMaps: { 1: layer1Map, 2: generateLayerMap(2, 777), 3: generateLayerMap(3, 777) },
      currentNodeId: layer1Map[0].nodeId,
      relicIds: ['R01'],
      weapon: { weaponId: 'twin_blades', tier: 'blue', element: 'void', affixes: [] },
      embers: 145,
      hp: 82,
      soulfire: 60,
      revivesLeft: 1,
      blueprints: 1,
      affixStones: 2,
      runTimeSec: 185,
      kills: 19,
      deaths: 0,
      echoesUsed: 7,
      echoesDetonated: 4,
      runSeed: 777,
      namelessMode: true,
      dailySeedLabel: null,
      runBonuses: { maxHpDelta: 10, maxEchoesDelta: 1, echoDamagePct: 10, atkDamagePct: 5, maxSoulfireDelta: 10 },
      savedEchoCount: 2,
      echoAwakenTimer: 3.4,
    });

    const loadedRun = loadRunSave();
    assert.ok(loadedRun !== null);
    assert.equal(loadedRun.characterId, 'faceless');
    assert.equal(loadedRun.embers, 145);
    assert.equal(loadedRun.echoesDetonated, 4);
    assert.equal(loadedRun.savedEchoCount, 2);
    assert.equal(loadedRun.echoAwakenTimer, 3.4);
    clearRunSave();
    assert.equal(loadRunSave(), null);
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
    }
  }

  // 嚴格結局邊界值測試（29 vs 30 碎片、2 vs 3 殘影、39 vs 40 成就）
  assert.equal(
    evaluateAvailableEndings({ unlockedLoreCount: 29, activeEchoesAtBossKill: 3, namelessMode: true, unlockedAchievementsCount: 40, strictGddMode: true }).canEnterBell,
    false,
  );
  assert.equal(
    evaluateAvailableEndings({ unlockedLoreCount: 30, activeEchoesAtBossKill: 2, namelessMode: true, unlockedAchievementsCount: 40, strictGddMode: true }).canEnterBell,
    false,
  );
  assert.equal(
    evaluateAvailableEndings({ unlockedLoreCount: 30, activeEchoesAtBossKill: 3, namelessMode: true, unlockedAchievementsCount: 39, strictGddMode: true }).canResonateTogether,
    false,
  );
  assert.equal(
    evaluateAvailableEndings({ unlockedLoreCount: 30, activeEchoesAtBossKill: 3, namelessMode: false, unlockedAchievementsCount: 40, strictGddMode: true }).canResonateTogether,
    false,
  );

  // 教學中段重開：初始狀態必須完全乾淨無殘留計數
  const mid = advanceTutorialProgress(createInitialTutorialState(), { type: 'move', meters: 10 }).state;
  assert.ok(mid.distanceMoved > 0);
  const fresh = createInitialTutorialState();
  assert.equal(fresh.stepIndex, 0);
  assert.equal(fresh.distanceMoved, 0);
  assert.equal(fresh.resonanceTouched, false);
  assert.equal(fresh.completed, false);
});

test('Full GDD spec audit: enemies, 4 characters with 12 voice lines, skill soulfire costs, and metadata cleanliness', () => {
  // 檢核 20 隻敵人的基礎數值、前搖、殘影互動分類皆合法
  const validInteractions = new Set(['A', 'B', 'C', 'D', 'BOSS_MIXED']);
  for (const enemy of ENEMY_LIST) {
    assert.ok(enemy.hp > 0 && enemy.damage > 0 && enemy.moveSpeed > 0, `Invalid core stats on enemy ${enemy.id}`);
    assert.ok(enemy.telegraphSec >= 0.25 && enemy.telegraphSec <= 2.5, `Telegraph out of bounds on ${enemy.id}`);
    assert.ok(validInteractions.has(enemy.echoInteraction), `Invalid echoInteraction on ${enemy.id}`);
  }

  // 檢核 4 位角色（含無面者）皆具備 4 招技能與完整 12 句語音鍵
  const voiceKeys = [
    'select',
    'firstEcho',
    'echoAwaken',
    'detonate',
    'resonance',
    'skill1',
    'skill2',
    'ult',
    'death',
    'boss1Clear',
    'boss2Clear',
    'boss3Clear',
  ] as const;
  for (const ch of CHARACTER_LIST) {
    assert.equal(ch.skills.length, 4, `${ch.id} must have 4 skills (S1/S2/Ult/Passive)`);
    assert.equal(ch.skills[0].soulfireCost, 20, `${ch.id} S1 must cost 20 soulfire`);
    assert.equal(getEffectiveSkillSoulfireCost(ch.skills[1], true), 35, `${ch.id} strict S2 must cost 35 soulfire`);
    assert.equal(ch.skills[2].soulfireCost, 60, `${ch.id} Ultimate must cost 60 soulfire`);
    for (const vk of voiceKeys) {
      assert.ok(ch.voiceLines[vk] && ch.voiceLines[vk].trim().length > 0, `Missing voice line ${vk} on ${ch.id}`);
    }
  }

  // 檢核 metadata.json 不殘留已淘汰的獻祭用語
  const metaJsonPath = path.resolve(process.cwd(), 'metadata.json');
  const metaContent = fs.readFileSync(metaJsonPath, 'utf8');
  assert.equal(/獻祭|献祭|sacrifice/i.test(metaContent), false, 'metadata.json must not contain legacy sacrifice wording');
});



