import * as THREE from 'three';
import type { LayerId } from '../types';

export interface LayerTextureSet {
  floorColor: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  wallColor: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
}

export interface ProceduralTextureBank {
  layers: Record<LayerId, LayerTextureSet>;
  contactShadow: THREE.CanvasTexture;
  ringDecal: THREE.CanvasTexture;
  ritualCircle: THREE.CanvasTexture;
  glowDecal: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildFloorPair(
  layer: LayerId,
  maxAniso: number,
): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  // Deep dark mortar base
  ctx.fillStyle = layer === 1 ? '#120d0b' : layer === 2 ? '#0b1620' : '#0b0712';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  let seed = layer * 19937 + 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Staggered ashlar gothic flagstones (6 rows, irregular widths)
  const rows = 6;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const delta = Math.floor((rand() - 0.5) * 20);

      // Rich stone slab gradient for bevelled relief
      const grad = ctx.createLinearGradient(x, y, x + colW, y + rowH);
      if (layer === 1) {
        grad.addColorStop(0, `rgb(${48 + delta},${38 + delta},${35 + delta})`);
        grad.addColorStop(1, `rgb(${29 + delta},${23 + delta},${22 + delta})`);
      } else if (layer === 2) {
        grad.addColorStop(0, `rgb(${32 + delta},${58 + delta},${76 + delta})`);
        grad.addColorStop(1, `rgb(${18 + delta},${36 + delta},${50 + delta})`);
      } else {
        grad.addColorStop(0, `rgb(${31 + delta},${22 + delta},${46 + delta})`);
        grad.addColorStop(1, `rgb(${17 + delta},${12 + delta},${27 + delta})`);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

      // Chiseled inner bevel highlight
      ctx.strokeStyle =
        layer === 1
          ? 'rgba(215, 160, 120, 0.12)'
          : layer === 2
            ? 'rgba(175, 232, 255, 0.18)'
            : 'rgba(195, 140, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 4.5, y + 4.5, colW - 9, rowH - 9);

      // Bump map relief
      const bVal = 155 + delta;
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x + 4, y + 4, colW - 8, rowH - 8);
      bCtx.strokeStyle = '#181818';
      bCtx.lineWidth = 4;
      bCtx.strokeRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  // Fine stone pitting, ash dust, and mineral flecks
  for (let i = 0; i < 900; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 0.8 + rand() * 3.0;
    if (layer === 1) {
      ctx.fillStyle = rand() > 0.88 ? 'rgba(255,118,45,0.22)' : 'rgba(10,8,8,0.34)';
    } else if (layer === 2) {
      ctx.fillStyle = rand() > 0.7 ? 'rgba(180,238,255,0.24)' : 'rgba(8,18,28,0.3)';
    } else {
      ctx.fillStyle = rand() > 0.8 ? 'rgba(192,112,255,0.28)' : 'rgba(6,4,12,0.36)';
    }
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing magma / frost / void fracture fissures
  for (let i = 0; i < 12; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    ctx.beginPath();
    bCtx.beginPath();
    ctx.moveTo(cx, cy);
    bCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (rand() - 0.5) * 58;
      cy += (rand() - 0.5) * 58;
      ctx.lineTo(cx, cy);
      bCtx.lineTo(cx, cy);
    }
    ctx.strokeStyle =
      layer === 1
        ? 'rgba(255, 112, 36, 0.36)'
        : layer === 2
          ? 'rgba(130, 224, 255, 0.42)'
          : 'rgba(190, 108, 255, 0.44)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    bCtx.strokeStyle = '#0e0e0e';
    bCtx.lineWidth = 2.8;
    bCtx.stroke();
  }

  const color = configureTexture(new THREE.CanvasTexture(cCanvas), true, 6, 6, maxAniso);
  const bump = configureTexture(new THREE.CanvasTexture(bCanvas), false, 6, 6, maxAniso);
  return { color, bump };
}

