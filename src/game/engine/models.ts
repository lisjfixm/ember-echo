import * as THREE from 'three';
import type { CharacterId, ElementType, EnemyDefinition, WeaponId } from '../types';

export interface ActorRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  capePivot: THREE.Group;
  weaponPivot: THREE.Group;
  wingLeftPivot?: THREE.Group;
  wingRightPivot?: THREE.Group;
  orbitRingPivot?: THREE.Group;
  accentMeshes: THREE.Mesh[];
  emissiveMaterials: THREE.MeshStandardMaterial[];
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  shadowDisc: THREE.Mesh;
}

function createContactShadow(shadowTex: THREE.CanvasTexture, radius: number): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 20);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  return mesh;
}

function createBeveledBladeGeometry(length: number, width: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -width * 0.48);
  shape.lineTo(length * 0.78, -width * 0.42);
  shape.lineTo(length, 0);
  shape.lineTo(length * 0.78, width * 0.42);
  shape.lineTo(0, width * 0.48);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.42,
    bevelSize: width * 0.14,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createMothWingGeometry(span: number, chord: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(span * 0.45, chord * 0.95, span, chord * 0.42);
  shape.quadraticCurveTo(span * 0.88, -chord * 0.15, span * 0.64, -chord * 0.55);
  shape.quadraticCurveTo(span * 0.3, -chord * 0.7, 0, -chord * 0.18);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
}

function createBellLatheGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(radius * 0.06, height),
    new THREE.Vector2(radius * 0.32, height * 0.96),
    new THREE.Vector2(radius * 0.46, height * 0.88),
    new THREE.Vector2(radius * 0.54, height * 0.74),
    new THREE.Vector2(radius * 0.6, height * 0.52),
    new THREE.Vector2(radius * 0.74, height * 0.28),
    new THREE.Vector2(radius * 0.94, height * 0.1),
    new THREE.Vector2(radius * 1.0, height * 0.04),
    new THREE.Vector2(radius * 0.92, 0),
    new THREE.Vector2(radius * 0.8, height * 0.09),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

export function getElementHex(el: ElementType): number {
  if (el === 'ember') return 0xff7b29;
  if (el === 'frost') return 0x4cd3ff;
  return 0xb266ff;
}

