# Dedicated Project Pages Design

## Intent

Give each portfolio project a shareable, dedicated page that shows what the project is, what Jerick contributed, what the system looks like, what it does, and what was used to build it. Visitors should be able to scan the essentials quickly and inspect screenshots when interested.

## Scope and content

- The current project, AcadeMix, gets `academix.html`. Each later project gets its own HTML file and URL using the same page structure and shared CSS.
- Each page includes project type, project name, a short summary, Jerick's confirmed role and contribution, a system screenshot gallery, a bulleted feature list, and a grouped “Built with” section for interface, backend/data, and integrations. Use only verified project facts. The confirmed AcadeMix role is “Sole Developer | AI-Assisted Full-Stack Development.”
- The Projects index remains an overview and links to each dedicated page. The Overview card links directly to AcadeMix's page. A clear link on the detail page returns to Projects.
- Do not publish an invented role, feature, integration, or system screenshot. The existing `academix-picture.jpeg` is cover artwork, not a substitute for system screenshots. Show a clear empty state if a project's real screenshots have not been supplied.

## Visual design

- Continue the portfolio's restrained typography, near-monochrome surfaces, fine dividers, narrow content measure, sidebar, and light/dark themes. Do not adopt the unrelated purple palette or testimonial pattern returned by the UI reference search.
- Start with a roomy project header: project type, name, role, and concise summary. Use the existing pixel cloud assets as low-contrast moving background artwork in the header and a subtle continuation near the gallery. Keep text on readable surfaces and let screenshots carry the visual weight.
- Place the gallery early, followed by features and the grouped stack. Show screenshots in a single-row horizontal strip with Previous and Next buttons on desktop, and a two-row swipeable strip on phones. Scrolling stays within the strip without horizontal page overflow. Show color images only in the strip, with accessible names and visually hidden captions for the viewer. A progress bar below the strip fills continuously and reaches full at the end.
- Opening a screenshot shows a larger view with a visible close control, Escape support, and keyboard focus handling. Gallery navigation must work by click/tap and keyboard; no auto-rotating carousel.
- Clouds are decorative, do not intercept interaction, and stop moving under `prefers-reduced-motion: reduce`. Preserve the existing animation speed and visual language unless a page-specific adjustment is needed for readability.

## Approaches

1. **Chosen: separate static HTML pages with shared CSS and small shared JavaScript.** Each project has its own URL, title, description, and content. The layout is reusable without adding a build system. Some repeated page-shell markup is acceptable in this existing static site.
2. **Considered: one JavaScript page filled from project data.** It reduces repeated markup, but adds client-side rendering and more route/metadata work for this small portfolio.
3. **Considered: a template/build framework.** It could generate many pages later, but adds tooling and migration work before the portfolio needs it.

## Constraints and review

- Keep the existing static HTML/CSS/JavaScript approach and current navigation behavior. New pages must work when opened directly and through the site's mounted navigation.
- Preserve the user's existing portfolio style; support phone and desktop widths, light and dark modes, visible keyboard focus, descriptive image text, and reduced motion.
- The user performs all visual checks. Automated checks cover route behavior, content structure, assets, basic responsive overflow, and interaction behavior; visual acceptance remains with the user.
- This design establishes the reusable page pattern and AcadeMix as the first instance. Additional named projects require their own verified content and screenshots.
