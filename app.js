// =================================================================
// Earth Pro 3D | Eng: Mohamed Kandiel - GIS Engineer
// =================================================================
mapboxgl.accessToken = 'pk.eyJ1IjoibW9oYW1lZC1hd2FkMTk5MyIsImEiOiJjbXZ6M2c3aGIweTlnNGRzOTJ6bHJmM3gzIn0.h-9Y7ndziWGhMhoNmudXfw';
mapboxgl.setRTLTextPlugin('https://api.mapbox.com/mapbox-gl-js/plugins/mapbox-gl-rtl-text/v0.2.3/mapbox-gl-rtl-text.js', null, true);

const AUTHOR_NAME = 'Eng: Mohamed Kandiel';
const AUTHOR_TITLE = 'GIS Engineer';

// ---------- الصورة ثابتة - profile.jpg بس ----------
(function initFixedProfile() {
  const img = document.getElementById('profileImg');
  if (!img) return;
  try { localStorage.removeItem('earthProProfileImg'); } catch(e) {}
  img.onerror = function() {
    img.style.display = 'none';
    if (document.querySelector('.profile-fallback')) return;
    const div = document.createElement('div');
    div.className = 'profile-fallback';
    div.textContent = 'MK';
    img.parentNode.insertBefore(div, img);
  };
})();

// ---------- المتغيرات ----------
let currentLang = 'en';
let draw = null, geocoder = null, geolocate = null;
let is3D = false, currentLayerType = 'google', isSwitching = false;
let drawAdded = false;
let userLocation = null, userAccuracy = 0;
const FEDDAN = 4200;

let textMode = false;
let textAnnotations = [];
let pendingTextCoord = null;
let selectedTextSize = 20;
let selectedTextColor = '#FF0000';
let editingTextId = null;
const TEXT_STORAGE = 'earthProTexts_v1';

function saveTexts() { try { localStorage.setItem(TEXT_STORAGE, JSON.stringify(textAnnotations)); } catch(e) {} }
function loadTexts() { try { const s = localStorage.getItem(TEXT_STORAGE); if (!s) return; textAnnotations = JSON.parse(s) || []; } catch(e) { textAnnotations = []; } }

