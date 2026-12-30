# Portfolio scenes

From portfolio-source/scenes with Node 24, install the dependencies with `npm install`. Generate the eight binary glTF assets with `node models.mjs`. Bundle the shared viewer with `npx esbuild viewer.js --bundle --minify --outfile=../../public/portfolio/viewer.js --legal-comments=inline`.

The model generator keeps separately animated parts named for the viewer. At runtime, the viewer batches static geometry by material and moving parent. WebGL2 renders the models with studio reflections. The software renderer uses the same geometry with simplified lighting. Home imports models when their sections approach the viewport. The gallery uses one renderer across four projects.

Serve public/ over HTTP and open /portfolio/ and /portfolio/work.html. Verify drag, vertical swipe, keyboard input, case study navigation and reduced motion. The chart and signature are illustrative interactions and contain no customer data.
