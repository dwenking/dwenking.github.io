# dwenking.github.io

Hand-written static site, no build step, no dependencies.

- `index.html` – homepage with the receipt, career card and project board
- `blog/index.html` – bilingual posts by year. The newest opens at `/blog/`. Each post has a permanent link at `/blog/#<id>`.
- `site.js` – board sizing, navigation, language selection and fullscreen reading
- `style.css` – all styles. Bump the `?v=` on the stylesheet link in both pages after editing.
- `img/profile-4x3.png` – 1-bit dithered portrait (regenerate with Pillow: crop 4:3, resize 400×300, autocontrast, `.convert('1')`)
- `attaches/` – paper PDFs

Preview locally: `python3 -m http.server 8000` in the repo root, then open http://localhost:8000/ (hard-refresh with ⌘⇧R to bypass the CSS cache).

To publish a note, add only the approved public text to `blog/index.html`. Pair each English heading, paragraph and quote with its Chinese translation in `data-zh`. Match the year index link to the article ID and use `heading-<id>` for its title. Update the post links and count, and keep the sample label only on examples. Preview both languages before publishing.

Edit, commit, push to `master`. GitHub Pages deploys it.