// === Articulated Composite Hero & Echo Models (Dynamic Weapon + Full Limb Pivots) ===
export function buildCharacterRig(
  characterId: CharacterId,
  shadowTex: THREE.CanvasTexture,
  isEcho: boolean,
  echoElement: ElementType = 'ember',
  weaponId?: WeaponId,
): ActorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.74;
  bodyGroup.add(torsoGroup);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.76;
  torsoGroup.add(headGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.17, 0.72, 0);
  bodyGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.17, 0.72, 0);
  bodyGroup.add(rightLegPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.36, 0.56, 0);
  torsoGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.36, 0.56, 0);
  torsoGroup.add(rightArmPivot);

  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.58, -0.18);
  torsoGroup.add(capePivot);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.06, -0.34, 0.14);
  rightArmPivot.add(weaponPivot);

  const accentMeshes: THREE.Mesh[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [];

  const accentHex = isEcho
    ? echoElement === 'void'
      ? 0xc07cff
      : 0x38d6ff
    : characterId === 'keeper'
      ? 0xff7c2e
      : characterId === 'weaver'
        ? 0xb56aff
        : characterId === 'bellringer'
          ? 0x57d4ad
          : 0xe879f9;

  const cloakColor = isEcho
    ? 0x165e88
    : characterId === 'keeper'
      ? 0x241d1c
      : characterId === 'weaver'
        ? 0x1c142a
        : characterId === 'bellringer'
          ? 0x1c2925
          : 0x1d1329;

  const metalColor = isEcho
    ? accentHex
    : characterId === 'keeper'
      ? 0x9b8b7b
      : characterId === 'weaver'
        ? 0x7a7096
        : characterId === 'bellringer'
          ? 0x7ea690
          : 0xebe4f2;

  const trimColor = isEcho ? 0x8beeff : characterId === 'faceless' ? 0xe879f9 : 0xd49b4b;

  const cloakMat = new THREE.MeshStandardMaterial({
    color: cloakColor,
    roughness: isEcho ? 0.25 : 0.86,
    metalness: isEcho ? 0.18 : 0.08,
    emissive: isEcho ? accentHex : 0x000000,
    emissiveIntensity: isEcho ? 0.65 : 0,
    transparent: isEcho,
    opacity: isEcho ? 0.66 : 1.0,
  });
  hitFlashMaterials.push(cloakMat);

  const armorMat = new THREE.MeshStandardMaterial({
    color: metalColor,
    roughness: isEcho ? 0.2 : 0.26,
    metalness: isEcho ? 0.35 : 0.86,
    emissive: isEcho ? accentHex : 0x000000,
    emissiveIntensity: isEcho ? 0.82 : 0,
    transparent: isEcho,
    opacity: isEcho ? 0.78 : 1.0,
  });
  hitFlashMaterials.push(armorMat);

  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.28,
    metalness: 0.88,
    emissive: isEcho ? accentHex : 0x000000,
    emissiveIntensity: isEcho ? 0.55 : 0,
    transparent: isEcho,
    opacity: isEcho ? 0.8 : 1.0,
  });
  hitFlashMaterials.push(trimMat);

  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.18,
    metalness: 0.15,
    emissive: accentHex,
    emissiveIntensity: isEcho ? 1.45 : 1.35,
    toneMapped: false,
    transparent: isEcho,
    opacity: isEcho ? 0.92 : 1.0,
  });
  emissiveMaterials.push(glowMat);

  // 1. Articulated Legs + Armored Greaves + Boots
  const thighGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.36, 8);
  const shinGeo = new THREE.CylinderGeometry(0.09, 0.085, 0.34, 8);
  const footGeo = new THREE.BoxGeometry(0.14, 0.11, 0.26);

  for (const legPivot of [leftLegPivot, rightLegPivot]) {
    const thigh = new THREE.Mesh(thighGeo, cloakMat);
    thigh.position.y = -0.18;
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), armorMat);
    knee.position.set(0, -0.36, 0.04);
    const shin = new THREE.Mesh(shinGeo, armorMat);
    shin.position.y = -0.52;
    const foot = new THREE.Mesh(footGeo, armorMat);
    foot.position.set(0, -0.66, 0.05);
    legPivot.add(thigh, knee, shin, foot);
  }

  // 2. Sculpted Armored Cuirass + Tasset Skirt + Gold Belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.32, 10), cloakMat);
  pelvis.position.y = -0.02;
  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.54, 10), armorMat);
  cuirass.position.y = 0.34;
  cuirass.castShadow = !isEcho;
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.28), armorMat);
  chestPlate.position.set(0, 0.38, 0.04);
  const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowMat);
  chestRune.position.set(0, 0.4, 0.2);
  chestRune.scale.set(0.8, 1.4, 0.5);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.045, 8, 16), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.1;
  torsoGroup.add(pelvis, cuirass, chestPlate, chestRune, belt);
  accentMeshes.push(chestRune);

  // 3. Flowing Multi-Panel Gothic Cape (Swings dynamically with speed!)
  const capeMain = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.05, 0.06), cloakMat);
  capeMain.position.set(0, -0.52, -0.06);
  capeMain.rotation.x = 0.12;
  const capeHem = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.07), trimMat);
  capeHem.position.set(0, -1.02, -0.12);
  capePivot.add(capeMain, capeHem);

  // 4. Articulated Arms + Layered Gothic Pauldrons + Gauntlets
  const pauldronGeo = new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const armGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.38, 8);
  const gauntletGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.22, 8);

  const lPauldron = new THREE.Mesh(pauldronGeo, armorMat);
  lPauldron.rotation.z = 0.38;
  lPauldron.position.y = 0.04;
  const lPauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 6, 14), trimMat);
  lPauldronTrim.rotation.x = Math.PI / 2;
  lPauldronTrim.rotation.y = -0.35;
  lPauldronTrim.position.y = 0.01;
  const lArm = new THREE.Mesh(armGeo, cloakMat);
  lArm.position.y = -0.18;
  const lGauntlet = new THREE.Mesh(gauntletGeo, armorMat);
  lGauntlet.position.y = -0.38;
  leftArmPivot.add(lPauldron, lPauldronTrim, lArm, lGauntlet);

  const rPauldron = new THREE.Mesh(pauldronGeo, armorMat);
  rPauldron.rotation.z = -0.35;
  rPauldron.position.y = 0.04;
  rPauldron.scale.setScalar(characterId === 'keeper' ? 1.18 : 0.95);
  const rPauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 6, 14), trimMat);
  rPauldronTrim.rotation.x = Math.PI / 2;
  rPauldronTrim.rotation.y = 0.35;
  rPauldronTrim.position.y = 0.01;
  const rArm = new THREE.Mesh(armGeo, cloakMat);
  rArm.position.y = -0.18;
  const rGauntlet = new THREE.Mesh(gauntletGeo, armorMat);
  rGauntlet.position.y = -0.38;
  rightArmPivot.add(rPauldron, rPauldronTrim, rArm, rGauntlet);

  // 5. Distinct Dark-Fantasy Head / Hood / Crown / Bell-Helm
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), cloakMat);
  helm.position.y = 0.1;
  const hoodCrest = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.34, 8), cloakMat);
  hoodCrest.position.set(0, 0.24, -0.04);
  hoodCrest.rotation.x = -0.32;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 8, 16), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = -0.04;
  const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.08), glowMat);
  eyeVisor.position.set(0, 0.11, 0.16);
  headGroup.add(helm, hoodCrest, collar, eyeVisor);
  accentMeshes.push(eyeVisor);

  // 6. Signature Character Back/Waist Silhouette Props
  if (characterId === 'keeper') {
    const lanternHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.24, 8), trimMat);
    lanternHousing.position.set(-0.34, 0.1, 0.16);
    const lanternCore = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), glowMat);
    lanternCore.position.set(-0.34, 0.1, 0.16);
    torsoGroup.add(lanternHousing, lanternCore);
    accentMeshes.push(lanternCore);
  } else if (characterId === 'weaver') {
    const scarfCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, -0.02),
      new THREE.Vector3(-0.22, -0.25, -0.34),
      new THREE.Vector3(0.12, -0.62, -0.58),
    ]);
    const scarf = new THREE.Mesh(new THREE.TubeGeometry(scarfCurve, 14, 0.048, 6, false), glowMat);
    capePivot.add(scarf);
    accentMeshes.push(scarf);
  } else {
    const backBell = new THREE.Mesh(createBellLatheGeometry(0.26, 0.46), trimMat);
    backBell.position.set(0, 0.28, -0.34);
    backBell.rotation.x = 0.22;
    const bellGlow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), glowMat);
    bellGlow.position.set(0, 0.36, -0.34);
    torsoGroup.add(backBell, bellGlow);
    accentMeshes.push(bellGlow);
  }

  // 7. Dynamic Equipped Weapon Mesh (matches selected weapon!)
  const resolvedWeapon: WeaponId =
    weaponId ??
    (characterId === 'keeper' ? 'heavy_blade' : characterId === 'weaver' ? 'twin_blades' : 'spear');

  if (resolvedWeapon === 'heavy_blade') {
    const blade = new THREE.Mesh(createBeveledBladeGeometry(1.75, 0.25, 0.055), armorMat);
    blade.rotation.y = Math.PI / 2;
    blade.position.set(0, 0.06, 0.94);
    const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 1.48), glowMat);
    edgeGlow.position.set(0, 0.06, 0.92);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.11), trimMat);
    guard.position.set(0, 0.06, 0.08);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.36, 8), cloakMat);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0, 0.06, -0.12);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), trimMat);
    pommel.position.set(0, 0.06, -0.32);
    weaponPivot.add(blade, edgeGlow, guard, grip, pommel);
    accentMeshes.push(edgeGlow);
  } else if (resolvedWeapon === 'twin_blades') {
    const mainDagger = new THREE.Mesh(createBeveledBladeGeometry(1.05, 0.14, 0.038), armorMat);
    mainDagger.rotation.y = Math.PI / 2;
    mainDagger.position.set(0, 0.02, 0.56);
    const mainGlow = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.04, 0.86), glowMat);
    mainGlow.position.set(0, 0.02, 0.58);
    const guardR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.06), trimMat);
    guardR.position.set(0, 0.02, 0.06);
    weaponPivot.add(mainDagger, mainGlow, guardR);
    accentMeshes.push(mainGlow);

    // Off-hand dagger attached to leftArmPivot!
    const offPivot = new THREE.Group();
    offPivot.position.set(-0.04, -0.36, 0.12);
    const offDagger = mainDagger.clone();
    const offGlow = mainGlow.clone();
    const guardL = guardR.clone();
    offPivot.add(offDagger, offGlow, guardL);
    leftArmPivot.add(offPivot);
    accentMeshes.push(offGlow);
  } else {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.25, 8), armorMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0.04, 0.72);
    const tip = new THREE.Mesh(createBeveledBladeGeometry(0.68, 0.16, 0.042), glowMat);
    tip.rotation.y = Math.PI / 2;
    tip.position.set(0, 0.04, 1.98);
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), trimMat);
    collarRing.position.set(0, 0.04, 1.62);
    const staffBell = new THREE.Mesh(createBellLatheGeometry(0.12, 0.22), trimMat);
    staffBell.position.set(0, -0.14, 1.56);
    weaponPivot.add(shaft, tip, collarRing, staffBell);
    accentMeshes.push(tip);
  }

  // Echo ground aura disc
  if (isEcho) {
    const echoHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.74, 28),
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    echoHalo.rotation.x = -Math.PI / 2;
    echoHalo.position.y = 0.04;
    root.add(echoHalo);
  }

  const shadowDisc = createContactShadow(shadowTex, isEcho ? 0.58 : 0.8);
  root.add(shadowDisc);

  return {
    root,
    bodyGroup,
    torsoGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    capePivot,
    weaponPivot,
    accentMeshes,
    emissiveMaterials,
    hitFlashMaterials,
    shadowDisc,
  };
}

