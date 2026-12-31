# Dusk Run

The portfolio links to a standalone scene so the homepage never downloads the driving renderer. Build from portfolio-source/drive with Node and the versions below.

```sh
npm install --no-save three@0.180.0 esbuild@0.28.2
npx esbuild drive.js --bundle --minify --legal-comments=inline --outfile=../../public/portfolio/drive.js
```

Serve public/ and visit /portfolio/drive.html. Use a WebGL 2 browser with float render targets. Left and right steer, space or down brakes. On touch, hold the on-screen controls. The car accelerates automatically. A gate counts when the centre of the car crosses within 1.47 units of its centre. Restart keeps the seed. New route rebuilds the course when outside a run.

The course and materials are generated locally. A half-float panorama provides sunset lighting. The screen pass integrates fog and light in 12 steps, approximates camera blur with radial samples, grades in linear space and applies ACES tone mapping. Wet patches use a noise mask and a simulated reflection highlight. Four damped springs control body height and tilt. This is arcade steering with assisted road boundaries. Reduced motion disables rain particles and speed blur and keeps the menu still.
