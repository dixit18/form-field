# Dohful – A good kind of gooey
An independent portfolio concept, not an official Dohful website or a paid brand engagement.

The product story and links are drawn from Dohful's public product and company pages:
- https://dohful.com/products/chocolate-chunk-cookies
- https://dohful.com/collections/soft-baked-cookies/products/chocolate-brownie-cookies
- https://dohful.com/collections/cookies
- https://dohful.com/pages/copy-of-yes-we-are-dohful

The cookie models are original glTF/GLB geometry with an original generated food-material atlas and derived normal maps. The box and wrappers are illustrative designs, not verified actual packaging. The ingredient and packaging animation is a creative illustration, not a literal representation of a proprietary recipe or production process. No fake checkout, prices, inventory, or third-party analytics are included; all shopping links point to the official store.

## Technical approach
Three.js 0.180 WebGPU renderer with WebGL2 compatibility; GSAP 3.13 ScrollTrigger and Lenis 1.3.11 coordinate the continuous scroll animation. All runtime dependencies are self-hosted. The adaptive pixel ratio reduces GPU work on slow devices; prefers-reduced-motion disables inertial scrolling and text entrances. An image sequence is used only when realtime 3D cannot initialize.

Original mesh source is `build_cookie.py`; regenerate the gzip-wrapped GLB with Pillow and NumPy:
```sh
python build_cookie.py assets/material-source.jpg
```
Serve locally with any static HTTP server. In the public experience, the renderer selects the best available backend automatically. No performance claims about other devices are made.

Libraries: Three.js (MIT), Lenis (MIT), GSAP (https://gsap.com/standard-license/), and Fraunces / DM Sans (SIL OFL; included license texts). Three's build and GLTFLoader are bundled into the local engine. GSAP and Lenis are the unmodified minified distribution files.
