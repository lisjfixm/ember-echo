// 集中式四語系本地化系統（支援繁體中文、簡體中文、English、日本語）
import type { CharacterId, ElementType, LayerId, LocaleCode, Rarity, RoomType, WeaponId } from './types';

export interface UiStringTable {
  // 主選單
  gameSubtitle: string;
  gameTitle: string;
  titleTagline: string;
  ashLabel: string;
  muteAria: string;
  unmuteAria: string;
  settingsAria: string;
  currentLoadout: string;
  modeStandard: string;
  modeNameless: string;
  modeDailyPrefix: string;
  modeStrictTag: string;
  continueRunTitle: string;
  continueRunBadge: string;
  startGameTitle: string;
  startGameHint: string;
  startBossTrialHint: string;
  btnCharacterTrial: string;
  btnLayerMap: string;
  btnDailyBoard: string;
  btnTalents: string;
  btnCodex: string;
  btnStory: string;
  desktopControlHint: string;
  mobileControlHint: string;
  savedRunLayerPrefix: string;
  savedRunLayerSuffix: string;
  btnTutorialStage: string;
  tutorialStageHint: string;
  tutorialClearedTag: string;
  tutorialSkipToMain: string;
  tutorialExitBtn: string;
  tutorialCompleteEyebrow: string;
  tutorialCompleteTitle: string;
  tutorialCompleteDesc: string;
  tutorialRewardAsh: string;
  tutorialAlreadyCleared: string;
  tutorialStartMainRun: string;
  tutorialReplay: string;
  tutorialReturnTitle: string;

  // 戰鬥 HUD 與殘影自動覺醒
  wavePrefix: string;
  enemyPrefix: string;
  roomClearedLabel: string;
  echoCountLabel: string;
  echoResonanceActive: string;
  echoAtCapTouch: string;
  echoAtCapKey: string;
  echoAwakeningPct: string;
  echoStandby: string;
  echoCapShort: string;
  echoStandbyShort: string;
  tutorialRouteTitle: string;
  tutorialRouteBody: string;
  tutorial1Title: string;
  tutorial1BodyDesktop: string;
  tutorial1BodyTouch: string;
  tutorial2Title: string;
  tutorial2BodyDesktop: string;
  tutorial2BodyTouch: string;
  tutorial3Title: string;
  tutorial3BodyDesktop: string;
  tutorial3BodyTouch: string;
  soulfireLabel: string;
  dodgeLabel: string;
  detonateLabel: string;
  detonateTooltip: string;
  mapBtn: string;
  buildBtn: string;
  fullMapBtn: string;
  comboSuffix: string;
  shopSafeLabel: string;
  restSafeLabel: string;
  eventRealmLabel: string;
  hpLabel: string;
  embersLabel: string;

  // 行動端觸控
  mobileNextRoom: string;
  mobileShopInteract: string;
  mobileRestInteract: string;
  mobileEventInteract: string;
  mobileLight: string;
  mobileHeavy: string;
  mobileDodge: string;
  mobileDetonate: string;
  mobileEchoCap: string;

  // 暫停選單
  pauseEyebrow: string;
  pauseTitle: string;
  pauseResume: string;
  pauseBuild: string;
  pauseSettings: string;
  pauseRestart: string;
  pauseReturnTitle: string;

  // 角色與出征選擇
  charSelectTitle: string;
  charSelectSubtitle: string;
  charEchoCap: string;
  charRealName: string;
  charPassiveBadge: string;
  charCooldown: string;
  charSoulfire: string;
  charBaseDmg: string;
  charStartingWeapon: string;
  charStartingElement: string;
  charStartExpedition: string;

  // 設定視窗
  settingsTitle: string;
  closeAria: string;
  tabVisual: string;
  tabAudio: string;
  tabControls: string;
  tabAccessibility: string;
  visualSectionTitle: string;
  languageLabel: string;
  fontScaleLabel: string;
  colorblindLabel: string;
  colorStandard: string;
  colorDeutan: string;
  colorTritan: string;
  colorHighContrast: string;
  damageNumbersLabel: string;
  damageAll: string;
  damageCrit: string;
  damageOff: string;
  screenFlashLabel: string;
  executionCamLabel: string;
  audioSectionTitle: string;
  masterVolumeLabel: string;
  muteAllLabel: string;
  adaptiveMusicTitle: string;
  adaptiveMusicDesc: string;
  mobileTouchSectionTitle: string;
  mobileTouchLabel: string;
  touchAuto: string;
  touchOn: string;
  touchOff: string;
  customKeybindsTitle: string;
  resetKeybinds: string;
  keybindHint: string;
  pressKeyPrompt: string;
  kbSkill1: string;
  kbSkill2: string;
  kbUltimate: string;
  kbDetonate: string;
  kbDodge: string;
  kbLockOn: string;
  accessibilitySectionTitle: string;
  cameraShakeLabel: string;
  subtitlesLabel: string;
  tutorialsLabel: string;
  autoDetonateLabel: string;
  strictGddLabel: string;
  strictGddDesc: string;
  applyAndReturn: string;

  // 每日挑戰與榜單 & 成就彈窗
  lbTitle: string;
  lbSubtitle: string;
  lbCloseAria: string;
  lbSeedBadge: string;
  lbAssignedChar: string;
  lbDailyBonus: string;
  lbDailyRule: string;
  lbStartDaily: string;
  lbTabDaily: string;
  lbTabDailyHint: string;
  lbTabSpeedrun: string;
  lbTabSpeedrunHint: string;
  lbTabNoHit: string;
  lbTabNoHitHint: string;
  lbTabEcho: string;
  lbTabEchoHint: string;
  lbColRank: string;
  lbColPlayer: string;
  lbColChar: string;
  lbColTime: string;
  lbColDmg: string;
  lbColDetonate: string;
  lbColKills: string;
  lbSelfBadge: string;
  lbNoHitTag: string;
  lbFooterNote: string;
  achUnlockedEyebrow: string;
  loreUnlockedEyebrow: string;
  charUnlockedBadge: string;
  charTrialBadge: string;

  // 死亡結算
  deathTitle: string;
  deathSubtitle: string;
  deathLayer: string;
  deathKills: string;
  deathEchoStats: string;
  deathTime: string;
  deathAshEarned: string;
  deathTotalPrefix: string;
  deathRestart: string;
  deathOpenTalents: string;
  deathReturnTitle: string;

  // 三結局視窗
  victoryTitle: string;
  victoryMetaTime: string;
  victoryMetaEchoes: string;
  victoryMetaNameless: string;
  victoryChoosePrompt: string;
  victoryRestart: string;
  victoryReturnTitle: string;
  endingLeaveTitle: string;
  endingLeaveBtn: string;
  endingLeaveDesc: string;
  endingLeaveEpilogue: string;
  endingBellTitle: string;
  endingBellBtn: string;
  endingBellDesc: string;
  endingBellReqNormal: string;
  endingBellReqStrict: string;
  endingBellEpilogue: string;
  endingTogetherTitle: string;
  endingTogetherBtn: string;
  endingTogetherDesc: string;
  endingTogetherReqNormal: string;
  endingTogetherReqStrict: string;
  endingTogetherEpilogue: string;
}

export const LOCALE_OPTIONS: Array<{
  id: LocaleCode;
  label: string;
  shortLabel: string;
  htmlLang: string;
  documentTitle: string;
}> = [
  { id: 'zh-TW', label: '繁體中文', shortLabel: '繁', htmlLang: 'zh-Hant', documentTitle: '餘燼回響 Ember Echo' },
  { id: 'zh-CN', label: '简体中文', shortLabel: '简', htmlLang: 'zh-Hans', documentTitle: '余烬回响 Ember Echo' },
  { id: 'en', label: 'English', shortLabel: 'EN', htmlLang: 'en', documentTitle: 'Ember Echo' },
  { id: 'ja', label: '日本語', shortLabel: '日', htmlLang: 'ja', documentTitle: '余燼の残響 Ember Echo' },
];

export function getLocaleMeta(locale?: LocaleCode) {
  return LOCALE_OPTIONS.find((item) => item.id === locale) ?? LOCALE_OPTIONS[0];
}

