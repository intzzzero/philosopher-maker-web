#!/usr/bin/env node
/**
 * Generates cohesive quiet-study character gesture poses (seated reading, seated desk writing,
 * back-3/4 window gazing) and a muted European classical study spruce Christmas tree
 * via PixelLab API (reading PIXL_API_KEY from .env, never logged).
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
  console.error('PIXL_API_KEY not found');
  process.exit(1);
}

const OUT_DIR = path.resolve('public/sprites');
fs.mkdirSync(OUT_DIR, { recursive: true });

const STUDY_STYLE =
  '16-bit realistic cozy indie pixel art, muted Edward Hopper color palette (desaturated olive, warm parchment, walnut brown, soft slate), crisp pixel clusters, realistic everyday European study aesthetic, no fantasy elements, no neon, no text, no ground shadow';

const ASSETS = [
  {
    name: 'char_sit_read_child',
    width: 48,
    height: 56,
    view: 'low top-down',
    direction: 'south-east',
    description: `Isolated character sprite of a 10-year-old child in a seated posture with bent knees and feet resting down, empty transparent void beneath hips (no seat drawn), holding an open hardcover book in lap reading calmly, wearing a muted olive cardigan over a cream shirt and dark slate pants, ${STUDY_STYLE}`,
  },
  {
    name: 'char_sit_read_adult',
    width: 52,
    height: 60,
    view: 'low top-down',
    direction: 'south-east',
    description: `Isolated character sprite of a serene 26-year-old philosopher in a seated posture with bent knees and leather shoes resting down, empty transparent void beneath hips (no seat drawn), holding an open hardcover book in lap reading quietly, wearing a warm walnut brown tweed cardigan over cream shirt and dark charcoal trousers, ${STUDY_STYLE}`,
  },
  {
    name: 'char_sit_desk_child',
    width: 48,
    height: 56,
    view: 'low top-down',
    direction: 'north-east',
    description: `Isolated character sprite of a 12-year-old child seen from back three-quarter view in a seated bent-knee posture leaning slightly forward holding a small pen in right hand writing, empty transparent space around legs and hands (no seat and no table drawn), wearing a muted olive knit cardigan and dark slate trousers, ${STUDY_STYLE}`,
  },
  {
    name: 'char_sit_desk_adult',
    width: 52,
    height: 60,
    view: 'low top-down',
    direction: 'north-east',
    description: `Isolated character sprite of a 26-year-old adult seen from back three-quarter view in a seated bent-knee posture leaning slightly forward holding a fountain pen in right hand writing, empty transparent space around legs and hands (no seat and no table drawn), wearing a muted warm brown cardigan over cream collar and dark charcoal trousers, ${STUDY_STYLE}`,
  },
  {
    name: 'char_back_window_child',
    width: 48,
    height: 64,
    view: 'low top-down',
    direction: 'north-west',
    description: `10-year-old child standing peacefully seen from behind in back three-quarter isometric view facing upper-left toward a window, hands relaxed behind back, wearing a muted olive cardigan and dark pants with brown shoes, ${STUDY_STYLE}`,
  },
  {
    name: 'char_back_window_adult',
    width: 54,
    height: 70,
    view: 'low top-down',
    direction: 'north-west',
    description: `30-year-old adult philosopher standing peacefully seen from behind in back three-quarter isometric view facing upper-left toward a window, wearing a warm walnut brown wool cardigan and dark trousers with leather shoes, quiet thoughtful stance, ${STUDY_STYLE}`,
  },
  {
    name: 'season_winter_study_tree',
    width: 52,
    height: 68,
    view: 'low top-down',
    direction: 'south-east',
    description: `Understated realistic miniature European spruce Christmas tree in a dark walnut wooden planter box, muted dark forest-pine needles, delicate sparse antique brass ornaments and tiny warm cream fairy lights, small subtle brass star on top, realistic quiet classical study decor, ${STUDY_STYLE}`,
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
    negative_description:
      'furniture, chair, armchair, wooden chair, sofa, couch, stool, bench, desk, wooden table, table, ground shadow, puddle, floor, room, fantasy, rpg, magic, neon, bright saturated green, roaring fire, blurry, 3d render, background, text, watermark',
    image_size: { width: asset.width, height: asset.height },
    no_background: true,
    outline: 'selective outline',
    shading: 'detailed shading',
    detail: 'highly detailed',
    view: asset.view,
    direction: asset.direction,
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
  if (!base64) throw new Error(`Missing base64 for ${asset.name}`);

  fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
  console.log(`[ok] saved public/sprites/${asset.name}.png`);
}

for (const asset of ASSETS) {
  await generateOne(asset);
}
console.log('Done generating PixelLab study poses & muted winter spruce tree.');
