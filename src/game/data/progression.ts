import type {
  AchievementDefinition,
  EventDefinition,
  LoreFragment,
  TalentNode,
} from '../types';

// === 天賦樹（3 分支 × 15 節點 = 45 節點）===
export const TALENT_NODES: TalentNode[] = [
  // 生存分支 (15)
  { id: 'TS_1_0', branch: 'survival', tier: 1, col: 0, name: '強健體魄', description: '生命上限 +10', cost: 80, modifiers: { maxHpDelta: 10 } },
  { id: 'TS_1_1', branch: 'survival', tier: 1, col: 1, name: '輕裝上陣', description: '閃避冷卻 -8%', cost: 80, modifiers: { dodgeCdPct: -8 } },
  { id: 'TS_1_2', branch: 'survival', tier: 1, col: 2, name: '餘燼皮膜', description: '全傷害減免 +4%', cost: 80, modifiers: { damageReductionPct: 4 } },
  { id: 'TS_2_0', branch: 'survival', tier: 2, col: 0, name: '回聲鎧甲', description: '每存在 1 個殘影減傷 +5%', cost: 160, modifiers: { echoDrPerEchoPct: 5 } },
  { id: 'TS_2_1', branch: 'survival', tier: 2, col: 1, name: '堅韌意志', description: '傷害減免 +5%，移速 +4%', cost: 160, modifiers: { damageReductionPct: 5, moveSpeedPct: 4 } },
  { id: 'TS_2_2', branch: 'survival', tier: 2, col: 2, name: '治療精通', description: '殘影消散回血 +5%', cost: 160, modifiers: { echoHealOnDissipatePct: 5 } },
  { id: 'TS_3_0', branch: 'survival', tier: 3, col: 0, name: '不屈之火', description: '每局額外免疫致命傷 1 次', cost: 260, modifiers: { cheatDeathCount: 1 } },
  { id: 'TS_3_1', branch: 'survival', tier: 3, col: 1, name: '霜甲護體', description: '受擊反彈 10 傷害', cost: 260, modifiers: { thornsDamage: 10 } },
  { id: 'TS_3_2', branch: 'survival', tier: 3, col: 2, name: '浴血奮戰', description: '攻擊力 +8%，吸血 +2%', cost: 260, modifiers: { atkDamagePct: 8, lifeStealPct: 2 } },
  { id: 'TS_4_0', branch: 'survival', tier: 4, col: 0, name: '餘燼再生', description: '擊殺回復 2% 生命', cost: 380, modifiers: { killHealPct: 2 } },
  { id: 'TS_4_1', branch: 'survival', tier: 4, col: 1, name: '荊棘壁壘', description: '受擊反彈 +12，減傷 +4%', cost: 380, modifiers: { thornsDamage: 12, damageReductionPct: 4 } },
  { id: 'TS_4_2', branch: 'survival', tier: 4, col: 2, name: '護盾精通', description: '每殘影額外提供 8 護盾', cost: 380, modifiers: { echoShieldPerEcho: 8 } },
  { id: 'TS_5_0', branch: 'survival', tier: 5, col: 0, name: '不朽回聲', description: '每局額外復活 1 次並生命 +15', cost: 520, modifiers: { cheatDeathCount: 1, maxHpDelta: 15 } },
  { id: 'TS_5_1', branch: 'survival', tier: 5, col: 1, name: '堅韌共鳴', description: '殘影自動覺醒間隔 -1.0 秒，傷害減免 +5%', cost: 520, modifiers: { echoAwakenDelayDelta: -1.0, damageReductionPct: 5 } },
  { id: 'TS_5_2', branch: 'survival', tier: 5, col: 2, name: '磐石之誓', description: '生命上限 +25', cost: 520, modifiers: { maxHpDelta: 25 } },

  // 殘影分支 (15)
  { id: 'TE_1_0', branch: 'echo', tier: 1, col: 0, name: '殘影延長', description: '殘影記錄時長 +0.5 秒', cost: 80, modifiers: { echoDurationDelta: 0.5 } },
  { id: 'TE_1_1', branch: 'echo', tier: 1, col: 1, name: '殘影強化', description: '殘影傷害 +5%', cost: 80, modifiers: { echoDamagePct: 5 } },
  { id: 'TE_1_2', branch: 'echo', tier: 1, col: 2, name: '快速覺醒', description: '殘影自動覺醒間隔 -0.5 秒', cost: 80, modifiers: { echoAwakenDelayDelta: -0.5 } },
  { id: 'TE_2_0', branch: 'echo', tier: 2, col: 0, name: '嘲諷擴大', description: '殘影嘲諷半徑 +2m', cost: 160, modifiers: { echoTauntRadiusDelta: 2 } },
  { id: 'TE_2_1', branch: 'echo', tier: 2, col: 1, name: '引爆專精', description: '殘影引爆傷害 +15%', cost: 160, modifiers: { echoDetonateDmgPct: 15 } },
  { id: 'TE_2_2', branch: 'echo', tier: 2, col: 2, name: '共鳴延長', description: '殘影存在時本體攻速 +6%', cost: 160, modifiers: { atkSpeedPct: 6 } },
  { id: 'TE_3_0', branch: 'echo', tier: 3, col: 0, name: '殘影上限 +1', description: '場上殘影上限 +1', cost: 260, modifiers: { echoMaxDelta: 1 } },
  { id: 'TE_3_1', branch: 'echo', tier: 3, col: 1, name: '消散回復', description: '殘影消散回復 5% 生命', cost: 260, modifiers: { echoHealOnDissipatePct: 5 } },
  { id: 'TE_3_2', branch: 'echo', tier: 3, col: 2, name: '加速重演', description: '殘影重演速度 +20%', cost: 260, modifiers: { echoSpeedPct: 20 } },
  { id: 'TE_4_0', branch: 'echo', tier: 4, col: 0, name: '雙生回聲', description: '自動覺醒時額外鑄成雙生殘影', cost: 380, modifiers: { echoDoubleSpawn: true } },
  { id: 'TE_4_1', branch: 'echo', tier: 4, col: 1, name: '亡者行軍', description: '每個殘影提供本體 +8% 攻擊', cost: 380, modifiers: { echoAtkPerEchoPct: 8 } },
  { id: 'TE_4_2', branch: 'echo', tier: 4, col: 2, name: '回聲寄生', description: '殘影被擊碎對敵反傷 30', cost: 380, modifiers: { echoShatterReflect: 30 } },
  { id: 'TE_5_0', branch: 'echo', tier: 5, col: 0, name: '亡靈指揮官', description: '殘影自動追擊最近敵人', cost: 520, modifiers: { echoChaseEnemies: true } },
  { id: 'TE_5_1', branch: 'echo', tier: 5, col: 1, name: '無盡回響', description: '殘影上限 +1、時長 +1 秒', cost: 520, modifiers: { echoMaxDelta: 1, echoDurationDelta: 1 } },
  { id: 'TE_5_2', branch: 'echo', tier: 5, col: 2, name: '回聲主宰', description: '殘影傷害 +15%', cost: 520, modifiers: { echoDamagePct: 15 } },

  // 元素分支 (15)
  { id: 'TL_1_0', branch: 'element', tier: 1, col: 0, name: '元素親和', description: '全元素傷害 +5%', cost: 80, modifiers: { elementDamagePct: 5 } },
  { id: 'TL_1_1', branch: 'element', tier: 1, col: 1, name: '燼火精通', description: '燼燃燒 DOT +15%', cost: 80, modifiers: { emberDotPct: 15 } },
  { id: 'TL_1_2', branch: 'element', tier: 1, col: 2, name: '寒霜精通', description: '元素傷害 +4%、技能冷卻 -4%', cost: 80, modifiers: { elementDamagePct: 4, skillCdPct: -4 } },
  { id: 'TL_2_0', branch: 'element', tier: 2, col: 0, name: '影蝕精通', description: '影無視防禦 +10%', cost: 160, modifiers: { voidArmorIgnorePct: 10 } },
  { id: 'TL_2_1', branch: 'element', tier: 2, col: 1, name: '元素累積', description: '魂火獲取 +12%', cost: 160, modifiers: { soulfireGainPct: 12 } },
  { id: 'TL_2_2', branch: 'element', tier: 2, col: 2, name: '深層凍結', description: '霜凍結所需層數 -1', cost: 160, modifiers: { frostFreezeStacksDelta: -1 } },
  { id: 'TL_3_0', branch: 'element', tier: 3, col: 0, name: '元素爆發', description: '殘影引爆半徑 +1.5m', cost: 260, modifiers: { echoDetonateRadiusDelta: 1.5 } },
  { id: 'TL_3_1', branch: 'element', tier: 3, col: 1, name: '抗性穿透', description: '抗性穿透 +15%', cost: 260, modifiers: { voidArmorIgnorePct: 15 } },
  { id: 'TL_3_2', branch: 'element', tier: 3, col: 2, name: '三元素調和', description: '元素反應倍率 +20%', cost: 260, modifiers: { multiElementMult: 0.2 } },
  { id: 'TL_4_0', branch: 'element', tier: 4, col: 0, name: '燼火燎原', description: '燃燒傷害 +30%', cost: 380, modifiers: { emberDotPct: 30 } },
  { id: 'TL_4_1', branch: 'element', tier: 4, col: 1, name: '霜牢爆裂', description: '全元素傷害 +12%', cost: 380, modifiers: { elementDamagePct: 12 } },
  { id: 'TL_4_2', branch: 'element', tier: 4, col: 2, name: '虛空吞噬', description: '餘燼收益 +20%、暴擊 +6%', cost: 380, modifiers: { emberDropPct: 20, critChancePct: 6 } },
  { id: 'TL_5_0', branch: 'element', tier: 5, col: 0, name: '元素輪轉', description: '技能冷卻 -15%，元素 +10%', cost: 520, modifiers: { skillCdPct: -15, elementDamagePct: 10 } },
  { id: 'TL_5_1', branch: 'element', tier: 5, col: 1, name: '三色稜鏡', description: '暴擊傷害 +30%、反應 +25%', cost: 520, modifiers: { critDamagePct: 30, multiElementMult: 0.25 } },
  { id: 'TL_5_2', branch: 'element', tier: 5, col: 2, name: '元素主宰', description: '全元素傷害 +25%', cost: 520, modifiers: { elementDamagePct: 25 } },
];

