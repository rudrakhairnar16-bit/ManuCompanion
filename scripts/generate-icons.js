#!/usr/bin/env node
/**
 * Manu Companion - Icon Generator
 * Generates extension icons (16x16, 48x48, 128x128) as SVG data URIs
 * and converts them to PNG using Node.js built-in modules.
 *
 * Run: node scripts/generate-icons.js
 */

const fs = require('fs');
const path = require('path');

const ICON_SIZES = [16, 48, 128];
const ICONS_DIR = path.join(__dirname, '..', 'extension', 'assets', 'icons');

// Manu-colored SVG icon template
function generateManuSVG(size) {
  return `
<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="hairGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#a855f7"/>
      <stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
  </defs>

  <!-- Background circle -->
  <circle cx="100" cy="100" r="90" fill="#0f172a"/>

  <!-- Head -->
  <ellipse cx="100" cy="95" rx="42" ry="48" fill="#f1f5f9" stroke="#94a3b8" stroke-width="3"/>

  <!-- Hair -->
  <path d="M 85 25 Q 100 15 115 25 Q 125 30 130 40 Q 132 50 125 60 Q 120 55 115 50 Q 110 45 105 40 Q 100 35 95 40 Q 90 45 85 50 Q 80 55 75 60 Q 68 50 65 40 Q 70 30 80 25 Q 90 20 85 25 Z"
        fill="url(#hairGrad)"/>

  <!-- Eyes -->
  <g transform="translate(80, 90)">
    <circle cx="0" cy="0" r="13" fill="#ffffff" stroke="#1e293b" stroke-width="2"/>
    <circle cx="0" cy="0" r="6" fill="#1e293b"/>
    <circle cx="3" cy="-3" r="3" fill="white" opacity="0.8"/>
  </g>
  <g transform="translate(120, 90)">
    <circle cx="0" cy="0" r="13" fill="#ffffff" stroke="#1e293b" stroke-width="2"/>
    <circle cx="0" cy="0" r="6" fill="#1e293b"/>
    <circle cx="3" cy="-3" r="3" fill="white" opacity="0.8"/>
  </g>

  <!-- Mouth -->
  <path d="M 90 112 Q 100 118 110 112" fill="none" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>

  <!-- Cheeks -->
  <ellipse cx="78" cy="105" rx="6" ry="4" fill="#f472b6" opacity="0.6"/>
  <ellipse cx="122" cy="105" rx="6" ry="4" fill="#f472b6" opacity="0.6"/>

  <!-- Headphones -->
  <circle cx="62" cy="90" r="16" fill="#334155" stroke="#1e293b" stroke-width="2"/>
  <circle cx="138" cy="90" r="16" fill="#334155" stroke="#1e293b" stroke-width="2"/>
  <path d="M 50 85 Q 100 65 150 85" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
</svg>
`;
}

function generateAllIcons() {
  // Ensure icons directory exists
  if (!fs.existsSync(ICONS_DIR)) {
    fs.mkdirSync(ICONS_DIR, { recursive: true });
    console.log(`[Icons] Created directory: ${ICONS_DIR}`);
  }

  const generated = [];

  for (const size of ICON_SIZES) {
    const svgContent = generateManuSVG(size);
    const svgPath = path.join(ICONS_DIR, `manu-${size}.svg`);
    const pngPath = path.join(ICONS_DIR, `manu-${size}.png`);

    // Write SVG source
    fs.writeFileSync(svgPath, svgContent);
    generated.push({ size, path: svgPath, type: 'svg' });

    // Try to convert SVG to PNG using available tools
    try {
      // Try ImageMagick
      const { execSync } = require('child_process');
      try {
        execSync(`convert -background none -size ${size}x${size} ${svgPath} ${pngPath}`, {
          stdio: 'pipe',
        });
        generated.push({ size, path: pngPath, type: 'png' });
        console.log(`[Icons] Generated ${size}x${size} PNG via ImageMagick`);
        continue;
      } catch (err) {
        // ImageMagick not available, try other methods
      }

      // Try rsvg-convert
      try {
        execSync(`rsvg-convert -w ${size} -h ${size} -o ${pngPath} ${svgPath}`, {
          stdio: 'pipe',
        });
        generated.push({ size, path: pngPath, type: 'png' });
        console.log(`[Icons] Generated ${size}x${size} PNG via rsvg-convert`);
        continue;
      } catch (err) {
        // rsvg-convert not available
      }

      // Fallback: write PNG placeholder (1x1 transparent)
      const transparentPNG = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
        'base64'
      );
      fs.writeFileSync(pngPath, transparentPNG);
      generated.push({ size, path: pngPath, type: 'png-placeholder' });
      console.warn(`[Icons] WARNING: Could not generate real PNG for ${size}x${size}. SVG source saved at ${svgPath}`);
    } catch (err) {
      console.error(`[Icons] Error generating ${size}x${size}:`, err.message);
    }
  }

  console.log(`\n[Icons] Generated ${generated.length} files:`);
  generated.forEach((f) => {
    console.log(`  - ${f.type.toUpperCase()}: ${f.path}`);
  });

  console.log('\n[Icons] Next steps:');
  console.log('  1. Replace placeholder PNGs with real icons if needed');
  console.log('  2. Or use an online SVG-to-PNG converter');
  console.log('  3. SVG files are ready to use as-is');
}

generateAllIcons();