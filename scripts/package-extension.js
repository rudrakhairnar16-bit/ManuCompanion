#!/usr/bin/env node
/**
 * Package Manu Companion for ALL major browsers:
 * - Chromium (Chrome, Brave, Edge, Opera, Vivaldi, Arc): ZIP + unpacked folder
 * - Firefox (Firefox 109+ / AMO): ZIP + unpacked folder with gecko manifest
 */

'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const rootDir = path.join(__dirname, '..');
const extDir = path.join(rootDir, 'extension');
const distDir = path.join(rootDir, 'dist');

const INCLUDE_FILES = [
  'manifest.json',
  'background.js',
  'content.js',
  'popup.html',
  'popup.js',
  'settings.html',
  'settings.js',
  'components/mascot.js',
  'components/markdown.js',
  'components/styles.js',
  'components/voice.js',
  'assets/icons/manu-16.png',
  'assets/icons/manu-48.png',
  'assets/icons/manu-128.png',
];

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

function createZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const data = entry.data;
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const crc = crc32(data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function buildFirefoxManifest(chromiumManifest) {
  const ff = { ...chromiumManifest };
  delete ff.minimum_chrome_version;
  delete ff.optional_host_permissions;
  ff.background = {
    scripts: ['background.js'],
  };
  ff.browser_specific_settings = {
    gecko: {
      id: 'manu-companion@manu.dev',
      strict_min_version: '109.0',
    },
  };
  return JSON.stringify(ff, null, 2) + '\n';
}

function buildTarget(targetName, manifestText, version) {
  const unpackedDir = path.join(distDir, `manu-companion-${targetName}-unpacked`);
  const zipPath = path.join(distDir, `manu-companion-${targetName}-v${version}.zip`);

  fs.rmSync(unpackedDir, { recursive: true, force: true });
  fs.mkdirSync(unpackedDir, { recursive: true });

  const entries = INCLUDE_FILES.map((rel) => {
    const src = path.join(extDir, rel);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing required extension file: ${rel}`);
    }
    const data = rel === 'manifest.json'
      ? Buffer.from(manifestText, 'utf8')
      : fs.readFileSync(src);
    const dst = path.join(unpackedDir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, data);
    return { name: rel, data };
  });

  const zipBuf = createZipBuffer(entries);
  fs.writeFileSync(zipPath, zipBuf);
  const sizeKb = (zipBuf.length / 1024).toFixed(1);
  console.log(`[Package] ${targetName}: ${zipPath} (${sizeKb} KB) + ${unpackedDir}`);
  return { zipPath, unpackedDir };
}

function buildPackage() {
  fs.mkdirSync(distDir, { recursive: true });
  const rawManifest = fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8');
  const parsed = JSON.parse(rawManifest);

  const chromium = buildTarget('chromium', rawManifest, parsed.version);
  const firefox = buildTarget('firefox', buildFirefoxManifest(parsed), parsed.version);
  return { chromium, firefox };
}

if (require.main === module) {
  buildPackage();
}

module.exports = { buildPackage, buildFirefoxManifest, INCLUDE_FILES, createZipBuffer };
