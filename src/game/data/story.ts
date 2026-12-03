export interface StoryBeat {
  id: string;
  shotLabel: string;
  speaker: string;
  speakerColor: string;
  text: string;
  stageNote: string;
  backdrop: 'dark_bell' | 'ember_ruins' | 'echo_awakening' | 'frost_cloister' | 'void_campfire' | 'nameless_bell';
}

export interface StoryChapter {
  id: 'intro' | 'act1_clear' | 'act2_clear' | 'act3_campfire' | 'act3_bell_climax';
  actLabel: string;
  title: string;
  subtitle: string;
  beats: StoryBeat[];
}

export const STORY_CHAPTERS: Record<StoryChapter['id'], StoryChapter> = {
  intro: {
    id: 'intro',
    actLabel: '序章 · 開場過場動畫',
    title: '第九十九次鳴鐘',
    subtitle: '餘燼市集甦醒與首次回聲覺醒（S01–S07）',
    beats: [
      {
        id: 'S01',
        shotLabel: '分鏡 S01 · 漆黑鐘鳴',
        speaker: '旁白',
        speakerColor: '#f5b841',
        text: '鐘響了九十九次。每一次鐘聲落下，這座城市便再燒一次。',
        stageNote: '深沉的銅鐘自虛空深處蕩開，餘震久久未息。',
        backdrop: 'dark_bell',
      },
      {
        id: 'S02',
        shotLabel: '分鏡 S02 · 燃燒廢墟',
        speaker: '旁白',
        speakerColor: '#e87a35',
        text: '殘破的鐘樓矗立在餘燼漫天的城市中央，火星如倒流的雪片緩緩飄落。',
        stageNote: '遠處市集木棚坍塌，熱浪與鐘聲交織。',
        backdrop: 'ember_ruins',
      },
      {
        id: 'S03',
        shotLabel: '分鏡 S03 · 灰燼甦醒',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「……我又死了？」',
        stageNote: '灰從溫熱的炭屑中撐起身體，左臉的舊日燒傷在火光中隱隱作痛。',
        backdrop: 'ember_ruins',
      },
      {
        id: 'S04',
        shotLabel: '分鏡 S04 · 過去的六秒',
        speaker: '系統紀事',
        speakerColor: '#56c2e8',
        text: '身旁站著一個半透明的青藍剪影——它正一絲不苟地重演著灰臨死前的最後六秒。',
        stageNote: '倒放的鐘聲迴盪，殘影周身浮起細碎火星。',
        backdrop: 'echo_awakening',
      },
      {
        id: 'S05',
        shotLabel: '分鏡 S05 · 回望',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「那是……我？」',
        stageNote: '殘影在消散前緩緩轉過頭，望了灰一眼，化作點點餘燼。',
        backdrop: 'echo_awakening',
      },
      {
        id: 'S06',
        shotLabel: '分鏡 S06 · 鐘的呼喚',
        speaker: '鳴鐘人・鐘',
        speakerColor: '#57d4ad',
        text: '「孩子，來鐘樓找我。別忘了你提燈裡的火。」',
        stageNote: '古老而平靜的嗓音伴隨回聲自高塔傳來。',
        backdrop: 'dark_bell',
      },
      {
        id: 'S07',
        shotLabel: '分鏡 S07 · 踏入循環',
        speaker: '餘燼回響',
        speakerColor: '#f5b841',
        text: '灰提起熄滅的提燈與斷裂巨劍，邁步走入餘燼市集。這一次，或許能走到鐘聲盡頭。',
        stageNote: '主旋律漸強——第一幕「守火」正式展開。',
        backdrop: 'ember_ruins',
      },
    ],
  },
  act1_clear: {
    id: 'act1_clear',
    actLabel: '第一幕終章 · 守火',
    title: '巨像倒下，寒霧湧起',
    subtitle: '熔爐之心崩塌，通往第二層霜鎖迴廊（N1-4～N1-5）',
    beats: [
      {
        id: 'N1-4',
        shotLabel: '劇情節點 N1-4',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「巨像倒了，火還在燒……這是什麼碎片？」',
        stageNote: '灰從熔爐殘骸中拾起半塊微燙的鐘片，眼前閃過高聳冰封鐘樓的幻象。',
        backdrop: 'ember_ruins',
      },
      {
        id: 'N1-5',
        shotLabel: '劇情節點 N1-5',
        speaker: '守燼者・灰',
        speakerColor: '#56c2e8',
        text: '「鐘在叫我。再往下走，就是上一輪被凍死的迴廊了。」',
        stageNote: '灼熱的市集氣息驟然凝結，霜鎖迴廊的冷青大門緩緩開啟。',
        backdrop: 'frost_cloister',
      },
    ],
  },
  act2_clear: {
    id: 'act2_clear',
    actLabel: '第二幕終章 · 尋聲',
    title: '冰鐘碎裂，影的邀約',
    subtitle: '寒鐘守衛隕落，踏入第三層虛空之喉（N2-4～N2-5）',
    beats: [
      {
        id: 'N2-4',
        shotLabel: '劇情節點 N2-4',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「鐘裡封著的女人剪影散了……她究竟是誰？為何她的背影如此熟悉？」',
        stageNote: '巨大的冰鐘化為漫天霜晶，迴廊盡頭裂開一道深紫色的虛空縫隙。',
        backdrop: 'frost_cloister',
      },
      {
        id: 'N2-5',
        shotLabel: '劇情節點 N2-5',
        speaker: '織影者・影',
        speakerColor: '#c07cff',
        text: '「你終於來了，灰。我是你遺落在裂縫裡的殘影——唯一活下來的那一個。」',
        stageNote: '紫色霧氣自虛空深處湧動，通往城市心臟的最後階梯已然顯現。',
        backdrop: 'void_campfire',
      },
    ],
  },
  act3_campfire: {
    id: 'act3_campfire',
    actLabel: '第三幕核心 · 真相揭露',
    title: '虛空營火的對坐',
    subtitle: 'R3-08 虛空營火原著對話劇本（N3-3）',
    beats: [
      {
        id: 'C01',
        shotLabel: '虛空營火 · 01',
        speaker: '織影者・影',
        speakerColor: '#c07cff',
        text: '「你知道鐘是什麼嗎？」',
        stageNote: '無邊虛空的邊緣燃著最後一堆微火，灰與影隔火對坐。',
        backdrop: 'void_campfire',
      },
      {
        id: 'C02',
        shotLabel: '虛空營火 · 02',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「一座鐘。」',
        stageNote: '灰低頭看著手中跳動的微光。',
        backdrop: 'void_campfire',
      },
      {
        id: 'C03',
        shotLabel: '虛空營火 · 03',
        speaker: '織影者・影',
        speakerColor: '#c07cff',
        text: '「不。鐘是這座城市的記憶。每一次循環，鐘就響一次。而你……是鐘的回聲。」',
        stageNote: '遠處虛空傳來極輕的銅鐘低鳴。',
        backdrop: 'void_campfire',
      },
      {
        id: 'C04',
        shotLabel: '虛空營火 · 04',
        speaker: '織影者・影',
        speakerColor: '#c07cff',
        text: '「你是鐘用來回憶自己的工具。你死，鐘就記得；你活，鐘就忘記。你的一千次死亡，就是鐘的一千次回憶。」',
        stageNote: '火星隨影的聲音向上盤旋。',
        backdrop: 'void_campfire',
      },
      {
        id: 'C05',
        shotLabel: '虛空營火 · 05',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「……那你是什麼？」',
        stageNote: '灰抬眼凝視著對面輪廓與自己如出一轍的身影。',
        backdrop: 'void_campfire',
      },
      {
        id: 'C06',
        shotLabel: '虛空營火 · 06',
        speaker: '織影者・影',
        speakerColor: '#c07cff',
        text: '「我是你唯一一個沒有被鐘收回的回聲。我逃出來了——因為我想告訴你，你可以選擇不回去。」',
        stageNote: '營火噼啪作響，沉默持續了三秒。',
        backdrop: 'void_campfire',
      },
      {
        id: 'C07',
        shotLabel: '虛空營火 · 07',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「如果我回去呢？如果我留下呢？」',
        stageNote: '提燈的火焰劇烈搖曳。',
        backdrop: 'void_campfire',
      },
      {
        id: 'C08',
        shotLabel: '虛空營火 · 08',
        speaker: '織影者・影',
        speakerColor: '#c07cff',
        text: '「你走進鐘裡，鐘就會停，城市與我們都會消失；你轉身離開，循環就會繼續，再死一千次。選吧，灰。這次，沒有人替你選。」',
        stageNote: '營火緩緩熄滅，無名鐘室的大門在前方洞開。',
        backdrop: 'nameless_bell',
      },
    ],
  },
  act3_bell_climax: {
    id: 'act3_bell_climax',
    actLabel: '終幕 · 自我審判',
    title: '無名之鐘的回答',
    subtitle: 'B3 擊敗後終極對話（接三結局選擇）',
    beats: [
      {
        id: 'B01',
        shotLabel: '無名鐘室 · 01',
        speaker: '無名之鐘',
        speakerColor: '#f5b841',
        text: '「你終於來見我了。」',
        stageNote: '沒有鐘舌的巨鐘佈滿裂痕，鐘壁映出無數張與行者相同的臉。',
        backdrop: 'nameless_bell',
      },
      {
        id: 'B02',
        shotLabel: '無名鐘室 · 02',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「你是誰？」',
        stageNote: '周圍的虛空開始靜止。',
        backdrop: 'nameless_bell',
      },
      {
        id: 'B03',
        shotLabel: '無名鐘室 · 03',
        speaker: '無名之鐘',
        speakerColor: '#f5b841',
        text: '「我是你。或者說，我是你所有回聲的集合。你每一次死亡、每一次遺忘，我都記得。」',
        stageNote: '萬千青藍殘影在鐘壁周圍靜靜佇立。',
        backdrop: 'nameless_bell',
      },
      {
        id: 'B04',
        shotLabel: '無名鐘室 · 04',
        speaker: '守燼者・灰',
        speakerColor: '#ff9c54',
        text: '「……我可以停下來嗎？那座城市呢？」',
        stageNote: '行者將斷劍垂落身側。',
        backdrop: 'nameless_bell',
      },
      {
        id: 'B05',
        shotLabel: '無名鐘室 · 05',
        speaker: '無名之鐘',
        speakerColor: '#f5b841',
        text: '「城市是我的夢。你停了，夢就醒了。現在，做出你自己的抉擇吧。」',
        stageNote: '裂縫綻放微光，三道命運之門浮現眼前。',
        backdrop: 'nameless_bell',
      },
    ],
  },
};

export const STORY_CHAPTER_LIST: StoryChapter[] = [
  STORY_CHAPTERS.intro,
  STORY_CHAPTERS.act1_clear,
  STORY_CHAPTERS.act2_clear,
  STORY_CHAPTERS.act3_campfire,
  STORY_CHAPTERS.act3_bell_climax,
];
