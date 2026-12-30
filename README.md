# Portfolio website

Personal site of Jaideep Gupta, Tableau Developer and Analytics Engineer.
Live at https://jaideepgupta.github.io/portfolio/

Plain HTML, CSS and JavaScript, with no build step or external dependencies.

| Path | What it holds |
|---|---|
| `index.html` | All page content |
| `assets/site.css` | Layout, colours, light and dark themes |
| `assets/hero.js` | The 3D particle hero (canvas, no library) |
| `assets/site.js` | Tools-by-project chart, scroll effects, the two data-modelling demos (made-up data) and project filters |
| `assets/img/` | Dashboard screenshots and architecture diagrams |
| `Jaideep_Gupta_CV.pdf` | The CV behind the "Download CV" buttons |

**Preview locally:** `python -m http.server`, then open http://localhost:8000

**Update the CV:** replace `Jaideep_Gupta_CV.pdf`, keeping the file name.

**Add a project:** copy a `<article class="card">` block in `index.html`, set its `data-group`, and update the count on the matching filter button and the project count in the tools chart note. That chart reads the `.tools` line of every project; a new tool needs adding to `types` in `site.js`.

Fonts: Bricolage Grotesque and IBM Plex Sans, under the SIL Open Font License (see `assets/fonts/`).
