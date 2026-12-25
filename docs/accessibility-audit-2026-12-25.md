# Accessibility audit of nous.qa, 25 December 2026

Target: WCAG 2.2 level AA. Tested on the live site in headless Chromium. Today's SEO edits are not deployed, so they are not part of this audit.

## Verdict

A strong base with four issues to fix. This audit does not certify conformance: see "Not tested".

## Issues

### 1. Keyboard focus hides behind the sticky bottom bars (2.4.11, AA)
Phone width (360px). Tabbing moves focus to controls that are completely covered.
- `/contact`: country code button, the field after it, the WhatsApp link, some footer links (behind the "Send your brief" bar). `/ar/contact` showed the same in a first, shorter-wait pass.
- `/work/stitched`: the phone and WhatsApp links and a footer link (behind the floating command bar).
- Fix: add `scroll-padding-bottom` equal to the bar height. No visible change at rest.

### 2. Moving content with no clear way to stop it (2.2.2, A)
- Portfolio wheel: turns every 3.6s. Hover or touch only delays it for 7s. No stop control.
- Hero headline glitch (every 7s) and drifting background: loop forever.
- Testimonials (desktop): advance on their own. Hover or focus pauses, and picking a company stops them, but nothing says so.
- The "Built for Europe" journey has a pause button and is fine. With the system "reduce motion" setting on, all looping animations stop.
- Fix: one "pause motion" control for the page, or a pause button on the wheel plus a finite number of glitch and background loops. A button is a visible change.

### 3. Country code picker does not behave like the list it announces (4.1.2, A)
`CountryPicker.tsx` declares a `listbox` whose options contain buttons. Arrow keys do nothing, so a keyboard user tabs through up to 87 countries or types in the search box. The number of search results is not announced (4.1.3, AA).
- Fix: drop the `listbox`/`option` roles and treat it as a list of buttons, or implement arrow-key selection. Add a polite live region for the result count. No visible change.

### 4. Light theme hero line is just under contrast on phones (1.4.3, AA)
The quieter first line of the headline ("Fluent in machine.") measured 2.85 to 2.96 to 1 against a required 3 to 1, on `/` at 360px in the light theme. Fix: darken that colour slightly. A very small visible change.

## Advisory, not failures
- The top bar has no `nav` landmark; page links are reached through the search box and the footer.
- The body text sampled stayed at 17px when the root font size was doubled, so it may ignore a visitor's browser font-size setting. Page zoom still works.
- The hero lead paragraph in the light theme on phones is borderline (4.45 to 4.71 to 1, required 4.5).
- The large "404" number is faint, but it is decorative and hidden from screen readers.

## Passed
- axe-core 4.12.1 (WCAG 2.0 to 2.2 A/AA and best practice), 9 pages, both themes, 1280px and 360px: no violations except the decorative 404 number. Text it could not judge for contrast was then measured from screenshots on 6 of those pages.
- Skip link first in tab order; no focus trap found; no control lacking a focus style on the 6 pages tabbed.
- Contact form: fields labelled, autocomplete set, errors written out and linked to their fields, focus moves to the first error.
- Country picker closes on Escape and returns focus.
- No sideways scrolling at 320px on `/`, `/ar`, `/contact`.
- Correct `lang` and `dir` in both languages; language links carry their own `lang`.

## Method and limits
Pages scanned: `/`, `/ar`, `/services/ai`, `/ar/services/ecommerce`, `/work/stitched`, `/ar/work/stitched`, `/contact`, `/ar/contact`, a 404. Requests to the contact and analytics endpoints were blocked, so no messages were sent.

## Not tested
VoiceOver or any other screen reader, real phones, Safari and Firefox, a successful form submission, the other sitemap pages, the alternative "home world" design, and the admin app.

## Fixes applied, 25 December 2026 (not deployed)
All four issues are fixed in the code and checked on a local production build. Pausing motion reloads the page. Screen readers are still untested.
