// Modalità "Impara": 10 lezioni brevi. Ognuna ha un esperimento sulla coltura viva e una domanda di verifica.
// Usa window.APP (definito in index.html) per comandare la simulazione.
(function () {
  const A = window.APP, W = A.W, H = A.H, C = A.C;
  const panel = document.getElementById('learn');
  const CH = ['R', 'G', 'B', 'α', ...Array.from({length: 12}, (_, i) => 'h' + (i + 1))];
  let idx = 0, open = false, cleanup = null, tick = null;
  const passed = new Set();                       // lezioni con la verifica superata

  // ---------- stile del pannello ----------
  const css = document.createElement('style');
  css.textContent = `
#learn .top{display:flex;align-items:center;justify-content:space-between;padding:16px 20px 0;color:var(--mute);font-size:12px}
#learn .x{width:28px;height:28px;padding:0;justify-content:center}
#learn .body{flex:1;overflow:auto;padding:10px 20px 24px}
#learn h2{font-size:19px;font-weight:600;letter-spacing:-.01em;margin:2px 0 10px}
#learn h3{font-size:13px;font-weight:600;margin:16px 0 6px}
#learn p{color:var(--ink);opacity:.86;line-height:1.55;margin:0 0 10px;font-size:13.5px}
#learn .try{margin:14px 0 10px;padding:10px 12px;border-radius:10px;background:var(--hover);font-size:13px;line-height:1.5}
#learn .try b{font-weight:600}
#learn .f{font:12.5px ui-monospace,"SF Mono",monospace;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:8px 0 12px;line-height:1.6;white-space:pre-wrap}
#learn .w{margin:12px 0}
#learn .cap{font-size:11.5px;color:var(--mute);margin:4px 0 6px}
#learn .row{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#learn .row button,#learn .opt{box-shadow:0 0 0 1px var(--line);height:30px}
#learn .row button.on{background:var(--ink);color:var(--bg);box-shadow:none}
#learn .row.ch button{width:38px;padding:0;justify-content:center;font:11.5px ui-monospace,monospace}
#learn .foot{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-top:1px solid var(--line)}
#learn .dots{display:flex;gap:6px}
#learn .dots i{width:7px;height:7px;border-radius:50%;background:var(--line);cursor:pointer}
#learn .dots i.ok{background:var(--accent);opacity:.55}
#learn .dots i.on{background:var(--ink);opacity:1}
#learn .foot button{box-shadow:0 0 0 1px var(--line)}
#learn .foot button:disabled{opacity:.35;cursor:default}
#learn .bars{display:grid;grid-template-columns:repeat(16,1fr);gap:3px;height:84px;border-bottom:1px solid var(--line)}
#learn .bars div{position:relative}
#learn .bars span{position:absolute;left:0;right:0;border-radius:2px}
#learn .lbl16{display:grid;grid-template-columns:repeat(16,1fr);gap:3px;font:10px ui-monospace,monospace;color:var(--mute);text-align:center;margin-top:3px}
#learn .neur{display:grid;grid-template-columns:repeat(32,1fr);gap:2px;margin-top:4px}
#learn .neur i{aspect-ratio:1;border-radius:2px;background:var(--line)}
#learn .grid3{display:grid;grid-template-columns:repeat(3,38px);gap:3px}
#learn .grid3 i{height:38px;border-radius:4px;display:grid;place-items:center;font:10.5px ui-monospace,monospace;font-style:normal}
#learn .pair{display:flex;gap:18px;align-items:center;flex-wrap:wrap}
#learn .k{display:grid;grid-template-columns:repeat(3,22px);gap:2px;font:10.5px ui-monospace,monospace;text-align:center;color:var(--mute)}
#learn .k i{font-style:normal;padding:2px 0;border-radius:3px;background:var(--bg)}
#learn .num{font:12.5px ui-monospace,"SF Mono",monospace}
#learn .num b{font-weight:600}
#learn .tl{display:flex;gap:12px;align-items:flex-start}
#learn .tl canvas,#learn .tl img{width:150px;height:150px;image-rendering:pixelated;border-radius:8px;background:#fff;box-shadow:0 0 0 1px var(--line)}
#learn .tl img{width:76px;height:76px;padding:8px}
#learn input[type=range].wide{width:100%}
#learn svg.loss{width:100%;height:120px;display:block;margin-top:6px}
#learn ol,#learn ul{margin:0 0 10px;padding-left:1.3em;font-size:13.5px;line-height:1.55}
#learn li{margin-bottom:4px;opacity:.86}
#learn .big{font:600 26px ui-monospace,"SF Mono",monospace;letter-spacing:-.02em}
#learn .net{display:grid;grid-template-columns:14px 1fr;gap:4px 6px;align-items:stretch}
#learn .net canvas{width:100%;image-rendering:pixelated;border-radius:3px;display:block}
#learn .quiz{margin-top:20px;padding-top:14px;border-top:1px solid var(--line)}
#learn .quiz .q{font-weight:600;font-size:13.5px;margin:4px 0 8px;line-height:1.45}
#learn .opt{display:flex;width:100%;height:auto;min-height:32px;padding:6px 10px;margin:0 0 6px;line-height:1.4;white-space:normal;box-sizing:border-box}
#learn .opt.good{box-shadow:0 0 0 1.5px var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)}
#learn .opt.bad{box-shadow:0 0 0 1.5px var(--cut);opacity:.7}
#learn .fb{font-size:13px;line-height:1.5;margin-top:6px}
#learn .flow{display:grid;gap:4px}
#learn .flow div{border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:12.5px;background:var(--bg)}
#learn .flow div b{font-weight:600}
#learn .flow div code{font:11.5px ui-monospace,monospace;color:var(--mute);display:block}
#learn .flow .ar{border:0;background:none;padding:0;text-align:center;color:var(--mute);font-size:12px;line-height:1}
`;
  document.head.appendChild(css);

  const fmt = (v, d = 2) => (v >= 0 ? ' ' : '') + v.toFixed(d);
  const colOf = (v) => v >= 0 ? `rgba(230,140,50,${Math.min(1, .25 + Math.abs(v))})` : `rgba(60,130,230,${Math.min(1, .25 + Math.abs(v))})`;
  const q = id => panel.querySelector('#' + id);
  const setSpeed = v => { const sp = document.getElementById('speed'); const old = sp.value; sp.value = v; sp.dispatchEvent(new Event('input')); return old; };

  // ---------- calcolo esplicito per UNA cellula (stesso conto di nca.js, passo per passo) ----------
  function cellDetails(x, y) {
    const s = A.nca.state(), w = A.weights;
    const v = (X, Y, c) => (X < 0 || Y < 0 || X >= W || Y >= H) ? 0 : s[(Y * W + X) * C + c];
    const p = new Float32Array(48), h = new Float32Array(128), dx = new Float32Array(16);
    for (let c = 0; c < C; c++) {
      const tl = v(x-1,y-1,c), t = v(x,y-1,c), tr = v(x+1,y-1,c), l = v(x-1,y,c), r = v(x+1,y,c), bl = v(x-1,y+1,c), b = v(x,y+1,c), br = v(x+1,y+1,c);
      p[c*3] = v(x, y, c);
      p[c*3+1] = (tr + 2*r + br - tl - 2*l - bl) / 8;
      p[c*3+2] = (bl + 2*b + br - tl - 2*t - tr) / 8;
    }
    for (let j = 0; j < 128; j++) { let a = w.b1[j]; for (let k = 0; k < 48; k++) a += w.w1[j*48+k] * p[k]; h[j] = Math.max(0, a); }
    for (let c = 0; c < 16; c++) { let a = 0; for (let j = 0; j < 128; j++) a += w.w2[c*128+j] * h[j]; dx[c] = a; }
    let alive = false;
    for (let dy = -1; dy <= 1; dy++) for (let dxx = -1; dxx <= 1; dxx++) if (v(x+dxx, y+dy, 3) > 0.1) alive = true;
    const state = Array.from({length: 16}, (_, c) => v(x, y, c));
    const nb = [];
    for (let dy = -1; dy <= 1; dy++) for (let dxx = -1; dxx <= 1; dxx++) nb.push(v(x+dxx, y+dy, 3));
    return {state, p, h, dx, alive, nb};
  }

  // barre per 16 valori con segno (arancio +, blu −)
  const signedBars = (vals, scale = 1) => vals.map(v => {
    const m = Math.min(1, Math.abs(v) / scale) * 50;
    return `<div><span style="background:${colOf(v / scale)};${v >= 0 ? `bottom:50%;height:${m}%` : `top:50%;height:${m}%`}"></span></div>`;
  }).join('');
  const labels16 = () => `<div class="lbl16">${CH.map(c => `<span>${c}</span>`).join('')}</div>`;

  // disegna una matrice (rows x cols) come heatmap divergente su un canvas
  function heat(cv, rows, cols, get, scale) {
    cv.width = cols; cv.height = rows;
    const cx = cv.getContext('2d'), im = cx.createImageData(cols, rows);
    let mx = scale || 0;
    if (!mx) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) mx = Math.max(mx, Math.abs(get(r, c)));
    mx = mx || 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = Math.max(-1, Math.min(1, get(r, c) / mx)), m = Math.sqrt(Math.abs(v)), o = (r * cols + c) * 4;
      const col = v >= 0 ? [230, 140, 50] : [60, 130, 230];
      im.data[o] = 245 + (col[0] - 245) * m; im.data[o+1] = 245 + (col[1] - 245) * m; im.data[o+2] = 242 + (col[2] - 242) * m; im.data[o+3] = 255;
    }
    cx.putImageData(im, 0, 0);
  }
  const countAlive = () => { const s = A.nca.state(); let c = 0; for (let i = 0; i < W * H; i++) if (s[i * C + 3] > 0.1) c++; return c; };

  // ---------- le lezioni ----------
  const L = [
    {
      t: 'Una cellula = 16 numeri',
      html: `<p>La griglia ha 72×72 pixel e <b>ogni pixel è una cellula</b>. Lo stato di una cellula è fatto di 16 numeri:</p>
        <ol><li><b>R, G, B</b>: il colore che vedi;</li><li><b>α (alpha)</b>: quanto è "viva" (sopra 0,1 è matura);</li>
        <li><b>h1…h12</b>: 12 canali nascosti. Nessuno li ha progettati: la rete li ha inventati durante l'addestramento come "messaggi chimici" fra cellule.</li></ol>
        <p>All'inizio c'è un solo <b>seme</b>: la cellula centrale ha α e tutti i canali nascosti a 1, il resto della griglia è a zero.</p>
        <div class="try"><b>Prova:</b> con <b>Ispeziona</b> clicca una cellula della forma, poi una sul bordo e una fuori. Guarda come cambiano i 16 numeri.</div>
        <div class="w"><div class="cap" id="lcPos"></div><div class="bars" id="lcBars" style="height:110px"></div>${labels16()}</div>`,
      quiz: ['Che cosa "sa" una singola cellula?', ['Tutta l\'immagine del geco', 'Solo i suoi 16 numeri e quelli dei vicini', 'La propria posizione (x, y) nella griglia'], 1,
        'Una cellula non conosce né la forma né la sua posizione: ha solo il suo stato di 16 numeri e, come vedrai, quello dei vicini.'],
      enter() { A.setTool('inspect'); A.setView(0); },
      tick() {
        const d = cellDetails(A.sel.x, A.sel.y);
        q('lcPos').textContent = `cellula (${A.sel.x}, ${A.sel.y}) · ${d.state[3] > 0.1 ? 'viva' : d.alive ? 'vicina a una viva: può crescere' : 'morta: tutti zero'}`;
        q('lcBars').innerHTML = signedBars(d.state, 1.2);
      },
    },
    {
      t: 'Percepire i vicini',
      html: `<p>Una cellula <b>non vede la forma</b>: vede solo i suoi 8 vicini. Per ognuno dei 16 canali calcola 3 numeri:</p>
        <ol><li>il proprio valore <b>s</b>;</li><li>quanto cresce verso destra, <b>∂x</b> (filtro di Sobel);</li><li>quanto cresce verso il basso, <b>∂y</b>.</li></ol>
        <div class="f">p = [s, Kx∗s, Ky∗s]  →  48 numeri</div>
        <p>Questi filtri sono <b>fissi</b>, non si allenano. È come una cellula vera che sente da che parte aumenta una sostanza chimica. Qui sotto, il calcolo per il canale α della cellula selezionata.</p>
        <div class="w pair">
          <div><div class="cap">α dei 9 vicini</div><div class="grid3" id="lpNb"></div></div>
          <div><div class="cap">filtro Kx (÷8)</div><div class="k">${[-1,0,1,-2,0,2,-1,0,1].map(v => `<i>${v}</i>`).join('')}</div></div>
          <div class="num" id="lpOut"></div>
        </div>
        <p><b>Il conto di ∂x:</b> colonna destra meno colonna sinistra, con la riga centrale che pesa il doppio, tutto diviso 8.</p>
        <div class="try"><b>Prova:</b> clicca una cellula sul bordo sinistro della forma: ∂x è positivo (a destra c'è più vita). Sul bordo destro diventa negativo.</div>`,
      quiz: ['Perché servono ∂x e ∂y?', ['Per sapere da che parte, rispetto alla cellula, una sostanza aumenta', 'Per sfocare l\'immagine', 'Per calcolare la loss'], 0,
        'I gradienti dicono alla cellula "verso dove" c\'è più vita o più di un segnale: è l\'unico modo che ha per orientarsi, visto che non conosce la sua posizione.'],
      enter() { A.setTool('inspect'); A.setView(1); },
      tick() {
        const d = cellDetails(A.sel.x, A.sel.y);
        q('lpNb').innerHTML = d.nb.map((v, i) => `<i style="background:rgba(${i === 4 ? '47,125,79' : '128,128,128'},${0.12 + 0.88 * Math.min(1, Math.max(0, v))});color:${v > .55 ? '#fff' : 'inherit'}">${v.toFixed(2)}</i>`).join('');
        const s = d.p[9], gx = d.p[10], gy = d.p[11], ang = Math.atan2(gy, gx) * 180 / Math.PI, mag = Math.hypot(gx, gy), len = Math.min(22, 8 + mag * 40);
        q('lpOut').innerHTML = `s  = <b>${fmt(s)}</b><br>∂x = <b>${fmt(gx)}</b><br>∂y = <b>${fmt(gy)}</b><br>
          <svg width="56" height="56" viewBox="-28 -28 56 56" style="margin-top:6px"><circle r="26" fill="none" stroke="var(--line)"/>
          ${mag > 0.01 ? `<g transform="rotate(${ang})"><line x1="0" y1="0" x2="${len}" y2="0" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/><path d="M${len} 0l-6-4v8z" fill="var(--accent)"/></g>` : '<circle r="2.5" fill="var(--mute)"/>'}</svg>
          <div class="cap" style="margin:0">verso dove c'è più vita</div>`;
      },
    },
    {
      t: 'Decidere: la rete neurale',
      html: `<p>I 48 numeri entrano in una <b>rete minuscola</b>, identica per tutte le cellule:</p>
        <div class="f">h  = ReLU(W₁·p + b₁)     48 → 128 neuroni
Δs = W₂·h                128 → 16
s  ← s + Δs</div>
        <p><b>ReLU</b> lascia passare i valori positivi e azzera i negativi: così ogni neurone "si accende" solo in certe situazioni. Δs dice di quanto cambiare ognuno dei 16 numeri. È una CNN usata come <b>legge fisica locale</b>, ripetuta nel tempo.</p>
        <div class="w"><div class="cap" id="lnAct"></div><div class="neur" id="lnNeur"></div></div>
        <div class="w"><div class="cap">Δs: l'aggiornamento proposto per i 16 canali</div><div class="bars" id="lnDx"></div>${labels16()}</div>
        <div class="try"><b>Prova:</b> confronta una cellula al centro (forma finita: Δs quasi zero, è in equilibrio) con una sul bordo di un taglio (Δs grande: sta ricostruendo).</div>`,
      quiz: ['Le cellule usano reti diverse?', ['Sì, ogni cellula ha i suoi pesi', 'No: tutte usano la stessa rete con gli stessi pesi', 'Dipende dal colore della cellula'], 1,
        'Una sola regola, condivisa da tutte le 5184 cellule. Cellule diverse fanno cose diverse solo perché percepiscono vicinati diversi.'],
      enter() { A.setTool('inspect'); A.setView(0); },
      tick() {
        const d = cellDetails(A.sel.x, A.sel.y);
        let mx = 0, on = 0; for (const v of d.h) { mx = Math.max(mx, v); if (v > 0) on++; }
        q('lnAct').textContent = d.alive ? `neuroni nascosti accesi (ReLU > 0): ${on} su 128` : 'cellula morta: la rete non viene nemmeno calcolata';
        q('lnNeur').innerHTML = Array.from(d.h, v => `<i style="${d.alive && v > 0 ? `background:rgba(230,140,50,${0.2 + 0.8 * v / (mx || 1)})` : ''}"></i>`).join('');
        q('lnDx').innerHTML = signedBars(d.alive ? Array.from(d.dx) : new Array(16).fill(0), 0.15);
      },
    },
    {
      t: 'Dentro la rete: i pesi',
      html: `<p>Ecco <b>tutti gli 8320 pesi</b> della rete, come mappe di colore (arancio positivo, blu negativo). Ogni <b>colonna</b> è uno dei 128 neuroni.</p>
        <div class="w net">
          <canvas id="lwP" title="p: 48 ingressi"></canvas><canvas id="lwW1" title="W1"></canvas>
          <span></span><canvas id="lwH" title="h: 128 neuroni"></canvas>
          <canvas id="lwDx" title="Δs"></canvas><canvas id="lwW2" title="W2"></canvas>
        </div>
        <div class="cap">dall'alto: <b>W₁</b> (48 ingressi × 128 neuroni) con a sinistra gli ingressi <b>p</b> · la riga <b>h</b> (i neuroni accesi) · <b>W₂</b> (128 neuroni × 16 uscite) con a sinistra <b>Δs</b></div>
        <div class="row"><button id="lwMode">Mostra pesi × ingresso</button></div>
        <p id="lwTxt"></p>
        <div class="f">W₁: 48×128 + 128 bias = 6272
W₂: 128×16           = 2048
totale               = 8320 pesi</div>
        <p>Il target (l'immagine del geco) <b>non è nell'app</b>: serve solo durante l'addestramento. Tutto quello che la rete "sa" della forma sta in questi numeri.</p>
        <div class="try"><b>Prova:</b> con Ispeziona clicca cellule diverse: cambiano gli ingressi p e quindi quali neuroni si accendono. Con "pesi × ingresso" vedi quali pesi contano davvero per quella cellula.</div>`,
      quiz: ['Dove si trova la "conoscenza" della forma del geco?', ['Nell\'immagine del target salvata nell\'app', 'Negli 8320 pesi della rete', 'Nel seme iniziale'], 1,
        'Il target serve solo a calcolare la loss durante l\'addestramento. Dopo, la forma è "codificata" nei pesi: per questo con pesi diversi (il pesce) cresce un\'altra forma dallo stesso seme.'],
      enter() {
        A.setTool('inspect'); A.setView(0);
        let mult = false;
        q('lwMode').onclick = () => { mult = !mult; q('lwMode').classList.toggle('on', mult); q('lwMode').textContent = mult ? 'Mostra solo i pesi' : 'Mostra pesi × ingresso'; this._draw(); };
        this._draw = () => {
          const w = A.weights, d = cellDetails(A.sel.x, A.sel.y), h = d.alive ? d.h : new Float32Array(128);
          heat(q('lwP'), 48, 1, r => d.p[r], 1);
          heat(q('lwW1'), 48, 128, (r, c) => w.w1[c * 48 + r] * (mult ? d.p[r] : 1));
          heat(q('lwH'), 1, 128, (r, c) => h[c]);
          heat(q('lwDx'), 16, 1, r => d.alive ? d.dx[r] : 0, 0.15);
          heat(q('lwW2'), 16, 128, (r, c) => w.w2[r * 128 + c] * (mult ? h[c] : 1));
          let on = 0; for (const v of h) if (v > 0) on++;
          q('lwTxt').innerHTML = d.alive
            ? `Cellula (${A.sel.x}, ${A.sel.y}): <b>${on}</b> neuroni accesi su 128. Solo le loro colonne di W₂ contribuiscono a Δs: gli altri neuroni, per questa cellula, sono spenti.`
            : `Cellula (${A.sel.x}, ${A.sel.y}): è morta, la rete non viene calcolata. Clicca una cellula della forma.`;
        };
        q('lwP').style.cssText = 'width:14px;height:135px'; q('lwW1').style.height = '135px';
        q('lwH').style.height = '10px'; q('lwDx').style.cssText = 'width:14px;height:45px'; q('lwW2').style.height = '45px';
        this._draw();
      },
      tick() { this._draw?.(); },
    },
    {
      t: 'Un passo al rallentatore',
      html: `<p>Un passo della simulazione fa, per ogni cellula: <b>percepisci → rete → aggiorna</b>. Più due regole:</p>
        <ol><li><b>Aggiornamento stocastico</b>: ogni cellula "tira una moneta" e si aggiorna solo con probabilità 0,5 (il fire rate). Non c'è un orologio globale, come nei tessuti veri.</li>
        <li><b>Maschera vita</b>: una cellula resta viva solo se lei o un vicino ha α &gt; 0,1. Le altre vengono azzerate: la crescita parte solo dai bordi.</li></ol>
        <div class="row"><button id="lsPause">Pausa</button><button id="lsStep">Un passo ›</button><button id="lsAct">Vista attività |Δs|</button><button id="lsReset">Dal seme</button></div>
        <div class="w pair"><div><div class="cap">cellule aggiornate nell'ultimo passo</div><div class="big" id="lsN">–</div></div><div><div class="cap">passo</div><div class="big" id="lsSt">0</div></div></div>
        <div class="w"><div class="cap">fire rate (probabilità di aggiornarsi)</div>
          <div class="pair"><input type="range" class="wide" id="lfFire" min="0.05" max="1" step="0.05" style="flex:1"><span class="num"><b id="lfV"></b></span></div></div>
        <div class="try"><b>Prova:</b> metti in pausa, attiva la vista attività e premi "Un passo" più volte: le cellule rosse sono quelle che si sono aggiornate, sparse a caso, circa la metà. Poi riparti dal seme con fire rate <b>1,0</b> (il modello è stato allenato con 0,5): regge?</div>`,
      quiz: ['Con fire rate 0,5, a ogni passo…', ['Si aggiornano tutte le cellule', 'Si aggiorna circa metà delle cellule, scelte a caso', 'Si aggiornano solo le cellule sul bordo'], 1,
        'Ogni cellula decide a caso, indipendentemente. Allenare la rete con questo rumore la costringe a funzionare senza sincronizzazione: per questo è robusta.'],
      enter() {
        A.setTool('inspect');
        const f = q('lfFire'); f.value = A.fire; q('lfV').textContent = (+A.fire).toFixed(2);
        f.oninput = () => { A.setFire(+f.value); q('lfV').textContent = (+f.value).toFixed(2); };
        const pb = () => q('lsPause').textContent = A.running ? 'Pausa' : 'Riprendi';
        q('lsPause').onclick = () => { A.setRunning(!A.running); pb(); };
        q('lsStep').onclick = () => { A.setRunning(false); pb(); A.stepOnce(); };
        q('lsAct').onclick = () => { A.setView(A.view === A.ACT ? 0 : A.ACT); q('lsAct').classList.toggle('on', A.view === A.ACT); };
        q('lsReset').onclick = () => { A.reset(); };
        this._sp = setSpeed(1); pb();
      },
      tick() {
        const s = A.nca.state(), p = A.prev; let n = 0, live = 0;
        for (let i = 0; i < W * H; i++) {
          if (!(p[i * C + 3] > 0.1)) continue;          // solo cellule vive prima del passo
          live++;
          for (let c = 0; c < C; c++) if (s[i * C + c] !== p[i * C + c]) { n++; break; }
        }
        q('lsN').textContent = live ? `${n} / ${live}` : '–';
        q('lsSt').textContent = A.steps;
      },
      leave() { A.setFire(0.5); A.setView(0); A.setRunning(true); setSpeed(this._sp || 3); },
    },
    {
      t: 'A cosa servono i canali nascosti?',
      html: `<p>I 12 canali nascosti non si vedono, ma sono il <b>linguaggio</b> con cui le cellule si coordinano. Per capirlo facciamo un esperimento da neuroscienziati: <b>spegniamo un canale</b> (lo azzeriamo in tutte le cellule dopo ogni passo) e guardiamo cosa succede.</p>
        <div class="cap">scegli il canale da spegnere</div>
        <div class="row ch" id="laCh"></div>
        <div class="row"><button id="laGrow">Spegni e fai crescere dal seme</button><button id="laNow">Spegni adesso</button><button id="laOff">Riaccendi tutto</button></div>
        <div class="row"><button id="laSee">Guarda il canale</button></div>
        <div class="w pair"><div><div class="cap">stato</div><div class="num" id="laState">tutti i canali accesi</div></div><div><div class="cap">cellule vive</div><div class="big" id="laAl">–</div></div></div>
        <div class="try"><b>Prova (con il geco):</b> spegni <b>h3</b> o <b>h4</b>: la forma quasi non cresce (155 e 261 cellule invece di ~550). Spegni <b>h10</b>: la crescita non si ferma più (oltre 2600 cellule), come un tumore. Altri canali cambiano poco. È la prova che la rete ha "inventato" segnali con un ruolo preciso, senza che nessuno glielo dicesse.</div>`,
      quiz: ['Se spegnendo un canale nascosto la forma non cresce più, cosa significa?', ['Che il canale era solo decorativo', 'Che quel canale trasportava informazione necessaria alle cellule per coordinarsi', 'Che la rete si è rotta per sempre'], 1,
        'Se toglierlo cambia il comportamento, il canale porta informazione. Riaccendendolo, la regola torna a funzionare: i pesi non sono cambiati.'],
      enter() {
        let ch = 0;
        q('laCh').innerHTML = Array.from({length: 12}, (_, i) => `<button data-c="${i}">h${i + 1}</button>`).join('');
        const mark = () => q('laCh').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.c === ch));
        q('laCh').querySelectorAll('button').forEach(b => b.onclick = () => { ch = +b.dataset.c; mark(); if (A.view >= 2 && A.view < A.ACT) A.setView(ch + 2); });
        const kill = c => { A.setPostStep(s => { for (let i = 0; i < W * H; i++) s[i * C + 4 + c] = 0; }); q('laState').innerHTML = `canale <b>h${c + 1}</b> spento`; };
        q('laGrow').onclick = () => { kill(ch); A.setView(0); A.reset(); A.setRunning(true); };
        q('laNow').onclick = () => { kill(ch); A.setView(0); A.setRunning(true); };
        q('laOff').onclick = () => { A.setPostStep(null); q('laState').textContent = 'tutti i canali accesi'; };
        q('laSee').onclick = () => { A.setView(A.view === ch + 2 ? 0 : ch + 2); };
        A.setTool('cut'); mark();
      },
      tick() { q('laAl').textContent = countAlive(); },
      leave() { A.setPostStep(null); A.setView(0); },
    },
    {
      t: "L'addestramento",
      html: `<p>All'inizio l'ultimo strato è a zero: la regola <b>non fa nulla</b>. Ogni iterazione di training:</p>
        <ol><li>prende 8 stati dal <b>pool</b> (all'inizio: solo semi);</li><li>applica la regola per <b>64–96 passi</b>;</li>
        <li>confronta RGBα col target: <b>loss = media (x − target)²</b>;</li><li>propaga l'errore all'indietro attraverso <b>tutti</b> i passi (BPTT, come in una RNN);</li>
        <li>normalizza i gradienti e aggiorna gli 8320 pesi con <b>Adam</b>.</li></ol>
        <div class="f">L = mean( (x_T[RGBα] − target)² )
∂L/∂θ = Σ_t ∂L/∂x_t · ∂x_t/∂θ      (BPTT)
g ← g / (‖g‖ + 1e-8)    θ ← Adam(θ, g)</div>
        <p>La loss si calcola solo <b>alla fine</b>, ma gli stessi pesi sono usati a <b>ogni</b> passo: per questo il gradiente deve attraversare tutta la storia. Normalizzare g evita che, su 96 passi, esploda.</p>
        <div class="w tl"><canvas id="ltCv" width="72" height="72"></canvas><div><div class="cap">target</div><img id="ltTg" alt="target"></div></div>
        <div class="cap" id="ltLbl"></div>
        <div class="pair"><button id="ltPlay" class="x" style="box-shadow:0 0 0 1px var(--line);width:30px;height:30px;padding:0;justify-content:center"></button><input type="range" class="wide" id="ltSl" min="0" style="flex:1"></div>
        <svg class="loss" id="ltLoss"></svg>
        <div class="cap">Ogni fotogramma: cosa sapeva fare la rete <b>in quel momento</b> del training, partendo dal seme per 96 passi. La curva è la loss (scala logaritmica): a 2000 il learning rate scende di 10 volte.</div>`,
      quiz: ['Perché serve la backpropagation through time (BPTT)?', ['Perché la loss si misura solo dopo molti passi della stessa regola, e ogni passo ha contribuito al risultato', 'Per rendere la rete più piccola', 'Per scegliere quali cellule aggiornare'], 0,
        'Lo stesso insieme di pesi viene applicato 64–96 volte di seguito: per sapere come correggerlo bisogna risalire l\'errore attraverso tutti i passi, come in una rete ricorrente.'],
      enter() {
        const m = A.MODELS[A.model], tr = m.train, n = tr.iters.length;
        const sl = q('ltSl'), cv = q('ltCv'), cx = cv.getContext('2d'), sheet = new Image();
        q('ltTg').src = `train/${m.id}_target.png`; sheet.src = `train/${m.id}.png`;
        sl.max = n - 1; sl.value = n - 1;
        const svg = q('ltLoss'), Wd = 360, Hd = 120, pad = 4;
        const ls = tr.loss.map(([i, l]) => [i, Math.log10(l)]);
        const lo = Math.min(...ls.map(v => v[1])), hi = Math.max(...ls.map(v => v[1]));
        const X = i => pad + (Wd - 2 * pad) * i / tr.total, Y = l => pad + (Hd - 2 * pad) * (hi - l) / (hi - lo);
        svg.setAttribute('viewBox', `0 0 ${Wd} ${Hd}`); svg.setAttribute('preserveAspectRatio', 'none');
        const yAt = it => { let b = ls[0]; for (const v of ls) if (v[0] <= it) b = v; return Y(b[1]); };
        svg.innerHTML = `<line x1="${X(2000)}" x2="${X(2000)}" y1="0" y2="${Hd}" stroke="var(--line)" stroke-dasharray="3 3"/>
          <text x="${X(2000) + 4}" y="12" font-size="10" fill="var(--mute)">lr ÷10</text>
          <path d="${ls.map(([i, l], k) => (k ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(l).toFixed(1)).join('')}" fill="none" stroke="var(--ink)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
          <line id="ltMk" y1="0" y2="${Hd}" stroke="var(--accent)" stroke-width="1.5" vector-effect="non-scaling-stroke"/><circle id="ltDot" r="3.5" fill="var(--accent)"/>`;
        const show = () => {
          const i = +sl.value, it = tr.iters[i];
          if (sheet.complete) { cx.clearRect(0, 0, 72, 72); cx.drawImage(sheet, (i % tr.cols) * 72, Math.floor(i / tr.cols) * 72, 72, 72, 0, 0, 72, 72); }
          const lossNow = (tr.loss.filter(v => v[0] <= it).pop() || tr.loss[0])[1];
          q('ltLbl').innerHTML = `iterazione <b>${it}</b> di ${tr.total} · loss ≈ <b>${lossNow.toExponential(1)}</b>`;
          svg.querySelector('#ltMk').setAttribute('x1', X(it)); svg.querySelector('#ltMk').setAttribute('x2', X(it));
          svg.querySelector('#ltDot').setAttribute('cx', X(it)); svg.querySelector('#ltDot').setAttribute('cy', yAt(it));
        };
        sheet.onload = show; sl.oninput = () => { stop(); show(); };
        let timer = null;
        const icon = () => q('ltPlay').innerHTML = timer ? '<svg viewBox="0 0 16 16"><path d="M5.5 3.5v9M10.5 3.5v9"/></svg>' : '<svg viewBox="0 0 16 16"><path d="M5 3.2v9.6L12.5 8z"/></svg>';
        const stop = () => { clearInterval(timer); timer = null; icon(); };
        q('ltPlay').onclick = () => {
          if (timer) return stop();
          if (+sl.value >= n - 1) sl.value = 0;
          timer = setInterval(() => { if (+sl.value >= n - 1) return stop(); sl.value = +sl.value + 1; show(); }, 90); icon();
        };
        q('ltPlay').setAttribute('aria-label', 'Riproduci il training');
        icon(); show();
        return stop;
      },
    },
    {
      t: 'Perché serve il pool',
      html: `<p>Primo tentativo: allenare la rete solo a <b>crescere dal seme</b> in 64–96 passi. Funziona… ma la rete non ha mai visto cosa succede <b>dopo</b>: la forma continua a cambiare, esplode o svanisce.</p>
        <p>Soluzione: un <b>pool</b> di 1024 stati. Gli stati finali di ogni iterazione tornano nel pool e vengono riusati come punto di partenza. Così la rete impara anche a <b>mantenere</b> la forma: il geco diventa un <b>attrattore</b>, uno stato a cui il sistema ritorna.</p>
        <div class="f">ogni iterazione: 8 stati presi dal pool
  il peggiore → sostituito dal seme (non dimentica come crescere)
  dopo il rollout → gli 8 stati tornano nel pool</div>
        <div class="row"><button id="lgGrow">Solo crescita</button><button id="lgPool">Con pool + danni</button></div>
        <div class="w"><div class="cap">passi dall'inizio</div><div class="big" id="lgSt">0</div></div>
        <div class="try"><b>Prova:</b> avvia "Solo crescita" e guarda cosa succede dopo il passo 100, oltre l'orizzonte del training. Poi confronta con il modello "Con pool".</div>`,
      quiz: ['Cosa insegna il pool alla rete?', ['A crescere più velocemente', 'A mantenere la forma nel tempo, anche oltre i 96 passi', 'A usare più colori'], 1,
        'Ripartendo da stati già cresciuti, la rete viene penalizzata se la forma si deforma col tempo: impara a rendere la forma un punto di equilibrio stabile.'],
      enter() {
        this._prev = A.model;
        const pick = g => {
          if (g) A.useWeights(window.NCA_GROWING, 'Geco · solo crescita'); else A.setModel(0);
          q('lgGrow').classList.toggle('on', g); q('lgPool').classList.toggle('on', !g);
          A.setTool('cut'); A.setView(0); A.setRunning(true);
        };
        q('lgGrow').onclick = () => pick(true); q('lgPool').onclick = () => pick(false);
        pick(true);
      },
      tick() { q('lgSt').textContent = A.steps; },
      leave() { A.setModel(this._prev ?? 0); },
    },
    {
      t: 'Imparare a rigenerare',
      html: `<p>Ultimo passo: a ogni iterazione i <b>3 stati migliori</b> presi dal pool vengono <b>danneggiati</b> con un buco circolare casuale prima del rollout. La loss chiede comunque la forma intera, quindi la rete impara a <b>richiudere le ferite</b>.</p>
        <p>Nessuno le dice dove manca un pezzo: le cellule al bordo della ferita lo capiscono dai gradienti (lezione 2) e dai canali nascosti, che fanno da "segnale di allarme".</p>
        <div class="row"><button id="lrHalf">Taglia la metà destra</button><button id="lrHole">Buco al centro</button><button id="lrRand">Danno casuale</button></div>
        <div class="row"><button id="lrHid">Mostra un canale nascosto</button><button id="lrAct">Mostra l'attività |Δs|</button></div>
        <div class="w pair"><div><div class="cap">passi dal danno</div><div class="big" id="lrSt">–</div></div><div><div class="cap">cellule vive / prima del danno</div><div class="big" id="lrPct">–</div></div></div>
        <div class="try"><b>Prova:</b> fai un danno con la vista attività: lavorano soprattutto le cellule vicino alla ferita, il resto è quasi in equilibrio. Poi passa a un canale nascosto: vedrai un'"onda" partire dalla ferita.</div>`,
      quiz: ['Come fa una cellula a "sapere" che c\'è una ferita?', ['La rete riceve la posizione del taglio', 'La percepisce solo localmente: dai gradienti dei vicini e dai canali nascosti', 'Confronta la griglia con il target'], 1,
        'Non c\'è nessuna informazione globale: una cellula al bordo vede vicini mancanti, e quel vicinato insolito attiva la regola di ricrescita.'],
      enter() {
        let t0 = null, before = 0;
        const hurt = f => { before = countAlive(); f(); t0 = A.steps; A.setRunning(true); };
        A.setTool('cut');
        this._sp = setSpeed(1);
        q('lrHalf').onclick = () => hurt(() => A.erase(x => x >= 36));
        q('lrHole').onclick = () => hurt(() => A.erase((x, y) => (x - 36) ** 2 + (y - 36) ** 2 < 121));
        q('lrRand').onclick = () => hurt(A.randomDamage);
        const marks = () => { q('lrHid').classList.toggle('on', A.view >= 2 && A.view < A.ACT); q('lrAct').classList.toggle('on', A.view === A.ACT); };
        q('lrHid').onclick = () => { A.setView(A.view >= 2 && A.view < A.ACT ? 0 : 5); marks(); };
        q('lrAct').onclick = () => { A.setView(A.view === A.ACT ? 0 : A.ACT); marks(); };
        this._t = () => { if (t0 === null) return; q('lrSt').textContent = A.steps - t0; q('lrPct').textContent = Math.round(100 * countAlive() / (before || 1)) + '%'; };
      },
      tick() { this._t?.(); },
      leave() { A.setView(0); setSpeed(this._sp || 3); },
    },
    {
      t: 'Riepilogo',
      html: `<p>Tutto il sistema in due schemi.</p>
        <h3>Un passo della simulazione (ogni cellula, in parallelo)</h3>
        <div class="flow">
          <div><b>Stato</b> s: 16 numeri <code>RGB · α · h1…h12</code></div><div class="ar">↓</div>
          <div><b>Percezione</b> (filtri fissi) <code>p = [s, Kx∗s, Ky∗s] → 48</code></div><div class="ar">↓</div>
          <div><b>Rete</b> (8320 pesi, uguali per tutti) <code>Δs = W₂·ReLU(W₁p + b₁) → 16</code></div><div class="ar">↓</div>
          <div><b>Moneta</b> (fire rate 0,5) <code>s ← s + Δs solo se rand &lt; 0,5</code></div><div class="ar">↓</div>
          <div><b>Maschera vita</b> <code>viva se α &gt; 0,1 nel 3×3, prima e dopo</code></div>
        </div>
        <h3>Un'iterazione di addestramento</h3>
        <div class="flow">
          <div><b>Batch</b> 8 stati dal pool <code>peggiore → seme · 3 migliori → danneggiati</code></div><div class="ar">↓</div>
          <div><b>Rollout</b> 64–96 passi della regola qui sopra</div><div class="ar">↓</div>
          <div><b>Loss</b> <code>mean((x[RGBα] − target)²)</code></div><div class="ar">↓</div>
          <div><b>BPTT</b> + normalizzazione + Adam <code>aggiorna gli 8320 pesi</code></div><div class="ar">↓</div>
          <div><b>Pool</b> gli 8 stati finali tornano nel pool</div>
        </div>
        <h3>Le idee da ricordare</h3>
        <ul><li>Ogni cellula vede <b>solo i vicini</b>: la forma <b>emerge</b> da regole locali.</li>
          <li>La regola è una <b>CNN</b> applicata ripetutamente: allenarla è come allenare una <b>RNN</b>.</li>
          <li>Il pool e i danni trasformano la forma in un <b>attrattore</b>: stabile e capace di ripararsi.</li></ul>`,
      quiz: ['Quale frase descrive meglio un Neural Cellular Automaton?', ['Una rete che disegna l\'immagine pixel per pixel guardandola tutta', 'Una regola locale appresa, uguale per tutte le cellule, da cui la forma globale emerge iterandola', 'Un algoritmo che copia il target sulla griglia'], 1,
        'È il cuore dell\'idea: nessuna cellula ha il quadro completo, eppure la forma, e la sua capacità di ripararsi, emergono dalla stessa regola locale ripetuta.'],
      enter() { A.setTool('cut'); A.setView(0); },
    },
  ];

  // ---------- verifica (una domanda per lezione) ----------
  function quizHTML(ch) {
    if (!ch.quiz) return '';
    const [qq, opts] = ch.quiz;
    return `<div class="quiz"><div class="cap">Verifica</div><div class="q">${qq}</div>
      ${opts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}<div class="fb" id="lqFb"></div></div>`;
  }
  function wireQuiz(ch) {
    if (!ch.quiz) return;
    const [, , ok, why] = ch.quiz;
    panel.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      b.classList.add(i === ok ? 'good' : 'bad');
      if (i === ok) {
        passed.add(idx); q('lqFb').innerHTML = `<b>Giusto.</b> ${why}`;
        panel.querySelectorAll('.dots i')[idx].classList.add('ok');
        q('lcount').textContent = passed.size;
      } else q('lqFb').innerHTML = 'Non proprio: riprova. Se vuoi, rileggi la lezione o rifai l\'esperimento.';
    });
  }

  function render() {
    tick = null;                                   // niente aggiornamenti della lezione precedente
    if (cleanup) { cleanup(); cleanup = null; }
    const ch = L[idx];
    panel.innerHTML = `
      <div class="top"><span>Lezione ${idx + 1} di ${L.length} · verifiche superate <span id="lcount">${passed.size}</span>/${L.length}</span><button class="x" id="lx" aria-label="Chiudi le lezioni" title="Chiudi (L)"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>
      <div class="body"><h2>${ch.t}</h2>${ch.html}${quizHTML(ch)}</div>
      <div class="foot"><button id="lprev" ${idx ? '' : 'disabled'}>‹ Indietro</button>
        <div class="dots">${L.map((_, i) => `<i class="${i === idx ? 'on' : ''} ${passed.has(i) ? 'ok' : ''}" data-i="${i}" title="${i + 1}. ${L[i].t}"></i>`).join('')}</div>
        <button id="lnext" ${idx < L.length - 1 ? '' : 'disabled'}>Avanti ›</button></div>`;
    q('lx').onclick = () => toggle(false);
    q('lprev').onclick = () => go(idx - 1);
    q('lnext').onclick = () => go(idx + 1);
    panel.querySelectorAll('.dots i').forEach(d => d.onclick = () => go(+d.dataset.i));
    wireQuiz(ch);
    const r = ch.enter?.call(ch);
    cleanup = () => { if (typeof r === 'function') r(); ch.leave?.call(ch); };
    tick = ch.tick ? () => ch.tick.call(ch) : null;
    tick?.();
  }
  function go(i) { if (i < 0 || i >= L.length) return; idx = i; render(); panel.querySelector('.body').scrollTop = 0; }
  function toggle(v = !open) {
    open = v;
    document.body.classList.toggle('learning', open);
    document.getElementById('learnBtn').classList.toggle('on', open);
    if (open) render();
    else { if (cleanup) { cleanup(); cleanup = null; } tick = null; A.setTool('cut'); }
  }

  let lastTick = 0;
  window.onNCAFrame = () => {           // aggiorna i widget al massimo ~15 volte al secondo
    const now = performance.now();
    if (tick && now - lastTick > 66) { lastTick = now; try { tick(); } catch (e) { console.warn(e); } }
  };
  window.LEARN = {toggle, go};
})();
