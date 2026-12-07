#!/usr/bin/env node
/**
 * Build-time PixelLab sprite generator for Philosopher Maker (Web Edition).
 * Reads PIXL_API_KEY from .env (never logged or committed) and generates
 * crisp transparent isometric 16-bit sprites into public/sprites/.
 */

import fs from 'node:fs';
import path from 'node:path';

function loadEnvKey(envPath, keyName) {
  if (!fs.existsSync(envPath)) return null;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (k === keyName) return v;
  }
  return null;
}

const API_KEY = process.env.PIXL_API_KEY || loadEnvKey(path.resolve('.env'), 'PIXL_API_KEY');
if (!API_KEY) {
  console.error('PIXL_API_KEY not found in environment or .env');
  process.exit(1);
}

const OUT_DIR = path.resolve('public/sprites');
fs.mkdirSync(OUT_DIR, { recursive: true });

const STYLE_SUFFIX =
  '16-bit painterly indie pixel art, Edward Hopper muted warm palette (olive green, warm parchment cream, walnut brown, slate shadow), crisp pixel clusters, cozy classical European study aesthetic, no text, no watermark';

const ASSETS = [
  {
    name: 'char_stage_0',
    width: 48,
    height: 64,
    view: 'low top-down',
    description: `Small 8-year-old child standing peacefully in three-quarter isometric view, wearing a warm cream shirt and muted olive cardigan with dark trousers, holding a small open picture book, gentle curious expression, ${STYLE_SUFFIX}`,
  },
  {
    name: 'char_stage_1',
    width: 48,
    height: 64,
    view: 'low top-down',
    description: `13-year-old young teenager standing peacefully in three-quarter isometric view, wearing a cozy ochre knit sweater and dark trousers, holding a sketchbook and pencil, quiet thoughtful posture, ${STYLE_SUFFIX}`,
  },
  {
    name: 'char_stage_2',
    width: 48,
    height: 64,
    view: 'low top-down',
    description: `19-year-old thoughtful young adult standing in three-quarter isometric view, wearing a muted deep pine jacket over a warm cream sweater and charcoal pants, holding a worn leather notebook, ${STYLE_SUFFIX}`,
  },
  {
    name: 'char_stage_3',
    width: 56,
    height: 72,
    view: 'low top-down',
    description: `30-year-old serene adult philosopher standing in three-quarter isometric view, wearing a classic tailored warm walnut-brown tweed cardigan over a cream linen shirt and dark trousers, holding a hardcover book, warm calm demeanor, ${STYLE_SUFFIX}`,
  },
  {
    name: 'season_spring_vase',
    width: 48,
    height: 48,
    view: 'low top-down',
    description: `Isometric small ceramic and glass vase holding delicate pink cherry blossom twigs and pale cream spring flowers, cozy quiet room prop, ${STYLE_SUFFIX}`,
  },
  {
    name: 'season_summer_fan',
    width: 48,
    height: 56,
    view: 'low top-down',
    description: `Isometric vintage muted-olive green and antique brass tabletop electric fan with a small cream ribbon tied to the front wire grille, classic retro study object, ${STYLE_SUFFIX}`,
  },
  {
    name: 'season_autumn_candle',
    width: 48,
    height: 48,
    view: 'low top-down',
    description: `Isometric small wooden tray with a glowing warm brass candlestick, a rustic amber ceramic teapot, and two fallen copper autumn maple leaves, ${STYLE_SUFFIX}`,
  },
  {
    name: 'season_winter_xmas_tree',
    width: 56,
    height: 72,
    view: 'low top-down',
    description: `Isometric charming miniature pine Christmas tree planted in a terracotta pot, decorated with tiny glowing warm golden fairy lights, subtle muted red and cream ornaments, and a small brass star topper, cozy European winter study aesthetic, ${STYLE_SUFFIX}`,
  },
];

async function generateOne(asset) {
  const outPath = path.join(OUT_DIR, `${asset.name}.png`);
  if (fs.existsSync(outPath) && !process.argv.includes('--force')) {
    console.log(`[skip] ${asset.name}.png already exists`);
    return;
  }

  const payload = {
    description: asset.description,
    negative_description: 'blurry, anti-aliased, 3d render, neon, garish colors, text, watermark, frame, border, floor background',
    image_size: { width: asset.width, height: asset.height },
    no_background: true,
    outline: 'selective outline',
    shading: 'detailed shading',
    detail: 'highly detailed',
    view: asset.view,
    direction: 'south-east',
  };

  console.log(`[gen] ${asset.name} (${asset.width}x${asset.height})...`);
  const res = await fetch('https://api.pixellab.ai/v1/generate-image-pixflux', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PixelLab API error (${res.status}) for ${asset.name}: ${errText}`);
  }

  const json = await res.json();
  const base64 = json?.image?.base64;
  if (!base64) {
    throw new Error(`Unexpected PixelLab response shape for ${asset.name}: ${Object.keys(json).join(',')}`);
  }

  fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
  console.log(`[ok] saved public/sprites/${asset.name}.png`);
}

for (const asset of ASSETS) {
  await generateOne(asset);
}
console.log('Done generating PixelLab isometric sprites.');