export const UI_STRINGS: Record<LocaleCode, UiStringTable> = {
  'zh-TW': {
    gameSubtitle: '深淵鐘樓 · 動作肉鴿',
    gameTitle: '餘燼回響',
    titleTagline:
      '戰鬥中的每一道揮刃與閃避，都會自動凝結過去六秒的軌跡，覺醒成並肩而戰的殘影。聽見鐘聲時，別回頭，向前揮刃。',
    ashLabel: '灰燼',
    muteAria: '靜音',
    unmuteAria: '開啟音效',
    settingsAria: '無障礙與設定',
    currentLoadout: '當前出征配置',
    modeStandard: '標準深淵',
    modeNameless: '無名模式',
    modeDailyPrefix: '每日挑戰',
    modeStrictTag: 'GDD 原典',
    continueRunTitle: '繼續上次遠征',
    continueRunBadge: '續戰',
    startGameTitle: '開始遊戲',
    startGameHint: '點擊或按 Enter 踏入餘燼市集',
    startBossTrialHint: '直赴 {boss}',
    btnCharacterTrial: '角色與試煉',
    btnLayerMap: '三層地圖',
    btnDailyBoard: '每日與榜單',
    btnTalents: '天賦',
    btnCodex: '圖鑑與成就',
    btnStory: '開場與劇情',
    desktopControlHint:
      'WASD 移動 · 左鍵 輕擊 · 右鍵 重擊 · Space 閃避 · Q / E / R 技能 · 軌跡自動覺醒殘影 · X 引爆 · Tab 鎖定目標 · 1 / 2 / 3 切換元素 · Esc 暫停',
    mobileControlHint: '支援行動端虛擬搖桿與觸控連段 · 點擊右上角小地圖可隨時展開三層遠征地圖',
    savedRunLayerPrefix: '第 ',
    savedRunLayerSuffix: ' 層',
    btnTutorialStage: '鐘樓教學關',
    tutorialStageHint: '六階段實戰演武：閃避、連擊、元素與殘影覺醒',
    tutorialClearedTag: '已結業',
    tutorialSkipToMain: '直接進入正篇',
    tutorialExitBtn: '退出教學',
    tutorialCompleteEyebrow: 'PROVING COMPLETE',
    tutorialCompleteTitle: '鐘樓演武結業',
    tutorialCompleteDesc: '你已掌握步伐閃避、輕重連段、元素克制、殘影自動覺醒與共鳴引爆。現在，聽見鐘聲時別回頭，向前揮刃。',
    tutorialRewardAsh: '首次結業獎勵 +{ash} 灰燼',
    tutorialAlreadyCleared: '演武場可隨時重返精進手感',
    tutorialStartMainRun: '立即踏入餘燼市集',
    tutorialReplay: '重新演練一次',
    tutorialReturnTitle: '返回主選單',

    wavePrefix: '波',
    enemyPrefix: '敵',
    roomClearedLabel: '已肅清',
    echoCountLabel: '殘影',
    echoResonanceActive: '共鳴增傷啟用',
    echoAtCapTouch: '殘影滿編 · 可引爆',
    echoAtCapKey: '殘影滿編 · 按 {key} 引爆',
    echoAwakeningPct: '殘影覺醒中 {pct}%',
    echoStandby: '軌跡錄影待機',
    echoCapShort: '滿編',
    echoStandbyShort: '待機',
    tutorialRouteTitle: '路線推進',
    tutorialRouteBody: '房間已肅清，走向北方傳送門或點擊右上角小地圖進入下一房間。',
    tutorial1Title: '教學 1/3 · 殘影自動覺醒',
    tutorial1BodyDesktop: 'WASD 移動、左鍵輕擊、右鍵重擊；戰鬥軌跡將自動錄製並每隔數秒覺醒成 6 秒殘影。',
    tutorial1BodyTouch: '持續移動與揮刃，系統會自動錄製過去 6 秒戰鬥軌跡並覺醒鑄成並肩作戰的殘影。',
    tutorial2Title: '教學 2/3 · 共鳴與引爆',
    tutorial2BodyDesktop: '靠近殘影可觸發「共鳴」增傷；於敵群中按 [{key}] 引爆所有殘影造成爆發。',
    tutorial2BodyTouch: '貼近青色殘影觸發共鳴增傷，最後點擊「引爆」造成大範圍共振爆破。',
    tutorial3Title: '教學 3/3 · 元素與鎖定',
    tutorial3BodyDesktop: '按 [1/2/3] 切換三元素克制敵人抗性，按 [{lock}] 鎖定目標，[{dodge}] 無敵閃避。',
    tutorial3BodyTouch: '左上可即時切換燼火／寒霜／影蝕克制抗性，並利用閃避躲開紅圈預警。',
    soulfireLabel: '魂火',
    dodgeLabel: '閃避',
    detonateLabel: '引爆共鳴',
    detonateTooltip: '引爆場上所有殘影，造成大範圍共振爆破',
    mapBtn: '地圖',
    buildBtn: '構築',
    fullMapBtn: '全景',
    comboSuffix: '連擊',
    shopSafeLabel: '安全市集',
    restSafeLabel: '靜謐庇護所',
    eventRealmLabel: '異象領域',
    hpLabel: '生命',
    embersLabel: '餘燼',

    mobileNextRoom: '前往下一站',
    mobileShopInteract: '老灰貨櫃',
    mobileRestInteract: '營火休整',
    mobileEventInteract: '凝視祭壇',
    mobileLight: '揮刃',
    mobileHeavy: '重擊',
    mobileDodge: '閃避',
    mobileDetonate: '引爆',
    mobileEchoCap: '滿編',

    pauseEyebrow: 'PAUSED',
    pauseTitle: '鐘聲暫歇',
    pauseResume: '繼續戰鬥',
    pauseBuild: '檢視當前構築與路線',
    pauseSettings: '無障礙與系統設定',
    pauseRestart: '重新開始本局',
    pauseReturnTitle: '儲存進度並返回主選單',

    charSelectTitle: '行者名錄與出征模式',
    charSelectSubtitle: '擇一守鐘人與兵器，決定你的殘影流派、起始層數或直戰首領試煉',
    charEchoCap: '殘影上限',
    charRealName: '本名',
    charPassiveBadge: '被動',
    charCooldown: '冷卻',
    charSoulfire: '魂火',
    charBaseDmg: '基礎傷害',
    charStartingWeapon: '起始兵器',
    charStartingElement: '初始元素附魔（戰鬥中隨時切換）',
    charStartExpedition: '以此配置出征',

    settingsTitle: '無障礙與系統設定',
    closeAria: '關閉設定',
    tabVisual: '畫面',
    tabAudio: '音效',
    tabControls: '操作與鍵位',
    tabAccessibility: '無障礙',
    visualSectionTitle: '畫面顯示與鏡頭演出',
    languageLabel: '介面語言',
    fontScaleLabel: '介面字體縮放',
    colorblindLabel: '色彩視覺濾鏡',
    colorStandard: '標準',
    colorDeutan: '紅綠輔助',
    colorTritan: '藍黃輔助',
    colorHighContrast: '高對比',
    damageNumbersLabel: '浮動傷害數字',
    damageAll: '全部顯示',
    damageCrit: '僅暴擊',
    damageOff: '關閉',
    screenFlashLabel: '受擊紅暈與閃光提示',
    executionCamLabel: '菁英／首領擊破處決特寫鏡頭',
    audioSectionTitle: '音效與音量控制',
    masterVolumeLabel: '主音量',
    muteAllLabel: '全部靜音（快捷鍵 M）',
    adaptiveMusicTitle: '六層動態自適應配樂引擎',
    adaptiveMusicDesc:
      '配樂將依實戰情境於 1.5–2 秒內無縫淡入淡出：L0 環境底噪 → L1 探索節奏 → L2 戰鬥鼓點 → L3 菁英弦樂張力 → L4 首領銅管齊鳴 → L5 殘影清亮共鳴和聲。',
    mobileTouchSectionTitle: '行動端與觸控操作',
    mobileTouchLabel: '虛擬搖桿與觸控按鍵面板',
    touchAuto: '自動偵測',
    touchOn: '強制開啟',
    touchOff: '關閉',
    customKeybindsTitle: '自訂鍵盤按鍵',
    resetKeybinds: '恢復預設按鍵',
    keybindHint: '點擊任意按鍵格後按下目標鍵盤鍵即可完成綁定（按 Esc 取消）。',
    pressKeyPrompt: '請按鍵...',
    kbSkill1: '技能一（預設 Q）',
    kbSkill2: '技能二（預設 E）',
    kbUltimate: '終極技（預設 R）',
    kbDetonate: '引爆殘影共鳴（預設 X）',
    kbDodge: '閃避衝刺（預設 Space）',
    kbLockOn: '鎖定／切換目標（預設 Tab）',
    accessibilitySectionTitle: '無障礙與規則設定',
    cameraShakeLabel: '鏡頭震動強度',
    subtitlesLabel: '角色語音與戰鬥字幕顯示',
    tutorialsLabel: '漸進式新手教學提示卡（不中斷戰鬥）',
    autoDetonateLabel: '殘影消散時自動引爆（降低連招操作負擔）',
    strictGddLabel: 'GDD 原典嚴格模式',
    strictGddDesc:
      '套用 GDD 原典三結局門檻（真結局需 30 則碎片＋3 殘影、隱藏結局需無名模式＋40 成就），並將無面者技能二魂火消耗對齊 35 點。',
    applyAndReturn: '套用並返回',

    lbTitle: '每日挑戰與深淵榜單',
    lbSubtitle: 'UTC 每日 00:00 更新固定種子 · 全球同步路線與角色試煉',
    lbCloseAria: '關閉榜單',
    lbSeedBadge: '今日固定種子',
    lbAssignedChar: '指定行者',
    lbDailyBonus: '每日首通額外獎勵 +200 灰燼',
    lbDailyRule: '禁用自選起始層，全員同路線公平競速',
    lbStartDaily: '立即展開每日挑戰',
    lbTabDaily: '每日挑戰',
    lbTabDailyHint: '同種子固定角色競速榜',
    lbTabSpeedrun: '全層速通',
    lbTabSpeedrunHint: '三層通關最短耗時榜',
    lbTabNoHit: '無傷殿堂',
    lbTabNoHitHint: '最低受擊與完美通關榜',
    lbTabEcho: '殘影大師',
    lbTabEchoHint: '單局殘影引爆數最高榜',
    lbColRank: '名次',
    lbColPlayer: '行者名號',
    lbColChar: '角色',
    lbColTime: '耗時',
    lbColDmg: '受擊傷害',
    lbColDetonate: '殘影引爆',
    lbColKills: '討伐數',
    lbSelfBadge: '本人紀錄',
    lbNoHitTag: '0（無傷）',
    lbFooterNote: '完成任意全層通關或每日挑戰後，系統會自動將你的最佳成績寫入對應榜單類別並永久保留於本機檔案。',
    achUnlockedEyebrow: '成就解鎖',
    loreUnlockedEyebrow: '敘事檔案收錄',
    charUnlockedBadge: '已解鎖',
    charTrialBadge: '開放試煉',

    deathTitle: '爐火暫熄',
    deathSubtitle: '你的殘影仍留在深淵裡迴盪，將帶回的灰燼鑄入天賦樹後再度啟程。',
    deathLayer: '抵達層數',
    deathKills: '討伐敵人數',
    deathEchoStats: '覺醒 / 引爆殘影',
    deathTime: '本次耗時',
    deathAshEarned: '本局獲得灰燼',
    deathTotalPrefix: '總計',
    deathRestart: '再來一局',
    deathOpenTalents: '前往天賦樹消耗灰燼升級',
    deathReturnTitle: '返回主選單',

    victoryTitle: '無名之鐘已然靜默',
    victoryMetaTime: '通關耗時',
    victoryMetaEchoes: '終戰場上殘影數',
    victoryMetaNameless: '已解鎖無名模式',
    victoryChoosePrompt: '巨鐘裂縫正發出微光。請選擇你與所有殘影的最終歸宿：',
    victoryRestart: '開啟新一輪輪迴',
    victoryReturnTitle: '返回主選單',
    endingLeaveTitle: '結局一 · 離開巨鐘',
    endingLeaveBtn: '離開巨鐘',
    endingLeaveDesc: '轉身離開深淵，讓所有殘影回歸餘燼。',
    endingLeaveEpilogue:
      '無名之鐘在最後一記震響中沉寂下來。你沒有伸手觸碰那道裂縫，只是沿著長滿灰霜的石階向回走。身後所有曾經與你並肩作戰的殘影逐一化為微溫的火星，輕輕落在你的肩頭。市集與迴廊依舊靜默，而你終於不再需要用下一次死亡去記得自己曾經活過。',
    endingBellTitle: '結局二 · 走入鐘中',
    endingBellBtn: '走入鐘中',
    endingBellDesc: '成為新的鐘擺，永遠守護後來者的回響。',
    endingBellReqNormal: '（需決戰時場上 ≥ 2 殘影或解鎖 ≥ 12 則敘事）',
    endingBellReqStrict: '（原典模式：需全 30 則敘事且決戰場上 ≥ 3 殘影）',
    endingBellEpilogue:
      '你推開銅鐘內壁滲出的光隙，踏入由千萬次重演疊成的空腔。這裡沒有時間，只有歷代守燼者、織影者與鳴鐘人留下的最後六秒。你的輪廓成為新的鐘擺，從此以後，凡是在深淵裡孤軍奮戰的人，聽見的那一聲低沉回響，便是你遞出的援手。',
    endingTogetherTitle: '真結局 · 我們一起',
    endingTogetherBtn: '我們一起',
    endingTogetherDesc: '與所有過去的自己共振，融化深淵永恆的寒霜。',
    endingTogetherReqNormal: '（需於無名模式通關，或敘事 ≥ 20 且決戰場上 ≥ 3 殘影）',
    endingTogetherReqStrict: '（原典模式：需無名模式通關＋全 30 敘事＋3 殘影＋40 成就）',
    endingTogetherEpilogue:
      '當最後一記鐘聲響起，你沒有斬斷鏡中的自己，而是與場上所有殘影一同按住鐘壁的裂痕。無名之鐘第一次發出了清越而非悲鳴的共鳴——裂縫中湧出的不再是吞噬記憶的虛空，而是足以融化層層霜雪的暖火。過去的你、此刻的你與未來的回聲並肩走出深淵，鐘樓不再孤單。',
  },

  'zh-CN': {
    gameSubtitle: '深渊钟楼 · 动作肉鸽',
    gameTitle: '余烬回响',
    titleTagline:
      '战斗中的每一道挥刃与闪避，都会自动凝结过去六秒的轨迹，觉醒成并肩而战的残影。听见钟声时，别回头，向前挥刃。',
    ashLabel: '灰烬',
    muteAria: '静音',
    unmuteAria: '开启音效',
    settingsAria: '无障碍与设置',
    currentLoadout: '当前出征配置',
    modeStandard: '标准深渊',
    modeNameless: '无名模式',
    modeDailyPrefix: '每日挑战',
    modeStrictTag: 'GDD 原典',
    continueRunTitle: '继续上次远征',
    continueRunBadge: '续战',
    startGameTitle: '开始游戏',
    startGameHint: '点击或按 Enter 踏入余烬市集',
    startBossTrialHint: '直赴 {boss}',
    btnCharacterTrial: '角色与试炼',
    btnLayerMap: '三层地图',
    btnDailyBoard: '每日与榜单',
    btnTalents: '天赋',
    btnCodex: '图鉴与成就',
    btnStory: '开场与剧情',
    desktopControlHint:
      'WASD 移动 · 左键 轻击 · 右键 重击 · Space 闪避 · Q / E / R 技能 · 轨迹自动觉醒残影 · X 引爆 · Tab 锁定目标 · 1 / 2 / 3 切换元素 · Esc 暂停',
    mobileControlHint: '支持移动端虚拟摇杆与触控连段 · 点击右上角小地图可随时展开三层远征地图',
    savedRunLayerPrefix: '第 ',
    savedRunLayerSuffix: ' 层',
    btnTutorialStage: '钟楼教学关',
    tutorialStageHint: '六阶段实战演武：闪避、连击、元素与残影觉醒',
    tutorialClearedTag: '已结业',
    tutorialSkipToMain: '直接进入正篇',
    tutorialExitBtn: '退出教学',
    tutorialCompleteEyebrow: 'PROVING COMPLETE',
    tutorialCompleteTitle: '钟楼演武结业',
    tutorialCompleteDesc: '你已掌握步伐闪避、轻重连段、元素克制、残影自动觉醒与共鸣引爆。现在，听见钟声时别回头，向前挥刃。',
    tutorialRewardAsh: '首次结业奖励 +{ash} 灰烬',
    tutorialAlreadyCleared: '演武场可随时重返精进手感',
    tutorialStartMainRun: '立即踏入余烬市集',
    tutorialReplay: '重新演练一次',
    tutorialReturnTitle: '返回主菜单',

    wavePrefix: '波',
    enemyPrefix: '敌',
    roomClearedLabel: '已肃清',
    echoCountLabel: '残影',
    echoResonanceActive: '共鸣增伤启用',
    echoAtCapTouch: '残影满编 · 可引爆',
    echoAtCapKey: '残影满编 · 按 {key} 引爆',
    echoAwakeningPct: '残影觉醒中 {pct}%',
    echoStandby: '轨迹录像待机',
    echoCapShort: '满编',
    echoStandbyShort: '待机',
    tutorialRouteTitle: '路线推进',
    tutorialRouteBody: '房间已肃清，走向北方传送门或点击右上角小地图进入下一房间。',
    tutorial1Title: '教学 1/3 · 残影自动觉醒',
    tutorial1BodyDesktop: 'WASD 移动、左键轻击、右键重击；战斗轨迹将自动录制并每隔数秒觉醒成 6 秒残影。',
    tutorial1BodyTouch: '持续移动与挥刃，系统会自动录制过去 6 秒战斗轨迹并觉醒铸成并肩作战的残影。',
    tutorial2Title: '教学 2/3 · 共鸣与引爆',
    tutorial2BodyDesktop: '靠近残影可触发“共鸣”增伤；在敌群中按 [{key}] 引爆所有残影造成爆发。',
    tutorial2BodyTouch: '贴近青色残影触发共鸣增伤，最后点击“引爆”造成大范围共振爆破。',
    tutorial3Title: '教学 3/3 · 元素与锁定',
    tutorial3BodyDesktop: '按 [1/2/3] 切换三元素克制敌人抗性，按 [{lock}] 锁定目标，[{dodge}] 无敌闪避。',
    tutorial3BodyTouch: '左上可即时切换烬火／寒霜／影蚀克制抗性，并利用闪避躲开红圈预警。',
    soulfireLabel: '魂火',
    dodgeLabel: '闪避',
    detonateLabel: '引爆共鸣',
    detonateTooltip: '引爆场上所有残影，造成大范围共振爆破',
    mapBtn: '地图',
    buildBtn: '构筑',
    fullMapBtn: '全景',
    comboSuffix: '连击',
    shopSafeLabel: '安全市集',
    restSafeLabel: '静谧庇护所',
    eventRealmLabel: '异象领域',
    hpLabel: '生命',
    embersLabel: '余烬',

    mobileNextRoom: '前往下一站',
    mobileShopInteract: '老灰货柜',
    mobileRestInteract: '营火休整',
    mobileEventInteract: '凝视祭坛',
    mobileLight: '挥刃',
    mobileHeavy: '重击',
    mobileDodge: '闪避',
    mobileDetonate: '引爆',
    mobileEchoCap: '满编',

    pauseEyebrow: 'PAUSED',
    pauseTitle: '钟声暂歇',
    pauseResume: '继续战斗',
    pauseBuild: '查看当前构筑与路线',
    pauseSettings: '无障碍与系统设置',
    pauseRestart: '重新开始本局',
    pauseReturnTitle: '保存进度并返回主菜单',

    charSelectTitle: '行者名录与出征模式',
    charSelectSubtitle: '择一守钟人与兵器，决定你的残影流派、起始层数或直战首领试炼',
    charEchoCap: '残影上限',
    charRealName: '本名',
    charPassiveBadge: '被动',
    charCooldown: '冷却',
    charSoulfire: '魂火',
    charBaseDmg: '基础伤害',
    charStartingWeapon: '起始兵器',
    charStartingElement: '初始元素附魔（战斗中随时切换）',
    charStartExpedition: '以此配置出征',

    settingsTitle: '无障碍与系统设置',
    closeAria: '关闭设置',
    tabVisual: '画面',
    tabAudio: '音效',
    tabControls: '操作与键位',
    tabAccessibility: '无障碍',
    visualSectionTitle: '画面显示与镜头演出',
    languageLabel: '界面语言',
    fontScaleLabel: '界面字体缩放',
    colorblindLabel: '色彩视觉滤镜',
    colorStandard: '标准',
    colorDeutan: '红绿辅助',
    colorTritan: '蓝黄辅助',
    colorHighContrast: '高对比',
    damageNumbersLabel: '浮动伤害数字',
    damageAll: '全部显示',
    damageCrit: '仅暴击',
    damageOff: '关闭',
    screenFlashLabel: '受击红晕与闪光提示',
    executionCamLabel: '精英／首领击破处决特写镜头',
    audioSectionTitle: '音效与音量控制',
    masterVolumeLabel: '主音量',
    muteAllLabel: '全部静音（快捷键 M）',
    adaptiveMusicTitle: '六层动态自适应配乐引擎',
    adaptiveMusicDesc:
      '配乐将依实战情境于 1.5–2 秒内无缝淡入淡出：L0 环境底噪 → L1 探索节奏 → L2 战斗鼓点 → L3 精英弦乐张力 → L4 首领铜管齐鸣 → L5 残影清亮共鸣和声。',
    mobileTouchSectionTitle: '移动端与触控操作',
    mobileTouchLabel: '虚拟摇杆与触控按键面板',
    touchAuto: '自动检测',
    touchOn: '强制开启',
    touchOff: '关闭',
    customKeybindsTitle: '自定义键盘按键',
    resetKeybinds: '恢复默认按键',
    keybindHint: '点击任意按键格后按下目标键盘键即可完成绑定（按 Esc 取消）。',
    pressKeyPrompt: '请按键...',
    kbSkill1: '技能一（默认 Q）',
    kbSkill2: '技能二（默认 E）',
    kbUltimate: '终极技（默认 R）',
    kbDetonate: '引爆残影共鸣（默认 X）',
    kbDodge: '闪避冲刺（默认 Space）',
    kbLockOn: '锁定／切换目标（默认 Tab）',
    accessibilitySectionTitle: '无障碍与规则设置',
    cameraShakeLabel: '镜头震动强度',
    subtitlesLabel: '角色语音与战斗字幕显示',
    tutorialsLabel: '渐进式新手教学提示卡（不中断战斗）',
    autoDetonateLabel: '残影消散时自动引爆（降低连招操作负担）',
    strictGddLabel: 'GDD 原典严格模式',
    strictGddDesc:
      '套用 GDD 原典三结局门槛（真结局需 30 则碎片＋3 残影、隐藏结局需无名模式＋40 成就），并将无面者技能二魂火消耗对齐 35 点。',
    applyAndReturn: '应用并返回',

    lbTitle: '每日挑战与深渊榜单',
    lbSubtitle: 'UTC 每日 00:00 更新固定种子 · 全球同步路线与角色试炼',
    lbCloseAria: '关闭榜单',
    lbSeedBadge: '今日固定种子',
    lbAssignedChar: '指定行者',
    lbDailyBonus: '每日首通额外奖励 +200 灰烬',
    lbDailyRule: '禁用自选起始层，全员同路线公平竞速',
    lbStartDaily: '立即展开每日挑战',
    lbTabDaily: '每日挑战',
    lbTabDailyHint: '同种子固定角色竞速榜',
    lbTabSpeedrun: '全层速通',
    lbTabSpeedrunHint: '三层通关最短耗时榜',
    lbTabNoHit: '无伤殿堂',
    lbTabNoHitHint: '最低受击与完美通关榜',
    lbTabEcho: '残影大师',
    lbTabEchoHint: '单局残影引爆数最高榜',
    lbColRank: '名次',
    lbColPlayer: '行者名号',
    lbColChar: '角色',
    lbColTime: '耗时',
    lbColDmg: '受击伤害',
    lbColDetonate: '残影引爆',
    lbColKills: '讨伐数',
    lbSelfBadge: '本人纪录',
    lbNoHitTag: '0（无伤）',
    lbFooterNote: '完成任意全层通关或每日挑战后，系统会自动将你的最佳成绩写入对应榜单类别并永久保留于本机存档。',
    achUnlockedEyebrow: '成就解锁',
    loreUnlockedEyebrow: '叙事档案收录',
    charUnlockedBadge: '已解锁',
    charTrialBadge: '开放试炼',

    deathTitle: '炉火暂熄',
    deathSubtitle: '你的残影仍留在深渊里回荡，将带回的灰烬铸入天赋树后再度启程。',
    deathLayer: '抵达层数',
    deathKills: '讨伐敌人数',
    deathEchoStats: '觉醒 / 引爆残影',
    deathTime: '本次耗时',
    deathAshEarned: '本局获得灰烬',
    deathTotalPrefix: '总计',
    deathRestart: '再来一局',
    deathOpenTalents: '前往天赋树消耗灰烬升级',
    deathReturnTitle: '返回主菜单',

    victoryTitle: '无名之钟已然静默',
    victoryMetaTime: '通关耗时',
    victoryMetaEchoes: '终战场上传影数',
    victoryMetaNameless: '已解锁无名模式',
    victoryChoosePrompt: '巨钟裂缝正发出微光。请选择你与所有残影的最终归宿：',
    victoryRestart: '开启新一轮轮回',
    victoryReturnTitle: '返回主菜单',
    endingLeaveTitle: '结局一 · 离开巨钟',
    endingLeaveBtn: '离开巨钟',
    endingLeaveDesc: '转身离开深渊，让所有残影回归余烬。',
    endingLeaveEpilogue:
      '无名之钟在最后一记震响中沉寂下来。你没有伸手触碰那道裂缝，只是沿着长满灰霜的石阶向回走。身后所有曾经与你并肩作战的残影逐一化为微温的火星，轻轻落在你的肩头。市集与回廊依旧静默，而你终于不再需要用下一次死亡去记得自己曾经活过。',
    endingBellTitle: '结局二 · 走入钟中',
    endingBellBtn: '走入钟中',
    endingBellDesc: '成为新的钟摆，永远守护后来者的回响。',
    endingBellReqNormal: '（需决战时场上 ≥ 2 残影或解锁 ≥ 12 则叙事）',
    endingBellReqStrict: '（原典模式：需全 30 则叙事且决战场上 ≥ 3 残影）',
    endingBellEpilogue:
      '你推开铜钟内壁渗出的光隙，踏入由千万次重演叠成的空腔。这里没有时间，只有历代守烬者、织影者与鸣钟人留下的最后六秒。你的轮廓成为新的钟摆，从此以后，凡是在深渊里孤军奋战的人，听见的那一声低沉回响，便是你递出的援手。',
    endingTogetherTitle: '真结局 · 我们一起',
    endingTogetherBtn: '我们一起',
    endingTogetherDesc: '与所有过去的自己共振，融化深渊永恒的寒霜。',
    endingTogetherReqNormal: '（需于无名模式通关，或叙事 ≥ 20 且决战场上 ≥ 3 残影）',
    endingTogetherReqStrict: '（原典模式：需无名模式通关＋全 30 叙事＋3 残影＋40 成就）',
    endingTogetherEpilogue:
      '当最后一记钟声响起，你没有斩断镜中的自己，而是与场上所有残影一同按住钟壁的裂痕。无名之钟第一次发出了清越而非悲鸣的共鸣——裂缝中涌出的不再是吞噬记忆的虚空，而是足以融化层层霜雪的暖火。过去的你、此刻的你与未来的回声并肩走出深渊，钟楼不再孤单。',
  },

  en: {
    gameSubtitle: 'ABYSSAL BELFRY · ACTION ROGUELITE',
    gameTitle: 'Ember Echo',
    titleTagline:
      'Every strike and dodge automatically records your last six seconds of combat, awakening into a fighting Echo beside you. When the bell tolls, strike forward.',
    ashLabel: 'Ash',
    muteAria: 'Mute Audio',
    unmuteAria: 'Unmute Audio',
    settingsAria: 'Accessibility & Settings',
    currentLoadout: 'Expedition Loadout',
    modeStandard: 'Standard Abyss',
    modeNameless: 'Nameless Mode',
    modeDailyPrefix: 'Daily',
    modeStrictTag: 'Strict GDD',
    continueRunTitle: 'Resume Expedition',
    continueRunBadge: 'RESUME',
    startGameTitle: 'Begin Descent',
    startGameHint: 'Click or press Enter to enter the Ember Bazaar',
    startBossTrialHint: 'Challenge {boss}',
    btnCharacterTrial: 'Heroes & Trials',
    btnLayerMap: '3-Layer Map',
    btnDailyBoard: 'Daily & Ranks',
    btnTalents: 'Talents',
    btnCodex: 'Codex & Feats',
    btnStory: 'Prologue & Lore',
    desktopControlHint:
      'WASD Move · LMB Light · RMB Heavy · Space Dodge · Q / E / R Skills · Auto-Awaken Echo · X Detonate · Tab Lock · 1/2/3 Element · Esc Pause',
    mobileControlHint: 'Touch joystick & combat controls enabled · Tap top-right minimap to open full map',
    savedRunLayerPrefix: 'Layer ',
    savedRunLayerSuffix: '',
    btnTutorialStage: 'Tutorial Stage',
    tutorialStageHint: '6-step combat trial: Dodge, Combos, Elements & Echoes',
    tutorialClearedTag: 'CLEARED',
    tutorialSkipToMain: 'Start Main Run',
    tutorialExitBtn: 'Exit Training',
    tutorialCompleteEyebrow: 'PROVING COMPLETE',
    tutorialCompleteTitle: 'Belfry Training Complete',
    tutorialCompleteDesc: 'You have mastered dodging, light/heavy combos, elemental counters, automatic Echo awakening, and Resonance detonation.',
    tutorialRewardAsh: 'First-clear bonus +{ash} Ash',
    tutorialAlreadyCleared: 'Return to the Proving Grounds anytime to sharpen your combos',
    tutorialStartMainRun: 'Enter the Ember Bazaar',
    tutorialReplay: 'Replay Tutorial',
    tutorialReturnTitle: 'Return to Title',

    wavePrefix: 'Wave',
    enemyPrefix: 'Foes',
    roomClearedLabel: 'Cleared',
    echoCountLabel: 'Echoes',
    echoResonanceActive: 'Resonance +20% DMG',
    echoAtCapTouch: 'Echo Cap · Detonate Ready',
    echoAtCapKey: 'Echo Cap · Press {key} Detonate',
    echoAwakeningPct: 'Awakening {pct}%',
    echoStandby: 'Trace Idle',
    echoCapShort: 'FULL',
    echoStandbyShort: 'IDLE',
    tutorialRouteTitle: 'Advance Route',
    tutorialRouteBody: 'Room cleared. Walk into the north portal or tap the minimap to choose your next room.',
    tutorial1Title: 'Guide 1/3 · Auto-Awaken Echoes',
    tutorial1BodyDesktop: 'Move with WASD and attack with LMB/RMB. Your last 6s combat trace awakens automatically into an Echo.',
    tutorial1BodyTouch: 'Keep moving and striking—your last 6s of combat automatically awakens into a fighting Echo.',
    tutorial2Title: 'Guide 2/3 · Resonance & Detonate',
    tutorial2BodyDesktop: 'Stand near an Echo for Resonance +20% DMG; press [{key}] in crowds to detonate all Echoes.',
    tutorial2BodyTouch: 'Stand near cyan Echoes for Resonance bonus, then tap Burst to detonate them.',
    tutorial3Title: 'Guide 3/3 · Elements & Lock-On',
    tutorial3BodyDesktop: 'Press [1/2/3] to exploit elemental weaknesses, [{lock}] to lock targets, [{dodge}] to dodge.',
    tutorial3BodyTouch: 'Switch Ember/Frost/Void top-left to break resistances, and dodge red telegraph rings.',
    soulfireLabel: 'Soulfire',
    dodgeLabel: 'Dodge',
    detonateLabel: 'Detonate',
    detonateTooltip: 'Detonate all active Echoes for massive AoE resonance damage',
    mapBtn: 'Map',
    buildBtn: 'Build',
    fullMapBtn: 'Full',
    comboSuffix: 'Hit',
    shopSafeLabel: 'Safe Bazaar',
    restSafeLabel: 'Quiet Sanctuary',
    eventRealmLabel: 'Anomaly Chamber',
    hpLabel: 'HP',
    embersLabel: 'Embers',

    mobileNextRoom: 'Next Room',
    mobileShopInteract: 'Ash Merchant',
    mobileRestInteract: 'Campfire',
    mobileEventInteract: 'Inspect Altar',
    mobileLight: 'Strike',
    mobileHeavy: 'Heavy',
    mobileDodge: 'Dodge',
    mobileDetonate: 'Burst',
    mobileEchoCap: 'FULL',

    pauseEyebrow: 'PAUSED',
    pauseTitle: 'Bell Silenced',
    pauseResume: 'Resume Combat',
    pauseBuild: 'Inspect Build & Route',
    pauseSettings: 'Accessibility & Settings',
    pauseRestart: 'Restart Run',
    pauseReturnTitle: 'Save & Return to Title',

    charSelectTitle: 'Bellkeepers & Expedition Mode',
    charSelectSubtitle: 'Select your keeper, weapon, starting layer, or jump directly into a Boss Trial',
    charEchoCap: 'Max Echoes',
    charRealName: 'True Name',
    charPassiveBadge: 'Passive',
    charCooldown: 'CD',
    charSoulfire: 'Soulfire',
    charBaseDmg: 'Base DMG',
    charStartingWeapon: 'Starting Weapon',
    charStartingElement: 'Starting Element (Swap Anytime)',
    charStartExpedition: 'Deploy Loadout',

    settingsTitle: 'Accessibility & Settings',
    closeAria: 'Close Settings',
    tabVisual: 'Visual',
    tabAudio: 'Audio',
    tabControls: 'Controls',
    tabAccessibility: 'Accessibility',
    visualSectionTitle: 'Display & Camera Feedback',
    languageLabel: 'Interface Language',
    fontScaleLabel: 'UI Font Scale',
    colorblindLabel: 'Color Vision Filter',
    colorStandard: 'Default',
    colorDeutan: 'Deutan',
    colorTritan: 'Tritan',
    colorHighContrast: 'High Contrast',
    damageNumbersLabel: 'Floating Damage Numbers',
    damageAll: 'All Hits',
    damageCrit: 'Crits Only',
    damageOff: 'Off',
    screenFlashLabel: 'Damage Vignette & Hit Flash',
    executionCamLabel: 'Elite / Boss Finisher Camera',
    audioSectionTitle: 'Audio & Volume',
    masterVolumeLabel: 'Master Volume',
    muteAllLabel: 'Mute All Audio (Hotkey M)',
    adaptiveMusicTitle: '6-Layer Adaptive Score Engine',
    adaptiveMusicDesc:
      'Music crossfades smoothly across combat states: L0 Ambient → L1 Exploration → L2 Percussion → L3 Elite Strings → L4 Boss Brass → L5 Echo Harmonics.',
    mobileTouchSectionTitle: 'Mobile & Touch Controls',
    mobileTouchLabel: 'Virtual Joystick & Action Arc',
    touchAuto: 'Auto',
    touchOn: 'Force On',
    touchOff: 'Off',
    customKeybindsTitle: 'Custom Keybindings',
    resetKeybinds: 'Reset Defaults',
    keybindHint: 'Click any slot and press your desired key to bind (Esc to cancel).',
    pressKeyPrompt: 'Press key...',
    kbSkill1: 'Skill 1 (Default Q)',
    kbSkill2: 'Skill 2 (Default E)',
    kbUltimate: 'Ultimate (Default R)',
    kbDetonate: 'Detonate Echoes (Default X)',
    kbDodge: 'Dodge Dash (Default Space)',
    kbLockOn: 'Lock / Switch Target (Default Tab)',
    accessibilitySectionTitle: 'Accessibility & Rule Presets',
    cameraShakeLabel: 'Camera Shake Intensity',
    subtitlesLabel: 'Voice & Combat Subtitles',
    tutorialsLabel: 'Non-Blocking Combat Hints',
    autoDetonateLabel: 'Auto-Detonate Echo on Dissipate',
    strictGddLabel: 'Strict GDD Ruleset',
    strictGddDesc:
      'Enforces canonical GDD ending gates (True: 30 Lore + 3 Echoes; Hidden: Nameless + 40 Achievements) and aligns Faceless Skill 2 to 35 Soulfire.',
    applyAndReturn: 'Apply & Return',

    lbTitle: 'Daily Challenge & Abyssal Leaderboards',
    lbSubtitle: 'Fixed daily seed resets at 00:00 UTC · Shared route & hero trial',
    lbCloseAria: 'Close leaderboards',
    lbSeedBadge: 'Daily Seed',
    lbAssignedChar: 'Assigned Hero',
    lbDailyBonus: '+200 Bonus Ash on First Daily Clear',
    lbDailyRule: 'Layer skip disabled · Equal seeded path for all challengers',
    lbStartDaily: 'Start Daily Challenge',
    lbTabDaily: 'Daily Run',
    lbTabDailyHint: 'Seeded daily hero speedrun board',
    lbTabSpeedrun: 'Full Speedrun',
    lbTabSpeedrunHint: 'Fastest 3-layer clear times',
    lbTabNoHit: 'Untouched',
    lbTabNoHitHint: 'Lowest damage taken & flawless clears',
    lbTabEcho: 'Echo Maestro',
    lbTabEchoHint: 'Most Echo detonations in a single run',
    lbColRank: 'Rank',
    lbColPlayer: 'Walker',
    lbColChar: 'Hero',
    lbColTime: 'Time',
    lbColDmg: 'DMG Taken',
    lbColDetonate: 'Detonations',
    lbColKills: 'Kills',
    lbSelfBadge: 'YOU',
    lbNoHitTag: '0 (No-Hit)',
    lbFooterNote: 'Completing any 3-layer run or Daily Challenge automatically records your best performance locally.',
    achUnlockedEyebrow: 'ACHIEVEMENT UNLOCKED',
    loreUnlockedEyebrow: 'ARCHIVE RECORDED',
    charUnlockedBadge: 'Unlocked',
    charTrialBadge: 'Trial Ready',

    deathTitle: 'Hearth Dimmed',
    deathSubtitle: 'Your Echoes still resonate within the abyss. Forge your Ash into the Talent Tree and descend again.',
    deathLayer: 'Layer Reached',
    deathKills: 'Enemies Slain',
    deathEchoStats: 'Echoes Awakened / Detonated',
    deathTime: 'Run Duration',
    deathAshEarned: 'Ash Earned',
    deathTotalPrefix: 'Total',
    deathRestart: 'Run Again',
    deathOpenTalents: 'Upgrade Talent Tree',
    deathReturnTitle: 'Return to Title',

    victoryTitle: 'The Nameless Bell Falls Silent',
    victoryMetaTime: 'Clear Time',
    victoryMetaEchoes: 'Final Echoes',
    victoryMetaNameless: 'Nameless Mode Unlocked',
    victoryChoosePrompt: 'Light seeps through the cracked bell. Choose the fate of you and your Echoes:',
    victoryRestart: 'Begin Next Cycle',
    victoryReturnTitle: 'Return to Title',
    endingLeaveTitle: 'Ending I · Leave the Bell',
    endingLeaveBtn: 'Leave the Bell',
    endingLeaveDesc: 'Turn away from the abyss and let every Echo return to warm embers.',
    endingLeaveEpilogue:
      'The Nameless Bell falls silent after its final toll. Without reaching into the fissure, you climb back up the frost-lined steps. Behind you, every Echo that fought beside you dissolves into gentle sparks upon your shoulders.',
    endingBellTitle: 'Ending II · Enter the Bell',
    endingBellBtn: 'Enter the Bell',
    endingBellDesc: 'Become the new clapper and guard the echoes of those who follow.',
    endingBellReqNormal: ' (Requires ≥ 2 active Echoes or ≥ 12 Lore fragments)',
    endingBellReqStrict: ' (Strict GDD: Requires all 30 Lore fragments & ≥ 3 active Echoes)',
    endingBellEpilogue:
      'You step through the seam of bronze light into a timeless hollow woven from a thousand replayed seconds. Your silhouette becomes the new pendulum, lending strength to every lone wanderer who hears the bell.',
    endingTogetherTitle: 'True Ending · Together We Resonate',
    endingTogetherBtn: 'Resonate Together',
    endingTogetherDesc: 'Unite with every past self to thaw the eternal frost of the abyss.',
    endingTogetherReqNormal: ' (Requires Nameless Mode clear, or ≥ 20 Lore & ≥ 3 Echoes)',
    endingTogetherReqStrict: ' (Strict GDD: Requires Nameless clear + 30 Lore + 3 Echoes + 40 Achievements)',
    endingTogetherEpilogue:
      'At the final chime, you press your palm against the fractured bronze alongside every active Echo. For the first time, the Nameless Bell sings in clear harmony—pouring warm hearthfire across the frozen belfry.',
  },

  ja: {
    gameSubtitle: '深淵の鐘楼 · アクションローグライト',
    gameTitle: '余燼の残響',
    titleTagline:
      '戦闘中の一閃と回避が過去六秒の軌跡を自動で刻み、共に戦う残影として覚醒する。鐘の音が響くとき、振り返らず刃を振るえ。',
    ashLabel: '灰燼',
    muteAria: 'ミュート',
    unmuteAria: '音声をオン',
    settingsAria: 'アクセシビリティと設定',
    currentLoadout: '現在の出撃編成',
    modeStandard: '標準の深淵',
    modeNameless: '無名モード',
    modeDailyPrefix: 'デイリー',
    modeStrictTag: 'GDD 厳格',
    continueRunTitle: '前回の遠征を再開',
    continueRunBadge: '続行',
    startGameTitle: 'ゲーム開始',
    startGameHint: 'クリックまたは Enter で余燼の市場へ',
    startBossTrialHint: '{boss} へ挑む',
    btnCharacterTrial: 'キャラと試練',
    btnLayerMap: '三層マップ',
    btnDailyBoard: 'デイリー順位',
    btnTalents: '天賦ツリー',
    btnCodex: '図鑑と実績',
    btnStory: '序章と物語',
    desktopControlHint:
      'WASD 移動 · 左クリック 弱攻撃 · 右クリック 強攻撃 · Space 回避 · Q / E / R スキル · 軌跡自動覚醒 · X 起爆 · Tab ロックオン · 1/2/3 属性切替 · Esc 一時停止',
    mobileControlHint: '仮想スティック＆タッチ操作対応 · 右上ミニマップで三層全体図を展開',
    savedRunLayerPrefix: '第 ',
    savedRunLayerSuffix: ' 層',
    btnTutorialStage: 'チュートリアル関',
    tutorialStageHint: '6段階の実戦演習：回避・連撃・属性・残影覚醒',
    tutorialClearedTag: '修了済',
    tutorialSkipToMain: '本編へ進む',
    tutorialExitBtn: '演習を終了',
    tutorialCompleteEyebrow: 'PROVING COMPLETE',
    tutorialCompleteTitle: '鐘楼演武 修了',
    tutorialCompleteDesc: '無敵回避・弱強連撃・属性切替・残影の自動覚醒と共鳴起爆をすべて体得しました。いざ深淵の市場へ挑みましょう。',
    tutorialRewardAsh: '初回修了報酬 +{ash} 灰燼',
    tutorialAlreadyCleared: '演武場にはいつでも再挑戦できます',
    tutorialStartMainRun: '余燼の市場へ出撃',
    tutorialReplay: 'もう一度演習する',
    tutorialReturnTitle: 'タイトルへ戻る',

    wavePrefix: '波',
    enemyPrefix: '敵',
    roomClearedLabel: '制圧完了',
    echoCountLabel: '残影',
    echoResonanceActive: '共鳴ダメージ強化中',
    echoAtCapTouch: '残影最大 · 起爆可能',
    echoAtCapKey: '残影最大 · {key} で起爆',
    echoAwakeningPct: '残影覚醒中 {pct}%',
    echoStandby: '軌跡記録待機中',
    echoCapShort: '満員',
    echoStandbyShort: '待機',
    tutorialRouteTitle: '次の階層へ',
    tutorialRouteBody: '敵を殲滅しました。北のポータルへ進むか右上のマップから次の部屋を選択してください。',
    tutorial1Title: 'ガイド 1/3 · 残影の自動覚醒',
    tutorial1BodyDesktop: 'WASDで移動し左右クリックで攻撃。過去6秒の戦闘軌跡が自動で残影として覚醒します。',
    tutorial1BodyTouch: '移動と攻撃を続けると、過去6秒の軌跡が自動で残影として覚醒し共闘します。',
    tutorial2Title: 'ガイド 2/3 · 共鳴と起爆',
    tutorial2BodyDesktop: '残影に近づくと共鳴で火力上昇。敵の群れで [{key}] を押して全残影を起爆できます。',
    tutorial2BodyTouch: '青い残影の近くで共鳴強化が発動。最後に「起爆」ボタンで広範囲爆発を起こせます。',
    tutorial3Title: 'ガイド 3/3 · 属性とロックオン',
    tutorial3BodyDesktop: '[1/2/3] で三属性を切替えて弱点を突き、[{lock}] でロックオン、[{dodge}] で無敵回避。',
    tutorial3BodyTouch: '左上で燼火／寒霜／影蝕を切替えて弱点を突き、赤い予告範囲を回避しましょう。',
    soulfireLabel: '魂火',
    dodgeLabel: '回避',
    detonateLabel: '共鳴起爆',
    detonateTooltip: '場にある全ての残影を起爆し、広範囲の共鳴ダメージを与える',
    mapBtn: 'マップ',
    buildBtn: 'ビルド',
    fullMapBtn: '全体',
    comboSuffix: '連撃',
    shopSafeLabel: '安全市場',
    restSafeLabel: '静謐の焚き火',
    eventRealmLabel: '異象の祭壇',
    hpLabel: '体力',
    embersLabel: '余燼',

    mobileNextRoom: '次の部屋へ',
    mobileShopInteract: '老灰の露店',
    mobileRestInteract: '焚き火で休息',
    mobileEventInteract: '祭壇を調べる',
    mobileLight: '斬撃',
    mobileHeavy: '強撃',
    mobileDodge: '回避',
    mobileDetonate: '起爆',
    mobileEchoCap: '満員',

    pauseEyebrow: 'PAUSED',
    pauseTitle: '鐘声休止',
    pauseResume: '戦闘を再開',
    pauseBuild: '現在のビルドと経路を確認',
    pauseSettings: 'アクセシビリティと設定',
    pauseRestart: 'この周回をやり直す',
    pauseReturnTitle: '保存してタイトルへ戻る',

    charSelectTitle: '鐘守の名簿と出撃モード',
    charSelectSubtitle: '鐘守と武器、開始階層またはボス試練を選択してください',
    charEchoCap: '残影上限',
    charRealName: '本名',
    charPassiveBadge: '常時',
    charCooldown: 'CT',
    charSoulfire: '魂火',
    charBaseDmg: '基礎威力',
    charStartingWeapon: '初期武器',
    charStartingElement: '初期属性（戦闘中いつでも切替可）',
    charStartExpedition: 'この編成で出撃',

    settingsTitle: 'アクセシビリティと設定',
    closeAria: '設定を閉じる',
    tabVisual: '画面',
    tabAudio: '音声',
    tabControls: '操作とキー',
    tabAccessibility: '補助機能',
    visualSectionTitle: '画面表示とカメラ演出',
    languageLabel: '表示言語',
    fontScaleLabel: 'フォント拡大率',
    colorblindLabel: '色覚サポート',
    colorStandard: '標準',
    colorDeutan: '赤緑補助',
    colorTritan: '青黄補助',
    colorHighContrast: '高コントラスト',
    damageNumbersLabel: 'ダメージ数値表示',
    damageAll: 'すべて表示',
    damageCrit: '会心のみ',
    damageOff: 'オフ',
    screenFlashLabel: '被弾時の赤フラッシュ演出',
    executionCamLabel: '精鋭／ボス撃破時の演出カメラ',
    audioSectionTitle: '音声とボリューム',
    masterVolumeLabel: 'マスター音量',
    muteAllLabel: 'すべてミュート（ショートカット M）',
    adaptiveMusicTitle: '6層アダプティブ楽曲エンジン',
    adaptiveMusicDesc:
      '戦況に応じて 1.5〜2 秒で滑らかに楽曲が変化します：L0 環境音 → L1 探索 → L2 戦闘打楽器 → L3 精鋭弦楽 → L4 ボス金管 → L5 残影共鳴ハーモニー。',
    mobileTouchSectionTitle: 'モバイル＆タッチ操作',
    mobileTouchLabel: '仮想スティック＆タッチボタン',
    touchAuto: '自動検出',
    touchOn: '常に表示',
    touchOff: 'オフ',
    customKeybindsTitle: 'キーバインド設定',
    resetKeybinds: '初期設定に戻す',
    keybindHint: '各スロットをクリック後、割り当てたいキーを押してください（Esc でキャンセル）。',
    pressKeyPrompt: 'キー入力待ち...',
    kbSkill1: 'スキル 1（初期 Q）',
    kbSkill2: 'スキル 2（初期 E）',
    kbUltimate: '奥義（初期 R）',
    kbDetonate: '残影共鳴起爆（初期 X）',
    kbDodge: '回避ステップ（初期 Space）',
    kbLockOn: 'ターゲットロック（初期 Tab）',
    accessibilitySectionTitle: 'アクセシビリティとルール設定',
    cameraShakeLabel: 'カメラ揺れ強度',
    subtitlesLabel: 'キャラクター音声・戦闘字幕表示',
    tutorialsLabel: '非遮断チュートリアルガイド表示',
    autoDetonateLabel: '残影消滅時の自動起爆（操作負荷軽減）',
    strictGddLabel: 'GDD 原典厳格モード',
    strictGddDesc:
      '原典の三種エンディング条件（真結末：断片30＋残影3、隠し結末：無名モード＋実績40）を適用し、無面者のスキル2消費を魂火35に統一します。',
    applyAndReturn: '適用して戻る',

    lbTitle: 'デイリー挑戦と深淵ランキング',
    lbSubtitle: '毎日 UTC 00:00 に固定シード更新 · 全員同一ルート＆指定行者で競う試練',
    lbCloseAria: 'ランキングを閉じる',
    lbSeedBadge: '本日の固定シード',
    lbAssignedChar: '指定行者',
    lbDailyBonus: 'デイリー初クリアで灰燼 +200 ボーナス',
    lbDailyRule: '開始階層スキップ無効・全員同一マップで公平に競速',
    lbStartDaily: 'デイリー挑戦を開始',
    lbTabDaily: 'デイリー挑戦',
    lbTabDailyHint: '同一シード・固定キャラ競速ランキング',
    lbTabSpeedrun: '全層スピードラン',
    lbTabSpeedrunHint: '三層クリア最速タイム部門',
    lbTabNoHit: 'ノーダメージ殿堂',
    lbTabNoHitHint: '最小被弾・無傷クリア部門',
    lbTabEcho: '残影の達人',
    lbTabEchoHint: '1ランでの最大残影起爆数部門',
    lbColRank: '順位',
    lbColPlayer: '行者名',
    lbColChar: '行者',
    lbColTime: 'タイム',
    lbColDmg: '被ダメージ',
    lbColDetonate: '残影起爆',
    lbColKills: '撃破数',
    lbSelfBadge: '自己記録',
    lbNoHitTag: '0（無傷）',
    lbFooterNote: '全層クリアまたはデイリー挑戦を達成すると、ベスト記録が自動で各部門へ保存されます。',
    achUnlockedEyebrow: '実績解除',
    loreUnlockedEyebrow: '断片アーカイブ登録',
    charUnlockedBadge: '解放済み',
    charTrialBadge: '試練可能',

    deathTitle: '炉火、暫し消ゆ',
    deathSubtitle: 'あなたの残影は深淵で響き続けています。持ち帰った灰燼で天賦を強化し、再び挑みましょう。',
    deathLayer: '到達階層',
    deathKills: '撃破数',
    deathEchoStats: '覚醒 / 起爆した残影',
    deathTime: '所要時間',
    deathAshEarned: '獲得した灰燼',
    deathTotalPrefix: '累計',
    deathRestart: 'もう一度挑む',
    deathOpenTalents: '天賦ツリーで強化する',
    deathReturnTitle: 'タイトルへ戻る',

    victoryTitle: '無名の鐘、沈黙す',
    victoryMetaTime: 'クリア時間',
    victoryMetaEchoes: '決戦時の残影数',
    victoryMetaNameless: '無名モード解放済み',
    victoryChoosePrompt: '鐘の亀裂から淡い光が溢れています。あなたと残影たちの結末を選んでください：',
    victoryRestart: '新たな輪廻へ',
    victoryReturnTitle: 'タイトルへ戻る',
    endingLeaveTitle: '結末一 · 巨鐘を去る',
    endingLeaveBtn: '巨鐘を去る',
    endingLeaveDesc: '深淵に背を向け、すべての残影を穏やかな余燼へと還す。',
    endingLeaveEpilogue:
      '最後の一打とともに、無名の鐘は静寂へ沈んだ。亀裂へ手を伸ばすことなく、あなたは霜に覆われた石段を引き返す。背後で共に戦った残影たちは温かい火の粉となり、静かにあなたの肩へ降り積もった。',
    endingBellTitle: '結末二 · 鐘の内へ',
    endingBellBtn: '鐘の内へ',
    endingBellDesc: '新たな振り子となり、後に続く者たちの残響を永遠に守る。',
    endingBellReqNormal: '（決戦時に残影 2 体以上、または物語断片 12 以上で解放）',
    endingBellReqStrict: '（厳格モード：物語断片 30 すべて＆決戦時残影 3 体以上で解放）',
    endingBellEpilogue:
      '青銅の裂け目から漏れる光へ足を踏み入れると、幾千もの六秒が重なり合う無時間の空洞が広がっていた。あなたの輪郭は新たな鐘の振り子となり、深淵で孤軍奮闘する者へ響きを届け続ける。',
    endingTogetherTitle: '真結末 · ともに響く',
    endingTogetherBtn: 'ともに響く',
    endingTogetherDesc: '過去のすべての自分と共鳴し、深淵の凍てつく霜を溶かす。',
    endingTogetherReqNormal: '（無名モード制覇、または断片 20 以上＆決戦時残影 3 体以上）',
    endingTogetherReqStrict: '（厳格モード：無名モード制覇＋断片30＋残影3＋実績40）',
    endingTogetherEpilogue:
      '最後の鐘声が鳴り響く瞬間、あなたは鏡像を斬るのではなく、すべての残影とともに鐘壁の裂け目を押し留めた。無名の鐘は初めて澄み渡る和音を奏で、凍てついた鐘楼へ温かな炉火が満ち溢れた。',
  },
};

