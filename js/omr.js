/* OMR — printable answer sheet + recognition of a photo of the filled sheet, entirely in the browser.
   Sheet geometry (mm, A4 portrait): 4 filled corner markers (centres at 15/195 × 15/282), 4 columns × 25 rows of A-D bubbles. */
(function(){
const MK = {x0:15, x1:195, y0:15, y1:282, size:9};
const GRID = {top:62, pitch:8.2, colX:[22,68,114,160], bub0:13, bubStep:7, r:2.6};
function bubblePos(i, j){ // question index i (0..99), choice j (0..3) → mm
  const col = Math.floor(i/25), row = i%25;
  return {x: GRID.colX[col] + GRID.bub0 + j*GRID.bubStep, y: GRID.top + row*GRID.pitch};
}
function norm(p){ return {u:(p.x-MK.x0)/(MK.x1-MK.x0), v:(p.y-MK.y0)/(MK.y1-MK.y0)}; }

/* ---------- printable sheet (SVG, mm units) ---------- */
function sheetSVG(title, n, sub){
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" width="210mm" height="297mm" font-family="Figtree, Arial, sans-serif">`;
  s += `<rect width="210" height="297" fill="#fff"/>`;
  [[MK.x0,MK.y0],[MK.x1,MK.y0],[MK.x0,MK.y1],[MK.x1,MK.y1]].forEach(([x,y]) => s += `<rect x="${x-MK.size/2}" y="${y-MK.size/2}" width="${MK.size}" height="${MK.size}" fill="#000"/>`);
  s += `<text x="27" y="24" font-size="6.5" font-weight="800">TOEIC Coach — Answer sheet</text>`;
  s += `<text x="27" y="32" font-size="4.2">${esc(title)}</text>`;
  s += `<text x="27" y="38" font-size="3.2" fill="#444">${esc(sub||'')}</text>`;
  s += `<text x="27" y="48" font-size="3.4">Name: ______________________   Date: ____________</text>`;
  s += `<text x="27" y="54" font-size="2.8" fill="#444">Fill ONE bubble per question completely with a dark pencil or pen. Keep the 4 black squares visible on the photo.</text>`;
  for(let i=0;i<100;i++){
    const col = Math.floor(i/25), row = i%25, y = GRID.top + row*GRID.pitch, x = GRID.colX[col];
    const active = i < n;
    s += `<text x="${x+8}" y="${y+1.2}" font-size="3.3" text-anchor="end" fill="${active?'#000':'#bbb'}">${i+1}</text>`;
    for(let j=0;j<4;j++){
      const p = bubblePos(i,j);
      s += `<circle cx="${p.x}" cy="${p.y}" r="${GRID.r}" fill="none" stroke="${active?'#000':'#ccc'}" stroke-width="0.3"/>`;
      s += `<text x="${p.x}" y="${p.y+1}" font-size="2.6" text-anchor="middle" fill="${active?'#555':'#ccc'}">${'ABCD'[j]}</text>`;
    }
  }
  return s + `</svg>`;
}

/* ---------- image helpers ---------- */
function loadImage(file){
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = URL.createObjectURL(file); });
}
function toGray(img, maxSide){
  const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth*k), h = Math.round(img.naturalHeight*k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data, g = new Uint8ClampedArray(w*h);
  for(let i=0, p=0; i<g.length; i++, p+=4) g[i] = (d[p]*0.299 + d[p+1]*0.587 + d[p+2]*0.114);
  return {g, w, h, canvas:c};
}
function integral(g, w, h){
  const I = new Float64Array((w+1)*(h+1));
  for(let y=1; y<=h; y++){ let row = 0; for(let x=1; x<=w; x++){ row += g[(y-1)*w + x-1]; I[y*(w+1)+x] = I[(y-1)*(w+1)+x] + row; } }
  return I;
}
function boxMean(I, w, h, x0, y0, x1, y1){
  x0 = Math.max(0,x0); y0 = Math.max(0,y0); x1 = Math.min(w,x1); y1 = Math.min(h,y1);
  const W = w+1, a = (x1-x0)*(y1-y0); if(a<=0) return 255;
  return (I[y1*W+x1] - I[y0*W+x1] - I[y1*W+x0] + I[y0*W+x0]) / a;
}
/* adaptive threshold → binary dark mask */
function darkMask(g, w, h, I){
  // window larger than a corner marker, so a marker's interior still reads as dark
  const m = new Uint8Array(w*h), r = Math.max(16, Math.round(Math.min(w,h)/10));
  for(let y=0; y<h; y++) for(let x=0; x<w; x++){
    const mean = boxMean(I, w, h, x-r, y-r, x+r+1, y+r+1);
    m[y*w+x] = g[y*w+x] < Math.min(mean*0.7, 140) ? 1 : 0;
  }
  return m;
}
/* connected components; returns blobs with bbox, area, centroid */
function blobs(m, w, h){
  const lab = new Int32Array(w*h), out = [], stack = new Int32Array(w*h);
  let id = 0;
  for(let i=0; i<w*h; i++){
    if(!m[i] || lab[i]) continue;
    id++; let sp = 0; stack[sp++] = i; lab[i] = id;
    let area = 0, sx = 0, sy = 0, minx = w, miny = h, maxx = 0, maxy = 0;
    while(sp){
      const p = stack[--sp], x = p % w, y = (p - x) / w;
      area++; sx += x; sy += y;
      if(x<minx)minx=x; if(x>maxx)maxx=x; if(y<miny)miny=y; if(y>maxy)maxy=y;
      const nb = [p-1, p+1, p-w, p+w];
      for(let k=0;k<4;k++){
        const q = nb[k];
        if(q<0 || q>=w*h) continue;
        if(k===0 && x===0) continue; if(k===1 && x===w-1) continue;
        if(m[q] && !lab[q]){ lab[q] = id; stack[sp++] = q; }
      }
    }
    out.push({area, cx:sx/area, cy:sy/area, bw:maxx-minx+1, bh:maxy-miny+1});
  }
  return out;
}
/* homography: unit square corners (0,0),(1,0),(0,1),(1,1) → image points */
function solve(A, b){ // Gaussian elimination
  const n = b.length;
  for(let i=0;i<n;i++){
    let mx = i; for(let r=i+1;r<n;r++) if(Math.abs(A[r][i]) > Math.abs(A[mx][i])) mx = r;
    [A[i],A[mx]] = [A[mx],A[i]]; [b[i],b[mx]] = [b[mx],b[i]];
    for(let r=i+1;r<n;r++){ const f = A[r][i]/A[i][i]; for(let c=i;c<n;c++) A[r][c] -= f*A[i][c]; b[r] -= f*b[i]; }
  }
  const x = new Array(n).fill(0);
  for(let i=n-1;i>=0;i--){ let s = b[i]; for(let c=i+1;c<n;c++) s -= A[i][c]*x[c]; x[i] = s/A[i][i]; }
  return x;
}
function homography(dst){
  const src = [[0,0],[1,0],[0,1],[1,1]], A = [], b = [];
  for(let i=0;i<4;i++){
    const [u,v] = src[i], [x,y] = dst[i];
    A.push([u,v,1,0,0,0,-u*x,-v*x]); b.push(x);
    A.push([0,0,0,u,v,1,-u*y,-v*y]); b.push(y);
  }
  const h = solve(A, b);
  return (u, v) => { const d = h[6]*u + h[7]*v + 1; return [(h[0]*u + h[1]*v + h[2])/d, (h[3]*u + h[4]*v + h[5])/d]; };
}

