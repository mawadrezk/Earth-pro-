<h1 align="center">🌍 Earth Pro 3D</h1>
<p align="center"><b>A browser-based survey map: measure lengths and areas, switch basemaps, view 3D buildings, annotate, and export your work.</b><br>خريطة ويب للقياس والرسم مع طبقات متعددة وتصدير KMZ وPDF</p>

<p align="center">
  <a href="https://mawadrezk.github.io/Earth-pro-/"><img src="https://img.shields.io/badge/Live_Demo-Open_the_map-1976d2?style=for-the-badge&logo=googleearth&logoColor=white" alt="Live demo"></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Mapbox_GL_JS-3.0.1-000000?logo=mapbox&logoColor=white" alt="Mapbox GL JS">
  <img src="https://img.shields.io/badge/Mapbox_GL_Draw-1.4.2-000000?logo=mapbox&logoColor=white" alt="Mapbox GL Draw">
  <img src="https://img.shields.io/badge/Turf.js-6-3bb2d0" alt="Turf.js">
  <img src="https://img.shields.io/badge/JSZip-3.10.1-444" alt="JSZip">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white" alt="CSS3">
</p>

<p align="center"><a href="https://mawadrezk.github.io/Earth-pro-/"><img src="preview.svg" alt="Earth Pro 3D preview" width="100%"></a></p>

## Overview
Earth Pro 3D is a lightweight, Google Earth Pro style tool for field and office work. Draw a line or a polygon and get its length and area right away, then export the result for use in other software. It was built by a survey and GIS engineer for everyday measuring tasks.

## Features
- 📏 **Measure** lengths and areas of what you draw (area also shown in feddan)
- ✏️ **Drawing tools** for lines, polygons and points (Mapbox GL Draw)
- ✍️ **Text annotations** on the map with size and color options, editable and deletable
- 🏙️ **3D buildings** and tilt view, plus flat 2D mode
- 🗺️ **Multiple basemaps**: satellite, Mapbox satellite, streets, dark and light
- 🔎 **Place search** (geocoder) and **my location**
- 📋 **Coordinates card** with copy button
- 💾 **Autosave** of drawings, texts, layer and view in the browser (localStorage)
- ⬇️ **Export** to TXT, KMZ and PDF
- 🌐 **Arabic / English** interface toggle
- 📱 Mobile friendly layout

## Tech stack
| Area | Tools |
|---|---|
| Languages | JavaScript, HTML5, CSS3 |
| Map | [Mapbox GL JS](https://docs.mapbox.com/mapbox-gl-js/) 3.0.1 |
| Drawing | Mapbox GL Draw 1.4.2 |
| Search | Mapbox GL Geocoder 5.0.0 |
| Spatial calculations | [Turf.js](https://turfjs.org/) 6 |
| Export | JSZip 3.10.1 (KMZ) |
| Hosting | GitHub Pages |

## Run locally
```bash
git clone https://github.com/mawadrezk/Earth-pro-.git
cd Earth-pro-
python -m http.server 8000
# open http://localhost:8000
```

## Project structure
```
├── index.html     # layout and controls
├── app.js         # map, drawing, measuring, export logic
├── style.css      # styles
└── profile.jpg    # author photo shown on the map
```

## Author
**Mohamed Kandil**, Survey and GIS Manager, Riyadh. Learning React and the ArcGIS Maps SDK.
[GitHub](https://github.com/mawadrezk) · [LinkedIn](https://www.linkedin.com/in/mohamed-awad-kandiel)