// === Articulated Composite Dark-Fantasy Enemy & Boss Models ===
export function buildEnemyRig(def: EnemyDefinition, shadowTex: THREE.CanvasTexture): ActorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torsoGroup = new THREE.Group();
  bodyGroup.add(torsoGroup);

  const headGroup = new THREE.Group();
  torsoGroup.add(headGroup);

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  const capePivot = new THREE.Group();
  const weaponPivot = new THREE.Group();
  torsoGroup.add(leftArmPivot, rightArmPivot, capePivot);
  bodyGroup.add(leftLegPivot, rightLegPivot);
  rightArmPivot.add(weaponPivot);

  let wingLeftPivot: THREE.Group | undefined;
  let wingRightPivot: THREE.Group | undefined;
  let orbitRingPivot: THREE.Group | undefined;

  const accentMeshes: THREE.Mesh[] = [];
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [];

  const accentColor = new THREE.Color(def.accentHex).getHex();
  const primaryMat = new THREE.MeshStandardMaterial({
    color:
      def.layers[0] === 2
        ? 0x1e3c52
        : def.layers[0] === 3
          ? 0x1d122c
          : 0x2b201c,
    roughness: 0.78,
    metalness: 0.2,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: def.layers[0] === 2 ? 0x7cb8d4 : def.layers[0] === 3 ? 0x67508a : 0x7c6658,
    roughness: 0.28,
    metalness: 0.85,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.2,
    metalness: 0.15,
    emissive: accentColor,
    emissiveIntensity: 1.5,
    toneMapped: false,
  });
  const wingChitinMat = new THREE.MeshStandardMaterial({
    color: def.layers[0] === 2 ? 0x1a384f : def.layers[0] === 3 ? 0x241438 : 0x331f19,
    roughness: 0.55,
    metalness: 0.25,
    emissive: accentColor,
    emissiveIntensity: 0.35,
  });

  hitFlashMaterials.push(primaryMat, metalMat, wingChitinMat);
  emissiveMaterials.push(glowMat);

  const s = def.scale;

  if (def.archetype === 'moth' || def.archetype === 'drifter') {
    // Organic Flapping Ash Moth / Frost Drifter
    torsoGroup.position.y = 1.48;
    const thorax = new THREE.Mesh(new THREE.OctahedronGeometry(0.32 * s, 1), primaryMat);
    thorax.scale.set(0.85, 0.85, 1.35);
    const abdomen = new THREE.Mesh(new THREE.ConeGeometry(0.22 * s, 0.55 * s, 7), primaryMat);
    abdomen.rotation.x = -Math.PI * 0.62;
    abdomen.position.set(0, -0.18 * s, -0.36 * s);
    const coreEye = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 10, 8), glowMat);
    coreEye.position.set(0, 0.05 * s, 0.28 * s);
    const crownHornL = new THREE.Mesh(new THREE.ConeGeometry(0.04 * s, 0.28 * s, 5), glowMat);
    crownHornL.position.set(-0.12 * s, 0.22 * s, 0.22 * s);
    crownHornL.rotation.set(0.4, 0, 0.35);
    const crownHornR = crownHornL.clone();
    crownHornR.position.x = 0.12 * s;
    crownHornR.rotation.z = -0.35;
    torsoGroup.add(thorax, abdomen, coreEye, crownHornL, crownHornR);
    accentMeshes.push(coreEye);

    // Articulated Flapping Curved Moth Wings
    wingLeftPivot = new THREE.Group();
    wingLeftPivot.position.set(-0.18 * s, 0.08 * s, 0);
    wingRightPivot = new THREE.Group();
    wingRightPivot.position.set(0.18 * s, 0.08 * s, 0);

    const wingGeo = createMothWingGeometry(0.95 * s, 0.55 * s);
    const lw = new THREE.Mesh(wingGeo, wingChitinMat);
    lw.rotation.y = Math.PI;
    lw.rotation.x = -Math.PI / 2;
    const lwVein = new THREE.Mesh(new THREE.BoxGeometry(0.72 * s, 0.03 * s, 0.05 * s), glowMat);
    lwVein.position.set(-0.46 * s, 0.02 * s, 0.08 * s);
    wingLeftPivot.add(lw, lwVein);

    const rw = new THREE.Mesh(wingGeo, wingChitinMat);
    rw.rotation.x = -Math.PI / 2;
    const rwVein = new THREE.Mesh(new THREE.BoxGeometry(0.72 * s, 0.03 * s, 0.05 * s), glowMat);
    rwVein.position.set(0.46 * s, 0.02 * s, 0.08 * s);
    wingRightPivot.add(rw, rwVein);

    torsoGroup.add(wingLeftPivot, wingRightPivot);
  } else if (def.archetype === 'hound' || def.archetype === 'gnawer' || def.archetype === 'crawler') {
    // Articulated Predatory Obsidian Beast
    torsoGroup.position.y = 0.64 * s;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54 * s, 0.42 * s, 1.22 * s), primaryMat);
    torso.castShadow = true;
    const ribGlow = new THREE.Mesh(new THREE.BoxGeometry(0.58 * s, 0.14 * s, 0.68 * s), glowMat);
    ribGlow.position.y = -0.02 * s;
    headGroup.position.set(0, 0.14 * s, 0.72 * s);
    const skull = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s, 0.65 * s, 6), metalMat);
    skull.rotation.x = Math.PI / 2;
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.08 * s, 0.12 * s), glowMat);
    eyes.position.set(0, 0.08 * s, 0.1 * s);
    headGroup.add(skull, eyes);
    torsoGroup.add(torso, ribGlow);
    accentMeshes.push(eyes, ribGlow);

    for (let i = 0; i < 4; i++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.36 * s, 5), glowMat);
      spine.position.set(0, 0.34 * s, (0.36 - i * 0.28) * s);
      spine.rotation.x = -0.4;
      torsoGroup.add(spine);
      accentMeshes.push(spine);
    }

    // Front legs driven by arm pivots, hind legs by leg pivots for real galloping animation!
    const legGeo = new THREE.CylinderGeometry(0.08 * s, 0.055 * s, 0.58 * s, 6);
    leftArmPivot.position.set(-0.24 * s, -0.08 * s, 0.42 * s);
    rightArmPivot.position.set(0.24 * s, -0.08 * s, 0.42 * s);
    leftLegPivot.position.set(-0.24 * s, 0.56 * s, -0.42 * s);
    rightLegPivot.position.set(0.24 * s, 0.56 * s, -0.42 * s);

    for (const pv of [leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot]) {
      const limb = new THREE.Mesh(legGeo, metalMat);
      limb.position.y = -0.26 * s;
      pv.add(limb);
    }
  } else if (
    def.archetype === 'golem' ||
    def.archetype === 'molten_colossus' ||
    def.archetype === 'ember_colossus'
  ) {
    // Towering Magma Titan / Ember Colossus Boss
    torsoGroup.position.y = 0.85 * s;
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 * s, 0), primaryMat);
    torso.position.y = 0.55 * s;
    torso.castShadow = true;
    const furnaceCore = new THREE.Mesh(new THREE.SphereGeometry(0.42 * s, 12, 10), glowMat);
    furnaceCore.position.set(0, 0.52 * s, 0.48 * s);
    const furnaceCage = new THREE.Mesh(new THREE.TorusGeometry(0.46 * s, 0.075 * s, 8, 12), metalMat);
    furnaceCage.position.set(0, 0.52 * s, 0.54 * s);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * s, 0.52 * s, 0.36 * s, 8), metalMat);
    crown.position.y = 1.24 * s;
    torsoGroup.add(torso, furnaceCore, furnaceCage, crown);
    accentMeshes.push(furnaceCore);

    leftLegPivot.position.set(-0.36 * s, 0.82 * s, 0);
    rightLegPivot.position.set(0.36 * s, 0.82 * s, 0);
    const legGeo = new THREE.BoxGeometry(0.38 * s, 0.82 * s, 0.42 * s);
    for (const lp of [leftLegPivot, rightLegPivot]) {
      const m = new THREE.Mesh(legGeo, primaryMat);
      m.position.y = -0.41 * s;
      lp.add(m);
    }

    leftArmPivot.position.set(-0.98 * s, 0.78 * s, 0.1 * s);
    rightArmPivot.position.set(0.98 * s, 0.78 * s, 0.1 * s);
    const armGeo = new THREE.BoxGeometry(0.44 * s, 1.15 * s, 0.46 * s);
    const lArm = new THREE.Mesh(armGeo, primaryMat);
    lArm.position.y = -0.42 * s;
    const lFistGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 * s, 0), glowMat);
    lFistGlow.position.y = -0.95 * s;
    leftArmPivot.add(lArm, lFistGlow);

    const rArm = new THREE.Mesh(armGeo, metalMat);
    rArm.position.y = -0.42 * s;
    const rFistGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 * s, 0), glowMat);
    rFistGlow.position.y = -0.95 * s;
    rightArmPivot.add(rArm, rFistGlow);
  } else if (
    def.archetype === 'sentinel' ||
    def.archetype === 'frostbell_sentinel' ||
    def.archetype === 'nameless_bell'
  ) {
    // Monumental Floating Cathedral Bell Boss with Astrolabe Rings
    torsoGroup.position.y = 0.82 * s;
    const bellGeo = createBellLatheGeometry(0.8 * s, 1.65 * s);
    const bellMesh = new THREE.Mesh(bellGeo, metalMat);
    bellMesh.castShadow = true;
    const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 * s, 1), glowMat);
    innerCore.position.y = 0.36 * s;
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.54 * s, 0.08 * s, 8, 20), primaryMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 1.62 * s;
    torsoGroup.add(bellMesh, innerCore, crownRing);
    accentMeshes.push(innerCore);

    orbitRingPivot = new THREE.Group();
    orbitRingPivot.position.y = 0.75 * s;
    const astrolabe1 = new THREE.Mesh(new THREE.TorusGeometry(1.18 * s, 0.045 * s, 8, 28), glowMat);
    astrolabe1.rotation.x = Math.PI / 3;
    const astrolabe2 = new THREE.Mesh(new THREE.TorusGeometry(1.04 * s, 0.04 * s, 8, 28), metalMat);
    astrolabe2.rotation.y = Math.PI / 3;
    orbitRingPivot.add(astrolabe1, astrolabe2);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * s, 0), glowMat);
      shard.position.set(Math.cos(ang) * 1.18 * s, 0, Math.sin(ang) * 1.18 * s);
      orbitRingPivot.add(shard);
      accentMeshes.push(shard);
    }
    torsoGroup.add(orbitRingPivot);
  } else {
    // Articulated Armored Humanoid / Elite / Butcher / Warden / Bellguard / Thief / Devourer
    torsoGroup.position.y = 0.75 * s;
    leftLegPivot.position.set(-0.2 * s, 0.74 * s, 0);
    rightLegPivot.position.set(0.2 * s, 0.74 * s, 0);
    const legGeo = new THREE.CylinderGeometry(0.12 * s, 0.1 * s, 0.74 * s, 8);
    for (const lp of [leftLegPivot, rightLegPivot]) {
      const leg = new THREE.Mesh(legGeo, primaryMat);
      leg.position.y = -0.37 * s;
      lp.add(leg);
    }

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.72 * s, 0.58 * s, 0.44 * s), metalMat);
    chest.position.y = 0.36 * s;
    chest.castShadow = true;
    const robeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.48 * s, 0.56 * s, 10), primaryMat);
    robeSkirt.position.y = 0.02 * s;
    torsoGroup.add(chest, robeSkirt);

    headGroup.position.y = 0.82 * s;
    const head =
      def.archetype === 'thief'
        ? new THREE.Mesh(createBellLatheGeometry(0.26 * s, 0.46 * s), metalMat)
        : new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 12, 10), primaryMat);
    if (def.archetype === 'thief') {
      head.rotation.x = Math.PI;
      head.position.y = 0.12 * s;
    }
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.08 * s, 0.14 * s), glowMat);
    visor.position.set(0, 0.02 * s, 0.2 * s);
    headGroup.add(head, visor);
    accentMeshes.push(visor);

    leftArmPivot.position.set(-0.46 * s, 0.56 * s, 0);
    rightArmPivot.position.set(0.46 * s, 0.56 * s, 0);
    const armGeo = new THREE.CylinderGeometry(0.1 * s, 0.09 * s, 0.52 * s, 8);
    const lA = new THREE.Mesh(armGeo, primaryMat);
    lA.position.y = -0.24 * s;
    leftArmPivot.add(lA);
    const rA = new THREE.Mesh(armGeo, primaryMat);
    rA.position.y = -0.24 * s;
    rightArmPivot.add(rA);

    weaponPivot.position.set(0, -0.44 * s, 0.16 * s);
    if (def.archetype === 'bellguard') {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.92 * s, 1.3 * s, 0.18 * s), metalMat);
      shield.position.set(-0.18 * s, -0.1 * s, 0.42 * s);
      const chestBell = new THREE.Mesh(createBellLatheGeometry(0.22 * s, 0.36 * s), glowMat);
      chestBell.position.set(-0.18 * s, -0.1 * s, 0.54 * s);
      leftArmPivot.add(shield, chestBell);
    } else if (def.archetype === 'devourer') {
      const maw = new THREE.Mesh(new THREE.TorusGeometry(0.45 * s, 0.14 * s, 10, 16), glowMat);
      maw.position.set(0, 0.32 * s, 0.32 * s);
      torsoGroup.add(maw);
    } else {
      const blade = new THREE.Mesh(createBeveledBladeGeometry(1.25 * s, 0.26 * s, 0.055), metalMat);
      blade.rotation.y = Math.PI / 2;
      blade.position.set(0, 0.04 * s, 0.55 * s);
      const bladeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.045 * s, 0.065 * s, 0.92 * s), glowMat);
      bladeGlow.position.set(0, 0.04 * s, 0.58 * s);
      weaponPivot.add(blade, bladeGlow);
      accentMeshes.push(bladeGlow);
    }
  }

  const shadowDisc = createContactShadow(shadowTex, Math.max(0.68, 0.78 * s));
  root.add(shadowDisc);

  return {
    root,
    bodyGroup,
    torsoGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    capePivot,
    weaponPivot,
    wingLeftPivot,
    wingRightPivot,
    orbitRingPivot,
    accentMeshes,
    emissiveMaterials,
    hitFlashMaterials,
    shadowDisc,
  };
}

