#!/usr/bin/env node
/**
 * Generates every app icon from one drawing: public/icons/icon.svg (rounded tile),
 * public/icons/icon-maskable.svg (full-bleed, for Android masks), the manifest PNGs,
 * apple-touch-icon.png and src/app/favicon.ico.
 *
 * Rendering uses the Playwright Chromium already installed for e2e tests.
 * Run: node scripts/icons/generate-icons.mjs
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const iconsDir = path.join(root, "public/icons");

const DEFS = `<defs>
<linearGradient id="hl-bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#1D7F52"/><stop offset="0.55" stop-color="#0D5537"/><stop offset="1" stop-color="#073624"/>
</linearGradient>
<linearGradient id="hl-house" gradientUnits="userSpaceOnUse" x1="0" y1="11" x2="0" y2="53">
<stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D5E3DB"/>
</linearGradient>
<linearGradient id="hl-bar" gradientUnits="userSpaceOnUse" x1="0" y1="27" x2="0" y2="46">
<stop offset="0" stop-color="#8AF0B0"/><stop offset="1" stop-color="#1FAE5C"/>
</linearGradient>
<filter id="hl-shadow" x="-20%" y="-20%" width="140%" height="140%">
<feDropShadow dx="0" dy="1" stdDeviation="1.2" flood-color="#021A10" flood-opacity="0.35"/>
</filter>
</defs>`;

/** The house and bars ("Essencial"), drawn on a 64-unit grid. */
const MARK = `<g filter="url(#hl-shadow)">
<path d="M11 32 L32 13 L53 32" fill="none" stroke="url(#hl-house)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M18 26 V50 H46 V26" fill="none" stroke="url(#hl-house)" stroke-width="5.5" stroke-linejoin="round"/>
<rect x="21.75" y="38" width="5.5" height="8" rx="1.4" fill="url(#hl-bar)"/>
<rect x="28.75" y="33" width="5.5" height="13" rx="1.4" fill="url(#hl-bar)"/>
<rect x="35.75" y="27" width="5.5" height="19" rx="1.4" fill="url(#hl-bar)"/>
</g>`;

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n${DEFS}\n${body}\n</svg>\n`;

/** Rounded tile with transparent corners: favicons, sidebar mark, "any" manifest icons. */
const tileSvg = svg(`<rect width="64" height="64" rx="14" fill="url(#hl-bg)"/>\n${MARK}`);
/** Full-bleed square; the mark sits well inside the 80% safe zone. */
const maskableSvg = svg(
  `<rect width="64" height="64" fill="url(#hl-bg)"/>\n<g transform="translate(32 32) scale(0.86) translate(-32 -31.5)">${MARK}</g>`,
);

const MANIFEST_SIZES = [48, 72, 96, 128, 144, 152, 192, 256, 384, 512];
const FAVICON_SIZES = [16, 32, 48];

async function renderPng(page, source, size) {
  await page.setViewportSize({ width: size, height: size });
  const html = `<html><body style="margin:0">${source.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`;
  await page.setContent(html);
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

/** ICO container holding PNG images (supported by every current browser). */
function buildIco(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, entry);
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.png)]);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  writeFileSync(path.join(iconsDir, "icon.svg"), tileSvg);
  writeFileSync(path.join(iconsDir, "icon-maskable.svg"), maskableSvg);

  for (const size of MANIFEST_SIZES) {
    writeFileSync(path.join(iconsDir, `icon-${size}x${size}.png`), await renderPng(page, tileSvg, size));
  }
  writeFileSync(path.join(iconsDir, "icon-maskable-512x512.png"), await renderPng(page, maskableSvg, 512));
  writeFileSync(path.join(iconsDir, "apple-touch-icon.png"), await renderPng(page, maskableSvg, 180));

  const favicons = [];
  for (const size of FAVICON_SIZES) favicons.push({ size, png: await renderPng(page, tileSvg, size) });
  writeFileSync(path.join(root, "src/app/favicon.ico"), buildIco(favicons));
} finally {
  await browser.close();
}
console.log("Icons written to public/icons and src/app/favicon.ico");
