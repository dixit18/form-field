# Sober & Co — GOOD THINGS FIZZ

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
