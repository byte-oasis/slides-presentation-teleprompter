# Slides, presentation and teleprompter

A web app that shows slides and a teleprompter side by side, and keeps them in step. The talk explains how Spring Boot starts, and where common-vault-starter steps in. It has 25 slides and takes about 12 minutes at 130 words a minute.

## Open it

**Online:** https://byte-oasis.github.io/slides-presentation-teleprompter/

**Offline:** double-click **`presentation.html`**. It’s one file, needs no server, and works offline.

To work on the slides or the script, use Node 20 or later. There is nothing to install.

```bash
npm start        # then open http://localhost:4173
npm run build    # writes presentation.html again after a change
npm test         # checks that the slides and the script still match
```

## Present

Press **Start**. The text scrolls at your pace, and each paragraph reveals its part of the slide. If you scroll the text by hand, or use the arrow keys or a clicker, the slide follows.

| Key | What it does |
| --- | --- |
| **T** | **Hide or show the teleprompter** |
| Space | Start or pause |
| → ← or Page Down / Page Up | Next or previous step |
| Shift + → ← | Next or previous slide |
| ↑ ↓ | Faster or slower |
| + − | Larger or smaller text |
| P | Teleprompter at the side, or at the top near the camera |
| M | Mirror the text |
| **W** | **Teleprompter in its own window, or back again** |
| A | Audience window |
| F | Full screen |

When the teleprompter is hidden, the slide fills the window and the talk keeps running. Move the mouse to see the button that brings the teleprompter back.

**On Zoom, Teams or a projector,** keep the teleprompter out of the window you share. There are two ways:

- **Pop out the teleprompter:** press **Pop out** (**W**). The teleprompter moves to its own window, and the main window shows only the slides. Share the main window. Keys and clickers work in both windows. **Put back** returns the teleprompter to the main window. If you just close its window, the main window keeps showing only the slides, so your audience never sees the script by accident. Press **T** when you want it back.
- **Audience window:** press **A** to open a second window that has only the slides, and share that one. The main window keeps the teleprompter.

If nothing opens, allow pop-ups for this page.

## Change the talk

**The script** is `scripts/talk.md`. It uses the same format as the Teleprompter iOS app, so you can import the same file there.

```markdown
## Title of the slide
> A cue for you, shown in blue

The first paragraph goes with the first step of the slide.

The second paragraph reveals the second step.

## Notes: For you only
Notes pages have no slide, and automatic scrolling skips them.
```

**The slides** are in `js/slides.js`, in the same order as the script. `on(1, ...)` appears with the second paragraph, `on(2, ...)` with the third, and so on. If you add or remove a paragraph, change the steps too. `npm test` names any slide that doesn’t match.

## Publish

Every push to `main` runs the tests, then publishes the app to GitHub Pages (`.github/workflows/pages.yml`). If a test fails, the published version stays as it was. After you change the script or the slides, run `npm run build` before you push.

## Files

| Path | What it holds |
| --- | --- |
| `presentation.html` | The whole app in one file, made by `npm run build` |
| `scripts/talk.md` | Teleprompter script |
| `js/slides.js` | Slides |
| `js/talk.js` | Script parser and timing |
| `js/app.js` | Scrolling, syncing, controls, and the audience and teleprompter windows |
| `fonts/` | Inter and JetBrains Mono, under the SIL Open Font License |

The Spring details follow the source of Spring Boot 4.2.0, Spring Framework 7.1.0 and Spring Cloud Vault 5.1.0, and the `main` branch of common-vault-starter on 18 December 2026.