// ---------- ستايل الرسم ----------
const DRAW_STYLES = [
  { id: 'gl-draw-polygon-fill-inactive', type: 'fill', filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']], paint: { 'fill-color': '#FFFF00', 'fill-outline-color': '#FFFF00', 'fill-opacity': 0.35 } },
  { id: 'gl-draw-polygon-fill-active', type: 'fill', filter: ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']], paint: { 'fill-color': '#FFFF00', 'fill-outline-color': '#FFFF00', 'fill-opacity': 0.35 } },
  { id: 'gl-draw-polygon-fill-static', type: 'fill', filter: ['all', ['==', 'mode', 'static'], ['==', '$type', 'Polygon']], paint: { 'fill-color': '#FFFF00', 'fill-outline-color': '#FFFF00', 'fill-opacity': 0.35 } },
  { id: 'gl-draw-polygon-stroke-inactive', type: 'line', filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FF0000', 'line-width': 4 } },
  { id: 'gl-draw-polygon-stroke-active', type: 'line', filter: ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FF0000', 'line-width': 4, 'line-dasharray': [0.2, 2] } },
  { id: 'gl-draw-polygon-stroke-static', type: 'line', filter: ['all', ['==', 'mode', 'static'], ['==', '$type', 'Polygon']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FF0000', 'line-width': 4 } },
  { id: 'gl-draw-line-inactive', type: 'line', filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'LineString'], ['!=', 'mode', 'static']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FF0000', 'line-width': 5 } },
  { id: 'gl-draw-line-active', type: 'line', filter: ['all', ['==', '$type', 'LineString'], ['==', 'active', 'true']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FF0000', 'line-width': 5, 'line-dasharray': [0.2, 2] } },
  { id: 'gl-draw-line-static', type: 'line', filter: ['all', ['==', 'mode', 'static'], ['==', '$type', 'LineString']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FF0000', 'line-width': 5 } },
  { id: 'gl-draw-point-point-stroke-inactive', type: 'circle', filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Point'], ['==', 'meta', 'feature'], ['!=', 'mode', 'static']], paint: { 'circle-radius': 8, 'circle-opacity': 1, 'circle-color': '#FF0000', 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } },
  { id: 'gl-draw-point-inactive', type: 'circle', filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Point'], ['==', 'meta', 'feature'], ['!=', 'mode', 'static']], paint: { 'circle-radius': 8, 'circle-opacity': 1, 'circle-color': '#FF0000', 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } },
  { id: 'gl-draw-point-active', type: 'circle', filter: ['all', ['==', '$type', 'Point'], ['==', 'active', 'true']], paint: { 'circle-radius': 9, 'circle-opacity': 1, 'circle-color': '#FF0000', 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } },
  { id: 'gl-draw-point-static', type: 'circle', filter: ['all', ['==', 'mode', 'static'], ['==', '$type', 'Point']], paint: { 'circle-radius': 8, 'circle-opacity': 1, 'circle-color': '#FF0000', 'circle-stroke-width': 3, 'circle-stroke-color': '#FFFFFF' } },
  { id: 'gl-draw-polygon-and-line-vertex-inactive', type: 'circle', filter: ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point'], ['!=', 'mode', 'static']], paint: { 'circle-radius': 6, 'circle-color': '#FFFFFF', 'circle-stroke-width': 2, 'circle-stroke-color': '#FF0000' } },
  { id: 'gl-draw-polygon-and-line-vertex-active', type: 'circle', filter: ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point']], paint: { 'circle-radius': 8, 'circle-color': '#FFFFFF', 'circle-stroke-width': 2, 'circle-stroke-color': '#FF0000' } },
  { id: 'gl-draw-polygon-midpoint', type: 'circle', filter: ['all', ['==', '$type', 'Point'], ['==', 'meta', 'midpoint']], paint: { 'circle-radius': 5, 'circle-color': '#FFFF00', 'circle-stroke-width': 2, 'circle-stroke-color': '#FF0000' } }
];

function bringDrawToTop() {
  if (!map || !map.getStyle()) return;
  try {
    const drawLayers = ['gl-draw-polygon-fill-inactive','gl-draw-polygon-fill-active','gl-draw-polygon-fill-static','gl-draw-polygon-stroke-inactive','gl-draw-polygon-stroke-active','gl-draw-polygon-stroke-static','gl-draw-line-inactive','gl-draw-line-active','gl-draw-line-static','gl-draw-polygon-midpoint','gl-draw-polygon-and-line-vertex-inactive','gl-draw-polygon-and-line-vertex-active','gl-draw-point-inactive','gl-draw-point-active','gl-draw-point-static','gl-draw-point-point-stroke-inactive'];
    drawLayers.forEach(id => { if (map.getLayer(id)) map.moveLayer(id); });
    ['measure-labels','text-annotations','user-point'].forEach(id => { if (map.getLayer(id)) map.moveLayer(id); });
  } catch(e) {}
}

function renderTexts() {
  if (!map.getStyle()) return;
  if (map.getLayer('text-annotations')) map.removeLayer('text-annotations');
  if (map.getSource('text-annotations')) map.removeSource('text-annotations');
  if (textAnnotations.length === 0) return;
  const features = textAnnotations.map(t => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [t.lng, t.lat] }, properties: { id: t.id, text: t.text, size: t.size, color: t.color } }));
  map.addSource('text-annotations', { type: 'geojson', data: { type: 'FeatureCollection', features } });
  map.addLayer({ id: 'text-annotations', type: 'symbol', source: 'text-annotations', layout: { 'text-field': ['get','text'], 'text-size': ['get','size'], 'text-font': ['Open Sans Bold','Arial Unicode MS Bold'], 'text-anchor': 'center', 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': ['get','color'], 'text-halo-color': '#ffffff', 'text-halo-width': 2.5, 'text-halo-blur': 0.5 } });
}

function addTextAnnotation(text, lng, lat) {
  const id = Date.now().toString() + Math.random().toString(36).slice(2,6);
  textAnnotations.push({ id, text: text.trim(), lng, lat, size: selectedTextSize, color: selectedTextColor });
  saveTexts(); renderTexts();
}

// ---------- كارت الإحداثيات - دوال الفتح والقفل في مكان واحد ----------
function isLocationBoxOpen() {
  const box = document.getElementById('locationBox');
  if (!box) return false;
  return !box.classList.contains('hidden') && box.style.display !== 'none';
}
function openLocationBox() {
  const box = document.getElementById('locationBox');
  if (!box) return;
  box.classList.remove('hidden');
  box.style.display = 'block';
}
function closeLocationBox() {
  const box = document.getElementById('locationBox');
  if (!box) return;
  box.classList.add('hidden');
  box.style.display = 'none';
}

function toggleTextMode() {
  textMode = !textMode;
  const btn = document.getElementById('btnText');
  const bar = document.getElementById('textBar');
  const input = document.getElementById('textBarInput');
  if (btn) btn.classList.toggle('active', textMode);
  if (textMode) {
    if (draw) draw.changeMode('simple_select');
    map.getCanvas().style.cursor = 'crosshair';
    const lp = document.getElementById('layersPanel');
    if (lp) lp.classList.remove('open');
    if (bar) { bar.classList.remove('hidden'); bar.style.display = 'flex'; }
    if (input) input.focus();
  } else {
    map.getCanvas().style.cursor = '';
    if (bar) { bar.classList.add('hidden'); bar.style.display = 'none'; }
  }
}

function formatArea(area) {
  const feddan = area / FEDDAN; const isAr = currentLang === 'ar';
  if (area < 10) return isAr ? `${area.toFixed(1)} متر مربع` : `${area.toFixed(1)} sqm`;
  const areaStr = Math.round(area).toLocaleString('en-US');
  if (isAr) return `${areaStr} متر مربع (${feddan.toFixed(2)} فدان)`;
  return `${areaStr} sqm (${feddan.toFixed(2)} feddan)`;
}
function formatAreaShort(area) { const feddan = area / FEDDAN; return `${Math.round(area).toLocaleString('en-US')} م² - ${feddan.toFixed(2)} فدان`; }
function formatLength(lenKm) {
  const isAr = currentLang === 'ar';
  if (lenKm < 1) { const m = Math.round(lenKm * 1000); return isAr ? `${m} متر` : `${m} m`; }
  return isAr ? `${lenKm.toFixed(2)} كم` : `${lenKm.toFixed(2)} km`;
}

const STORAGE_KEY = 'earthProDraw_v1';
const STORAGE_LAYER = 'earthProLayer_v2';
const STORAGE_VIEW = 'earthProView_v1';
let saveTimer = null;
function saveDraw() {
  if (!draw) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(draw.getAll())); localStorage.setItem(STORAGE_LAYER, currentLayerType); localStorage.setItem(STORAGE_VIEW, JSON.stringify({ center: map.getCenter().toArray(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() })); } catch(e) {}
}
function saveDrawDebounced() { clearTimeout(saveTimer); saveTimer = setTimeout(saveDraw, 800); }
function loadDraw() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY); if (!saved) return false;
    const data = JSON.parse(saved); if (!data || !data.features || data.features.length === 0) return false;
    const valid = data.features.filter(f => { if (f.geometry.type === 'Polygon') return turf.area(f) > 1; if (f.geometry.type === 'LineString') return f.geometry.coordinates.length > 1; return true; });
    if (valid.length === 0) return false; draw.deleteAll(); draw.add({ type: 'FeatureCollection', features: valid }); return true;
  } catch(e) { return false; }
}
function clearSavedDraw() { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(STORAGE_LAYER); localStorage.removeItem(STORAGE_VIEW); }

function applyLang() {
  const isAr = currentLang === 'ar';
  document.documentElement.lang = currentLang; document.documentElement.dir = isAr ? 'rtl' : 'ltr'; document.body.dir = isAr ? 'rtl' : 'ltr';
  if (window.__i18nSet) window.__i18nSet(currentLang); document.querySelectorAll('[data-ar]').forEach(el => { el.textContent = isAr ? el.dataset.ar : el.dataset.en; });
  const langBtn = document.getElementById('langBtn'); if (langBtn) langBtn.textContent = isAr ? 'EN 🇺🇸' : 'عربي 🇪🇬';
  if (geocoder) geocoder.setLanguage(currentLang); updateMeasure(); updateLocationBox();
}
document.getElementById('langBtn').addEventListener('click', () => { currentLang = currentLang === 'ar' ? 'en' : 'ar'; applyLang(); });

const layersToggleBtn = document.getElementById('layersToggleBtn'); const layersPanel = document.getElementById('layersPanel');
if (layersToggleBtn && layersPanel) {
  layersToggleBtn.addEventListener('click', (e) => { e.stopPropagation(); layersPanel.classList.toggle('open'); });
  layersPanel.querySelectorAll('.layer-btn').forEach(btn => { btn.addEventListener('click', () => { if (window.innerWidth <= 768) layersPanel.classList.remove('open'); }); });
  document.getElementById('map').addEventListener('click', () => { if (window.innerWidth <= 768) layersPanel.classList.remove('open'); });
}

let savedLayer = 'google', savedView = null;
try { savedLayer = localStorage.getItem(STORAGE_LAYER) || 'google'; const v = localStorage.getItem(STORAGE_VIEW); if (v) savedView = JSON.parse(v); } catch(e) {}
currentLayerType = savedLayer;

const map = new mapboxgl.Map({
  container: 'map',
  style: 'mapbox://styles/mapbox/light-v11',
  center: savedView ? savedView.center : [31.2357, 30.0444],
  zoom: savedView ? savedView.zoom : 4,
  pitch: savedView ? savedView.pitch : 0,
  bearing: savedView ? savedView.bearing : 0,
  projection: 'globe',
  maxZoom: 20,
  touchZoomRotate: true,
  touchPitch: true,
  preserveDrawingBuffer: true,
  antialias: true
});

const LAYERS = { google: 'mapbox://styles/mapbox/light-v11', mapbox_sat: 'mapbox://styles/mapbox/satellite-streets-v12', streets: 'mapbox://styles/mapbox/streets-v12', dark: 'mapbox://styles/mapbox/dark-v11', light: 'mapbox://styles/mapbox/light-v11' };

function addGoogleLayer(withLabels) {
  if (map.getLayer('google-sat')) map.removeLayer('google-sat'); if (map.getSource('google-sat')) map.removeSource('google-sat');
  if (map.getLayer('google-labels')) map.removeLayer('google-labels'); if (map.getSource('google-labels')) map.removeSource('google-labels');
  map.addSource('google-sat', { type: 'raster', tiles: ['https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}','https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}'], tileSize: 256 });
  map.addLayer({ id: 'google-sat', type: 'raster', source: 'google-sat' });
  if (withLabels) { map.addSource('google-labels', { type: 'raster', tiles: ['https://mt1.google.com/vt/lyrs=h&x={x}&y={y}&z={z}'], tileSize: 256 }); map.addLayer({ id: 'google-labels', type: 'raster', source: 'google-labels' }); }
  bringDrawToTop();
}

function add3DBuildings() {
  if (map.getLayer('3d-buildings')) return; if (!map.getSource('composite')) return;
  map.addLayer({ id: '3d-buildings', source: 'composite', 'source-layer': 'building', filter: ['==','extrude','true'], type: 'fill-extrusion', minzoom: 14, paint: { 'fill-extrusion-color': '#aaa', 'fill-extrusion-height': ['get','height'], 'fill-extrusion-base': ['get','min_height'], 'fill-extrusion-opacity': 0.85 } });
  bringDrawToTop();
}
function addTerrain() {
  if (!map.getSource('mapbox-dem')) map.addSource('mapbox-dem', { type: 'raster-dem', tiles: ['https://api.mapbox.com/v4/mapbox.terrain-rgb/{z}/{x}/{y}.pngraw?access_token=' + mapboxgl.accessToken], tileSize: 512, maxzoom: 14 });
  map.setTerrain({ source: 'mapbox-dem', exaggeration: 1.2 });
}

function updateMeasure() {
  if (!draw) return; const data = draw.getAll(); const box = document.getElementById('measureBox'); const text = document.getElementById('measureText');
  const validFeatures = data.features.filter(f => { if (f.geometry.type === 'Polygon') return turf.area(f) > 1; if (f.geometry.type === 'LineString') return turf.length(f, {units:'kilometers'}) > 0.001; return true; });
  if (validFeatures.length === 0) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden'); const isAr = currentLang === 'ar'; let lines = [];
  validFeatures.forEach((f, i) => {
    if (f.geometry.type === 'LineString') { const len = turf.length(f, { units: 'kilometers' }); lines.push(isAr ? `خط ${i+1}: ${formatLength(len)}` : `Line ${i+1}: ${formatLength(len)}`); }
    if (f.geometry.type === 'Polygon') { const area = turf.area(f); lines.push(isAr ? `مساحة ${i+1}: ${formatArea(area)}` : `Area ${i+1}: ${formatArea(area)}`); }
    if (f.geometry.type === 'Point') { const c = f.geometry.coordinates; lines.push(isAr ? `نقطة ${i+1}: ${c[1].toFixed(5)}, ${c[0].toFixed(5)}` : `Point ${i+1}: ${c[1].toFixed(5)}, ${c[0].toFixed(5)}`); }
  });
  text.innerHTML = lines.join('<br>');
}

function updateMeasureLabels() {
  if (!draw || !map.getStyle()) return;
  if (map.getLayer('measure-labels')) map.removeLayer('measure-labels'); if (map.getSource('measure-labels')) map.removeSource('measure-labels');
  const data = draw.getAll(); const labelFeatures = [];
  data.features.forEach((f) => {
    let text = '', point = null;
    if (f.geometry.type === 'Polygon' && turf.area(f) > 1) { const area = turf.area(f); text = formatAreaShort(area); point = turf.center(f).geometry.coordinates; }
    if (f.geometry.type === 'LineString' && f.geometry.coordinates.length > 1) { const len = turf.length(f, { units: 'kilometers' }); text = formatLength(len); point = f.geometry.coordinates[Math.floor(f.geometry.coordinates.length/2)]; }
    if (text && point) labelFeatures.push({ type: 'Feature', geometry: { type: 'Point', coordinates: point }, properties: { label: text } });
  });
  if (labelFeatures.length === 0) return;
  map.addSource('measure-labels', { type: 'geojson', data: { type: 'FeatureCollection', features: labelFeatures } });
  map.addLayer({ id: 'measure-labels', type: 'symbol', source: 'measure-labels', layout: { 'text-field': ['get','label'], 'text-size': 17, 'text-offset': [0,-1.2], 'text-font': ['Open Sans Bold','Arial Unicode MS Bold'] }, paint: { 'text-color': '#FFFF00', 'text-halo-color': '#000000', 'text-halo-width': 4 } });
}

function refreshMeasure() { updateMeasure(); updateMeasureLabels(); saveDrawDebounced(); }

function updateLocationBox() {
  const box = document.getElementById('locationBox'); const txt = document.getElementById('locationText');
  if (!box || !txt) return;
  if (!userLocation) { closeLocationBox(); return; }
  const isAr = currentLang === 'ar';
  const lng = userLocation[0].toFixed(6); const lat = userLocation[1].toFixed(6);
  const googleLink = `https://www.google.com/maps?q=${lat},${lng}`;
  txt.innerHTML = isAr ? `خط العرض: ${lat}<br>خط الطول: ${lng}<br>دقة الـ GPS: ${Math.round(userAccuracy)} متر<br><a href="${googleLink}" target="_blank" style="color:#60a5fa;">افتح في Google Maps ↗</a>` : `Lat: ${lat}<br>Lng: ${lng}<br>Accuracy: ${Math.round(userAccuracy)} m<br><a href="${googleLink}" target="_blank" style="color:#60a5fa;">Open in Google Maps ↗</a>`;
  // متفتحش لوحدها لو المستخدم قفلها بإيده - الفتح بس من زرار مكاني
}

function setupLocation() {
  geolocate = new mapboxgl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showUserHeading: true, showAccuracyCircle: true });
  map.addControl(geolocate);
  geolocate.on('geolocate', (e) => {
    userLocation = [e.coords.longitude, e.coords.latitude]; userAccuracy = e.coords.accuracy; updateLocationBox(); openLocationBox();
    map.flyTo({ center: userLocation, zoom: 16, pitch: is3D ? 60 : 0, duration: 1500 });
    if (map.getSource('user-point')) { map.getSource('user-point').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: userLocation }, properties: {} }] }); }
    else { map.addSource('user-point', { type: 'geojson', data: { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: userLocation }, properties: {} }] } }); map.addLayer({ id: 'user-point', type: 'circle', source: 'user-point', paint: { 'circle-radius': 9, 'circle-color': '#2563eb', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } }); }
    bringDrawToTop();
  });
  geolocate.on('error', () => { alert(currentLang === 'ar' ? 'اسمح للمتصفح يوصل لمكانك 📍' : 'Please allow location access 📍'); });

  // زرار مكاني - واحد بس هنا، Toggle: لو مفتوح اقفله، لو مقفول افتحه وجيب المكان
  const locateBtn = document.getElementById('locateBtn');
  if (locateBtn) {
    locateBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isLocationBoxOpen()) { closeLocationBox(); return; }
      if (geolocate) geolocate.trigger();
      else openLocationBox();
    });
  }

  // زرار X جوه الكارت - واحد بس هنا
  const closeBtn = document.getElementById('closeLocBtn');
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeLocationBox(); });
  }

  const copyBtn = document.getElementById('copyLocBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', (e) => { e.stopPropagation(); if (!userLocation) return; const str = `${userLocation[1].toFixed(6)}, ${userLocation[0].toFixed(6)}`; navigator.clipboard.writeText(str).then(() => { alert(currentLang === 'ar' ? 'اتنسخ ✅: ' + str : 'Copied ✅: ' + str); }); });
  }
}