export function getUiStrings(locale?: LocaleCode): UiStringTable {
  if (locale && locale in UI_STRINGS) {
    return UI_STRINGS[locale];
  }
  return UI_STRINGS['zh-TW'];
}

// === 領域詞彙四語對照（角色、兵器、元素、階層、首領試煉）===
const CHAR_LABELS: Record<LocaleCode, Record<CharacterId, { name: string; role: string }>> = {
  'zh-TW': {
    keeper: { name: '守燼者', role: '均衡近戰・領域強化' },
    weaver: { name: '織影者', role: '高機動・引爆爆發' },
    bellringer: { name: '鳴鐘人', role: '中距控場・護盾支撐' },
    faceless: { name: '無面者', role: '形態複製・殘影獵殺' },
  },
  'zh-CN': {
    keeper: { name: '守烬者', role: '均衡近战・领域强化' },
    weaver: { name: '织影者', role: '高机动・引爆爆发' },
    bellringer: { name: '鸣钟人', role: '中距控场・护盾支撑' },
    faceless: { name: '无面者', role: '形态复制・残影猎杀' },
  },
  en: {
    keeper: { name: 'Ember Keeper', role: 'Balanced Melee · Domain Buff' },
    weaver: { name: 'Shadow Weaver', role: 'High Mobility · Echo Burst' },
    bellringer: { name: 'Bellringer', role: 'Mid-Range Control · Shields' },
    faceless: { name: 'The Faceless', role: 'Mimicry · Seeking Echoes' },
  },
  ja: {
    keeper: { name: '守燼者', role: '均衡近接・領域強化' },
    weaver: { name: '織影者', role: '高機動・起爆バースト' },
    bellringer: { name: '鳴鐘人', role: '中距離制圧・護盾支援' },
    faceless: { name: '無面者', role: '形態模倣・追尾残影' },
  },
};