// === Gothic Ribbed Monumental Bell Sanctuary (Swinging Bell + Twin Braziers + Hanging Chains) ===
export function buildMonumentalBellProp(glowDecalTex?: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x262022, roughness: 0.88, metalness: 0.1 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x1a1518, roughness: 0.92, metalness: 0.08 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x9b6c3c, roughness: 0.26, metalness: 0.88 });
  const trimBronzeMat = new THREE.MeshStandardMaterial({ color: 0xc99652, roughness: 0.24, metalness: 0.9 });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff8a2b, toneMapped: false });
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x4ae0ff, toneMapped: false });

  // Stepped octagonal cathedral dais
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 4.1, 0.42, 8), darkStoneMat);
  base1.position.y = 0.21;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.25, 0.4, 8), stoneMat);
  base2.position.y = 0.62;
  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.055, 8, 24), trimBronzeMat);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.y = 0.82;
  group.add(base1, base2, daisRing);

  // Fluted Gothic Columns with Bases & Capitals
  for (const sx of [-2.45, 2.45]) {
    const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.65, 8), darkStoneMat);
    colBase.position.set(sx, 1.12, 0);
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 5.2, 10), stoneMat);
    colShaft.position.set(sx, 4.02, 0);
    colShaft.castShadow = true;
    const colRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 16), trimBronzeMat);
    colRing.rotation.x = Math.PI / 2;
    colRing.position.set(sx, 4.2, 0);
    const colCap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 0.55, 8), darkStoneMat);
    colCap.position.set(sx, 6.75, 0);
    group.add(colBase, colShaft, colRing, colCap);
  }

  // Pointed Gothic Arch Ribs (TubeGeometry) meeting at a carved spire apex
  const leftArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.45, 6.85, 0),
    new THREE.Vector3(-1.9, 8.1, 0),
    new THREE.Vector3(-0.9, 8.85, 0),
    new THREE.Vector3(0, 9.25, 0),
  ]);
  const rightArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.45, 6.85, 0),
    new THREE.Vector3(1.9, 8.1, 0),
    new THREE.Vector3(0.9, 8.85, 0),
    new THREE.Vector3(0, 9.25, 0),
  ]);
  const leftArch = new THREE.Mesh(new THREE.TubeGeometry(leftArchCurve, 16, 0.3, 8, false), stoneMat);
  const rightArch = new THREE.Mesh(new THREE.TubeGeometry(rightArchCurve, 16, 0.3, 8, false), stoneMat);
  const apexSpire = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.45, 6), trimBronzeMat);
  apexSpire.position.set(0, 9.95, 0);
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.36, 0.48), darkStoneMat);
  crossBeam.position.set(0, 6.85, 0);
  group.add(leftArch, rightArch, apexSpire, crossBeam);

  // Swinging Bell Pivot (animated gently in GameEngine!)
  const bellPivot = new THREE.Group();
  bellPivot.name = 'sanctuary_bell_pivot';
  bellPivot.position.set(0, 6.85, 0);

  const yoke = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 0.6), darkStoneMat);
  const bell = new THREE.Mesh(createBellLatheGeometry(1.62, 3.05), bronzeMat);
  bell.position.set(0, -3.55, 0);
  bell.castShadow = true;

  // Forged relief bands around the bronze bell
  const bandTop = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 8, 24), trimBronzeMat);
  bandTop.rotation.x = Math.PI / 2;
  bandTop.position.set(0, -1.2, 0);
  const bandMid = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.05, 8, 24), trimBronzeMat);
  bandMid.rotation.x = Math.PI / 2;
  bandMid.position.set(0, -2.35, 0);
  const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.055, 8, 28), emberMat);
  rimGlow.rotation.x = Math.PI / 2;
  rimGlow.position.set(0, -3.38, 0);

  // Curved glowing astral crack hugging the bell contour
  const crackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -1.35, 0.85),
    new THREE.Vector3(0.18, -2.05, 1.02),
    new THREE.Vector3(-0.05, -2.75, 1.24),
    new THREE.Vector3(0.24, -3.42, 1.44),
  ]);
  const crackMesh = new THREE.Mesh(new THREE.TubeGeometry(crackCurve, 14, 0.042, 6, false), crackMat);

  // Inner clapper
  const clapperShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), darkStoneMat);
  clapperShaft.position.set(0, -2.1, 0);
  const clapperOrb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), emberMat);
  clapperOrb.position.set(0, -3.52, 0);

  bellPivot.add(yoke, bell, bandTop, bandMid, rimGlow, crackMesh, clapperShaft, clapperOrb);
  group.add(bellPivot);

  // Flanking Iron Sanctuary Braziers
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xff6b1a, toneMapped: false });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xffe26b, toneMapped: false });
  for (const sx of [-3.3, 3.3]) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.35, 8), darkStoneMat);
    ped.position.set(sx, 0.675, 1.75);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.22, 0.44, 8), trimBronzeMat);
    bowl.position.set(sx, 1.52, 1.75);
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.82, 7), flameOuterMat);
    f1.position.set(sx, 2.08, 1.75);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 7), flameInnerMat);
    f2.position.set(sx, 1.94, 1.75);
    group.add(ped, bowl, f1, f2);

    if (glowDecalTex) {
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 4.2),
        new THREE.MeshBasicMaterial({
          map: glowDecalTex,
          color: 0xff7b29,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        }),
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(sx, 0.03, 1.75);
      group.add(pool);
    }
  }

  return group;
}

