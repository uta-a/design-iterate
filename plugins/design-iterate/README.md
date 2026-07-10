# design-iterate

Claude cannot see what it builds. Code that type-checks and reads sensibly can still have
broken vertical rhythm, no clear focal point, and a layout indistinguishable from every other
AI-generated page.

This plugin closes the loop: render the page, look at it, fix the worst thing, repeat.

## What's inside

| Component | Role |
|---|---|
| `skills/design-iterate` | Orchestration and stopping conditions. The only part that exercises judgment. |
| `agents/design-critic` | Reviews screenshots in an isolated context. Read-only, never sees source. |
| `scripts/shot.mjs` | Deterministic capture at 375px and 1440px. No judgment. |

The split is deliberate. Deterministic work belongs in a script, not a prompt. Work that
needs a clean context belongs in a subagent, not a skill. What's left — how many rounds to
run, which findings to act on, when to stop — is the skill.

## Install

```
/plugin marketplace add uta-a/design-iterate
/plugin install design-iterate@uta-a-tools
```

Then, once per project that will use it:

```bash
npm i -D playwright && npx playwright install chromium
echo ".design/" >> .gitignore
```

Playwright lives in your project rather than the plugin because plugin directories are
cache — they're replaced wholesale on every update, and anything installed inside them is
lost.

## Use

Start a dev server, then ask for UI work normally. The skill triggers on its own:

> Rebuild the hero section at http://localhost:3000

To invoke deliberately: `/design-iterate:design-iterate`.

## Tune it

The defaults are a starting point, not a result. Two things in `SKILL.md` are guesses that
should be replaced with your own observations after a handful of runs:

- **Which findings to discard.** Currently "spacing adjustments under 8px" and anything
  phrased as a preference. Whether that's the right line depends on what your critic
  actually returns.
- **When to stop.** Three rounds, or all-minor findings. Watch for the loop stalling on the
  same top finding two rounds running — that signals a decision the model can't make.

## What it won't fix

Placeholder copy. Lorem ipsum has the wrong length, rhythm, and tone, so the layout is
tuned against data it will never see. Write real copy first.

And the absence of an idea. If the page has no single bold move — oversized display type,
an asymmetric grid, an aggressive amount of whitespace, an inverted section — the critic
will correctly report that it looks like everything else, and iteration will not produce
one. Decide that before round 1.

## License

MIT
