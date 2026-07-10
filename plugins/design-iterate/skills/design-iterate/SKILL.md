---
name: design-iterate
description: Implement → screenshot → critique → fix loop for web UI. Use this skill whenever building or reworking any user-facing screen, page, section, or component — landing pages, marketing sites, dashboards, forms — even when the user only says "make a hero section" or "build the pricing page" and never mentions design quality, review, or iteration. Without this loop the model never sees its own output and ships broken spacing and generic layouts.
---

# design-iterate

Claude cannot see what it builds. Code that type-checks and reads sensibly can still have
broken vertical rhythm, an unclear focal point, and a layout indistinguishable from every
other AI-generated page. This loop closes that gap: render the page, look at it, fix the
worst thing, repeat.

The loop is only worth running when the output is judged by eye. Skip it for internal tools,
admin panels, and anything nobody outside the team will see.

## Prerequisites

- The page renders at a local URL (dev server running).
- Chromium is available to Playwright. The screenshot script installs it on first run.
- The `design-critic` subagent ships with this plugin; no setup needed.

If `DESIGN.md` exists in the repo, read it before the first implementation pass. It defines
the constraints; this skill only enforces that they were actually met.

Never write to `${CLAUDE_PLUGIN_ROOT}`. It is a cache directory and will be replaced on the
next plugin update. All output belongs in the user's project under `.design/`.

## The loop

Run at most **3 rounds**. Each round:

### 1. Implement

Round 1 only: build in three separate passes, committing nothing until all three are done.
Combining them makes every layer mediocre at once, because attention gets split across
decisions that need different kinds of thinking.

1. **Structure** — sections, hierarchy, information density. No color, no font choices.
2. **Typography** — scale, line-height, measure, letter-spacing.
3. **Finish** — color, shadow, motion.

Rounds 2 and 3: apply only the fixes selected in step 4 of the previous round.

### 2. Screenshot

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/design-iterate/scripts/shot.mjs" \
  <url> --out .design/shots/round-<N>
```

`CLAUDE_PLUGIN_ROOT` is set by Claude Code and points at this plugin's copy on disk. A
relative path will not resolve, because the working directory is the user's project.

Produces exactly two files: `mobile.png` (375px) and `desktop.png` (1440px). Two viewports,
not five — more screenshots dilute attention rather than adding information.

### 3. Critique

Spawn the `design-critic` subagent. Pass **the image paths only**. Do not pass the source,
the component names, or a description of what was intended. A critic that can see the code
starts evaluating implementation correctness, which is not the question, and starts
sympathizing with the constraints, which defeats the point of a separate context.

Expect back exactly three findings, ordered by severity, each with a concrete fix, plus a
one-line judgment of which existing site archetype the page most resembles.

### 4. Select fixes — do not apply all three

Applying every finding regresses toward the mean, because the safest resolution of any
individual criticism is usually to make the page more conventional. Choose:

- **Always fix** the archetype finding if the critic named a generic archetype
  ("SaaS template", "AI-generated landing page"). This is the finding that matters.
- **Always fix** anything the critic describes as breaking hierarchy or misdirecting the eye.
- **Discard** spacing adjustments under 8px and any finding phrased as a preference.
- **Discard** anything that contradicts `DESIGN.md`. The critic has not read it, so it will
  sometimes object to a constraint that was chosen deliberately.

State which findings are being applied and which are being dropped, with the reason, before
editing. Skipping this makes the loop feel productive while changing nothing that matters.

### 5. Stop

Stop as soon as any of these holds — do not continue to round 3 out of habit:

- The critic's three findings are all minor (spacing, micro-copy, hover states).
- The critic can no longer name a generic archetype.
- Three rounds have run.
- Two consecutive rounds produced the same top finding. The loop has stalled; the fix
  is not available at this level and needs a human decision about direction.

Report the final screenshots and a two-line summary of what changed. Do not narrate every
round.

## Notes on the critic

The critic runs on the same model, so it shares the implementer's aesthetic instincts. The
independence comes from the empty context and the forced output shape, not from the
subagent boundary. If the critic starts returning agreeable findings, the cause is almost
always that too much context leaked into the prompt — check that only image paths were
passed.

## When the loop cannot help

Three rounds of critique will not fix a page whose copy is placeholder text. Lorem ipsum has
the wrong length, the wrong rhythm, and the wrong tone, so the layout is being tuned against
data it will never see. Write the real copy first, then run the loop.

Likewise, the loop tightens what exists; it does not introduce a strong idea. If the page
has no single bold move — an oversized display type, an asymmetric grid, an aggressive
amount of whitespace, an inverted section — the critic will correctly report that it looks
like everything else, and no amount of iteration will produce one. Decide the bold move
before round 1 and record it in `DESIGN.md`.
