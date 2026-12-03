import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHARACTERS, WEAPONS } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import { LAYER_THEMES, ROOM_MAP } from '../data/rooms';
import {
  calculateDamage,
  computePlayerStats,
  EchoRecorderBuffer,
  getEffectiveSkillSoulfireCost,
  getElementLabel,
  rollRelic,
  sampleEchoFrameAt,
  type RunPermanentBonuses,
} from '../rules';
import {
  advanceTutorialProgress,
  createInitialTutorialState,
  getTutorialFloatingCopy,
  TUTORIAL_ROOM,
  TUTORIAL_STEPS,
  type TutorialEvent,
  type TutorialProgressState,
  type TutorialStepSpec,
} from '../tutorial';
import type {
  CharacterId,
  ComputedPlayerStats,
  EchoFrame,
  ElementType,
  EnemyDefinition,
  EquippedWeapon,
  GameScreenState,
  HudSnapshot,
  LayerId,
  RoomDefinition,
  SettingsData,
} from '../types';
import { ProceduralAudioEngine } from './audio';
import {
  buildCampfireProp,
  buildCharacterRig,
  buildEnemyRig,
  buildMonumentalBellProp,
  buildObstacleProp,
  buildRoomPortalArch,
  getElementHex,
  type ActorRig,
} from './models';
import { createProceduralTextureBank, type ProceduralTextureBank } from './textures';

// Pre-allocated scratch objects for zero-GC render loop
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _proj = new THREE.Vector3();

interface ObstacleCollider {
  x: number;
  z: number;
  radius: number;
  destructible: boolean;
  hp: number;
  mesh: THREE.Group;
  destroyed: boolean;
}

interface ActiveEcho {
  id: string;
  frames: ReturnType<EchoRecorderBuffer['snapshot']>;
  elapsed: number;
  duration: number;
  element: ElementType;
  rig: ActorRig;
  x: number;
  z: number;
  rotY: number;
  prevX: number;
  prevZ: number;
  echoGaitPhase: number;
  actionAnimTimer: number;
  lastAction: EchoFrame['action'];
  lastStrikeBeatTime: number;
  attackCooldown: number;
  isStolen: boolean;
  stolenTimer: number;
  isHostileClone: boolean;
  hp: number;
  safeTrailTimer: number;
}

interface ActiveEnemy {
  uid: number;
  def: EnemyDefinition;
  rig: ActorRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  poise: number;
  state: 'patrol' | 'alert' | 'chase' | 'telegraph' | 'attack' | 'recover' | 'stagger' | 'channel_echo' | 'ko';
  stateTimer: number;
  attackCd: number;
  hitFlashTimer: number;
  koTimer: number;
  phase: number;
  burnTimer: number;
  burnDps: number;
  frostStacks: number;
  freezeTimer: number;
  enrageTimer: number;
  targetEchoId: string | null;
  telegraphRing: THREE.Mesh;
  hasAttackToken: boolean;
  patrolAngle: number;
  attackPatternIdx: number;
  flankSign: number;
}

interface Projectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  element: ElementType;
  life: number;
  mesh: THREE.Mesh;
}

interface HazardZone {
  x: number;
  z: number;
  radius: number;
  duration: number;
  maxDuration: number;
  kind: 'lava_safe' | 'bell_shadow' | 'ash_domain' | 'fire_geyser' | 'shockwave';
  damagePerSec: number;
  mesh: THREE.Mesh;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
  gravity: number;
}

interface FloatingTextItem {
  id: number;
  text: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  color: string;
  isCrit: boolean;
  age: number;
  maxAge: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRoomCleared: (room: RoomDefinition, relicCandidates: string[], embersEarned: number) => void;
  onRequestInteract: (kind: 'portal' | 'shop' | 'event' | 'rest') => void;
  onPlayerDeath: (summary: {
    kills: number;
    deaths: number;
    layer: LayerId;
    echoesUsed: number;
    echoesDetonated: number;
    ashEarned: number;
    runTimeSec: number;
  }) => void;
  onBossDefeated: (layer: LayerId, activeEchoCount: number, runTimeSec: number) => void;
  onEnemyDiscovered: (enemyId: string) => void;
  onLoreUnlocked: (loreId: string) => void;
  onAchievementFlag: (flag: string) => void;
  onEchoMetric: (kind: 'spawn' | 'detonate' | 'clone_kill') => void;
  onTutorialCompleted?: () => void;
}

export class EmberEchoEngine {
  private container: HTMLDivElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureBank;
  public audio: ProceduralAudioEngine;
  private isSoftwareGl: boolean;

  private callbacks: EngineCallbacks;
  private settings: SettingsData;

  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private hudEmitAccum = 0;
  private screenState: GameScreenState = 'title';
  private simPaused = false;

  // Lighting
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private accentPointLight: THREE.PointLight;
  private roomGroup = new THREE.Group();
  private entityGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  // Particle Ring Buffer (Zero-GC InstancedMesh)
  private readonly PARTICLE_CAP = 240;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private particleMesh: THREE.InstancedMesh;

  // Player state
  private characterId: CharacterId = 'keeper';
  private weapon: EquippedWeapon = {
    weaponId: 'heavy_blade',
    tier: 'white',
    element: 'ember',
    affixes: [],
  };
  private relicIds: string[] = [];
  private unlockedTalents: string[] = [];
  private runBonuses: RunPermanentBonuses = {
    maxHpDelta: 0,
    maxEchoesDelta: 0,
    echoDamagePct: 0,
    atkDamagePct: 0,
    maxSoulfireDelta: 0,
  };
  private stats: ComputedPlayerStats;

  private playerRig: ActorRig | null = null;
  private playerX = 0;
  private playerZ = 6;
  private playerVx = 0;
  private playerVz = 0;
  private playerRotY = Math.PI;
  private playerHp = 100;
  private playerShield = 0;
  private playerSoulfire = 40;
  private playerEmbers = 0;
  private dodgeCharges = 2;
  private dodgeRechargeTimer = 0;
  private dodgeActiveTimer = 0;
  private dodgeDirX = 0;
  private dodgeDirZ = -1;
  private iframeTimer = 0;
  private attackCooldown = 0;
  private attackAnimTimer = 0;
  private bufferedLightTimer = 0;
  private bufferedHeavyTimer = 0;
  private lastAttackWasHeavy = false;
  private lastAttackCombo = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private comboCount = 0;
  private skill1Cd = 0;
  private skill2Cd = 0;
  private ultCd = 0;
  private blockTimer = 0;
  private ashDomainTimer = 0;
  private gaitPhase = 0;
  private hitFlashPlayer = 0;
  private playerHurtTimer = 0;
  private playerKnockdownTimer = 0;
  private playerSkillAnimTimer = 0;
  private damageFlash = 0;
  private blueprints = 0;
  private affixStones = 0;
  private revivesLeft = 0;
  private namelessMode = false;
  private dailySeedLabel: string | null = null;

  // Run counters
  private runTimeSec = 0;
  private runKills = 0;
  private runDeaths = 0;
  private runEchoesUsed = 0;
  private runEchoesDetonated = 0;
  private elementsUsedInRoom = new Set<ElementType>();
  private tookDamageInRoom = false;

  // Room state
  private currentRoom: RoomDefinition = ROOM_MAP['R1-01'];
  private currentLayer: LayerId = 1;
  private roomHalfW = 14;
  private roomHalfD = 14;
  private waveIndex = 0;
  private roomCleared = true;
  private isTutorialMode = false;
  private tutorialState: TutorialProgressState | null = null;
  private tutorialRespawnTimer = 0;
  private obstacles: ObstacleCollider[] = [];
  private portalMesh: THREE.Group | null = null;
  private sanctuaryMesh: THREE.Group | null = null;
  private titleBellProp: THREE.Group | null = null;
  private titleGhostRig: ActorRig | null = null;
  private lavaFloorMesh: THREE.Mesh | null = null;
  private lavaRisingActive = false;
  private lavaTickAccum = 0;
  private frostBlizzardTimer = 0;

  // === 殘影自動錄影與自動覺醒（v1.8）===
  public static readonly ECHO_RESPAWN_DELAY = 6.0;
  private echoRecorder = new EchoRecorderBuffer(6.0);
  private recordAccum = 0;
  private recordClock = 0;
  private activeEchoes: ActiveEcho[] = [];
  private echoSeq = 0;
  private inResonance = false;
  private echoAwakenTimer = 0;
  private echoAwakenVoiceCd = 0;
  private resonanceVoiceCd = 0;

  private enemies: ActiveEnemy[] = [];
  private enemySeq = 0;
  private projectiles: Projectile[] = [];
  private hazards: HazardZone[] = [];
  private lockedEnemyUid: number | null = null;
  private lastCopiedEnemyId: string | null = null;
  private floatingTexts: FloatingTextItem[] = [];
  private floatingTextSeq = 0;
  private voiceSubtitle: { speaker: string; text: string; timer: number } | null = null;

  // Feel & Camera
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private cameraTrauma = 0;
  private cameraZoomOffset = 0;
  private cameraKickX = 0;
  private cameraKickZ = 0;
  private camPos = new THREE.Vector3(0, 12, 16);
  private camLook = new THREE.Vector3(0, 1.2, 0);
  private titleOrbitAngle = 0.55;

  // Unified Input Hub
  private keysHeld = new Set<string>();
  private keysJustPressed = new Set<string>();
  private mouseNdcX = 0;
  private mouseNdcY = 0;
  private mouseWorldX = 0;
  private mouseWorldZ = 0;
  private mouseLeftDown = false;
  private mouseLeftJustPressed = false;
  private mouseRightJustPressed = false;
  private virtualMoveX = 0;
  private virtualMoveZ = 0;
  private touchAttackHeld = false;
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Slash VFX ring & live 6s Echo path ribbon
  private slashArcMesh: THREE.Mesh;
  private slashArcTimer = 0;
  private echoTrailLine: THREE.Line;
  private echoTrailPositions: Float32Array;

  constructor(
    container: HTMLDivElement,
    callbacks: EngineCallbacks,
    initialSettings: SettingsData,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.settings = { ...initialSettings };

    // Detect software WebGL via GPU renderer string
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.2,
      160,
    );