export function buildRoomPortalArch(accentHex: number, glowDecalTex?: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x241f26, roughness: 0.86, metalness: 0.14 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x9c825e, roughness: 0.28, metalness: 0.86 });
  const brazierFlameMat = new THREE.MeshBasicMaterial({ color: 0xff7b24, toneMapped: false });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xffe478, toneMapped: false });
  const portalMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.35,
    toneMapped: false,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });

  // Fluted stone jamb pillars
  for (const sx of [-2.15, 2.15]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.5, 1.1), stoneMat);
    plinth.position.set(sx, 0.25, 0);
    const jamb = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 4.1, 8), stoneMat);
    jamb.position.set(sx, 2.55, 0);
    group.add(plinth, jamb);
  }

  // Pointed Gothic Lintel Arch
  const archL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.15, 4.5, 0),
    new THREE.Vector3(-1.35, 5.4, 0),
    new THREE.Vector3(0, 5.85, 0),
  ]);
  const archR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.15, 4.5, 0),
    new THREE.Vector3(1.35, 5.4, 0),
    new THREE.Vector3(0, 5.85, 0),
  ]);
  const mArchL = new THREE.Mesh(new THREE.TubeGeometry(archL, 12, 0.34, 8, false), stoneMat);
  const mArchR = new THREE.Mesh(new THREE.TubeGeometry(archR, 12, 0.34, 8, false), stoneMat);
  const crestBell = new THREE.Mesh(createBellLatheGeometry(0.45, 0.85), trimMat);
  crestBell.position.set(0, 4.85, 0.25);

  // Flanking Portal Braziers + Floor Firelight Pools
  for (const sx of [-3.0, 3.0]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.2, 0.46, 8), trimMat);
    bowl.position.set(sx, 1.38, 0.72);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 1.18, 8), stoneMat);
    stand.position.set(sx, 0.59, 0.72);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.64, 7), brazierFlameMat);
    flame.position.set(sx, 1.84, 0.72);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 7), innerFlameMat);
    core.position.set(sx, 1.72, 0.72);
    group.add(stand, bowl, flame, core);

    if (glowDecalTex) {
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 3.8),
        new THREE.MeshBasicMaterial({
          map: glowDecalTex,
          color: 0xff7c2e,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        }),
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(sx, 0.03, 0.72);
      group.add(pool);
    }
  }

  const veil = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.6), portalMat);
  veil.position.set(0, 2.3, 0);
  veil.name = 'portal_veil';
  group.add(mArchL, mArchR, crestBell, veil);
  return group;
}

