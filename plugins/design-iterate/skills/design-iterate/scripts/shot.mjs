#!/usr/bin/env node
// Deterministic. No judgment lives here — that is what SKILL.md is for.
//   node "$CLAUDE_PLUGIN_ROOT/skills/design-iterate/scripts/shot.mjs" <url> --out <dir>

import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith('--'));
const outIdx = args.indexOf('--out');
const outDir = outIdx !== -1 ? args[outIdx + 1] : '.design/shots/latest';

if (!url) {
  console.error('usage: shot.mjs <url> [--out <dir>]');
  process.exit(1);
}

// This file lives in the plugin cache, but Playwright is installed in the user's
// project. Node resolves bare imports relative to the importing file, so resolve
// explicitly from the project root instead. Fall back to a plugin-local install.
async function loadPlaywright() {
  const req = createRequire(import.meta.url);
  for (const paths of [[process.cwd()], undefined]) {
    try {
      const entry = paths
        ? req.resolve('playwright', { paths })
        : req.resolve('playwright');
      return await import(pathToFileURL(entry).href);
    } catch {
      /* try next */
    }
  }
  console.error(
    'Playwright not found. From the project root, run:\n' +
      '  npm i -D playwright && npx playwright install chromium'
  );
  process.exit(1);
}

const { chromium } = await loadPlaywright();

// Two viewports only. More screenshots dilute the critic's attention.
const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'desktop', width: 1440, height: 900 },
];

const dir = resolve(process.cwd(), outDir);
await mkdir(dir, { recursive: true });

let browser;
try {
  browser = await chromium.launch();
} catch {
  console.error('Chromium missing. Run: npx playwright install chromium');
  process.exit(1);
}

for (const vp of VIEWPORTS) {
  const page = await browser.newPage({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 2,
  });

  await page.goto(url, { waitUntil: 'networkidle' });

  // Settle web fonts and entrance animations. Without this the critic reviews a
  // half-painted page and reports problems that do not exist.
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);

  // Freeze motion so successive rounds are comparable.
  await page.addStyleTag({
    content: `*, *::before, *::after {
      animation-duration: 0s !important;
      animation-delay: 0s !important;
      transition-duration: 0s !important;
    }`,
  });

  const path = `${dir}/${vp.name}.png`;
  await page.screenshot({ path, fullPage: true });
  console.log(path);
  await page.close();
}

await browser.close();