    // Studio RoomEnvironment reflection on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.textures = createProceduralTextureBank(this.renderer);
    this.audio = new ProceduralAudioEngine();
    this.audio.setMuted(this.settings.muted);
    this.audio.setVolume(this.settings.masterVolume);

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x5c6882, 0x3b1f12, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffa65c, 2.2);
    this.keyLight.position.set(14, 24, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -24;
    this.keyLight.shadow.camera.right = 24;
    this.keyLight.shadow.camera.top = 24;
    this.keyLight.shadow.camera.bottom = -24;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 65;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.accentPointLight = new THREE.PointLight(0xff7728, 3.2, 26, 1.5);
    this.accentPointLight.position.set(0, 4.5, 0);
    this.scene.add(this.accentPointLight);

    this.scene.add(this.roomGroup);
    this.scene.add(this.entityGroup);
    this.scene.add(this.fxGroup);

    // Zero-GC InstancedMesh Particle Pool
    const pGeo = new THREE.OctahedronGeometry(0.14, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.PARTICLE_CAP);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.PARTICLE_CAP; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 0.001,
        life: 0,
        maxLife: 1,
        color: new THREE.Color(0xff9238),
        gravity: 0,
      });
      _m4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _m4);
      this.particleMesh.setColorAt(i, _color.setHex(0xff9238));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.fxGroup.add(this.particleMesh);

    // Slash Arc Visual
    const slashGeo = new THREE.RingGeometry(1.1, 3.0, 20, 1, -Math.PI * 0.45, Math.PI * 0.9);
    slashGeo.rotateX(-Math.PI / 2);
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xff9238,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.slashArcMesh = new THREE.Mesh(slashGeo, slashMat);
    this.slashArcMesh.position.y = 1.05;
    this.fxGroup.add(this.slashArcMesh);

    // Live 6-second Echo Memory Path Ribbon (Zero-GC pre-allocated line)
    this.echoTrailPositions = new Float32Array(180 * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this.echoTrailPositions, 3));
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({
      color: 0x38d6ff,
      transparent: true,
      opacity: 0.72,
      toneMapped: false,
    });
    this.echoTrailLine = new THREE.Line(trailGeo, trailMat);
    this.echoTrailLine.frustumCulled = false;
    this.fxGroup.add(this.echoTrailLine);

    this.stats = computePlayerStats({
      characterId: this.characterId,
      relicIds: [],
      weapon: this.weapon,
      unlockedTalents: [],
      runBonuses: this.runBonuses,
    });

    this.buildTitleSanctuaryScene();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleWindowBlur = (): void => {
    this.keysHeld.clear();
    this.mouseLeftDown = false;
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.touchAttackHeld = false;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.mouseLeftDown = false;
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
      this.touchAttackHeld = false;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.screenState !== 'playing' || this.simPaused) return;
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keysHeld.has(code)) {
      this.keysJustPressed.add(code);
    }
    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouseNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.screenState !== 'playing' || this.simPaused) return;
    this.handlePointerMove(e);
    if (e.button === 0) {
      this.mouseLeftDown = true;
      this.mouseLeftJustPressed = true;
    } else if (e.button === 2) {
      this.mouseRightJustPressed = true;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.button === 0) this.mouseLeftDown = false;
  };

  // === Public API for React Shell ===
  public updateSettings(next: SettingsData): void {
    this.settings = { ...next };
    this.audio.setMuted(next.muted);
    this.audio.setVolume(next.masterVolume);
  }

  public setScreenState(state: GameScreenState, paused = false): void {
    this.screenState = state;
    this.simPaused = paused;
    this.audio.setAmbientPaused(paused || state !== 'playing');
    if (paused || state !== 'playing') {
      this.keysHeld.clear();
      this.keysJustPressed.clear();
      this.mouseLeftDown = false;
      this.virtualMoveX = 0;
      this.virtualMoveZ = 0;
      this.touchAttackHeld = false;
    }
    if (state === 'title') {
      this.buildTitleSanctuaryScene();
    }
  }

  public previewCharacterOnTitle(characterId: CharacterId): void {
    this.characterId = characterId;
    if (this.screenState === 'title') {
      this.buildTitleSanctuaryScene();
    }
  }

  public startNewRun(params: {
    characterId: CharacterId;
    weapon: EquippedWeapon;
    unlockedTalents: string[];
    startingRoom: RoomDefinition;
    namelessMode: boolean;
    dailySeedLabel: string | null;
    starterRelics?: string[];
  }): void {
    this.isTutorialMode = false;
    this.tutorialState = null;
    this.tutorialRespawnTimer = 0;
    this.characterId = params.characterId;
    this.weapon = { ...params.weapon, affixes: [...params.weapon.affixes] };
    this.unlockedTalents = [...params.unlockedTalents];
    this.relicIds = params.starterRelics ? [...params.starterRelics] : [];
    this.runBonuses = {
      maxHpDelta: 0,
      maxEchoesDelta: 0,
      echoDamagePct: 0,
      atkDamagePct: 0,
      maxSoulfireDelta: 0,
    };
    this.namelessMode = params.namelessMode;
    this.dailySeedLabel = params.dailySeedLabel;
    this.recomputeStats(true);

    this.playerHp = this.stats.maxHp;
    this.playerShield = 0;
    this.playerSoulfire = 45;
    this.playerEmbers = 40;
    this.blueprints = 0;
    this.affixStones = 0;
    this.revivesLeft = this.stats.cheatDeathCount;
    this.runTimeSec = 0;
    this.runKills = 0;
    this.runDeaths = 0;
    this.runEchoesUsed = 0;
    this.runEchoesDetonated = 0;
    this.comboCount = 0;

    this.screenState = 'playing';
    this.simPaused = false;
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.mouseLeftDown = false;
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.touchAttackHeld = false;

    this.loadRoom(params.startingRoom);
    this.audio.startAmbientDrone(params.startingRoom.layer);
    this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.select);
    this.emitHud();
  }

  /** 啟動互動式教學關（鐘樓演武場六階段試煉） */
  public startTutorialStage(params: {
    characterId: CharacterId;
    weapon: EquippedWeapon;
    unlockedTalents: string[];
  }): void {
    this.isTutorialMode = true;
    this.tutorialState = createInitialTutorialState();
    this.tutorialRespawnTimer = 0;
    this.characterId = params.characterId;
    this.weapon = { ...params.weapon, affixes: [...params.weapon.affixes] };
    this.unlockedTalents = [...params.unlockedTalents];
    this.relicIds = [];
    this.runBonuses = {
      maxHpDelta: 0,
      maxEchoesDelta: 0,
      echoDamagePct: 0,
      atkDamagePct: 0,
      maxSoulfireDelta: 0,
    };
    this.namelessMode = false;
    this.dailySeedLabel = null;
    this.recomputeStats(true);

    this.playerHp = this.stats.maxHp;
    this.playerShield = 0;
    this.playerSoulfire = 85;
    this.playerEmbers = 0;
    this.blueprints = 0;
    this.affixStones = 0;
    this.revivesLeft = 0;
    this.runTimeSec = 0;
    this.runKills = 0;
    this.runDeaths = 0;
    this.runEchoesUsed = 0;
    this.runEchoesDetonated = 0;
    this.comboCount = 0;
    this.dodgeCharges = 2;
    this.skill1Cd = 0;
    this.skill2Cd = 0;
    this.ultCd = 0;

    this.screenState = 'playing';
    this.simPaused = false;
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.mouseLeftDown = false;
    this.virtualMoveX = 0;
    this.virtualMoveZ = 0;
    this.touchAttackHeld = false;

    this.loadRoom(TUTORIAL_ROOM);
    this.roomCleared = false;
    this.setPortalOpen(false);
    this.audio.startAmbientDrone(1);
    this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.select);
    this.emitHud();
  }

  public isTutorialActive(): boolean {
    return this.isTutorialMode;
  }

  private clearTutorialEnemies(): void {
    for (const en of this.enemies) {
      this.entityGroup.remove(en.rig.root);
      this.fxGroup.remove(en.telegraphRing);
    }
    this.enemies = [];
  }

  private spawnTutorialStepWave(step: TutorialStepSpec): void {
    if (!step.wave) return;
    let spawnCount = 0;
    for (const group of step.wave.enemies) {
      const def = ENEMIES[group.enemyId];
      if (!def) continue;
      for (let i = 0; i < group.count; i++) {
        const spread = (spawnCount - 1) * 3.8;
        const sx = Math.max(-this.roomHalfW + 3.2, Math.min(this.roomHalfW - 3.2, spread));
        const sz = -2.2 - (spawnCount % 2) * 2.4;
        // 教學關敵人血量與攻擊壓低，確保新手專注掌握操作手感
        this.spawnEnemy(def, sx, sz, step.id === 'final_spar' ? 0.78 : 0.65);
        spawnCount++;
      }
    }
  }

  private recordTutorialEvent(event: TutorialEvent): void {
    if (!this.isTutorialMode || !this.tutorialState || this.tutorialState.completed) return;
    const result = advanceTutorialProgress(this.tutorialState, event);
    this.tutorialState = result.state;
    if (!result.stepJustAdvanced) return;

    this.audio.playBellToll(0.55);
    this.burstParticles(this.playerX, 1.3, this.playerZ, 0x56c2e8, 22, 6.5);
    this.playerHp = this.stats.maxHp;
    this.playerSoulfire = Math.max(this.playerSoulfire, 85);
    this.skill1Cd = 0;
    this.skill2Cd = 0;
    this.dodgeCharges = 2;

    const tutCopy = getTutorialFloatingCopy(this.settings.locale);

    if (result.justCompleted) {
      this.clearTutorialEnemies();
      this.roomCleared = true;
      this.setPortalOpen(true);
      this.audio.playBellToll(1.0);
      this.spawnFloatingText(this.playerX, 2.5, this.playerZ, tutCopy.complete, '#f5b841', true);
      this.callbacks.onTutorialCompleted?.();
      this.emitHud();
      return;
    }

    if (result.newStep) {
      this.spawnFloatingText(this.playerX, 2.4, this.playerZ, tutCopy.stepClear, '#7ce2ff', true);
      this.tutorialRespawnTimer = 0;
      // 進入引爆試煉時保留場上剛覺醒的殘影，其餘步驟重置場上教學目標
      if (result.newStep.id !== 'echo_detonate') {
        this.clearTutorialEnemies();
        this.spawnTutorialStepWave(result.newStep);
      } else {
        if (this.enemies.filter((e) => e.state !== 'ko').length === 0) {
          this.spawnTutorialStepWave(result.newStep);
        }
        if (this.activeEchoes.filter((e) => !e.isHostileClone).length === 0) {
          this.spawnEchoFromBuffer(false);
        }
      }
      this.echoAwakenTimer = 0;
      this.emitHud();
    }
  }

  public loadRoom(room: RoomDefinition): void {
    this.currentRoom = room;
    this.currentLayer = room.layer;
    this.waveIndex = 0;
    this.tookDamageInRoom = false;
    this.elementsUsedInRoom.clear();
    this.elementsUsedInRoom.add(this.weapon.element);
    this.lavaRisingActive = false;
    this.frostBlizzardTimer = 0;
    this.lockedEnemyUid = null;

    this.clearDynamicEntities();
    this.buildRoomGeometry(room);

    // Spawn player at south open zone facing north toward arena center
    this.playerX = 0;
    this.playerZ = this.roomHalfD - 3.6;
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerRotY = Math.PI;
    this.playerHurtTimer = 0;
    this.playerKnockdownTimer = 0;
    this.playerSkillAnimTimer = 0;
    this.cameraTrauma = 0;
    this.cameraZoomOffset = 0;
    this.cameraKickX = 0;
    this.cameraKickZ = 0;
    this.echoRecorder.clear();
    this.echoAwakenTimer = 0;
    this.echoAwakenVoiceCd = 0;
    this.resonanceVoiceCd = 0;

    this.spawnPlayerRig();

    // Immediately snap camera behind player on room transition
    this.camPos.set(this.playerX, 11.5, this.playerZ + 11.5);
    this.camLook.set(this.playerX, 1.2, this.playerZ - 2.5);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.audio.startAmbientDrone(room.layer);

    if (this.isTutorialMode) {
      this.roomCleared = false;
      this.setPortalOpen(false);
    } else if (room.type === 'combat' || room.type === 'elite' || room.type === 'boss') {
      this.roomCleared = false;
      this.spawnWave(0);
      if (room.type === 'boss') {
        this.audio.playBellToll(1.0);
        if (room.layer === 3) this.callbacks.onLoreUnlocked('L10');
      }
      if (room.layer === 3 && room.id === 'R3-01') {
        this.callbacks.onLoreUnlocked('L07');
        this.callbacks.onAchievementFlag('flag_AC38');
      }
    } else {
      this.roomCleared = true;
      this.setPortalOpen(true);
    }

    this.renderer.render(this.scene, this.camera);
    this.emitHud();
  }

  public syncProgressionMutations(params: {
    relicIds?: string[];
    weapon?: EquippedWeapon;
    embersDelta?: number;
    hpDelta?: number;
    hpPctHeal?: number;
    runBonusesDelta?: Partial<RunPermanentBonuses>;
    revivesDelta?: number;
    blueprintsDelta?: number;
    affixStonesDelta?: number;
    spawnAmbushEnemyId?: string;
    spawnAmbushCount?: number;
    fullSoulfire?: boolean;
    resetCooldowns?: boolean;
  }): void {
    if (params.relicIds) this.relicIds = [...params.relicIds];
    if (params.weapon) {
      const weaponChanged = params.weapon.weaponId !== this.weapon.weaponId;
      this.weapon = { ...params.weapon, affixes: [...params.weapon.affixes] };
      if (weaponChanged && this.screenState === 'playing') {
        this.spawnPlayerRig();
      }
    }
    if (params.embersDelta) this.playerEmbers = Math.max(0, this.playerEmbers + params.embersDelta);
    if (params.revivesDelta) this.revivesLeft = Math.max(0, this.revivesLeft + params.revivesDelta);
    if (params.blueprintsDelta) this.blueprints = Math.max(0, this.blueprints + params.blueprintsDelta);
    if (params.affixStonesDelta) this.affixStones = Math.max(0, this.affixStones + params.affixStonesDelta);
    if (params.runBonusesDelta) {
      this.runBonuses = {
        maxHpDelta: this.runBonuses.maxHpDelta + (params.runBonusesDelta.maxHpDelta ?? 0),
        maxEchoesDelta: this.runBonuses.maxEchoesDelta + (params.runBonusesDelta.maxEchoesDelta ?? 0),
        echoDamagePct: this.runBonuses.echoDamagePct + (params.runBonusesDelta.echoDamagePct ?? 0),
        atkDamagePct: this.runBonuses.atkDamagePct + (params.runBonusesDelta.atkDamagePct ?? 0),
        maxSoulfireDelta: this.runBonuses.maxSoulfireDelta + (params.runBonusesDelta.maxSoulfireDelta ?? 0),
      };
    }

    this.recomputeStats(false);

    if (params.hpDelta) {
      this.playerHp = Math.max(1, Math.min(this.stats.maxHp, this.playerHp + params.hpDelta));
    }
    if (params.hpPctHeal) {
      this.playerHp = Math.min(this.stats.maxHp, this.playerHp + Math.round(this.stats.maxHp * params.hpPctHeal));
    }
    if (params.fullSoulfire) {
      this.playerSoulfire = this.stats.maxSoulfire;
    }
    if (params.resetCooldowns) {
      this.skill1Cd = 0;
      this.skill2Cd = 0;
      this.ultCd = 0;
    }

    if (params.spawnAmbushEnemyId && params.spawnAmbushCount) {
      const def = ENEMIES[params.spawnAmbushEnemyId];
      if (def) {
        this.roomCleared = false;
        this.setPortalOpen(false);
        for (let i = 0; i < params.spawnAmbushCount; i++) {
          const ang = (i / params.spawnAmbushCount) * Math.PI * 2;
          this.spawnEnemy(def, Math.cos(ang) * 7, Math.sin(ang) * 7 - 2);
        }
      }
    }

    this.emitHud();
  }

  public triggerElementSwitch(el: ElementType): void {
    this.weapon.element = el;
    this.elementsUsedInRoom.add(el);
    if (this.elementsUsedInRoom.size >= 3) {
      this.callbacks.onAchievementFlag('flag_AC24');
      this.callbacks.onAchievementFlag('flag_AC36');
    }
    this.spawnFloatingText(this.playerX, 2.3, this.playerZ, `附魔：${getElementLabel(el)}`, this.elementColorCss(el), false);
    this.audio.playUiClick();
    this.recordTutorialEvent({ type: 'element_switch' });
    this.emitHud();
  }

  public setVirtualMoveInput(dx: number, dz: number): void {
    const len = Math.hypot(dx, dz);
    if (len > 1) {
      this.virtualMoveX = dx / len;
      this.virtualMoveZ = dz / len;
    } else {
      this.virtualMoveX = dx;
      this.virtualMoveZ = dz;
    }
  }

  public setTouchAttackHeld(held: boolean): void {
    this.touchAttackHeld = held;
    if (held && this.screenState === 'playing' && !this.simPaused && this.attackCooldown <= 0) {
      this.aimPlayerBeforeAttack();
      this.performLightAttack();
    }
  }

  public triggerLightAttackFromUI(): void {
    if (this.screenState === 'playing' && !this.simPaused && this.attackCooldown <= 0) {
      this.aimPlayerBeforeAttack();
      this.performLightAttack();
    }
  }

  public triggerHeavyAttackFromUI(): void {
    if (this.screenState === 'playing' && !this.simPaused && this.attackCooldown <= 0) {
      this.aimPlayerBeforeAttack();
      this.performHeavyAttack();
    }
  }

  public triggerDodgeFromUI(): void {
    if (this.screenState === 'playing' && !this.simPaused) this.performDodge();
  }

  public triggerInteractFromUI(): void {
    if (this.screenState === 'playing' && !this.simPaused) this.tryContextInteract();
  }

  public triggerDetonateFromUI(): void {
    if (this.screenState === 'playing' && !this.simPaused) this.detonateAllEchoes();
  }

  public triggerSkillFromUI(slot: 1 | 2 | 3): void {
    if (this.screenState === 'playing' && !this.simPaused) {
      if (slot === 1) this.castSkill1();
      else if (slot === 2) this.castSkill2();
      else this.castUltimate();
    }
  }

  public triggerLockOnFromUI(): void {
    if (this.screenState !== 'playing' || this.simPaused) return;
    const near = this.findNearestEnemy(this.playerX, this.playerZ, 18);
    this.lockedEnemyUid = near && near.uid !== this.lockedEnemyUid ? near.uid : null;
    this.audio.playUiClick();
    this.emitHud();
  }

  public getCurrentEmbers(): number {
    return this.playerEmbers;
  }

  public getCurrentRelics(): string[] {
    return [...this.relicIds];
  }

  public getCurrentWeapon(): EquippedWeapon {
    return { ...this.weapon, affixes: [...this.weapon.affixes] };
  }

  public getCurrentStats(): ComputedPlayerStats {
    return { ...this.stats };
  }

  public exportRunState(): {
    characterId: CharacterId;
    weapon: EquippedWeapon;
    layer: LayerId;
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
    runBonuses: RunPermanentBonuses;
    savedEchoCount: number;
    echoAwakenTimer: number;
  } {
    return {
      characterId: this.characterId,
      weapon: { ...this.weapon, affixes: [...this.weapon.affixes] },
      layer: this.currentLayer,
      hp: Math.round(this.playerHp),
      soulfire: Math.round(this.playerSoulfire),
      embers: this.playerEmbers,
      relicIds: [...this.relicIds],
      blueprints: this.blueprints,
      affixStones: this.affixStones,
      revivesLeft: this.revivesLeft,
      namelessMode: this.namelessMode,
      dailySeedLabel: this.dailySeedLabel,
      runTimeSec: this.runTimeSec,
      kills: this.runKills,
      deaths: this.runDeaths,
      echoesUsed: this.runEchoesUsed,
      echoesDetonated: this.runEchoesDetonated,
      runBonuses: { ...this.runBonuses },
      savedEchoCount: this.activeEchoes.filter((e) => !e.isHostileClone).length,
      echoAwakenTimer: Math.round(this.echoAwakenTimer * 100) / 100,
    };
  }

  public restoreRunState(params: {
    characterId: CharacterId;
    weapon: EquippedWeapon;
    unlockedTalents: string[];
    room: RoomDefinition;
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
    runBonuses: RunPermanentBonuses;
    savedEchoCount?: number;
    echoAwakenTimer?: number;
  }): void {
    this.isTutorialMode = false;
    this.tutorialState = null;
    this.tutorialRespawnTimer = 0;
    this.characterId = params.characterId;
    this.weapon = { ...params.weapon, affixes: [...params.weapon.affixes] };
    this.unlockedTalents = [...params.unlockedTalents];
    this.relicIds = [...params.relicIds];
    this.runBonuses = { ...params.runBonuses };
    this.namelessMode = params.namelessMode;
    this.dailySeedLabel = params.dailySeedLabel;
    this.lastCopiedEnemyId = null;

    this.recomputeStats(false);
    this.playerHp = Math.max(10, Math.min(this.stats.maxHp, params.hp));
    this.playerShield = 0;
    this.playerSoulfire = Math.max(0, Math.min(this.stats.maxSoulfire, params.soulfire));
    this.playerEmbers = params.embers;
    this.blueprints = params.blueprints;
    this.affixStones = params.affixStones;
    this.revivesLeft = params.revivesLeft;
    this.runTimeSec = params.runTimeSec;
    this.runKills = params.kills;
    this.runDeaths = params.deaths;
    this.runEchoesUsed = params.echoesUsed;
    this.runEchoesDetonated = params.echoesDetonated;
    this.dodgeCharges = 2;
    this.skill1Cd = 0;
    this.skill2Cd = 0;
    this.ultCd = 0;
    this.screenState = 'playing';
    this.simPaused = false;

    this.loadRoom(params.room);
    // 讀檔時復原自動覺醒計時與既有場上殘影（僅於未肅清戰鬥房內重現）
    if (typeof params.echoAwakenTimer === 'number' && !this.roomCleared) {
      this.echoAwakenTimer = Math.max(0, Math.min(this.stats.echoAwakenInterval * 0.95, params.echoAwakenTimer));
    }
    if (params.savedEchoCount && params.savedEchoCount > 0 && !this.roomCleared) {
      const toRestore = Math.min(this.stats.maxEchoes, params.savedEchoCount);
      for (let i = 0; i < toRestore; i++) {
        this.spawnEchoFromBuffer(false, (i - (toRestore - 1) * 0.5) * 1.1);
      }
    }
    this.audio.startAmbientDrone(params.room.layer);
    this.emitHud();
  }

  // === Scene Builders ===
  private disposeGroupChildren(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }

  private clearDynamicEntities(): void {
    this.disposeGroupChildren(this.entityGroup);
    this.enemies = [];
    this.activeEchoes = [];
    for (const p of this.projectiles) this.fxGroup.remove(p.mesh);
    this.projectiles = [];
    for (const h of this.hazards) this.fxGroup.remove(h.mesh);
    this.hazards = [];
    this.obstacles = [];
    this.portalMesh = null;
    this.sanctuaryMesh = null;
    this.titleBellProp = null;
    this.titleGhostRig = null;
    this.lavaFloorMesh = null;
    this.floatingTexts = [];
    if (this.echoTrailLine) {
      (this.echoTrailLine.geometry as THREE.BufferGeometry).setDrawRange(0, 0);
    }
  }

  private applyLayerAtmosphere(layer: LayerId): void {
    const theme = LAYER_THEMES[layer];
    this.scene.background = new THREE.Color(theme.skyHex);
    this.scene.fog = new THREE.FogExp2(theme.fogHex, theme.fogDensity);
    this.keyLight.color.setHex(theme.keyLightHex);
    this.hemiLight.color.setHex(theme.hemiSkyHex);
    this.hemiLight.groundColor.setHex(theme.hemiGroundHex);
    this.accentPointLight.color.set(theme.accentHex);
  }

  private buildTitleSanctuaryScene(): void {
    this.clearDynamicEntities();
    this.disposeGroupChildren(this.roomGroup);
    this.applyLayerAtmosphere(1);

    const tex = this.textures.layers[1];
    // Extended sanctuary ground stone plaza
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.floorColor,
      bumpMap: tex.floorBump,
      bumpScale: 0.16,
      roughness: 0.82,
      metalness: 0.12,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(28, 36), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.roomGroup.add(floor);

    // Engraved alchemical ritual floor circle beneath sanctuary bell
    const ritual = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 10.5),
      new THREE.MeshBasicMaterial({
        map: this.textures.ritualCircle,
        color: 0xffa652,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    ritual.rotation.x = -Math.PI / 2;
    ritual.position.set(3.4, 0.025, -1.9);
    this.roomGroup.add(ritual);

    // Monumental Gothic Belfry Archway shifted right so left third stays calm for Title Lockup
    const bell = buildMonumentalBellProp(this.textures.glowDecal);
    bell.position.set(3.6, 0, -2.6);
    bell.rotation.y = -0.36;
    this.roomGroup.add(bell);
    this.titleBellProp = bell;

    // Campfire glowing in foreground-right
    const fire = buildCampfireProp(this.textures.glowDecal);
    fire.position.set(1.6, 0, 2.35);
    this.roomGroup.add(fire);
    this.sanctuaryMesh = fire;

    // Surrounding ancient stone ruins framing the sanctuary
    const pillarCoords = [
      [-6.5, -5.5],
      [9.5, -4.5],
      [10.2, 3.2],
      [-7.2, 4.5],
      [3.5, -10.5],
    ];
    for (const [px, pz] of pillarCoords) {
      const p = buildObstacleProp('pillar', 0xe87a35, this.textures.glowDecal);
      p.position.set(px, 0, pz);
      this.roomGroup.add(p);
    }

    // Selected hero in resting sentinel pose beside campfire + luminous cyan Echo behind them
    const hero = buildCharacterRig(this.characterId, this.textures.contactShadow, false, 'ember', CHARACTERS[this.characterId].defaultWeapon);
    hero.root.position.set(3.0, 0, 1.45);
    hero.root.rotation.y = -0.78;
    this.entityGroup.add(hero.root);
    this.playerRig = hero;

    const ghost = buildCharacterRig(this.characterId, this.textures.contactShadow, true, 'frost', CHARACTERS[this.characterId].defaultWeapon);
    ghost.root.position.set(4.95, 0, -0.15);
    ghost.root.rotation.y = -0.95;
    const resonanceRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.32, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38d6ff,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    resonanceRing.rotation.x = -Math.PI / 2;
    resonanceRing.position.y = 0.04;
    ghost.root.add(resonanceRing);
    this.entityGroup.add(ghost.root);
    this.titleGhostRig = ghost;

    this.accentPointLight.position.set(1.8, 2.6, 2.3);
    this.accentPointLight.intensity = 6.5;
  }

  private buildRoomGeometry(room: RoomDefinition): void {
    this.disposeGroupChildren(this.roomGroup);
    this.applyLayerAtmosphere(room.layer);

    const tex = this.textures.layers[room.layer];
    const theme = LAYER_THEMES[room.layer];
    const accentHex = new THREE.Color(theme.accentHex).getHex();

    this.roomHalfW = room.widthMeters / 2;
    this.roomHalfD = room.depthMeters / 2;

    // Primary Floor Slab
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.floorColor,
      bumpMap: tex.floorBump,
      bumpScale: 0.14,
      roughness: room.layer === 2 ? 0.34 : 0.84,
      metalness: room.layer === 2 ? 0.22 : 0.12,
    });
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(room.widthMeters, 0.8, room.depthMeters),
      floorMat,
    );
    floor.position.y = -0.4;
    floor.receiveShadow = true;
    this.roomGroup.add(floor);

    // Tapered stone underbelly for Layer 3 floating void platforms
    if (room.layer === 3) {
      const underMat = new THREE.MeshStandardMaterial({
        color: 0x160f24,
        roughness: 0.9,
        metalness: 0.15,
      });
      const under = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(this.roomHalfW, this.roomHalfD) * 1.15, 11, 8),
        underMat,
      );
      under.rotation.x = Math.PI;
      under.position.y = -6.2;
      this.roomGroup.add(under);

      // Glowing amethyst perimeter edge trim
      const rimMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
      const rim = new THREE.Mesh(
        new THREE.RingGeometry(Math.min(this.roomHalfW, this.roomHalfD) * 0.96, Math.min(this.roomHalfW, this.roomHalfD) * 1.0, 4),
        rimMat,
      );
      rim.rotation.x = -Math.PI / 2;
      rim.rotation.z = Math.PI / 4;
      rim.position.y = 0.03;
      this.roomGroup.add(rim);
    } else {
      // Perimeter walls for indoor Bazaar / Frostbound Cloister rooms
      const wallMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.wallColor,
        bumpMap: tex.wallBump,
        bumpScale: 0.12,
        roughness: 0.86,
        metalness: 0.12,
      });
      const wallH = 5.4;
      const wallT = 1.0;

      // North wall split around Exit Archway (solid jambs framing doorway)
      const sideSegW = Math.max(2, (room.widthMeters - 5.2) / 2);
      const nLeft = new THREE.Mesh(new THREE.BoxGeometry(sideSegW, wallH, wallT), wallMat);
      nLeft.position.set(-(room.widthMeters / 2 - sideSegW / 2), wallH / 2, -this.roomHalfD - wallT / 2);
      const nRight = new THREE.Mesh(new THREE.BoxGeometry(sideSegW, wallH, wallT), wallMat);
      nRight.position.set(room.widthMeters / 2 - sideSegW / 2, wallH / 2, -this.roomHalfD - wallT / 2);

      const sWall = new THREE.Mesh(new THREE.BoxGeometry(room.widthMeters + 2, 0.36, wallT), wallMat);
      sWall.position.set(0, 0.18, this.roomHalfD + wallT / 2);

      const eWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, room.depthMeters + 2), wallMat);
      eWall.position.set(this.roomHalfW + wallT / 2, wallH / 2, 0);

      const wWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, room.depthMeters + 2), wallMat);
      wWall.position.set(-this.roomHalfW - wallT / 2, wallH / 2, 0);

      this.roomGroup.add(nLeft, nRight, sWall, eWall, wWall);
    }

    // North Exit Portal Archway
    const portal = buildRoomPortalArch(accentHex, this.textures.glowDecal);
    portal.position.set(0, 0, -this.roomHalfD + 0.1);
    this.roomGroup.add(portal);
    this.portalMesh = portal;
    this.setPortalOpen(false);

    // Engraved arena ritual floor medallion
    const arenaRitual = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(room.widthMeters, room.depthMeters) * 0.44, Math.min(room.widthMeters, room.depthMeters) * 0.44),
      new THREE.MeshBasicMaterial({
        map: this.textures.ritualCircle,
        color: accentHex,
        transparent: true,
        opacity: room.type === 'boss' ? 0.48 : 0.28,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    arenaRitual.rotation.x = -Math.PI / 2;
    arenaRitual.position.set(0, 0.022, -0.5);
    this.roomGroup.add(arenaRitual);

    // Hazard visual overlays (offset Y >= 0.02 to prevent Z-fighting)
    if (room.hazard === 'blood_slow') {
      const bloodMat = new THREE.MeshStandardMaterial({
        color: 0x6b1218,
        roughness: 0.18,
        metalness: 0.1,
        transparent: true,
        opacity: 0.68,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(this.roomHalfW * 0.65, this.roomHalfW * 0.96, 32), bloodMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      this.roomGroup.add(ring);
    } else if (room.hazard === 'lava_pit') {
      const lavaMat = new THREE.MeshStandardMaterial({
        color: 0xff5214,
        emissive: 0xff4200,
        emissiveIntensity: 1.8,
        roughness: 0.25,
      });
      const pit = new THREE.Mesh(new THREE.CircleGeometry(3.8, 24), lavaMat);
      pit.rotation.x = -Math.PI / 2;
      pit.position.y = 0.025;
      this.roomGroup.add(pit);
    }

    // Room-specific obstacles & landmarks
    if (room.type === 'rest') {
      const fire = buildCampfireProp(this.textures.glowDecal);
      fire.position.set(0, 0, -1.5);
      this.roomGroup.add(fire);
      this.sanctuaryMesh = fire;
    } else if (room.type === 'shop' || room.type === 'event') {
      const shrine = buildObstacleProp('shrine', accentHex, this.textures.glowDecal);
      shrine.position.set(0, 0, -1.5);
      this.roomGroup.add(shrine);
      this.sanctuaryMesh = shrine;
    } else if (room.obstacleStyle === 'forge') {
      const furnace = buildObstacleProp('furnace', accentHex, this.textures.glowDecal);
      furnace.position.set(0, 0, 0);
      this.roomGroup.add(furnace);
      this.obstacles.push({ x: 0, z: 0, radius: 2.35, destructible: false, hp: 999, mesh: furnace, destroyed: false });

      for (const [cx, cz] of [[-7, -6], [7, -6], [-7, 5], [7, 5]]) {
        const crate = buildObstacleProp('crate', accentHex, this.textures.glowDecal);
        crate.position.set(cx, 0, cz);
        this.roomGroup.add(crate);
        this.obstacles.push({ x: cx, z: cz, radius: 0.95, destructible: true, hp: 25, mesh: crate, destroyed: false });
      }
    } else if (room.obstacleStyle === 'bazaar') {
      // Destructible central stall + flanking crates
      const centerCrate = buildObstacleProp('crate', accentHex, this.textures.glowDecal);
      centerCrate.position.set(0, 0, -1.5);
      centerCrate.scale.set(1.3, 1.0, 1.3);
      this.roomGroup.add(centerCrate);
      this.obstacles.push({ x: 0, z: -1.5, radius: 1.2, destructible: true, hp: 25, mesh: centerCrate, destroyed: false });

      for (const [px, pz] of [[-6.5, -4.5], [6.5, -4.5], [-6.5, 4.5], [6.5, 4.5]]) {
        const p = buildObstacleProp('pillar', accentHex, this.textures.glowDecal);
        p.position.set(px, 0, pz);
        this.roomGroup.add(p);
        this.obstacles.push({ x: px, z: pz, radius: 1.15, destructible: false, hp: 999, mesh: p, destroyed: false });
      }
    } else {
      const propKind = room.layer === 2 ? 'ice_pillar' : 'pillar';
      const dist = Math.min(this.roomHalfW, this.roomHalfD) * 0.52;
      for (const [px, pz] of [[-dist, -dist], [dist, -dist], [-dist, dist], [dist, dist]]) {
        const p = buildObstacleProp(propKind, accentHex, this.textures.glowDecal);
        p.position.set(px, 0, pz);
        this.roomGroup.add(p);
        this.obstacles.push({
          x: px,
          z: pz,
          radius: 1.15,
          destructible: room.layer === 2 && room.type !== 'boss',
          hp: 40,
          mesh: p,
          destroyed: false,
        });
      }
    }

    // Boss 1 P3 rising magma plane (initially hidden under floor)
    if (room.id === 'B1') {
      const lavaGeo = new THREE.PlaneGeometry(room.widthMeters, room.depthMeters);
      lavaGeo.rotateX(-Math.PI / 2);
      const lavaMat = new THREE.MeshStandardMaterial({
        color: 0xff4500,
        emissive: 0xff3b00,
        emissiveIntensity: 1.65,
        transparent: true,
        opacity: 0.78,
        roughness: 0.25,
      });
      this.lavaFloorMesh = new THREE.Mesh(lavaGeo, lavaMat);
      this.lavaFloorMesh.position.y = -0.9;
      this.roomGroup.add(this.lavaFloorMesh);
    }

    this.accentPointLight.position.set(0, 5.5, -1);
    this.accentPointLight.intensity = 3.2;
  }

  private setPortalOpen(open: boolean): void {
    if (!this.portalMesh) return;
    const veil = this.portalMesh.getObjectByName('portal_veil') as THREE.Mesh | undefined;
    if (veil) {
      const mat = veil.material as THREE.MeshStandardMaterial;
      mat.opacity = open ? 0.65 : 0.08;
      mat.emissiveIntensity = open ? 2.4 : 0.2;
    }
  }

  private spawnPlayerRig(): void {
    if (this.playerRig) {
      this.entityGroup.remove(this.playerRig.root);
    }
    this.playerRig = buildCharacterRig(
      this.characterId,
      this.textures.contactShadow,
      false,
      this.weapon.element,
      this.weapon.weaponId,
    );
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerRotY;
    this.entityGroup.add(this.playerRig.root);
  }

  private recomputeStats(resetEchoDuration: boolean): void {
    this.stats = computePlayerStats({
      characterId: this.characterId,
      relicIds: this.relicIds,
      weapon: this.weapon,
      unlockedTalents: this.unlockedTalents,
      runBonuses: this.runBonuses,
      namelessMode: this.namelessMode,
    });
    this.echoRecorder.setMaxDuration(this.stats.echoDuration);
    if (resetEchoDuration) {
      this.playerHp = this.stats.maxHp;
    } else {
      this.playerHp = Math.min(this.playerHp, this.stats.maxHp);
    }
  }

  // === Waves & Enemies ===
  private spawnWave(waveIdx: number): void {
    const wave = this.currentRoom.waves[waveIdx];
    if (!wave) {
      this.onAllWavesCleared();
      return;
    }
    const diffScale = this.namelessMode ? 1.45 : 1.0;

    let spawnCount = 0;
    for (const group of wave.enemies) {
      const def = ENEMIES[group.enemyId];
      if (!def) continue;
      this.callbacks.onEnemyDiscovered(def.id);
      for (let i = 0; i < group.count; i++) {
        const ang = ((spawnCount * 2.399) % (Math.PI * 2));
        const dist = def.tier === 'boss' ? 0 : 6.5 + (spawnCount % 3) * 2.2;
        const sx = def.tier === 'boss' ? 0 : Math.cos(ang) * Math.min(dist, this.roomHalfW - 3);
        const sz = def.tier === 'boss' ? -4.5 : Math.sin(ang) * Math.min(dist, this.roomHalfD - 5) - 3.5;
        this.spawnEnemy(def, sx, sz, diffScale);
        spawnCount++;
      }
    }
  }

  private spawnEnemy(def: EnemyDefinition, x: number, z: number, diffScale = 1.0): void {
    const rig = buildEnemyRig(def, this.textures.contactShadow);
    rig.root.position.set(x, 0, z);
    this.entityGroup.add(rig.root);

    // Telegraph ring decal
    const ringGeo = new THREE.PlaneGeometry(def.attackRange * 1.4, def.attackRange * 1.4);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      map: this.textures.ringDecal,
      color: def.tier === 'boss' ? 0xff3b1f : 0xff6230,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const telegraphRing = new THREE.Mesh(ringGeo, ringMat);
    telegraphRing.position.set(x, 0.04, z);
    this.fxGroup.add(telegraphRing);

    const hp = Math.round(def.hp * diffScale);
    const shield = Math.round(def.shield * diffScale);

    this.enemies.push({
      uid: ++this.enemySeq,
      def,
      rig,
      x,
      z,
      vx: 0,
      vz: 0,
      rotY: 0,
      hp,
      maxHp: hp,
      shield,
      maxShield: shield,
      poise: def.poise,
      state: def.tier === 'minion' && !this.isTutorialMode && Math.hypot(x - this.playerX, z - this.playerZ) > 9.5 ? 'patrol' : 'alert',
      stateTimer: def.tier === 'boss' ? 0.35 : 0.25,
      attackCd: 0.7 + Math.random() * 0.8,
      hitFlashTimer: 0,
      koTimer: 0,
      phase: 1,
      burnTimer: 0,
      burnDps: 0,
      frostStacks: 0,
      freezeTimer: 0,
      enrageTimer: 0,
      targetEchoId: null,
      telegraphRing,
      hasAttackToken: false,
      patrolAngle: Math.random() * Math.PI * 2,
      attackPatternIdx: 0,
      flankSign: this.enemySeq % 2 === 0 ? 1 : -1,
    });

    this.burstParticles(x, 1.0, z, new THREE.Color(def.accentHex).getHex(), 12, 4.5);
  }

  private onAllWavesCleared(): void {
    if (this.roomCleared) return;
    this.roomCleared = true;
    this.setPortalOpen(true);

    const rewardEmbers = Math.round(this.currentRoom.emberReward * this.stats.emberDropMultiplier);
    this.playerEmbers += rewardEmbers;

    if (this.currentRoom.type === 'elite') {
      this.blueprints += 1;
      if (!this.tookDamageInRoom) this.callbacks.onAchievementFlag('flag_AC18');
      if (this.currentLayer === 1) this.callbacks.onLoreUnlocked('L03');
      if (this.currentLayer === 2) this.callbacks.onLoreUnlocked('L06');
    }

    if (this.currentRoom.type === 'boss') {
      if (!this.tookDamageInRoom) this.callbacks.onAchievementFlag('flag_AC19');
      if (this.currentLayer === 1) {
        this.callbacks.onLoreUnlocked('N08');
        this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.boss1Clear);
      } else if (this.currentLayer === 2) {
        this.callbacks.onLoreUnlocked('V09');
        this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.boss2Clear);
      } else {
        this.callbacks.onLoreUnlocked('V10');
        this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.boss3Clear);
      }
      this.callbacks.onBossDefeated(
        this.currentLayer,
        this.activeEchoes.filter((e) => !e.isHostileClone).length,
        this.runTimeSec,
      );
    }

    const relicCandidates: string[] = [];
    if (Math.random() <= this.currentRoom.relicDropChance && this.relicIds.length < 7) {
      const src =
        this.currentRoom.type === 'boss'
          ? 'boss'
          : this.currentRoom.type === 'elite'
            ? 'elite'
            : 'combat';
      const excluded = [...this.relicIds];
      for (let i = 0; i < 3; i++) {
        const rolled = rollRelic(this.currentLayer, src, excluded);
        if (rolled) {
          relicCandidates.push(rolled);
          excluded.push(rolled);
        }
      }
      if (relicCandidates.length > 0) {
        this.audio.playRelicPickup();
      }
    }

    this.callbacks.onRoomCleared(this.currentRoom, relicCandidates, rewardEmbers);
    this.emitHud();
  }

  // === Combat Actions & Echo Core ===
  private performLightAttack(): void {
    const wDef = WEAPONS[this.weapon.weaponId];
    const interval = wDef.attackInterval / (this.stats.attackSpeedMultiplier * (this.inResonance ? 1.15 : 1));
    this.attackCooldown = interval;
    this.attackAnimTimer = 0.24;
    this.lastAttackWasHeavy = false;
    this.lastAttackCombo = this.comboStep % 3;
    const baseDmg = wDef.lightDamage[this.comboStep % 3];
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetTimer = 1.3;

    this.audio.playSwing(false);
    this.showSlashArc(wDef.range, getElementHex(this.weapon.element));
    this.recordActionFrame('light', true, baseDmg / 10);
    const hits = this.applyMeleeHit(this.playerX, this.playerZ, this.playerRotY, wDef.range, wDef.arcRad, baseDmg, false, false);
    this.recordTutorialEvent({ type: 'light_attack' });
    if (hits > 0 && this.lastAttackCombo === 2) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
    }
  }

  private performHeavyAttack(): void {
    const wDef = WEAPONS[this.weapon.weaponId];
    this.attackCooldown = 0.56 / this.stats.attackSpeedMultiplier;
    this.attackAnimTimer = 0.36;
    this.lastAttackWasHeavy = true;
    this.comboStep = 0;

    this.audio.playSwing(true);
    this.showSlashArc(wDef.range * 1.18, getElementHex(this.weapon.element));
    this.spawnHazardZone(
      this.playerX + Math.sin(this.playerRotY) * 1.5,
      this.playerZ + Math.cos(this.playerRotY) * 1.5,
      wDef.range * 0.95,
      0.34,
      'shockwave',
      0,
      getElementHex(this.weapon.element),
    );
    this.recordActionFrame('heavy', true, wDef.heavyDamage / 10);
    const hits = this.applyMeleeHit(
      this.playerX,
      this.playerZ,
      this.playerRotY,
      wDef.range * 1.18,
      Math.PI * 1.15,
      wDef.heavyDamage,
      true,
      false,
    );
    this.recordTutorialEvent({ type: 'heavy_attack' });
    if (hits > 0) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.22);
    }
  }

  private performDodge(): void {
    if (this.dodgeCharges <= 0 || this.dodgeActiveTimer > 0) return;
    this.dodgeCharges--;
    this.dodgeActiveTimer = 0.28;
    this.iframeTimer = 0.34;
    this.audio.playDodge();

    // Direction from held movement, virtual joystick, or facing
    let dx = this.virtualMoveX;
    let dz = this.virtualMoveZ;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) dz -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) dz += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) dx -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) dx += 1;
    const len = Math.hypot(dx, dz);
    if (len > 0.08) {
      this.dodgeDirX = dx / len;
      this.dodgeDirZ = dz / len;
      this.playerRotY = Math.atan2(this.dodgeDirX, this.dodgeDirZ);
    } else {
      this.dodgeDirX = Math.sin(this.playerRotY);
      this.dodgeDirZ = Math.cos(this.playerRotY);
    }

    this.recordActionFrame('dodge', false, 0);
    this.recordTutorialEvent({ type: 'dodge' });
    this.burstParticles(this.playerX, 0.9, this.playerZ, getElementHex(this.weapon.element), 10, 4.0);

    // Weaver passive: dodging through an Echo resets dodge cooldown immediately!
    if (this.characterId === 'weaver') {
      for (const ec of this.activeEchoes) {
        if (!ec.isHostileClone && Math.hypot(ec.x - this.playerX, ec.z - this.playerZ) < 2.8) {
          this.dodgeCharges = 2;
          this.spawnFloatingText(this.playerX, 2.2, this.playerZ, '影之契約・閃避重置', '#c07cff', false);
          break;
        }
      }
    }
  }

  private castSkill1(): void {
    const skill = CHARACTERS[this.characterId].skills[0];
    if (this.skill1Cd > 0 || this.playerSoulfire < skill.soulfireCost) return;
    this.playerSoulfire -= skill.soulfireCost;
    this.skill1Cd = skill.cooldown * this.stats.skillCooldownMultiplier;
    this.playerSkillAnimTimer = 0.34;
    this.cameraKickX += Math.sin(this.playerRotY) * 0.28;
    this.cameraKickZ += Math.cos(this.playerRotY) * 0.28;
    this.audio.playSkill(false);
    this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.skill1);
    this.recordActionFrame('skill1', true, skill.damage / 10);
    this.recordTutorialEvent({ type: 'skill_cast' });

    if (this.characterId === 'keeper') {
      // 燼火斬: 180-degree sweeping fire slash
      this.showSlashArc(skill.radius, 0xff6b22);
      this.applyMeleeHit(this.playerX, this.playerZ, this.playerRotY, skill.radius, Math.PI, skill.damage, true, false, 'ember');
      this.burstParticles(this.playerX, 1.1, this.playerZ, 0xff6b22, 22, 6.5);
    } else if (this.characterId === 'weaver') {
      // 影步: Teleport 6m forward + slash
      const nx = Math.max(-this.roomHalfW + 1.2, Math.min(this.roomHalfW - 1.2, this.playerX + Math.sin(this.playerRotY) * 6));
      const nz = Math.max(-this.roomHalfD + 1.2, Math.min(this.roomHalfD - 1.2, this.playerZ + Math.cos(this.playerRotY) * 6));
      this.burstParticles(this.playerX, 1.0, this.playerZ, 0xb56aff, 16, 4.5);
      this.playerX = nx;
      this.playerZ = nz;
      this.iframeTimer = Math.max(this.iframeTimer, 0.35);
      this.applyAoEPlayerDamage(nx, nz, 3.2, skill.damage, 'void', false);
      this.burstParticles(nx, 1.0, nz, 0xb56aff, 20, 5.5);
    } else if (this.characterId === 'bellringer') {
      // 鐘鳴: Ranged penetrating bell shock projectile
      this.spawnProjectile(
        this.playerX,
        1.1,
        this.playerZ,
        Math.sin(this.playerRotY) * 16,
        Math.cos(this.playerRotY) * 16,
        0.6,
        skill.damage,
        true,
        this.weapon.element,
      );
    } else {
      // 無面者 面具: Copy nearest enemy posture & release amplified void shockwave
      const target = this.findNearestEnemy(this.playerX, this.playerZ, 12);
      if (target) {
        this.lastCopiedEnemyId = target.def.id;
        this.spawnFloatingText(target.x, 2.5, target.z, `拓印：${target.def.name}`, '#f0abfc', false);
      }
      const tx = target ? target.x : this.playerX + Math.sin(this.playerRotY) * 4;
      const tz = target ? target.z : this.playerZ + Math.cos(this.playerRotY) * 4;
      this.spawnHazardZone(tx, tz, skill.radius, 0.45, 'shockwave', 0, 0xe879f9);
      this.applyAoEPlayerDamage(tx, tz, skill.radius, skill.damage, 'void', false, 3.2);
      this.burstParticles(tx, 1.1, tz, 0xe879f9, 24, 6.8);
    }
  }

  private castSkill2(): void {
    const skill = CHARACTERS[this.characterId].skills[1];
    const effectiveCost = getEffectiveSkillSoulfireCost(skill, this.settings.strictGddMode);
    if (this.skill2Cd > 0 || this.playerSoulfire < effectiveCost) return;
    this.playerSoulfire -= effectiveCost;
    this.skill2Cd = skill.cooldown * this.stats.skillCooldownMultiplier;
    this.playerSkillAnimTimer = 0.38;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.16);
    this.audio.playSkill(false);
    this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.skill2);
    this.recordActionFrame('skill2', true, skill.damage / 10);
    this.recordTutorialEvent({ type: 'skill_cast' });

    if (this.characterId === 'keeper') {
      // 守燼壁壘: Shield + knockback counter
      this.blockTimer = 1.6;
      this.playerShield = Math.min(50, this.playerShield + 20);
      this.applyAoEPlayerDamage(this.playerX, this.playerZ, skill.radius, skill.damage, this.weapon.element, false, 4.2);
      this.burstParticles(this.playerX, 1.1, this.playerZ, 0xffaa44, 24, 6.0);
    } else if (this.characterId === 'weaver') {
      // 影刃連斬: Rapid 3-hit burst + soulfire refund
      this.showSlashArc(3.6, 0xc07cff);
      const hits = this.applyMeleeHit(this.playerX, this.playerZ, this.playerRotY, 3.8, Math.PI * 1.2, skill.damage, true, false, 'void');
      if (hits > 0) this.playerSoulfire = Math.min(this.stats.maxSoulfire, this.playerSoulfire + hits * 6);
      this.burstParticles(this.playerX, 1.1, this.playerZ, 0xc07cff, 24, 6.2);
    } else if (this.characterId === 'bellringer') {
      // 殘響砲台: Every echo fires homing bell bolts (or player fires a 5-bolt fan)
      const origins =
        this.activeEchoes.filter((e) => !e.isHostileClone).length > 0
          ? this.activeEchoes.filter((e) => !e.isHostileClone).map((e) => ({ x: e.x, z: e.z }))
          : [{ x: this.playerX, z: this.playerZ }];
      for (const o of origins) {
        for (let k = 0; k < 4; k++) {
          const ang = this.playerRotY + (k - 1.5) * 0.32;
          this.spawnProjectile(o.x, 1.1, o.z, Math.sin(ang) * 15, Math.cos(ang) * 15, 0.42, 12, true, this.weapon.element);
        }
      }
    } else {
      // 無面者 剝面: Shatter mimic copies for AoE burst & refund soulfire + shield
      const copies = this.activeEchoes.filter((e) => !e.isHostileClone);
      if (copies.length > 0) {
        for (const c of [...copies]) {
          this.applyAoEPlayerDamage(c.x, c.z, skill.radius, skill.damage, 'void', false, 3.8);
          this.burstParticles(c.x, 1.1, c.z, 0xf0abfc, 22, 6.8);
          this.removeEcho(c, false);
        }
        const refund = copies.length * 20;
        this.playerSoulfire = Math.min(this.stats.maxSoulfire, this.playerSoulfire + refund);
        this.playerShield = Math.min(50, this.playerShield + copies.length * 10);
        this.spawnFloatingText(this.playerX, 2.4, this.playerZ, `剝面 +${refund} 魂火`, '#f0abfc', true);
      } else {
        this.applyAoEPlayerDamage(this.playerX, this.playerZ, 4.2, skill.damage, 'void', false, 3.5);
        this.playerSoulfire = Math.min(this.stats.maxSoulfire, this.playerSoulfire + 15);
        this.burstParticles(this.playerX, 1.1, this.playerZ, 0xf0abfc, 20, 5.5);
      }
    }
  }

  private castUltimate(): void {
    const skill = CHARACTERS[this.characterId].skills[2];
    if (this.ultCd > 0 || this.playerSoulfire < skill.soulfireCost) return;
    this.playerSoulfire -= skill.soulfireCost;
    this.ultCd = skill.cooldown * this.stats.skillCooldownMultiplier;
    this.playerSkillAnimTimer = 0.56;
    this.iframeTimer = Math.max(this.iframeTimer, 1.1);
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
    this.audio.playSkill(true);
    this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.ult);
    this.recordTutorialEvent({ type: 'skill_cast' });

    if (this.characterId === 'keeper') {
      // 灰燼領域: 8m domain boosting echoes for 6s
      this.ashDomainTimer = 6.0;
      this.spawnHazardZone(this.playerX, this.playerZ, 8.0, 6.0, 'ash_domain', 0, 0xff7b29);
      this.applyAoEPlayerDamage(this.playerX, this.playerZ, 8.0, skill.damage, 'ember', false, 5.0);
      this.burstParticles(this.playerX, 1.0, this.playerZ, 0xff7b29, 36, 9.0);
    } else if (this.characterId === 'weaver') {
      // 萬影歸一: Pull all echoes onto nearest enemy and detonate massively
      const target = this.findNearestEnemy(this.playerX, this.playerZ, 24);
      const tx = target ? target.x : this.playerX + Math.sin(this.playerRotY) * 5;
      const tz = target ? target.z : this.playerZ + Math.cos(this.playerRotY) * 5;
      let count = 0;
      for (const ec of this.activeEchoes) {
        if (ec.isHostileClone) continue;
        ec.x = tx;
        ec.z = tz;
        count++;
      }
      if (count > 0) {
        this.detonateAllEchoes(1.6);
      } else {
        this.applyAoEPlayerDamage(tx, tz, 5.5, 65, 'void', false, 4.5);
        this.burstParticles(tx, 1.2, tz, 0xc07cff, 36, 9.0);
      }
    } else if (this.characterId === 'bellringer') {
      // 終末鐘聲: Arena-wide shield shatter + heavy bell wave
      for (const en of this.enemies) {
        if (en.state === 'ko') continue;
        en.shield = 0;
        this.damageEnemy(en, skill.damage, this.weapon.element, true, false, 4.5);
      }
      this.spawnHazardZone(this.playerX, this.playerZ, 18.0, 0.7, 'shockwave', 0, 0x57d4ad);
      this.burstParticles(this.playerX, 1.2, this.playerZ, 0x57d4ad, 38, 10.0);
    } else {
      // 無面者 眾生相: Summon 3 mimic copies around the player + void shockwave
      this.spawnEchoFromBuffer(false, -2.0);
      this.spawnEchoFromBuffer(false, 0);
      this.spawnEchoFromBuffer(false, 2.0);
      this.spawnHazardZone(this.playerX, this.playerZ, 9.0, 0.65, 'shockwave', 0, 0xe879f9);
      this.applyAoEPlayerDamage(this.playerX, this.playerZ, 9.0, skill.damage, 'void', false, 5.0);
      this.burstParticles(this.playerX, 1.2, this.playerZ, 0xe879f9, 40, 9.5);
    }
  }

  /** 戰鬥軌跡蓄滿後自動覺醒鑄成殘影（零生命／餘燼消耗） */
  private triggerAutoEchoAwaken(): void {
    this.slowMoTimer = Math.max(this.slowMoTimer, 0.08);
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.14);
    this.callbacks.onLoreUnlocked('N02');
    if (this.echoAwakenVoiceCd <= 0) {
      this.echoAwakenVoiceCd = 18.0;
      const line =
        this.runEchoesUsed === 0
          ? CHARACTERS[this.characterId].voiceLines.firstEcho
          : CHARACTERS[this.characterId].voiceLines.echoAwaken;
      if (line) this.showVoiceLine(CHARACTERS[this.characterId].name, line);
    }
    this.spawnFloatingText(this.playerX, 2.35, this.playerZ, '殘影覺醒！', '#63dcff', false);
    this.spawnEchoFromBuffer(false);
    if (this.stats.echoDoubleSpawn) {
      const friendlyCount = this.activeEchoes.filter((e) => !e.isHostileClone).length;
      if (friendlyCount < this.stats.maxEchoes) {
        this.spawnEchoFromBuffer(false, 1.2);
      }
    }
  }

  private clampArenaX(x: number): number {
    return Math.max(-this.roomHalfW + 1.3, Math.min(this.roomHalfW - 1.3, x));
  }

  private clampArenaZ(z: number): number {
    return Math.max(-this.roomHalfD + 1.3, Math.min(this.roomHalfD - 1.3, z));
  }

  private spawnEchoFromBuffer(isHostileClone: boolean, offsetX = 0): void {
    let frames = this.echoRecorder.snapshot();
    if (frames.length < 3) {
      // 錄影幀不足 3 格時的兜底短迴圈：沿角色面朝方向建立限幅巡邏與揮斬軌跡，避免穿牆或背對揮空
      const fwdX = Math.sin(this.playerRotY);
      const fwdZ = Math.cos(this.playerRotY);
      const rightX = Math.cos(this.playerRotY);
      const rightZ = -Math.sin(this.playerRotY);
      const p0x = this.clampArenaX(this.playerX);
      const p0z = this.clampArenaZ(this.playerZ);
      const p1x = this.clampArenaX(this.playerX + rightX * 0.9 + fwdX * 0.6);
      const p1z = this.clampArenaZ(this.playerZ + rightZ * 0.9 + fwdZ * 0.6);
      const p2x = this.clampArenaX(this.playerX + fwdX * 1.2);
      const p2z = this.clampArenaZ(this.playerZ + fwdZ * 1.2);
      const p3x = this.clampArenaX(this.playerX - rightX * 0.9 + fwdX * 0.6);
      const p3z = this.clampArenaZ(this.playerZ - rightZ * 0.9 + fwdZ * 0.6);
      frames = [
        { x: p0x, y: 0, z: p0z, rotY: this.playerRotY, action: 'move', attackTriggered: false, damageScale: 1, timestamp: 0 },
        { x: p1x, y: 0, z: p1z, rotY: this.playerRotY, action: 'light', attackTriggered: true, damageScale: 1, timestamp: 1.5 },
        { x: p2x, y: 0, z: p2z, rotY: this.playerRotY, action: 'light', attackTriggered: true, damageScale: 1.15, timestamp: 3.0 },
        { x: p3x, y: 0, z: p3z, rotY: this.playerRotY, action: 'move', attackTriggered: false, damageScale: 1, timestamp: 4.5 },
      ];
    }

    const friendlyEchoes = this.activeEchoes.filter((e) => !e.isHostileClone);
    if (!isHostileClone && friendlyEchoes.length >= this.stats.maxEchoes) {
      // 移除最早的友善殘影以維持上限
      const oldest = friendlyEchoes[0];
      this.removeEcho(oldest, false);
    }

    let rig: ActorRig;
    if (!isHostileClone && this.characterId === 'faceless' && this.lastCopiedEnemyId && ENEMIES[this.lastCopiedEnemyId]) {
      // 無面者被動：將最近擊殺敵人化為半透明紫青友方擬態複製體
      const mimicDef = { ...ENEMIES[this.lastCopiedEnemyId], scale: Math.min(1.15, ENEMIES[this.lastCopiedEnemyId].scale), accentHex: '#f0abfc' };
      rig = buildEnemyRig(mimicDef, this.textures.contactShadow);
      for (const mat of rig.hitFlashMaterials) {
        mat.transparent = true;
        mat.opacity = 0.72;
        mat.emissive.setHex(0xc084fc);
        mat.emissiveIntensity = 0.6;
      }
    } else {
      rig = buildCharacterRig(
        this.characterId,
        this.textures.contactShadow,
        true,
        isHostileClone ? 'void' : this.weapon.element,
        this.weapon.weaponId,
      );
    }
    const clampedFrames = frames.map((f) => ({
      ...f,
      x: this.clampArenaX(f.x + offsetX),
      z: this.clampArenaZ(f.z),
    }));
    const startFrame = clampedFrames[0];
    rig.root.position.set(startFrame.x, 0, startFrame.z);
    if (!isHostileClone) {
      const auraRing = new THREE.Mesh(
        new THREE.RingGeometry(3.38, 3.52, 40),
        new THREE.MeshBasicMaterial({
          color: 0x38d6ff,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          toneMapped: false,
          depthWrite: false,
        }),
      );
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.04;
      rig.root.add(auraRing);
    }
    this.entityGroup.add(rig.root);

    const dur = Math.max(3.5, Math.min(this.stats.echoDuration, clampedFrames[clampedFrames.length - 1].timestamp || this.stats.echoDuration));
    const echo: ActiveEcho = {
      id: `echo_${++this.echoSeq}`,
      frames: clampedFrames,
      elapsed: 0,
      duration: Math.max(4.5, dur),
      element: isHostileClone ? 'void' : this.weapon.element,
      rig,
      x: startFrame.x,
      z: startFrame.z,
      rotY: startFrame.rotY,
      prevX: startFrame.x,
      prevZ: startFrame.z,
      echoGaitPhase: 0,
      actionAnimTimer: 0,
      lastAction: startFrame.action,
      lastStrikeBeatTime: -1,
      attackCooldown: 0.35,
      isStolen: false,
      stolenTimer: 0,
      isHostileClone,
      hp: isHostileClone ? 65 : 1,
      safeTrailTimer: 0,
    };

    this.activeEchoes.push(echo);
    this.audio.playEchoSpawn();
    this.burstParticles(echo.x, 1.1, echo.z, getElementHex(echo.element), 18, 5.5);

    if (!isHostileClone) {
      this.runEchoesUsed++;
      this.callbacks.onEchoMetric('spawn');
      this.callbacks.onLoreUnlocked('N01');
      if (this.activeEchoes.filter((e) => !e.isHostileClone).length >= 4) {
        this.callbacks.onAchievementFlag('flag_AC14');
        this.callbacks.onLoreUnlocked('N05');
      }
      if (this.stats.echoShieldPerEcho > 0) {
        this.playerShield = Math.min(60, this.playerShield + this.stats.echoShieldPerEcho);
      }
      this.recordTutorialEvent({ type: 'echo_awaken' });
    }
    this.emitHud();
  }

  private detonateAllEchoes(extraMult = 1.0): void {
    const targets = this.activeEchoes.filter((e) => !e.isHostileClone);
    if (targets.length === 0) return;

    // 多殘影連鎖引爆倍率（2 個 1.35×、3 個以上 1.6×；持有 R13 共鳴爆裂時達 1.8×）
    const hasChainRelic = this.relicIds.includes('R13');
    const multiBonus =
      targets.length >= 2
        ? hasChainRelic
          ? 1.8
          : targets.length >= 3
            ? 1.6
            : 1.35
        : 1.0;
    if (targets.length >= 2) this.callbacks.onAchievementFlag('flag_AC15');

    this.audio.playEchoDetonate();
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
    this.slowMoTimer = 0.14;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.45);
    this.callbacks.onLoreUnlocked('N04');
    this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.detonate);

    for (const ec of [...targets]) {
      const dmg = Math.round(this.stats.echoDetonateDamage * multiBonus * extraMult);
      this.applyAoEPlayerDamage(ec.x, ec.z, this.stats.echoDetonateRadius, dmg, ec.element, true, 4.5);
      this.spawnHazardZone(ec.x, ec.z, this.stats.echoDetonateRadius, 0.45, 'shockwave', 0, getElementHex(ec.element));
      this.burstParticles(ec.x, 1.0, ec.z, getElementHex(ec.element), 28, 9.0);

      if (this.stats.echoTimeSlowOnDetonate) {
        for (const en of this.enemies) {
          if (Math.hypot(en.x - ec.x, en.z - ec.z) < 9) en.freezeTimer = Math.max(en.freezeTimer, 1.5);
        }
      }

      this.runEchoesDetonated++;
      this.callbacks.onEchoMetric('detonate');
      this.removeEcho(ec, true);
    }
    this.recordTutorialEvent({ type: 'echo_detonate' });
    this.emitHud();
  }

  private removeEcho(echo: ActiveEcho, detonated: boolean): void {
    const idx = this.activeEchoes.indexOf(echo);
    if (idx === -1) return;
    this.activeEchoes.splice(idx, 1);
    this.entityGroup.remove(echo.rig.root);

    if (!echo.isHostileClone) {
      if (this.stats.echoHealOnDissipate > 0 && !this.stats.noNaturalHeal) {
        const heal = Math.round(this.stats.maxHp * this.stats.echoHealOnDissipate);
        this.playerHp = Math.min(this.stats.maxHp, this.playerHp + heal);
      }
      // Bell Ringer passive: dissipating echoes emit an aftershock
      if (this.characterId === 'bellringer' && !detonated) {
        this.applyAoEPlayerDamage(echo.x, echo.z, 3.5, 20, echo.element, true, 2.5);
        this.burstParticles(echo.x, 1.0, echo.z, 0x57d4ad, 14, 5.5);
      }
    }
  }

  // === Damage & Hit Resolution ===
  private applyMeleeHit(
    ox: number,
    oz: number,
    rotY: number,
    range: number,
    arcRad: number,
    baseDamage: number,
    heavy: boolean,
    fromEcho: boolean,
    forcedElement?: ElementType,
  ): number {
    const fwdX = Math.sin(rotY);
    const fwdZ = Math.cos(rotY);
    const cosLimit = Math.cos(arcRad * 0.5);
    let hits = 0;

    // Check destructible props
    for (const obs of this.obstacles) {
      if (!obs.destructible || obs.destroyed) continue;
      const dx = obs.x - ox;
      const dz = obs.z - oz;
      if (Math.hypot(dx, dz) <= range + obs.radius) {
        obs.hp -= baseDamage;
        if (obs.hp <= 0) {
          obs.destroyed = true;
          obs.mesh.visible = false;
          this.playerEmbers += Math.round(5 * this.stats.emberDropMultiplier);
          this.burstParticles(obs.x, 0.9, obs.z, 0xc98a4b, 16, 6.0);
          this.spawnFloatingText(obs.x, 1.5, obs.z, '+5 餘燼', '#f5b841', false);
        }
      }
    }

    // Check hostile cloned echoes (Boss 3 P3)
    for (const ec of [...this.activeEchoes]) {
      if (!ec.isHostileClone) continue;
      const dx = ec.x - ox;
      const dz = ec.z - oz;
      if (Math.hypot(dx, dz) <= range + 0.9) {
        ec.hp -= baseDamage * this.stats.attackMultiplier;
        this.burstParticles(ec.x, 1.0, ec.z, 0xc07cff, 10, 4.5);
        if (ec.hp <= 0) {
          this.removeEcho(ec, false);
          this.callbacks.onEchoMetric('clone_kill');
          this.spawnFloatingText(ec.x, 2.0, ec.z, '擊破鏡像殘影', '#d8b4fe', true);
        }
      }
    }

    for (const en of this.enemies) {
      if (en.state === 'ko') continue;
      const dx = en.x - ox;
      const dz = en.z - oz;
      const dist = Math.hypot(dx, dz);
      const hitRadius = range + en.def.scale * 0.72;
      if (dist > hitRadius) continue;

      if (dist > 0.4) {
        const dot = (dx * fwdX + dz * fwdZ) / dist;
        if (dot < cosLimit) continue;
      }

      this.damageEnemy(en, baseDamage, forcedElement ?? this.weapon.element, heavy, fromEcho, heavy ? 2.4 : 0.7);
      hits++;
    }
    return hits;
  }

  private applyAoEPlayerDamage(
    cx: number,
    cz: number,
    radius: number,
    baseDamage: number,
    element: ElementType,
    fromEcho: boolean,
    knockback = 2.0,
  ): void {
    for (const en of this.enemies) {
      if (en.state === 'ko') continue;
      const dist = Math.hypot(en.x - cx, en.z - cz);
      if (dist <= radius + en.def.scale * 0.65) {
        this.damageEnemy(en, baseDamage, element, true, fromEcho, knockback);
      }
    }
  }

  private damageEnemy(
    en: ActiveEnemy,
    baseDamage: number,
    element: ElementType,
    heavy: boolean,
    fromEcho: boolean,
    knockbackDist: number,
  ): void {
    const isCrit = Math.random() < this.stats.critChance;
    const friendlyEchoCount = this.activeEchoes.filter((e) => !e.isHostileClone).length;
    const echoAtkBonus = 1 + friendlyEchoCount * this.stats.echoAtkPerEcho;
    const domainMult = fromEcho && this.ashDomainTimer > 0 ? 1.5 : 1.0;
    const resonanceMult = !fromEcho && this.inResonance ? 1.2 : 1.0;
    const executeMult = en.hp / en.maxHp < 0.2 ? this.stats.executeLowHpMult : 1.0;

    // Faceless Bellguard frontal shield reduction
    let targetMit = 0;
    if (en.def.archetype === 'bellguard' && en.shield > 0) {
      targetMit = 0.45;
    }

    const dmg = calculateDamage({
      baseDamage: fromEcho ? baseDamage * this.stats.echoDamageRatio : baseDamage,
      attackCoefficient: this.stats.attackMultiplier * echoAtkBonus * this.stats.elementDamageMultiplier,
      elementResistance: en.def.resistances[element],
      isCrit,
      critMultiplier: this.stats.critMultiplier,
      buffMultiplier: domainMult * resonanceMult * executeMult,
      targetMitigation: targetMit,
      armorIgnore: element === 'void' ? this.stats.voidArmorIgnore : 0,
    });

    // Apply shield first
    let remaining = dmg;
    if (en.shield > 0) {
      const absorbed = Math.min(en.shield, heavy ? remaining * 1.45 : remaining);
      en.shield = Math.max(0, en.shield - absorbed);
      remaining = Math.max(0, remaining - absorbed * 0.5);
      if (en.shield === 0) {
        en.state = 'stagger';
        en.stateTimer = 2.4;
        this.spawnFloatingText(en.x, 2.5, en.z, '破盾！', '#f5b841', true);
      }
    }

    en.hp = Math.max(0, en.hp - Math.round(remaining));
    en.hitFlashTimer = 0.08;

    // Elemental status buildup
    if (element === 'ember') {
      en.burnTimer = 4.0;
      en.burnDps = Math.max(en.burnDps, 5 * this.stats.emberDotMultiplier);
    } else if (element === 'frost') {
      en.frostStacks += heavy ? 2 : 1;
      if (en.frostStacks >= this.stats.frostFreezeStacks) {
        en.frostStacks = 0;
        en.freezeTimer = en.def.tier === 'boss' ? 0.9 : 2.0;
        this.spawnFloatingText(en.x, 2.4, en.z, '凍結', '#63d6ff', false);
      }
    } else if (element === 'void' && !fromEcho) {
      this.playerSoulfire = Math.min(this.stats.maxSoulfire, this.playerSoulfire + 6 * this.stats.soulfireGainMultiplier);
    }

    if (!fromEcho) {
      this.playerSoulfire = Math.min(
        this.stats.maxSoulfire,
        this.playerSoulfire + (heavy ? 8 : 5) * this.stats.soulfireGainMultiplier,
      );
      this.comboCount++;
      if (this.stats.lifeSteal > 0 && !this.stats.noNaturalHeal) {
        this.playerHp = Math.min(this.stats.maxHp, this.playerHp + Math.max(1, Math.round(dmg * this.stats.lifeSteal)));
      }
    }

    // Interrupt Type D echo channeling!
    if (en.state === 'channel_echo') {
      en.state = 'stagger';
      en.stateTimer = 1.1;
      this.spawnFloatingText(en.x, 2.3, en.z, '打斷引導！', '#56c2e8', true);
    }

    // Poise & Knockback
    en.poise -= heavy ? 22 : 8;
    if (en.poise <= 0 && en.def.tier !== 'boss' && en.state !== 'ko') {
      en.poise = en.def.poise;
      en.state = 'stagger';
      en.stateTimer = 0.65;
    }

    if (knockbackDist > 0 && en.def.tier !== 'boss') {
      const kdx = en.x - this.playerX;
      const kdz = en.z - this.playerZ;
      const klen = Math.max(0.1, Math.hypot(kdx, kdz));
      en.vx += (kdx / klen) * knockbackDist * 3.5;
      en.vz += (kdz / klen) * knockbackDist * 3.5;
    }

    // Hitstop, Camera Shake, Particles & Damage Numbers
    if (!fromEcho) {
      const stop = en.hp <= 0 ? 0.08 : heavy ? 0.06 : 0.032;
      this.hitstopTimer = Math.max(this.hitstopTimer, en.def.tier === 'boss' ? stop * 0.5 : stop);
      this.cameraTrauma = Math.min(1, this.cameraTrauma + (heavy || isCrit ? 0.24 : 0.09));
      this.audio.playHit(heavy, isCrit);
      this.audio.playElementHit(element);
    }

    this.burstParticles(en.x, 1.1 * en.def.scale, en.z, getElementHex(element), heavy ? 16 : 8, 5.5);

    if (this.settings.damageNumbers === 'all' || (this.settings.damageNumbers === 'crit' && isCrit)) {
      const color = fromEcho ? '#c07cff' : isCrit ? '#f7c948' : this.elementColorCss(element);
      this.spawnFloatingText(en.x, 1.8 * en.def.scale, en.z, `${dmg}${isCrit ? '!' : ''}`, color, isCrit);
    }

    // Boss Phase Transitions
    if (en.def.tier === 'boss' && en.hp > 0) {
      const pct = en.hp / en.maxHp;
      if (en.phase === 1 && pct <= 0.68) {
        this.triggerBossPhase(en, 2);
      } else if (en.phase === 2 && pct <= 0.36) {
        this.triggerBossPhase(en, 3);
      }
    }

    // Elite 50% Phase Trigger
    if (en.def.tier === 'elite' && en.phase === 1 && en.hp > 0 && en.hp / en.maxHp <= 0.5) {
      en.phase = 2;
      this.audio.playBellToll(0.65);
      this.spawnFloatingText(en.x, 2.8, en.z, `${en.def.name}・二階段狂化！`, '#ff6b35', true);
      if (en.def.id === 'ash_butcher') {
        this.spawnEnemy(ENEMIES.ember_hound, en.x - 4, en.z + 2);
        this.spawnEnemy(ENEMIES.ember_hound, en.x + 4, en.z + 2);
      } else if (en.def.id === 'frost_warden') {
        this.spawnEnemy(ENEMIES.chain_wraith, en.x - 4, en.z);
      } else if (en.def.id === 'void_weaver') {
        this.spawnEnemy(ENEMIES.void_crawler, en.x - 3, en.z + 3);
        this.spawnEnemy(ENEMIES.void_crawler, en.x + 3, en.z + 3);
      }
    }

    // KO transition
    if (en.hp <= 0 && en.state !== 'ko') {
      en.state = 'ko';
      en.koTimer = 0.42;
      en.telegraphRing.visible = false;
      this.runKills++;
      this.recordTutorialEvent({ type: 'enemy_kill' });
      if (this.characterId === 'faceless' && en.def.tier !== 'boss') {
        this.lastCopiedEnemyId = en.def.id;
      }
      const emberGain = Math.round(en.def.emberDrop * this.stats.emberDropMultiplier);
      this.playerEmbers += emberGain;
      if (this.stats.killHealPct > 0 && !this.stats.noNaturalHeal) {
        this.playerHp = Math.min(this.stats.maxHp, this.playerHp + Math.max(1, Math.round(this.stats.maxHp * this.stats.killHealPct)));
      }
      if (this.currentLayer === 2) this.callbacks.onAchievementFlag('flag_AC37');
      if (en.def.id === 'ash_butcher') this.callbacks.onLoreUnlocked('V05');
      if (en.def.id === 'frost_warden') this.callbacks.onLoreUnlocked('V06');
      if (en.def.id === 'void_weaver') this.callbacks.onLoreUnlocked('V07');
      if (en.def.id === 'echo_devourer') this.callbacks.onLoreUnlocked('V08');

      // Cold Drifter self-explosion friendly fire!
      if (en.def.archetype === 'drifter') {
        this.burstParticles(en.x, 1.0, en.z, 0x7be3ff, 22, 8.0);
        for (const other of this.enemies) {
          if (other.uid !== en.uid && other.state !== 'ko' && Math.hypot(other.x - en.x, other.z - en.z) < 4.5) {
            other.hp = Math.max(0, other.hp - 18);
          }
        }
      }
    }
  }

  private triggerBossPhase(boss: ActiveEnemy, nextPhase: number): void {
    boss.phase = nextPhase;
    boss.state = 'stagger';
    boss.stateTimer = 1.2;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
    this.audio.playBellToll(1.0);

    if (boss.def.id === 'ember_colossus') {
      if (nextPhase === 2) {
        this.spawnFloatingText(boss.x, 4.2, boss.z, '第二階段・熔爐裂開！', '#ff621a', true);
        this.spawnEnemy(ENEMIES.ash_moth, -6, -4);
        this.spawnEnemy(ENEMIES.ash_moth, 6, -4);
      } else if (nextPhase === 3) {
        this.lavaRisingActive = true;
        this.spawnFloatingText(boss.x, 4.4, boss.z, '第三階段・岩漿湧起！站在殘影路徑保命！', '#ff8c2e', true);
        // Immediately drop a glowing safe stone at player's feet + spawn echo trail stones
        this.spawnHazardZone(this.playerX, this.playerZ, 3.6, 8.0, 'lava_safe', 0, 0x57f0c8);
      }
    } else if (boss.def.id === 'frostbell_sentinel') {
      if (nextPhase === 2) {
        this.spawnFloatingText(boss.x, 4.2, boss.z, '第二階段・寒鐘震碎回聲！', '#56d8ff', true);
        this.spawnEnemy(ENEMIES.crystal_sentinel, -8, -5);
        this.spawnEnemy(ENEMIES.crystal_sentinel, 8, -5);
        for (const ec of [...this.activeEchoes]) this.removeEcho(ec, false);
      } else if (nextPhase === 3) {
        this.frostBlizzardTimer = 12.0;
        this.spawnHazardZone(0, -2, 6.0, 12.0, 'bell_shadow', 0, 0xf5c85c);
        this.spawnFloatingText(boss.x, 4.4, boss.z, '第三階段・全場極寒！躲入中央金光鐘影！', '#7be3ff', true);
      }
    } else if (boss.def.id === 'nameless_bell') {
      if (nextPhase === 2) {
        this.spawnFloatingText(boss.x, 4.2, boss.z, '第二階段・回聲吞噬！', '#c07cff', true);
        this.spawnEnemy(ENEMIES.echo_thief, -7, -2);
        this.spawnEnemy(ENEMIES.echo_thief, 7, -2);
        // Devour existing echoes to heal 6%
        const count = this.activeEchoes.filter((e) => !e.isHostileClone).length;
        if (count > 0) {
          boss.hp = Math.min(boss.maxHp, boss.hp + Math.round(boss.maxHp * 0.06 * count));
          for (const ec of [...this.activeEchoes]) if (!ec.isHostileClone) this.removeEcho(ec, false);
        }
      } else if (nextPhase === 3) {
        this.callbacks.onLoreUnlocked('N09');
        this.spawnFloatingText(boss.x, 4.5, boss.z, '第三階段・自我審判！鏡像殘影現身！', '#d8b4fe', true);
        this.spawnEchoFromBuffer(true, -2.5);
        this.spawnEchoFromBuffer(true, 2.5);
      }
    }
  }

  private damagePlayer(rawDmg: number, attacker?: ActiveEnemy): void {
    if (this.iframeTimer > 0 || this.screenState !== 'playing') return;

    const friendlyEchoes = this.activeEchoes.filter((e) => !e.isHostileClone).length;
    const echoDr = Math.min(0.30, friendlyEchoes * this.stats.echoDrPerEcho);
    const blockDr = this.blockTimer > 0 ? 0.80 : 0;
    const domainDr = this.ashDomainTimer > 0 ? 0.2 : 0;
    const totalDr = Math.min(0.85, this.stats.damageReduction + echoDr + blockDr + domainDr);

    let dmg = Math.max(1, Math.round(rawDmg * (1 - totalDr)));
    this.tookDamageInRoom = true;
    this.iframeTimer = 0.45;
    this.hitFlashPlayer = 0.14;
    this.playerHurtTimer = 0.24;
    if (rawDmg >= 28 || attacker?.def.tier === 'boss') {
      this.playerKnockdownTimer = Math.max(this.playerKnockdownTimer, 0.34);
    }
    this.damageFlash = this.settings.screenFlash ? 0.75 : 0.25;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.42);
    if (attacker) {
      const kdx = this.playerX - attacker.x;
      const kdz = this.playerZ - attacker.z;
      const kd = Math.max(0.1, Math.hypot(kdx, kdz));
      this.cameraKickX = (kdx / kd) * 0.45;
      this.cameraKickZ = (kdz / kd) * 0.45;
    }
    this.audio.playPlayerHurt();

    if (this.playerShield > 0) {
      const absorb = Math.min(this.playerShield, dmg);
      this.playerShield -= absorb;
      dmg -= absorb;
    }

    this.playerHp = Math.max(0, this.playerHp - dmg);
    this.spawnFloatingText(this.playerX, 2.1, this.playerZ, `-${dmg}`, '#ff4d4d', true);

    if (this.isTutorialMode && this.playerHp < this.stats.maxHp * 0.25) {
      this.playerHp = this.stats.maxHp;
      this.iframeTimer = 1.2;
      this.audio.playBellToll(0.5);
      const tutCopy = getTutorialFloatingCopy(this.settings.locale);
      this.spawnFloatingText(this.playerX, 2.5, this.playerZ, tutCopy.bellHeal, '#7ce2ff', true);
    }

    if (attacker && this.stats.thornsDamage > 0) {
      this.damageEnemy(attacker, this.stats.thornsDamage, this.weapon.element, false, false, 0);
    }

    if (this.playerHp <= 0) {
      if (this.revivesLeft > 0) {
        this.revivesLeft--;
        this.playerHp = Math.round(this.stats.maxHp * 0.55);
        this.iframeTimer = 1.6;
        this.slowMoTimer = 0.35;
        this.audio.playBellToll(0.8);
        this.spawnEchoFromBuffer(false);
        this.callbacks.onAchievementFlag('flag_AC28');
        this.spawnFloatingText(this.playerX, 2.6, this.playerZ, '不屈復生・殘影覺醒！', '#f5b841', true);
      } else {
        this.runDeaths++;
        this.screenState = 'gameover';
        this.cameraTrauma = 0.85;
        if (this.playerRig) {
          this.playerRig.bodyGroup.rotation.x = -Math.PI * 0.46;
          this.playerRig.bodyGroup.position.y = -0.35;
        }
        this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.death);
        this.audio.playBellToll(1.0);
        const ashEarned = Math.round(50 + this.runKills * 6 + this.currentLayer * 45 + this.runEchoesUsed * 4);
        this.callbacks.onPlayerDeath({
          kills: this.runKills,
          deaths: this.runDeaths,
          layer: this.currentLayer,
          echoesUsed: this.runEchoesUsed,
          echoesDetonated: this.runEchoesDetonated,
          ashEarned,
          runTimeSec: this.runTimeSec,
        });
      }
    }
  }

  // === Projectiles, Hazards, Particles, Floating Text ===
  private spawnProjectile(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    radius: number,
    damage: number,
    fromPlayer: boolean,
    element: ElementType,
  ): void {
    const hex = fromPlayer ? getElementHex(element) : element === 'frost' ? 0x56d8ff : element === 'void' ? 0xc07cff : 0xff5a28;
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(radius, 0),
      new THREE.MeshBasicMaterial({ color: hex }),
    );
    mesh.position.set(x, y, z);
    this.fxGroup.add(mesh);
    this.projectiles.push({ x, y, z, vx, vz, radius, damage, fromPlayer, element, life: 2.8, mesh });
  }

  private spawnHazardZone(
    x: number,
    z: number,
    radius: number,
    duration: number,
    kind: HazardZone['kind'],
    damagePerSec: number,
    hex: number,
  ): void {
    const geo = new THREE.CircleGeometry(radius, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: this.textures.ringDecal,
      color: hex,
      transparent: true,
      opacity: kind === 'lava_safe' || kind === 'bell_shadow' ? 0.78 : 0.55,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, kind === 'lava_safe' ? 0.16 : 0.05, z);
    this.fxGroup.add(mesh);
    this.hazards.push({ x, z, radius, duration, maxDuration: duration, kind, damagePerSec, mesh });
  }

  private burstParticles(x: number, y: number, z: number, hex: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.PARTICLE_CAP;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.4;
      slot.y = y + (Math.random() - 0.5) * 0.4;
      slot.z = z + (Math.random() - 0.5) * 0.4;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = 1.5 + Math.random() * speed * 0.65;
      slot.vz = Math.sin(ang) * spd;
      slot.size = 0.08 + Math.random() * 0.14;
      slot.life = 0;
      slot.maxLife = 0.35 + Math.random() * 0.45;
      slot.color.setHex(hex);
      slot.gravity = 9.8;
    }
  }

  private spawnAmbientParticle(): void {
    const slot = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.PARTICLE_CAP;
    const layer = this.screenState === 'title' ? 1 : this.currentLayer;
    slot.active = true;
    slot.x = (Math.random() - 0.5) * (this.roomHalfW * 1.9);
    slot.y = 0.5 + Math.random() * 7.5;
    slot.z = (Math.random() - 0.5) * (this.roomHalfD * 1.9);
    slot.vx = (Math.random() - 0.5) * 0.6;
    slot.vy = layer === 1 ? 0.55 : layer === 2 ? -0.95 : 0.25;
    slot.vz = (Math.random() - 0.5) * 0.6;
    slot.size = 0.06 + Math.random() * 0.07;
    slot.life = 0;
    slot.maxLife = 2.4 + Math.random() * 2.0;
    slot.color.setHex(layer === 1 ? 0xff8232 : layer === 2 ? 0x9ce8ff : 0xc07cff);
    slot.gravity = 0;
  }

  private showSlashArc(radius: number, hex: number): void {
    const mat = this.slashArcMesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(hex);
    mat.opacity = 0.72;
    this.slashArcMesh.scale.setScalar(radius / 2.9);
    this.slashArcMesh.position.set(this.playerX, 1.05, this.playerZ);
    this.slashArcMesh.rotation.y = this.playerRotY - Math.PI / 2;
    this.slashArcTimer = 0.16;
  }

  private spawnFloatingText(x: number, y: number, z: number, text: string, color: string, isCrit: boolean): void {
    if (this.floatingTexts.length > 18) this.floatingTexts.shift();
    this.floatingTexts.push({
      id: ++this.floatingTextSeq,
      text,
      worldX: x + (Math.random() - 0.5) * 0.6,
      worldY: y,
      worldZ: z,
      color,
      isCrit,
      age: 0,
      maxAge: 0.85,
    });
  }

  private showVoiceLine(speaker: string, text: string): void {
    this.voiceSubtitle = { speaker, text, timer: 3.2 };
  }

  private elementColorCss(el: ElementType): string {
    if (el === 'ember') return '#ff944d';
    if (el === 'frost') return '#6be3ff';
    return '#c98aff';
  }

  private findNearestEnemy(x: number, z: number, maxDist: number): ActiveEnemy | null {
    let best: ActiveEnemy | null = null;
    let bestD = maxDist;
    for (const en of this.enemies) {
      if (en.state === 'ko') continue;
      const d = Math.hypot(en.x - x, en.z - z);
      if (d < bestD) {
        bestD = d;
        best = en;
      }
    }
    return best;
  }

  private recordActionFrame(
    action: 'idle' | 'move' | 'light' | 'heavy' | 'skill1' | 'skill2' | 'dodge',
    attackTriggered: boolean,
    damageScale: number,
  ): void {
    this.echoRecorder.pushFrame({
      x: this.playerX,
      y: 0,
      z: this.playerZ,
      rotY: this.playerRotY,
      action,
      attackTriggered,
      damageScale,
      timestamp: this.recordClock,
    });
  }

  // === Main Frame Tick ===
  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.screenState === 'title') {
      this.updateTitleScene(dt);
    } else if (this.screenState === 'playing' && !this.simPaused) {
      this.updateGameplay(dt);
    }

    this.updateParticles(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private updateTitleScene(dt: number): void {
    const t = performance.now() * 0.001;
    this.titleOrbitAngle += dt * 0.14;
    const radius = 11.2;
    const cx = 1.6 + Math.sin(this.titleOrbitAngle) * radius;
    const cz = 1.5 + Math.cos(this.titleOrbitAngle) * radius;
    this.camera.position.set(cx, 5.2 + Math.sin(this.titleOrbitAngle * 1.5) * 0.45, cz);
    this.camera.lookAt(1.8, 2.3, -1.2);

    if (this.titleBellProp) {
      const bellPivot = this.titleBellProp.getObjectByName('sanctuary_bell_pivot');
      if (bellPivot) {
        bellPivot.rotation.z = Math.sin(t * 0.85) * 0.085;
      }
    }
    if (this.sanctuaryMesh) {
      const flame = this.sanctuaryMesh.getObjectByName('campfire_flame');
      if (flame) {
        const pulse = 0.9 + Math.sin(t * 9.0) * 0.15;
        flame.scale.set(pulse, 0.88 + Math.cos(t * 11.5) * 0.22, pulse);
        flame.rotation.y = Math.sin(t * 3.8) * 0.25;
      }
    }
    if (this.playerRig) {
      this.playerRig.bodyGroup.position.y = Math.sin(t * 2.4) * 0.035;
      this.playerRig.torsoGroup.rotation.x = Math.sin(t * 1.8) * 0.03;
      this.playerRig.rightArmPivot.rotation.x = -0.14 + Math.sin(t * 2.1) * 0.06;
      this.playerRig.leftArmPivot.rotation.x = 0.08 - Math.sin(t * 2.1) * 0.05;
      this.playerRig.capePivot.rotation.x = 0.14 + Math.sin(t * 2.9) * 0.08;
    }
    if (this.titleGhostRig) {
      this.titleGhostRig.bodyGroup.position.y = 0.1 + Math.sin(t * 3.1 + 1.2) * 0.07;
      this.titleGhostRig.capePivot.rotation.x = 0.2 + Math.cos(t * 3.4) * 0.1;
      this.titleGhostRig.rightArmPivot.rotation.x = -0.25 + Math.sin(t * 2.6) * 0.08;
    }
    this.accentPointLight.intensity = 5.4 + Math.sin(t * 10.5) * 0.9;
    if (Math.random() < 0.45) this.spawnAmbientParticle();
  }

  private updateGameplay(dt: number): void {
    // Hitstop & Slow-mo
    let timeScale = 1.0;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      timeScale = 0.05;
    } else if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      timeScale = 0.35;
    }
    const simDt = dt * timeScale;
    this.runTimeSec += dt;
    this.recordClock += simDt;

    // Cooldowns & timers
    this.attackCooldown = Math.max(0, this.attackCooldown - simDt);
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    this.iframeTimer = Math.max(0, this.iframeTimer - simDt);
    this.blockTimer = Math.max(0, this.blockTimer - simDt);
    this.ashDomainTimer = Math.max(0, this.ashDomainTimer - simDt);
    this.skill1Cd = Math.max(0, this.skill1Cd - simDt);
    this.skill2Cd = Math.max(0, this.skill2Cd - simDt);
    this.ultCd = Math.max(0, this.ultCd - simDt);
    this.hitFlashPlayer = Math.max(0, this.hitFlashPlayer - dt);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.6);

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= simDt;
      if (this.comboResetTimer <= 0) {
        this.comboStep = 0;
        this.comboCount = 0;
      }
    }

    if (this.dodgeCharges < 2) {
      this.dodgeRechargeTimer += simDt;
      if (this.dodgeRechargeTimer >= this.stats.dodgeCooldown) {
        this.dodgeRechargeTimer = 0;
        this.dodgeCharges++;
      }
    }

    if (this.stats.hpDrainPerSec > 0 && this.playerHp > 1) {
      this.playerHp = Math.max(1, this.playerHp - this.stats.hpDrainPerSec * simDt);
    }

    if (this.voiceSubtitle) {
      this.voiceSubtitle.timer -= dt;
      if (this.voiceSubtitle.timer <= 0) this.voiceSubtitle = null;
    }

    if (this.slashArcTimer > 0) {
      this.slashArcTimer -= dt;
      const mat = this.slashArcMesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (this.slashArcTimer / 0.16) * 0.72);
    }

    // Raycast cursor to ground plane for smooth mouse aiming
    this.raycaster.setFromCamera(_v1.set(this.mouseNdcX, this.mouseNdcY, 0.5) as unknown as THREE.Vector2, this.camera);
    if (this.raycaster.ray.intersectPlane(this.groundPlane, _v2)) {
      this.mouseWorldX = _v2.x;
      this.mouseWorldZ = _v2.z;
    }

    // Consume one-shot inputs (respecting custom keybinds)
    const kb = this.settings.keybinds;
    if (this.keysJustPressed.has('Digit1')) this.triggerElementSwitch('ember');
    if (this.keysJustPressed.has('Digit2')) this.triggerElementSwitch('frost');
    if (this.keysJustPressed.has('Digit3')) this.triggerElementSwitch('void');
    if (this.keysJustPressed.has(kb?.dodge ?? 'Space') || this.keysJustPressed.has('ShiftLeft')) this.performDodge();
    if (this.keysJustPressed.has(kb?.skill1 ?? 'KeyQ')) this.castSkill1();
    if (this.keysJustPressed.has(kb?.skill2 ?? 'KeyE')) this.castSkill2();
    if (this.keysJustPressed.has(kb?.ultimate ?? 'KeyR')) this.castUltimate();
    if (this.keysJustPressed.has(kb?.detonate ?? 'KeyX')) this.detonateAllEchoes();
    if (this.keysJustPressed.has(kb?.lockOn ?? 'Tab') || this.keysJustPressed.has('KeyC')) {
      const near = this.findNearestEnemy(this.playerX, this.playerZ, 18);
      this.lockedEnemyUid = near && near.uid !== this.lockedEnemyUid ? near.uid : null;
    }
    if (this.keysJustPressed.has('KeyG')) {
      this.tryContextInteract();
    }

    // 輕重擊輸入緩衝（0.24 秒）：避免冷卻尾聲按鍵被吞，讓連段與重擊銜接更跟手
    this.bufferedLightTimer = Math.max(0, this.bufferedLightTimer - simDt);
    this.bufferedHeavyTimer = Math.max(0, this.bufferedHeavyTimer - simDt);
    if (this.mouseLeftJustPressed || this.keysJustPressed.has('KeyJ')) {
      this.bufferedLightTimer = 0.24;
    }
    if (this.mouseRightJustPressed || this.keysJustPressed.has('KeyK')) {
      this.bufferedHeavyTimer = 0.24;
    }

    if ((this.bufferedHeavyTimer > 0) && this.attackCooldown <= 0) {
      this.bufferedHeavyTimer = 0;
      this.bufferedLightTimer = 0;
      this.aimPlayerBeforeAttack();
      this.performHeavyAttack();
    } else if ((this.bufferedLightTimer > 0 || this.mouseLeftDown || this.touchAttackHeld || this.keysHeld.has('KeyJ')) && this.attackCooldown <= 0) {
      this.bufferedLightTimer = 0;
      this.aimPlayerBeforeAttack();
      this.performLightAttack();
    }

    this.keysJustPressed.clear();
    this.mouseLeftJustPressed = false;
    this.mouseRightJustPressed = false;

    // Player Movement & Physics (Keyboard + Virtual Joystick blended)
    let moveX = this.virtualMoveX;
    let moveZ = this.virtualMoveZ;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveZ += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveX += 1;

    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 1.0) {
      moveX /= moveLen;
      moveZ /= moveLen;
    }

    // Room hazard speed modifier (blood pool slow)
    let speedMult = 1.0;
    if (this.currentRoom.hazard === 'blood_slow' && Math.hypot(this.playerX, this.playerZ) > this.roomHalfW * 0.65) {
      speedMult = 0.8;
    }

    if (this.dodgeActiveTimer > 0) {
      this.dodgeActiveTimer -= simDt;
      this.playerVx = this.dodgeDirX * 16.5;
      this.playerVz = this.dodgeDirZ * 16.5;
    } else {
      const targetVx = moveX * this.stats.moveSpeed * speedMult;
      const targetVz = moveZ * this.stats.moveSpeed * speedMult;
      const accel = this.currentRoom.hazard === 'ice_slide' ? 5.2 : 16.0;
      const factor = 1 - Math.exp(-accel * simDt);
      this.playerVx += (targetVx - this.playerVx) * factor;
      this.playerVz += (targetVz - this.playerVz) * factor;
    }

    const prevPlayerX = this.playerX;
    const prevPlayerZ = this.playerZ;
    this.playerX += this.playerVx * simDt;
    this.playerZ += this.playerVz * simDt;
    this.resolveArenaCollisions(true);
    if (this.isTutorialMode) {
      const stepDist = Math.hypot(this.playerX - prevPlayerX, this.playerZ - prevPlayerZ);
      if (stepDist > 0.005) {
        this.recordTutorialEvent({ type: 'move', meters: stepDist });
      }
      // 教學關魂火自動補充，讓玩家無須卡魂火即可測試技能
      if (this.playerSoulfire < 75) {
        this.playerSoulfire = Math.min(75, this.playerSoulfire + simDt * 18);
      }
    }

    // Facing direction (locked enemy -> movement -> mouse)
    const locked = this.enemies.find((e) => e.uid === this.lockedEnemyUid && e.state !== 'ko');
    if (locked) {
      this.playerRotY = Math.atan2(locked.x - this.playerX, locked.z - this.playerZ);
    } else if (moveLen > 0.08 && this.attackAnimTimer <= 0) {
      const desiredRot = Math.atan2(moveX, moveZ);
      let diff = desiredRot - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * (1 - Math.exp(-14 * dt));
    }

    // 玩家完整骨骼動畫狀態機（待機／步行／閃避／輕重擊／技能／受擊／倒地／死亡）
    this.playerHurtTimer = Math.max(0, this.playerHurtTimer - simDt);
    this.playerKnockdownTimer = Math.max(0, this.playerKnockdownTimer - simDt);
    this.playerSkillAnimTimer = Math.max(0, this.playerSkillAnimTimer - simDt);

    if (this.playerRig) {
      const nowSec = performance.now() * 0.001;
      const speed = Math.hypot(this.playerVx, this.playerVz);
      const speedRatio = Math.min(1, speed / Math.max(1, this.stats.moveSpeed));
      this.gaitPhase += speed * simDt * 1.85;
      const stride = Math.sin(this.gaitPhase) * 0.72 * speedRatio;

      this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
      this.playerRig.root.rotation.y = this.playerRotY;

      if (this.playerHp <= 0) {
        // 死亡倒地姿態
        this.playerRig.bodyGroup.rotation.x = -Math.PI * 0.46;
        this.playerRig.bodyGroup.position.y = -0.35;
        this.playerRig.rightArmPivot.rotation.x = 0.9;
        this.playerRig.leftArmPivot.rotation.x = 0.75;
      } else if (this.playerKnockdownTimer > 0) {
        // 重擊倒地／大硬直姿態（重傷後彈起）
        const kdProg = this.playerKnockdownTimer / 0.34;
        this.playerRig.bodyGroup.rotation.x = -0.78 * kdProg;
        this.playerRig.bodyGroup.position.y = -0.22 * kdProg;
        this.playerRig.torsoGroup.rotation.x = -0.35 * kdProg;
        this.playerRig.rightArmPivot.rotation.x = 0.85 * kdProg;
        this.playerRig.leftArmPivot.rotation.x = 0.85 * kdProg;
        this.playerRig.leftLegPivot.rotation.x = -0.45 * kdProg;
        this.playerRig.rightLegPivot.rotation.x = -0.3 * kdProg;
      } else {
        this.playerRig.bodyGroup.rotation.x *= 0.8;
        this.playerRig.bodyGroup.position.y =
          speed > 0.4 ? Math.abs(Math.sin(this.gaitPhase)) * 0.1 : Math.sin(nowSec * 2.5) * 0.025;

        // Legs & Cape
        this.playerRig.leftLegPivot.rotation.x = stride;
        this.playerRig.rightLegPivot.rotation.x = -stride;
        this.playerRig.capePivot.rotation.x =
          0.12 + speedRatio * 0.45 + (this.dodgeActiveTimer > 0 ? 0.55 : 0) + Math.sin(nowSec * 5.2) * 0.05;

        if (this.dodgeActiveTimer > 0) {
          // 閃避低身衝刺姿態
          this.playerRig.torsoGroup.rotation.x = 0.56;
          this.playerRig.torsoGroup.rotation.y = 0;
          this.playerRig.rightArmPivot.rotation.x = 0.65;
          this.playerRig.leftArmPivot.rotation.x = 0.65;
          this.playerRig.weaponPivot.rotation.y = 0;
          if (Math.random() < 0.45) {
            this.burstParticles(this.playerX, 0.7, this.playerZ, 0x56c2e8, 2, 2.2);
          }
        } else if (this.playerHurtTimer > 0 && this.attackAnimTimer <= 0) {
          // 受擊後仰護胸姿態
          const hurtAmt = this.playerHurtTimer / 0.24;
          this.playerRig.torsoGroup.rotation.x = -0.36 * hurtAmt;
          this.playerRig.torsoGroup.rotation.y = 0.24 * hurtAmt;
          this.playerRig.rightArmPivot.rotation.x = -0.55 * hurtAmt;
          this.playerRig.leftArmPivot.rotation.x = -0.85 * hurtAmt;
        } else if (this.playerSkillAnimTimer > 0) {
          // 技能舉劍釋放姿態
          const sp = 1 - this.playerSkillAnimTimer / 0.32;
          this.playerRig.torsoGroup.rotation.x = sp < 0.4 ? -0.22 : 0.25;
          this.playerRig.rightArmPivot.rotation.x = sp < 0.4 ? -2.1 : 0.65;
          this.playerRig.leftArmPivot.rotation.x = -1.1 * Math.sin(sp * Math.PI);
          this.playerRig.weaponPivot.rotation.y = Math.sin(sp * Math.PI) * -1.4;
        } else if (this.attackAnimTimer > 0) {
          if (this.lastAttackWasHeavy) {
            const p = 1 - this.attackAnimTimer / 0.36;
            const cleave = p < 0.35 ? -2.2 * (p / 0.35) : -2.2 + ((p - 0.35) / 0.65) * 3.1;
            this.playerRig.torsoGroup.rotation.x = p < 0.35 ? -0.18 : 0.34;
            this.playerRig.torsoGroup.rotation.y = 0.2;
            this.playerRig.rightArmPivot.rotation.x = cleave;
            this.playerRig.leftArmPivot.rotation.x = cleave * 0.5;
            this.playerRig.weaponPivot.rotation.y = Math.sin(p * Math.PI) * -0.9;
          } else {
            const p = 1 - this.attackAnimTimer / 0.24;
            const dir = this.lastAttackCombo === 1 ? -1 : 1;
            const swing = Math.sin(p * Math.PI);
            this.playerRig.torsoGroup.rotation.x = 0.14;
            this.playerRig.torsoGroup.rotation.y = dir * (p - 0.5) * 1.15;
            this.playerRig.rightArmPivot.rotation.x = -0.85 * swing;
            this.playerRig.leftArmPivot.rotation.x = this.lastAttackCombo === 1 ? -0.95 * swing : 0.35 * swing;
            this.playerRig.weaponPivot.rotation.y = dir * swing * -1.85;
          }
        } else {
          // 待機／步行自然擺臂
          this.playerRig.torsoGroup.rotation.x = speedRatio * 0.16;
          this.playerRig.torsoGroup.rotation.y *= 0.82;
          this.playerRig.rightArmPivot.rotation.x = -stride * 0.62 - 0.12;
          this.playerRig.leftArmPivot.rotation.x = stride * 0.62;
          this.playerRig.weaponPivot.rotation.y *= 0.82;
        }
      }

      for (const m of this.playerRig.hitFlashMaterials) {
        m.emissive.setHex(this.hitFlashPlayer > 0 ? 0xffffff : 0x000000);
        m.emissiveIntensity = this.hitFlashPlayer > 0 ? 0.9 : 0;
      }
    }

    // Record Echo sliding 6s frame buffer at 25Hz + update live cyan Echo Path Ribbon
    this.recordAccum += simDt;
    if (this.recordAccum >= 0.04) {
      this.recordAccum = 0;
      this.recordActionFrame(moveLen > 0.1 ? 'move' : 'idle', false, 0);
      const frames = this.echoRecorder.snapshot();
      const count = Math.min(180, frames.length);
      for (let i = 0; i < count; i++) {
        this.echoTrailPositions[i * 3] = frames[i].x;
        this.echoTrailPositions[i * 3 + 1] = 0.14;
        this.echoTrailPositions[i * 3 + 2] = frames[i].z;
      }
      const geo = this.echoTrailLine.geometry as THREE.BufferGeometry;
      geo.setDrawRange(0, count > 1 ? count : 0);
      geo.attributes.position.needsUpdate = true;
    }

    // Update Echoes, Enemies, Projectiles, Hazards
    this.updateEchoes(simDt);
    this.updateEnemies(simDt);
    this.updateProjectiles(simDt);
    this.updateHazards(simDt);

    // Check Boss 1 P3 Rising Magma & Boss 2 P3 Blizzard
    this.updateBossEnvironmentHazards(simDt);

    // Check auto-portal walk-in when room cleared
    if (this.roomCleared && this.playerZ < -this.roomHalfD + 2.2 && Math.abs(this.playerX) < 2.6) {
      this.playerZ = -this.roomHalfD + 2.8;
      this.callbacks.onRequestInteract('portal');
    }

    // Sanctuary prop animation
    if (this.sanctuaryMesh) {
      const orb = this.sanctuaryMesh.getObjectByName('shrine_orb');
      if (orb) {
        orb.rotation.y += dt * 1.4;
        orb.position.y = 2.3 + Math.sin(performance.now() * 0.003) * 0.18;
      }
      const flame = this.sanctuaryMesh.getObjectByName('campfire_flame');
      if (flame) {
        const p = 0.9 + Math.sin(performance.now() * 0.01) * 0.15;
        flame.scale.set(p, p * 1.05, p);
      }
    }

    // 動作相機深化：跟隨慣性、Boss 招式後縮、鎖定目標視角平衡與受擊方向回饋
    const bossTelegraphing = this.enemies.some((e) => e.def.tier === 'boss' && (e.state === 'telegraph' || e.state === 'attack'));
    const targetZoom =
      (this.currentRoom.type === 'boss' ? 1.8 : 0) +
      (bossTelegraphing ? 2.4 : 0) +
      (this.ashDomainTimer > 4.5 || this.playerSkillAnimTimer > 0 ? 1.1 : 0) +
      (locked ? 1.0 : 0);
    this.cameraZoomOffset += (targetZoom - this.cameraZoomOffset) * (1 - Math.exp(-4.5 * dt));
    this.cameraKickX *= Math.exp(-10 * dt);
    this.cameraKickZ *= Math.exp(-10 * dt);

    const camDist = (this.enemies.length > 0 ? 13.2 : 11.4) + this.cameraZoomOffset;
    const camHeight = (this.enemies.length > 0 ? 12.0 : 10.2) + this.cameraZoomOffset * 0.72;
    const lookTargetX = locked
      ? this.playerX * 0.72 + locked.x * 0.28
      : this.playerX + this.playerVx * 0.14;
    const lookTargetZ = locked
      ? this.playerZ * 0.72 + locked.z * 0.28
      : this.playerZ - 1.5 + this.playerVz * 0.14;

    const targetCamX = lookTargetX * 0.88;
    const targetCamZ = lookTargetZ + camDist;
    const damp = 1 - Math.exp(-7.2 * dt);
    this.camPos.x += (targetCamX - this.camPos.x) * damp;
    this.camPos.y += (camHeight - this.camPos.y) * damp;
    this.camPos.z += (targetCamZ - this.camPos.z) * damp;

    this.camLook.x += (lookTargetX - this.camLook.x) * damp;
    this.camLook.z += (lookTargetZ - this.camLook.z) * damp;

    const shakeScale = this.settings.cameraShake / 100;
    const shakeMag = this.cameraTrauma * this.cameraTrauma * shakeScale * 0.9;
    const sx = (Math.random() - 0.5) * shakeMag + this.cameraKickX * shakeScale;
    const sy = (Math.random() - 0.5) * shakeMag;
    const sz = this.cameraKickZ * shakeScale;
    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z + sz);
    this.camera.lookAt(this.camLook);
    this.camera.rotation.z += (Math.random() - 0.5) * this.cameraTrauma * this.cameraTrauma * shakeScale * 0.025;

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].age += dt;
      this.floatingTexts[i].worldY += dt * 1.4;
      if (this.floatingTexts[i].age >= this.floatingTexts[i].maxAge) {
        this.floatingTexts.splice(i, 1);
      }
    }

    if (Math.random() < 0.35) this.spawnAmbientParticle();

    // Emit throttled HUD snapshot (~10Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private aimPlayerBeforeAttack(): void {
    const locked = this.enemies.find((e) => e.uid === this.lockedEnemyUid && e.state !== 'ko');
    if (locked) {
      this.playerRotY = Math.atan2(locked.x - this.playerX, locked.z - this.playerZ);
      return;
    }
    const near = this.findNearestEnemy(this.playerX, this.playerZ, 5.5);
    if (near) {
      this.playerRotY = Math.atan2(near.x - this.playerX, near.z - this.playerZ);
    } else {
      this.playerRotY = Math.atan2(this.mouseWorldX - this.playerX, this.mouseWorldZ - this.playerZ);
    }
  }

  private resolveArenaCollisions(isPlayer: boolean): void {
    const pad = 1.0;
    this.playerX = Math.max(-this.roomHalfW + pad, Math.min(this.roomHalfW - pad, this.playerX));
    this.playerZ = Math.max(-this.roomHalfD + pad, Math.min(this.roomHalfD - pad, this.playerZ));

    if (!isPlayer) return;
    for (const obs of this.obstacles) {
      if (obs.destroyed) continue;
      const dx = this.playerX - obs.x;
      const dz = this.playerZ - obs.z;
      const dist = Math.hypot(dx, dz);
      const minDist = obs.radius + 0.6;
      if (dist < minDist && dist > 0.001) {
        this.playerX = obs.x + (dx / dist) * minDist;
        this.playerZ = obs.z + (dz / dist) * minDist;
      }
    }
  }

  private updateEchoes(dt: number): void {
    const speedMult = this.stats.echoPlaybackSpeed * (this.ashDomainTimer > 0 ? 1.3 : 1.0);
    if (this.echoAwakenVoiceCd > 0) this.echoAwakenVoiceCd = Math.max(0, this.echoAwakenVoiceCd - dt);
    if (this.resonanceVoiceCd > 0) this.resonanceVoiceCd = Math.max(0, this.resonanceVoiceCd - dt);

    // 自動覺醒計時：僅於未肅清的戰鬥房且友善殘影未滿上限時蓄能；教學關前 3 步先聚焦基礎動作，第 4 步起以 3.0 秒節奏引導殘影覺醒
    const friendlyCount = this.activeEchoes.filter((e) => !e.isHostileClone).length;
    const tutorialEchoEnabled =
      !this.isTutorialMode || (this.tutorialState !== null && this.tutorialState.stepIndex >= 3);
    const effectiveAwakenInterval =
      this.isTutorialMode && this.tutorialState && this.tutorialState.stepIndex <= 4
        ? 3.0
        : this.stats.echoAwakenInterval;

    if (!this.roomCleared && tutorialEchoEnabled && friendlyCount < this.stats.maxEchoes) {
      this.echoAwakenTimer += dt;
      if (this.echoAwakenTimer >= effectiveAwakenInterval) {
        this.echoAwakenTimer = 0;
        this.triggerAutoEchoAwaken();
      }
    } else {
      this.echoAwakenTimer = 0;
    }

    let nearAny = false;

    for (let i = this.activeEchoes.length - 1; i >= 0; i--) {
      const ec = this.activeEchoes[i];
      ec.prevX = ec.x;
      ec.prevZ = ec.z;
      ec.elapsed += dt * speedMult;
      ec.attackCooldown = Math.max(0, ec.attackCooldown - dt);
      ec.actionAnimTimer = Math.max(0, ec.actionAnimTimer - dt);

      if (ec.isStolen) {
        ec.stolenTimer -= dt;
        if (ec.stolenTimer <= 0) ec.isStolen = false;
      }

      let sampledFrame: EchoFrame | null = null;
      if (ec.isHostileClone) {
        // Boss 3 P3 mirrored clone hunts player!
        const dx = this.playerX - ec.x;
        const dz = this.playerZ - ec.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.8) {
          ec.x += (dx / dist) * 5.4 * dt;
          ec.z += (dz / dist) * 5.4 * dt;
          ec.rotY = Math.atan2(dx, dz);
          ec.lastAction = 'move';
        } else if (ec.attackCooldown <= 0) {
          ec.attackCooldown = 1.2;
          ec.actionAnimTimer = 0.28;
          ec.lastAction = 'light';
          this.damagePlayer(14);
        }
      } else if (this.stats.echoChaseEnemies && !ec.isStolen) {
        // Relic R24 / Talent TE_5_0 / Faceless: auto-chase nearest enemy
        const nearEn = this.findNearestEnemy(ec.x, ec.z, 16);
        if (nearEn) {
          const dx = nearEn.x - ec.x;
          const dz = nearEn.z - ec.z;
          const d = Math.hypot(dx, dz);
          if (d > 2.2) {
            ec.x += (dx / d) * 4.8 * dt;
            ec.z += (dz / d) * 4.8 * dt;
            ec.rotY = Math.atan2(dx, dz);
            ec.lastAction = 'move';
          } else {
            ec.lastAction = 'idle';
          }
        }
      } else {
        // 精準重演 6 秒錄製軌跡並同步錄製當下的動作姿態與攻勢節拍
        const totalTrack = Math.max(0.5, ec.frames[ec.frames.length - 1].timestamp);
        const sampleT = ec.elapsed % totalTrack;
        if (sampleT < ec.lastStrikeBeatTime) {
          ec.lastStrikeBeatTime = -1;
        }
        sampledFrame = sampleEchoFrameAt(ec.frames, sampleT);
        if (sampledFrame) {
          ec.x = Math.max(-this.roomHalfW + 1, Math.min(this.roomHalfW - 1, sampledFrame.x));
          ec.z = Math.max(-this.roomHalfD + 1, Math.min(this.roomHalfD - 1, sampledFrame.z));
          ec.rotY = sampledFrame.rotY;
          ec.lastAction = sampledFrame.action;
        }
      }

      // 依實際位移速度驅動殘影步態，避免原地滑步並忠實重演閃避／重擊／技能姿態
      const moveSpeed = Math.hypot(ec.x - ec.prevX, ec.z - ec.prevZ) / Math.max(0.001, dt);
      const strideRatio = Math.min(1, moveSpeed / 6.2);
      ec.echoGaitPhase += moveSpeed * dt * 1.9;
      const echoStride = Math.sin(ec.echoGaitPhase) * 0.65 * strideRatio;

      ec.rig.root.position.set(ec.x, 0, ec.z);
      ec.rig.root.rotation.y = ec.rotY;
      ec.rig.bodyGroup.position.y = 0.06 + (strideRatio > 0.12 ? Math.abs(Math.sin(ec.echoGaitPhase)) * 0.08 : Math.sin(ec.elapsed * 4.2) * 0.04);
      ec.rig.leftLegPivot.rotation.x = echoStride;
      ec.rig.rightLegPivot.rotation.x = -echoStride;
      ec.rig.capePivot.rotation.x =
        0.16 + strideRatio * 0.42 + (ec.lastAction === 'dodge' ? 0.5 : 0) + Math.cos(ec.elapsed * 6.0) * 0.08;

      // 殘影同步攻擊節拍：優先對齊錄影幀中的攻擊／技能時刻，無敵人時亦重演揮刃動作
      const recordedStrikeNow =
        sampledFrame !== null &&
        sampledFrame.attackTriggered &&
        sampledFrame.timestamp - ec.lastStrikeBeatTime >= 0.22;

      if (!ec.isHostileClone && ec.isStolen && ec.attackCooldown <= 0) {
        ec.attackCooldown = 1.4;
        ec.actionAnimTimer = 0.24;
        const dx = this.playerX - ec.x;
        const dz = this.playerZ - ec.z;
        const d = Math.max(0.1, Math.hypot(dx, dz));
        this.spawnProjectile(ec.x, 1.1, ec.z, (dx / d) * 11, (dz / d) * 11, 0.35, 9, false, 'void');
      } else if (!ec.isHostileClone && !ec.isStolen) {
        if (recordedStrikeNow && sampledFrame) {
          ec.lastStrikeBeatTime = sampledFrame.timestamp;
          ec.actionAnimTimer = sampledFrame.action === 'heavy' || sampledFrame.action === 'skill2' ? 0.34 : 0.24;
          ec.attackCooldown = 0.32;
          const strikeRange = sampledFrame.action === 'heavy' || sampledFrame.action === 'skill1' || sampledFrame.action === 'skill2' ? 4.6 : 3.8;
          const strikeDmg = Math.max(10, Math.round(10 * Math.max(1, sampledFrame.damageScale)));
          const target = this.findNearestEnemy(ec.x, ec.z, strikeRange);
          if (target) {
            this.damageEnemy(target, strikeDmg, ec.element, sampledFrame.action === 'heavy', true, 0.4);
          }
          this.burstParticles(ec.x, 1.0, ec.z, getElementHex(ec.element), sampledFrame.action === 'heavy' ? 9 : 5, 3.6);
        } else if (ec.attackCooldown <= 0) {
          const target = this.findNearestEnemy(ec.x, ec.z, 3.8);
          if (target) {
            ec.attackCooldown = 0.72;
            ec.actionAnimTimer = 0.24;
            this.damageEnemy(target, 12, ec.element, false, true, 0.3);
            this.burstParticles(ec.x, 1.0, ec.z, getElementHex(ec.element), 5, 3.0);
          }
        }
      }

      if (ec.lastAction === 'dodge') {
        ec.rig.torsoGroup.rotation.x = 0.52;
        ec.rig.rightArmPivot.rotation.x = 0.6;
        ec.rig.leftArmPivot.rotation.x = 0.6;
        ec.rig.weaponPivot.rotation.y *= 0.8;
      } else if (ec.actionAnimTimer > 0) {
        const heavyStyle = ec.lastAction === 'heavy' || ec.lastAction === 'skill1' || ec.lastAction === 'skill2';
        ec.rig.weaponPivot.rotation.y = heavyStyle ? -1.85 : -1.45;
        ec.rig.rightArmPivot.rotation.x = heavyStyle ? -1.55 : -1.05;
        ec.rig.leftArmPivot.rotation.x = heavyStyle ? -0.9 : 0.3;
        ec.rig.torsoGroup.rotation.y = 0.45;
        ec.rig.torsoGroup.rotation.x = 0.18;
      } else {
        ec.rig.torsoGroup.rotation.x = strideRatio * 0.14;
        ec.rig.torsoGroup.rotation.y *= 0.82;
        ec.rig.weaponPivot.rotation.y *= 0.82;
        ec.rig.rightArmPivot.rotation.x = -echoStride * 0.55 - 0.1;
        ec.rig.leftArmPivot.rotation.x = echoStride * 0.55;
      }

      // Boss 1 P3: Echo trail drops glowing Safe Zone stones!
      if (!ec.isHostileClone && this.lavaRisingActive) {
        ec.safeTrailTimer -= dt;
        if (ec.safeTrailTimer <= 0) {
          ec.safeTrailTimer = 1.3;
          this.spawnHazardZone(ec.x, ec.z, 3.0, 4.5, 'lava_safe', 0, 0x57f0c8);
        }
      }

      // 共鳴判定（半徑 3.5 公尺，與腳下青色共鳴光環完全對應）
      if (!ec.isHostileClone && !ec.isStolen && Math.hypot(ec.x - this.playerX, ec.z - this.playerZ) <= 3.5) {
        nearAny = true;
      }

      // Dissipate or auto-detonate when duration expires
      if (ec.elapsed >= ec.duration && !ec.isHostileClone) {
        if (this.settings.autoDetonateEcho) {
          this.applyAoEPlayerDamage(ec.x, ec.z, this.stats.echoDetonateRadius, this.stats.echoDetonateDamage, ec.element, true, 3.5);
          this.burstParticles(ec.x, 1.0, ec.z, getElementHex(ec.element), 18, 7.0);
          this.removeEcho(ec, true);
        } else {
          this.removeEcho(ec, false);
        }
      }
    }

    if (nearAny && !this.inResonance) {
      this.callbacks.onLoreUnlocked('N03');
      if (this.resonanceVoiceCd <= 0) {
        this.resonanceVoiceCd = 10.0;
        this.showVoiceLine(CHARACTERS[this.characterId].name, CHARACTERS[this.characterId].voiceLines.resonance);
      }
      if (this.isTutorialMode && this.tutorialState && this.tutorialState.stepIndex === 4 && !this.tutorialState.resonanceTouched) {
        const tutCopy = getTutorialFloatingCopy(this.settings.locale);
        this.spawnFloatingText(this.playerX, 2.3, this.playerZ, tutCopy.resonanceActive, '#7ce2ff', false);
      }
      this.recordTutorialEvent({ type: 'resonance' });
    }
    this.inResonance = nearAny;
  }

  private updateEnemies(dt: number): void {
    // Count active attack tokens (crowd fairness cap = 3)
    let activeAttackers = 0;
    for (const en of this.enemies) {
      if (en.hasAttackToken && en.state !== 'ko') activeAttackers++;
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];

      // KO Topple & Dissolve transition
      if (en.state === 'ko') {
        en.koTimer -= dt;
        en.rig.bodyGroup.rotation.x = Math.min(Math.PI * 0.48, en.rig.bodyGroup.rotation.x + dt * 4.5);
        en.rig.root.scale.setScalar(Math.max(0.05, en.koTimer / 0.42));
        if (en.koTimer <= 0) {
          this.entityGroup.remove(en.rig.root);
          this.fxGroup.remove(en.telegraphRing);
          this.enemies.splice(i, 1);
        }
        continue;
      }

      // Hit flash decay
      if (en.hitFlashTimer > 0) {
        en.hitFlashTimer -= dt;
        for (const m of en.rig.hitFlashMaterials) {
          m.emissive.setHex(en.hitFlashTimer > 0 ? 0xffffff : 0x000000);
          m.emissiveIntensity = en.hitFlashTimer > 0 ? 1.1 : 0;
        }
      }

      // Burn DOT
      if (en.burnTimer > 0) {
        en.burnTimer -= dt;
        en.hp = Math.max(1, en.hp - en.burnDps * dt);
      }

      // Freeze / Enrage
      if (en.enrageTimer > 0) en.enrageTimer -= dt;
      if (en.freezeTimer > 0) {
        en.freezeTimer -= dt;
        en.telegraphRing.visible = false;
        continue;
      }

      en.attackCd = Math.max(0, en.attackCd - dt);

      // Apply knockback velocity damping
      en.x += en.vx * dt;
      en.z += en.vz * dt;
      en.vx *= Math.exp(-8 * dt);
      en.vz *= Math.exp(-8 * dt);

      // Determine target via Echo Interaction Type A / B / C / D
      let targetX = this.playerX;
      let targetZ = this.playerZ;
      let targetingEcho: ActiveEcho | null = null;

      const echoType =
        en.def.echoInteraction === 'BOSS_MIXED'
          ? en.phase === 1
            ? 'A'
            : 'C'
          : en.def.echoInteraction;

      if (echoType !== 'C') {
        let bestD = echoType === 'A' ? this.stats.echoTauntRadius : 14.0;
        for (const ec of this.activeEchoes) {
          if (ec.isHostileClone || ec.isStolen) continue;
          const d = Math.hypot(ec.x - en.x, ec.z - en.z);
          if (d < bestD) {
            bestD = d;
            targetingEcho = ec;
          }
        }
      }

      if (targetingEcho) {
        targetX = targetingEcho.x;
        targetZ = targetingEcho.z;
      }

      const dx = targetX - en.x;
      const dz = targetZ - en.z;
      const dist = Math.hypot(dx, dz);

      if (en.state === 'patrol') {
        // 巡邏狀態：緩步徘徊，進入警戒距離即轉入偵測狀態
        en.telegraphRing.visible = false;
        en.patrolAngle += dt * 0.9;
        const pSpd = Math.min(1.6, en.def.moveSpeed * 0.35);
        en.x += Math.cos(en.patrolAngle) * pSpd * dt;
        en.z += Math.sin(en.patrolAngle) * pSpd * dt;
        en.rotY = Math.atan2(Math.cos(en.patrolAngle), Math.sin(en.patrolAngle));
        if (dist <= 10.5 || targetingEcho !== null || en.hp < en.maxHp) {
          en.state = 'alert';
          en.stateTimer = 0.24;
        }
      } else if (en.state === 'alert') {
        // 偵測轉場：轉向鎖定目標並進入追擊
        en.telegraphRing.visible = false;
        en.rotY = Math.atan2(dx, dz);
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) en.state = 'chase';
      } else if (en.state === 'stagger') {
        en.stateTimer -= dt;
        en.telegraphRing.visible = false;
        en.hasAttackToken = false;
        if (en.stateTimer <= 0) en.state = 'chase';
      } else if (en.state === 'channel_echo') {
        // Type D channeling to steal/devour echo (interruptible!)
        en.stateTimer -= dt;
        en.telegraphRing.visible = true;
        en.telegraphRing.position.set(en.x, 0.05, en.z);
        (en.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0.65;
        if (en.stateTimer <= 0) {
          en.state = 'recover';
          en.stateTimer = 0.72;
          en.telegraphRing.visible = false;
          const ec = this.activeEchoes.find((e) => e.id === en.targetEchoId);
          if (ec && !ec.isHostileClone) {
            if (en.def.id === 'echo_thief' || en.def.id === 'void_weaver') {
              ec.isStolen = true;
              ec.stolenTimer = 4.5;
              this.spawnFloatingText(ec.x, 2.4, ec.z, '殘影被竊取！按 [X] 引爆奪回！', '#d8b4fe', true);
            } else {
              const heal = Math.round(en.maxHp * 0.2);
              en.hp = Math.min(en.maxHp, en.hp + heal);
              this.removeEcho(ec, false);
              this.callbacks.onAchievementFlag('flag_AC34');
              this.spawnFloatingText(en.x, 2.5, en.z, `吞噬殘影 +${heal} HP`, '#f43f5e', true);
            }
          }
        }
      } else if (en.state === 'telegraph') {
        // 明確前搖：預警光環漸亮、高舉武器，供玩家閃避或打斷
        en.stateTimer -= dt;
        en.telegraphRing.visible = true;
        en.telegraphRing.position.set(en.x, 0.05, en.z);
        const prog = 1 - Math.max(0, en.stateTimer / Math.max(0.1, en.def.telegraphSec));
        (en.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0.25 + prog * 0.68;
        en.rig.weaponPivot.rotation.x = -0.62 * prog;

        if (en.stateTimer <= 0) {
          en.state = 'attack';
          en.stateTimer = 0.16;
          en.telegraphRing.visible = false;
          en.rig.weaponPivot.rotation.x = 0.55;
          this.executeEnemyAttack(en, targetingEcho);
        }
      } else if (en.state === 'attack') {
        // 攻擊揮擊幀：短暫停頓後銜接後搖反打窗口
        en.stateTimer -= dt;
        if (en.stateTimer <= 0) {
          en.state = 'recover';
          // 後搖窗口與玩家 0.24s 輸入緩衝相配，給予清晰反打節奏
          en.stateTimer = en.def.tier === 'boss' ? 0.78 : en.def.tier === 'elite' ? 0.7 : 0.62;
          en.attackCd = en.def.attackCooldown * (en.enrageTimer > 0 ? 0.7 : 1.0);
          en.hasAttackToken = false;
        }
      } else if (en.state === 'recover') {
        en.stateTimer -= dt;
        en.rig.weaponPivot.rotation.x *= 0.85;
        if (en.stateTimer <= 0) en.state = 'chase';
      } else {
        // 追擊與群體協同走位：加入同夥分離推力與側翼繞位，避免雜兵聚堆重疊並保障精英優先搶攻
        en.telegraphRing.visible = false;
        const spd = en.def.moveSpeed * (en.enrageTimer > 0 ? 1.3 : 1.0) * (targetingEcho && echoType === 'B' ? 1.25 : 1.0);
        let sepX = 0;
        let sepZ = 0;
        for (const other of this.enemies) {
          if (other.uid === en.uid || other.state === 'ko') continue;
          const odx = en.x - other.x;
          const odz = en.z - other.z;
          const od = Math.hypot(odx, odz);
          const minSep = (en.def.scale + other.def.scale) * 0.95;
          if (od < minSep && od > 0.001) {
            const push = (minSep - od) / minSep;
            sepX += (odx / od) * push * 3.4;
            sepZ += (odz / od) * push * 3.4;
          }
        }

        const waitingForToken = en.def.tier === 'minion' && activeAttackers >= 3 && dist <= en.def.attackRange + 1.4;
        if (spd > 0.1) {
          if (waitingForToken && dist > 0.1) {
            // 無攻擊令牌的雜兵改採側向游走，不堵死正面視線
            const strafeX = (-dz / dist) * en.flankSign * spd * 0.52;
            const strafeZ = (dx / dist) * en.flankSign * spd * 0.52;
            en.x += (strafeX + sepX) * dt;
            en.z += (strafeZ + sepZ) * dt;
          } else if (dist > en.def.attackRange * 0.82 && dist > 0.01) {
            en.x += ((dx / dist) * spd + sepX) * dt;
            en.z += ((dz / dist) * spd + sepZ) * dt;
          } else {
            en.x += sepX * dt;
            en.z += sepZ * dt;
          }
        }
        en.rotY = Math.atan2(dx, dz);

        const eliteOrBossPresent = this.enemies.some((e) => e.state !== 'ko' && e.def.tier !== 'minion');
        const minionCap = eliteOrBossPresent ? 2 : 3;
        if (dist <= en.def.attackRange + 0.5 && en.attackCd <= 0) {
          if (targetingEcho && echoType === 'D') {
            en.state = 'channel_echo';
            en.stateTimer = 1.0;
            en.targetEchoId = targetingEcho.id;
          } else if (en.def.tier !== 'minion' || activeAttackers < minionCap) {
            en.state = 'telegraph';
            en.stateTimer = en.def.telegraphSec;
            en.hasAttackToken = true;
            activeAttackers++;
          }
        }
      }

      // Keep inside room bounds
      en.x = Math.max(-this.roomHalfW + 1.2, Math.min(this.roomHalfW - 1.2, en.x));
      en.z = Math.max(-this.roomHalfD + 1.2, Math.min(this.roomHalfD - 1.2, en.z));

      // Update enemy articulated rig transform & archetype animations
      const nowSec = performance.now() * 0.001;
      const arch = en.def.archetype;
      en.rig.root.position.set(en.x, 0, en.z);
      en.rig.root.rotation.y = en.rotY;

      if (en.rig.wingLeftPivot && en.rig.wingRightPivot) {
        const flap = Math.sin(nowSec * 14.5 + en.uid * 1.7) * 0.72;
        en.rig.wingLeftPivot.rotation.z = flap;
        en.rig.wingRightPivot.rotation.z = -flap;
      }
      if (en.rig.orbitRingPivot) {
        en.rig.orbitRingPivot.rotation.y += dt * (en.state === 'telegraph' ? 5.2 : 1.8);
        en.rig.orbitRingPivot.rotation.z = Math.sin(nowSec * 1.4 + en.uid) * 0.25;
      }

      if (arch === 'moth' || arch === 'drifter' || arch === 'sentinel' || arch === 'frostbell_sentinel' || arch === 'nameless_bell') {
        en.rig.bodyGroup.position.y = Math.sin(nowSec * 4.2 + en.uid) * 0.2;
      } else if (arch === 'hound') {
        const gallop = Math.sin(nowSec * 13.0 + en.uid) * 0.78;
        en.rig.leftArmPivot.rotation.x = gallop;
        en.rig.rightArmPivot.rotation.x = gallop * 0.9;
        en.rig.leftLegPivot.rotation.x = -gallop;
        en.rig.rightLegPivot.rotation.x = -gallop * 0.9;
        en.rig.bodyGroup.position.y = Math.abs(Math.sin(nowSec * 13.0 + en.uid)) * 0.14;
      } else {
        const walkRate = arch === 'golem' || arch === 'molten_colossus' ? 5.2 : 8.5;
        const walkAmp = en.state === 'chase' ? 0.58 : 0.1;
        const step = Math.sin(nowSec * walkRate + en.uid) * walkAmp;
        en.rig.leftLegPivot.rotation.x = step;
        en.rig.rightLegPivot.rotation.x = -step;
        en.rig.bodyGroup.position.y = en.state === 'chase' ? Math.abs(step) * 0.12 : 0;
        if (en.state === 'telegraph') {
          en.rig.rightArmPivot.rotation.x = -1.65;
          en.rig.leftArmPivot.rotation.x = -0.65;
          en.rig.torsoGroup.rotation.x = -0.22;
        } else if (en.state === 'recover') {
          en.rig.rightArmPivot.rotation.x = 0.78;
          en.rig.torsoGroup.rotation.x = 0.28;
        } else if (en.state === 'stagger') {
          en.rig.torsoGroup.rotation.x = -0.35;
          en.rig.rightArmPivot.rotation.x = 0.35;
        } else {
          en.rig.rightArmPivot.rotation.x = -step * 0.55;
          en.rig.leftArmPivot.rotation.x = step * 0.55;
          en.rig.torsoGroup.rotation.x = en.state === 'chase' ? 0.1 : 0;
        }
      }
    }

    // Check wave completion
    if (this.isTutorialMode) {
      if (this.tutorialState && !this.tutorialState.completed && this.enemies.length === 0) {
        const activeStep = TUTORIAL_STEPS[this.tutorialState.stepIndex];
        if (activeStep && activeStep.wave && activeStep.id !== 'final_spar') {
          this.tutorialRespawnTimer += dt;
          if (this.tutorialRespawnTimer >= 0.7) {
            this.tutorialRespawnTimer = 0;
            this.spawnTutorialStepWave(activeStep);
          }
        }
      }
      return;
    }

    if (!this.roomCleared && this.enemies.length === 0) {
      this.waveIndex++;
      if (this.waveIndex < this.currentRoom.waves.length) {
        this.spawnWave(this.waveIndex);
      } else {
        this.onAllWavesCleared();
      }
    }
  }

  private executeEnemyAttack(en: ActiveEnemy, targetEcho: ActiveEcho | null): void {
    const def = en.def;
    const dmgScale = this.namelessMode ? 1.35 : 1.0;
    const dmg = Math.round(def.damage * dmgScale);

    // If attacking a friendly Echo (Types A / B)
    if (targetEcho && !targetEcho.isHostileClone) {
      const dEcho = Math.hypot(targetEcho.x - en.x, targetEcho.z - en.z);
      if (dEcho <= def.attackRange + 1.2) {
        this.burstParticles(targetEcho.x, 1.0, targetEcho.z, 0xffffff, 14, 6.0);
        if (this.stats.echoShatterReflect > 0) {
          this.damageEnemy(en, this.stats.echoShatterReflect, targetEcho.element, false, true, 0);
        }
        if (this.stats.echoShatterSelfDmg > 0) {
          this.playerHp = Math.max(1, this.playerHp - this.stats.echoShatterSelfDmg);
        }
        this.removeEcho(targetEcho, false);
        this.callbacks.onAchievementFlag('flag_AC35');

        if (def.echoInteraction === 'B') {
          if (def.id === 'ash_butcher') {
            en.enrageTimer = 3.2;
            this.spawnFloatingText(en.x, 2.5, en.z, '屠夫狂暴！', '#ff3b30', true);
          } else {
            // B-type exposes 1.2s stagger opening after shattering echo!
            en.state = 'stagger';
            en.stateTimer = 1.2;
            this.spawnFloatingText(en.x, 2.2, en.z, '露出破綻！', '#f5b841', false);
          }
        }
        return;
      }
    }

    // Boss 與精英多階段輪換招式表（依 phase 與 attackPatternIdx 切換）
    const pattern = en.attackPatternIdx++;
    const baseAng = Math.atan2(this.playerX - en.x, this.playerZ - en.z);

    if (def.id === 'ember_colossus') {
      // Boss 1 灰燼巨像：P1 砸地／熔岩投石；P2 加熔岩噴泉；P3 全場震盪＋扇形火球
      const secDmg = Math.round((def.secondaryDamage ?? 22) * dmgScale);
      if (pattern % 2 === 1) {
        const count = en.phase >= 3 ? 5 : 3;
        for (let k = 0; k < count; k++) {
          const ang = baseAng + (k - (count - 1) / 2) * 0.34;
          this.spawnProjectile(en.x, 1.3, en.z, Math.sin(ang) * 9.5, Math.cos(ang) * 9.5, 0.45, secDmg, false, 'ember');
        }
        if (en.phase >= 2) {
          this.spawnHazardZone(this.playerX, this.playerZ, 2.8, 3.0, 'fire_geyser', 14, 0xff5a1f);
        }
      } else {
        const slamRange = en.phase >= 3 ? def.attackRange + 2.2 : def.attackRange + 1.0;
        if (Math.hypot(this.playerX - en.x, this.playerZ - en.z) <= slamRange) {
          this.damagePlayer(dmg, en);
        }
        this.spawnHazardZone(en.x, en.z, slamRange, 0.5, 'shockwave', 0, 0xff5514);
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.36);
        this.burstParticles(en.x, 0.6, en.z, 0xff621a, 24, 8.0);
      }
      return;
    }

    if (def.id === 'frostbell_sentinel' || def.id === 'nameless_bell') {
      // Boss 2 寒鐘守衛 & Boss 3 無名之鐘：依階段遞增彈幕密度與鐘波範圍
      const el: ElementType = def.id === 'frostbell_sentinel' ? 'frost' : 'void';
      const secDmg = Math.round((def.secondaryDamage ?? 20) * dmgScale);
      const count = en.phase === 1 ? 5 : en.phase === 2 ? 7 : 9;
      const spread = en.phase === 3 ? Math.PI * 1.55 : Math.PI * 1.1;
      const projSpeed = def.id === 'nameless_bell' && en.phase >= 2 ? 11.2 : 9.8;
      for (let k = 0; k < count; k++) {
        const ang = baseAng + (k - (count - 1) / 2) * (spread / Math.max(1, count - 1));
        this.spawnProjectile(en.x, 1.15, en.z, Math.sin(ang) * projSpeed, Math.cos(ang) * projSpeed, 0.42, secDmg, false, el);
      }
      if (pattern % 2 === 0 || en.phase >= 2) {
        const waveR = en.phase >= 3 ? 11.0 : 9.2;
        this.spawnHazardZone(en.x, en.z, waveR, 0.55, 'shockwave', 0, new THREE.Color(def.accentHex).getHex());
        if (Math.hypot(this.playerX - en.x, this.playerZ - en.z) <= waveR * 0.72) {
          this.damagePlayer(Math.round(dmg * 0.75), en);
        }
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.34);
      }
      return;
    }

    // Ranged & Elite special attack patterns
    if (
      def.archetype === 'sentinel' ||
      def.archetype === 'weaver_boss' ||
      (def.archetype === 'warden' && pattern % 2 === 1) ||
      (def.archetype === 'molten_colossus' && pattern % 2 === 1)
    ) {
      const count = def.archetype === 'sentinel' ? 5 : 3;
      const spread = def.archetype === 'sentinel' ? 0.95 : 0.7;
      const el: ElementType =
        def.archetype === 'molten_colossus' ? 'ember' : def.layers[0] === 2 ? 'frost' : 'void';
      for (let k = 0; k < count; k++) {
        const ang = baseAng + (k - (count - 1) / 2) * (spread / Math.max(1, count - 1));
        this.spawnProjectile(en.x, 1.1, en.z, Math.sin(ang) * 10.5, Math.cos(ang) * 10.5, 0.4, Math.round(dmg * 0.65), false, el);
      }
      if (def.archetype === 'molten_colossus') {
        this.spawnHazardZone(this.playerX, this.playerZ, 2.4, 2.5, 'fire_geyser', 12, 0xff6a1a);
      }
      return;
    }

    // Self-destruct Drifter
    if (def.archetype === 'drifter') {
      this.burstParticles(en.x, 1.0, en.z, 0x7be3ff, 22, 8.5);
      if (Math.hypot(this.playerX - en.x, this.playerZ - en.z) <= 4.6) {
        this.damagePlayer(dmg, en);
      }
      en.hp = 0;
      en.state = 'ko';
      en.koTimer = 0.25;
      return;
    }

    // Melee & Heavy Slam
    const dPlayer = Math.hypot(this.playerX - en.x, this.playerZ - en.z);
    if (dPlayer <= def.attackRange + 0.9) {
      this.damagePlayer(dmg, en);
    }
    if (def.tier === 'elite' || def.archetype === 'golem' || def.archetype === 'molten_colossus') {
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.28);
      this.burstParticles(en.x, 0.5, en.z, new THREE.Color(def.accentHex).getHex(), 18, 7.0);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y += dt * 8;

      let hit = false;
      if (Math.abs(p.x) > this.roomHalfW || Math.abs(p.z) > this.roomHalfD) {
        hit = true;
      } else if (p.fromPlayer) {
        for (const en of this.enemies) {
          if (en.state === 'ko') continue;
          if (Math.hypot(en.x - p.x, en.z - p.z) <= p.radius + en.def.scale * 0.72) {
            this.damageEnemy(en, p.damage, p.element, false, false, 1.2);
            hit = true;
            break;
          }
        }
      } else {
        if (Math.hypot(this.playerX - p.x, this.playerZ - p.z) <= p.radius + 0.65) {
          this.damagePlayer(p.damage);
          hit = true;
        }
      }

      if (hit || p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.duration -= dt;
      const mat = h.mesh.material as THREE.MeshBasicMaterial;
      if (h.kind === 'shockwave') {
        const prog = 1 - Math.max(0, h.duration / h.maxDuration);
        h.mesh.scale.setScalar(0.2 + prog * 1.1);
        mat.opacity = (1 - prog) * 0.75;
      } else {
        mat.opacity = Math.min(0.75, (h.duration / 0.8) * 0.75);
      }
      if (h.duration <= 0) {
        this.fxGroup.remove(h.mesh);
        this.hazards.splice(i, 1);
      }
    }
  }

  private updateBossEnvironmentHazards(dt: number): void {
    // Boss 1 P3 Rising Magma (Echo Trail = Safe Zone!)
    if (this.lavaRisingActive && this.lavaFloorMesh) {
      this.lavaFloorMesh.position.y = Math.min(0.08, this.lavaFloorMesh.position.y + dt * 0.6);
      this.lavaTickAccum += dt;
      if (this.lavaTickAccum >= 1.0) {
        this.lavaTickAccum = 0;
        const onSafeStone = this.hazards.some(
          (h) => h.kind === 'lava_safe' && Math.hypot(h.x - this.playerX, h.z - this.playerZ) <= h.radius,
        );
        if (!onSafeStone && !this.roomCleared) {
          this.damagePlayer(6);
        }
      }
    }

    // Boss 2 P3 Blizzard (Central Bell Shadow = Safe Zone!)
    if (this.frostBlizzardTimer > 0 && !this.roomCleared) {
      this.frostBlizzardTimer -= dt;
      this.lavaTickAccum += dt;
      if (this.lavaTickAccum >= 1.1) {
        this.lavaTickAccum = 0;
        const inBellShadow = this.hazards.some(
          (h) => h.kind === 'bell_shadow' && Math.hypot(h.x - this.playerX, h.z - this.playerZ) <= h.radius,
        );
        if (!inBellShadow) {
          this.damagePlayer(7);
        }
      }
    }

    // Room lava pit center hazard
    if (this.currentRoom.hazard === 'lava_pit' && Math.hypot(this.playerX, this.playerZ) < 3.6) {
      this.lavaTickAccum += dt;
      if (this.lavaTickAccum >= 0.9) {
        this.lavaTickAccum = 0;
        this.damagePlayer(8);
      }
    }
  }

  private updateParticles(dt: number): void {
    let dirty = false;
    for (let i = 0; i < this.PARTICLE_CAP; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _m4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _m4);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;

      const s = p.size * (1 - p.life / p.maxLife);
      _v1.set(p.x, p.y, p.z);
      _scale.setScalar(Math.max(0.001, s));
      _q.identity();
      _m4.compose(_v1, _q, _scale);
      this.particleMesh.setMatrixAt(i, _m4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private tryContextInteract(): void {
    if (this.currentRoom.type === 'shop') {
      this.callbacks.onRequestInteract('shop');
      return;
    }
    if (this.currentRoom.type === 'event') {
      this.callbacks.onRequestInteract('event');
      return;
    }
    if (this.currentRoom.type === 'rest') {
      this.callbacks.onRequestInteract('rest');
      return;
    }
    if (this.roomCleared) {
      this.callbacks.onRequestInteract('portal');
    }
  }

  private emitHud(): void {
    const bossOrElite = this.enemies.find((e) => (e.def.tier === 'boss' || e.def.tier === 'elite') && e.state !== 'ko');
    const locked = this.enemies.find((e) => e.uid === this.lockedEnemyUid && e.state !== 'ko');
    const cDef = CHARACTERS[this.characterId];

    let activePrompt: string | null = null;
    if (this.currentRoom.type === 'shop') activePrompt = '按 [G] 或點擊按鈕與老灰交易';
    else if (this.currentRoom.type === 'event') activePrompt = '按 [G] 或點擊按鈕檢視事件祭壇';
    else if (this.currentRoom.type === 'rest') activePrompt = '按 [G] 或點擊按鈕在營火休整';
    else if (this.roomCleared) activePrompt = '房間已肅清！走向北方傳送門或按 [G] 選擇下個節點';

    // Project floating damage numbers safely (guard v.z in [-1, 1])
    const rect = this.renderer.domElement.getBoundingClientRect();
    const projectedTexts: HudSnapshot['floatingTexts'] = [];
    for (const ft of this.floatingTexts) {
      _proj.set(ft.worldX, ft.worldY, ft.worldZ).project(this.camera);
      if (_proj.z >= -1 && _proj.z <= 1) {
        projectedTexts.push({
          id: ft.id,
          text: ft.text,
          screenX: ((_proj.x + 1) * 0.5) * rect.width,
          screenY: ((-_proj.y + 1) * 0.5) * rect.height,
          color: ft.color,
          isCrit: ft.isCrit,
          age: ft.age / ft.maxAge,
        });
      }
    }

    // Project active non-boss enemy overhead health/status bars
    const enemyBars: HudSnapshot['enemyBars'] = [];
    for (const en of this.enemies) {
      if (en.state === 'ko' || en.def.tier === 'boss') continue;
      _proj.set(en.x, 2.35 * en.def.scale, en.z).project(this.camera);
      if (_proj.z >= -1 && _proj.z <= 1) {
        const sx = ((_proj.x + 1) * 0.5) * rect.width;
        const sy = ((-_proj.y + 1) * 0.5) * rect.height;
        if (sx >= -40 && sx <= rect.width + 40 && sy >= -20 && sy <= rect.height + 20) {
          enemyBars.push({
            uid: en.uid,
            name: en.def.name,
            hp: Math.round(en.hp),
            maxHp: en.maxHp,
            shield: Math.round(en.shield),
            maxShield: en.maxShield,
            echoType: en.def.echoInteraction,
            screenX: sx,
            screenY: sy,
            isBurning: en.burnTimer > 0,
            frostStacks: en.frostStacks,
            isFrozen: en.freezeTimer > 0,
            isChanneling: en.state === 'channel_echo',
            isStaggered: en.state === 'stagger',
            isLocked: en.uid === this.lockedEnemyUid,
          });
        }
      }
    }

    // Sync 6-Layer Adaptive Music State
    const aliveEnemies = this.enemies.filter((e) => e.state !== 'ko');
    const musicIntensity =
      this.screenState !== 'playing'
        ? 'ambient'
        : aliveEnemies.some((e) => e.def.tier === 'boss')
          ? 'boss'
          : aliveEnemies.some((e) => e.def.tier === 'elite')
            ? 'elite'
            : aliveEnemies.length > 0
              ? 'combat'
              : 'explore';
    this.audio.setMusicState(
      this.currentLayer,
      musicIntensity,
      this.activeEchoes.some((e) => !e.isHostileClone),
    );

    const minimapEntities: HudSnapshot['minimapEntities'] = [];
    for (const en of this.enemies) {
      if (en.state === 'ko') continue;
      minimapEntities.push({
        x: en.x / this.roomHalfW,
        z: en.z / this.roomHalfD,
        kind: en.def.tier === 'boss' || en.def.tier === 'elite' ? 'boss' : 'enemy',
      });
    }
    for (const ec of this.activeEchoes) {
      if (ec.isHostileClone) continue;
      minimapEntities.push({ x: ec.x / this.roomHalfW, z: ec.z / this.roomHalfD, kind: 'echo' });
    }
    if (this.roomCleared) {
      minimapEntities.push({ x: 0, z: -0.92, kind: 'portal' });
    }

    this.callbacks.onHudUpdate({
      hp: Math.round(this.playerHp),
      maxHp: this.stats.maxHp,
      shield: Math.round(this.playerShield),
      soulfire: Math.round(this.playerSoulfire),
      maxSoulfire: this.stats.maxSoulfire,
      embers: this.playerEmbers,
      layer: this.currentLayer,
      roomId: this.currentRoom.id,
      roomName: this.currentRoom.name,
      roomType: this.currentRoom.type,
      roomCleared: this.roomCleared,
      waveIndex: this.waveIndex + 1,
      waveTotal: Math.max(1, this.currentRoom.waves.length),
      enemiesRemaining: this.enemies.filter((e) => e.state !== 'ko').length,
      element: this.weapon.element,
      characterId: this.characterId,
      weapon: { ...this.weapon, affixes: [...this.weapon.affixes] },
      relics: [...this.relicIds],
      activeEchoes: this.activeEchoes
        .filter((e) => !e.isHostileClone)
        .map((e) => ({
          id: e.id,
          progress: Math.max(0, Math.min(1, 1 - e.elapsed / e.duration)),
          remainingSec: Math.max(0, e.duration - e.elapsed),
          isStolen: e.isStolen,
        })),
      maxEchoes: this.stats.maxEchoes,
      echoAwakenProgress: (() => {
        const tutorialEchoOk =
          !this.isTutorialMode || (this.tutorialState !== null && this.tutorialState.stepIndex >= 3);
        const interval =
          this.isTutorialMode && this.tutorialState && this.tutorialState.stepIndex <= 4
            ? 3.0
            : this.stats.echoAwakenInterval;
        return !this.roomCleared &&
          tutorialEchoOk &&
          this.activeEchoes.filter((e) => !e.isHostileClone).length < this.stats.maxEchoes
          ? Math.max(0, Math.min(1, this.echoAwakenTimer / Math.max(0.1, interval)))
          : 0;
      })(),
      echoAwakenRemainingSec: Math.max(
        0,
        (this.isTutorialMode && this.tutorialState && this.tutorialState.stepIndex <= 4
          ? 3.0
          : this.stats.echoAwakenInterval) - this.echoAwakenTimer,
      ),
      echoAwakenIntervalSec:
        this.isTutorialMode && this.tutorialState && this.tutorialState.stepIndex <= 4
          ? 3.0
          : this.stats.echoAwakenInterval,
      echoAwakenActive:
        !this.roomCleared &&
        (!this.isTutorialMode || (this.tutorialState !== null && this.tutorialState.stepIndex >= 3)) &&
        this.activeEchoes.filter((e) => !e.isHostileClone).length < this.stats.maxEchoes,
      inResonance: this.inResonance,
      dodgeCharges: this.dodgeCharges,
      maxDodgeCharges: 2,
      skill1Cd: this.skill1Cd,
      skill1MaxCd: cDef.skills[0].cooldown * this.stats.skillCooldownMultiplier,
      skill2Cd: this.skill2Cd,
      skill2MaxCd: cDef.skills[1].cooldown * this.stats.skillCooldownMultiplier,
      ultCd: this.ultCd,
      ultMaxCd: cDef.skills[2].cooldown * this.stats.skillCooldownMultiplier,
      comboCount: this.comboCount,
      bossBar: bossOrElite
        ? {
            name: bossOrElite.def.name,
            hp: Math.round(bossOrElite.hp),
            maxHp: bossOrElite.maxHp,
            shield: Math.round(bossOrElite.shield),
            maxShield: bossOrElite.maxShield,
            phase: bossOrElite.phase,
            tier: bossOrElite.def.tier as 'elite' | 'boss',
          }
        : null,
      lockedEnemyName: locked ? locked.def.name : null,
      copiedEnemyName:
        this.characterId === 'faceless' && this.lastCopiedEnemyId && ENEMIES[this.lastCopiedEnemyId]
          ? ENEMIES[this.lastCopiedEnemyId].name
          : null,
      activePrompt,
      voiceSubtitle:
        this.settings.subtitlesEnabled !== false && this.voiceSubtitle
          ? { speaker: this.voiceSubtitle.speaker, text: this.voiceSubtitle.text }
          : null,
      damageFlash: this.damageFlash,
      runTimeSec: this.runTimeSec,
      kills: this.runKills,
      deaths: this.runDeaths,
      echoesUsed: this.runEchoesUsed,
      echoesDetonated: this.runEchoesDetonated,
      blueprints: this.blueprints,
      affixStones: this.affixStones,
      revivesLeft: this.revivesLeft,
      namelessMode: this.namelessMode,
      dailySeedLabel: this.dailySeedLabel,
      playerNormX: this.playerX / this.roomHalfW,
      playerNormZ: this.playerZ / this.roomHalfD,
      minimapEntities,
      floatingTexts: projectedTexts,
      enemyBars,
      tutorialProgress: this.isTutorialMode && this.tutorialState ? { ...this.tutorialState } : null,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);

    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
