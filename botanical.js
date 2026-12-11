/* A contact print made with light, a few curves, and a repeatable seed. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const W = 800, H = 1000;
  const pale = a => 'rgba(232,240,222,' + a + ')';
  const cool = a => 'rgba(146,195,214,' + a + ')';
  const ink = a => 'rgba(12,42,101,' + a + ')';
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));

  function hash(value) {
    let h = 2166136261;
    for (const char of String(value ?? 'wildflower')) {
      h = Math.imul(h ^ char.codePointAt(0), 16777619);
    }
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    return (h ^ (h >>> 15)) >>> 0;
  }

  function generator(h) {
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ h >>> 15, 1 | h);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function surface(w, h) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el;
  }

  function noiseField(r, cols, rows) {
    const v = Float32Array.from({ length: (cols + 1) * (rows + 1) }, () => r());
    return (x, y) => {
      const i = Math.floor(x * cols), j = Math.floor(y * rows);
      let u = x * cols - i, t = y * rows - j;
      u *= u * (3 - 2 * u);
      t *= t * (3 - 2 * t);
      const p = j * (cols + 1) + i;
      return mix(mix(v[p], v[p + 1], u), mix(v[p + cols + 1], v[p + cols + 2], u), t);
    };
  }

  function coat(c, r) {
    // Three scales of hand-coated emulsion: wash marks, small pools, and paper tooth.
    const paper = surface(400, 500);
    const p = paper.getContext('2d');
    const data = p.createImageData(paper.width, paper.height);
    const wash = noiseField(r, 4, 5), pool = noiseField(r, 24, 27);
    const brush = noiseField(r, 83, 8), edges = noiseField(r, 51, 60);
    const slip = r() * 3;
    for (let y = 0; y < paper.height; y++) {
      for (let x = 0; x < paper.width; x++) {
        const u = x / paper.width, v = y / paper.height;
        const brushX = clamp(u + .007 * Math.sin(v * 8 + slip), 0, .99999);
        const cloud = 17 * (wash(u, v) - .5) + 6 * (pool(u, v) - .5);
        const fiber = 3.6 * (brush(brushX, v) - .5) + 5 * (r() - .5);
        const d = Math.min(u, 1 - u, v, 1 - v);
        const edge = clamp(1 - d / (.004 + .012 * edges(u, v)), 0, 1);
        const light = cloud + fiber + 10 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
        const i = (y * paper.width + x) * 4;
        data.data[i] = 12 + .68 * light + edge * 15;
        data.data[i + 1] = 47 + light + edge * 14;
        data.data[i + 2] = 112 + 1.42 * light + edge * 12;
        data.data[i + 3] = 255;
      }
    }
    p.putImageData(data, 0, 0);
    c.drawImage(paper, 0, 0, W, H);
  }

  function line(c, pts, color, width) {
    c.beginPath();
    c.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  function stemPoint(p, t) {
    const s = 1 - t;
    return [0, 1].map(i => s*s*s*p[0][i] + 3*s*s*t*p[1][i] + 3*s*t*t*p[2][i] + t*t*t*p[3][i]);
  }

  function stalk(c, p, w, a) {
    const pts = [], left = [], right = [];
    for (let i = 0; i <= 35; i++) {
      const t = i / 35;
      const a0 = stemPoint(p, t), a1 = stemPoint(p, Math.min(t + .002, 1));
      const a2 = t === 1 ? stemPoint(p, .998) : a0;
      const angle = Math.atan2(a1[1] - a2[1], a1[0] - a2[0]) + Math.PI / 2;
      const rad = w * (1 - .53 * t) / 2;
      const nx = Math.cos(angle) * rad, ny = Math.sin(angle) * rad;
      left.push([a0[0] - nx, a0[1] - ny]);
      right.push([a0[0] + nx, a0[1] + ny]);
      pts.push(a0);
    }
    c.beginPath(); c.moveTo(...left[0]);
    for (const pt of left.slice(1)) c.lineTo(...pt);
    for (const pt of right.reverse()) c.lineTo(...pt);
    c.closePath(); c.fillStyle = cool(a); c.fill();
    line(c, left, pale(a * .76), Math.max(.55, w * .16));
    line(c, pts, pale(a * .37), Math.max(.45, w * .12));
  }

  // Finely divided leaves, each with its own arch and alternating divisions.
  function spray(c, r, x, y, angle, len, a, broad) {
    c.save(); c.translate(x, y); c.rotate(angle);
    const sway = (r() - .5) * len * .38;
    const axis = t => [len * t, sway * Math.sin(t * 2.3) - len * .14 * t*t];
    const axisPts = Array.from({length:20}, (_, i) => axis(i/19));
    const pairs = broad ? 8 : 13;
    for (let i = 1; i <= pairs; i++) {
      for (const side of [-1, 1]) {
        const t = (i - (side === 1 ? .45 : .12)) / (pairs + 1);
        const [bx, by] = axis(t);
        const f = Math.pow(Math.sin(t * Math.PI), .7) * (1 - t * .49);
        const l = len * (.22 + r() * .20) * f;
        const reach = l * (.64 + .25 * r());
        const off = side * l * (.54 + .33 * r());
        const ex = bx + reach, ey = by + off;
        const thickness = l * (broad ? .115 : .038) + .25;
        c.beginPath(); c.moveTo(bx, by);
        c.bezierCurveTo(bx + reach*.22, by + off*.12 + thickness, ex - reach*.26, ey + thickness, ex, ey);
        c.bezierCurveTo(ex - reach*.21, ey - thickness, bx + reach*.45, by + off*.23 - thickness, bx, by);
        c.fillStyle = pale(a * (.57 + r() * .3)); c.fill();
        if (broad) {
          line(c, [[bx,by], [bx+reach*.45,by+off*.39], [ex,ey]], cool(a*.56), .7);
        } else if (i < pairs - 2 && l > 11) {
          const mx = bx + reach * .47, my = by + off * .37;
          c.beginPath(); c.moveTo(mx, my);
          c.quadraticCurveTo(mx + reach * .06, my + off * .32, mx + reach * .27, my + off * .56);
          c.strokeStyle = pale(a*.72); c.lineWidth = .85; c.stroke();
        }
      }
    }
    line(c, axisPts, pale(a*.83), Math.max(.7, len*.012));
    c.restore();
  }

  // A pressed, lobed leaf. Its margins split and rejoin along a curved midrib.
  function leaf(c,r,x,y,angle,len,a,narrow) {
    c.save(); c.translate(x,y); c.rotate(angle);
    const bend=(r()-.38)*len*.73, flank=len*(narrow?.11:.19);
    const center=t=>[len*t,bend*(.17*t+.83*t*t)];
    const point=(t,side,extent)=>{
      const [px,py]=center(t);
      const w=flank*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.68)*extent;
      return [px-side*w*(bend/len)*t*.7,py+side*w];
    };
    const pts=[], veins=[];
    for(const side of [-1,1]){
      const half=[center(0)], n=narrow?6:8;
      for(let k=0;k<n;k++){
        const t=(k+.50+r()*.16)/n, v=(k+.86)/n;
        const edge=point(t,side,.76+.34*r()), dip=point(v,side,narrow?.64:.28+r()*.16);
        edge[0]+=len*.055*(1-t); half.push(edge,dip);
        veins.push([center(Math.max(0,t-.13)),point(t-.04,side,.42),edge]);
      }
      half.push(center(1)); pts.push(...(side===1?half.reverse():half));
    }
    c.beginPath();c.moveTo(...pts[0]);
    for(const pt of pts.slice(1))c.lineTo(...pt);
    c.closePath();
    const g=c.createLinearGradient(0,-flank,0,flank);
    g.addColorStop(0,cool(a*.64));g.addColorStop(.5,pale(a*.88));g.addColorStop(1,cool(a*.58));
    c.fillStyle=g;c.fill();
    for(const v of veins)line(c,v,ink(a*.47),.75);
    line(c,Array.from({length:18},(_,i)=>center(i/17)),pale(a),.96);
    c.restore();
  }

  function foliage(c, r, p, count, strength, kind) {
    const firstSide = r() > .5 ? 1 : -1;
    for (let n = 0; n < count; n++) {
      const t = .16 + n / count * .6 + r()*.022;
      const [x, y] = stemPoint(p, t);
      const sign = firstSide * (n % 2 ? -1 : 1);
      const len = (110 + r() * 75) * (1 - .55 * t);
      const angle = sign === 1 ? -.37 - r() * .64 : -Math.PI + .35 + r() * .68;
      if(kind===2 || (kind===1 && r()>.32)) {
        leaf(c,r,x,y,angle,len,strength,kind===1);
        if(kind===2 && n%2===0) {
          const at=stemPoint(p,t+.018);
          leaf(c,r,...at,angle+sign*.33,len*.63,strength*.78,false);
        }
      } else {
        spray(c,r,x,y,angle,len,strength,kind===1);
      }
    }
  }

  function petal(c, r, length, width, opacity, kind, tilted) {
    const lean = (r() - .5) * length * .32;
    const twist = r()*TAU, tipNoise = .012 + r()*.032;
    const scallops = kind === 2 ? 2.2 : (kind === 1 ? 1.5 : 3.1);
    const pec = (u) => 1 - (kind === 1 ? .24 : .16)*u*u
      + tipNoise*Math.cos(u*Math.PI*scallops + twist) + .012*Math.sin(u*15 + twist);
    function pt(t, u) {
      const expanded = Math.pow(Math.sin(t * 1.48), kind === 2 ? .73 : .9);
      return [length * t * (1 + (pec(u) - 1)*t*t),
        lean * t*t + width * u * expanded * (1 + .064*Math.sin(t*6 + u*2 + twist))
        + Math.sin(t*2.7+u)*t*u*tilted];
    }
    const outer = [];
    for(let i=0;i<=14;i++) outer.push(pt(i/14,-1));
    for(let i=1;i<=32;i++) outer.push(pt(1,-1+i/16));
    for(let i=13;i>=0;i--) outer.push(pt(i/14,1));
    c.beginPath(); c.moveTo(...outer[0]);
    for(const p of outer.slice(1)) c.lineTo(...p);
    c.closePath();
    const grad = c.createLinearGradient(0,0,length,lean);
    grad.addColorStop(0,cool(opacity*.39));
    grad.addColorStop(.22,pale(opacity*.66));
    grad.addColorStop(.62,pale(opacity*.87));
    grad.addColorStop(1,pale(opacity));
    c.fillStyle = grad; c.fill();
    line(c,outer.slice(13,48),pale(opacity*.63),.9);
    // Longitudinal pleats and capillaries fan out from the base of the corolla.
    const veins = kind === 1 ? 9 : 21;
    for(let i=0;i<veins;i++) {
      const u = -1 + 2*(i + .24 + r()*.48)/veins;
      const drift = (r() - .5)*.14, stop = .63+r()*.34;
      const pts=[];
      for(let j=0;j<=11;j++){
        const t=.09+(stop-.09)*j/11;
        pts.push(pt(t,u*(.37+.63*t)+drift*Math.sin(t*3)));
      }
      line(c,pts,i%4===0 ? pale(opacity*.57) : ink(opacity*(.15+r()*.17)),i%4===0?.76:.6);
      if (kind !== 1 && i%2 === 0) {
        const fork=[];
        for(let j=0;j<=5;j++){
          const t=.53+j*.077;
          fork.push(pt(t,u*(.37+.63*t)+drift*Math.sin(t*3)+(t-.53)*(u>0?.25:-.25)));
        }
        line(c,fork,ink(opacity*.15),.48);
      }
    }
  }

  function flower(c, r, x, y, radius, tilt, angle, kind, brightness) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(1,tilt);
    const n = kind===1 ? 18 : (kind===2 ? 6 : 8);
    const phase = r()*TAU;
    const count = kind===1 ? n*2 : n;
    for(let i=0;i<count;i++) {
      // Draw every alternate petal first, the natural overlap of a pressed whorl.
      const k = kind===1 ? i%n : (i*2 + Math.floor(i/(n/2)))%n;
      const angle = phase + TAU*(k + (kind===1 && i<n ? .5 : 0))/n + (r()-.5)*.18;
      const len=radius*(.81+r()*.25)*(kind===1 && i<n ? .89 : 1);
      const width=len*(kind===1 ? .142 : (kind===2 ? .59 : .382))*(.84+r()*.32);
      c.save(); c.rotate(angle);
      petal(c,r,len,width,(.55+.33*r())*brightness,kind,(r()-.5)*radius*.13);
      c.restore();
    }
    const core = radius*(kind===1 ? .235 : (kind===2 ? .19 : .146));
    const g = c.createRadialGradient(-core*.16,-core*.14,0,0,0,core*1.15);
    g.addColorStop(0,'#6d91aa'); g.addColorStop(.70,'#7096b3'); g.addColorStop(1,'#234878');
    c.beginPath(); c.ellipse(0,0,core,core*.96,.18,0,TAU); c.fillStyle=g; c.fill();
    const dots = Math.round(core*core*.76);
    const ro = r()*TAU;
    for(let i=0;i<dots;i++) {
      const d=core*Math.sqrt((i+.5)/dots);
      const theta=i*2.399963+ro+(r()-.5)*.13, size=(.35+.72*r())*(.84+d/core*.23);
      const cx=Math.cos(theta)*d, cy=Math.sin(theta)*d;
      c.beginPath(); c.ellipse(cx,cy,size*.81,size*1.34,theta,0,TAU);
      c.fillStyle = i%5===0 ? ink(.7) : pale(.37+r()*.6); c.fill();
    }
    if(kind===2){
      for(let i=0;i<65;i++){
        const th=i/65*TAU + r()*.04, d=core*(1.3+r()*.45);
        const far=[Math.cos(th)*d,Math.sin(th)*d];
        line(c,[[Math.cos(th)*core*.88,Math.sin(th)*core*.88],far],ink(.7),.8);
        c.beginPath(); c.ellipse(...far,1.35,2.2,th,0,TAU); c.fillStyle=pale(.94); c.fill();
      }
    }
    c.restore();
  }

  function bud(c,r,x,y,angle,size,a) {
    c.save(); c.translate(x,y); c.rotate(angle);
    const grad=c.createLinearGradient(-size,0,size,0);
    grad.addColorStop(0,cool(a*.72)); grad.addColorStop(.52,pale(a)); grad.addColorStop(1,cool(a*.45));
    c.beginPath(); c.moveTo(0,1);
    c.bezierCurveTo(-size*.8,-size*.3,-size*.79,-size*1.38,0,-size*1.85);
    c.bezierCurveTo(size*.88,-size*1.43,size*.67,-size*.38,0,1);
    c.fillStyle=grad; c.fill();
    for(let j=-2;j<=2;j++) {
      c.beginPath(); c.moveTo(0,0);
      c.quadraticCurveTo(j*size*.36,-size, j*size*.085,-size*(1.62+r()*.14));
      c.strokeStyle=ink(.38); c.lineWidth=.8; c.stroke();
    }
    for(const sign of [-1,1]) {
      c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(sign*size*.64,-size*.23,sign*size*.92,-size*.97);
      c.strokeStyle=pale(a*.84); c.lineWidth=1.3;c.stroke();
    }
    c.restore();
  }

  function texture(c,w,h,r) {
    const grain=surface(224,224), g=grain.getContext('2d');
    const d=g.createImageData(224,224);
    for(let i=0;i<d.data.length;i+=4) {
      const tone=r()<.52 ? 7 : 245;
      d.data[i]=tone;d.data[i+1]=tone;d.data[i+2]=tone;
      d.data[i+3]=Math.floor(2+Math.pow(r(),2.4)*27);
    }
    g.putImageData(d,0,0);
    c.save(); c.setTransform(1,0,0,1,0,0);
    c.scale(w/800,h/1000);
    c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,800,1000);
    for(let i=0;i<220;i++) {
      const x=r()*800, y=r()*1000, dx=(r()-.52)*5, dy=r()*2.1;
      line(c,[[x,y],[x+dx,y+dy]],i%3===0 ? ink(.21) : pale(.10+r()*.11),.4+r()*.55);
    }
    c.restore();
  }

  function render(canvas, seed) {
    const w=canvas.width, h=canvas.height;
    if(!w || !h) return;
    const value=hash(seed), r=generator(value);
    const c=canvas.getContext('2d');
    c.save();
    c.setTransform(w/W,0,0,h/H,0,0);
    c.globalAlpha=1; c.globalCompositeOperation='source-over';
    c.lineJoin='round'; c.lineCap='round';
    coat(c,generator(value^0x5f356495));
    const mirror=r()>.52;
    c.save();
    if(mirror) { c.translate(W,0); c.scale(-1,1); }
    const kind=value%3, j=(n)=>(r()-.5)*n;
    const spec=[
      {root:376, x:158+j(34), y:424+j(52), rad:67+j(15), tilt:.63+r()*.22, lean:-.56, strength:.82},
      {root:325, x:578+j(54), y:402+j(51), rad:110+j(18), tilt:.71+r()*.20, lean:.40, strength:1},
      {root:510, x:304+j(65), y:174+j(53), rad:134+j(17), tilt:.80+r()*.14, lean:-.20, strength:1},
      {root:482, x:391+j(65), y:591+j(45), rad:63+j(15), tilt:.45+r()*.18, lean:.32, strength:.88}
    ];
    const buds=[
      [361,114+j(29),262+j(42),-.53,14],
      [332,664+j(32),200+j(48),.43,15],
      [449,509+j(38),111+j(40),.58,10],
      [425,708+j(32),581+j(36),.74,12],
      [446,115+j(42),698+j(35),-.91,13]
    ];
    for(let i=0;i<buds.length;i++) {
      const [root,x,y,ang,size]=buds[i];
      const p=[[root+j(116),1046],[root+j(130),806+j(75)],[x-Math.sin(ang)*68,y+89+j(46)],[x,y]];
      const alpha=.46+r()*.21;
      stalk(c,p,2.7+r()*1.25,alpha);
      foliage(c,r,p,3,alpha*.87,kind);
      bud(c,r,x,y,ang,size,alpha+.16);
      if(i===0 || i===3) {
        const t=.68+r()*.07, at=stemPoint(p,t);
        const tip=[x+(i===0?1:-1)*(39+r()*30), y+38+r()*34];
        const curve=[at,[at[0]+(tip[0]-at[0])*.6,at[1]-22],[tip[0]-7,tip[1]+40],tip];
        stalk(c,curve,2.1,alpha);
        bud(c,r,...tip,ang*.4,size*.69,alpha);
      }
    }
    for(let i=0;i<spec.length;i++) {
      const s=spec[i], root=s.root+j(45);
      const p=[[root,1045],[root+j(142),816+j(76)],[s.x-Math.sin(s.lean)*(71+r()*90),s.y+109+r()*79],[s.x,s.y]];
      stalk(c,p,4.2+r()*1.65,s.strength*.95);
      foliage(c,r,p,i===2 ? 6 : 4,s.strength*(.66+r()*.23),kind);
    }
    for(const s of spec) flower(c,r,s.x,s.y,s.rad,s.tilt,s.lean+j(.38),kind,s.strength);
    c.restore();
    texture(c,w,h,generator(value^0x9e3779b9));
    c.restore();
  }

  window.BloomArt=Object.freeze({render});
})();
