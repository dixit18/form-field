# Coffee scene timeline (Blood/WASM)
Independent scroll-driven product concept. The Blood 0.0.25 module centralizes deterministic, clamped scene/channel interpolation and chapter selection, preventing two primary objects from being visible during a handoff. Three.js WebGPU/WebGL2 remains responsible for the actual 3D rendering. A matching JavaScript implementation runs if WebAssembly cannot load.

Build with Blood 0.0.25, Clang 16+ and wasm-ld:
```sh
blood check
blood build coffee.timeline --release --target wasm32-unknown-unknown --emit cdylib -o ../timeline-v3.wasm
```

The freestanding binary has no host imports. Its public exports are coffee_curve, coffee_channel, and coffee_chapter. The channel ABI is documented in timeline.blood. No security-critical components use Blood.

Run the boundary and compatibility regression test with `node verify.mjs`.
