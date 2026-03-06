const KEY = "uav_mission_v1";

function loadMission(){
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}

const mission = loadMission();

const map = L.map("map", { zoomControl: true });
const badge = document.getElementById("badge");

L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  { maxZoom: 19, attribution: "Tiles © Esri" }
).addTo(map);

let poly = null;
let markers = [];
let showMarkers = true;

function setMeta(m){
  document.getElementById("metaCreated").textContent = m ? new Date(m.createdAt).toLocaleString() : "—";
  document.getElementById("metaN").textContent = m ? String(m.N) : "—";
  document.getElementById("metaWind").textContent = m ? `${m.windScenario} (wx=${m.wind.wx.toFixed(2)}, wy=${m.wind.wy.toFixed(2)})` : "—";
}

function drawMission(m){
  if(!m){
    map.setView([43.2496, 76.8746], 13);
    badge.textContent = "Нет миссии: сгенерируй на Главной";
    setMeta(null);
    return;
  }

  setMeta(m);

  const latlngs = m.path.map(p => [p.lat, p.lng]);

  if(poly) poly.remove();
  poly = L.polyline(latlngs, { weight: 4, opacity: 0.9 }).addTo(map);

  markers.forEach(x => x.remove());
  markers = [];

  const start = L.marker(latlngs[0]).addTo(map).bindPopup("Старт");
  const end = L.marker(latlngs[latlngs.length-1]).addTo(map).bindPopup("Финиш");
  markers.push(start, end);

  for(let i=0; i<latlngs.length; i+=25){
    const mk = L.circleMarker(latlngs[i], { radius: 4, opacity: 0.9, fillOpacity: 0.7 });
    mk.addTo(map);
    mk.bindTooltip(`t=${m.path[i].t}s`);
    markers.push(mk);
  }

  badge.textContent = `Траектория: ${m.N} точек • dt=${m.dt}s`;
  map.fitBounds(poly.getBounds(), { padding: [20, 20] });
}

drawMission(mission);

document.getElementById("btnCenter").addEventListener("click", () => {
  if(poly) map.fitBounds(poly.getBounds(), { padding: [20,20] });
});

document.getElementById("btnToggle").addEventListener("click", () => {
  showMarkers = !showMarkers;
  markers.forEach(mk => showMarkers ? mk.addTo(map) : mk.remove());
});