import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { CodexAndTalentsModal } from './components/CodexAndTalentsModal';
import { DailyLeaderboardModal } from './components/DailyLeaderboardModal';
import { GameHUD } from './components/GameHUD';
import {
  DeathSettlementModal,
  EndingChoiceModal,
  PauseModal,
  SettingsModal,
  type DeathSummarySnapshot,
} from './components/GameModals';
import { MobileControls } from './components/MobileControls';
import {
  BuildSummaryModal,
  EventModal,
  NodeMapModal,
  RelicDraftModal,
  RestModal,
  ShopModal,
} from './components/RunOverlays';
import { StoryCutsceneModal } from './components/StoryCutsceneModal';
import { TitleScreen } from './components/TitleScreen';
import { TutorialCompleteModal, TutorialHudTracker } from './components/TutorialOverlay';
import { CHARACTERS } from './game/data/characters';
import { ACHIEVEMENTS, EVENTS, LORE_FRAGMENTS, TALENT_MAP } from './game/data/progression';
import { RELIC_MAP } from './game/data/relics';
import { ROOM_MAP } from './game/data/rooms';
import type { StoryChapter } from './game/data/story';
import { ScrollIcon, TrophyIcon } from './components/Icons';
import { EmberEchoEngine, type EngineCallbacks } from './game/engine/GameEngine';
import { formatMapProgress, getLocaleMeta, getLocalizedBossTrialLabel, getUiStrings } from './game/i18n';
import {
  buildShopInventory,
  clearRunSave,
  createRng,
  generateLayerMap,
  getDailyChallengeSeed,
  loadMetaSave,
  loadRunSave,
  persistMetaSave,
  persistRunSave,
  recordLeaderboardRun,
  rollRelic,
  rollWeaponAffix,
} from './game/rules';
import { TUTORIAL_FIRST_CLEAR_ASH } from './game/tutorial';
import type {
  ActiveOverlay,
  CharacterId,
  ElementType,
  EquippedWeapon,
  EventChoice,
  GameScreenState,
  HudSnapshot,
  LayerId,
  MetaSaveData,
  Rarity,
  RoomDefinition,
  RunMapNode,
  RunSaveData,
  SettingsData,
  ShopItem,
  TalentNode,
  WeaponId,
} from './game/types';

