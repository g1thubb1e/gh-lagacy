import * as THREE from 'three';

/**
 * Procedural Planet Texture Generator
 * Creates a horizontally banded gas-giant style texture based on a single base color.
 */
export function makePlanetTexture(baseColorHex: string): THREE.CanvasTexture {
  const w = 1024, h = 512;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!;

  const baseColor = new THREE.Color(baseColorHex);
  const hsl = { h: 0, s: 0, l: 0 };
  baseColor.getHSL(hsl);

  // Vertical gradient base (pole to equator)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  const c1 = new THREE.Color().setHSL(hsl.h, hsl.s * 0.8, hsl.l * 0.8).getStyle();
  const c2 = new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l).getStyle();
  const c3 = new THREE.Color().setHSL(hsl.h, hsl.s * 1.2, hsl.l * 1.1).getStyle();

  grad.addColorStop(0.00, c1);
  grad.addColorStop(0.20, c2);
  grad.addColorStop(0.50, c3);
  grad.addColorStop(0.80, c2);
  grad.addColorStop(1.00, c1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal banding — many fine cloud bands
  for (let i = 0; i < 120; i++) {
    const y = Math.random() * h;
    const thickness = 1 + Math.random() * 4;
    const a = 0.05 + Math.random() * 0.15;
    const hueShift = (Math.random() - 0.5) * 0.1;
    const lightnessShift = (Math.random() - 0.5) * 0.2;

    ctx.fillStyle = `hsla(${hsl.h * 360 + hueShift * 360}, ${hsl.s * 100}%, ${hsl.l * 100 + lightnessShift * 100}%, ${a})`;
    ctx.fillRect(0, y, w, thickness);
  }

  // Brighter highlight bands
  for (let i = 0; i < 15; i++) {
    const y = Math.random() * h;
    const thickness = 2 + Math.random() * 6;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.03 + Math.random() * 0.07})`;
    ctx.fillRect(0, y, w, thickness);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