const WEAPON_LABELS: Record<LocaleCode, Record<WeaponId, { name: string; style: string }>> = {
  'zh-TW': {
    heavy_blade: { name: '斷火巨刃', style: '高爆發・破防重斬' },
    twin_blades: { name: '影縫雙刃', style: '極速連段・高魂火累積' },
    spear: { name: '銅鐘長槍', style: '中距穿透・安全控場' },
  },
  'zh-CN': {
    heavy_blade: { name: '断火巨刃', style: '高爆发・破防重斩' },
    twin_blades: { name: '影缝双刃', style: '极速连段・高魂火累积' },
    spear: { name: '铜钟长枪', style: '中距穿透・安全控场' },
  },
  en: {
    heavy_blade: { name: 'Cinder Greatsword', style: 'Heavy Cleave · Poise Break' },
    twin_blades: { name: 'Shadow Twinblades', style: 'Rapid Combo · Soulfire Gen' },
    spear: { name: 'Bronze Bell Spear', style: 'Piercing Reach · Safe Spacing' },
  },
  ja: {
    heavy_blade: { name: '断火の大剣', style: '高火力・体勢崩し' },
    twin_blades: { name: '影縫の双刃', style: '高速連撃・魂火回収' },
    spear: { name: '銅鐘の長槍', style: '中距離貫通・安定制圧' },
  },
};