export const TALENT_MAP: Record<string, TalentNode> = Object.fromEntries(
  TALENT_NODES.map((t) => [t.id, t]),
);

// === 9 間事件房分支（v1.2 §4）===
export const EVENTS: Record<string, EventDefinition> = {
  ev_auction: {
    id: 'ev_auction',
    roomId: 'R1-03',
    title: '灰燼拍賣',
    layer: 1,
    description: '拍賣台上擺放三個密封木箱，台下空無一人，只有飄散的灰燼仍在鼓掌。',
    choices: [
      { id: 'a', label: '獻血競標', summary: '失去 20% 當前生命 → 獲得隨機紫色遺物 ×1', effectType: 'hp_for_purple_relic', amount: 20 },
      { id: 'b', label: '現金交易', summary: '支付 100 餘燼 → 重鑄並強化武器詞條', effectType: 'embers_for_reforge', amount: 100 },
      { id: 'c', label: '轉身離開', summary: '拾起台邊遺落的 25 餘燼', effectType: 'gain_embers', amount: 25 },
    ],
  },
  ev_smith: {
    id: 'ev_smith',
    roomId: 'R1-10',
    title: '無人鐵匠鋪',
    layer: 1,
    description: '鐵匠鋪內爐火仍旺，牆上整齊掛著尚未冷卻的半成品刀刃。',
    choices: [
      { id: 'a', label: '爐火鍛造', summary: '消耗 1 張圖紙（或 60 餘燼）→ 強化武器品質與詞條', effectType: 'blueprint_forge', amount: 60 },
      { id: 'b', label: '熔毀遺物', summary: '熔掉 1 件隨機遺物 → 獲得 90 餘燼與詞條石 ×1', effectType: 'melt_relic', amount: 90 },
      { id: 'c', label: '餘燼淬火', summary: '支付 50 餘燼 → 當前武器追加 1 條新詞條', effectType: 'embers_add_affix', amount: 50 },
    ],
  },
  ev_ash_altar: {
    id: 'ev_ash_altar',
    roomId: 'R1-11',
    title: '灰燼祭壇',
    layer: 1,
    description: '漆黑石碑上刻著微微發光的銘文：「以過去餵養未來。」',
    choices: [
      { id: 'a', label: '割捨殘影額度', summary: '本局殘影上限 -1 → 永久獲得生命上限 +20', effectType: 'echo_cap_for_hp', amount: 20 },
      { id: 'b', label: '割捨血肉', summary: '失去 25% 生命 → 本局殘影傷害 +15%', effectType: 'hp_for_echo_dmg', amount: 15 },
      { id: 'c', label: '擊碎祭壇', summary: '奪取 55 餘燼（但驚動殘餘灰蛾伏擊）', effectType: 'embers_ambush', amount: 55 },
    ],
  },
  ev_frozen_lib: {
    id: 'ev_frozen_lib',
    roomId: 'R2-07',
    title: '凍結圖書館',
    layer: 2,
    description: '書架上的典籍全被寒冰封死，唯有一本無名手札正泛著微弱紫光。',
    choices: [
      { id: 'a', label: '閱讀禁書', summary: '獲得隨機影／元素遺物 ×1，但生命上限 -10', effectType: 'void_relic_minus_hp', amount: 10 },
      { id: 'b', label: '焚毀書架', summary: '融化冰霜書卷，獲得 95 餘燼', effectType: 'gain_embers', amount: 95 },
      { id: 'c', label: '抄錄銘文', summary: '獲得詞條石 ×1 並立即為武器附加詞條', effectType: 'gain_affix_stone', amount: 1 },
    ],
  },
  ev_warden_quarters: {
    id: 'ev_warden_quarters',
    roomId: 'R2-13',
    title: '獄卒宿舍',
    layer: 2,
    description: '三張冰冷鐵床與三個鎖櫃，凝固的血跡一路指向最深處的鐵櫃。',
    choices: [
      { id: 'a', label: '全面搜刮', summary: '隨機獲得大量餘燼或觸發舊陷阱', effectType: 'scavenge_random', amount: 70 },
      { id: 'b', label: '開啟血跡鎖櫃', summary: '必定獲得 1 件稀有遺物，但驚動幽魂伏擊', effectType: 'relic_ambush', amount: 1 },
      { id: 'c', label: '靜默離開', summary: '保留體力繼續前進', effectType: 'leave', amount: 0 },
    ],
  },
  ev_ice_altar: {
    id: 'ev_ice_altar',
    roomId: 'R2-14',
    title: '冰封祭壇',
    layer: 2,
    description: '厚重寒冰中封存著一把古老兵器，光滑冰面映出你的半透明殘影。',
    choices: [
      { id: 'a', label: '獻出兵器詞條', summary: '重置武器詞條 → 換取紫色遺物 ×1', effectType: 'sacrifice_weapon_purple', amount: 1 },
      { id: 'b', label: '獻出殘影記憶', summary: '本局殘影上限 -1 → 武器晉升至史詩級並強化', effectType: 'echo_cap_upgrade_weapon', amount: 1 },
      { id: 'c', label: '敲碎寒冰', summary: '獲得 75 餘燼（觸發寒潮浮游體反擊）', effectType: 'embers_ambush', amount: 75 },
    ],
  },
  ev_echo_lib: {
    id: 'ev_echo_lib',
    roomId: 'R3-03',
    title: '回聲圖書館',
    layer: 3,
    description: '書架在虛空中無限延伸，每一頁密密麻麻記載的，全是你死過的紀錄。',
    choices: [
      { id: 'a', label: '封存雙重回聲', summary: '本局殘影上限 -2 → 保底獲得傳說金色遺物 ×1', effectType: 'echo_cap2_gold_relic', amount: 2 },
      { id: 'b', label: '細讀死亡紀錄', summary: '本局殘影傷害永久 +18%', effectType: 'gain_echo_dmg_perm', amount: 18 },
      { id: 'c', label: '帶走遺忘餘燼', summary: '離開並獲得 65 餘燼', effectType: 'gain_embers', amount: 65 },
    ],
  },
  ev_void_altar: {
    id: 'ev_void_altar',
    roomId: 'R3-13',
    title: '虛空祭壇',
    layer: 3,
    description: '祭壇中央是一個無底黑洞，從深處傳來似曾相識的鐘聲回響。',
    choices: [
      { id: 'a', label: '投入回聲', summary: '本局殘影上限 -1 → 本局全攻擊力 +15%', effectType: 'echo_cap_for_atk', amount: 15 },
      { id: 'b', label: '割捨生機', summary: '生命上限 -15 → 魂火上限 +30 並回滿魂火', effectType: 'hp_cap_for_soulfire', amount: 30 },
      { id: 'c', label: '投入餘燼', summary: '支付 140 餘燼 → 獲得隨機紫色遺物 ×1', effectType: 'embers_for_purple_relic', amount: 140 },
    ],
  },
  ev_devour_maw: {
    id: 'ev_devour_maw',
    roomId: 'R3-14',
    title: '吞噬之口',
    layer: 3,
    description: '一張嵌滿記憶面孔的巨口在虛空中緩緩張開，靜候你的供品。',
    choices: [
      { id: 'a', label: '餵食遺物', summary: '失去 1 件遺物 → 返還 220 餘燼', effectType: 'feed_relic_double_embers', amount: 220 },
      { id: 'b', label: '餵食過去記憶', summary: '獲得 80 餘燼並回復 25% 生命', effectType: 'feed_all_echoes', amount: 80 },
      { id: 'c', label: '以己為餌', summary: '失去 35% 生命 → 獲得傳說金色遺物 ×1', effectType: 'hp40_gold_relic', amount: 35 },
    ],
  },
};

