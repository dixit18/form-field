# Abhimanyu — Inside the Chakravyuha

An interactive retelling of the thirteenth day at Kurukshetra by Dixit Parmar. Dialogue, the sound motif and the arrangement of the ranks are imagined for this adaptation of the Drona Parva.

## Reading

Choose Play the Journey for one continuous pass, or Infinite Zoom to keep returning through the wheel. Pause and resume in the bottom bar. Swipe up or scroll down to travel. Reverse the gesture to go back. Drag sideways to orbit. Use Ride Along in passages II–V to see the ranks from the chariot. The contents menu, progress markers and keyboard arrows are optional shortcuts.

## Exploring the scene
Hold to pause. Drag sideways to orbit or pinch to zoom, then release to return automatically. Swipe vertically to travel through the story. Double-tap to focus on the archer, or use the contents menu for the chariot and formation. Use + or − to zoom and Escape to return immediately. A previously paused story stays paused.

## Rendering

A shadow camera follows the archer. The renderer uses a depth texture to soften the background at short focal distances and a full-screen pass for colour grading. The drawing buffer adapts to slow frames. Arrow trajectories are driven by story progress, so reversing a passage also reverses the impacts. The nearest ranks use human meshes, with simplified geometry and silhouettes farther away. The horses use rest-space coordinates for the embroidery and harness. The distant horizon is a static panoramic texture. Dust and flags move in the scene.

## Assets

The scene uses Three.js and loads its assets locally. The preview image is a capture of the experience. The rigged horses use three animation clips selected from the original asset. The head uses a modified base mesh. The archer wears a leaf diadem, overlapping shoulder plates, fluted bracers and a sun breastplate. The model includes articulated Ready, TakeAim and Heave clips. The recurve bow has a live string driven by the wrist positions. The chariot has independent wheel nodes driven by distance travelled. Terrain sampling controls the carriage pitch, roll and horse heights. The wheel lifted by Abhimanyu and the wheel at dusk share the chariot mesh. The ranks, windblown cloth, dust and debris are generated at runtime.

The horizon, bronze ornament and facial texture were generated for this retelling. The facial texture is embedded in the archer GLB. The source JPEG is kept for rebuilding.

The following source assets are released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

- [MakeHuman base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), adapted for the head and two levels of detail for the soldiers.
- [Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky), retained from the earlier version.
- [Metal Plate](https://polyhaven.com/a/metal_plate) and [Brown Leather](https://polyhaven.com/a/brown_leather) from Poly Haven, selected texture maps converted to WebP.
- [White Horse by Quaternius](https://poly.pizza/m/bEdE4rmZy9) with Idle, Walk and Gallop animations, optimized for web delivery.
- [Bow by CreativeTrio](https://poly.pizza/m/H6vbuPvWtg), retained from the earlier version. The current scene uses the custom recurve model.
- [Quiver by CreativeTrio](https://poly.pizza/m/3PTJlHnOfU).
- [Dry Ground 01 from Poly Haven](https://polyhaven.com/a/dry_ground_01), converted for the clay and crack layers.
- [Gravelly Sand from Poly Haven](https://polyhaven.com/a/gravelly_sand), diffuse and OpenGL normal maps converted to WebP.

The Cinzel font, meshoptimizer and Three.js licenses are included.

## Development

Serve the folder over HTTP in a browser with WebGL 2. To rebuild in an isolated working copy, run

```sh
npm install --no-save --no-package-lock three@0.170.0 esbuild@0.28.2 @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 @gltf-transform/extensions@4.5.1 meshoptimizer@1.3.0
node build-models.mjs
npx esbuild source.js --bundle --minify --outfile=world.js
python -m http.server 8080
```

To regenerate the two infantry meshes, save the linked MakeHuman mesh as `base.obj` in the working copy. Install `numpy`, `trimesh` and `fast-simplification` and run `python build-ranks.py`. These models are included and can be used as shipped.

Only deploy static files. Keep node_modules outside the published folder.
