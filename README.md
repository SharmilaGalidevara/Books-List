# Bhakti Books Library

A simple, self-contained web app to store and manage your Krishna-consciousness book collection. Data is stored in your browser (localStorage). No backend required.

## Files
- `index.html` – UI layout and modal dialog for add/edit
- `styles.css` – Krishna-themed styling with peacock feather accents
- `script.js` – LocalStorage CRUD, search, rendering
- `assets/peacock-feather.svg` – Decorative background

## Run locally
1. Open `index.html` in your browser (double-click the file or drag-drop into a browser window).
2. Use the search box to filter by title/author/tags.
3. Click "+ Add Book" to add. Click a card's Edit/Delete to manage entries.

All changes are saved automatically in your browser. Clearing site data or using a different browser/profile will reset the library.

## Notes
- Seeded with sample titles: `Bhagavad-gita As It Is`, `Srimad-Bhagavatam (Canto 1)`, `Sri Caitanya-caritamrita (Adi-lila)`.
- Tags are comma-separated. Example: `gita, bhakti, prabhupada`.
- Year is optional.

## Customize theme
Adjust colors in `styles.css` under `:root`. The background uses gradients and a feather SVG added via `.page-bg`.

## Next ideas
- Cover image URL field
- Export/Import JSON
- Sort controls (by year/title)
- Tag chips filter bar
- PWA (installable offline app)