function buildWallPair(
  layer: LayerId,
  maxAniso: number,
): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = layer === 1 ? '#140f0e' : layer === 2 ? '#0c1822' : '#0b0714';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  const cols = 4;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const shade = ((r * 11 + c * 17) % 17) - 8;
      if (layer === 1) {
        ctx.fillStyle = `rgb(${38 + shade},${30 + shade},${27 + shade})`;
      } else if (layer === 2) {
        ctx.fillStyle = `rgb(${23 + shade},${41 + shade},${55 + shade})`;
      } else {
        ctx.fillStyle = `rgb(${24 + shade},${17 + shade},${35 + shade})`;
      }
      ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeRect(bx + 2.5, by + 2.5, colW - 5, rowH - 5);

      bCtx.fillStyle = `rgb(${155 + shade},${155 + shade},${155 + shade})`;
      bCtx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
    }
  }

  // Carved gothic dado band + vertical soot occlusion
  ctx.fillStyle = layer === 1 ? 'rgba(232,122,53,0.18)' : layer === 2 ? 'rgba(86,194,232,0.22)' : 'rgba(182,106,255,0.22)';
  ctx.fillRect(0, size * 0.56, size, 4);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.05)');
  grad.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const color = configureTexture(new THREE.CanvasTexture(cCanvas), true, 6, 2, maxAniso);
  const bump = configureTexture(new THREE.CanvasTexture(bCanvas), false, 6, 2, maxAniso);
  return { color, bump };
}

function buildContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRingDecalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.96)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(half, half, half - 14, 0, Math.PI * 2);
  ctx.stroke();

  const grad = ctx.createRadialGradient(half, half, half * 0.2, half, half, half - 14);
  grad.addColorStop(0, 'rgba(255,255,255,0.04)');
  grad.addColorStop(0.75, 'rgba(255,255,255,0.2)');
  grad.addColorStop(1, 'rgba(255,255,255,0.48)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(half, half, half - 14, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRitualCircleTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  // Outer double ring
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, 236, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 222, 0, Math.PI * 2);
  ctx.stroke();

  // Middle arcane ring
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(c, c, 154, 0, Math.PI * 2);
  ctx.stroke();

  // Inner bell-echo ring
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 74, 0, Math.PI * 2);
  ctx.stroke();

  // 24 clockwork rune ticks & 8 compass rays
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const inner = i % 3 === 0 ? 154 : 204;
    const outer = 222;
    ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
    ctx.lineTo(c + Math.cos(a) * outer, c + Math.sin(a) * outer);
    ctx.stroke();
  }

  // Inscribed geometric octagram
  for (let k = 0; k < 2; k++) {
    const rot = (k * Math.PI) / 4;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = rot + (i * Math.PI) / 2;
      const px = c + Math.cos(a) * 154;
      const py = c + Math.sin(a) * 154;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildGlowDecalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(0.68, 'rgba(255, 255, 255, 0.12)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTextureBank(renderer: THREE.WebGLRenderer): ProceduralTextureBank {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const l1Floor = buildFloorPair(1, maxAniso);
  const l1Wall = buildWallPair(1, maxAniso);
  const l2Floor = buildFloorPair(2, maxAniso);
  const l2Wall = buildWallPair(2, maxAniso);
  const l3Floor = buildFloorPair(3, maxAniso);
  const l3Wall = buildWallPair(3, maxAniso);
  const contactShadow = buildContactShadowTexture();
  const ringDecal = buildRingDecalTexture();
  const ritualCircle = buildRitualCircleTexture(maxAniso);
  const glowDecal = buildGlowDecalTexture();

  const layers: Record<LayerId, LayerTextureSet> = {
    1: { floorColor: l1Floor.color, floorBump: l1Floor.bump, wallColor: l1Wall.color, wallBump: l1Wall.bump },
    2: { floorColor: l2Floor.color, floorBump: l2Floor.bump, wallColor: l2Wall.color, wallBump: l2Wall.bump },
    3: { floorColor: l3Floor.color, floorBump: l3Floor.bump, wallColor: l3Wall.color, wallBump: l3Wall.bump },
  };

  return {
    layers,
    contactShadow,
    ringDecal,
    ritualCircle,
    glowDecal,
    dispose: () => {
      for (const l of [1, 2, 3] as LayerId[]) {
        layers[l].floorColor.dispose();
        layers[l].floorBump.dispose();
        layers[l].wallColor.dispose();
        layers[l].wallBump.dispose();
      }
      contactShadow.dispose();
      ringDecal.dispose();
      ritualCircle.dispose();
      glowDecal.dispose();
    },
  };
}