/* ---------- main recognition ---------- */
async function read(file, n){
  const img = await loadImage(file);
  const {g, w, h, canvas} = toGray(img, 1500);
  const I = integral(g, w, h), m = darkMask(g, w, h, I);
  const md = Math.min(w, h);
  // marker candidates: filled, square-ish, plausible size
  const cands = blobs(m, w, h).filter(b => {
    const s = Math.max(b.bw, b.bh), fill = b.area/(b.bw*b.bh), ar = b.bw/b.bh;
    return s > md*0.018 && s < md*0.12 && fill > 0.72 && ar > 0.6 && ar < 1.65;
  });
  if(cands.length < 4) throw new Error('markers');
  const corners = [[0,0],[w,0],[0,h],[w,h]], pts = [];
  for(const [cx,cy] of corners){
    let best = null, bd = Infinity;
    for(const b of cands){ const d = Math.hypot(b.cx-cx, b.cy-cy); if(d < bd){ bd = d; best = b; } }
    pts.push(best);
  }
  if(new Set(pts).size < 4) throw new Error('markers');
  // sanity: marker sizes similar
  const sizes = pts.map(b => Math.max(b.bw,b.bh)), smax = Math.max(...sizes), smin = Math.min(...sizes);
  if(smax > smin*2.6) throw new Error('markers');
  const H = homography(pts.map(b => [b.cx, b.cy]));
  // bubble radius in pixels (approx from sheet scale)
  const scale = Math.hypot(pts[1].cx-pts[0].cx, pts[1].cy-pts[0].cy) / (MK.x1-MK.x0);
  const rIn = Math.max(1.5, GRID.r*0.55*scale);
  const dark = [];
  for(let i=0;i<n;i++){
    const row = [];
    for(let j=0;j<4;j++){
      const q = norm(bubblePos(i,j)), [x,y] = H(q.u, q.v);
      const inner = boxMean(I, w, h, Math.round(x-rIn), Math.round(y-rIn), Math.round(x+rIn)+1, Math.round(y+rIn)+1);
      const ring = boxMean(I, w, h, Math.round(x-rIn*4), Math.round(y-rIn*2.2), Math.round(x+rIn*4)+1, Math.round(y+rIn*2.2)+1);
      row.push({x, y, v: Math.max(0, (ring - inner)/Math.max(ring, 40))});
    }
    dark.push(row);
  }
  // global threshold from distribution of all bubble darkness values
  const all = dark.flat().map(b => b.v).sort((a,b) => a-b);
  const base = all[Math.floor(all.length*0.5)] || 0;
  const answers = [], flags = [];
  for(let i=0;i<n;i++){
    const vals = dark[i].map(b => b.v), order = [0,1,2,3].sort((a,b) => vals[b]-vals[a]);
    const top = vals[order[0]], second = vals[order[1]];
    const filled = top > Math.max(base + 0.18, 0.22);
    if(!filled){ answers.push(-1); flags.push('blank'); }
    else if(second > Math.max(base + 0.18, 0.22) && second > top*0.75){ answers.push(order[0]); flags.push('multi'); }
    else { answers.push(order[0]); flags.push(top - second < 0.12 ? 'unsure' : 'ok'); }
  }
  // overlay for visual verification
  const ctx = canvas.getContext('2d');
  ctx.lineWidth = Math.max(2, scale*0.5);
  pts.forEach(b => { ctx.strokeStyle = '#0a5cff'; ctx.strokeRect(b.cx-b.bw/2, b.cy-b.bh/2, b.bw, b.bh); });
  for(let i=0;i<n;i++) for(let j=0;j<4;j++){
    const b = dark[i][j], sel = answers[i] === j;
    ctx.beginPath(); ctx.arc(b.x, b.y, GRID.r*scale*1.15, 0, Math.PI*2);
    ctx.strokeStyle = sel ? (flags[i]==='ok' ? '#00a05a' : '#ffb400') : 'rgba(10,92,255,.35)';
    ctx.stroke();
  }
  return {answers, flags, preview: canvas.toDataURL('image/jpeg', 0.8)};
}
window.OMR = {sheetSVG, read};
})();
