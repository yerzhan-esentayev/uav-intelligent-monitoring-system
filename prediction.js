const KEY = "uav_mission_v1";
let chDx=null, chDy=null;

function loadMission(){
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}
function meanAbsErr(a,b){
  let s=0; for(let i=0;i<a.length;i++) s += Math.abs(a[i]-b[i]);
  return s/Math.max(1,a.length);
}

function buildLSTMModel(k){
  const model = tf.sequential();
  model.add(tf.layers.lstm({ units: 20, inputShape: [k, 2] }));
  model.add(tf.layers.dense({ units: 2 }));
  model.compile({ optimizer: tf.train.adam(0.01), loss: "meanSquaredError" });
  return model;
}

function makeWindows(dx, dy, k){
  const X = [];
  const Y = [];
  for(let i=k; i<dx.length; i++){
    const win = [];
    for(let j=i-k; j<i; j++){
      win.push([dx[j], dy[j]]);
    }
    X.push(win);
    Y.push([dx[i], dy[i]]);
  }
  return { X, Y };
}

function ensureCharts(){
  const ctx1 = document.getElementById("chDx");
  const ctx2 = document.getElementById("chDy");
  chDx = new Chart(ctx1, {
    type:"line",
    data:{ labels:[], datasets:[
      { label:"true dx", data:[], borderWidth:2, pointRadius:0, tension:0.25 },
      { label:"pred dx", data:[], borderWidth:2, pointRadius:0, tension:0.25 }
    ]},
    options:{ responsive:true, maintainAspectRatio:false, scales:{ x:{ ticks:{ maxTicksLimit:10 } } } }
  });
  chDy = new Chart(ctx2, {
    type:"line",
    data:{ labels:[], datasets:[
      { label:"true dy", data:[], borderWidth:2, pointRadius:0, tension:0.25 },
      { label:"pred dy", data:[], borderWidth:2, pointRadius:0, tension:0.25 }
    ]},
    options:{ responsive:true, maintainAspectRatio:false, scales:{ x:{ ticks:{ maxTicksLimit:10 } } } }
  });
}

async function run(){
  const m = loadMission();
  if(!m){
    document.getElementById("mae").textContent = "Нет миссии (сгенерируй на Главной)";
    return;
  }

  const k = Math.max(5, Math.min(30, parseInt(document.getElementById("kWindow").value || "12",10)));

  const scale = 1e5;
  const dx = [];
  const dy = [];
  for(let i=1;i<m.path.length;i++){
    dx.push((m.path[i].lng - m.path[i-1].lng)*scale);
    dy.push((m.path[i].lat - m.path[i-1].lat)*scale);
  }

  const { X, Y } = makeWindows(dx, dy, k);

  const split = Math.floor(X.length*0.8);
  const Xtr = tf.tensor3d(X.slice(0,split));
  const Ytr = tf.tensor2d(Y.slice(0,split));
  const Xte = tf.tensor3d(X.slice(split));
  const Yte = tf.tensor2d(Y.slice(split));

  const model = buildLSTMModel(k);

  document.getElementById("btnTrain").disabled = true;
  await model.fit(Xtr, Ytr, { epochs: 20, batchSize: 32, shuffle: true });
  document.getElementById("btnTrain").disabled = false;

  const pred = model.predict(Xte).arraySync();
  const yTrue = Y.slice(split);

  const trueDx = yTrue.map(p=>p[0]);
  const trueDy = yTrue.map(p=>p[1]);
  const predDx = pred.map(p=>p[0]);
  const predDy = pred.map(p=>p[1]);

  const maeDx = meanAbsErr(trueDx, predDx);
  const maeDy = meanAbsErr(trueDy, predDy);
  document.getElementById("mae").textContent = `${maeDx.toFixed(4)} / ${maeDy.toFixed(4)}`;

  if(!chDx || !chDy) ensureCharts();
  const L = Math.min(120, trueDx.length);
  const labels = Array.from({length:L}, (_,i)=>i+1);

  chDx.data.labels = labels;
  chDx.data.datasets[0].data = trueDx.slice(0,L);
  chDx.data.datasets[1].data = predDx.slice(0,L);
  chDx.update();

  chDy.data.labels = labels;
  chDy.data.datasets[0].data = trueDy.slice(0,L);
  chDy.data.datasets[1].data = predDy.slice(0,L);
  chDy.update();

  Xtr.dispose(); Ytr.dispose(); Xte.dispose(); Yte.dispose();
}

document.getElementById("btnTrain").addEventListener("click", run);