const ELEMENT_LABELS: Record<LocaleCode, Record<ElementType, string>> = {
  'zh-TW': { ember: '燼火', frost: '寒霜', void: '影蝕' },
  'zh-CN': { ember: '烬火', frost: '寒霜', void: '影蚀' },
  en: { ember: 'Ember', frost: 'Frost', void: 'Void' },
  ja: { ember: '燼火', frost: '寒霜', void: '影蝕' },
};

const LAYER_NAMES: Record<LocaleCode, Record<LayerId, string>> = {
  'zh-TW': { 1: '第一層・餘燼市集', 2: '第二層・霜鎖迴廊', 3: '第三層・虛空之喉' },
  'zh-CN': { 1: '第一层・余烬市集', 2: '第二层・霜锁回廊', 3: '第三层・虚空之喉' },
  en: { 1: 'Layer I · Ember Bazaar', 2: 'Layer II · Frostlock Cloister', 3: 'Layer III · Maw of the Void' },
  ja: { 1: '第一層・余燼の市場', 2: '第二層・霜鎖の回廊', 3: '第三層・虚空の咽喉' },
};

const BOSS_TRIAL_LABELS: Record<LocaleCode, Record<'B1' | 'B2' | 'B3', string>> = {
  'zh-TW': { B1: '首領試煉・灰燼巨像', B2: '首領試煉・寒鐘守衛', B3: '首領試煉・無名之鐘' },
  'zh-CN': { B1: '首领试炼・灰烬巨像', B2: '首领试炼・寒钟守卫', B3: '首领试炼・无名之钟' },
  en: { B1: 'Boss Trial · Ember Colossus', B2: 'Boss Trial · Frostbell Sentinel', B3: 'Boss Trial · Nameless Bell' },
  ja: { B1: 'ボス試練・灰燼の巨像', B2: 'ボス試練・寒鐘の守衛', B3: 'ボス試練・無名の鐘' },
};

