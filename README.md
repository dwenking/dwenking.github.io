# dwenking.github.io

Hand-written static site, no build step, no dependencies.

- `index.html` – homepage, including the receipt and career card that the blog reuses
- `blog/index.html` – the blog board and full posts at `/blog/#<id>`
- `style.css` – all styles. Bump the `?v=` on the stylesheet link in both pages after editing.
- `img/profile-4x3.png` – 1-bit dithered portrait (regenerate with Pillow: crop 4:3, resize 400×300, autocontrast, `.convert('1')`)
- `attaches/` – paper PDFs

Preview locally: `python3 -m http.server 8000` in the repo root, then open http://localhost:8000/ (hard-refresh with ⌘⇧R to bypass the CSS cache).

To publish a note, copy only the text you selected for public release into a new card and story in `blog/index.html`. Match the card link to a unique, permanent story ID. Update the older and latest post links, and keep the sample label only on examples. Preview both views before publishing.

Edit, commit, push to `master`. GitHub Pages deploys it.
