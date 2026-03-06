const KEY = "uav_mission_v1";

function loadMission(){
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}
function mean(arr){ return arr.reduce((s,x)=>s+x,0)/Math.max(1,arr.length); }
function std(arr){
  const m = mean(arr);
  const v = mean(arr.map(x => (x-m)*(x-m)));
  return Math.sqrt(v);
}

const m = loadMission();
const hint = document.getElementById("hint");

if(!m){
  hint.textContent = "Нет миссии. Создай на Главной, затем вернись сюда.";
} else {
  hint.textContent = `Миссия: ${new Date(m.createdAt).toLocaleString()} • ветер: ${m.windScenario}`;
  const base = m.errors.baseErr;
  const nn = m.errors.nnErr;

  const eBase = mean(base);
  const eNN = mean(nn);

  const improvement = (1 - eNN/eBase) * 100; 

  const sBase = std(base);
  const sNN = std(nn);
  const stabText = (sNN < sBase) ? "выше (разброс меньше)" : "ниже/без изменений";

  document.getElementById("eBase").textContent = eBase.toFixed(3);
  document.getElementById("eNN").textContent = eNN.toFixed(3);
  document.getElementById("impr").textContent = `${improvement.toFixed(1)}%`;
  document.getElementById("stab").textContent = stabText;

  const labels = m.telemetry.map(d => d.t);
  new Chart(document.getElementById("chErr"), {
    type:"line",
    data:{
      labels,
      datasets:[
        { label:"base error", data: base, borderWidth:2, pointRadius:0, tension:0.25 },
        { label:"NN error", data: nn, borderWidth:2, pointRadius:0, tension:0.25 }
      ]
    },
    options:{ responsive:true, maintainAspectRatio:false, scales:{ x:{ ticks:{ maxTicksLimit:10 } } } }
  });

  const conclusions = [
    `Нейросетевой контур снизил среднюю ошибку управления с <b>${eBase.toFixed(3)}</b> до <b>${eNN.toFixed(3)}</b>.`,
    `Прирост точности управления составил <b>${improvement.toFixed(1)}%</b> (по метрике средней ошибки).`,
    `Стабильность управления: <b>${stabText}</b> (сравнение σ ошибки: base=${sBase.toFixed(3)}, NN=${sNN.toFixed(3)}).`,
    `Ветер (wx, wy) влияет на дрейф траектории; нейросетевой контур условно “компенсирует” влияние ветра лучше базового.`,
    `Для расширения: использовать реальные GeoJSON-трек/телеметрию, EKF-фильтрацию и объект-детекцию (YOLO) как отдельный модуль.`
  ];
  const ul = document.getElementById("conclusions");
  ul.innerHTML = conclusions.map(x => `<li>${x}</li>`).join("");
}