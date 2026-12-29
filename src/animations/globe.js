// Natural Earth 1:110m land (public domain). Rows: latitude, then coastline pairs in tenths of a degree.
import rows from './land.json';

const { sin, cos, PI, hypot, abs } = Math;
const rad = PI / 180;
const tau = PI * 2;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const sphere = (lat, lon) => [cos(lat * rad) * sin(lon * rad), -sin(lat * rad), cos(lat * rad) * cos(lon * rad)];
const sample = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

// Representative data center metros. Links are illustrative.
const cities = [
  ['Ashburn',39,-77], ['São Paulo',-23,-46], ['London',51,-.1], ['Frankfurt',50,8],
  ['Bogotá',4.7,-74], ['Dallas',33,-97], ['Singapore',1,104], ['Tokyo',36,140],
  ['Sydney',-34,151], ['Mumbai',19,73], ['Dubai',25,55], ['Cape Town',-34,18],
  ['Lagos',6,3], ['Madrid',40,-4], ['Seattle',48,-122], ['Santiago',-33,-71],
  ['Hong Kong',22,114], ['Los Angeles',34,-118], ['Seoul',37,127], ['Nairobi',-1,37],
];
const hubs = cities.map(([, lat, lon]) => sphere(lat, lon));
const routes = [[0,1],[0,2],[0,4],[0,5],[0,13],[1,4],[1,12],[1,15],[1,11],[2,3],[2,12],[3,10],
  [3,13],[4,15],[5,14],[5,17],[6,8],[6,9],[6,16],[7,14],[7,18],[7,8],[8,17],[9,10],[9,19],
  [10,19],[11,19],[12,19],[12,13],[14,17],[16,18],[16,7],[17,15],[6,11],[10,6],[7,17]]
  .map(([a,b]) => sample(44, t => {
    const p = hubs[a].map((v,i) => v * (1-t) + hubs[b][i] * t);
    const scale = (1 + .21 * sin(PI*t)) / hypot(...p);
    return p.map(v => v * scale);
  }));
const land = [];
for (const [lat,...edges] of rows) {
  const step = 1.06 / cos(lat * rad);
  for (let i=0; i<edges.length; i+=2) {
    for (let x=Math.ceil(edges[i]/10/step)*step; x<edges[i+1]/10; x+=step) land.push(sphere(lat,x));
  }
}
const grid = [];
for (let y=-75; y<=75; y+=15) grid.push(sample(120,t=>sphere(y,t*360)));
for (let x=0; x<360; x+=15) grid.push(sample(60,t=>sphere(t*180-90,x)));

const panel = document.querySelector('.orbit');
const canvas = panel.querySelector('canvas');
const ctx = canvas.getContext('2d');
const spin = panel.querySelector('[data-spin]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const es = document.documentElement.lang === 'es';
let running = !reduced.matches, visible = false, drag, frame, last = 0, time = 0;
let yaw = 37 * rad, tilt = 14 * rad, zoom = 0, w, h, radius, compact;
const stars = sample(330, i => [i*937.71%1, i*i*693.15%1, .25 + i*37%1]);

function dot(x,y,r,color) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,tau);
  ctx.fillStyle = color;
  ctx.fill();
}

