# Sober & Co — GOOD DRINKS. YOUR WAY.

An independent, unsolicited e-commerce concept, not an official brand site. Product packaging and rendering are illustrative. Product CTAs link to the official Sober & Co storefront; no payment or customer data is collected.

## Actual Blood WebAssembly

The browser loads `assets/fizz.wasm`, built from `blood/motion.blood` with Blood **0.0.26** (compiler build #9278c48e) and Clang/LLD 19.1.7. The module is freestanding, has no imports, and exports `soda_particles`, its allocator, and linear memory. It writes four float32 values per particle (x, y, z, radius) into the module's allocated memory. Three.js WebGL2 draws those positions using instancing. This is an analytical beverage particle animation with a bounded pointer impulse field, not a computational fluid-dynamics solver. The rest of the scene, camera and UI are authored in JavaScript/CSS.

The compiler's documentation describes the exact ABI and build target:
- https://blood-lang.org/
- https://github.com/anomalyco/blood/blob/dev/docs/guide/ffi.md
- https://github.com/anomalyco/blood/releases/tag/v0.0.26

Build and test from this folder (Blood 0.0.26, Clang 16+, wasm-ld installed):
```sh
cd blood
blood check
blood build soda.motion.root --target wasm32-unknown-unknown --emit cdylib --opt z -o ../assets/fizz.wasm
cd ..
node test-wasm.cjs
```

To regenerate the author-generated material textures, use Python 3, Pillow and NumPy:
```sh
python build_materials.py
```

Serve the static directory using any HTTP server. The experience is self-hosted and does not require external API keys. Three.js is MIT (version r170); Lenis, Blood source/toolchain licensing and fonts have included license files. The 3D geometry is written in the scene code using lathed aluminum can, citrus mesh and glass/ice models; no external product meshes or stock motion clips were used. The fallback is a locally rendered still for browsers incapable of loading WebGL2 or WASM. Reduced-motion preference disables ambient time-based motion and scroll easing.

Blood is early pre-alpha; this is an experimental pitch, not a recommended production checkout stack.

## Brand experience and validation

The concept is based on the brand's [official story](https://soberandco.in/pages/our-story) and its product assortment. The five product names, sugar descriptions, and official purchase links in `finder-data.mjs` were checked against the official product pages on 29 December 2026. No price, availability, clinical, or nutrition recommendation is inferred. Recipes, occasion matching and product suggestions are independent examples, not official endorsement. Selecting zero sugar is a strict product filter; a conflicting taste preference is explained rather than misrepresented. The finder is local, deterministic, has no signup or analytics, and encodes user-selected preferences in an optional share URL.

The locally optimized `assets/brand/*.webp` files reference official Sober & Co store imagery and brand marks, used here for an independent pitch concept. Their source is https://soberandco.in/ (official images on product pages and the story page). The illustrated 3D can label maps are authored separately (`python build_brand_labels.py`), not official packaging artwork. Product images may depict a different serving than the original recipe shown alongside; the recipe is a suggestion. No claims of measured conversion performance or brand approval are made.

```sh
node test-finder.mjs
node test-wasm.cjs
```

Recommended production validation: compare product click-through and completed purchases for finder visitors against a standard product grid, test with mobile shoppers, verify imagery permissions, and integrate official inventory/checkout only with the brand's agreement.

## Cinematic 3D revision

The scroll-controlled hero is a continuous, locally rendered five-shot sequence: a suspended cold can and liquid sheet, a split citrus assembly, a close-up tab/lid reveal, a filling glass with a surface-following splash, and a serve on a 3D plinth. The camera, can, sliced fruit, liquid mesh and rounded ice are actual geometry; the reflective softbox environment is generated at runtime (PBR material lighting). Photographic-looking citrus face maps are generated still texture assets, extracted by `build_optical_materials.py` from an original orthographic atlas; they are not official ingredient photography. The ginger/lime, grapefruit and yuzu textures are differentiated. Citrus on tonic or soda is a suggested garnish, not a representation of their manufacturing recipe.

Blood's WASM module remains the analytical particle kernel, including visitor impulses and carbonation; JavaScript orchestrates the geometry and camera via Three.js WebGL2. This is not a CFD simulation, exact industrial process or ray-traced production render. Direct serve controls add ice cubes, toggle a citrus garnish and pulse the fizz. Reduced-motion preference disables the timed intro and drag motion; accessible buttons and scroll remain available. The product links/finder are unchanged.
