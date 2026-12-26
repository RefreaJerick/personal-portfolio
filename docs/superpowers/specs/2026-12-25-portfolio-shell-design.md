# Portfolio shell redesign

## Intent

Make the portfolio feel more personal and make navigation feel continuous. The desktop sidebar should remain visible while visitors move among Overview, Projects, Tech Stack, and Personal Archive.

## Agreed design

- Remove the hero's “View selected projects” button and social row. The projects section already follows the hero.
- On wide screens, show the existing collapsible sidebar as a floating, fixed panel with space from the viewport's top, left, and bottom edges. Keep the black and white theme, modest rounding, a subtle border, and clear active navigation.
- Put GitHub, LinkedIn, Instagram, and Facebook links near the sidebar's bottom, above the theme control. Keep those links available at smaller widths, including the full-screen mobile menu. Preserve the existing sample-link labels until real profile URLs are supplied.
- Replace the computer artwork with a portrait frame. No portrait file has been provided, so show a neutral “JR” placeholder. When a real photo is supplied, use it without changing the hero layout.
- Keep the four existing `.html` URLs. On ordinary in-site navigation, update the main content and URL while leaving the header and sidebar mounted. Direct visits and refreshes still load each HTML page normally.

## Behavior and limits

- Browser Back and Forward, hash links to project details, active nav state, page titles, focus, and scroll position work after a content swap.
- Certificate viewing, live contributions, archive video, theme choice, sidebar collapse, and mobile menu continue to work after navigation.
- Modified clicks, external links, downloads, and failures use ordinary browser navigation. With JavaScript disabled, links still work.
- On narrow screens, keep the existing full-screen translucent menu without blur. Respect reduced motion.
- This is a static site with HTML, CSS, and vanilla JavaScript. Client navigation needs an HTTP origin; opening files directly can use ordinary navigation.
- The user performs visual checks. Automated checks should cover behavior and layout geometry, not judge appearance.

## Approaches considered

- **Fetch and swap page content while keeping the shell:** chosen because it keeps the existing URLs, static hosting, and a genuinely mounted sidebar.
- **Cross-document view transitions:** smaller change, but the sidebar DOM would still reload.
- **Framework router:** more code and dependencies than this four-page site needs.