export function buildCampfireProp(glowDecalTex?: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x352e2d, roughness: 0.9, metalness: 0.06 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x26150d, roughness: 0.94, metalness: 0.0 });
  const coalMat = new THREE.MeshBasicMaterial({ color: 0xff4500, toneMapped: false });
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xff6218,
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
  });
  const midFlameMat = new THREE.MeshBasicMaterial({
    color: 0xffa62b,
    transparent: true,
    opacity: 0.94,
    toneMapped: false,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xfff08a,
    toneMapped: false,
  });

  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), stoneMat);
    rock.position.set(Math.cos(ang) * 0.98, 0.15, Math.sin(ang) * 0.98);
    rock.rotation.set(i, i * 0.7, 0);
    group.add(rock);
  }
  const coalBed = new THREE.Mesh(new THREE.CircleGeometry(0.76, 16), coalMat);
  coalBed.rotation.x = -Math.PI / 2;
  coalBed.position.y = 0.04;
  group.add(coalBed);

  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 1.2, 7), woodMat);
    log.position.set(0, 0.22, 0);
    log.rotation.z = 0.7;
    log.rotation.y = (i * Math.PI) / 2 + 0.3;
    group.add(log);
  }

  // Multi-tongue dancing flame cluster
  const flameGroup = new THREE.Group();
  flameGroup.name = 'campfire_flame';
  const mainOuter = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.38, 7), outerFlameMat);
  mainOuter.position.y = 0.74;
  const sideL = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.96, 6), midFlameMat);
  sideL.position.set(-0.22, 0.56, 0.12);
  sideL.rotation.z = 0.18;
  const sideR = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.88, 6), midFlameMat);
  sideR.position.set(0.22, 0.52, -0.1);
  sideR.rotation.z = -0.2;
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.76, 7), innerFlameMat);
  inner.position.y = 0.48;
  flameGroup.add(mainOuter, sideL, sideR, inner);
  group.add(flameGroup);

  if (glowDecalTex) {
    const firePool = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshBasicMaterial({
        map: glowDecalTex,
        color: 0xff7524,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    );
    firePool.rotation.x = -Math.PI / 2;
    firePool.position.y = 0.035;
    group.add(firePool);
  }

  return group;
}

