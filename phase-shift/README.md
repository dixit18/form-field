# PHASE SHIFT

[Open the festival programme](https://dixit18.github.io/form-field/phase-shift/)

An independent frontend portfolio concept by Dixit Parmar. The fictional Bengaluru festival features six invented artists over two evenings. All portraits are AI-generated. This project was self-directed and had no commissioning client.

## Try the planner

Open Schedule and add Asha Noor and Twin Static on Friday. They overlap for 30 minutes. Add Nara Vale, whose first beat lands exactly as Twin Static finishes. Remove Asha Noor, reload, and open My plan. The two remaining sets sit back to back. Export the calendar to put both in a calendar app.

## What happens behind the interface

The programme is a static Next.js App Router build. Strict TypeScript defines each slot as an artist ID, day, stage and local minute range. One collection feeds the portraits, show details, schedule, saved plan and calendar. The plan stores IDs only. Selecting artists in a different order never changes the chronology of the export.

- **Timing.** Two sets overlap when each starts before the other ends and the day matches. The strict inequality keeps a shared boundary clear. The exported iCalendar file uses CRLF line endings, stable UIDs, tentative status and UTC timestamps. The conversion assumes this evening programme in India. A multi-timezone edition or a start before 05:30 local would need date-aware conversion.
- **Persistence.** A versioned localStorage key belongs to this festival edition. Other tabs receive the storage event. Disabled storage falls back to in-memory selection and a notice. No accounts, analytics or remote database are required.
- **Motion.** On wider screens GSAP drives Lenis and ScrollTrigger from a single ticker. An offset poster and short portrait reveals respond to scrolling. The ticker, globe and motion preferences work independently of the planner. Pause stops both looping elements. Reduced motion skips the scrolling libraries and substitutes a still globe.
- **Transparent video.** The wireframe globe uses VP9 alpha. The generator renders a single interval between meridians over 36 frames at 24 fps. Frame 36 would duplicate frame zero, so it is omitted. A transparent WebP still covers unsupported playback. Regenerate both assets with Node and a local FFmpeg build supporting libvpx-vp9 using `node scripts/globe.mjs`.
- **Visual design.** A two-ink poster gives way to monochrome portraits and a paper-coloured timetable. Phones use native scrolling. A separate mobile crop keeps the face above the title. Anton, Inter and IBM Plex Mono are served locally with licences in public. Tailwind handles layout utilities and custom CSS sets the poster proportions.
- **Access.** Artist details and the itinerary share a native modal dialog. Keyboard users can close it with Escape. Buttons expose selection state and text identifies clashes. The programme can be read without signing in. Interactive features require JavaScript.

## Development and checks

Use Node 24 with npm. Run these commands from this project's directory.

```sh
npm ci
npm run dev
```

Stop development before building the export. The included preview serves the out directory on [localhost](http://127.0.0.1:3000/).

```sh
npm run build
npm run typecheck
npm start
```

In another terminal set CHROME_PATH to your Chromium executable or run `npx playwright-core install chromium`. Then run `npm test`. The suite covers five viewport sizes and tests persistence, clashing sets, keyboard dismissal, motion pause, reduced motion, FAQs and actual calendar file contents. Set TEST_URL to test another deployment, with the trailing slash.

## Publishing

The shared GitHub Pages workflow builds both projects separately and mounts this export at /form-field/phase-shift/. Each app has its own dependency lockfile, asset paths and Next.js runtime. The standalone download also includes a Pages workflow that derives BASE_PATH from its own repository. For an independent host at the domain root, leave BASE_PATH unset and publish out.
