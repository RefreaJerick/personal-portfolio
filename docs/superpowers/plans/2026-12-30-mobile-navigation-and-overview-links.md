# Mobile Navigation and Overview Links Implementation Plan

> **For agentic workers:** Use native execution for this small change. Steps use checkbox syntax for tracking.

**Goal:** Show a selected card in the hamburger menu and add Overview back links to the main subpages.

**Architecture:** CSS styles the menu's existing `aria-current` link only inside the mobile dialog. The three page headers reuse the existing back link pattern.

**Tech Stack:** HTML, CSS, existing JavaScript navigation.

**Spec:** `docs/superpowers/specs/2026-12-30-mobile-navigation-and-overview-links-design.md`

## Constraints

- Keep the desktop sidebar unchanged.
- Keep `← All projects` on dedicated project pages.
- The user handles visual checks.

## Steps

- [x] Add a current page card rule under `#mobile-menu nav` in `styles.css`, using `var(--ink)` for its background and `var(--paper)` for its text.
- [x] Add `← Overview` above the title in `projects.html`, `tech-stack.html`, and `archive.html`. Reuse the current back link spacing and icon rotation.
- [x] Verify links and current page state with the navigation check; run the CSS diff check. Leave visual review to the user.

The targeted navigation assertions passed. The full navigation check still stops on an existing archive gallery image ratio assertion at 375px; the gallery CSS was not changed.
