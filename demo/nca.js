// Neural Cellular Automaton in puro JavaScript: la stessa regola di nca.py, scritta a mano.
// Stato: Float32Array in ordine [y][x][canale], 16 canali per cellula.
(function (root) {
  const C = 16, HID = 128, P = 48;

  function NCA(weights, W, H) {
    this.W = W; this.H = H; this.C = C;
    const w1 = Float32Array.from(weights.w1);   // 128 x 48
    const b1 = Float32Array.from(weights.b1);   // 128
    const w2 = Float32Array.from(weights.w2);   // 16 x 128
    let s = new Float32Array(W * H * C), n = new Float32Array(W * H * C);
    const pre = new Uint8Array(W * H), post = new Uint8Array(W * H);
    const p = new Float32Array(P), h = new Float32Array(HID);
    this.alive = post;

    // Maschera "alive": la cellula o un vicino 3x3 ha alpha > 0.1
    function aliveMask(buf, out) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let m = 0;
        for (let dy = -1; dy <= 1 && !m; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy;
          if (X >= 0 && Y >= 0 && X < W && Y < H && buf[(Y * W + X) * C + 3] > 0.1) { m = 1; break; }
        }
        out[y * W + x] = m;
      }
    }
    // valore del canale c nel vicino (x+dx, y+dy), 0 fuori dalla griglia (zero padding)
    const v = (x, y, c) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : s[(y * W + x) * C + c];

    this.step = function (fire = 0.5, rand = Math.random) {
      aliveMask(s, pre);
      n.fill(0);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!pre[i]) continue;                    // cellula morta: resta 0, niente calcolo
        const o = i * C;
        // 1) percezione: [identità, Sobel x, Sobel y] per ogni canale -> p[c*3 + k]
        for (let c = 0; c < C; c++) {
          const tl = v(x-1,y-1,c), t = v(x,y-1,c), tr = v(x+1,y-1,c);
          const l = v(x-1,y,c), r = v(x+1,y,c);
          const bl = v(x-1,y+1,c), b = v(x,y+1,c), br = v(x+1,y+1,c);
          p[c*3]   = s[o + c];
          p[c*3+1] = (tr + 2*r + br - tl - 2*l - bl) / 8;
          p[c*3+2] = (bl + 2*b + br - tl - 2*t - tr) / 8;
        }
        // 2) aggiornamento stocastico: solo una parte delle cellule calcola dx
        if (rand() > fire) { for (let c = 0; c < C; c++) n[o+c] = s[o+c]; continue; }
        // 3) MLP: h = ReLU(W1 p + b1); dx = W2 h
        for (let j = 0; j < HID; j++) {
          let a = b1[j]; const row = j * P;
          for (let k = 0; k < P; k++) a += w1[row + k] * p[k];
          h[j] = a > 0 ? a : 0;
        }
        for (let c = 0; c < C; c++) {
          let a = 0; const row = c * HID;
          for (let j = 0; j < HID; j++) if (h[j]) a += w2[row + j] * h[j];
          n[o + c] = s[o + c] + a;
        }
      }
      // 4) maschera alive dopo l'aggiornamento: viva solo se era viva prima E dopo
      aliveMask(n, post);
      for (let i = 0; i < W * H; i++) if (!post[i]) n.fill(0, i * C, i * C + C);
      const tmp = s; s = n; n = tmp;
    };

    this.state = () => s;
    this.setState = (arr) => s.set(arr);
    this.clear = () => s.fill(0);
    this.plant = (x, y) => { const o = (y * W + x) * C; for (let c = 3; c < C; c++) s[o + c] = 1; };
    this.erase = (cx, cy, r) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r * r) s.fill(0, (y * W + x) * C, (y * W + x + 1) * C);
    };
  }

  if (typeof module !== "undefined") module.exports = NCA; else root.NCA = NCA;
})(this);
