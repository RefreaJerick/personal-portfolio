# Dedicated Project Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give AcadeMix a dedicated, polished project page and establish a reusable layout for later project pages.

**Architecture:** Keep separate static HTML files for each project. Extend the existing shared CSS and page setup JavaScript for case-study layout, the screenshot viewer, and mounted navigation. Keep `projects.html` as the index and `academix.html` as the first detail page.

**Tech Stack:** HTML, CSS, vanilla JavaScript, existing SVG artwork, Node.js built-in test tooling, and the repository's existing Chrome navigation test.

**Spec:** `docs/superpowers/specs/2026-12-29-project-pages-design.md`

## Global Constraints

- Add no framework or new runtime dependency.
- Reuse the portfolio's typography, colors, sidebar, theme toggle, and cloud artwork. Clouds move subtly behind content and stop for reduced motion.
- Each project has its own HTML URL, title, and description. `academix.html` is the first instance; do not create empty pages for projects that are not yet named.
- Include project type, confirmed role, screenshot gallery, bulleted features, and grouped “Built with” categories covering interface, backend/data, and integrations.
- The confirmed role is “Sole Developer | AI-Assisted Full-Stack Development.” The user will add real AcadeMix system screenshots later; display an honest empty state until then. Existing cover artwork is not a system screenshot.
- Keep links and the screenshot viewer usable by keyboard and touch. No auto-rotating gallery.
- The user performs all visual checks; report automated verification separately. Leave work uncommitted unless the user later requests a commit.

## File Map

- `academix.html` (create): first dedicated project page, metadata, navigation shell, and verified AcadeMix content.
- `projects.html` (modify): Projects index card linking to the dedicated page.
- `index.html` (modify): Overview card links directly to the dedicated page.
- `styles.css` (modify): shared project-page layout, gallery, viewer, responsive rules, and cloud placement.
- `portfolio.js` (modify): allow the new route, mark Projects as active on detail pages, and initialize/clean up screenshot-viewer behavior.
- `assets/media/projects/academix/` (create when screenshots are supplied): optimized system screenshots, with originals retained only if needed for full-size viewing.
- `tests/navigation.mjs` (modify): direct and mounted route checks, history, active navigation, and layout overflow.
- `tests/project-pages.mjs` (create): content and asset checks for the project-page contract.

## Review Focus

1. A direct load of `academix.html` should show the correct page and selected Projects navigation, including when the browser history returns to it. Test in Task 1.
2. Missing, duplicate, or mislabeled screenshots should be caught before publishing. Test in Task 2.
3. A screenshot opened by keyboard should close by Escape and return focus to its trigger. Test in Task 3.
4. Long stack names, captions, and feature text should wrap at phone widths without page overflow. Test in Task 4.
5. Clouds should remain decorative in both themes and become static for reduced motion. Test in Task 4.

---

### Task 1: Add the dedicated page route

**Files:** Create `academix.html`; modify `index.html`, `projects.html`, `portfolio.js`, and `tests/navigation.mjs`.

**Interfaces:** `portfolioRoute(href)` recognizes `academix.html`; the existing `navigate()` keeps the sidebar mounted and updates title, description, history, focus, and selected nav. `academix.html` uses `main#main` and `.site-footer` like every existing page.

- [ ] **Step 1: Write failing route checks.** In `tests/navigation.mjs`, add `academix.html` to the direct-load page loop. Assert the Overview and Projects cards link to `academix.html`; clicking either reaches the new URL with the same `.site-header`, a project-specific title/description, and Projects marked `aria-current="page"`. Assert browser Back and Forward restore the expected page and scroll position.
- [ ] **Step 2: Run the route test.** Run `node tests/navigation.mjs`. Expected: it fails because `academix.html` and its route are absent.
- [ ] **Step 3: Add the page shell and links.** Copy the existing page shell pattern into `academix.html`, with a unique title and meta description. Update the two card links. Add `academix.html` to `portfolioPages`; map that page to the Projects nav item when updating `aria-current`. Keep native-link fallback behavior.
- [ ] **Step 4: Re-run the route test.** Run `node tests/navigation.mjs`. Expected: direct load, mounted navigation, history, title, and selected nav checks pass.

### Task 2: Fill the project-page content and gallery

**Files:** Modify `academix.html`; create verified images under `assets/media/projects/academix/`; create `tests/project-pages.mjs`.

**Interfaces:** Project pages use `main.project-page`, `.project-hero`, `#system-gallery`, `.project-features`, and `.project-stack`. Gallery items are `<figure>` elements with a real `<img>`, short `<figcaption>`, and an anchor to the full-size image. These class names are styling and test hooks for later pages.

