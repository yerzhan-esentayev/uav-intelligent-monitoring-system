let chartLoss = null;

function rnd(a,b){ return a + Math.random()*(b-a); }
function deg2rad(d){ return d*Math.PI/180; }

function makeDataset(n=1200){

  const xs = [];
  const ys = [];
  for(let i=0;i<n;i++){
    const v = rnd(8, 18);
    const psi = rnd(0, 360);
    const wx = rnd(-1.4, 1.4);
    const wy = rnd(-1.4, 1.4);
    const w = Math.hypot(wx,wy);

    const base = 0.35*w + 0.02*Math.abs(Math.sin(deg2rad(psi*2))) + 0.015*(18-v);
    const noise = rnd(-0.03, 0.03);
    const y = Math.max(0.01, base + noise);

    xs.push([v, Math.sin(deg2rad(psi)), Math.cos(deg2rad(psi)), w]);
    ys.push([y]);
  }
  return { xs, ys };
}

let data = makeDataset();

function buildModel(){
  const model = tf.sequential();
  model.add(tf.layers.dense({ inputShape:[4], units:16, activation:"relu" }));
  model.add(tf.layers.dense({ units:16, activation:"relu" }));
  model.add(tf.layers.dense({ units:1 })); 
  model.compile({ optimizer: tf.train.adam(0.01), loss: "meanSquaredError" });
  return model;
}

function ensureChart(){
  const ctx = document.getElementById("chLoss");
  chartLoss = new Chart(ctx, {
    type: "line",
    data: { labels: [], datasets: [{ label:"loss", data:[], borderWidth:2, pointRadius:0, tension:0.25 }] },
    options: { responsive:true, maintainAspectRatio:false, scales:{ x:{ ticks:{ maxTicksLimit:10 } } } }
  });
}

function normalizeX(xs){
  return xs.map(r => [r[0]/20, r[1], r[2], r[3]/2]);
}

async function train(){
  document.getElementById("btnTrain").disabled = true;

  const model = buildModel();
  const X = tf.tensor2d(normalizeX(data.xs));
  const Y = tf.tensor2d(data.ys);

  ensureChart();
  chartLoss.data.labels = [];
  chartLoss.data.datasets[0].data = [];
  chartLoss.update();

  const EPOCHS = 35;
  document.getElementById("epochs").textContent = String(EPOCHS);

  await model.fit(X, Y, {
    epochs: EPOCHS,
    batchSize: 64,
    shuffle: true,
    callbacks: {
      onEpochEnd: async (epoch, logs) => {
        const loss = logs.loss;
        chartLoss.data.labels.push(epoch+1);
        chartLoss.data.datasets[0].data.push(loss);
        chartLoss.update();

        document.getElementById("lastLoss").textContent = loss.toFixed(5);
        await tf.nextFrame();
      }
    }
  });

  const tbody = document.querySelector("#tbl tbody");
  tbody.innerHTML = "";
  const sampleIdx = Array.from({length:8}, ()=>Math.floor(rnd(0,data.xs.length)));
  const sampleX = sampleIdx.map(i => normalizeX([data.xs[i]])[0]);
  const pred = model.predict(tf.tensor2d(sampleX)).arraySync().map(a=>a[0]);

  sampleIdx.forEach((i, k) => {
    const [v, s, c, w] = data.xs[i];
    const yTrue = data.ys[i][0];
    const yPred = pred[k];

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${k+1}</td>
      <td>${v.toFixed(2)}</td>
      <td>${(Math.atan2(s,c)*180/Math.PI + 360)%360 .toFixed(0)}</td>
      <td>${w.toFixed(2)}</td>
      <td>${yTrue.toFixed(3)}</td>
      <td>${yPred.toFixed(3)}</td>
    `;
    tbody.appendChild(tr);
  });

  X.dispose(); Y.dispose();
  document.getElementById("btnTrain").disabled = false;
}

document.getElementById("btnTrain").addEventListener("click", train);
document.getElementById("btnRegen").addEventListener("click", () => {
  data = makeDataset();
  document.getElementById("lastLoss").textContent = "—";
  const tbody = document.querySelector("#tbl tbody");
  tbody.innerHTML = "";
  if(chartLoss){
    chartLoss.data.labels = [];
    chartLoss.data.datasets[0].data = [];
    chartLoss.update();
  }
});