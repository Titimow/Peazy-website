# Peazy website

Marketing site for Peazy, pricing made easy. Static HTML, hosted on GitHub Pages at https://peazypricing.com.

- `index.html`: overview page (what Peazy does, the platform, value, how to start) and the upside calculator
- `insights.html`, `price-management.html`, `quote.html`, `value.html`: one page per module
- `peazy-in-action.html`, `in-action.css`, `in-action.js`, `in-action-3d.js`: interactive tour of what Peazy does (3D brain hero, data map, live calculations, agent runs, 3D knowledge graph, Peazy inside Claude or Gemini, impact). The 3D layer uses three.js, vendored in `vendor/three.min.js` (MIT, see `vendor/three.LICENSE`). The page loads an ES module, so preview it over http, not file://. Not linked from the nav and set to noindex.
- `site.css`, `site.js`: shared styles and navigation for all pages
- `peazy-*.svg`: Lemon P logo files
- `CNAME`: custom domain for GitHub Pages

The previous single-page version is kept on the `archive/site-v1` branch.
