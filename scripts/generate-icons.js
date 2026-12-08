#!/usr/bin/env node
/**
 * Manu Nova - Extension Icon Generator
 * Generates Manu Nova SVG icons (16x16, 48x48, 128x128) and real PNG files
 * using pure Node.js (with zlib compression) — no external binaries required.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ICON_SIZES = [16, 48, 128];
const ICONS_DIR = path.join(__dirname, '..', 'extension', 'assets', 'icons');

function generateManuNovaSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
    <linearGradient id="crestGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#8b5cf6"/>
      <stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
    <linearGradient id="shellGrad" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#cbd5e1"/>
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="184" height="184" rx="46" fill="url(#bgGrad)" stroke="#334155" stroke-width="3"/>
  <path d="M 100 18 C 110 28 117 26 118 38 C 125 42 125 52 118 58 L 82 58 C 75 52 75 42 82 38 C 83 26 90 28 100 18 Z" fill="url(#crestGrad)"/>
  <rect x="30" y="84" width="16" height="36" rx="8" fill="url(#shellGrad)"/>
  <circle cx="38" cy="102" r="5" fill="#22d3ee"/>
  <rect x="154" y="84" width="16" height="36" rx="8" fill="url(#shellGrad)"/>
  <circle cx="162" cy="102" r="5" fill="#22d3ee"/>
  <rect x="44" y="48" width="112" height="104" rx="44" fill="url(#shellGrad)"/>
  <rect x="55" y="61" width="90" height="74" rx="32" fill="#020617"/>
  <ellipse cx="80" cy="96" rx="9" ry="12" fill="#22d3ee"/>
  <circle cx="83" cy="92" r="3" fill="#ffffff"/>
  <ellipse cx="120" cy="96" rx="9" ry="12" fill="#22d3ee"/>
  <circle cx="123" cy="92" r="3" fill="#ffffff"/>
  <path d="M 90 116 Q 100 123 110 116" fill="none" stroke="#22d3ee" stroke-width="4" stroke-linecap="round"/>
</svg>
`;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(buf, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const srcA = a / 255;
  const dstA = buf[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * srcA + buf[idx] * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round((g * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA);
  buf[idx + 2] = Math.round((b * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function sdfRoundedRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function renderManuNovaPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 200;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) / scale;
      const py = (y + 0.5) / scale;

      const bgDist = sdfRoundedRect(px, py, 100, 100, 90, 90, 44);
      if (bgDist < 1) {
        const alpha = Math.max(0, Math.min(1, 1 - bgDist)) * 255;
        const t = (px + py) / 400;
        blendPixel(rgba, size, x, y, Math.round(15 + t * 18), Math.round(23 + t * 8), Math.round(42 + t * 38), alpha);
      }

      const crestDist = Math.hypot((px - 100) / 18, (py - 40) / 22) - 1;
      if (crestDist < 0.2) {
        const ct = Math.max(0, Math.min(1, (px - 80) / 40));
        blendPixel(rgba, size, x, y, Math.round(139 - ct * 133), Math.round(92 + ct * 90), Math.round(246 - ct * 34), 245);
      }

      const headDist = sdfRoundedRect(px, py, 100, 102, 56, 52, 42);
      if (headDist < 1) {
        const alpha = Math.max(0, Math.min(1, 1 - headDist)) * 255;
        const shade = Math.max(0, Math.min(1, (py - 50) / 104));
        const val = Math.round(252 - shade * 42);
        blendPixel(rgba, size, x, y, val, val + 2, Math.min(255, val + 8), alpha);
      }

      const visorDist = sdfRoundedRect(px, py, 100, 102, 44, 36, 30);
      if (visorDist < 1) {
        const alpha = Math.max(0, Math.min(1, 1 - visorDist)) * 255;
        blendPixel(rgba, size, x, y, 5, 10, 24, alpha);
      }

      const leftEye = Math.hypot((px - 80) / 9, (py - 98) / 12) - 1;
      const rightEye = Math.hypot((px - 120) / 9, (py - 98) / 12) - 1;
      if (leftEye < 0.25 || rightEye < 0.25) {
        blendPixel(rgba, size, x, y, 34, 211, 238, 255);
      }
    }
  }

  return encodeRgbaPng(size, size, rgba);
}

function generateAllIcons() {
  if (!fs.existsSync(ICONS_DIR)) {
    fs.mkdirSync(ICONS_DIR, { recursive: true });
  }

  for (const size of ICON_SIZES) {
    const svgPath = path.join(ICONS_DIR, `manu-${size}.svg`);
    const pngPath = path.join(ICONS_DIR, `manu-${size}.png`);
    fs.writeFileSync(svgPath, generateManuNovaSVG(size));
    fs.writeFileSync(pngPath, renderManuNovaPng(size));
    console.log(`[Icons] Generated Manu Nova ${size}x${size} SVG & PNG`);
  }
}

if (require.main === module) {
  generateAllIcons();
}

module.exports = { generateManuNovaSVG, renderManuNovaPng, generateAllIcons };
