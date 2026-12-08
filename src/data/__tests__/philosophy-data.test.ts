import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHOICES, ENDINGS, PHILOSOPHERS, PHILOSOPHERS_BY_ID } from '../index';
import { CONVERSATIONS } from '../conversations';
import { PHILOSOPHER_IDS } from '../../engine/types';

const ROOT = resolve(__dirname, '../../..');
const ANSWERS = [...CHOICES, ...CONVERSATIONS.flatMap((conversation) => conversation.choices)];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

describe('philosophy-grounded data', () => {
  it('catalog covers every PhilosopherId exactly once', () => {
    expect(PHILOSOPHERS.map((p) => p.id).sort()).toEqual([...PHILOSOPHER_IDS].sort());
  });

  it('every choice cites a known thinker and a non-empty source', () => {
    for (const choice of ANSWERS) {
      expect(PHILOSOPHERS_BY_ID[choice.thinkerId], choice.id).toBeDefined();
      expect(choice.source.length, choice.id).toBeGreaterThan(3);
    }
  });

  it('every ending lists 2–3 distinct philosophers that have portraits', () => {
    for (const ending of ENDINGS) {
      const ids = ending.philosopherIds;
      expect(ids.length, ending.id).toBeGreaterThanOrEqual(2);
      expect(ids.length, ending.id).toBeLessThanOrEqual(3);
      expect(new Set(ids).size, ending.id).toBe(ids.length);
      for (const id of ids) {
        expect(PHILOSOPHERS_BY_ID[id]?.portraitPath, `${ending.id}:${id}`).toBeTruthy();
      }
    }
  });

  it('every portrait-bearing philosopher appears in at least one ending', () => {
    const used = new Set(ENDINGS.flatMap((e) => e.philosopherIds));
    for (const p of PHILOSOPHERS) {
      if (p.portraitPath) expect(used.has(p.id), p.id).toBe(true);
    }
  });

  it('every thinker in the data is documented in philosophy-sources.md', () => {
    const doc = readFileSync(join(ROOT, 'docs/content/philosophy-sources.md'), 'utf8');
    const ids = new Set([...ANSWERS.map((c) => c.thinkerId), ...ENDINGS.flatMap((e) => e.philosopherIds)]);
    for (const id of ids) expect(doc.includes(`\`${id}\``), id).toBe(true);
    for (const conversation of CONVERSATIONS) {
      for (const choice of conversation.choices) expect(doc.includes(`\`${choice.id}\``), choice.id).toBe(true);
    }
  });

  it('ships no PHILOSOZZY essay links in game source', () => {
    for (const file of walk(join(ROOT, 'src'))) {
      if (!/\.(ts|tsx|astro)$/.test(file) || file.includes('__tests__')) continue;
      expect(readFileSync(file, 'utf8').includes('philosozzy.com/essays'), file).toBe(false);
    }
  });

  it('portrait files exist once the asset batch has shipped', () => {
    const shipped = existsSync(join(ROOT, 'public/pixel/philosophers'));
    if (!shipped) return;
    for (const p of PHILOSOPHERS) {
      if (p.portraitPath) expect(existsSync(join(ROOT, 'public', p.portraitPath)), p.id).toBe(true);
    }
  });
});
