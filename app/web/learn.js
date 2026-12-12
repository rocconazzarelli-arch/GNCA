// "Learn" mode: 10 short lessons. Each has an experiment on the live culture and a question to check what you learned.
// Uses window.APP (defined in index.html) to drive the simulation.
(function () {
  const A = window.APP, W = A.W, H = A.H, C = A.C;
  const panel = document.getElementById('learn');
  const CH = ['R', 'G', 'B', 'α', ...Array.from({length: 12}, (_, i) => 'h' + (i + 1))];
  let idx = 0, open = false, cleanup = null, tick = null;
  const passed = new Set();                       // lessons whose question was answered correctly

  // ---------- panel style ----------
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

  // ---------- explicit computation for ONE cell (same maths as nca.js, step by step) ----------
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

  // bars for 16 signed values (orange +, blue −)
  const signedBars = (vals, scale = 1) => vals.map(v => {
    const m = Math.min(1, Math.abs(v) / scale) * 50;
    return `<div><span style="background:${colOf(v / scale)};${v >= 0 ? `bottom:50%;height:${m}%` : `top:50%;height:${m}%`}"></span></div>`;
  }).join('');
  const labels16 = () => `<div class="lbl16">${CH.map(c => `<span>${c}</span>`).join('')}</div>`;

  // draws a matrix (rows x cols) as a diverging heatmap on a canvas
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

  // ---------- the lessons ----------
  const L = [
    {
      t: 'A cell = 16 numbers',
      html: `<p>The grid has 72×72 pixels and <b>each pixel is a cell</b>. The state of a cell is made of 16 numbers:</p>
        <ol><li><b>R, G, B</b>: the colour you see;</li><li><b>α (alpha)</b>: how "alive" it is (above 0.1 it is mature);</li>
        <li><b>h1…h12</b>: 12 hidden channels. Nobody designed them: the network made them up during training as "chemical messages" between cells.</li></ol>
        <p>At the start there is a single <b>seed</b>: the central cell has α and all the hidden channels set to 1, the rest of the grid is zero.</p>
        <div class="try"><b>Try it:</b> with <b>Inspect</b>, click a cell inside the shape, then one on the edge and one outside. Watch how the 16 numbers change.</div>
        <div class="w"><div class="cap" id="lcPos"></div><div class="bars" id="lcBars" style="height:110px"></div>${labels16()}</div>`,
      quiz: ['What does a single cell "know"?', ['The whole image of the gecko', 'Only its own 16 numbers and those of its neighbours', 'Its position (x, y) in the grid'], 1,
        'A cell knows neither the shape nor its own position: it only has its state of 16 numbers and, as you will see, that of its neighbours.'],
      enter() { A.setTool('inspect'); A.setView(0); },
      tick() {
        const d = cellDetails(A.sel.x, A.sel.y);
        q('lcPos').textContent = `cell (${A.sel.x}, ${A.sel.y}) · ${d.state[3] > 0.1 ? 'alive' : d.alive ? 'next to a living one: it can grow' : 'dead: all zeros'}`;
        q('lcBars').innerHTML = signedBars(d.state, 1.2);
      },
    },
    {
      t: 'Sensing the neighbours',
      html: `<p>A cell <b>does not see the shape</b>: it only sees its 8 neighbours. For each of the 16 channels it computes 3 numbers:</p>
        <ol><li>its own value <b>s</b>;</li><li>how much it grows to the right, <b>∂x</b> (Sobel filter);</li><li>how much it grows downwards, <b>∂y</b>.</li></ol>
        <div class="f">p = [s, Kx∗s, Ky∗s]  →  48 numbers</div>
        <p>These filters are <b>fixed</b>, they are not trained. It is like a real cell sensing on which side a chemical increases. Below, the computation for the α channel of the selected cell.</p>
        <div class="w pair">
          <div><div class="cap">α of the 9 neighbours</div><div class="grid3" id="lpNb"></div></div>
          <div><div class="cap">Kx filter (÷8)</div><div class="k">${[-1,0,1,-2,0,2,-1,0,1].map(v => `<i>${v}</i>`).join('')}</div></div>
          <div class="num" id="lpOut"></div>
        </div>
        <p><b>How ∂x is computed:</b> right column minus left column, with the middle row counting double, all divided by 8.</p>
        <div class="try"><b>Try it:</b> click a cell on the left edge of the shape: ∂x is positive (there is more life on the right). On the right edge it becomes negative.</div>`,
      quiz: ['What are ∂x and ∂y for?', ['To know on which side of the cell a substance increases', 'To blur the image', 'To compute the loss'], 0,
        'Gradients tell the cell "which way" there is more life or more of a signal: it is the only way it has to find its bearings, since it does not know its position.'],
      enter() { A.setTool('inspect'); A.setView(1); },
      tick() {
        const d = cellDetails(A.sel.x, A.sel.y);
        q('lpNb').innerHTML = d.nb.map((v, i) => `<i style="background:rgba(${i === 4 ? '47,125,79' : '128,128,128'},${0.12 + 0.88 * Math.min(1, Math.max(0, v))});color:${v > .55 ? '#fff' : 'inherit'}">${v.toFixed(2)}</i>`).join('');
        const s = d.p[9], gx = d.p[10], gy = d.p[11], ang = Math.atan2(gy, gx) * 180 / Math.PI, mag = Math.hypot(gx, gy), len = Math.min(22, 8 + mag * 40);
        q('lpOut').innerHTML = `s  = <b>${fmt(s)}</b><br>∂x = <b>${fmt(gx)}</b><br>∂y = <b>${fmt(gy)}</b><br>
          <svg width="56" height="56" viewBox="-28 -28 56 56" style="margin-top:6px"><circle r="26" fill="none" stroke="var(--line)"/>
          ${mag > 0.01 ? `<g transform="rotate(${ang})"><line x1="0" y1="0" x2="${len}" y2="0" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/><path d="M${len} 0l-6-4v8z" fill="var(--accent)"/></g>` : '<circle r="2.5" fill="var(--mute)"/>'}</svg>
          <div class="cap" style="margin:0">towards more life</div>`;
      },
    },
    {
      t: 'Deciding: the neural network',
      html: `<p>The 48 numbers enter a <b>tiny network</b>, the same for every cell:</p>
        <div class="f">h  = ReLU(W₁·p + b₁)     48 → 128 neurons
Δs = W₂·h                128 → 16
s  ← s + Δs</div>
        <p><b>ReLU</b> lets positive values through and sets negative ones to zero: this way each neuron "lights up" only in certain situations. Δs says how much to change each of the 16 numbers. It is a CNN used as a <b>local law of physics</b>, repeated over time.</p>
        <div class="w"><div class="cap" id="lnAct"></div><div class="neur" id="lnNeur"></div></div>
        <div class="w"><div class="cap">Δs: the proposed update for the 16 channels</div><div class="bars" id="lnDx"></div>${labels16()}</div>
        <div class="try"><b>Try it:</b> compare a cell in the middle (finished shape: Δs almost zero, it is in balance) with one on the edge of a cut (large Δs: it is rebuilding).</div>`,
      quiz: ['Do cells use different networks?', ['Yes, each cell has its own weights', 'No: they all use the same network with the same weights', 'It depends on the colour of the cell'], 1,
        'A single rule, shared by all 5,184 cells. Different cells do different things only because they sense different neighbourhoods.'],
      enter() { A.setTool('inspect'); A.setView(0); },
      tick() {
        const d = cellDetails(A.sel.x, A.sel.y);
        let mx = 0, on = 0; for (const v of d.h) { mx = Math.max(mx, v); if (v > 0) on++; }
        q('lnAct').textContent = d.alive ? `active hidden neurons (ReLU > 0): ${on} of 128` : 'dead cell: the network is not even computed';
        q('lnNeur').innerHTML = Array.from(d.h, v => `<i style="${d.alive && v > 0 ? `background:rgba(230,140,50,${0.2 + 0.8 * v / (mx || 1)})` : ''}"></i>`).join('');
        q('lnDx').innerHTML = signedBars(d.alive ? Array.from(d.dx) : new Array(16).fill(0), 0.15);
      },
    },
    {
      t: 'Inside the network: the weights',
      html: `<p>Here are <b>all 8,320 weights</b> of the network, as colour maps (orange positive, blue negative). Each <b>column</b> is one of the 128 neurons.</p>
        <div class="w net">
          <canvas id="lwP" title="p: 48 inputs"></canvas><canvas id="lwW1" title="W1"></canvas>
          <span></span><canvas id="lwH" title="h: 128 neurons"></canvas>
          <canvas id="lwDx" title="Δs"></canvas><canvas id="lwW2" title="W2"></canvas>
        </div>
        <div class="cap">from the top: <b>W₁</b> (48 inputs × 128 neurons), with the inputs <b>p</b> on the left · the row <b>h</b> (the active neurons) · <b>W₂</b> (128 neurons × 16 outputs), with <b>Δs</b> on the left</div>
        <div class="row"><button id="lwMode">Show weights × input</button></div>
        <p id="lwTxt"></p>
        <div class="f">W₁: 48×128 + 128 bias = 6272
W₂: 128×16           = 2048
total                = 8320 weights</div>
        <p>The target (the image of the gecko) <b>is not in the app</b>: it is only needed during training. Everything the network "knows" about the shape is in these numbers.</p>
        <div class="try"><b>Try it:</b> with Inspect, click different cells: the inputs p change, and so do the neurons that light up. With "weights × input" you see which weights really matter for that cell.</div>`,
      quiz: ['Where is the "knowledge" of the gecko\'s shape?', ['In the target image saved in the app', 'In the 8,320 weights of the network', 'In the starting seed'], 1,
        'The target is only needed to compute the loss during training. After that, the shape is "encoded" in the weights: this is why, with different weights (the fish), another shape grows from the same seed.'],
      enter() {
        A.setTool('inspect'); A.setView(0);
        let mult = false;
        q('lwMode').onclick = () => { mult = !mult; q('lwMode').classList.toggle('on', mult); q('lwMode').textContent = mult ? 'Show weights only' : 'Show weights × input'; this._draw(); };
        this._draw = () => {
          const w = A.weights, d = cellDetails(A.sel.x, A.sel.y), h = d.alive ? d.h : new Float32Array(128);
          heat(q('lwP'), 48, 1, r => d.p[r], 1);
          heat(q('lwW1'), 48, 128, (r, c) => w.w1[c * 48 + r] * (mult ? d.p[r] : 1));
          heat(q('lwH'), 1, 128, (r, c) => h[c]);
          heat(q('lwDx'), 16, 1, r => d.alive ? d.dx[r] : 0, 0.15);
          heat(q('lwW2'), 16, 128, (r, c) => w.w2[r * 128 + c] * (mult ? h[c] : 1));
          let on = 0; for (const v of h) if (v > 0) on++;
          q('lwTxt').innerHTML = d.alive
            ? `Cell (${A.sel.x}, ${A.sel.y}): <b>${on}</b> active neurons of 128. Only their columns of W₂ contribute to Δs: for this cell, the other neurons are off.`
            : `Cell (${A.sel.x}, ${A.sel.y}): it is dead, the network is not computed. Click a cell of the shape.`;
        };
        q('lwP').style.cssText = 'width:14px;height:135px'; q('lwW1').style.height = '135px';
        q('lwH').style.height = '10px'; q('lwDx').style.cssText = 'width:14px;height:45px'; q('lwW2').style.height = '45px';
        this._draw();
      },
      tick() { this._draw?.(); },
    },
    {
      t: 'One step in slow motion',
      html: `<p>For each cell, one step of the simulation does: <b>sense → network → update</b>. Plus two rules:</p>
        <ol><li><b>Stochastic update</b>: each cell "tosses a coin" and updates only with probability 0.5 (the fire rate). There is no global clock, as in real tissue.</li>
        <li><b>Life mask</b>: a cell stays alive only if it or a neighbour has α &gt; 0.1. The others are set to zero: growth starts only from the edges.</li></ol>
        <div class="row"><button id="lsPause">Pause</button><button id="lsStep">One step ›</button><button id="lsAct">Activity view |Δs|</button><button id="lsReset">From the seed</button></div>
        <div class="w pair"><div><div class="cap">cells updated in the last step</div><div class="big" id="lsN">–</div></div><div><div class="cap">step</div><div class="big" id="lsSt">0</div></div></div>
        <div class="w"><div class="cap">fire rate (probability of updating)</div>
          <div class="pair"><input type="range" class="wide" id="lfFire" min="0.05" max="1" step="0.05" style="flex:1"><span class="num"><b id="lfV"></b></span></div></div>
        <div class="try"><b>Try it:</b> pause, turn on the activity view and press "One step" a few times: the red cells are the ones that updated, scattered at random, about half of them. Then restart from the seed with fire rate <b>1.0</b> (the model was trained at 0.5): does it hold?</div>`,
      quiz: ['With a fire rate of 0.5, at each step…', ['All the cells update', 'About half of the cells update, picked at random', 'Only the cells on the edge update'], 1,
        'Each cell decides at random, on its own. Training the network with this noise forces it to work without synchronisation: this is why it is robust.'],
      enter() {
        A.setTool('inspect');
        const f = q('lfFire'); f.value = A.fire; q('lfV').textContent = (+A.fire).toFixed(2);
        f.oninput = () => { A.setFire(+f.value); q('lfV').textContent = (+f.value).toFixed(2); };
        const pb = () => q('lsPause').textContent = A.running ? 'Pause' : 'Resume';
        q('lsPause').onclick = () => { A.setRunning(!A.running); pb(); };
        q('lsStep').onclick = () => { A.setRunning(false); pb(); A.stepOnce(); };
        q('lsAct').onclick = () => { A.setView(A.view === A.ACT ? 0 : A.ACT); q('lsAct').classList.toggle('on', A.view === A.ACT); };
        q('lsReset').onclick = () => { A.reset(); };
        this._sp = setSpeed(1); pb();
      },
      tick() {
        const s = A.nca.state(), p = A.prev; let n = 0, live = 0;
        for (let i = 0; i < W * H; i++) {
          if (!(p[i * C + 3] > 0.1)) continue;          // only cells that were alive before the step
          live++;
          for (let c = 0; c < C; c++) if (s[i * C + c] !== p[i * C + c]) { n++; break; }
        }
        q('lsN').textContent = live ? `${n} / ${live}` : '–';
        q('lsSt').textContent = A.steps;
      },
      leave() { A.setFire(0.5); A.setView(0); A.setRunning(true); setSpeed(this._sp || 3); },
    },
    {
      t: 'What are the hidden channels for?',
      html: `<p>You cannot see the 12 hidden channels, but they are the <b>language</b> cells use to coordinate. To understand it, let's run a neuroscientist's experiment: <b>switch off a channel</b> (set it to zero in every cell after each step) and watch what happens.</p>
        <div class="cap">choose the channel to switch off</div>
        <div class="row ch" id="laCh"></div>
        <div class="row"><button id="laGrow">Switch off and grow from the seed</button><button id="laNow">Switch off now</button><button id="laOff">Switch everything on</button></div>
        <div class="row"><button id="laSee">Look at the channel</button></div>
        <div class="w pair"><div><div class="cap">state</div><div class="num" id="laState">all channels on</div></div><div><div class="cap">living cells</div><div class="big" id="laAl">–</div></div></div>
        <div class="try"><b>Try it (with the gecko):</b> switch off <b>h3</b> or <b>h4</b>: the shape hardly grows (155 and 261 cells instead of ~550). Switch off <b>h10</b>: the growth never stops (more than 2,600 cells), like a tumour. Other channels change little. It proves that the network "invented" signals with a precise role, without anyone telling it to.</div>`,
      quiz: ['If the shape stops growing when a hidden channel is off, what does it mean?', ['That the channel was only decorative', 'That the channel carried information the cells need to coordinate', 'That the network is broken forever'], 1,
        'If removing it changes the behaviour, the channel carries information. Switch it back on and the rule works again: the weights have not changed.'],
      enter() {
        let ch = 0;
        q('laCh').innerHTML = Array.from({length: 12}, (_, i) => `<button data-c="${i}">h${i + 1}</button>`).join('');
        const mark = () => q('laCh').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.c === ch));
        q('laCh').querySelectorAll('button').forEach(b => b.onclick = () => { ch = +b.dataset.c; mark(); if (A.view >= 2 && A.view < A.ACT) A.setView(ch + 2); });
        const kill = c => { A.setPostStep(s => { for (let i = 0; i < W * H; i++) s[i * C + 4 + c] = 0; }); q('laState').innerHTML = `channel <b>h${c + 1}</b> off`; };
        q('laGrow').onclick = () => { kill(ch); A.setView(0); A.reset(); A.setRunning(true); };
        q('laNow').onclick = () => { kill(ch); A.setView(0); A.setRunning(true); };
        q('laOff').onclick = () => { A.setPostStep(null); q('laState').textContent = 'all channels on'; };
        q('laSee').onclick = () => { A.setView(A.view === ch + 2 ? 0 : ch + 2); };
        A.setTool('cut'); mark();
      },
      tick() { q('laAl').textContent = countAlive(); },
      leave() { A.setPostStep(null); A.setView(0); },
    },
    {
      t: "Training",
      html: `<p>At the start the last layer is zero: the rule <b>does nothing</b>. Each training iteration:</p>
        <ol><li>takes 8 states from the <b>pool</b> (at the start: only seeds);</li><li>applies the rule for <b>64–96 steps</b>;</li>
        <li>compares RGBα with the target: <b>loss = mean (x − target)²</b>;</li><li>propagates the error back through <b>all</b> the steps (BPTT, as in an RNN);</li>
        <li>normalises the gradients and updates the 8,320 weights with <b>Adam</b>.</li></ol>
        <div class="f">L = mean( (x_T[RGBα] − target)² )
∂L/∂θ = Σ_t ∂L/∂x_t · ∂x_t/∂θ      (BPTT)
g ← g / (‖g‖ + 1e-8)    θ ← Adam(θ, g)</div>
        <p>The loss is computed only <b>at the end</b>, but the same weights are used at <b>every</b> step: this is why the gradient has to go through the whole history. Normalising g keeps it from exploding over 96 steps.</p>
        <div class="w tl"><canvas id="ltCv" width="72" height="72"></canvas><div><div class="cap">target</div><img id="ltTg" alt="target"></div></div>
        <div class="cap" id="ltLbl"></div>
        <div class="pair"><button id="ltPlay" class="x" style="box-shadow:0 0 0 1px var(--line);width:30px;height:30px;padding:0;justify-content:center"></button><input type="range" class="wide" id="ltSl" min="0" style="flex:1"></div>
        <svg class="loss" id="ltLoss"></svg>
        <div class="cap">Each frame: what the network could do <b>at that point</b> of the training, starting from the seed for 96 steps. The curve is the loss (logarithmic scale): at 2,000 the learning rate drops 10 times.</div>`,
      quiz: ['Why is backpropagation through time (BPTT) needed?', ['Because the loss is measured only after many steps of the same rule, and each step contributed to the result', 'To make the network smaller', 'To choose which cells to update'], 0,
        'The same set of weights is applied 64–96 times in a row: to know how to correct it, the error has to be traced back through all the steps, as in a recurrent network.'],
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
          q('ltLbl').innerHTML = `iteration <b>${it}</b> of ${tr.total} · loss ≈ <b>${lossNow.toExponential(1)}</b>`;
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
        q('ltPlay').setAttribute('aria-label', 'Play the training');
        icon(); show();
        return stop;
      },
    },
    {
      t: 'Why the pool is needed',
      html: `<p>First attempt: train the network only to <b>grow from the seed</b> in 64–96 steps. It works… but the network has never seen what happens <b>afterwards</b>: the shape keeps changing, explodes or fades away.</p>
        <p>Solution: a <b>pool</b> of 1,024 states. The final states of each iteration go back into the pool and are used again as starting points. This way the network also learns to <b>keep</b> the shape: the gecko becomes an <b>attractor</b>, a state the system returns to.</p>
        <div class="f">each iteration: 8 states taken from the pool
  the worst → replaced by the seed (so it does not forget how to grow)
  after the rollout → the 8 states go back into the pool</div>
        <div class="row"><button id="lgGrow">Growth only</button><button id="lgPool">With pool + damage</button></div>
        <div class="w"><div class="cap">steps from the start</div><div class="big" id="lgSt">0</div></div>
        <div class="try"><b>Try it:</b> start "Growth only" and see what happens after step 100, beyond the training horizon. Then compare it with the model "With pool".</div>`,
      quiz: ['What does the pool teach the network?', ['To grow faster', 'To keep the shape over time, even beyond 96 steps', 'To use more colours'], 1,
        'Starting again from states that are already grown, the network is penalised if the shape deforms over time: it learns to make the shape a stable balance point.'],
      enter() {
        this._prev = A.model;
        const pick = g => {
          if (g) A.useWeights(window.NCA_GROWING, 'Gecko · growth only'); else A.setModel(0);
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
      t: 'Learning to regrow',
      html: `<p>Last step: at each iteration the <b>3 best states</b> taken from the pool are <b>damaged</b> with a random circular hole before the rollout. The loss still asks for the whole shape, so the network learns to <b>close its wounds</b>.</p>
        <p>Nobody tells it where a piece is missing: the cells on the edge of the wound work it out from the gradients (lesson 2) and from the hidden channels, which act as an "alarm signal".</p>
        <div class="row"><button id="lrHalf">Cut off the right half</button><button id="lrHole">Hole in the middle</button><button id="lrRand">Random damage</button></div>
        <div class="row"><button id="lrHid">Show a hidden channel</button><button id="lrAct">Show the activity |Δs|</button></div>
        <div class="w pair"><div><div class="cap">steps since the damage</div><div class="big" id="lrSt">–</div></div><div><div class="cap">living cells / before the damage</div><div class="big" id="lrPct">–</div></div></div>
        <div class="try"><b>Try it:</b> damage the shape with the activity view on: the cells near the wound do most of the work, the rest is almost in balance. Then switch to a hidden channel: you will see a "wave" start from the wound.</div>`,
      quiz: ['How does a cell "know" that there is a wound?', ['The network receives the position of the cut', 'It senses it only locally: from its neighbours\' gradients and from the hidden channels', 'It compares the grid with the target'], 1,
        'There is no global information: a cell on the edge sees missing neighbours, and that unusual neighbourhood triggers the regrowth rule.'],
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
      t: 'Summary',
      html: `<p>The whole system in two diagrams.</p>
        <h3>One step of the simulation (every cell, in parallel)</h3>
        <div class="flow">
          <div><b>State</b> s: 16 numbers <code>RGB · α · h1…h12</code></div><div class="ar">↓</div>
          <div><b>Perception</b> (fixed filters) <code>p = [s, Kx∗s, Ky∗s] → 48</code></div><div class="ar">↓</div>
          <div><b>Network</b> (8,320 weights, the same for all) <code>Δs = W₂·ReLU(W₁p + b₁) → 16</code></div><div class="ar">↓</div>
          <div><b>Coin toss</b> (fire rate 0.5) <code>s ← s + Δs only if rand &lt; 0.5</code></div><div class="ar">↓</div>
          <div><b>Life mask</b> <code>alive if α &gt; 0.1 in the 3×3, before and after</code></div>
        </div>
        <h3>One training iteration</h3>
        <div class="flow">
          <div><b>Batch</b> 8 states from the pool <code>worst → seed · 3 best → damaged</code></div><div class="ar">↓</div>
          <div><b>Rollout</b> 64–96 steps of the rule above</div><div class="ar">↓</div>
          <div><b>Loss</b> <code>mean((x[RGBα] − target)²)</code></div><div class="ar">↓</div>
          <div><b>BPTT</b> + normalisation + Adam <code>updates the 8,320 weights</code></div><div class="ar">↓</div>
          <div><b>Pool</b> the 8 final states go back into the pool</div>
        </div>
        <h3>What to remember</h3>
        <ul><li>Each cell sees <b>only its neighbours</b>: the shape <b>emerges</b> from local rules.</li>
          <li>The rule is a <b>CNN</b> applied over and over: training it is like training an <b>RNN</b>.</li>
          <li>The pool and the damage turn the shape into an <b>attractor</b>: stable and able to repair itself.</li></ul>`,
      quiz: ['Which sentence best describes a Neural Cellular Automaton?', ['A network that draws the image pixel by pixel while looking at all of it', 'A learned local rule, the same for every cell, from which the global shape emerges as it is iterated', 'An algorithm that copies the target onto the grid'], 1,
        'This is the heart of the idea: no cell has the full picture, and yet the shape, and its ability to repair itself, emerge from the same local rule, repeated.'],
      enter() { A.setTool('cut'); A.setView(0); },
    },
  ];

  // ---------- check (one question per lesson) ----------
  function quizHTML(ch) {
    if (!ch.quiz) return '';
    const [qq, opts] = ch.quiz;
    return `<div class="quiz"><div class="cap">Check</div><div class="q">${qq}</div>
      ${opts.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}<div class="fb" id="lqFb"></div></div>`;
  }
  function wireQuiz(ch) {
    if (!ch.quiz) return;
    const [, , ok, why] = ch.quiz;
    panel.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      b.classList.add(i === ok ? 'good' : 'bad');
      if (i === ok) {
        passed.add(idx); q('lqFb').innerHTML = `<b>Correct.</b> ${why}`;
        panel.querySelectorAll('.dots i')[idx].classList.add('ok');
        q('lcount').textContent = passed.size;
      } else q('lqFb').innerHTML = 'Not quite: try again. If you like, read the lesson again or repeat the experiment.';
    });
  }

  function render() {
    tick = null;                                   // no more updates from the previous lesson
    if (cleanup) { cleanup(); cleanup = null; }
    const ch = L[idx];
    panel.innerHTML = `
      <div class="top"><span>Lesson ${idx + 1} of ${L.length} · checks passed <span id="lcount">${passed.size}</span>/${L.length}</span><button class="x" id="lx" aria-label="Close the lessons" title="Close (L)"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>
      <div class="body"><h2>${ch.t}</h2>${ch.html}${quizHTML(ch)}</div>
      <div class="foot"><button id="lprev" ${idx ? '' : 'disabled'}>‹ Back</button>
        <div class="dots">${L.map((_, i) => `<i class="${i === idx ? 'on' : ''} ${passed.has(i) ? 'ok' : ''}" data-i="${i}" title="${i + 1}. ${L[i].t}"></i>`).join('')}</div>
        <button id="lnext" ${idx < L.length - 1 ? '' : 'disabled'}>Next ›</button></div>`;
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
   window.onNCAFrame = () => {           // updates the widgets at most ~15 times per second
    const now = performance.now();
    if (tick && now - lastTick > 66) { lastTick = now; try { tick(); } catch (e) { console.warn(e); } }
  };
  window.LEARN = {toggle, go};
})();