// === 40 項成就（進度 12 / 挑戰 16 / 隱藏 12）===
export const ACHIEVEMENTS: AchievementDefinition[] = [
  // 進度 (12)
  { id: 'AC01', category: 'progress', tier: 'bronze', name: '初次回響', condition: '首次生成殘影', targetValue: 1, statKey: 'totalEchoesSpawned' },
  { id: 'AC02', category: 'progress', tier: 'bronze', name: '第一道灰', condition: '通關第一層「餘燼市集」', targetValue: 1, statKey: 'clearsLayer1' },
  { id: 'AC03', category: 'progress', tier: 'silver', name: '破鐘者', condition: '通關第二層「霜鎖迴廊」', targetValue: 1, statKey: 'clearsLayer2' },
  { id: 'AC04', category: 'progress', tier: 'gold', name: '無名終結', condition: '通關第三層「虛空之喉」', targetValue: 1, statKey: 'clearsLayer3' },
  { id: 'AC05', category: 'progress', tier: 'silver', name: '全員集結', condition: '解鎖全部 3 名角色', targetValue: 3, statKey: 'unlockedCharacters' },
  { id: 'AC06', category: 'progress', tier: 'silver', name: '圖鑑大師', condition: '遇見全部 20 種敵人', targetValue: 20, statKey: 'discoveredEnemies' },
  { id: 'AC07', category: 'progress', tier: 'silver', name: '遺物收藏家', condition: '累計收集 50 件遺物', targetValue: 50, statKey: 'collectedRelics' },
  { id: 'AC08', category: 'progress', tier: 'gold', name: '遺物狂熱', condition: '收集全部 86 件遺物', targetValue: 86, statKey: 'collectedRelics' },
  { id: 'AC09', category: 'progress', tier: 'gold', name: '天賦圓滿', condition: '解鎖全部 45 個天賦節點', targetValue: 45, statKey: 'unlockedTalents' },
  { id: 'AC10', category: 'progress', tier: 'bronze', name: '百死成鋼', condition: '累計死亡 100 次', targetValue: 100, statKey: 'totalDeaths' },
  { id: 'AC11', category: 'progress', tier: 'bronze', name: '千人斬', condition: '累計擊殺 1000 名敵人', targetValue: 1000, statKey: 'totalKills' },
  { id: 'AC12', category: 'progress', tier: 'bronze', name: '灰燼富翁', condition: '累計獲得 10,000 灰燼', targetValue: 10000, statKey: 'totalAshEarned' },

  // 挑戰 (16)
  { id: 'AC13', category: 'challenge', tier: 'bronze', name: '零殘影', condition: '不使用殘影通關第一層', targetValue: 1, statKey: 'flag_AC13' },
  { id: 'AC14', category: 'challenge', tier: 'silver', name: '殘影大師', condition: '單場同時存在 4 個以上殘影', targetValue: 1, statKey: 'flag_AC14' },
  { id: 'AC15', category: 'challenge', tier: 'bronze', name: '引爆連鎖', condition: '單次引爆 2 個以上殘影', targetValue: 1, statKey: 'flag_AC15' },
  { id: 'AC16', category: 'challenge', tier: 'bronze', name: '共鳴之刃', condition: '於共鳴狀態下擊殺 50 名敵人', targetValue: 50, statKey: 'totalKills' },
  { id: 'AC17', category: 'challenge', tier: 'bronze', name: '迴響覺醒者', condition: '累計自動覺醒生成 20 次殘影', targetValue: 20, statKey: 'totalEchoesSpawned' },
  { id: 'AC18', category: 'challenge', tier: 'silver', name: '無傷精英', condition: '無傷擊敗任一精英敵人', targetValue: 1, statKey: 'flag_AC18' },
  { id: 'AC19', category: 'challenge', tier: 'silver', name: '無傷首領', condition: '無傷擊敗任一 Boss', targetValue: 1, statKey: 'flag_AC19' },
  { id: 'AC20', category: 'challenge', tier: 'silver', name: '速通者', condition: '25 分鐘內通關三層', targetValue: 1, statKey: 'flag_AC20' },
  { id: 'AC21', category: 'challenge', tier: 'gold', name: '一命通關', condition: '不死亡完成三層通關', targetValue: 1, statKey: 'flag_AC21' },
  { id: 'AC22', category: 'challenge', tier: 'bronze', name: '赤手空拳', condition: '不裝備遺物通關第一層', targetValue: 1, statKey: 'flag_AC22' },
  { id: 'AC23', category: 'challenge', tier: 'bronze', name: '詛咒纏身', condition: '同時持有 2 件以上詛咒遺物', targetValue: 1, statKey: 'flag_AC23' },
  { id: 'AC24', category: 'challenge', tier: 'bronze', name: '元素大師', condition: '於戰鬥中切換並觸發三元素', targetValue: 1, statKey: 'flag_AC24' },
  { id: 'AC25', category: 'challenge', tier: 'silver', name: '殘影殉道', condition: '累計引爆 30 次殘影', targetValue: 30, statKey: 'totalEchoesDetonated' },
  { id: 'AC26', category: 'challenge', tier: 'bronze', name: '完美閃避', condition: '連續閃避攻擊不受傷', targetValue: 1, statKey: 'flag_AC26' },
  { id: 'AC27', category: 'challenge', tier: 'bronze', name: '反擊之王', condition: '使用技能格擋或破盾 20 次', targetValue: 1, statKey: 'flag_AC27' },
  { id: 'AC28', category: 'challenge', tier: 'silver', name: '亡者歸來', condition: '觸發不屈意志或復活後通關', targetValue: 1, statKey: 'flag_AC28' },

  // 隱藏 (12)
  { id: 'AC29', category: 'hidden', tier: 'bronze', name: '老灰的秘密', condition: '與商店店主「老灰」對話 10 次', targetValue: 10, statKey: 'shopDialogueCount' },
  { id: 'AC30', category: 'hidden', tier: 'bronze', name: '鐘的記憶', condition: '收集全部 30 片敘事碎片', targetValue: 30, statKey: 'unlockedLore' },
  { id: 'AC31', category: 'hidden', tier: 'silver', name: '真結局・歸鐘', condition: '達成真結局「走入鐘中」', targetValue: 1, statKey: 'flag_AC31' },
  { id: 'AC32', category: 'hidden', tier: 'silver', name: '普通結局・離開', condition: '達成普通結局「離開鐘」', targetValue: 1, statKey: 'flag_AC32' },
  { id: 'AC33', category: 'hidden', tier: 'bronze', name: '自我的敵人', condition: '擊敗無名之鐘 P3 複製的自身殘影', targetValue: 1, statKey: 'selfClonesDefeated' },
  { id: 'AC34', category: 'hidden', tier: 'bronze', name: '餵食者', condition: '見證敵人吞噬殘影', targetValue: 1, statKey: 'flag_AC34' },
  { id: 'AC35', category: 'hidden', tier: 'bronze', name: '回聲虛空', condition: '單場殘影遭敵人擊碎', targetValue: 1, statKey: 'flag_AC35' },
  { id: 'AC36', category: 'hidden', tier: 'bronze', name: '三元素輪舞', condition: '於單場戰鬥使用燼、霜、影三種附魔', targetValue: 1, statKey: 'flag_AC36' },
  { id: 'AC37', category: 'hidden', tier: 'bronze', name: '冰上舞者', condition: '在霜鎖迴廊冰面擊殺 10 名敵人', targetValue: 1, statKey: 'flag_AC37' },
  { id: 'AC38', category: 'hidden', tier: 'bronze', name: '深淵凝視', condition: '踏入第三層虛空之喉', targetValue: 1, statKey: 'flag_AC38' },
  { id: 'AC39', category: 'hidden', tier: 'bronze', name: '鳴鐘人', condition: '使用鳴鐘人通關任一層', targetValue: 1, statKey: 'flag_AC39' },
  { id: 'AC40', category: 'hidden', tier: 'platinum', name: '無名', condition: '解鎖隱藏結局「共鳴」或達成全成就', targetValue: 1, statKey: 'flag_AC40' },
];

