# Abhimanyu · The Seventh Ring

This separate 57-second interactive retelling follows a promise through a turning battle formation. The dialogue is imagined. The painting at the threshold and the last stand are original AI-generated key art, and the sun and clouds are a sky plate. The formation, road, chariot, animated team, wheel, airborne arrows and infantry are rendered in real time. The images are not used as animated characters. No movie files are loaded.

Three.js WebGPURenderer selects WebGPU when available and falls back to WebGL 2. The node materials compile wind and ember motion for the active backend. Dynamic batches keep a fixed capacity and vary the number of instances submitted. The WebGPU path limits draw submissions while the previous frame is in flight. The menu reports the active backend. To test the fallback explicitly, append `?gl=1`.

Hold to pause, drag horizontally to look, swipe vertically or scroll to move through the story, and pinch to zoom during the 3D sequence. The scrubber and keyboard arrows can revisit a passage. Space toggles playback with the page focused. Reduced motion starts paused. Sound is optional synthesized wind.

## Build

Serve the parent kurukshetra directory over HTTPS or localhost. The sibling GLB files, surface textures and typeface are shared with the original experience. Credits and licenses are in the parent README and license files. The unmodified engine.js is Three.js 0.170.0 three.webgpu.min.js, covered by the parent three-license.txt. The bundle includes the Three.js glTF loader, SkeletonUtils and MeshoptDecoder, covered by the same Three.js license and the parent meshoptimizer-license.txt.

Rebuild in a working directory with three@0.170.0 and esbuild installed, running this CommonJS script beside source.js. The import map in index.html resolves the engine.

```js
require('esbuild').build({
  entryPoints:['source.js'], bundle:true, format:'esm', minify:true, outfile:'story.js',
  plugins:[{name:'engine', setup(build){
    build.onResolve({filter:/^three$/},()=>({path:'three',external:true}))
  }}]
})
```