function switchLayer(btn) {
  if (isSwitching) return; isSwitching = true;
  document.querySelectorAll('.layer-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active');
  const type = btn.dataset.type; const styleUrl = LAYERS[type]; const savedData = draw ? draw.getAll() : null; const was3D = is3D; currentLayerType = type;
  function afterStyleLoad() {
    setTimeout(() => {
      if (currentLayerType === 'google') { addGoogleLayer(true); if (was3D) { is3D = false; document.getElementById('btn3D').classList.remove('active'); document.getElementById('btn2D').classList.add('active'); map.easeTo({ pitch: 0, bearing: 0, duration: 800 }); } }
      else { if (was3D) { add3DBuildings(); addTerrain(); map.easeTo({ pitch: 60, duration: 800 }); } }
      if (draw && savedData && savedData.features.length > 0) { try { const valid = savedData.features.filter(f => { if (f.geometry.type === 'Polygon') return turf.area(f) > 1; if (f.geometry.type === 'LineString') return f.geometry.coordinates.length > 1; return true; }); if (valid.length > 0) { draw.deleteAll(); draw.add({ type: 'FeatureCollection', features: valid }); } } catch(e) {} }
      if (userLocation && !map.getSource('user-point')) { map.addSource('user-point', { type: 'geojson', data: { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: userLocation }, properties: {} }] } }); map.addLayer({ id: 'user-point', type: 'circle', source: 'user-point', paint: { 'circle-radius': 9, 'circle-color': '#2563eb', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } }); }
      renderTexts(); isSwitching = false; refreshMeasure(); saveDraw(); bringDrawToTop();
    }, 400);
  }
  map.setStyle(styleUrl); map.once('style.load', afterStyleLoad);
}