const RARITY_LABELS: Record<LocaleCode, Record<Rarity, string>> = {
  'zh-TW': { white: '普通', blue: '稀有', purple: '史詩', gold: '傳說', cursed: '詛咒' },
  'zh-CN': { white: '普通', blue: '稀有', purple: '史诗', gold: '传说', cursed: '诅咒' },
  en: { white: 'Common', blue: 'Rare', purple: 'Epic', gold: 'Legend', cursed: 'Cursed' },
  ja: { white: '通常', blue: '希少', purple: '叙事詩', gold: '伝説', cursed: '呪印' },
};

export function getLocalizedCharacter(id: CharacterId, locale?: LocaleCode) {
  const loc = locale && locale in CHAR_LABELS ? locale : 'zh-TW';
  return CHAR_LABELS[loc][id];
}

export function getLocalizedWeapon(id: WeaponId, locale?: LocaleCode) {
  const loc = locale && locale in WEAPON_LABELS ? locale : 'zh-TW';
  return WEAPON_LABELS[loc][id];
}

export function getLocalizedElement(el: ElementType, locale?: LocaleCode): string {
  const loc = locale && locale in ELEMENT_LABELS ? locale : 'zh-TW';
  return ELEMENT_LABELS[loc][el];
}

export function getLocalizedLayerName(layer: LayerId, locale?: LocaleCode): string {
  const loc = locale && locale in LAYER_NAMES ? locale : 'zh-TW';
  return LAYER_NAMES[loc][layer];
}