- [ ] **Step 1: Gather source material.** Use Jerick's confirmed role wording and the verified feature/stack facts already in the portfolio. The user will provide usable AcadeMix screenshots later; do not insert invented or stock screenshots.
- [ ] **Step 2: Write failing content checks.** In `tests/project-pages.mjs`, assert the page contains one `h1`, visible project type and confirmed role, a nonempty feature `<ul>` with meaningful items, all three stack groups, and an honest gallery empty state. When screenshots are added, the checks require distinct nonempty alt text and captions, existing local targets, and no duplicate paths.
- [ ] **Step 3: Run the content test.** Run `node --test tests/project-pages.mjs`. Expected: failure until verified content and images are in place.
- [ ] **Step 4: Add content and empty gallery.** Use the confirmed role and existing project facts. Keep a short introduction, gallery near the top, features in bullets, and “Built with” grouped as Interface, Backend & data, and Integrations. Keep the gallery empty state until the user supplies screenshots; then optimize those images for the web while preserving readable interface text and intrinsic dimensions.
- [ ] **Step 5: Re-run the content test.** Run `node --test tests/project-pages.mjs`. Expected: pass for the empty state now and validate screenshot references when they are added.

### Task 3: Add the screenshot viewer

**Files:** Modify `academix.html`, `portfolio.js`, `styles.css`, and `tests/navigation.mjs`.

**Interfaces:** `setupPage(main)` attaches viewer events only when `#system-gallery` and `#project-image-viewer` exist, and returns cleanup through its existing cleanup function. Each screenshot anchor remains a valid direct image link if scripting is unavailable.

- [ ] **Step 1: Write failing viewer checks.** In `tests/navigation.mjs`, open the first screenshot by click and keyboard. Assert the dialog is open, displays the matching image/caption and original-image link, closes with Escape or its close button, and returns focus to the opening anchor. Assert gallery links still point to real images.
- [ ] **Step 2: Run the navigation test.** Run `node tests/navigation.mjs`. Expected: viewer checks fail.
- [ ] **Step 3: Implement the viewer.** Reuse the certificate viewer's native `<dialog>` pattern where suitable, but give the project viewer its own selectors and descriptive labels. Bind and clean up listeners through `setupPage(main)`. Let the browser handle Escape on the native dialog; restore focus after close. Use `object-fit: contain` so whole screens remain visible.
- [ ] **Step 4: Re-run the navigation test.** Run `node tests/navigation.mjs`. Expected: viewer interactions pass with no route regressions.

### Task 4: Match the portfolio UI and verify responsive behavior

**Files:** Modify `styles.css` and `tests/navigation.mjs`; review `academix.html` and referenced cloud assets.

**Interfaces:** Shared `.project-page` rules support later HTML pages. Existing `.page-head` cloud layers remain intact; page-specific cloud styling stays behind the hero/gallery and does not cover text or controls.

- [ ] **Step 1: Write failing layout checks.** Extend `tests/navigation.mjs` to assert no document overflow for the project page at 375, 688, 768, and 1200px in light and dark themes. Assert screenshot images fit their frames without cropping, the Projects nav remains reachable, `#system-gallery` links meet a usable touch target, and cloud pseudo-elements have `pointer-events: none`. Emulate reduced motion and assert cloud animation is `none`.
- [ ] **Step 2: Run the layout checks.** Run `node tests/navigation.mjs`. Expected: new checks fail until the layout is complete.
- [ ] **Step 3: Style the shared page pattern.** Use the current Geist type, theme tokens, narrow text measure, fine borders, and generous section spacing. Put project type, title, role, and summary in a readable hero. Use the existing animated cloud assets behind the hero and a restrained gallery background. Make the screenshot grid responsive, captions legible, stack groups easy to scan, and the viewer usable on a phone. Respect existing reduced-motion rules.
- [ ] **Step 4: Run all relevant checks.** Run `node tests/navigation.mjs`, `node --test tests/project-pages.mjs`, `node tests/loader.mjs`, and `git -c core.whitespace=cr-at-eol diff --check`. Expected: all pass and the diff check prints no errors.
- [ ] **Step 5: Review and hand off.** Inspect the final diff for unrelated edits and factual claims. Report automated checks and any missing source material. Ask the user to visually check desktop and phone layouts, both themes, the moving clouds, screenshot readability, and viewer behavior. Apply corrections from that visual review before calling the UI complete.

## Self-Review

The tasks cover the dedicated URL, reusable page structure, role and project type, system gallery, feature bullets, grouped stack and integrations, portfolio styling, moving clouds, navigation, accessibility, and the user's visual review. Actual system screenshots remain user-supplied; the page shows a clear empty state until they arrive. The route and interaction tests extend the existing browser test, while the content test catches broken or incomplete project assets.

## Execution status

- Implemented the AcadeMix page, shared project layout, direct and mounted navigation, screenshot viewer, empty gallery state, and cloud styling on `main` without a commit, as requested.
- Automated route, content, loader, responsive overflow, viewer keyboard/focus, theme, and reduced-motion checks passed during execution.
- Real system screenshots and the user's visual review are pending. The gallery test will validate image links, captions, and alt text when screenshots are added.