// === 30 片碎片敘事（鐘的紀錄 10 / 亡者遺言 10 / 回聲筆記 10）===
export const LORE_FRAGMENTS: LoreFragment[] = [
  // 鐘的紀錄 (10)
  { id: 'L01', category: 'bell', title: '第一次鳴鐘', summary: '鐘響了七次，城市燒了七次。', sourceHint: '進入第一層起始獲得', fullText: '「鐘響了七次，城市燒了七次。每一次火焰熄滅後，人們又從灰燼裡站起來，以為那是第一個清晨。」' },
  { id: 'L02', category: 'bell', title: '灰燼曆', summary: '城市已循環 999 次。', sourceHint: '層 1 事件房解鎖', fullText: '「石碑上的劃痕早已數不清。根據最古老的灰燼曆，這是第九百九十九次重燃——而你仍提著同一盞燈。」' },
  { id: 'L03', category: 'bell', title: '守燼者守則', summary: '不要相信你的殘影。', sourceHint: '層 1 精英房解鎖', fullText: '「第一條：守住提燈的火。第二條：不要相信你的殘影——它只重複你的執念，卻從不告訴你為何而死。」' },
  { id: 'L04', category: 'bell', title: '鐘的構造', summary: '鐘無鐘舌，靠死者的回聲發聲。', sourceHint: '層 2 圖書館解鎖', fullText: '「我拆解過鐘塔的殘骸。那口巨鐘內部空無一物，沒有鐘舌。每一次震耳欲聾的鳴響，都是無數死者最後六秒的回音共振。」' },
  { id: 'L05', category: 'bell', title: '冰封的原因', summary: '上一次循環凍結了整座城。', sourceHint: '層 2 Boss 前解鎖', fullText: '「上一任守火人試圖用極寒滅火，結果火焰未熄，整條修道院迴廊反而被永遠鎖死在凍結的瞬間。」' },
  { id: 'L06', category: 'bell', title: '獄卒的職責', summary: '獄卒看守的不是囚犯，是回聲。', sourceHint: '擊敗霜鎖典獄長解鎖', fullText: '「冰牢裡從沒有活人。典獄長以寒霜鎖住每一個不願消散的殘影，只因一旦回聲太多，巨鐘便會提前甦醒。」' },
  { id: 'L07', category: 'bell', title: '虛空之喉', summary: '城市的心臟是一個洞。', sourceHint: '踏入層 3 起始解鎖', fullText: '「穿過迴廊最底端，你會發現整座城市懸浮在虛空裂縫之上。沒有大地，只有吞噬記憶的黑洞。」' },
  { id: 'L08', category: 'bell', title: '編織者的手', summary: '虛空編織者曾是人。', sourceHint: '擊敗虛空編織者解鎖', fullText: '「她曾試圖把摯友破碎的殘影縫合起來，最後連自己的雙手也融入了黑線之中。」' },
  { id: 'L09', category: 'bell', title: '吞噬者的臉', summary: '吞噬者臉上有玩家的臉。', sourceHint: '擊敗回聲吞噬者解鎖', fullText: '「仔細看那團血肉表面密密麻麻的面孔——其中至少有一百張，帶著和你左臉一模一樣的燒傷疤痕。」' },
  { id: 'L10', category: 'bell', title: '無名之鐘', summary: '鐘沒有名字，因為它就是我們。', sourceHint: '抵達層 3 Boss 房解鎖', fullText: '「城市是鐘的夢，而鐘沒有名字，因為它就是所有不願被遺忘的我們。」' },

  // 亡者遺言 (10)
  { id: 'V01', category: 'last_words', title: '守燼者前輩', summary: '我死過一千次，每次都留下一個我。', sourceHint: '層 1 戰鬥解鎖', fullText: '「我死過一千次，每次都留下一個我。他們比我更懂戰鬥，因為他們只記得最後六秒。」' },
  { id: 'V02', category: 'last_words', title: '織影者・影', summary: '影子比人誠實。', sourceHint: '使用或解鎖織影者', fullText: '「影子比人誠實。人會對自己說謊，影子不會——它只會一絲不苟地重演你做過的事。」' },
  { id: 'V03', category: 'last_words', title: '鳴鐘人・鐘', summary: '我聽見鐘在叫我回家。', sourceHint: '使用或解鎖鳴鐘人', fullText: '「我看不見火焰，卻聽得見所有人的鐘聲。孩子，別怕回聲，那是你在世界留下的腳印。」' },
  { id: 'V04', category: 'last_words', title: '老灰的告白', summary: '我賣的不是貨，是別人的記憶。', sourceHint: '商店與老灰對話', fullText: '「喲，又活了？你以為這櫃檯上擺的是破銅爛鐵？每一件遺物，都是上一個倒在門外的傢伙留下的執念。」' },
  { id: 'V05', category: 'last_words', title: '灰燼屠夫', summary: '砍碎你，你就不會再回來。', sourceHint: '擊敗灰燼屠夫', fullText: '「別再留下那些發光的影子了！只要把你和你的影子全部剁碎，我就不用再聽見鐘聲！」' },
  { id: 'V06', category: 'last_words', title: '霜鎖典獄長', summary: '鎖住回聲，城市就不會醒。', sourceHint: '擊敗霜鎖典獄長', fullText: '「鎖住它……只要把所有回聲鎖在冰裡，這場噩夢就不會重新開始……你……鎖不住自己。」' },
  { id: 'V07', category: 'last_words', title: '虛空編織者', summary: '我把你縫回你身邊。', sourceHint: '擊敗虛空編織者', fullText: '「別走得太快……你的過去掉在身後了。讓我用黑線把你和你的殘影永遠縫在一起。」' },
  { id: 'V08', category: 'last_words', title: '回聲吞噬者', summary: '你餵我的，都是你自己。', sourceHint: '擊敗回聲吞噬者', fullText: '「香甜的記憶……你一次次把過去六秒的自己留在戰場上，最後餵飽的究竟是這場戰鬥，還是我？」' },
  { id: 'V09', category: 'last_words', title: '寒鐘守衛', summary: '鐘響之時，無人能逃。', sourceHint: '擊敗寒鐘守衛', fullText: '「封在冰鐘裡太久，我都快忘了火焰的溫度。鐘響之時，無人能逃——去見那口無名之鐘吧。」' },
  { id: 'V10', category: 'last_words', title: '無名之鐘', summary: '你終於來見我了。', sourceHint: '擊敗無名之鐘', fullText: '「你每一次死亡，我都記得；你每一次遺忘，我都替你記著。你終於來見我了，我的回聲。」' },

  // 回聲筆記 (10)
  { id: 'N01', category: 'echo_notes', title: '何謂回聲', summary: '殘影是時間的摺痕。', sourceHint: '首次生成殘影解鎖', fullText: '「當意識劇烈震盪，過去六秒的時間會被摺疊成實體，化作半透明的回響體繼續揮刃。」' },
  { id: 'N02', category: 'echo_notes', title: '覺醒的節律', summary: '戰鬥軌跡會自動凝結為回聲。', sourceHint: '首次自動覺醒殘影', fullText: '「只要持續揮刃與移動，過去六秒的戰鬥軌跡便會隨鐘律自動凝結覺醒，化作與你並肩作戰的殘影。」' },
  { id: 'N03', category: 'echo_notes', title: '共鳴原理', summary: '兩個回聲靠近會互相增強。', sourceHint: '首次進入共鳴範圍', fullText: '「當本體站在殘影三公尺內，時間的頻率同步共振，揮刃速度與防禦姿態皆會獲得增幅。」' },
  { id: 'N04', category: 'echo_notes', title: '引爆的藝術', summary: '消散亦是另一種存在。', sourceHint: '首次引爆殘影 [X]', fullText: '「強制終止重演並釋放所有積蓄的魂火，能震飛強敵並撕碎其防線——有時，放手過去反而最具威力。」' },
  { id: 'N05', category: 'echo_notes', title: '上限之謎', summary: '記憶所能承受的重量。', sourceHint: '同時存在多個殘影', fullText: '「常人僅能同時承載三個回聲，超過負荷便會令時間線互相撕裂，除非借用遺物或亡靈契約。」' },
  { id: 'N06', category: 'echo_notes', title: '敵人與回聲', summary: '四種截然不同的反應。', sourceHint: '遇見 10 種敵人', fullText: '「有的怪物盲目追逐回聲（A 類），有的狂暴砍碎它卻暴露破綻（B 類），有的冷漠無視（C 類），更有甚者會吞噬竊取它（D 類）。」' },
  { id: 'N07', category: 'echo_notes', title: '鐘與回聲', summary: '巨鐘本身便是最大的回聲。', sourceHint: '擊敗任一 Boss', fullText: '「當灰燼巨像倒下，大地融化為岩漿，唯有你的殘影路徑仍是淨土——那一刻，空間記住了你的存在。」' },
  { id: 'N08', category: 'echo_notes', title: '循環的裂縫', summary: '這一次循環有些不同。', sourceHint: '通關層 1', fullText: '「九百九十九次裡，從未有殘影在離開戰場後仍保留意識。影的出現，意味著循環出現了裂縫。」' },
  { id: 'N09', category: 'echo_notes', title: '自我的審判', summary: 'P3 的複製不是幻影，是真相。', sourceHint: '抵達無名之鐘第三階段', fullText: '「當無名之鐘將你自己的殘影轉化為敵人，揮向你的每一刀，都來自你六秒前最得意的連擊。」' },
  { id: 'N10', category: 'echo_notes', title: '真結局之後', summary: '下一次，我還會記得你。', sourceHint: '達成真結局', fullText: '「鐘聲止息，灰燼靜止在半空。沒有循環，沒有遺忘——下一次，我還會記得你。」' },
];

export const OLD_ASH_DIALOGUES: string[] = [
  '「喲，又活了？今天想要買點誰的記憶？」',
  '「別嫌貴，這些遺物可都是前幾輪的守燼者用命換來的。」',
  '「沒餘燼？那就去下個房間多死幾次——喔不，多殺幾隻灰蛾。」',
  '「你問我為什麼守在市集裡？因為我哪兒也去不了，我連自己的殘影都賣掉了。」',
  '「我賣的不是貨，是別人的記憶。摸摸看，有些還帶著餘溫呢。」',
  '「到了霜鎖迴廊記得換上燼火附魔，那些冰塊最怕真火。」',
  '「聽說虛空之喉裡有種長著倒置銅鐘頭的傢伙，專門偷你的殘影，別大意。」',
  '「影那個丫頭昨天路過，問我賣不賣『忘記過去的藥』……我說那東西無價。」',
  '「老鳴鐘人曾經跟我喝過一杯。他說只要鐘還在響，我們就永遠不會真正孤單。」',
  '「十次對話了，孩子。既然你這麼執著，去吧——走到鐘裡面，替我們把這場漫長的夢畫下句點。」',
];