export function getLocalizedBossTrialLabel(
  roomId: 'B1' | 'B2' | 'B3' | null,
  locale?: LocaleCode,
): string | null {
  if (!roomId) return null;
  const loc = locale && locale in BOSS_TRIAL_LABELS ? locale : 'zh-TW';
  return BOSS_TRIAL_LABELS[loc][roomId];
}

export function getLocalizedRarity(rarity: Rarity, locale?: LocaleCode): string {
  const loc = locale && locale in RARITY_LABELS ? locale : 'zh-TW';
  return RARITY_LABELS[loc][rarity];
}

const SKILL_NAMES: Record<LocaleCode, Record<string, string>> = {
  'zh-TW': {
    keeper_s1: '燼火斬',
    keeper_s2: '守燼壁壘',
    keeper_ult: '灰燼領域',
    keeper_passive: '守燼之誓',
    weaver_s1: '影步',
    weaver_s2: '影刃連斬',
    weaver_ult: '萬影歸一',
    weaver_passive: '影之契約',
    bell_s1: '鐘鳴',
    bell_s2: '殘響砲台',
    bell_ult: '終末鐘聲',
    bell_passive: '鐘之共鳴',
    faceless_s1: '面具',
    faceless_s2: '剝面',
    faceless_ult: '眾生相',
    faceless_passive: '無面',
  },
  'zh-CN': {
    keeper_s1: '烬火斩',
    keeper_s2: '守烬壁垒',
    keeper_ult: '灰烬领域',
    keeper_passive: '守烬之誓',
    weaver_s1: '影步',
    weaver_s2: '影刃连斩',
    weaver_ult: '万影归一',
    weaver_passive: '影之契约',
    bell_s1: '钟鸣',
    bell_s2: '残响炮台',
    bell_ult: '终末钟声',
    bell_passive: '钟之共鸣',
    faceless_s1: '面具',
    faceless_s2: '剥面',
    faceless_ult: '众生相',
    faceless_passive: '无面',
  },
  en: {
    keeper_s1: 'Cinder Arc',
    keeper_s2: 'Ember Bastion',
    keeper_ult: 'Ash Domain',
    keeper_passive: 'Keeper Oath',
    weaver_s1: 'Shadowstep',
    weaver_s2: 'Umbral Flurry',
    weaver_ult: 'Convergence',
    weaver_passive: 'Shadow Pact',
    bell_s1: 'Bell Toll',
    bell_s2: 'Echo Turret',
    bell_ult: 'Final Knell',
    bell_passive: 'Bell Chime',
    faceless_s1: 'Stolen Mask',
    faceless_s2: 'Flay Mask',
    faceless_ult: 'Myriad Faces',
    faceless_passive: 'Faceless',
  },
  ja: {
    keeper_s1: '燼火斬',
    keeper_s2: '守燼の壁',
    keeper_ult: '灰燼領域',
    keeper_passive: '守燼の誓い',
    weaver_s1: '影歩',
    weaver_s2: '影刃連斬',
    weaver_ult: '万影帰一',
    weaver_passive: '影の契約',
    bell_s1: '鐘鳴',
    bell_s2: '残響砲台',
    bell_ult: '終末の鐘',
    bell_passive: '鐘の共鳴',
    faceless_s1: '仮面奪取',
    faceless_s2: '仮面剥離',
    faceless_ult: '衆生相',
    faceless_passive: '無面',
  },
};

