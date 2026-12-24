// Flap matrix. Grid counted from a photo of a Seiko infield board (Berlin, 2009):
// characters 8 x 13 with a 2-flap stroke, 10-flap pitch, 18-flap line pitch, 128 x 56 flaps.
(() => {
  const r = (b, n) => b.repeat(n);
  const G = {
    A: '3C7EC3C3C3FFFFC3C3C3C3C3C3', B: 'FEFFC3C3C3FEFEC3C3C3C3FFFE', C: '7EFFC3' + r('C0', 7) + 'C3FF7E',
    D: 'FCFEC7' + r('C3', 7) + 'C7FEFC', E: 'FFFF' + r('C0', 3) + 'FCFC' + r('C0', 4) + 'FFFF',
    F: 'FFFF' + r('C0', 3) + 'FCFC' + r('C0', 6), H: r('C3', 5) + 'FFFF' + r('C3', 6),
    I: '7E7E' + r('18', 9) + '7E7E', J: '0F0F' + r('06', 7) + 'C6C6FE7C', K: 'C3C3C6CCD8F0E0F0D8CCC6C3C3',
    L: r('C0', 11) + 'FFFF', M: 'C3E7FFFFDBDB' + r('C3', 7), N: 'C3C3E3E3F3F3DBDBCFCFC7C7C3',
    O: '7EFF' + r('C3', 9) + 'FF7E', P: 'FEFF' + r('C3', 4) + 'FFFE' + r('C0', 5), R: 'FEFFC3C3C3FFFED8CCCCC6C6C3',
    S: '7EFFC3C0C0FE7F030303C3FF7E', T: 'FFFF' + r('18', 11), U: r('C3', 11) + 'FF7E', V: r('C3', 8) + '66663C3C18',
    W: r('C3', 7) + 'DBDBFFFFE7C3', X: 'C3C366663C3C183C3C6666C3C3', Y: 'C3C3C366663C3C' + r('18', 6),
    0: '7EFF' + r('C3', 9) + 'FF7E', 1: '18387878' + r('18', 7) + '7E7E', 2: '7EFFC30303070E1C3870E0FFFF',
    3: '7EFFC303033E3E030303C3FF7E', 4: r('CC', 7) + 'FFFF' + r('0C', 4), 5: 'FFFFC0C0C0FEFF030303C3FF7E',
    6: '7EFFC3C0C0FEFFC3C3C3C3FF7E', 7: 'FFFF03060C0C18183030303030', 8: '7EFFC3C3C37E7EC3C3C3C3FF7E',
    9: '7EFFC3C3C3C3FF7F0303C3FF7E', '.': r('00', 11) + '1818', ' ': r('00', 13)
  };
  const W = 128, H = 56, cv = document.getElementById('matrix'), cx = cv.getContext('2d');
  const on = new Uint8Array(W * H), to = new Uint8Array(W * H), t0 = new Float64Array(W * H);
  const tone = Uint8Array.from({ length: W * H }, (_, i) => (i * 7919 + (i >> 5) * 104729) % 97 % 3);
  const OFF = ['#17384f', '#153349', '#1a3d56'], LIT = '#ffe733', GAP = '#0c2131', TURN = 150;
  let p = 6, raf = 0;

  function dot(i, now) {
    const x = i % W * p, y = (i / W | 0) * p, g = Math.max(1, Math.round(p * .15)), s = p - g;
    let k = 1, lit = on[i];
    if (on[i] !== to[i]) {
      const q = (now - t0[i]) / TURN;
      if (q >= 1) lit = on[i] = to[i];
      else if (q > 0) { k = Math.abs(Math.cos(q * Math.PI)); if (q > .5) lit = to[i]; }
    }
    cx.fillStyle = GAP; cx.fillRect(x, y, p, p);
    cx.fillStyle = lit ? LIT : OFF[tone[i]];
    cx.fillRect(x, y + s * (1 - k) / 2, s, s * k);
  }
  function frame(now) {
    let busy = false;
    for (let i = 0; i < on.length; i++) if (on[i] !== to[i]) { dot(i, now); if (on[i] !== to[i]) busy = true; }
    raf = busy ? requestAnimationFrame(frame) : 0;
  }
  window.Board = {
    size(cssDot) {
      const dpr = window.devicePixelRatio || 1;
      p = Math.max(1, Math.round(cssDot * dpr));
      cv.width = W * p; cv.height = H * p;
      cv.style.width = W * p / dpr + 'px'; cv.style.height = H * p / dpr + 'px';
      for (let i = 0; i < on.length; i++) dot(i, 0);
    },
    // rows: three strings of up to 12 characters
    show(rows, still) {
      to.fill(0);
      rows.forEach((s, n) => [...s].forEach((c, k) => {
        const g = G[c]; if (!g) throw new Error('No flap character for ' + c);
        for (let y = 0; y < 13; y++) { const b = parseInt(g.substr(y * 2, 2), 16); for (let x = 0; x < 8; x++) if (b >> (7 - x) & 1) to[(4 + n * 18 + y) * W + 5 + k * 10 + x] = 1; }
      }));
      const now = performance.now();
      for (let i = 0; i < on.length; i++) {
        if (still) on[i] = to[i];
        t0[i] = now + (i % W) * 4 + (i / W / 18 | 0) * 90;
      }
      if (still) for (let i = 0; i < on.length; i++) dot(i, now);
      else if (!raf) raf = requestAnimationFrame(frame);
    }
  };
})();
