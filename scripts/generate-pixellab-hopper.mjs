#!/usr/bin/env node
/**
 * PixelLab batch generator for the Hopper-palette pixel art (scenes, dialogue faces, endings, philosopher busts).
 * Adapted from ihateovertime's plan → run → pick flow. Reads PIXL_API_KEY or PIXELLAB_API_KEY from the shell or .env (never logged).
 *
 *   node scripts/generate-pixellab-hopper.mjs plan [--category faces]
 *       Lists what would be generated and how many paid calls it takes. Spends nothing.
 *   node scripts/generate-pixellab-hopper.mjs run --category faces --execute --max 24 [--only child_0_curious]
 *       Generates 2 candidates per item into assets-raw/cand/<name>__a.png / __b.png (gitignored).
 *       --execute and --max are both required: get the user's OK on the count first.
 *   node scripts/generate-pixellab-hopper.mjs pick child_0_curious a
 *       Snaps the chosen candidate onto HOPPER_40 (scripts/assets/quantize_2d.py) into its public path
 *       and marks it source "pixellab" in scripts/asset_manifest.json.
 *
 * Style is described, never attributed: prompts carry no artist or brand names.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BATCH = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/assets/hopper_batch.json'), 'utf8'));
const CAND_DIR = path.join(ROOT, 'assets-raw/cand');
const MANIFEST = path.join(ROOT, 'scripts/asset_manifest.json');
const CANDIDATES = ['a', 'b'];

const args = process.argv.slice(2);
const command = args[0];
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args[i + 1] ?? true) : undefined;
};

function loadKey() {
  const names = ['PIXL_API_KEY', 'PIXELLAB_API_KEY'];
  for (const n of names) if (process.env[n]) return process.env[n];
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return null;
  for (const raw of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = raw.match(/^\s*(?:PIXL_API_KEY|PIXELLAB_API_KEY)\s*=\s*['"]?([^'"]+)['"]?\s*$/);
    if (m) return m[1];
  }
  return null;
}

function selectItems() {
  const category = flag('category');
  const only = flag('only');
  return BATCH.items.filter(
    (item) => (!category || item.category === category) && (!only || String(only).split(',').includes(item.name)),
  );
}

const b64 = (file) => ({ type: 'base64', base64: fs.readFileSync(file).toString('base64') });

async function generate(item, variant, key) {
  const payload = {
    description: item.description,
    negative_description: BATCH.negative,
    image_size: { width: item.width, height: item.height },
    text_guidance_scale: 8,
    no_background: item.no_background,
    outline: 'selective outline',
    shading: 'detailed shading',
    detail: 'highly detailed',
    view: item.view,
    color_image: b64(path.join(ROOT, BATCH.palette)),
    seed: variant === 'a' ? 1101 : 2202,
  };
  const init = item.init && path.join(ROOT, item.init);
  if (init && fs.existsSync(init)) {
    payload.init_image = b64(init);
    payload.init_image_strength = item.init_strength;
  }
  const res = await fetch('https://api.pixellab.ai/v1/generate-image-pixflux', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`PixelLab ${res.status} for ${item.name}: ${await res.text()}`);
  const json = await res.json();
  const data = json?.image?.base64;
  if (!data) throw new Error(`Unexpected PixelLab response for ${item.name}: ${Object.keys(json).join(',')}`);
  const out = path.join(CAND_DIR, `${item.name}__${variant}.png`);
  fs.writeFileSync(out, Buffer.from(data.replace(/^data:image\/png;base64,/, ''), 'base64'));
  return out;
}

function plan() {
  const items = selectItems();
  const byCat = {};
  for (const item of items) byCat[item.category] = (byCat[item.category] ?? 0) + 1;
  for (const [cat, n] of Object.entries(byCat)) console.log(`${cat.padEnd(14)} ${n} items × ${CANDIDATES.length} = ${n * CANDIDATES.length} calls`);
  console.log(`total          ${items.length * CANDIDATES.length} paid calls`);
}

async function run() {
  const items = selectItems();
  const calls = items.length * CANDIDATES.length;
  const max = Number(flag('max'));
  if (flag('execute') === undefined || !Number.isFinite(max)) {
    plan();
    console.error('\nDry run. Add --execute --max <calls> after the user approves the count.');
    process.exit(1);
  }
  if (calls > max) {
    console.error(`Refusing: ${calls} calls exceeds --max ${max}.`);
    process.exit(1);
  }
  const key = loadKey();
  if (!key) {
    console.error('PIXL_API_KEY not found in the shell or .env');
    process.exit(1);
  }
  fs.mkdirSync(CAND_DIR, { recursive: true });
  for (const item of items) {
    for (const variant of CANDIDATES) {
      const out = await generate(item, variant, key);
      console.log(`[gen] ${path.relative(ROOT, out)}`);
    }
  }
  console.log('\nLook at every candidate before picking: node scripts/generate-pixellab-hopper.mjs pick <name> <a|b>');
}

function pick() {
  const [, name, variant] = args;
  const item = BATCH.items.find((i) => i.name === name);
  if (!item || !CANDIDATES.includes(variant)) {
    console.error('usage: pick <name> <a|b>');
    process.exit(1);
  }
  const cand = path.join(CAND_DIR, `${name}__${variant}.png`);
  const outDir = path.dirname(path.join(ROOT, item.out));
  const staged = path.join(CAND_DIR, `${path.basename(item.out, '.png')}.png`);
  fs.copyFileSync(cand, staged);
  const ship = item.ship_size ?? [item.width, item.height];
  // Downscale by an integer factor with nearest-neighbour; otherwise (400px pixflux cap → 480px plates)
  // refit with Lanczos and re-snap so every plate shares the same pixel density.
  const integer = !item.fit && item.width % ship[0] === 0 && item.height % ship[1] === 0;   // fit: painterly items resample like the endings
  const mode = integer ? '--size' : '--fit';
  execFileSync('python3', ['scripts/assets/quantize_2d.py', staged, '--out', outDir, mode, ship.join('x')], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { assets: [] };
  const entry = {
    path: item.out,
    size: item.ship_size ?? [item.width, item.height],
    source: 'pixellab',
    model: 'generate-image-pixflux',
    candidate: variant,
    prompt: item.description,
    palette: 'HOPPER_40',
    palette_locked: true,
  };
  manifest.assets = [...manifest.assets.filter((e) => e.path !== item.out), entry].sort((a, b) =>
    a.path.localeCompare(b.path),
  );
  fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`[pick] ${item.out} ← ${path.relative(ROOT, cand)}`);
}

if (command === 'plan') plan();
else if (command === 'run') await run();
else if (command === 'pick') pick();
else {
  console.error('usage: plan | run --category <c> --execute --max <n> | pick <name> <a|b>');
  process.exit(1);
}