export function getLocalizedSkillName(
  skillId: string,
  fallback: string,
  locale?: LocaleCode,
): string {
  const loc = locale && locale in SKILL_NAMES ? locale : 'zh-TW';
  return SKILL_NAMES[loc][skillId] ?? fallback;
}

const ROOM_BADGE_LABELS: Record<
  LocaleCode,
  {
    combat: Record<LayerId, string>;
    elite: string;
    boss: Record<LayerId, string>;
    shop: string;
    rest: string;
    event: string;
  }
> = {
  'zh-TW': {
    combat: { 1: '餘燼戰區', 2: '冰晶戰區', 3: '虛空裂隙' },
    elite: '菁英獵殺令',
    boss: { 1: '爐心王座', 2: '霜鎖鐘塔', 3: '無名蝕界' },
    shop: '老灰爐邊市集',
    rest: '餘燼營火庇護所',
    event: '深淵異象祭壇',
  },
  'zh-CN': {
    combat: { 1: '余烬战区', 2: '冰晶战区', 3: '虚空裂隙' },
    elite: '精英猎杀令',
    boss: { 1: '炉心王座', 2: '霜锁钟塔', 3: '无名蚀界' },
    shop: '老灰炉边市集',
    rest: '余烬营火庇护所',
    event: '深渊异象祭坛',
  },
  en: {
    combat: { 1: 'Ember Arena', 2: 'Glacial Arena', 3: 'Void Rift' },
    elite: 'Elite Bounty',
    boss: { 1: 'Forge Throne', 2: 'Frost Belfry', 3: 'Nameless Eclipse' },
    shop: 'Ash Hearth Bazaar',
    rest: 'Ember Campfire',
    event: 'Abyssal Altar',
  },
  ja: {
    combat: { 1: '余燼戦区', 2: '氷晶戦区', 3: '虚空の裂け目' },
    elite: '精鋭討伐令',
    boss: { 1: '炉心の玉座', 2: '霜鎖の鐘楼', 3: '無名の蝕界' },
    shop: '老灰の露店市場',
    rest: '余燼の焚き火',
    event: '深淵の異象祭壇',
  },
};

export function getLocalizedRoomBadge(
  roomType: RoomType,
  layer: LayerId,
  locale?: LocaleCode,
): string {
  const loc = locale && locale in ROOM_BADGE_LABELS ? locale : 'zh-TW';
  const table = ROOM_BADGE_LABELS[loc];
  if (roomType === 'combat') return table.combat[layer];
  if (roomType === 'boss') return table.boss[layer];
  return table[roomType];
}

export function formatLayerShort(layer: LayerId, locale?: LocaleCode): string {
  switch (locale) {
    case 'zh-CN':
      return `层 ${layer}`;
    case 'en':
      return `Layer ${layer}`;
    case 'ja':
      return `第 ${layer} 層`;
    default:
      return `層 ${layer}`;
  }
}

export function formatMapProgress(step: number, total: number, locale?: LocaleCode): string {
  switch (locale) {
    case 'zh-CN':
      return `第 ${step}/${total} 站`;
    case 'en':
      return `Node ${step}/${total}`;
    case 'ja':
      return `第 ${step}/${total} 区画`;
    default:
      return `第 ${step}/${total} 站`;
  }
}
