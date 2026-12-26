# First-Visit Pixel Loader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show a pixel loading screen once per browser tab before the first portfolio page appears.

**Architecture:** Add the same small loader markup to each HTML page. A head script decides whether this is the tab's first visit before the page paints; CSS draws the screen and bar; the script removes it after the initial document loads. Existing client-side navigation does not remount the loader.

**Tech Stack:** Static HTML, CSS, vanilla JavaScript, Node's existing browser test setup.

**Spec:** `docs/superpowers/specs/2026-12-26-first-visit-pixel-loader.md`

## Global Constraints

- Show the loader only on the first visit in a browser tab, including a direct visit to any of the four pages.
- Use `LOADING...` and a block-style bar in the site's monochrome pixel style.
- Do not add a fake wait or present the bar as measured download progress.
- Respect reduced motion and keep the site usable without JavaScript or storage.
- The user performs visual checks.

## Review Focus

- Direct entry to `projects.html`, `tech-stack.html`, or `archive.html` shows the same loader once.
- Refresh or client-side navigation in the same tab does not show it again.
- Blocked `sessionStorage` does not strand the visitor behind the loader.
- `prefers-reduced-motion: reduce` stops the block animation and still dismisses the screen.
- Failed or slow assets do not leave a permanent overlay; the site remains reachable.

---

### Task 1: First-visit loader and styling

**Files:**
- Create: `loader.js` — first-visit decision and dismissal only.
- Modify: `index.html`, `projects.html`, `tech-stack.html`, `archive.html` — script in each head and identical loader markup near the start of each body.
- Modify: `styles.css` — full-screen theme-aware loader, pixel label, block bar, reduced-motion rule.
- Test: `tests/navigation.mjs` — first visit and repeat-visit behavior using its existing local server and browser harness.

**Interfaces:**
- Consumes: existing `data-theme` on `<html>` from `theme.js`, CSS tokens `--paper`, `--ink`, `--pixel`, and existing four-page navigation.
- Produces: `html[data-first-visit-loading]` while the loader is active and `sessionStorage['portfolio-first-visit-loaded']` after dismissal.

- [ ] **Step 1: Add failing browser assertions.** In a fresh browser tab, open each page independently and assert the first-visit state and loader markup exist before dismissal; after the load, assert the state is gone and the session key is set. Navigate and refresh in that same tab and assert the loader does not reappear. Test blocked storage, reduced motion, and a safety dismissal if loading stalls.
- [ ] **Step 2: Run the focused test and confirm the new assertions fail.** Run `node --test tests/navigation.mjs`; the first failure should identify missing loader behavior.
- [ ] **Step 3: Add `loader.js` and shared markup.** Run the script before the stylesheet paints. Set `data-first-visit-loading` when the session key is absent; remove it on initial load, record completion in `sessionStorage` when available, and include a bounded fallback dismissal. Leave normal page content available if the script does not run. Use decorative blocks and a readable `LOADING...` status, without a numeric percentage.
- [ ] **Step 4: Style the screen.** Reuse existing color and pixel-font tokens. Keep the bar compact on mobile and desktop. Animate only the blocks, avoid layout-changing properties, and stop their motion in the reduced-motion media query. Hide the loader when the root loading attribute is absent.
- [ ] **Step 5: Run verification.** Run `node --check loader.js` and `node --test tests/navigation.mjs`. Confirm all new assertions pass; leave visual judgment to the user.

### Task 2: Final code review

**Files:**
- Review: the five changed site files and `tests/navigation.mjs`.

**Interfaces:**
- Consumes: Task 1 loader behavior.
- Produces: a concise verification report and any corrections found during review.

- [ ] **Step 1: Review behavior against the spec.** Check that the overlay appears only when the early script opts in; later route swaps do not recreate it; keyboard users can reach the site once it exits; and dark mode and reduced motion use existing theme rules.
- [ ] **Step 2: Repeat the focused checks after any correction.** Run `node --check loader.js` and `node --test tests/navigation.mjs` and report results and any unverified visual details.