function upgradeRarityTier(tier: Rarity): Rarity {
  if (tier === 'white') return 'blue';
  if (tier === 'blue') return 'purple';
  if (tier === 'purple') return 'gold';
  return 'gold';
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EmberEchoEngine | null>(null);

  const [meta, setMeta] = useState<MetaSaveData>(() => loadMetaSave());
  const metaRef = useRef(meta);
  metaRef.current = meta;

  const dailyInfo = useMemo(() => getDailyChallengeSeed(), []);

  // Loadout selection state
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>('keeper');
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId>('heavy_blade');
  const [selectedElement, setSelectedElement] = useState<ElementType>('ember');
  const [startingLayer, setStartingLayer] = useState<LayerId>(1);
  const [bossTrialRoomId, setBossTrialRoomId] = useState<'B1' | 'B2' | 'B3' | null>(null);
  const [namelessMode, setNamelessMode] = useState(false);
  const [dailyMode, setDailyMode] = useState(false);

  // Mobile / Touch responsive control state
  const [touchMode, setTouchMode] = useState<'auto' | 'on' | 'off'>('auto');
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 1024 || window.matchMedia('(pointer: coarse)').matches
      : false,
  );
  useEffect(() => {
    const checkViewport = () => {
      setIsMobileViewport(
        window.innerWidth < 1024 || window.matchMedia('(pointer: coarse)').matches,
      );
    };
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);
  const touchControlsActive =
    touchMode === 'on' ? true : touchMode === 'off' ? false : isMobileViewport;

  // Screen & overlay state
  const [screenState, setScreenState] = useState<GameScreenState>('title');
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [isTutorialSession, setIsTutorialSession] = useState(false);
  const [tutorialCompleteOpen, setTutorialCompleteOpen] = useState(false);
  const [tutorialFirstClearAwarded, setTutorialFirstClearAwarded] = useState(false);
  const [toast, setToast] = useState<{ kind?: 'info' | 'achievement' | 'lore'; title: string; subtitle: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Active run progression state (all 3 layers pre-generated so Full Expedition Map always works!)
  const runSeedRef = useRef<number>(Date.now());
  const rngRef = useRef<() => number>(Math.random);
  const [allLayerMaps, setAllLayerMaps] = useState<Record<LayerId, RunMapNode[]>>(() => {
    const baseSeed = 20261130;
    return {
      1: generateLayerMap(1, baseSeed),
      2: generateLayerMap(2, baseSeed),
      3: generateLayerMap(3, baseSeed),
    };
  });
  const [layerNodes, setLayerNodes] = useState<RunMapNode[]>(() => allLayerMaps[1]);
  const [currentNodeId, setCurrentNodeId] = useState<string>('');
  const [relicDraftCandidates, setRelicDraftCandidates] = useState<string[]>([]);
  const [relicDraftSource, setRelicDraftSource] = useState<'combat' | 'elite' | 'boss'>('combat');
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [eventResolvedMsg, setEventResolvedMsg] = useState<string | null>(null);
  const [restUsed, setRestUsed] = useState(false);
  const [restFeedback, setRestFeedback] = useState<string | null>(null);
  const [deathSummary, setDeathSummary] = useState<DeathSummarySnapshot | null>(null);
  const [victoryInfo, setVictoryInfo] = useState<{
    activeEchoCount: number;
    runTimeSec: number;
  } | null>(null);

  // Mid-run auto-save & Story Cutscene state
  const [savedRun, setSavedRun] = useState<RunSaveData | null>(() => loadRunSave());
  const [storyChapterId, setStoryChapterId] = useState<StoryChapter['id']>('intro');
  const [storyAllowSelect, setStoryAllowSelect] = useState<boolean>(true);
  const storyAfterActionRef = useRef<(() => void) | null>(null);
  const allLayerMapsRef = useRef(allLayerMaps);
  allLayerMapsRef.current = allLayerMaps;
  const currentNodeIdRef = useRef(currentNodeId);
  currentNodeIdRef.current = currentNodeId;

  const showToast = useCallback((title: string, subtitle: string, kind: 'info' | 'achievement' | 'lore' = 'info') => {
    setToast({ kind, title, subtitle });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), kind === 'achievement' ? 4200 : 3200);
  }, []);

  const updateMeta = useCallback((updater: (prev: MetaSaveData) => MetaSaveData) => {
    setMeta((prev) => {
      const next = updater(prev);
      persistMetaSave(next);
      return next;
    });
  }, []);

  const unlockAchievementById = useCallback(
    (achId: string) => {
      if (metaRef.current.unlockedAchievements.includes(achId)) return;
      const def = ACHIEVEMENTS.find((a) => a.id === achId);
      if (!def) return;
      updateMeta((prev) => {
        if (prev.unlockedAchievements.includes(achId)) return prev;
        return {
          ...prev,
          unlockedAchievements: [...prev.unlockedAchievements, achId],
        };
      });
      showToast(def.name, def.condition, 'achievement');
    },
    [showToast, updateMeta],
  );

  const unlockLoreById = useCallback(
    (loreId: string) => {
      if (metaRef.current.unlockedLore.includes(loreId)) return;
      const def = LORE_FRAGMENTS.find((l) => l.id === loreId);
      if (!def) return;
      updateMeta((prev) => {
        if (prev.unlockedLore.includes(loreId)) return prev;
        const nextLore = [...prev.unlockedLore, loreId];
        const nextChars =
          nextLore.length >= 15 && !prev.unlockedCharacters.includes('faceless')
            ? ([...prev.unlockedCharacters, 'faceless'] as CharacterId[])
            : prev.unlockedCharacters;
        return {
          ...prev,
          unlockedLore: nextLore,
          unlockedCharacters: nextChars,
        };
      });
      showToast(def.title, def.summary, 'lore');
    },
    [showToast, updateMeta],
  );

  const evaluateStatAchievements = useCallback(
    (nextMeta: MetaSaveData) => {
      const newlyUnlocked: string[] = [];
      for (const ach of ACHIEVEMENTS) {
        if (nextMeta.unlockedAchievements.includes(ach.id)) continue;
        let val = 0;
        switch (ach.statKey) {
          case 'totalKills':
            val = nextMeta.stats.totalKills;
            break;
          case 'totalDeaths':
            val = nextMeta.stats.totalDeaths;
            break;
          case 'totalEchoesSpawned':
            val = nextMeta.stats.totalEchoesSpawned;
            break;
          case 'totalEchoesDetonated':
            val = nextMeta.stats.totalEchoesDetonated;
            break;
          case 'clearsLayer1':
            val = nextMeta.stats.clearsLayer1;
            break;
          case 'clearsLayer2':
            val = nextMeta.stats.clearsLayer2;
            break;
          case 'clearsLayer3':
            val = nextMeta.stats.clearsLayer3;
            break;
          case 'selfClonesDefeated':
            val = nextMeta.stats.selfClonesDefeated;
            break;
          case 'collectedRelics':
            val = nextMeta.collectedRelics.length;
            break;
          case 'discoveredEnemies':
            val = nextMeta.discoveredEnemies.length;
            break;
          case 'unlockedLore':
            val = nextMeta.unlockedLore.length;
            break;
          case 'unlockedTalents':
            val = nextMeta.unlockedTalents.length;
            break;
          case 'shopDialogueCount':
            val = nextMeta.shopDialogueCount;
            break;
          default:
            continue;
        }
        if (val >= ach.targetValue) newlyUnlocked.push(ach.id);
      }
      if (newlyUnlocked.length > 0) {
        const firstDef = ACHIEVEMENTS.find((a) => a.id === newlyUnlocked[0]);
        updateMeta((prev) => ({
          ...prev,
          unlockedAchievements: Array.from(new Set([...prev.unlockedAchievements, ...newlyUnlocked])),
        }));
        if (firstDef) showToast(firstDef.name, firstDef.condition, 'achievement');
      }
    },
    [showToast, updateMeta],
  );

  const saveCurrentRunSnapshot = useCallback(
    (nodeIdOverride?: string, mapsOverride?: Record<LayerId, RunMapNode[]>) => {
      const engine = engineRef.current;
      if (!engine) return;
      const nodeId = nodeIdOverride ?? currentNodeIdRef.current;
      const maps = mapsOverride ?? allLayerMapsRef.current;
      if (!nodeId) return;
      const exported = engine.exportRunState();
      const payload: RunSaveData = {
        savedAtIso: new Date().toISOString(),
        ...exported,
        currentNodeId: nodeId,
        allLayerMaps: maps,
        runSeed: runSeedRef.current,
      };
      persistRunSave(payload);
      setSavedRun(payload);
    },
    [],
  );

  const openStoryCutscene = useCallback(
    (chapterId: StoryChapter['id'], allowSelect: boolean, onAfter?: () => void) => {
      setStoryChapterId(chapterId);
      setStoryAllowSelect(allowSelect);
      storyAfterActionRef.current = onAfter ?? null;
      if (engineRef.current && screenState === 'playing') {
        engineRef.current.setScreenState('playing', true);
      }
      setOverlay('story_cutscene');
    },
    [screenState],
  );

  // Enter a specific map node room
  const enterNodeRoom = useCallback(
    (node: RunMapNode) => {
      const room = ROOM_MAP[node.roomId];
      if (!room || !engineRef.current) return;
      setCurrentNodeId(node.nodeId);
      currentNodeIdRef.current = node.nodeId;
      setEventResolvedMsg(null);
      setShopFeedback(null);
      setRestUsed(false);
      setRestFeedback(null);
      setOverlay('none');

      if (room.type === 'shop') {
        const stats = engineRef.current.getCurrentStats();
        const items = buildShopInventory(
          room.layer,
          engineRef.current.getCurrentRelics(),
          stats.shopDiscount,
          rngRef.current,
        );
        setShopItems(items);
      }

      engineRef.current.loadRoom(room);
      engineRef.current.setScreenState('playing', false);
      setScreenState('playing');
      saveCurrentRunSnapshot(node.nodeId);

      // Canonical Act III R3-08 Void Campfire truth dialogue (GDD v1.4 §2.4)
      if (room.id === 'R3-08') {
        setStoryChapterId('act3_campfire');
        setStoryAllowSelect(false);
        storyAfterActionRef.current = () => {
          setOverlay('none');
          engineRef.current?.setScreenState('playing', false);
        };
        engineRef.current.setScreenState('playing', true);
        setOverlay('story_cutscene');
      }
    },
    [saveCurrentRunSnapshot],
  );

  // Start a fresh run (supports standard exploration, daily seed, Boss Trial, or optional ?room= test target)
  const startNewRun = useCallback(
    (forceDaily?: boolean, overrideRoomId?: string) => {
      const engine = engineRef.current;
      if (!engine) return;

      const useDaily = forceDaily === true ? true : dailyMode;
      if (forceDaily === true && !dailyMode) {
        setDailyMode(true);
        setBossTrialRoomId(null);
      }

      const charId: CharacterId = useDaily ? dailyInfo.characterId : selectedCharacter;
      const overrideRoom = overrideRoomId ? ROOM_MAP[overrideRoomId] : null;
      const trialRoom = !useDaily && !overrideRoom && bossTrialRoomId ? ROOM_MAP[bossTrialRoomId] : null;
      const explicitRoom = overrideRoom ?? trialRoom;
      const layer: LayerId = useDaily ? 1 : explicitRoom ? explicitRoom.layer : startingLayer;
      const seed = useDaily ? dailyInfo.seed : Date.now() ^ Math.floor(Math.random() * 999999);
      runSeedRef.current = seed;
      rngRef.current = createRng(seed);

      const maps: Record<LayerId, RunMapNode[]> = {
        1: generateLayerMap(1, seed),
        2: generateLayerMap(2, seed),
        3: generateLayerMap(3, seed),
      };
      const nodes = maps[layer];
      const startNode = explicitRoom
        ? nodes.find((n) => n.roomId === explicitRoom.id) ?? nodes[0]
        : nodes[0];
      const startRoom = explicitRoom ?? ROOM_MAP[startNode.roomId];
      if (!startRoom) return;

      setAllLayerMaps(maps);
      allLayerMapsRef.current = maps;
      setLayerNodes(nodes);
      setCurrentNodeId(startNode.nodeId);
      currentNodeIdRef.current = startNode.nodeId;
      setIsTutorialSession(false);
      setTutorialCompleteOpen(false);
      setRelicDraftCandidates([]);
      setOverlay('none');
      setDeathSummary(null);
      setVictoryInfo(null);
      setEventResolvedMsg(null);
      setShopFeedback(null);
      setRestUsed(false);
      setRestFeedback(null);

      const startWeapon: EquippedWeapon = {
        weaponId: useDaily ? CHARACTERS[charId].defaultWeapon : selectedWeapon,
        tier: trialRoom ? 'purple' : layer === 3 ? 'purple' : layer === 2 ? 'blue' : 'white',
        element: selectedElement,
        affixes:
          trialRoom || layer >= 2
            ? [rollWeaponAffix([], rngRef.current), ...(trialRoom ? [rollWeaponAffix([], rngRef.current)] : [])]
            : [],
      };

      const starterRelics: string[] = [];
      if (trialRoom) {
        const r1 = rollRelic(layer, 'elite', starterRelics, rngRef.current);
        if (r1) starterRelics.push(r1);
        const r2 = rollRelic(layer, 'combat', starterRelics, rngRef.current);
        if (r2) starterRelics.push(r2);
      }

      engine.startNewRun({
        characterId: charId,
        weapon: startWeapon,
        unlockedTalents: metaRef.current.unlockedTalents,
        startingRoom: startRoom,
        namelessMode: useDaily ? false : namelessMode,
        dailySeedLabel: useDaily ? dailyInfo.label : null,
        starterRelics,
      });

      if (startRoom.type === 'shop') {
        const stats = engine.getCurrentStats();
        setShopItems(buildShopInventory(startRoom.layer, starterRelics, stats.shopDiscount, rngRef.current));
        if (overrideRoom) {
          engine.syncProgressionMutations({ embersDelta: 180 });
        }
      } else if (overrideRoom && startRoom.type === 'rest') {
        engine.syncProgressionMutations({ hpDelta: -36 });
      }

      setScreenState('playing');
      saveCurrentRunSnapshot(startNode.nodeId, maps);
      updateMeta((prev) => ({
        ...prev,
        hasSeenIntro: true,
        stats: { ...prev.stats, runsPlayed: prev.stats.runsPlayed + 1 },
      }));
    },
    [
      bossTrialRoomId,
      dailyInfo.characterId,
      dailyInfo.label,
      dailyInfo.seed,
      dailyMode,
      namelessMode,
      saveCurrentRunSnapshot,
      selectedCharacter,
      selectedElement,
      selectedWeapon,
      startingLayer,
      updateMeta,
    ],
  );

  // Start the dedicated 6-step Interactive Tutorial Stage (鐘樓演武場)
  const startTutorialStage = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setIsTutorialSession(true);
    setTutorialCompleteOpen(false);
    setTutorialFirstClearAwarded(false);
    setOverlay('none');
    setDeathSummary(null);
    setVictoryInfo(null);
    setRelicDraftCandidates([]);

    const startWeapon: EquippedWeapon = {
      weaponId: selectedWeapon,
      tier: 'white',
      element: selectedElement,
      affixes: [],
    };
    engine.startTutorialStage({
      characterId: selectedCharacter,
      weapon: startWeapon,
      unlockedTalents: metaRef.current.unlockedTalents,
    });
    setScreenState('playing');
  }, [selectedCharacter, selectedElement, selectedWeapon]);

  // Resume Mid-Run Auto-Save
  const handleContinueRun = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || !savedRun) return;
    setIsTutorialSession(false);
    setTutorialCompleteOpen(false);
    const nodes = savedRun.allLayerMaps[savedRun.layer] ?? generateLayerMap(savedRun.layer, savedRun.runSeed);
    const node = nodes.find((n) => n.nodeId === savedRun.currentNodeId) ?? nodes[0];
    const room = ROOM_MAP[node.roomId];
    if (!room) return;

    runSeedRef.current = savedRun.runSeed;
    rngRef.current = createRng(savedRun.runSeed + Math.round(savedRun.runTimeSec * 10));
    setAllLayerMaps(savedRun.allLayerMaps);
    allLayerMapsRef.current = savedRun.allLayerMaps;
    setLayerNodes(nodes);
    setCurrentNodeId(node.nodeId);
    currentNodeIdRef.current = node.nodeId;
    setSelectedCharacter(savedRun.characterId);
    setSelectedWeapon(savedRun.weapon.weaponId);
    setNamelessMode(savedRun.namelessMode);
    setDailyMode(Boolean(savedRun.dailySeedLabel));
    setOverlay('none');
    setDeathSummary(null);
    setVictoryInfo(null);

    engine.restoreRunState({
      characterId: savedRun.characterId,
      weapon: savedRun.weapon,
      unlockedTalents: metaRef.current.unlockedTalents,
      room,
      hp: savedRun.hp,
      soulfire: savedRun.soulfire,
      embers: savedRun.embers,
      relicIds: savedRun.relicIds,
      blueprints: savedRun.blueprints,
      affixStones: savedRun.affixStones,
      revivesLeft: savedRun.revivesLeft,
      namelessMode: savedRun.namelessMode,
      dailySeedLabel: savedRun.dailySeedLabel,
      runTimeSec: savedRun.runTimeSec,
      kills: savedRun.kills,
      deaths: savedRun.deaths,
      echoesUsed: savedRun.echoesUsed,
      echoesDetonated: savedRun.echoesDetonated,
      runBonuses: savedRun.runBonuses,
      savedEchoCount: savedRun.savedEchoCount,
      echoAwakenTimer: savedRun.echoAwakenTimer,
    });

    setScreenState('playing');
    showToast('續寫遠征存檔', `已回到第 ${savedRun.layer} 層「${room.name}」`);
  }, [savedRun, showToast]);

  // Engine callbacks stored in ref so Three.js instance mounts once and stays rock-solid
  const callbacksRef = useRef<EngineCallbacks>({
    onHudUpdate: () => {},
    onRoomCleared: () => {},
    onRequestInteract: () => {},
    onPlayerDeath: () => {},
    onBossDefeated: () => {},
    onEnemyDiscovered: () => {},
    onLoreUnlocked: () => {},
    onAchievementFlag: () => {},
    onEchoMetric: () => {},
  });

  callbacksRef.current = {
    onHudUpdate: (snapshot) => {
      setHud(snapshot);
    },
    onRoomCleared: (room: RoomDefinition, relicCandidates: string[], embersEarned: number) => {
      setLayerNodes((prev) =>
        prev.map((n) => (n.roomId === room.id ? { ...n, cleared: true } : n)),
      );
      setAllLayerMaps((prev) => ({
        ...prev,
        [room.layer]: prev[room.layer].map((n) =>
          n.roomId === room.id ? { ...n, cleared: true } : n,
        ),
      }));
      if (relicCandidates.length > 0 && room.type !== 'boss') {
        const src = room.type === 'elite' ? 'elite' : 'combat';
        setRelicDraftSource(src);
        setRelicDraftCandidates(relicCandidates);
        engineRef.current?.setScreenState('playing', true);
        setOverlay('relic_draft');
        showToast(`房間肅清：${room.name}`, `獲得 ${embersEarned} 餘燼 · 請從三件遺物中擇一銘刻`);
      } else if (embersEarned > 0) {
        showToast(`房間肅清：${room.name}`, `獲得 ${embersEarned} 餘燼，傳送門已開啟`);
      }
      if (room.type === 'elite') {
        unlockLoreById(room.layer === 1 ? 'L04' : room.layer === 2 ? 'L08' : 'L12');
      }
      saveCurrentRunSnapshot();
    },
    onRequestInteract: (kind) => {
      if (!engineRef.current) return;
      if (kind === 'portal') {
        if (engineRef.current.isTutorialActive()) {
          engineRef.current.setScreenState('playing', true);
          setTutorialCompleteOpen(true);
          return;
        }
        engineRef.current.setScreenState('playing', true);
        setOverlay('node_map');
      } else if (kind === 'shop') {
        engineRef.current.setScreenState('playing', true);
        setOverlay('shop');
      } else if (kind === 'event') {
        engineRef.current.setScreenState('playing', true);
        setOverlay('event');
      } else if (kind === 'rest') {
        engineRef.current.setScreenState('playing', true);
        setOverlay('rest');
      }
    },
    onTutorialCompleted: () => {
      const firstClear = !metaRef.current.tutorialCompleted;
      setTutorialFirstClearAwarded(firstClear);
      if (firstClear) {
        updateMeta((prev) => ({
          ...prev,
          tutorialCompleted: true,
          ash: prev.ash + TUTORIAL_FIRST_CLEAR_ASH,
          stats: {
            ...prev.stats,
            totalAshEarned: prev.stats.totalAshEarned + TUTORIAL_FIRST_CLEAR_ASH,
          },
        }));
      }
      engineRef.current?.setScreenState('playing', true);
      setTutorialCompleteOpen(true);
    },
    onPlayerDeath: (summary) => {
      clearRunSave();
      setSavedRun(null);
      setDeathSummary(summary);
      setOverlay('none');
      setScreenState('gameover');
      updateMeta((prev) => {
        const next: MetaSaveData = {
          ...prev,
          ash: prev.ash + summary.ashEarned,
          stats: {
            ...prev.stats,
            totalKills: prev.stats.totalKills + summary.kills,
            totalDeaths: prev.stats.totalDeaths + 1,
            totalAshEarned: prev.stats.totalAshEarned + summary.ashEarned,
          },
        };
        setTimeout(() => evaluateStatAchievements(next), 0);
        return next;
      });
      unlockLoreById('L02');
    },
    onBossDefeated: (layer, activeEchoCount, runTimeSec) => {
      const dailyBonusAsh = layer === 3 && dailyMode ? 200 : 0;
      const earnedAsh = layer * 90 + dailyBonusAsh;
      updateMeta((prev) => {
        const unlockChar: CharacterId | null =
          layer === 1 ? 'weaver' : layer === 2 ? 'bellringer' : 'faceless';
        const nextChars =
          unlockChar && !prev.unlockedCharacters.includes(unlockChar)
            ? ([...prev.unlockedCharacters, unlockChar] as CharacterId[])
            : prev.unlockedCharacters;
        const next: MetaSaveData = {
          ...prev,
          ash: prev.ash + earnedAsh,
          unlockedCharacters: nextChars,
          namelessModeUnlocked: layer === 3 ? true : prev.namelessModeUnlocked,
          stats: {
            ...prev.stats,
            clearsLayer1: prev.stats.clearsLayer1 + (layer === 1 ? 1 : 0),
            clearsLayer2: prev.stats.clearsLayer2 + (layer === 2 ? 1 : 0),
            clearsLayer3: prev.stats.clearsLayer3 + (layer === 3 ? 1 : 0),
            totalAshEarned: prev.stats.totalAshEarned + earnedAsh,
            bestClearTimeSec:
              layer === 3
                ? prev.stats.bestClearTimeSec === null
                  ? Math.round(runTimeSec)
                  : Math.min(prev.stats.bestClearTimeSec, Math.round(runTimeSec))
                : prev.stats.bestClearTimeSec,
          },
        };
        setTimeout(() => evaluateStatAchievements(next), 0);
        return next;
      });

      if (layer === 1) {
        unlockLoreById('L05');
        showToast('首領討伐：灰燼巨像', '獲得 90 灰燼 · 即將踏入層 2「霜鎖迴廊」');
        openStoryCutscene('act1_clear', false, () => {
          const nextNodes = allLayerMapsRef.current[2] ?? generateLayerMap(2, runSeedRef.current);
          setLayerNodes(nextNodes);
          enterNodeRoom(nextNodes[0]);
        });
      } else if (layer === 2) {
        unlockLoreById('L09');
        showToast('首領討伐：寒鐘守衛', '獲得 180 灰燼 · 即將踏入層 3「虛空之喉」');
        openStoryCutscene('act2_clear', false, () => {
          const nextNodes = allLayerMapsRef.current[3] ?? generateLayerMap(3, runSeedRef.current);
          setLayerNodes(nextNodes);
          enterNodeRoom(nextNodes[0]);
        });
      } else {
        clearRunSave();
        setSavedRun(null);
        unlockLoreById('L15');
        const exported = engineRef.current?.exportRunState();
        if (exported) {
          const charName = CHARACTERS[exported.characterId]?.name ?? '行者';
          const baseEntry = {
            playerName: `${charName}（你）`,
            characterId: exported.characterId,
            clearTimeSec: Math.max(1, Math.round(runTimeSec)),
            damageTaken: Math.max(0, Math.round((exported.deaths || 0) * 100)),
            echoesDetonated: exported.echoesDetonated,
            kills: exported.kills,
            layerReached: 3 as LayerId,
            seedLabel: exported.dailySeedLabel ?? '深淵通關',
          };
          recordLeaderboardRun({ ...baseEntry, category: 'speedrun' });
          if (exported.dailySeedLabel) {
            recordLeaderboardRun({ ...baseEntry, category: 'daily' });
          }
          if (exported.echoesDetonated >= 6) {
            recordLeaderboardRun({ ...baseEntry, category: 'echo_master' });
          }
          if (exported.deaths === 0) {
            recordLeaderboardRun({ ...baseEntry, category: 'no_hit' });
          }
        }
        setVictoryInfo({ activeEchoCount, runTimeSec });
        setScreenState('victory');
        engineRef.current?.setScreenState('victory', true);
        openStoryCutscene('act3_bell_climax', false, () => {
          setOverlay('ending_choice');
        });
      }
    },
    onEnemyDiscovered: (enemyId) => {
      if (metaRef.current.discoveredEnemies.includes(enemyId)) return;
      updateMeta((prev) => {
        if (prev.discoveredEnemies.includes(enemyId)) return prev;
        const next = {
          ...prev,
          discoveredEnemies: [...prev.discoveredEnemies, enemyId],
        };
        setTimeout(() => evaluateStatAchievements(next), 0);
        return next;
      });
    },
    onLoreUnlocked: (loreId) => {
      unlockLoreById(loreId);
    },
    onAchievementFlag: (flag) => {
      const id = flag.replace(/^flag_/, '');
      unlockAchievementById(id);
    },
    onEchoMetric: (kind) => {
      updateMeta((prev) => {
        const next: MetaSaveData = {
          ...prev,
          stats: {
            ...prev.stats,
            totalEchoesSpawned: prev.stats.totalEchoesSpawned + (kind === 'spawn' ? 1 : 0),
            totalEchoesDetonated: prev.stats.totalEchoesDetonated + (kind === 'detonate' ? 1 : 0),
            selfClonesDefeated: prev.stats.selfClonesDefeated + (kind === 'clone_kill' ? 1 : 0),
          },
        };
        setTimeout(() => evaluateStatAchievements(next), 0);
        return next;
      });
    },
  };

  // Mount Three.js engine ONCE
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const proxyCallbacks: EngineCallbacks = {
      onHudUpdate: (s) => callbacksRef.current.onHudUpdate(s),
      onRoomCleared: (r, rel, em) => callbacksRef.current.onRoomCleared(r, rel, em),
      onRequestInteract: (k) => callbacksRef.current.onRequestInteract(k),
      onPlayerDeath: (sum) => callbacksRef.current.onPlayerDeath(sum),
      onBossDefeated: (ly, ec, t) => callbacksRef.current.onBossDefeated(ly, ec, t),
      onEnemyDiscovered: (id) => callbacksRef.current.onEnemyDiscovered(id),
      onLoreUnlocked: (id) => callbacksRef.current.onLoreUnlocked(id),
      onAchievementFlag: (f) => callbacksRef.current.onAchievementFlag(f),
      onEchoMetric: (k) => callbacksRef.current.onEchoMetric(k),
      onTutorialCompleted: () => callbacksRef.current.onTutorialCompleted?.(),
    };

    const engine = new EmberEchoEngine(mountEl, proxyCallbacks, metaRef.current.settings);
    engineRef.current = engine;

    // Support ?autostart=1 (& optional ?tutorial=1 or ?room=R1-05) for instant smoke & tutorial testing
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      if (params.get('tutorial') === '1') {
        window.setTimeout(() => {
          startTutorialStage();
        }, 120);
      } else {
        const targetRoom = params.get('room') ?? undefined;
        window.setTimeout(() => {
          startNewRun(false, targetRoom);
        }, 120);
      }
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync document.body.dataset.state for testability
  useEffect(() => {
    const stateAttr =
      screenState === 'victory'
        ? 'gameover'
        : screenState === 'playing' && overlay !== 'none'
          ? 'paused'
          : screenState;
    document.body.dataset.state = stateAttr;
  }, [screenState, overlay]);

  // Global keyboard shortcuts (Title Enter/Space, Pause Esc/P, Mute M, Build B)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (screenState === 'title' && overlay === 'none') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startNewRun();
        }
        return;
      }

      if (e.code === 'KeyM') {
        updateMeta((prev) => {
          const nextSettings: SettingsData = {
            ...prev.settings,
            muted: !prev.settings.muted,
          };
          engineRef.current?.updateSettings(nextSettings);
          return { ...prev, settings: nextSettings };
        });
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (overlay !== 'none' && screenState === 'playing') {
          setOverlay('none');
          engineRef.current?.setScreenState('playing', false);
          return;
        }
        if (overlay !== 'none' && screenState === 'title') {
          setOverlay('none');
          return;
        }
        if (screenState === 'playing') {
          setScreenState('paused');
          engineRef.current?.setScreenState('paused', true);
        } else if (screenState === 'paused') {
          setScreenState('playing');
          engineRef.current?.setScreenState('playing', false);
        }
        return;
      }

      if (e.code === 'KeyB' && screenState === 'playing') {
        if (overlay === 'build_summary' || overlay === 'node_map') {
          setOverlay('none');
          engineRef.current?.setScreenState('playing', false);
        } else if (overlay === 'none') {
          setOverlay('build_summary');
          engineRef.current?.setScreenState('playing', true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlay, screenState, startNewRun, updateMeta]);

  // Settings updater
  const handleUpdateSettings = useCallback(
    (nextSettings: SettingsData) => {
      engineRef.current?.updateSettings(nextSettings);
      updateMeta((prev) => ({ ...prev, settings: nextSettings }));
    },
    [updateMeta],
  );

  const handleToggleMute = useCallback(() => {
    handleUpdateSettings({
      ...metaRef.current.settings,
      muted: !metaRef.current.settings.muted,
    });
  }, [handleUpdateSettings]);

  // Talent Tree unlock & reset
  const handleUnlockTalent = useCallback(
    (node: TalentNode) => {
      if (metaRef.current.unlockedTalents.includes(node.id)) return;
      if (metaRef.current.ash < node.cost) return;
      updateMeta((prev) => {
        const next: MetaSaveData = {
          ...prev,
          ash: prev.ash - node.cost,
          unlockedTalents: [...prev.unlockedTalents, node.id],
        };
        setTimeout(() => evaluateStatAchievements(next), 0);
        return next;
      });
      engineRef.current?.audio.playUiClick();
    },
    [evaluateStatAchievements, updateMeta],
  );

  const handleResetTalents = useCallback(() => {
    updateMeta((prev) => {
      let refund = 0;
      for (const tid of prev.unlockedTalents) {
        refund += TALENT_MAP[tid]?.cost ?? 0;
      }
      return {
        ...prev,
        ash: prev.ash + refund,
        unlockedTalents: [],
      };
    });
    showToast('天賦已重置', '全數灰燼已退還至儲備');
  }, [showToast, updateMeta]);

  // Shop handlers
  const handleTalkToOldAsh = useCallback(() => {
    updateMeta((prev) => {
      const count = prev.shopDialogueCount + 1;
      const next = { ...prev, shopDialogueCount: count };
      if (count >= 10) {
        setTimeout(() => {
          unlockLoreById('V04');
          unlockAchievementById('AC29');
        }, 0);
      }
      return next;
    });
    engineRef.current?.audio.playUiClick();
  }, [unlockAchievementById, unlockLoreById, updateMeta]);

  const handleBuyShopItem = useCallback(
    (item: ShopItem) => {
      const engine = engineRef.current;
      if (!engine || item.purchased) return;
      if (engine.getCurrentEmbers() < item.price) return;

      const curRelics = engine.getCurrentRelics();
      const curWeapon = engine.getCurrentWeapon();

      if (item.kind === 'relic' && item.relicId) {
        const nextRelics = [...curRelics, item.relicId];
        engine.syncProgressionMutations({
          relicIds: nextRelics,
          embersDelta: -item.price,
        });
        setShopFeedback(`已購入遺物「${item.name}」！`);
        updateMeta((prev) => ({
          ...prev,
          collectedRelics: prev.collectedRelics.includes(item.relicId!)
            ? prev.collectedRelics
            : [...prev.collectedRelics, item.relicId!],
        }));
      } else if (item.kind === 'heal') {
        engine.syncProgressionMutations({
          hpPctHeal: 0.35,
          embersDelta: -item.price,
        });
        setShopFeedback('飲下餘燼藥劑，已回復 35% 生命值。');
      } else if (item.kind === 'reforge') {
        const newAffix = rollWeaponAffix(
          curWeapon.affixes.map((a) => a.id),
          rngRef.current,
        );
        const nextAffixes = [...curWeapon.affixes.slice(-2), newAffix];
        engine.syncProgressionMutations({
          weapon: { ...curWeapon, affixes: nextAffixes },
          embersDelta: -item.price,
        });
        setShopFeedback(`重鑄完成！獲得新詞條「${newAffix.name} +${newAffix.value}${newAffix.unit === 'flat' ? '' : newAffix.unit}」。`);
      } else if (item.kind === 'remove_relic' && curRelics.length > 0) {
        const removedId = curRelics[curRelics.length - 1];
        engine.syncProgressionMutations({
          relicIds: curRelics.slice(0, -1),
          embersDelta: -item.price,
        });
        setShopFeedback(`已剝離遺物「${RELIC_MAP[removedId]?.name ?? removedId}」。`);
      } else if (item.kind === 'frost_weapon') {
        const newAffix = rollWeaponAffix(
          curWeapon.affixes.map((a) => a.id),
          rngRef.current,
        );
        engine.syncProgressionMutations({
          weapon: {
            ...curWeapon,
            tier: 'purple',
            element: 'frost',
            affixes: [...curWeapon.affixes.slice(-2), newAffix],
          },
          embersDelta: -item.price,
        });
        setShopFeedback(`武器已淬鍊為寒霜史詩品質，附帶「${newAffix.name}」！`);
      } else if (item.kind === 'revive') {
        engine.syncProgressionMutations({
          revivesDelta: 1,
          embersDelta: -item.price,
        });
        setShopFeedback('已締結回聲復生契印（免死次數 +1）。');
      }

      setShopItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, purchased: true } : it)),
      );
      engine.audio.playUiClick();
    },
    [updateMeta],
  );

  // Rest Campfire handler
  const handleRestAction = useCallback(
    (action: 'heal' | 'upgrade_weapon' | 'meditate') => {
      const engine = engineRef.current;
      if (!engine || restUsed) return;
      if (action === 'heal') {
        engine.syncProgressionMutations({ hpPctHeal: 0.4 });
        setRestFeedback('圍爐療傷完成，生命值已回復 40%。');
      } else if (action === 'upgrade_weapon') {
        const curW = engine.getCurrentWeapon();
        const nextTier = upgradeRarityTier(curW.tier);
        const newAffix = rollWeaponAffix(
          curW.affixes.map((a) => a.id),
          rngRef.current,
        );
        engine.syncProgressionMutations({
          weapon: {
            ...curW,
            tier: nextTier,
            affixes: [...curW.affixes.slice(-2), newAffix],
          },
        });
        setRestFeedback(`兵器已鍛造晉升，並銘刻新詞條「${newAffix.name}」！`);
      } else {
        engine.syncProgressionMutations({
          fullSoulfire: true,
          resetCooldowns: true,
          runBonusesDelta: { maxHpDelta: 12, echoDamagePct: 8 },
          hpDelta: 12,
        });
        setRestFeedback('聆聽遠方鐘鳴：魂火全滿、冷卻重置，生命上限 +12 且殘影傷害 +8%。');
      }
      setRestUsed(true);
      engine.audio.playBellToll();
    },
    [restUsed],
  );

  // Event Choice handler (All 9 Events / all effectTypes)
  const handleEventChoice = useCallback(
    (choice: EventChoice) => {
      const engine = engineRef.current;
      if (!engine) return;
      const curRelics = engine.getCurrentRelics();
      const curWeapon = engine.getCurrentWeapon();
      const curLayer: LayerId = hud?.layer ?? 1;
      const curEmbers = engine.getCurrentEmbers();
      const stats = engine.getCurrentStats();

      const grantRelic = (source: 'combat' | 'elite' | 'boss' | 'shop' | 'cursed', forced?: Rarity) => {
        const rid = rollRelic(curLayer, source, curRelics, rngRef.current, forced);
        if (!rid) return null;
        engine.syncProgressionMutations({ relicIds: [...curRelics, rid] });
        updateMeta((prev) => ({
          ...prev,
          collectedRelics: prev.collectedRelics.includes(rid)
            ? prev.collectedRelics
            : [...prev.collectedRelics, rid],
        }));
        return RELIC_MAP[rid];
      };

      switch (choice.effectType) {
        case 'hp_for_purple_relic': {
          const hpCost = Math.round(stats.maxHp * 0.2);
          engine.syncProgressionMutations({ hpDelta: -hpCost });
          const r = grantRelic('elite', 'purple');
          setEventResolvedMsg(`割捨了 ${hpCost} 點生命，獲得史詩遺物「${r?.name ?? '無'}」！`);
          break;
        }
        case 'embers_for_reforge': {
          if (curEmbers < 50) {
            setEventResolvedMsg('餘燼不足 50，祭壇火苗悄然熄滅。');
            break;
          }
          const af = rollWeaponAffix(curWeapon.affixes.map((a) => a.id), rngRef.current);
          engine.syncProgressionMutations({
            embersDelta: -50,
            weapon: { ...curWeapon, affixes: [...curWeapon.affixes.slice(-2), af] },
          });
          setEventResolvedMsg(`消耗 50 餘燼重鑄武器，銘刻新詞條「${af.name}」！`);
          break;
        }
        case 'gain_embers': {
          const amt = choice.amount ?? 60;
          engine.syncProgressionMutations({ embersDelta: amt });
          setEventResolvedMsg(`從殘骸中收集了 ${amt} 餘燼。`);
          break;
        }
        case 'blueprint_forge': {
          const nextTier = upgradeRarityTier(curWeapon.tier);
          const af = rollWeaponAffix(curWeapon.affixes.map((a) => a.id), rngRef.current);
          engine.syncProgressionMutations({
            blueprintsDelta: 1,
            weapon: { ...curWeapon, tier: nextTier, affixes: [...curWeapon.affixes.slice(-2), af] },
          });
          setEventResolvedMsg(`依藍圖完成鍛造，兵器品質提升並附加「${af.name}」！`);
          break;
        }
        case 'melt_relic': {
          if (curRelics.length === 0) {
            engine.syncProgressionMutations({ embersDelta: 45 });
            setEventResolvedMsg('身上尚無遺物可熔鑄，但自爐底拾獲 45 餘燼。');
          } else {
            const removed = curRelics[curRelics.length - 1];
            engine.syncProgressionMutations({
              relicIds: curRelics.slice(0, -1),
              embersDelta: 110,
            });
            setEventResolvedMsg(`熔鑄了「${RELIC_MAP[removed]?.name ?? removed}」，換得 110 餘燼。`);
          }
          break;
        }
        case 'embers_add_affix': {
          if (curEmbers < 40) {
            setEventResolvedMsg('餘燼不足 40，無法驅動鍛造爐。');
            break;
          }
          const af = rollWeaponAffix(curWeapon.affixes.map((a) => a.id), rngRef.current);
          engine.syncProgressionMutations({
            embersDelta: -40,
            weapon: { ...curWeapon, affixes: [...curWeapon.affixes.slice(-2), af] },
          });
          setEventResolvedMsg(`消耗 40 餘燼，兵器獲得「${af.name}」詞條！`);
          break;
        }
        case 'echo_cap_for_hp': {
          engine.syncProgressionMutations({
            runBonusesDelta: { maxEchoesDelta: -1, maxHpDelta: 30 },
            hpDelta: 30,
          });
          setEventResolvedMsg('凝結一道回聲為血肉：殘影上限 -1，最大生命永久 +30！');
          break;
        }
        case 'hp_for_echo_dmg': {
          const cost = Math.round(stats.maxHp * 0.25);
          engine.syncProgressionMutations({
            hpDelta: -cost,
            runBonusesDelta: { echoDamagePct: 18 },
          });
          setEventResolvedMsg(`失去 ${cost} 生命，本局殘影傷害永久 +18%！`);
          break;
        }
        case 'embers_ambush': {
          engine.syncProgressionMutations({
            embersDelta: 120,
            spawnAmbushEnemyId: 'ember_hound',
            spawnAmbushCount: 3,
          });
          setEventResolvedMsg('你奪走了 120 餘燼，驚動了潛伏在暗處的餘燼獵犬！');
          break;
        }
        case 'void_relic_minus_hp': {
          engine.syncProgressionMutations({ runBonusesDelta: { maxHpDelta: -15 } });
          const r = grantRelic('cursed');
          setEventResolvedMsg(`生命上限 -15，從虛空深處取得詛咒遺物「${r?.name ?? '無'}」！`);
          break;
        }
        case 'gain_affix_stone': {
          const af = rollWeaponAffix(curWeapon.affixes.map((a) => a.id), rngRef.current);
          engine.syncProgressionMutations({
            affixStonesDelta: 1,
            weapon: { ...curWeapon, affixes: [...curWeapon.affixes.slice(-2), af] },
          });
          setEventResolvedMsg(`拾獲回聲詞條石並立即嵌合，武器獲得「${af.name}」！`);
          break;
        }
        case 'scavenge_random': {
          if (rngRef.current() < 0.65) {
            const r = grantRelic('combat');
            setEventResolvedMsg(`從冰封殘骸中發現遺物「${r?.name ?? '無'}」！`);
          } else {
            engine.syncProgressionMutations({ embersDelta: 95 });
            setEventResolvedMsg('尋獲一袋冰封的餘燼（+95 餘燼）。');
          }
          break;
        }
        case 'relic_ambush': {
          const r = grantRelic('elite', 'purple');
          engine.syncProgressionMutations({
            spawnAmbushEnemyId: 'frost_wraith',
            spawnAmbushCount: 3,
          });
          setEventResolvedMsg(`取得「${r?.name ?? '遺物'}」，但寒霜怨靈隨即自牆壁浮現！`);
          break;
        }
        case 'sacrifice_weapon_purple': {
          const r = grantRelic('boss', 'purple');
          const af = rollWeaponAffix([], rngRef.current);
          engine.syncProgressionMutations({
            weapon: { ...curWeapon, tier: 'blue', affixes: [af] },
          });
          setEventResolvedMsg(`重鑄兵器並收穫史詩遺物「${r?.name ?? '無'}」！`);
          break;
        }
        case 'echo_cap_upgrade_weapon': {
          const nextTier = upgradeRarityTier(curWeapon.tier);
          const af = rollWeaponAffix(curWeapon.affixes.map((a) => a.id), rngRef.current);
          engine.syncProgressionMutations({
            runBonusesDelta: { maxEchoesDelta: -1 },
            weapon: { ...curWeapon, tier: nextTier, affixes: [...curWeapon.affixes.slice(-2), af] },
          });
          setEventResolvedMsg(`以殘影上限 -1 為代價，將兵器晉升至更高品階並獲得「${af.name}」！`);
          break;
        }
        case 'echo_cap2_gold_relic': {
          engine.syncProgressionMutations({ runBonusesDelta: { maxEchoesDelta: -1 } });
          const r = grantRelic('boss', 'gold');
          setEventResolvedMsg(`付出殘影上限 -1，自鏡面換得傳說遺物「${r?.name ?? '無'}」！`);
          break;
        }
        case 'gain_echo_dmg_perm': {
          engine.syncProgressionMutations({ runBonusesDelta: { echoDamagePct: 14 } });
          setEventResolvedMsg('與鏡中殘影達成共鳴：本局殘影傷害永久 +14%！');
          break;
        }
        case 'echo_cap_for_atk': {
          engine.syncProgressionMutations({
            runBonusesDelta: { maxEchoesDelta: -1, atkDamagePct: 24 },
          });
          setEventResolvedMsg('凝縮回聲為純粹戰力：殘影上限 -1，本體攻擊力永久 +24%！');
          break;
        }
        case 'hp_cap_for_soulfire': {
          engine.syncProgressionMutations({
            runBonusesDelta: { maxHpDelta: -18, maxSoulfireDelta: 35 },
            fullSoulfire: true,
          });
          setEventResolvedMsg('以血換火：最大生命 -18，魂火上限 +35 並立即充滿！');
          break;
        }
        case 'embers_for_purple_relic': {
          if (curEmbers < 120) {
            setEventResolvedMsg('餘燼不足 120，契約無法成立。');
            break;
          }
          engine.syncProgressionMutations({ embersDelta: -120 });
          const r = grantRelic('elite', 'purple');
          setEventResolvedMsg(`支付 120 餘燼，取得史詩遺物「${r?.name ?? '無'}」！`);
          break;
        }
        case 'feed_relic_double_embers': {
          if (curRelics.length === 0) {
            engine.syncProgressionMutations({ embersDelta: 80 });
            setEventResolvedMsg('身上無遺物可供投餵，虛空仍賜予 80 餘燼。');
          } else {
            const removed = curRelics[curRelics.length - 1];
            engine.syncProgressionMutations({
              relicIds: curRelics.slice(0, -1),
              embersDelta: Math.max(100, curEmbers),
            });
            setEventResolvedMsg(`獻上「${RELIC_MAP[removed]?.name ?? removed}」，餘燼瞬間倍增！`);
          }
          break;
        }
        case 'feed_all_echoes': {
          engine.syncProgressionMutations({
            runBonusesDelta: { atkDamagePct: 16, echoDamagePct: 12 },
            fullSoulfire: true,
          });
          setEventResolvedMsg('虛空吞噬殘影後回饋純淨回聲：攻擊力 +16%、殘影傷害 +12%！');
          break;
        }
        case 'hp40_gold_relic': {
          const cost = Math.round(stats.maxHp * 0.35);
          engine.syncProgressionMutations({ hpDelta: -cost });
          const r = grantRelic('boss', 'gold');
          setEventResolvedMsg(`割捨 ${cost} 生命，從鐘喉深處換取傳說遺物「${r?.name ?? '無'}」！`);
          break;
        }
        case 'leave':
        default:
          setEventResolvedMsg('你向祭壇微微頷首，轉身踏回前路。');
          break;
      }

      engine.audio.playBellToll();
    },
    [hud?.layer, updateMeta],
  );

  // Active room event definition
  const activeEventDef = useMemo(() => {
    const allEvents = Object.values(EVENTS);
    if (!hud) return allEvents[0];
    const room = ROOM_MAP[hud.roomId];
    if (room?.eventId && EVENTS[room.eventId]) {
      return EVENTS[room.eventId];
    }
    return allEvents.find((e) => e.layer === hud.layer) ?? allEvents[0];
  }, [hud]);

  // 3-Choose-1 Relic Draft handlers
  const handlePickDraftRelic = useCallback(
    (relicId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const cur = engine.getCurrentRelics();
      engine.syncProgressionMutations({ relicIds: [...cur, relicId] });
      const r = RELIC_MAP[relicId];
      if (r) {
        showToast(`銘刻遺物：${r.name}`, r.effectText);
      }
      updateMeta((prev) => {
        const collected = prev.collectedRelics.includes(relicId)
          ? prev.collectedRelics
          : [...prev.collectedRelics, relicId];
        const next = { ...prev, collectedRelics: collected };
        setTimeout(() => evaluateStatAchievements(next), 0);
        return next;
      });
      setRelicDraftCandidates([]);
      setOverlay('none');
      engine.setScreenState('playing', false);
    },
    [evaluateStatAchievements, showToast, updateMeta],
  );

  const handleRerollDraftRelic = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || engine.getCurrentEmbers() < 25) return;
    engine.syncProgressionMutations({ embersDelta: -25 });
    const curLayer: LayerId = hud?.layer ?? 1;
    const excluded = [...engine.getCurrentRelics(), ...relicDraftCandidates];
    const fresh: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = rollRelic(curLayer, relicDraftSource, [...excluded, ...fresh], rngRef.current);
      if (r) fresh.push(r);
    }
    if (fresh.length > 0) setRelicDraftCandidates(fresh);
    engine.audio.playUiClick();
  }, [hud?.layer, relicDraftCandidates, relicDraftSource]);

  const handleSkipDraftRelic = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.syncProgressionMutations({ embersDelta: 35 });
    showToast('放棄遺物', '改領 35 餘燼，傳送門已敞開');
    setRelicDraftCandidates([]);
    setOverlay('none');
    engine.setScreenState('playing', false);
  }, [showToast]);

  const mapProgressText = useMemo(() => {
    const cur = layerNodes.find((n) => n.nodeId === currentNodeId);
    const maxStep = Math.max(1, ...layerNodes.map((n) => n.step));
    return formatMapProgress((cur?.step ?? 0) + 1, maxStep + 1, meta.settings.locale);
  }, [currentNodeId, layerNodes, meta.settings.locale]);

  const bossTrialLabel = getLocalizedBossTrialLabel(bossTrialRoomId, meta.settings.locale);

  // 無障礙字體縮放、HTML 語系與頁面標題同步至根節點，確保全站字體堆疊與 rem 字級精準切換
  useEffect(() => {
    const localeMeta = getLocaleMeta(meta.settings.locale);
    document.documentElement.style.fontSize = `${meta.settings.fontScale}%`;
    document.documentElement.lang = localeMeta.htmlLang;
    document.title = localeMeta.documentTitle;
    return () => {
      document.documentElement.style.fontSize = '100%';
    };
  }, [meta.settings.fontScale, meta.settings.locale]);

  // Accessibility root styling
  const colorblindFilter =
    meta.settings.colorblindMode === 'high_contrast'
      ? 'contrast(1.18) saturate(1.12)'
      : meta.settings.colorblindMode === 'deuteranopia'
        ? 'hue-rotate(-14deg) saturate(1.15)'
        : meta.settings.colorblindMode === 'tritanopia'
          ? 'hue-rotate(16deg) contrast(1.06)'
          : 'none';

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#0a080c] text-[#f3e6d3]"
      style={{
        filter: colorblindFilter,
      }}
    >
      {/* Isolated WebGL Canvas Container (Mounted once, never re-created by React UI updates) */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0 h-full w-full" />

      {/* Non-blocking Toast & Dedicated Achievement/Lore Unlock Banner */}
      {toast && (() => {
        const uiT = getUiStrings(meta.settings.locale);
        const isAch = toast.kind === 'achievement';
        const isLore = toast.kind === 'lore';
        return (
          <div
            data-testid={isAch ? 'achievement-toast' : 'app-toast'}
            className={`pointer-events-none fixed left-1/2 top-56 z-50 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-3 border px-4 py-2.5 shadow-2xl sm:top-20 sm:px-5 ${
              isAch
                ? 'border-[#f5b841] bg-gradient-to-r from-[#1f160d]/96 via-[#16101a]/96 to-[#1f160d]/96 shadow-[0_0_28px_rgba(245,184,65,0.3)]'
                : isLore
                  ? 'border-[#7ce2ff]/75 bg-[#0f1722]/96 shadow-[0_0_22px_rgba(86,194,232,0.22)]'
                  : 'border-[#f5b841]/60 bg-[#140f19]/95 text-center'
            }`}
          >
            {isAch && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#f5b841]/70 bg-[#2b1f10] text-[#ffd978]">
                <TrophyIcon size={18} />
              </div>
            )}
            {isLore && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#56c2e8]/65 bg-[#102433] text-[#8be3ff]">
                <ScrollIcon size={18} />
              </div>
            )}
            <div className={isAch || isLore ? 'text-left' : 'text-center'}>
              {isAch && (
                <div className="font-mono-num text-[10px] font-bold tracking-[0.22em] text-[#f5b841] uppercase">
                  {uiT.achUnlockedEyebrow}
                </div>
              )}
              {isLore && (
                <div className="font-mono-num text-[10px] font-bold tracking-[0.22em] text-[#7ce2ff] uppercase">
                  {uiT.loreUnlockedEyebrow}
                </div>
              )}
              <div className="text-xs font-bold tracking-wider text-[#ffe29e]">{toast.title}</div>
              <div className="mt-0.5 text-[11px] text-[#d4c3ae]">{toast.subtitle}</div>
            </div>
          </div>
        );
      })()}

      {/* Title Screen */}
      {screenState === 'title' && (
        <TitleScreen
          selectedCharacter={dailyMode ? dailyInfo.characterId : selectedCharacter}
          selectedWeapon={selectedWeapon}
          namelessMode={namelessMode}
          dailyMode={dailyMode}
          dailyLabel={dailyInfo.label}
          bossTrialLabel={bossTrialLabel}
          savedRun={savedRun}
          meta={meta}
          onStartGame={() => startNewRun()}
          onStartTutorial={startTutorialStage}
          onContinueRun={handleContinueRun}
          onChangeLocale={(locale) =>
            handleUpdateSettings({
              ...metaRef.current.settings,
              locale,
            })
          }
          onOpenCharacterSelect={() => setOverlay('character_select')}
          onOpenMapPreview={() => setOverlay('node_map')}
          onOpenDailyLeaderboard={() => setOverlay('daily_leaderboard')}
          onOpenStory={() => openStoryCutscene('intro', true)}
          onOpenTalents={() => setOverlay('talents')}
          onOpenCodex={() => setOverlay('codex')}
          onOpenSettings={() => setOverlay('settings')}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active In-Game HUD */}
      {(screenState === 'playing' || screenState === 'paused') && hud && (
        <GameHUD
          hud={hud}
          settings={meta.settings}
          touchControlsActive={touchControlsActive}
          mapProgressText={mapProgressText}
          onToggleTouchControls={() =>
            setTouchMode((prev) => (prev === 'on' ? 'off' : prev === 'off' ? 'on' : isMobileViewport ? 'off' : 'on'))
          }
          onToggleLockOn={() => engineRef.current?.triggerLockOnFromUI()}
          onToggleMute={handleToggleMute}
          onOpenNodeMap={() => {
            if (isTutorialSession) return;
            engineRef.current?.setScreenState('playing', true);
            setOverlay('node_map');
          }}
          onOpenBuild={() => {
            engineRef.current?.setScreenState('playing', true);
            setOverlay('build_summary');
          }}
          onPause={() => {
            setScreenState('paused');
            engineRef.current?.setScreenState('paused', true);
          }}
          onElementSwitch={(el) => engineRef.current?.triggerElementSwitch(el)}
          onTriggerSkill={(slot) => engineRef.current?.triggerSkillFromUI(slot)}
          onTriggerDetonate={() => engineRef.current?.triggerDetonateFromUI()}
          onContextInteract={() => {
            if (!hud) return;
            engineRef.current?.setScreenState('playing', true);
            if (isTutorialSession) {
              if (hud.roomCleared) setTutorialCompleteOpen(true);
              return;
            }
            if (hud.roomType === 'shop') setOverlay('shop');
            else if (hud.roomType === 'event') setOverlay('event');
            else if (hud.roomType === 'rest') setOverlay('rest');
            else if (hud.roomCleared) setOverlay('node_map');
          }}
        />
      )}

      {/* Interactive Tutorial Stage Live Objective Tracker */}
      {screenState === 'playing' && overlay === 'none' && !tutorialCompleteOpen && hud?.tutorialProgress && (
        <TutorialHudTracker
          progress={hud.tutorialProgress}
          settings={meta.settings}
          touchControlsActive={touchControlsActive}
          onStartMainRun={() => startNewRun()}
          onExitTutorial={() => {
            setIsTutorialSession(false);
            setTutorialCompleteOpen(false);
            setOverlay('none');
            setScreenState('title');
            engineRef.current?.setScreenState('title', false);
          }}
        />
      )}

      {/* Tutorial Stage Completion Modal */}
      {tutorialCompleteOpen && (
        <TutorialCompleteModal
          locale={meta.settings.locale}
          firstTimeRewarded={tutorialFirstClearAwarded}
          onStartMainRun={() => startNewRun()}
          onReplay={startTutorialStage}
          onReturnTitle={() => {
            setIsTutorialSession(false);
            setTutorialCompleteOpen(false);
            setOverlay('none');
            setScreenState('title');
            engineRef.current?.setScreenState('title', false);
          }}
        />
      )}

      {/* Mobile Virtual Joystick & Action Arc Controls */}
      {screenState === 'playing' && overlay === 'none' && hud && touchControlsActive && (
        <MobileControls
          hud={hud}
          locale={meta.settings.locale}
          strictGddMode={meta.settings.strictGddMode}
          onMove={(dx, dz) => engineRef.current?.setVirtualMoveInput(dx, dz)}
          onAttackHold={(held) => engineRef.current?.setTouchAttackHeld(held)}
          onHeavyAttack={() => engineRef.current?.triggerHeavyAttackFromUI()}
          onDodge={() => engineRef.current?.triggerDodgeFromUI()}
          onTriggerSkill={(slot) => engineRef.current?.triggerSkillFromUI(slot)}
          onTriggerDetonate={() => engineRef.current?.triggerDetonateFromUI()}
          onContextInteract={() => {
            if (!hud) return;
            engineRef.current?.setScreenState('playing', true);
            if (isTutorialSession) {
              if (hud.roomCleared) setTutorialCompleteOpen(true);
              return;
            }
            if (hud.roomType === 'shop') setOverlay('shop');
            else if (hud.roomType === 'event') setOverlay('event');
            else if (hud.roomType === 'rest') setOverlay('rest');
            else if (hud.roomCleared) setOverlay('node_map');
          }}
          onOpenNodeMap={() => {
            if (isTutorialSession) return;
            engineRef.current?.setScreenState('playing', true);
            setOverlay('node_map');
          }}
        />
      )}

      {/* Character & Mode Selection Modal */}
      {overlay === 'character_select' && (
        <CharacterSelectModal
          locale={meta.settings.locale}
          strictGddMode={meta.settings.strictGddMode}
          unlockedCharacters={meta.unlockedCharacters}
          selectedCharacter={dailyMode ? dailyInfo.characterId : selectedCharacter}
          selectedWeapon={selectedWeapon}
          selectedElement={selectedElement}
          startingLayer={startingLayer}
          bossTrialRoomId={bossTrialRoomId}
          namelessMode={namelessMode}
          namelessModeUnlocked={meta.namelessModeUnlocked}
          dailyMode={dailyMode}
          dailyLabel={dailyInfo.label}
          dailyCharId={dailyInfo.characterId}
          onSelectCharacter={(id) => {
            setSelectedCharacter(id);
            setSelectedWeapon(CHARACTERS[id].defaultWeapon);
            engineRef.current?.previewCharacterOnTitle(id);
          }}
          onSelectWeapon={setSelectedWeapon}
          onSelectElement={setSelectedElement}
          onSelectLayer={setStartingLayer}
          onSelectBossTrial={setBossTrialRoomId}
          onToggleNameless={() => setNamelessMode((v) => !v)}
          onToggleDaily={() => {
            setDailyMode((prev) => {
              const next = !prev;
              if (next) {
                setBossTrialRoomId(null);
                engineRef.current?.previewCharacterOnTitle(dailyInfo.characterId);
              }
              return next;
            });
          }}
          onConfirmStart={() => startNewRun()}
          onClose={() => setOverlay('none')}
        />
      )}

      {/* Full 3-Layer Expedition Map Modal (works in-game AND as preview on Title Screen!) */}
      {overlay === 'node_map' && (
        <NodeMapModal
          layer={hud?.layer ?? startingLayer}
          nodes={layerNodes}
          allLayerMaps={allLayerMaps}
          currentNodeId={currentNodeId}
          canAdvance={Boolean(hud?.roomCleared)}
          isPreviewOnly={screenState === 'title'}
          onSelectNextNode={enterNodeRoom}
          onClose={() => {
            setOverlay('none');
            if (screenState === 'playing') {
              engineRef.current?.setScreenState('playing', false);
            }
          }}
        />
      )}

      {/* 3-Choose-1 Relic Blessing Draft Modal */}
      {overlay === 'relic_draft' && hud && relicDraftCandidates.length > 0 && (
        <RelicDraftModal
          candidateIds={relicDraftCandidates}
          embers={hud.embers}
          rerollCost={25}
          source={relicDraftSource}
          onSelectRelic={handlePickDraftRelic}
          onReroll={handleRerollDraftRelic}
          onSkipForEmbers={handleSkipDraftRelic}
        />
      )}

      {/* Event Room Modal */}
      {overlay === 'event' && (
        <EventModal
          event={activeEventDef}
          resolvedMessage={eventResolvedMsg}
          onChoose={handleEventChoice}
          onClose={() => {
            setOverlay('none');
            engineRef.current?.setScreenState('playing', false);
          }}
        />
      )}

      {/* Shop Modal */}
      {overlay === 'shop' && hud && (
        <ShopModal
          embers={hud.embers}
          items={shopItems}
          dialogueCount={meta.shopDialogueCount}
          feedbackText={shopFeedback}
          onTalkToOldAsh={handleTalkToOldAsh}
          onBuyItem={handleBuyShopItem}
          onClose={() => {
            setOverlay('none');
            engineRef.current?.setScreenState('playing', false);
          }}
        />
      )}

      {/* Rest Campfire Modal */}
      {overlay === 'rest' && hud && (
        <RestModal
          hp={hud.hp}
          maxHp={hud.maxHp}
          weapon={hud.weapon}
          used={restUsed}
          feedbackText={restFeedback}
          onRestAction={handleRestAction}
          onClose={() => {
            setOverlay('none');
            engineRef.current?.setScreenState('playing', false);
          }}
        />
      )}

      {/* Build Summary Modal */}
      {overlay === 'build_summary' && hud && engineRef.current && (
        <BuildSummaryModal
          hud={hud}
          stats={engineRef.current.getCurrentStats()}
          onOpenNodeMap={() => setOverlay('node_map')}
          onClose={() => {
            setOverlay('none');
            engineRef.current?.setScreenState('playing', false);
          }}
        />
      )}

      {/* Talents & Codex Modal */}
      {(overlay === 'talents' || overlay === 'codex') && (
        <CodexAndTalentsModal
          initialMode={overlay === 'talents' ? 'talents' : 'codex'}
          meta={meta}
          onUnlockTalent={handleUnlockTalent}
          onResetTalents={handleResetTalents}
          onOpenStoryTheater={() => openStoryCutscene('intro', true)}
          onClose={() => {
            setOverlay('none');
            if (screenState === 'playing') {
              engineRef.current?.setScreenState('playing', false);
            }
          }}
        />
      )}

      {/* Story Cutscene & Opening Animation Modal (GDD v1.4) */}
      {overlay === 'story_cutscene' && (
        <StoryCutsceneModal
          initialChapterId={storyChapterId}
          allowChapterSelect={storyAllowSelect}
          onFinish={() => {
            const after = storyAfterActionRef.current;
            storyAfterActionRef.current = null;
            if (after) {
              after();
            } else {
              setOverlay('none');
              if (screenState === 'playing') {
                engineRef.current?.setScreenState('playing', false);
              }
            }
          }}
        />
      )}

      {/* Daily Challenge & 4-Category Leaderboard Modal (GDD v1.3 §9–10) */}
      {overlay === 'daily_leaderboard' && (
        <DailyLeaderboardModal
          locale={meta.settings.locale}
          dailyLabel={dailyInfo.label}
          dailySeed={dailyInfo.seed}
          dailyCharId={dailyInfo.characterId}
          onStartDailyChallenge={() => startNewRun(true)}
          onClose={() => setOverlay('none')}
        />
      )}

      {/* Pause Modal */}
      {screenState === 'paused' && overlay === 'none' && (
        <PauseModal
          locale={meta.settings.locale}
          onResume={() => {
            setScreenState('playing');
            engineRef.current?.setScreenState('playing', false);
          }}
          onOpenBuild={() => setOverlay('build_summary')}
          onOpenSettings={() => setOverlay('settings')}
          onRestart={() => (isTutorialSession ? startTutorialStage() : startNewRun())}
          onReturnTitle={() => {
            if (!isTutorialSession) {
              saveCurrentRunSnapshot();
              showToast('已自動儲存遠征進度', '隨時可於主選單點擊「繼續上次遠征」');
            }
            setIsTutorialSession(false);
            setTutorialCompleteOpen(false);
            setOverlay('none');
            setScreenState('title');
            engineRef.current?.setScreenState('title', false);
          }}
        />
      )}

      {/* Settings & Accessibility Modal */}
      {overlay === 'settings' && (
        <SettingsModal
          settings={meta.settings}
          touchMode={touchMode}
          onChangeTouchMode={setTouchMode}
          onUpdate={handleUpdateSettings}
          onClose={() => {
            setOverlay('none');
          }}
        />
      )}

      {/* Death Settlement Modal */}
      {screenState === 'gameover' && deathSummary && overlay === 'none' && (
        <DeathSettlementModal
          locale={meta.settings.locale}
          summary={deathSummary}
          totalAsh={meta.ash}
          onRestart={() => startNewRun()}
          onOpenTalents={() => setOverlay('talents')}
          onReturnTitle={() => {
            setOverlay('none');
            setScreenState('title');
            engineRef.current?.setScreenState('title', false);
          }}
        />
      )}

      {/* Boss 3 Victory & 3 Endings Choice Modal */}
      {screenState === 'victory' && victoryInfo && overlay === 'ending_choice' && (
        <EndingChoiceModal
          locale={meta.settings.locale}
          strictGddMode={meta.settings.strictGddMode}
          unlockedLoreCount={meta.unlockedLore.length}
          activeEchoesAtBossKill={victoryInfo.activeEchoCount}
          namelessMode={namelessMode}
          unlockedAchievementsCount={meta.unlockedAchievements.length}
          runTimeSec={victoryInfo.runTimeSec}
          onFinishEnding={(ending) => {
            if (ending === 'leave') unlockAchievementById('AC10');
            else if (ending === 'enter_bell') unlockAchievementById('AC11');
            else unlockAchievementById('AC12');
          }}
          onRestart={() => startNewRun()}
          onReturnTitle={() => {
            setOverlay('none');
            setScreenState('title');
            engineRef.current?.setScreenState('title', false);
          }}
        />
      )}
    </div>
  );
}
