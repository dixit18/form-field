# Portfolio scenes

Build from this directory with Node 24, Python and Playwright. Install JS dependencies with `npm install`. Install the browser tools with `python -m pip install playwright` and `python -m playwright install chromium`, or point CHROMIUM_PATH to an existing Chromium executable.

1. Run `python build-maps.py` to draw the texture maps locally. All artwork is defined in maps.js. Font rendering can vary by platform.
2. Run `node models.mjs` to build the eight binary glTF files. The packer embeds the color and normal maps as JPEGs. No loose JPEGs are needed on the site.
3. Run `npx esbuild viewer.js --bundle --minify --outfile=../../public/portfolio/viewer.js --legal-comments=inline`. When replacing cached models, update the asset query strings in viewer.js and the main HTML entry point.

The viewer batches geometry by material and moving parent. WebGL2 uses HDR studio lighting and shadow maps. The gemstone shader in crystal.js approximates internal reflections through a convex cut. The software path in cpu.js uses the same geometry and color maps with simpler lighting. Selected work is a compact editorial index with optional detail and decorative models. The old work.html redirects to the matching anchor.

Serve public/ over HTTP. Test /portfolio/ and /portfolio/work.html with drag, tap, swipe, keyboard, reduced motion and WebGL disabled.

## Cinematic scenes

cinema.css and cinema.js in public/portfolio drive the pinned opening, the exploded ring and the closing scene. They have no build step. The scroll camera writes transforms from a single animation frame and shares its position with the particles in mind.js through window.camera.

- dixit.webp is portrait.webp cut out from its wall and graded darker, with a cool and a warm rim on the hair and hood only. The face keeps its shape and features.
- cinema/band, pave, head, stone and front.webp are the meshes of ring.glb rendered one at a time from one camera on a 1500 px square, then trimmed. Their left, top and width in cinema.css are the trimmed box in percent of that square. front is the head with the stone masked out, so the prongs cover the stone. Render all five again together if the ring changes.
- cinema/near-*.webp are the foreground props, blurred once when they were made so the browser never runs a live blur.

Reduced motion shows every scene in its finished state with no pinning. Without WebGL the same pictures stay and only the particles change.
