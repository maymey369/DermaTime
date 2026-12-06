/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

/**
 * Generates a soft radial star-orb sprite texture for magical particles and dust motes.
 */
export function createGlowSpriteTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.18, 'rgba(235, 248, 255, 0.92)');
    grad.addColorStop(0.45, 'rgba(186, 230, 253, 0.38)');
    grad.addColorStop(0.75, 'rgba(196, 181, 253, 0.1)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle tileable wood-grain albedo map so wooden tables, beams, and shelves
 * have warm organic texture variation instead of flat solid color.
 */
export function createWoodGrainTexture(maxAnisotropy: number, size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#d6c3b0';
    ctx.fillRect(0, 0, size, size);

    // Subtle longitudinal grain fibers
    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * size;
      const thickness = 1 + (i % 4);
      const tone = 175 + Math.round(Math.sin(i * 0.65) * 28);
      ctx.strokeStyle = `rgba(${tone - 30}, ${tone - 52}, ${tone - 68}, 0.22)`;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        const wave = Math.sin((x / size) * Math.PI * 2 + i * 0.4) * 3.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    // Subtle plank seams
    ctx.strokeStyle = 'rgba(72, 42, 22, 0.28)';
    ctx.lineWidth = 2;
    [0.25, 0.5, 0.75].forEach((row) => {
      ctx.beginPath();
      ctx.moveTo(0, size * row);
      ctx.lineTo(size, size * row);
      ctx.stroke();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a neutral warm-stone masonry & roughness grain texture that can be tinted
 * cleanly per historical era (sandstone in Egypt, travertine in Rome, slate in modern lab).
 */
export function createStoneSurfaceTexture(
  maxAnisotropy: number,
  repeatX = 3,
  repeatY = 2,
  size = 512
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#e5e2dc';
    ctx.fillRect(0, 0, size, size);

    // Subtle mineral grain speckles
    for (let i = 0; i < 950; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 23421.631) % 1;
      const px = Math.abs(x) * size;
      const py = Math.abs(y) * size;
      const shade = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(90,82,74,0.12)';
      ctx.fillStyle = shade;
      ctx.fillRect(px, py, 2 + (i % 4), 2 + (i % 3));
    }

    // Subtle stone block courses
    const rows = 4;
    const rowH = size / rows;
    ctx.strokeStyle = 'rgba(70, 60, 50, 0.16)';
    ctx.lineWidth = 2.5;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      const offset = (r % 2) * (size * 0.25);
      for (let c = 0; c < 2; c++) {
        const vx = (offset + c * (size * 0.5)) % size;
        ctx.beginPath();
        ctx.moveTo(vx, y);
        ctx.lineTo(vx, y + rowH);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
