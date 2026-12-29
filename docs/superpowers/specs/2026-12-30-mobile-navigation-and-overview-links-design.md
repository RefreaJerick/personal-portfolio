# Mobile navigation and Overview links

## Intent

Make the selected page clear in the hamburger menu and give visitors a direct way back to Overview from the main subpages.

## Design

- In the hamburger menu, give the `aria-current="page"` link a compact card with the theme's ink color as its background and the paper color as its text. Keep desktop navigation styling unchanged.
- Put a small `← Overview` link above the title on Projects, Tech Stack, and Personal Archive, using the existing back link style and arrow icon.
- Keep `← All projects` as the only back link on dedicated project pages.
- Preserve keyboard focus styles and the current page selection during route changes.

## Approaches

- Chosen: Extend the existing menu and back link styles. This fits the current pages and uses their existing navigation behavior.
- Alternative: Add a shared header component. That would add structure for a small visual change.

## Checks

Check the three Overview links, the dedicated project back link, current page styling in both themes at hamburger widths, and desktop navigation behavior. The user will do the visual check.
