# Abhimanyu — Inside the Chakravyuha

An interactive retelling of the thirteenth day at Kurukshetra by Dixit Parmar. The story uses dramatic interpretation of the Mahabharata, Drona Parva. The dialogue, sound motif and layout of the ranks are imagined.

Scroll or swipe vertically to travel. Drag horizontally to orbit. Use arrow keys, the progress markers or the contents menu to revisit a passage. Select Ride along in chapters II–V for the view from the chariot. Sound is optional.

## Development

The page runs from static files in any modern WebGL 2 browser. The geometry, formations, fabric, atmosphere and sound effects are synthesized locally. The cover image is a social preview.

To rebuild the bundled script from this directory in an isolated working copy, run

```sh
npm install --no-save --no-package-lock three@0.170.0 esbuild@0.28.2
npx esbuild source.js --bundle --minify --outfile=world.js
python -m http.server 8080
```

Only deploy the static files. Keep node_modules outside the published directory. Font and Three.js licenses are included.
