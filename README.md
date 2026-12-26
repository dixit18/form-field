# FORM / FIELD

[Live site](https://dixit18.github.io/form-field/) · [Second project](https://dixit18.github.io/form-field/phase-shift/) · [Phase Shift source](phase-shift/README.md)

An independent frontend portfolio concept by Dixit Parmar. The architecture studio, buildings and narratives are fictional. All project imagery was generated for this work. No client commission or affiliation with UpSunday is implied.

![Desktop homepage](docs/desktop.jpg)

[Phone layout](docs/mobile.jpg) · [Mobile Lighthouse report](docs/mobile.json) · [Desktop Lighthouse report](docs/desktop.json)

## Run locally

Use Node.js 24 and npm. The archive includes a production export under `out/`.

```sh
npm ci
npm run dev
```

For a production check, stop the development server and run the following.

```sh
npm run build
npm start
```

Open [the local preview](http://127.0.0.1:3000/). The preview serves the exported directory over HTTP with no Next.js server. Opening the HTML through a file URL will break root-relative paths.

## Design

The opening photograph sets the grid. On wide screens, the wordmark ends beside the projecting corner of the roof. Portrait images have their own crops to keep the structure in frame. The index steps alternate photographs down by 6vw in the desktop layout. The offset disappears on narrow screens, keeping visual and reading order aligned.

Each project pairs a broad exterior with one interior observation. The pages share a restrained palette, one locally served variable typeface and an angled double-F mark. Contact leads to the developer's X profile. Edit that destination in `app/ui.tsx` before reusing the project.

## Architecture

- **Next.js App Router and strict TypeScript.** The home index, studio essay and project narratives render at build time. A typed collection in `app/data.ts` drives the sequence, metadata and static parameters for all four project URLs.
- **React client boundaries.** The carousel owns selection and input. A separate client component owns progressive motion. The project index, reading order, links and primary image remain available without hydration.
- **Tailwind CSS 4.** Utilities establish the grid, alignment and spacing. The stylesheet owns fluid type, optical adjustments, interaction states and motion preferences.
- **Static media.** WebP derivatives live in `public/images`. Each slug has a landscape, portrait, thumbnail, two index widths and interior. Native picture selection handles hero art direction and width descriptors handle index density. The first exterior has high fetch priority and the remaining full-size slides start hidden with lazy loading. No image API or third-party font request is required.

## One detail worth the hours

On a slow connection, press Next twice while the second image is still arriving. The intended position advances twice even though the screen still shows the first project. Each request takes a sequence number and awaits the actual picture element's image decode. Only the latest number can commit the new image and caption. A late response cannot pull the visitor backwards. A failed request leaves the current project readable.

The browser test deliberately delays Still Ridge and checks that two quick advances from Dune House land on Casa Tierra. It also checks the reverse keyboard action.

## Motion and accessibility

Lenis runs on the GSAP ticker. Converting seconds to milliseconds at that boundary keeps the scroller and ScrollTrigger on a common clock. Only the image inside each fixed crop moves as the page scrolls. SplitText waits for fonts before measuring lines and recalculates when their width changes. Headings already in view at initialization stay visible.

Ordinary document links opt into cross-document View Transitions. The opt-in lives in the initial document head so it is available before an external stylesheet finishes loading. The previous page recedes while a clipped reveal brings in the next page. Unsupported browsers navigate normally. There is no timer delaying navigation or replacing browser history.

Reduced motion bypasses the animation imports and disables CSS transitions. Changes to that preference clean up the ticker callback, scroll instance and GSAP context. The carousel never auto-advances. Arrow keys work while focus is inside it, buttons expose pressed state, and a live region announces project changes. Vertical touch gestures remain available for reading.

## Verification

Run the browser suite against the production preview in another terminal. Set CHROME_PATH to a local Chromium executable or install the matching Playwright browser with `npx playwright-core install chromium`.

```sh
npm run typecheck
npm test
```

The suite covers 1440×900, 390×844, 768×1024, 320×620 and 844×390. It checks for horizontal overflow, script errors and failed HTTP responses. Desktop and phone flows exercise the carousel, index, project pages, next link, studio, contact and return to top. Set CAPTURE to an existing directory to retain screenshots.

### Lighthouse

Single local production homepage runs with Lighthouse 13.9.1 and headless Chromium 158. The mobile run used the default simulated mobile profile. The desktop run used the desktop preset.

| Profile | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 99 | 100 | 100 | 100 | 0.9 s | 70 ms | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.3 s | 30 ms | 0 |

These are lab snapshots. Network conditions, hosting compression and device speed can change the results. No field data or real-user INP was collected. The reports flag unused JavaScript and image delivery as further opportunities. Automated accessibility checks cannot assess every reading or interaction need.

## GitHub Pages

1. Push the project root, including the hidden `.github` directory and lockfile, to the main branch of a GitHub repository. The generated output and dependencies are ignored.
2. In Settings → Pages, select **GitHub Actions** as the source.
3. Run **Deploy FORM FIELD** from Actions or push to main. The deployment job returns the Pages URL.

The workflow reads the repository base path from configure-pages before building. Next.js applies it to bundles, and the same build-time value prefixes public assets and native anchors. Trailing slashes let a static host resolve direct visits to nested pages. To reproduce a repository deployment locally, run `BASE_PATH=/form-field npm run build` and serve the contents of out mounted at /form-field/ under an HTTP root. Set TEST_URL to the full URL including the final slash for the browser suite. Rebuild without BASE_PATH for the default local preview.
