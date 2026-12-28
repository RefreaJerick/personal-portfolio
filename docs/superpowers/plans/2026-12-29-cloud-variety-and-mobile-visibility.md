# Cloud Variety and Mobile Visibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the pixel clouds visibly different and show them around the portrait on narrow phones.

**Architecture:** Keep the three SVG background layers and CSS animation. Redraw the shared desktop artwork, then give the stacked mobile hero its own smaller cloud strips anchored to the portrait's grid row. This keeps cloud placement independent of the speech bubble's height.

**Tech Stack:** Static SVG artwork and CSS; no new dependencies or JavaScript.

**Spec:** The approved design in this conversation: distinct wisps, uneven clusters, and tall puffs; pixel highlights and underside shadows; a mobile composition around the portrait and above the bubble; near clouds move faster than distant clouds.

## Global Constraints

- Continue on `feat/layered-pixel-clouds` and preserve the existing uncommitted cloud changes.
- Keep shapes deliberately designed and consistent between visits.
- Apply the improved shared artwork to the hero, page heads, and workflow section.
- Scope the separate mobile composition to the overview hero at `max-width: 43rem`.
- Keep clouds below portrait and text; retain the independent bottom edge texture and stars.
- Respect reduced motion and both themes.
- Keep the existing hero content, dimensions, and responsive navigation behavior.
- The user performs visual checks. Report code verification separately from visual approval.
- Leave changes uncommitted. Do not install a test framework for this SVG/CSS change.

## Review Focus

1. At 320–430px, clouds must occupy visible space beside the portrait rather than being hidden behind the bubble.
2. At 688/689px, the stacked and side-by-side layouts must switch without overflow or changing content order.
3. At different animation phases, the mobile sky must not become empty for long stretches.
4. Light and dark themes must retain visible shading without reducing text readability.
5. At the loop boundary and with reduced motion, clouds must remain correctly positioned without jumps.

---

### Task 1: Redraw the shared cloud artwork

**Files:** Modify `assets/media/dither-clouds-back.svg`, `assets/media/dither-clouds-mid.svg`, and `assets/media/dither-clouds-front.svg`.

**Interfaces:** Retain each asset's `900 × 360` viewBox and transparent background. Existing shared CSS consumes these files in front/middle/back order.

- [ ] Redraw the back layer with thin, broken wisps and small isolated puffs. Use visibly different proportions, including wisps at least four times wider than tall.
- [ ] Redraw the middle layer with uneven clusters, offset peaks, and gaps between lobes. Avoid repeating the same centered dome with a flat base.
- [ ] Redraw the front layer with fewer, larger shapes: one tall cloud, one broad low cloud, and one asymmetric cluster. Make the tall cloud at least twice the height of a low wisp.
- [ ] Give each cloud consistent light from the upper left, stepped midtones, and darker lower/right faces. Keep sparse dithering on shadow transitions, not a repeated horizontal stripe on every cloud.
- [ ] Reduce crowding by leaving clear space between nearby silhouettes. Keep all paths inside their tile bounds so repetition is seamless.
- [ ] Parse all three files as XML and inspect their viewBoxes and asset references. Expected: valid SVGs, matching dimensions, no missing references. Compare the silhouettes as part of the user's visual review.

### Task 2: Give the mobile hero a portrait-relative cloud composition

**Files:**
- Create `assets/media/dither-clouds-mobile-back.svg`.
- Create `assets/media/dither-clouds-mobile-mid.svg`.
- Create `assets/media/dither-clouds-mobile-front.svg`.
- Modify `styles.css`.

**Interfaces:** Mobile SVGs use a `480 × 400` viewBox. They are consumed only by `.hero::before` inside the existing `max-width: 43rem` rule. Desktop assets and animation remain shared by other sections.

- [ ] Compose smaller variants of the distinct cloud families in each mobile strip. Distribute clouds at several heights through the portrait area, including visible portions near both side edges at the initial position. Do not place most artwork in the bottom band.
- [ ] Explicitly assign the mobile hero copy, portrait, and bubble to grid rows 1, 2, and 3. Anchor the absolutely positioned `.hero::before` to grid row `2 / 3`, column `1 / -1`, with `inset: 0` and `height: auto`. This replaces its current bottom offset and fixed 420px height.
- [ ] Set the three mobile background images and `background-size: 480px 400px`, keeping horizontal repetition and bottom alignment. Use an explicit initial horizontal position of zero for all layers.
- [ ] Add `clouds-drift-mobile`: end positions `-1440px, -960px, -480px`. Run it over 360 seconds, linear and infinite, only under `prefers-reduced-motion: no-preference`. Each distance is an exact multiple of the 480px tile width, preventing loop jumps.
- [ ] Start the mobile hero cloud opacity at `.6` in light mode and `.3` in dark mode. Keep the existing dark brightness treatment. Adjust the top fade to reveal artwork by 8% of the cloud area's height; retain the bottom fade.
- [ ] Keep the pseudo-element at z-index 0, portrait above it, and `pointer-events: none`. Do not change the bubble fill or place clouds over its text.
- [ ] Check CSS cascade order: the mobile animation must override the shared cloud animation only when motion is enabled. Page heads and workflow must still use the shared assets.

### Task 3: Verify and hand off for visual review

**Files:** Review the six cloud SVGs and relevant rules in `styles.css`; change only issues found within this scope.

**Interfaces:** Consumes the artwork and responsive rules from Tasks 1–2.

- [ ] Parse all six SVGs as XML and confirm every CSS cloud URL points to an existing file. Expected: no parse errors or missing assets.
- [ ] Run `git -c core.whitespace=cr-at-eol diff --check`. Expected: no output and exit code 0. This preserves the repository's existing CRLF line endings.
- [ ] Review the animation distances against tile widths: shared layers travel 2700/1800/900px per 360 seconds; mobile layers travel 1440/960/480px. Expected: front is fastest, back slowest, all loops end on full tile boundaries.
- [ ] Check responsive layout and reduced-motion rules in code. Where local browser automation is already available, inspect computed grid rows, cloud bounds, image URLs, animation names, and overflow at widths 320, 390, 430, 688, 689, 768, and 1200px. Do not install tooling just for these checks; report any runtime checks not performed.
- [ ] Use one fresh read-only reviewer for the complete change, focusing on the five review conditions above. Resolve concrete implementation problems before handoff.
- [ ] Ask the user to visually check the hero at phone/tablet/desktop widths, both themes, and several animation phases. Their check should confirm visible clouds around the portrait, clearly different silhouettes, useful shading, and readable content.
- [ ] Report what changed and which checks ran. Leave all work uncommitted for the user.

## Plan Self-Review

The plan covers both reported issues: Task 1 replaces the similar silhouettes; Task 2 moves mobile clouds into the portrait area and uses appropriately sized artwork. It preserves the approved depth speeds and existing section layering. Static validation can prove asset and CSS correctness; cloud appearance and visibility still require the user's visual review.

## Execution Results

- Tasks 1 and 2 implemented: six varied cloud strips, portrait-row mobile placement, and separate mobile travel distances.
- SVG parsing, viewBoxes, CSS asset references, and CRLF-aware diff checks passed.
- Fresh code review found no important implementation issues. Sparse shadow flecks were also added.
- No local Playwright/Puppeteer package was available; browser runtime checks were not performed.
- User visual review remains pending. Changes remain uncommitted on `feat/layered-pixel-clouds`.
