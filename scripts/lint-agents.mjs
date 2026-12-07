#!/usr/bin/env node
/**
 * Verifies single-source agent instructions and skill wiring:
 * - AGENTS.md exists and is non-empty
 * - CLAUDE.md imports @./AGENTS.md only
 * - GEMINI.md stays a minimal stub (<= 15 lines)
 * - .gemini/settings.json points contextFileName to ["AGENTS.md"]
 * - .gemini/skills does not exist (avoids Gemini CLI duplicate skill warnings)
 * - Every directory in .agents/skills/ has a valid SKILL.md frontmatter
 *   and a matching relative symlink in .claude/skills/
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];

const fail = (msg) => errors.push(msg);

// 1. AGENTS.md
const agentsPath = path.join(root, 'AGENTS.md');
if (!fs.existsSync(agentsPath) || fs.readFileSync(agentsPath, 'utf8').trim().length === 0) {
  fail('AGENTS.md is missing or empty.');
}

// 2. CLAUDE.md
const claudePath = path.join(root, 'CLAUDE.md');
if (!fs.existsSync(claudePath)) {
  fail('CLAUDE.md is missing.');
} else {
  const claudeText = fs.readFileSync(claudePath, 'utf8').trim();
  if (claudeText !== '@./AGENTS.md' && claudeText !== '@AGENTS.md') {
    fail(`CLAUDE.md must only import AGENTS.md, found: ${JSON.stringify(claudeText)}`);
  }
}

// 3. GEMINI.md
const geminiPath = path.join(root, 'GEMINI.md');
if (!fs.existsSync(geminiPath)) {
  fail('GEMINI.md is missing.');
} else {
  const lines = fs.readFileSync(geminiPath, 'utf8').trim().split('\n');
  if (lines.length > 15) {
    fail(`GEMINI.md should stay a minimal pointer stub (<= 15 lines), found ${lines.length}.`);
  }
}

// 4. .gemini/settings.json & absence of .gemini/skills
const geminiSettingsPath = path.join(root, '.gemini', 'settings.json');
if (!fs.existsSync(geminiSettingsPath)) {
  fail('.gemini/settings.json is missing.');
} else {
  try {
    const parsed = JSON.parse(fs.readFileSync(geminiSettingsPath, 'utf8'));
    const ctx = parsed.contextFileName;
    if (!Array.isArray(ctx) || !ctx.includes('AGENTS.md')) {
      fail('.gemini/settings.json must include "AGENTS.md" in contextFileName.');
    }
  } catch (err) {
    fail(`.gemini/settings.json is invalid JSON: ${err.message}`);
  }
}

if (fs.existsSync(path.join(root, '.gemini', 'skills'))) {
  fail('.gemini/skills must not exist; keep skills solely under .agents/skills/.');
}

// 5. Skills & .claude/skills symlinks
const agentsSkillsDir = path.join(root, '.agents', 'skills');
const claudeSkillsDir = path.join(root, '.claude', 'skills');

if (!fs.existsSync(agentsSkillsDir)) {
  fail('.agents/skills directory is missing.');
} else {
  const skillNames = fs
    .readdirSync(agentsSkillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  if (skillNames.length === 0) {
    fail('No skills found under .agents/skills/.');
  }

  for (const name of skillNames) {
    const skillMd = path.join(agentsSkillsDir, name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) {
      fail(`.agents/skills/${name}/SKILL.md is missing.`);
    } else {
      const content = fs.readFileSync(skillMd, 'utf8');
      const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (
        !fmMatch ||
        !/^name:\s*\S+/m.test(fmMatch[1]) ||
        !/^description:/m.test(fmMatch[1])
      ) {
        fail(`.agents/skills/${name}/SKILL.md is missing required frontmatter (name, description).`);
      }
    }

    const claudeLink = path.join(claudeSkillsDir, name);
    if (!fs.existsSync(claudeLink)) {
      fail(`Missing symlink: .claude/skills/${name}`);
    } else {
      const stat = fs.lstatSync(claudeLink);
      if (!stat.isSymbolicLink()) {
        fail(`.claude/skills/${name} must be a symlink, not a copy.`);
      } else {
        const target = fs.readlinkSync(claudeLink);
        const expected = `../../.agents/skills/${name}`;
        if (target !== expected) {
          fail(`.claude/skills/${name} points to "${target}", expected "${expected}".`);
        }
      }
    }
  }

  if (fs.existsSync(claudeSkillsDir)) {
    for (const entry of fs.readdirSync(claudeSkillsDir)) {
      if (!skillNames.includes(entry)) {
        fail(`Stale entry in .claude/skills/: ${entry}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('Agent wiring lint failed:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('Agent wiring lint passed (AGENTS.md, stubs, .gemini/settings.json, and all skill symlinks valid).');
