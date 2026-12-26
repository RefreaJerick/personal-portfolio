# First-visit pixel loader

## Agreed design

- Show a simple monochrome pixel loading screen before the portfolio on the visitor's first visit in a browser tab. A direct first visit to any of the four pages counts.
- Use the reference's `LOADING...` label and block-style progress bar, drawn with HTML and CSS. Match the site's light and dark colors and pixel font.
- Keep the loader visible for at least two seconds, then dismiss it when the initial document is ready. Do not claim a measured download percentage.
- Keep the loader absent during later navigation between portfolio pages and refreshes in the same tab. A new tab or window starts a new visit.
- Respect reduced motion, keep the loading text accessible, and let the portfolio remain usable if JavaScript or browser storage is unavailable.
- The user will perform visual checks. Code checks should verify first-visit behavior, navigation, refresh, reduced motion, and fallback behavior.
