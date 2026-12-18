# OSTEODEX

An MCAT study terminal: all **206 adult bones**, **84 high-yield MCAT terms** with root breakdowns, and an active-recall drill (flashcards and a 25-second timed quiz) that saves your progress in the browser.

**Live site:** https://rafayfaisel1.github.io/osteodex/

No build step and no npm. Just open `index.html` in Chrome.

## Files

```
osteodex/
├── index.html          page layout
├── styles.css          design tokens + all styling
├── app.js              search, filters, skeleton selector, drill terminal, saved progress
├── data/bones.js       206-bone dataset  → window.BONES_DATA
├── data/mcat-terms.js  MCAT term bank    → window.MCAT_TERMS
├── .nojekyll           tells GitHub Pages to serve files as-is
└── README.md
```

The data files are plain `<script>` tags (not `fetch()`), so the site works both when you double-click `index.html` (`file://`) and on GitHub Pages.

## Keyboard

| Key | Does |
| --- | --- |
| `/` | focus search |
| `Space` | flip flashcard |
| `1` `2` | flashcard: missed it / got it |
| `1`–`4` | quiz: pick an answer |
| `Enter` | next question |

## Publish on GitHub Pages

```bash
cd ~/Code/osteodex
git init
git add .
git commit -m "First version of OSTEODEX"
git branch -M main
git remote add origin https://github.com/rafayfaisel1/osteodex.git
git push -u origin main
```

Then on github.com: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**. After a minute the site is live at `https://rafayfaisel1.github.io/osteodex/`.

## Check it in Chrome DevTools (`Cmd+Option+I`)

1. **Console:** no red errors. The footer should say `206/206 VERIFIED`.
2. **Network:** reload. Every file returns 200 (no 404s).
3. **Application → Local Storage:** answer one drill question, and an `osteodex.v1` entry appears. Reload: your mastery count stays.

*Study aid only, not medical advice.*