export function buildObstacleProp(
  style: 'pillar' | 'ice_pillar' | 'crate' | 'furnace' | 'shrine',
  accentHex: number,
  glowDecalTex?: THREE.CanvasTexture,
): THREE.Group {
  const group = new THREE.Group();
  if (style === 'crate') {
    // Rich Bazaar Market Stall / Crates with Lantern
    const wood = new THREE.MeshStandardMaterial({ color: 0x4f3322, roughness: 0.88, metalness: 0.05 });
    const band = new THREE.MeshStandardMaterial({ color: 0x6b6058, roughness: 0.34, metalness: 0.82 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x6b281c, roughness: 0.9, metalness: 0.02 });
    const lanternGlow = new THREE.MeshBasicMaterial({ color: 0xffa644, toneMapped: false });

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.25, 1.4), wood);
    box.position.y = 0.625;
    box.castShadow = true;
    box.receiveShadow = true;
    const strip1 = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.14, 1.46), band);
    strip1.position.y = 0.25;
    const strip2 = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.14, 1.46), band);
    strip2.position.y = 1.02;
    const crateTop = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.72), wood);
    crateTop.position.set(-0.22, 1.5, -0.15);
    crateTop.rotation.y = 0.28;
    const drape = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.75), cloth);
    drape.position.set(0, 1.28, 0.34);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lanternGlow);
    lantern.position.set(0.4, 1.44, 0.32);
    group.add(box, strip1, strip2, crateTop, drape, lantern);
  } else if (style === 'furnace') {
    const stone = new THREE.MeshStandardMaterial({ color: 0x2c2422, roughness: 0.86, metalness: 0.14 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x62564e, roughness: 0.32, metalness: 0.85 });
    const lava = new THREE.MeshBasicMaterial({ color: 0xff5a14, toneMapped: false });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.5, 1.38, 8), stone);
    base.position.y = 0.69;
    base.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.2, 8, 16), iron);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.4;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.26, 14), lava);
    core.position.y = 1.3;
    group.add(base, rim, core);
  } else if (style === 'ice_pillar') {
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x6dd5fa,
      roughness: 0.14,
      metalness: 0.16,
      emissive: 0x1d6288,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.86,
    });
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1c3140, roughness: 0.82, metalness: 0.2 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.25, 0.45, 6), plinthMat);
    plinth.position.y = 0.225;
    const crystal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.82, 3.85, 6), iceMat);
    crystal.position.y = 2.32;
    crystal.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.92, 6), iceMat);
    tip.position.y = 4.7;
    const sideShard = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 5), iceMat);
    sideShard.position.set(0.55, 1.15, 0.35);
    sideShard.rotation.z = -0.28;
    group.add(plinth, crystal, tip, sideShard);
  } else if (style === 'shrine') {
    const stone = new THREE.MeshStandardMaterial({ color: 0x26202a, roughness: 0.84, metalness: 0.15 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x9c825e, roughness: 0.3, metalness: 0.86 });
    const glow = new THREE.MeshBasicMaterial({ color: accentHex, toneMapped: false });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.45, 8), stone);
    base.position.y = 0.225;
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.35, 1.0), stone);
    pedestal.position.y = 1.12;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 20), trim);
    ring.position.y = 2.35;
    ring.rotation.x = Math.PI / 4;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glow);
    orb.position.y = 2.35;
    orb.name = 'shrine_orb';
    group.add(base, pedestal, ring, orb);
  } else {
    // Fluted Gothic Brazier Pillar
    const stone = new THREE.MeshStandardMaterial({ color: 0x2e2828, roughness: 0.86, metalness: 0.14 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0x8f7454, roughness: 0.3, metalness: 0.86 });
    const flameMat = new THREE.MeshBasicMaterial({ color: accentHex, toneMapped: false });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.08, 0.5, 8), stone);
    base.position.y = 0.25;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 4.35, 10), stone);
    shaft.position.y = 2.65;
    shaft.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.7, 0.45, 8), stone);
    cap.position.y = 5.05;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.055, 8, 18), bronze);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.65;
    const runeBand = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.035, 6, 18), flameMat);
    runeBand.rotation.x = Math.PI / 2;
    runeBand.position.y = 2.95;

    // Crown brazier fire atop pillar
    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.35, 0.28, 8), bronze);
    topBowl.position.y = 5.38;
    const topFlame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 7), flameMat);
    topFlame.position.y = 5.82;

    group.add(base, shaft, cap, collar, runeBand, topBowl, topFlame);

    if (glowDecalTex) {
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 4.2),
        new THREE.MeshBasicMaterial({
          map: glowDecalTex,
          color: accentHex,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        }),
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.025;
      group.add(pool);
    }
  }
  return group;
}
