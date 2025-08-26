// People Review — Demo (Anon vFinal) — Solo remuneraciones y comparaciones de escenarios
let TODOS = [];
let REMU = {};
let seleccionado = null;
let chartMercado = null;
let chartBandas = null;

async function boot() {
  const colab = await fetch('./data/colaboradores.json').then(r=>r.json());
  const remu = await fetch('./data/remuneraciones.json').then(r=>r.json());
  TODOS = colab;
  REMU = remu;
  cargarFiltros(colab);
  renderResultados([]);
  hook();
}

function hook(){
  document.getElementById('q').addEventListener('input', filtrar);
  ['f-sector','f-area','f-jefe'].forEach(id => document.getElementById(id).addEventListener('change', filtrar));
  document.getElementById('btn-limpiar').addEventListener('click', ()=>{
    document.getElementById('q').value='';
    document.getElementById('f-sector').value='';
    document.getElementById('f-area').value='';
    document.getElementById('f-jefe').value='';
    renderResultados([]);
  });
}

function cargarFiltros(data){
  fill('f-sector', uniq(data.map(x=>x.sector)));
  fill('f-area', uniq(data.map(x=>x.area)));
  fill('f-jefe', uniq(data.map(x=>x.jefe)));
}
function fill(id, arr){
  const sel = document.getElementById(id);
  arr.filter(Boolean).sort().forEach(v=>{
    const o = document.createElement('option'); o.value=v; o.text=v; sel.appendChild(o);
  });
}

function filtrar(){
  const q = (document.getElementById('q').value||'').toLowerCase();
  const s = document.getElementById('f-sector').value;
  const a = document.getElementById('f-area').value;
  const j = document.getElementById('f-jefe').value;
  const res = TODOS.filter(c=>{
    const n = (c.nombreCompleto||'').toLowerCase();
    return (!q || n.includes(q)) && (!s || c.sector===s) && (!a || c.area===a) && (!j || c.jefe===j);
  });
  renderResultados(res);
}

function renderResultados(items){
  const cont = document.getElementById('resultados');
  if(!items.length){ cont.innerHTML = '<div style="text-align:center;color:#666">Ajustá los filtros…</div>'; return; }
  let html = '<div class="lista-colaboradores">';
  items.forEach(c=>{
    html += `<div class="tarjeta" onclick="seleccionar('${c.legajo}')">
      <div class="row"><strong>${c.nombreCompleto}</strong><span class="badge">${c.legajo}</span></div>
      <div class="row" style="flex-wrap:wrap;gap:6px;font-size:13px;color:#555">
        ${c.sector?`<span>${c.sector}</span>`:''}${c.area?`<span>${c.area}</span>`:''}${c.jefe?`<span>${c.jefe}</span>`:''}${c.rango?`<span>${c.rango}</span>`:''}
      </div>
    </div>`;
  });
  html += '</div>';
  cont.innerHTML = html;
}

function seleccionar(legajo){
  seleccionado = TODOS.find(x=> String(x.legajo) === String(legajo));
  if(!seleccionado) return;
  renderFicha(seleccionado);
}

function info(label,value){ const v=(value==null||value==='')?'—':value; return `<div class="info-box"><label>${label}</label><div>${v}</div></div>`; }

function renderFicha(d){
  const cont = document.getElementById('contenido');
  cont.innerHTML = `
    <div class="section">
      <div class="row" style="align-items:center">
        <h3>📋 Información General</h3>
        <div style="text-align:right;margin-left:auto">
          <h4 style="margin:0;color:#3f51b5">${d.nombreCompleto}</h4>
          <div style="color:#666">Legajo: ${d.legajo}</div>
        </div>
      </div>
      <div class="grid">
        ${info('Sector', d.sector)} ${info('Área', d.area)} ${info('Rango', d.rango)} ${info('Jefe', d.jefe)}
        ${info('ANTIGUEDAD', d.ANTIGUEDAD)} ${info('Nivel Salarial', d['Nivel Salarial'])}
      </div>
    </div>

    <div class="panel">
      <h3>📈 Mercado & ACME Soc. de Bolsa (comparación directa con Sueldo Bruto)</h3>
      <canvas id="chart-mercado" height="140"></canvas>
    </div>

    <div class="panel">
      <h3>📉 Bandas (MIN / MID / MAX) vs Sueldo Bruto</h3>
      <canvas id="chart-bandas" height="140"></canvas>
    </div>

    <div class="panel">
      <h3>📊 Tabla de Remuneraciones</h3>
      <div id="remu-tbl"></div>
    </div>
  `;
  renderRemu(d.legajo);
}

function renderRemu(legajo){
  const rows = (REMU[String(legajo)]||[]).slice().sort((a,b)=> new Date(a.periodo)-new Date(b.periodo));
  const f=n=>'$'+Math.round(+n||0).toLocaleString('es-AR');

  // Tabla completa
  const tbl=['<table class="tabla"><thead><tr><th>Periodo</th><th>BRUTO</th><th>Bancos</th><th>IPC</th><th>Alyc</th><th>ACME Soc. de Bolsa</th><th>MIN</th><th>MID</th><th>MAX</th></tr></thead><tbody>'];
  rows.forEach(r=> tbl.push(`<tr><td>${r.periodo}</td><td><strong>${f(r.sueldo)}</strong></td><td>${f(r.banco)}</td><td>${f(r.ipc)}</td><td>${f(r.alyc)}</td><td>${f(r.alchemy)}</td><td>${f(r.min)}</td><td>${f(r.mid)}</td><td>${f(r.max)}</td></tr>`));
  tbl.push('</tbody></table>');
  document.getElementById('remu-tbl').innerHTML = tbl.join('');

  drawCharts(rows);
}

function drawCharts(rows){
  const labels = rows.map(r=> (r.periodo||'').slice(0,10));
  const dsMercado = [
    {label:'Sueldo Bruto', data: rows.map(r=>r.sueldo), borderWidth:2, fill:false},
    {label:'Bancos',       data: rows.map(r=>r.banco),  borderWidth:2, fill:false},
    {label:'IPC',          data: rows.map(r=>r.ipc),    borderWidth:2, fill:false},
    {label:'Alyc',         data: rows.map(r=>r.alyc),   borderWidth:2, fill:false},
    {label:'ACME Soc. de Bolsa',      data: rows.map(r=>r.alchemy),borderWidth:2, fill:false},
  ];
  const dsBandas = [
    {label:'Sueldo Bruto', data: rows.map(r=>r.sueldo), borderWidth:2, fill:false},
    {label:'MIN',          data: rows.map(r=>r.min),    borderWidth:2, fill:false},
    {label:'MID',          data: rows.map(r=>r.mid),    borderWidth:2, fill:false},
    {label:'MAX',          data: rows.map(r=>r.max),    borderWidth:2, fill:false},
  ];
  const opt = {responsive:true, plugins:{legend:{position:'bottom'}}, scales:{y:{beginAtZero:false}}};

  if(chartMercado) chartMercado.destroy();
  if(chartBandas) chartBandas.destroy();
  const ctxM = document.getElementById('chart-mercado').getContext('2d');
  const ctxB = document.getElementById('chart-bandas').getContext('2d');

  chartMercado = new Chart(ctxM, {type:'line', data:{labels, datasets: dsMercado}, options: opt});
  chartBandas  = new Chart(ctxB, {type:'line', data:{labels, datasets: dsBandas }, options: opt});
}

function uniq(a){ return [...new Set(a)]; }

boot();
