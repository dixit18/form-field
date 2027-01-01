# Colour worlds

`public/portfolio/index.html`, `worlds.css` and `worlds.js` are written by hand. There is no build step and no WebGL on the page.

- **Giant words.** Each `.w` carries its measured length in em for the narrow cut (`--p`, width 50) and the wide cut (`--l`, width `--s`), so it fills the page width exactly. Changing a word means measuring it again at weight 900 in Anybody.
- **Reels.** `worlds/{ring,watch,count,sign}/00–23.webp` are 24 stills of the existing models (`ring.glb`, `timepiece.glb`, `notebook.glb`, `sign.glb`), 800px high. `worlds/{name}.webp` is a sharper copy of the last one. They load when their world is near and are dropped when it is far.
- **Labels on the open ring.** `MARKS` in `worlds.js` holds the right edge of each part in the last still.
- **Portrait.** `worlds/me.webp` is `portrait.webp` cut out from its wall, with the same face and the same black and white.
- **Reduced motion or no script.** Every world falls back to its words, its last still and its story, with no pinning.
- **Type.** `worlds/poster.woff2` is Anybody and `worlds/text.woff2` is Archivo, both SIL Open Font License, cut down to Latin.
