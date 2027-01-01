# Colour worlds

`public/portfolio/index.html`, `worlds.css` and `worlds.js` are written by hand. There is no build step and no WebGL on the page. The page scrolls natively: no script runs during a scroll and nothing is pinned.

- **Giant words.** Each `.w` carries its measured length in em for the narrow cut (`--p`, width 50) and the wide cut (`--l`, width `--s`), so it fills the page width exactly. Changing a word means measuring it again at weight 900 in Anybody.
- **Objects.** `worlds/{watch,count,sign}.webp` are single stills of the existing models (`timepiece.glb`, `notebook.glb`, `sign.glb`).
- **The ring.** `worlds/ring-{band,pave,head,stone,front}.webp` are five stills of `ring.glb` that line up when closed. They lift apart once, with a CSS transition, when the ring is in view. This is the page's only animation. The open ring is the default, so reduced motion and no script show it finished.
- **Portrait.** `worlds/me.webp` is `portrait.webp` cut out from its wall, with the same face and the same black and white.
- **Type.** `worlds/poster.woff2` is Anybody and `worlds/text.woff2` is Archivo, both SIL Open Font License, cut down to Latin.