function trace(points, color, width = 1) {
  ctx.beginPath();
  let connected = false;
  for (const p of points) {
    if (!p) { connected = false; continue; }
    if (connected) ctx.lineTo(p.x,p.y);
    else ctx.moveTo(p.x,p.y);
    connected = true;
  }
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function satellite(p, angle) {
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.rotate(angle);
  ctx.scale(compact ? .68 : 1, compact ? .68 : 1);
  ctx.shadowBlur = 9;
  ctx.shadowColor = '#47cfff';
  ctx.fillStyle = '#e1ffff';
  ctx.fillRect(-12,-1,24,2);
  ctx.fillRect(-4,-6,8,12);
  ctx.fillStyle = '#55e2ef';
  ctx.fillRect(-3,-4,6,7);
  for (const x of [-23,8]) {
    ctx.fillStyle = '#0c5aa1';
    ctx.fillRect(x,-5,15,10);
    ctx.strokeStyle = '#83ecff';
    ctx.lineWidth = .8;
    ctx.strokeRect(x,-5,15,10);
    for (let i=1;i<3;i++) ctx.strokeRect(x+5*i,-5,0,10);
    ctx.strokeRect(x,0,15,0);
  }
  ctx.beginPath();
  ctx.arc(0,7,5,PI,tau);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
}

function draw() {
  if (!w) return;
  ctx.clearRect(-w/2,-h/2,w,h);
  for (const [x,y,s] of stars) {
    ctx.fillStyle = s>.95 ? '#b1f6ff' : '#8fc7ff66';
    ctx.fillRect((x-.5)*w,(y-.5)*h,s*1.3,s*1.3);
  }
  const r = radius = h * (compact ? .335 : .382) * (1 + zoom*.15);
  const sy = sin(yaw), cy = cos(yaw), st = sin(tilt), ct = cos(tilt);
  function project([x,y,z]) {
    const depth = z*cy - x*sy;
    return { x:r*(x*cy+z*sy), y:r*(y*ct+depth*st), z:depth*ct-y*st };
  }
  const exposed = p => p.z>=0 || p.x*p.x+p.y*p.y>r*r ? p : null;
  const glow = ctx.createRadialGradient(0,0,r*.95,0,0,r*1.32);
  glow.addColorStop(0,'#00dfff99');
  glow.addColorStop(.32,'#00bfff28');
  glow.addColorStop(1,'#00aaff00');
  dot(0,0,r*1.32,glow);
  const sea = ctx.createRadialGradient(0,0,0,0,0,r);
  for (const [at,c] of [[0,'#083356'],[.72,'#062547'],[.90,'#08446c'],[.982,'#108eae'],[1,'#83ffff']]) sea.addColorStop(at,c);
  dot(0,0,r,sea);
  for (const line of grid) trace(line.map(v=>{const p=project(v); return p.z>0?p:null;}),'#51dafa47',.65);
  const size = Math.max(.95,r*.011);
  ctx.fillStyle = '#61efec';
  for (const v of land) {
    const p = project(v);
    if (p.z<=0) continue;
    const d = size*(.46+.54*p.z);
    ctx.fillRect(p.x-d/2,p.y-d/2,d,d);
  }
  for (const [i,path] of routes.entries()) {
    const line = path.map(v=>exposed(project(v)));
    trace(line,'#66ecffba',1);
    const packet = line[Math.floor((time*.32+i*.37)%1*line.length)];
    if (packet) dot(packet.x,packet.y,1.6,'#e0ffff');
  }
  const nodes = hubs.map(project);
  const satellites = [];
  for (const sign of [-1,1]) {
    const angle = sign*.39;
    const orbit = a => {
      const scale = r*(compact ? 1.49 : 1.89);
      const x = scale*cos(a), y = scale*.31*sin(a);
      return exposed({x:x*cos(angle)-y*sin(angle),y:x*sin(angle)+y*cos(angle),z:.95*scale/r*sin(a)});
    };
    trace(sample(180,t=>orbit(t*tau)),'#61caff68',.9);
    for (const offset of [0,PI]) {
      const p = orbit(time*.108+offset+(sign === 1 ? .38 : -.29));
      if (!p) continue;
      satellites.push(p);
      const nearest = nodes.filter(n=>n.z>0 && (n.x*p.x+n.y*p.y)/(r*r)+n.z*p.z>1)
        .sort((a,b)=>hypot(a.x-p.x,a.y-p.y)-hypot(b.x-p.x,b.y-p.y))[0];
      if (nearest) {
        ctx.setLineDash([3,4]);
        trace([p,nearest],'#ffd697b0');
        ctx.setLineDash([]);
      }
      satellite(p,angle);
    }
  }
  const labels = [];
  for (const [i,p] of nodes.entries()) {
    if (p.z<.05) continue;
    dot(p.x,p.y,8,'#ffb44438');
    dot(p.x,p.y,3.5,'#ffb84e');
    dot(p.x,p.y,1.8,'#fffbe7');
    if (p.z<.23 || abs(p.y)>h*.34) continue;
    const side = p.x<0?-1:1;
    const y = p.y*1.12;
    const x = (r+13)*side;
    const text = cities[i][0];
    ctx.font = (compact ? 10 : 12)+'px Consolas, monospace';
    const end = abs(x)+ctx.measureText(text).width+12;
    if (end>w/2 || labels.some(l=>l.side===side && abs(l.y-y)<25)) continue;
    if (satellites.some(s=>abs(s.y-y)<19 && s.x*side>abs(x)-23 && s.x*side<end+23)) continue;
    if (side>0 && y>h/2-54) continue;
    labels.push({side,y});
    trace([p,{x:x-11*side,y},{x,y}],'#c8f6ff85',.8);
    ctx.textAlign = side<0?'right':'left';
    ctx.fillStyle = '#e0faff';
    ctx.fillText(text,x+side*5,y+4);
  }
}

function tick(now) {
  if (!running || !visible || drag) return;
  frame = requestAnimationFrame(tick);
  if (now-last<32) return;
  const dt = Math.min((now-last)/1000,.065);
  last = now;
  yaw += dt*.052;
  time += dt;
  draw();
}
function sync() {
  cancelAnimationFrame(frame);
  spin.textContent = running ? 'Ⅱ' : '▶';
  spin.title = running ? (es?'Pausar':'Pause') : (es?'Reproducir':'Play');
  spin.setAttribute('aria-label',spin.title);
  draw();
  if (running && visible && !drag) frame = requestAnimationFrame(tick);
}
spin.onclick = () => { running = !running; sync(); };
reduced.onchange = () => { running = !reduced.matches; sync(); };
const buttons = panel.querySelectorAll('[data-zoom]');
function magnify(delta) {
  zoom = clamp(zoom+delta,-1,2);
  for (const b of buttons) b.disabled = zoom===-1 && b.dataset.zoom==='-1' || zoom===2 && b.dataset.zoom==='1';
  draw();
}
for (const b of buttons) b.onclick = () => magnify(Number(b.dataset.zoom));
canvas.onpointerdown = e => {
  if (!e.isPrimary || e.button!==0) return;
  canvas.setPointerCapture(e.pointerId);
  drag = e;
  sync();
};
canvas.onpointermove = e => {
  if (drag?.pointerId!==e.pointerId) return;
  yaw += (e.clientX-drag.clientX)/radius;
  tilt = clamp(tilt+(e.clientY-drag.clientY)/radius,-1.45,1.45);
  drag = e;
  draw();
};
canvas.onlostpointercapture = () => { drag = null; sync(); };
canvas.onkeydown = e => {
  switch (e.key) {
    case 'ArrowLeft': yaw-=.18; break;
    case 'ArrowRight': yaw+=.18; break;
    case 'ArrowUp': tilt=Math.max(-1.45,tilt-.14); break;
    case 'ArrowDown': tilt=Math.min(1.45,tilt+.14); break;
    case ' ': running=!running; break;
    case '+': magnify(1); break;
    case '-': magnify(-1); break;
    default: return;
  }
  e.preventDefault();
  sync();
};
panel.hidden = false;
new ResizeObserver(() => {
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  compact = w<=540;
  const dpr = Math.min(devicePixelRatio,2);
  canvas.width = Math.round(w*dpr);
  canvas.height = Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,canvas.width/2,canvas.height/2);
  draw();
}).observe(canvas);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
sync();
