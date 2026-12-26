# Portfolio Shell Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the portfolio a floating social sidebar, a portrait-ready hero, and navigation that keeps the sidebar mounted.

**Architecture:** Keep all four complete HTML pages for direct visits. Use a small client router to fetch another page, replace its `main` and footer, and update history while retaining the current header. Reinitialize only the features inside the new `main`.

**Tech Stack:** HTML, CSS, vanilla JavaScript, Node built-ins for automated checks, existing Lucide SVG assets.

**Spec:** `docs/superpowers/specs/2026-12-25-portfolio-shell-design.md`

## Global Constraints

- Keep the four `.html` URLs and static hosting; no backend or framework.
- Preserve light/dark mode, collapsible sidebar, and the translucent full-screen mobile menu without blur.
- Use the existing social icons and sample URLs until real links arrive.
- Use a neutral “JR” placeholder because no portrait has been supplied.
- The user performs visual checks; automated checks cover behavior and geometry.
- This workspace has no Git repository. Do not initialize one or invent commits.

## File Map

- `index.html`: hero content, portrait placeholder, and shared header markup.
- `projects.html`, `tech-stack.html`, `archive.html`: matching shared header and social markup.
- `styles.css`: floating sidebar, responsive social placement, portrait frame, and hero spacing.
- `portfolio.js`: shared navigation, browser history, and page feature setup/cleanup.
- `contributions.js`: callable Overview initializer and cleanup for route changes.
- `tests/navigation.mjs`: browser behavior checks using the existing headless Chrome approach; start a temporary Node HTTP server inside the script so the command runs without dependencies.

## Review Focus

- A rapid second navigation must not let a slower first response replace the latest page; Task 2 checks this.
- Back and Forward must restore the correct page, active link, and scroll position; Task 2 checks this.
- Modified clicks and external links must keep browser defaults; Task 2 checks this.
- Returning to Overview must load contributions and certificate controls once, with no stale updates; Task 3 checks this.
- A fetch error must fall back to normal navigation; Task 2 checks this.

---

### Task 1: Hero and floating sidebar

**Files:** Modify all four HTML files and `styles.css`; create `tests/navigation.mjs`.

**Interfaces:** Produce a matching `.site-header`, `.sidebar-socials`, and `#site-nav` on all pages. Keep `main#main` and existing links unchanged for Task 2.

- [ ] Add browser checks for all four pages: social links in the header, no hero CTA/social row, portrait placeholder in the hero, desktop sidebar inset from viewport edges, no page overflow at 320/768/1200/1440px in both themes.
- [ ] Run `node tests/navigation.mjs`; expect the new assertions to fail on the current layout.
- [ ] Update the four headers, remove the hero CTA/social row and computer figure, add a responsive portrait placeholder, and style the floating sidebar/social links. Place social links in the mobile menu and keep them reachable in the intermediate topbar layout.
- [ ] Run `node tests/navigation.mjs`; expect the Task 1 checks to pass.

### Task 2: Keep the header mounted during navigation

**Files:** Modify `portfolio.js`; extend `tests/navigation.mjs`.

**Interfaces:** Produce `navigate(url, { historyMode, scrollY })`, which fetches a same-origin portfolio HTML page, swaps `main#main` and `.site-footer`, and updates title, description, active nav, URL, focus, and scroll. Task 3 connects page-specific setup after each swap.

- [ ] Add browser checks for Overview → Projects → Tech Stack → Archive: the same `.site-header` node remains, URL/title/main/active nav change, direct page loads work, hashes reach project details, and Back/Forward restore page and scroll. Cover rapid clicks, modified/external links, and a failed fetch.
- [ ] Run `node tests/navigation.mjs`; expect those new checks to fail.
- [ ] Intercept only ordinary clicks on known same-origin portfolio pages. Fetch and parse the target document; abort or ignore superseded requests. Swap content only after a valid response. Use `history.pushState`/`popstate`; fall back to `location.assign` on failure. Restore page state and focus without interfering with the existing mobile menu or collapse toggle. On `file:` URLs, keep ordinary navigation.
- [ ] Run `node tests/navigation.mjs`; expect Task 2 checks to pass.

### Task 3: Restore page features after content swaps

**Files:** Modify `portfolio.js`, `contributions.js`, and the four script tags as needed; extend `tests/navigation.mjs`.

**Interfaces:** `setupPage(main)` attaches certificate and reveal behavior to the current main and returns cleanup work. `initContributions(main)` starts Overview's calendar and returns a cleanup function that aborts its fetch when leaving.

- [ ] Add browser checks for Overview → another page → Overview: contributions render once, keyboard day selection works, certificates open/close once, and an old request cannot update a removed page. Check archive video remains operable and theme/sidebar state persists.
- [ ] Run `node tests/navigation.mjs`; expect the new checks to fail.
- [ ] Make Overview setup callable after every swap. Move page-specific listeners/observers into `setupPage(main)`, clean them up on departure, and load `contributions.js` wherever the shared router may initialize Overview. Keep initial direct loads working.
- [ ] Run `node tests/navigation.mjs`; expect all checks to pass.

## Final Checks

- [ ] Run `node --check portfolio.js` and `node --check contributions.js`; expect exit 0.
- [ ] Run `node tests/navigation.mjs`; expect all browser behavior and geometry checks to pass.
- [ ] Review no-JavaScript links, all four direct URLs, both themes, keyboard navigation, responsive social access, and reduced motion through nonvisual checks. Leave visual judgment to the user.
- [ ] Request one fresh read-only code review of the completed change; resolve important findings and rerun affected checks.

## Execution Handoff

This plan is ready for review. Implementation starts after the user confirms it captures the intended redesign and explicitly asks to implement it.