function enable3D() {
  is3D = true; document.getElementById('btn3D').classList.add('active'); document.getElementById('btn2D').classList.remove('active');
  if (currentLayerType === 'google') { const streetsBtn = document.querySelector('[data-type="streets"]'); if (streetsBtn) switchLayer(streetsBtn); setTimeout(() => { add3DBuildings(); addTerrain(); map.easeTo({ pitch: 60, duration: 1000 }); }, 1100); return; }
  add3DBuildings(); addTerrain(); map.easeTo({ pitch: 60, duration: 1000 });
}
function enable2D() { is3D = false; document.getElementById('btn2D').classList.add('active'); document.getElementById('btn3D').classList.remove('active'); if (map.getLayer('3d-buildings')) map.removeLayer('3d-buildings'); map.setTerrain(null); map.easeTo({ pitch: 0, bearing: 0, duration: 1000 }); }

function exportTXT() {
  const data = draw.getAll(); const isAr = currentLang === 'ar';
  if (data.features.length === 0 && !userLocation && textAnnotations.length === 0) { alert(isAr ? 'ارسم حاجة الأول' : 'Draw first'); return; }
  let txt = ''; txt += '========================================\n'; txt += isAr ? `تقرير Earth Pro 3D\n` : `Earth Pro 3D Report\n`; txt += isAr ? `إعداد: ${AUTHOR_NAME}\n` : `Prepared by: ${AUTHOR_NAME}\n`; txt += isAr ? `التخصص: ${AUTHOR_TITLE}\n` : `Title: ${AUTHOR_TITLE}\n`; txt += isAr ? `التاريخ: ${new Date().toLocaleString('ar-EG')}\n` : `Date: ${new Date().toLocaleString()}\n`; txt += '========================================\n\n';
  if (userLocation) { txt += isAr ? `📍 مكاني:\n` : `📍 My Location:\n`; txt += isAr ? `خط العرض: ${userLocation[1].toFixed(6)}\n` : `Lat: ${userLocation[1].toFixed(6)}\n`; txt += isAr ? `خط الطول: ${userLocation[0].toFixed(6)}\n` : `Lng: ${userLocation[0].toFixed(6)}\n`; txt += `Google Maps: https://www.google.com/maps?q=${userLocation[1].toFixed(6)},${userLocation[0].toFixed(6)}\n\n`; }
  if (textAnnotations.length > 0) { txt += isAr ? `✍️ الكتابات (${textAnnotations.length}):\n` : `✍️ Texts (${textAnnotations.length}):\n`; textAnnotations.forEach((t, i) => { txt += `  ${i+1}. "${t.text}" - ${t.lat.toFixed(6)}, ${t.lng.toFixed(6)}\n`; }); txt += '\n'; }
  txt += isAr ? `عدد الأشكال: ${data.features.length}\n` : `Total: ${data.features.length}\n`; txt += '----------------------------------------\n\n';
  data.features.forEach((f, i) => {
    const typeName = f.geometry.type === 'Point' ? (isAr ? 'نقطة' : 'Point') : f.geometry.type === 'LineString' ? (isAr ? 'خط' : 'Line') : (isAr ? 'مساحة' : 'Polygon');
    txt += `${i+1}. ${typeName} ${i+1}\n`;
    if (f.geometry.type === 'Point') { const c = f.geometry.coordinates; txt += isAr ? `   الإحداثيات: ${c[1].toFixed(6)}, ${c[0].toFixed(6)}\n` : `   Coordinates: ${c[1].toFixed(6)}, ${c[0].toFixed(6)}\n`; }
    if (f.geometry.type === 'LineString') { const len = turf.length(f, { units: 'kilometers' }); const lenM = Math.round(len * 1000); txt += isAr ? `   الطول: ${lenM.toLocaleString('en-US')} متر (${len.toFixed(2)} كم)\n` : `   Length: ${lenM.toLocaleString('en-US')} m (${len.toFixed(2)} km)\n`; }
    if (f.geometry.type === 'Polygon') { const area = turf.area(f); const feddan = area / FEDDAN; txt += isAr ? `   المساحة: ${Math.round(area).toLocaleString('en-US')} متر مربع\n` : `   Area: ${Math.round(area).toLocaleString('en-US')} sqm\n`; txt += isAr ? `   المساحة بالفدان: ${feddan.toFixed(2)} فدان\n` : `   Area in Feddan: ${feddan.toFixed(2)} feddan\n`; txt += isAr ? `   المساحة بالقيراط: ${(feddan * 24).toFixed(2)} قيراط\n` : `   Area in Qirat: ${(feddan * 24).toFixed(2)} qirat\n`; const perim = turf.length(turf.polygonToLine(f), { units: 'kilometers' }); txt += isAr ? `   المحيط: ${Math.round(perim * 1000).toLocaleString('en-US')} متر\n` : `   Perimeter: ${Math.round(perim * 1000).toLocaleString('en-US')} m\n`; }
    if (f.geometry.type === 'Polygon') { txt += isAr ? `   الإحداثيات:\n` : `   Coordinates:\n`; f.geometry.coordinates[0].forEach((c, idx) => { txt += `     ${idx+1}. ${c[1].toFixed(6)}, ${c[0].toFixed(6)}\n`; }); }
    if (f.geometry.type === 'LineString') { txt += isAr ? `   الإحداثيات:\n` : `   Coordinates:\n`; f.geometry.coordinates.forEach((c, idx) => { txt += `     ${idx+1}. ${c[1].toFixed(6)}, ${c[0].toFixed(6)}\n`; }); }
    txt += '\n';
  });
  txt += '----------------------------------------\n'; txt += isAr ? `تم إنشاء التقرير من Earth Pro 3D | ${AUTHOR_NAME}\n` : `Generated by Earth Pro 3D | ${AUTHOR_NAME}\n`;
  const blob = new Blob(['\uFEFF' + txt], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'earth-pro-report.txt'; a.click();
  alert(isAr ? `تم تصدير TXT ✅` : `TXT Exported ✅`);
}

async function exportKMZ() {
  const data = draw.getAll(); const isAr = currentLang === 'ar';
  if (data.features.length === 0 && !userLocation && textAnnotations.length === 0) { alert(isAr ? 'ارسم حاجة الأول' : 'Draw first'); return; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  let kml = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Earth Pro 3D - ${AUTHOR_NAME}</name><description>Prepared by ${AUTHOR_NAME} - ${AUTHOR_TITLE}</description>\n`;
  kml += `<Style id="pointStyle"><IconStyle><color>ff0000ff</color><scale>1.2</scale></IconStyle></Style><Style id="lineStyle"><LineStyle><color>ff0000ff</color><width>4</width></LineStyle></Style><Style id="polyStyle"><LineStyle><color>ff0000ff</color><width>3</width></LineStyle><PolyStyle><color>550000ff</color></PolyStyle></Style>\n`;
  if (userLocation) { kml += `<Placemark><name>${isAr ? 'مكاني' : 'My Location'}</name><description>${userLocation[1].toFixed(6)}, ${userLocation[0].toFixed(6)}</description><styleUrl>#pointStyle</styleUrl><Point><coordinates>${userLocation[0]},${userLocation[1]},0</coordinates></Point></Placemark>\n`; }
  textAnnotations.forEach(t => { kml += `<Placemark><name>${esc(t.text)}</name><description>${esc(t.text)}</description><styleUrl>#pointStyle</styleUrl><Point><coordinates>${t.lng},${t.lat},0</coordinates></Point></Placemark>\n`; });
  data.features.forEach((f, i) => {
    const typeName = f.geometry.type === 'Point' ? (isAr ? 'نقطة' : 'Point') : f.geometry.type === 'LineString' ? (isAr ? 'خط' : 'Line') : (isAr ? 'مساحة' : 'Polygon');
    const name = esc(`${typeName} ${i + 1}`); let desc = '';
    if (f.geometry.type === 'LineString') { const len = turf.length(f, { units: 'kilometers' }); desc = isAr ? `الطول: ${Math.round(len*1000).toLocaleString('en-US')} متر (${len.toFixed(2)} كم)` : `Length: ${Math.round(len*1000).toLocaleString('en-US')} m (${len.toFixed(2)} km)`; }
    if (f.geometry.type === 'Polygon') { const area = turf.area(f); const feddan = area / FEDDAN; desc = isAr ? `المساحة: ${Math.round(area).toLocaleString('en-US')} متر مربع - ${feddan.toFixed(2)} فدان` : `Area: ${Math.round(area).toLocaleString('en-US')} sqm - ${feddan.toFixed(2)} feddan`; }
    if (f.geometry.type === 'Point') { const c = f.geometry.coordinates; desc = `${c[1].toFixed(5)}, ${c[0].toFixed(5)}`; }
    if (f.geometry.type === 'Point') { const c = f.geometry.coordinates; kml += `<Placemark><name>${name}</name><description>${esc(desc)}</description><styleUrl>#pointStyle</styleUrl><Point><coordinates>${c[0]},${c[1]},0</coordinates></Point></Placemark>\n`; }
    if (f.geometry.type === 'LineString') { const coords = f.geometry.coordinates.map(c => `${c[0]},${c[1]},0`).join(' '); kml += `<Placemark><name>${name}</name><description>${esc(desc)}</description><styleUrl>#lineStyle</styleUrl><LineString><tessellate>1</tessellate><coordinates>${coords}</coordinates></LineString></Placemark>\n`; }
    if (f.geometry.type === 'Polygon') { f.geometry.coordinates.forEach((ring, idx) => { if (idx === 0) { const coords = ring.map(c => `${c[0]},${c[1]},0`).join(' '); kml += `<Placemark><name>${name}</name><description>${esc(desc)}</description><styleUrl>#polyStyle</styleUrl><Polygon><outerBoundaryIs><LinearRing><coordinates>${coords}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>\n`; } }); }
  });
  kml += `</Document></kml>`;
  const zip = new JSZip(); zip.file('doc.kml', kml);
  const blob = await zip.generateAsync({ type: 'blob' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'earth-pro-3d-export.kmz'; a.click();
  alert(isAr ? `تم تصدير KMZ ✅` : `KMZ Exported ✅`);
}

function exportPDF() {
  const data = draw.getAll();
  const isAr = currentLang === 'ar';
  if (data.features.length === 0 && !userLocation && textAnnotations.length === 0) { alert(isAr ? 'ارسم حاجة الأول' : 'Draw first'); return; }
  let mapImg = '';
  try { mapImg = map.getCanvas().toDataURL('image/png'); } catch(e) { mapImg = ''; }
  const dateStr = new Date().toLocaleString('ar-EG', { dateStyle: 'full', timeStyle: 'short' });
  let rowsHtml = ''; let totalArea = 0; let totalFeddan = 0;
  data.features.forEach((f, i) => {
    const typeName = f.geometry.type === 'Point' ? (isAr ? 'نقطة' : 'Point') : f.geometry.type === 'LineString' ? (isAr ? 'خط' : 'Line') : (isAr ? 'مساحة' : 'Polygon');
    let areaHtml = '-'; let extraHtml = '-';
    if (f.geometry.type === 'LineString') { const len = turf.length(f, { units: 'kilometers' }); areaHtml = `${Math.round(len * 1000).toLocaleString('en-US')} متر`; extraHtml = `${len.toFixed(2)} كم`; }
    if (f.geometry.type === 'Polygon') { const area = turf.area(f); const feddan = area / FEDDAN; totalArea += area; totalFeddan += feddan; const perim = turf.length(turf.polygonToLine(f), { units: 'kilometers' }); areaHtml = `${Math.round(area).toLocaleString('en-US')} م²`; extraHtml = `${feddan.toFixed(2)} فدان - ${(feddan * 24).toFixed(2)} قيراط - محيط ${Math.round(perim * 1000)} م`; }
    if (f.geometry.type === 'Point') { const c = f.geometry.coordinates; areaHtml = `${c[1].toFixed(5)}, ${c[0].toFixed(5)}`; extraHtml = 'نقطة'; }
    rowsHtml += `<tr><td>${i + 1}</td><td>${typeName} ${i + 1}</td><td style="font-weight:bold">${areaHtml}</td><td>${extraHtml}</td></tr>`;
  });
  let textsHtml = '';
  if (textAnnotations.length > 0) {
    textsHtml = `<h3>✍️ الكتابات على الخريطة</h3><table><thead><tr><th>#</th><th>النص</th><th>الإحداثيات</th></tr></thead><tbody>`;
    textAnnotations.forEach((t, i) => { textsHtml += `<tr><td>${i + 1}</td><td style="font-weight:bold">${t.text}</td><td>${t.lat.toFixed(5)}, ${t.lng.toFixed(5)}</td></tr>`; });
    textsHtml += `</tbody></table>`;
  }
  let locHtml = '';
  if (userLocation) { locHtml = `<div class="loc-box"><b>📍 مكانك الحالي:</b> ${userLocation[1].toFixed(6)}, ${userLocation[0].toFixed(6)}<br><a href="https://www.google.com/maps?q=${userLocation[1].toFixed(6)},${userLocation[0].toFixed(6)}">فتح في Google Maps ↗</a></div>`; }
  const currentProfileSrc = document.getElementById('profileImg') ? document.getElementById('profileImg').src : 'profile.jpg';
  let profileImgHtml = `<img src="${currentProfileSrc}" class="pdf-profile-img" onerror="this.style.display='none'">`;
  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>تقرير - Eng: Mohamed Kandiel</title><style>*{font-family:'Segoe UI',Tahoma,sans-serif;box-sizing:border-box}body{padding:24px;color:#111}.header{display:flex;align-items:center;gap:14px;border-bottom:3px solid #111;padding-bottom:14px;margin-bottom:16px}.pdf-profile-img{width:64px;height:64px;border-radius:50%;object-fit:cover;border:3px solid #2563eb}.header-info h1{margin:0;font-size:22px}.header-info p{margin:4px 0 0;color:#555;font-size:13px}.map-img{width:100%;border-radius:12px;border:1px solid #ddd;margin:12px 0;max-height:420px;object-fit:cover}.summary{display:flex;gap:12px;margin:14px 0}.summary-card{flex:1;background:#f8f8f8;border-radius:12px;padding:14px;text-align:center}.summary-card b{font-size:20px;display:block}.summary-card span{font-size:13px;color:#555}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #ddd;padding:10px;text-align:right;font-size:14px}th{background:#111;color:white}tr:nth-child(even){background:#f9f9f9}h3{margin-top:22px}.loc-box{background:#111;color:white;padding:12px 16px;border-radius:12px;margin:12px 0;font-size:14px;line-height:1.8}.loc-box a{color:#60a5fa}.footer{margin-top:24px;padding-top:12px;border-top:1px solid #ddd;text-align:center;font-size:12px;color:#777}.print-btn{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#2563eb;color:white;border:none;padding:14px 28px;border-radius:12px;font-weight:bold;font-size:16px;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,0.3);z-index:999}@media print{.print-btn{display:none}body{padding:0}}</style></head><body><div class="header">${profileImgHtml}<div class="header-info"><h1>تقرير Earth Pro 3D 🌍</h1><p>إعداد: <b>Eng: Mohamed Kandiel</b> - GIS Engineer</p><p>${dateStr}</p></div></div>${mapImg ? `<img src="${mapImg}" class="map-img">` : ''}<div class="summary"><div class="summary-card"><b>${data.features.length}</b><span>عدد الأشكال</span></div><div class="summary-card"><b>${Math.round(totalArea).toLocaleString('en-US')} م²</b><span>إجمالي المساحة بالمتر</span></div><div class="summary-card"><b>${totalFeddan.toFixed(2)} فدان</b><span>إجمالي المساحة بالفدان</span></div><div class="summary-card"><b>${textAnnotations.length}</b><span>عدد الكتابات</span></div></div>${locHtml}<h3>📐 تفاصيل الرسم</h3><table><thead><tr><th>#</th><th>النوع</th><th>المساحة / الطول</th><th>التفاصيل</th></tr></thead><tbody>${rowsHtml}</tbody></table>${textsHtml}<div class="footer">تم إنشاء التقرير من Earth Pro 3D | Eng: Mohamed Kandiel - GIS Engineer<br>${new Date().toLocaleString('ar-EG')}</div><button class="print-btn" onclick="window.print()">🖨️ طباعة / حفظ PDF</button></body></html>`;
  const win = window.open('', '_blank');
  if (!win) { alert('اسمح للمتصفح يفتح نوافذ منبثقة Popup'); return; }
  win.document.write(html); win.document.close();
  setTimeout(() => { try { win.focus(); } catch(e) {} }, 500);
}

map.on('load', () => {
  if (currentLayerType !== 'google') { document.querySelectorAll('.layer-btn').forEach(b => b.classList.toggle('active', b.dataset.type === currentLayerType)); }
  if (currentLayerType === 'google') addGoogleLayer(true);
  draw = new MapboxDraw({ displayControlsDefault: false, controls: { point: true, line_string: true, polygon: true, trash: true }, defaultMode: 'simple_select', styles: DRAW_STYLES });
  if (!drawAdded) { map.addControl(draw, 'top-left'); drawAdded = true; }
  setTimeout(() => { loadDraw(); loadTexts(); renderTexts(); refreshMeasure(); bringDrawToTop(); }, 500);
  geocoder = new MapboxGeocoder({ accessToken: mapboxgl.accessToken, mapboxgl: mapboxgl, placeholder: 'ابحث عن أي مكان...', language: currentLang, marker: false });
  document.getElementById('geocoder').appendChild(geocoder.onAdd(map));
  geocoder.on('result', (e) => { map.flyTo({ center: e.result.center, zoom: is3D ? 16 : 14, pitch: is3D ? 60 : 0, duration: 2000 }); });
  setupLocation();
  document.querySelectorAll('.layer-btn').forEach(btn => { btn.addEventListener('click', () => switchLayer(btn)); });
  document.getElementById('btn3D').addEventListener('click', enable3D);
  document.getElementById('btn2D').addEventListener('click', enable2D);
  document.getElementById('btnTilt').addEventListener('click', () => { map.easeTo({ bearing: map.getBearing() + 45, pitch: 60, duration: 800 }); });
  document.getElementById('btnText').addEventListener('click', toggleTextMode);

  document.getElementById('textBarSave').addEventListener('click', () => {
    const input = document.getElementById('textBarInput');
    const txt = input.value.trim();
    if (!txt) { alert('اكتب حاجة الأول ✍️'); return; }
    const center = pendingTextCoord || map.getCenter();
    addTextAnnotation(txt, center.lng, center.lat);
    input.value = '';
    pendingTextCoord = null;
    toggleTextMode();
  });
  document.getElementById('textBarCancel').addEventListener('click', () => {
    document.getElementById('textBarInput').value = '';
    pendingTextCoord = null;
    toggleTextMode();
  });

  map.on('click', (e) => {
    if (!textMode) {
      const feats = map.queryRenderedFeatures(e.point, { layers: ['text-annotations'] });
      if (feats.length > 0) {
        const id = feats[0].properties.id; const t = textAnnotations.find(x => x.id === id);
        if (t) { editingTextId = id; document.getElementById('editTextPreview').textContent = t.text; document.getElementById('editTextInput').value = t.text; document.getElementById('editTextModal').classList.remove('hidden'); }
      }
      return;
    }
    pendingTextCoord = e.lngLat;
    const input = document.getElementById('textBarInput');
    if (input) input.focus();
  });
  document.querySelectorAll('.size-btn').forEach(b => { b.addEventListener('click', () => { document.querySelectorAll('.size-btn').forEach(x => x.classList.remove('active')); b.classList.add('active'); selectedTextSize = parseInt(b.dataset.size); }); });
  document.querySelectorAll('.color-btn').forEach(b => { b.addEventListener('click', () => { document.querySelectorAll('.color-btn').forEach(x => x.classList.remove('active')); b.classList.add('active'); selectedTextColor = b.dataset.color; }); });
  document.getElementById('saveTextBtn').addEventListener('click', () => {
    const txt = document.getElementById('textInput').value.trim(); if (!txt) { alert('اكتب حاجة الأول ✍️'); return; } if (!pendingTextCoord) return;
    addTextAnnotation(txt, pendingTextCoord.lng, pendingTextCoord.lat); document.getElementById('textModal').classList.add('hidden'); pendingTextCoord = null;
  });
  document.getElementById('textInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.getElementById('saveTextBtn').click(); });
  document.getElementById('cancelTextBtn').addEventListener('click', () => { document.getElementById('textModal').classList.add('hidden'); pendingTextCoord = null; });
  document.getElementById('updateTextBtn').addEventListener('click', () => {
    const newTxt = document.getElementById('editTextInput').value.trim(); if (!newTxt) return;
    const t = textAnnotations.find(x => x.id === editingTextId); if (t) { t.text = newTxt; saveTexts(); renderTexts(); }
    document.getElementById('editTextModal').classList.add('hidden');
  });
  document.getElementById('deleteTextBtn').addEventListener('click', () => {
    if (confirm('تمسح الكتابة دي؟')) { textAnnotations = textAnnotations.filter(x => x.id !== editingTextId); saveTexts(); renderTexts(); document.getElementById('editTextModal').classList.add('hidden'); }
  });
  document.getElementById('closeEditTextBtn').addEventListener('click', () => { document.getElementById('editTextModal').classList.add('hidden'); });
  map.on('draw.create', refreshMeasure); map.on('draw.update', refreshMeasure); map.on('draw.delete', refreshMeasure); map.on('draw.selectionchange', refreshMeasure); map.on('moveend', saveDrawDebounced);
  document.getElementById('clearBtn').addEventListener('click', () => {
    if (confirm(currentLang === 'ar' ? 'تمسح كل الرسم والكتابة؟' : 'Clear all?')) { draw.deleteAll(); textAnnotations = []; saveTexts(); renderTexts(); clearSavedDraw(); localStorage.removeItem(TEXT_STORAGE); refreshMeasure(); }
  });
  document.getElementById('exportTxtBtn').addEventListener('click', exportTXT);
  document.getElementById('exportKmZBtn').addEventListener('click', exportKMZ);
  document.getElementById('exportPdfBtn').addEventListener('click', exportPDF);
  applyLang();
});
