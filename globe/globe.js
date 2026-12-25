// 地球儀の描画と操作。表示の中身（国名、色の値）は外から渡す。
import {geoOrthographic,geoNaturalEarth1,geoPath,geoContains,geoDistance,geoCentroid,geoArea,geoInterpolate,geoGraticule10,feature,mesh} from './globe-lib.js';

const D=180/Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=x=>((x+180)%360+360)%360-180;
export const COLORS={sea0:'#1f4a73',sea1:'#0f2942',grid:'rgba(170,205,235,.10)',line:'#0b1f33',subline:'rgba(11,31,51,.75)',
  on:'#6fa3cc',off:'#33475a',pick:'#ff8a6b',hover:'#ffffff',ink:'#ffffff',halo:'#0b1f33',
  '2':'#d9ecfa','1':'#5b95c6',n:'#2a3f53',x:'#2a3f53',e:'#8a98a5',p:'#8a98a5'};

// 経緯度の列を、球面上の点（x,y,z）の列に直す。長い辺は、緯線に沿うように2度以内に割る
const pack=ring=>{const o=[];const put=(l,b)=>{l/=D;b/=D;o.push(Math.cos(b)*Math.cos(l),Math.cos(b)*Math.sin(l),Math.sin(b))};
  ring.forEach((q,i)=>{if(i){const p=ring[i-1],n=Math.ceil(Math.max(Math.abs(q[0]-p[0]),Math.abs(q[1]-p[1]))/2);if(Math.abs(q[0]-p[0])<180)for(let k=1;k<n;k++)put(p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n)}put(q[0],q[1])});return new Float32Array(o)};

// Firefoxでは、画像処理装置（GPU）に描かせたcanvasが丸ごと消えることがある。willReadFrequently を付けると装置を使わずに描く
const CTX=globalThis.CSS?.supports('-moz-appearance','none')?{willReadFrequently:true}:undefined;

export class Globe{
  constructor(canvas,opt){
    this.cv=canvas;this.top=opt.top;this.cx=canvas.getContext('2d',CTX);this.o=opt;
    this.v={lon:135,lat:22,k:1};this.flat=false;this.spin=false;this.sel='';this.hov=null;this.group=new Set;this.value=null;
    this.coarse=null;this.fine=null;this.sub=null;this.points=[];this.dirty=true;this.visible=true;this.moving=0;this.slow=0;this.costs=[];
    this.patterns={};this.initPointer();
    this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(canvas);
    this.io=new IntersectionObserver(e=>{this.visible=e[e.length-1].isIntersecting;this.wake()});this.io.observe(canvas);
    document.addEventListener('visibilitychange',()=>this.wake());
    this.resize();
  }
  // ---- 地図データ ----
  prepare(t,key){
    const list=[];
    for(const layer of key)for(const f of feature(t,t.objects[layer]).features){
      const c=geoCentroid(f),pr=f.properties;let r=0;
      const walk=a=>typeof a[0]==='number'?(r=Math.max(r,geoDistance(c,a))):a.forEach(walk);walk(f.geometry.coordinates);
      // 群島は、いちばん大きな島の大きさで点にするかを決め、代表点が海に落ちるときはその島へ移す
      const big=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(q=>({type:'Polygon',coordinates:q})).map(q=>[geoArea(q),q]).sort((a,b)=>b[0]-a[0])[0],size=Math.sqrt(big[0]/Math.PI);
      let at=pr.at||c;if(!geoContains(f,at)){at=geoCentroid(big[1]);if(!geoContains(f,at)){const v=big[1].coordinates[0];at=v.map(q=>[geoDistance(q,at),q]).sort((a,b)=>a[0]-b[0])[0][1]}}
      list.push({f,layer,t:pr.t,j:pr.j||'',n:pr.n,rel:pr.rel||[],at,c,r,size,
        rings:(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).flat().map(pack)});
    }
    const lines=[];
    for(const layer of key)for(const l of mesh(t,t.objects[layer],layer==='c'?undefined:(a,b)=>layer==='d'||a!==b).coordinates){
      const c=l[l.length>>1];let r=0;for(const p of l)r=Math.max(r,geoDistance(c,p));lines.push({layer,l,c,r,v:pack(l)});
    }
    return{list,lines};
  }
  setMap(which,t){
    this[which]=this.prepare(t,which==='sub'?['s']:['c','d']);
    if(which==='sub'){this.subAt={};for(const g of this.sub.list)this.subAt[g.j]=g}
    else{
      this.at={};this.size={};
      for(const g of this[which].list)if(g.j&&g.layer==='c'){this.at[g.j]=g.at;this.size[g.j]=g.size}
      for(const p of t.points||[]){this.at[p.j]=p.at;this.size[p.j]=p.j==='eu'?.35:0}
      this.dots=Object.keys(this.at).filter(j=>j!=='eu');
    }
    this.wake();
  }
  has(j){return !!(this.at?.[j]||this.subAt?.[j])}
  anchor(j){return this.at?.[j]||this.subAt?.[j]?.at}
  near(j,n){const a=this.anchor(j);if(!a||j==='eu')return[];
    return this.dots.filter(k=>k!==j).map(k=>[k,geoDistance(a,this.at[k])]).sort((x,y)=>x[1]-y[1]).slice(0,n).map(x=>x[0])}
  subOn(){return !!this.sub&&(this.v.k>=2.6||this.o.family?.(this.sel))}

  // ---- 表示の状態 ----
  resize(){const r=this.cv.getBoundingClientRect();if(!r.width)return;this.w=r.width;this.h=r.height;this.wake()}
  setValue(fn){this.value=fn;this.wake()}
  setFlat(b){this.flat=b;this.v.k=1;this.wake()}
  setSpin(b){this.spin=b;this.last=0;this.o.onspin?.(b);this.wake()}
  select(j,group){this.sel=j;this.group=new Set(group||[]);this.wake()}
  proj(){
    const{lon,lat,k}=this.v,p=this.flat?geoNaturalEarth1():geoOrthographic(),w=this.w,h=this.h;
    this.R=(this.flat?Math.min(w/5.6,h/2.9):Math.min(w,h)*.47)*k;
    p.scale(this.R).translate([w/2,h/2]).rotate(this.flat?[-lon,0]:[-lon,-lat]).precision(this.busy()?1.5:.5);
    if(this.flat){const y=p([lon,lat])[1];p.translate([w/2,h/2+(k>1?h/2-y:0)])}
    if(k>1.2)p.clipExtent([[-4,-4],[w+4,h+4]]);
    return p;
  }
  busy(){return this.moving>performance.now()||this.anim||this.spin}
  cap(){return this.flat?9:Math.asin(Math.min(1,Math.hypot(this.w,this.h)/2/this.R))}
  seen(g,cap){return this.flat||geoDistance([this.v.lon,this.v.lat],g.c)<g.r+cap+.02}
  fly(j){
    const a=this.anchor(j);if(!a)return;this.setSpin(false);
    const s=this.subAt?.[j]&&!this.at[j]?this.subAt[j].size:this.size[j],base=(this.flat?Math.min(this.w/5.6,this.h/2.9):Math.min(this.w,this.h)*.47);
    const want=j==='eu'?2:clamp(Math.min(this.w,this.h)*.17/(Math.max(s,.012)*base),1.15,s<.004?5:7);
    const from={...this.v},to={lon:a[0],lat:a[1],k:want},path=geoInterpolate([from.lon,from.lat],[to.lon,to.lat]),dist=geoDistance([from.lon,from.lat],[to.lon,to.lat]);
    if(this.o.still){this.v=to;return this.wake()}
    this.anim={t0:0,ms:650+dist*350,f:u=>{const e=u<.5?4*(u**3):1-((-2*u+2)**3)/2,[x,y]=path(e),dip=Math.sin(Math.PI*e)*Math.min(.5,dist*.35);
      this.v={lon:x,lat:y,k:Math.max(1,Math.exp(Math.log(from.k)*(1-e)+Math.log(to.k)*e-dip))};if(u===1)this.v={...to}}};
    this.wake();
  }
  home(){this.setSpin(false);const f={...this.v},t={lon:135,lat:22,k:1},dl=wrap(t.lon-f.lon);
    if(this.o.still){this.v=t;return this.wake()}
    this.anim={t0:0,ms:800,f:u=>{const e=1-(1-u)**3;this.v={lon:wrap(f.lon+dl*e),lat:f.lat+(t.lat-f.lat)*e,k:Math.exp(Math.log(f.k)*(1-e))}}};this.wake()}
  zoom(m){if(!(m>0&&m<1e3))return;this.setSpin(false);this.anim=null;this.v.k=clamp(this.v.k*m,1,60);this.touchMove()}
  turn(dx,dy){this.setSpin(false);this.anim=null;this.v.lon=wrap(this.v.lon-dx/this.R*D);this.v.lat=clamp(this.v.lat+dy/this.R*D,-88,88);this.touchMove()}
  touchMove(){this.moving=performance.now()+140;clearTimeout(this.mt);this.mt=setTimeout(()=>this.wake(),160);this.wake()}

  // ---- 描画の輪。変化がない間は止まる ----
  wake(){this.dirty=true;if(!this.raf&&this.visible&&!document.hidden)this.raf=requestAnimationFrame(t=>this.tick(t))}
  tick(t){
    this.raf=0;if(!this.visible||document.hidden)return;
    // 自転だけのときは、こま数を抑える。描画に時間がかかる端末ほど間を空け、角度は経った時間から決めるので速さは変わらない
    const only=this.spin&&!this.anim&&!this.glide&&!this.drag&&this.moving<performance.now();
    if(only&&this.last&&t-this.last<(this.rest||30)){this.raf=requestAnimationFrame(t=>this.tick(t));return}
    const dt=this.last?Math.min(only?500:60,t-this.last):16;this.last=t;
    if(this.anim){this.anim.t0||=t;const u=Math.min(1,(t-this.anim.t0)/this.anim.ms),a=this.anim;a.f(u);if(u===1&&this.anim===a)this.anim=null;this.dirty=true}
    else if(this.glide&&!this.drag){const g=this.glide;this.v.lon=wrap(this.v.lon-g.x*dt/this.R*D);this.v.lat=clamp(this.v.lat+g.y*dt/this.R*D,-88,88);const f=Math.exp(-dt/220);g.x*=f;g.y*=f;if(Math.hypot(g.x,g.y)<.02)this.glide=null;this.touchMove()}
    else if(this.spin&&!this.drag){this.v.lon=wrap(this.v.lon-dt*.005*(this.o.still?.5:1));this.dirty=true} // 東向き（北を上にして左から右へ）
    if(this.dirty){this.dirty=false;const a=performance.now();this.draw();const c=performance.now()-a;
      // 描画に時間がかかる端末では、動く間だけ粗く描く。それでも遅ければ、自転のこまの間を空ける
      if(this.busy()){this.costs.push(c);if(this.costs.length>20){const s=[...this.costs].sort((x,y)=>x-y)[10];if(this.slow&&s>34){this.slow=2;this.rest=Math.min(400,s*3)}else if(s>14&&!this.slow)this.slow=1;this.costs=[]}}}
    if(this.anim||this.glide||this.spin||this.dirty)this.raf||=requestAnimationFrame(t=>this.tick(t));else this.last=0;
  }
  // 球の投影を自前で計算する（毎こま数万点になるため）。裏側の点は円の外へ逃がし、円で切り抜く
  turnTo(){const a=this.v.lon/D,b=this.v.lat/D,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    this.m=[-sa,ca,0,-sb*ca,-sb*sa,cb,cb*ca,cb*sa,sb]}
  run(v,close){const c=this.cx,m=this.m,R=this.R,X=this.w/2,Y=this.h/2;let was=true,pen=false;
    for(let i=0;i<v.length;i+=3){const a=v[i],b=v[i+1],d=v[i+2],z=m[6]*a+m[7]*b+m[8]*d,front=z>=0,s=front?R:R/Math.max(1+z,.0005);
      const x=X+(m[0]*a+m[1]*b)*s,y=Y-(m[3]*a+m[4]*b+m[5]*d)*s;
      if(!i)c.moveTo(x,y);else if(close||front||was)c.lineTo(x,y);else c.moveTo(x,y);was=front}}
  trace(gs,path){if(this.flat){for(const g of gs)path(g.f);return}
    const back=[wrap(this.v.lon+180),-this.v.lat];let turned=false;
    for(const g of gs){for(const r of g.rings)this.run(r,true);if(geoDistance(back,g.c)<=g.r&&geoContains(g.f,back))turned=!turned}
    // 真裏の点を含む国は内と外が逆になるので、外枠を足して戻す
    if(turned){const Q=this.R*100;this.cx.rect(-Q,-Q,2*Q,2*Q)}}
  hatch(c,cat,dpr){const k=cat+dpr;return this.patterns[k]||=(()=>{const n=7*dpr|0,p=document.createElement('canvas');p.width=p.height=n;const x=p.getContext('2d');
    x.fillStyle=COLORS[cat];x.fillRect(0,0,n,n);x.strokeStyle='#8ba4b9';x.lineWidth=1.1*dpr;x.beginPath();
    if(cat==='n'){x.moveTo(-1,n+1);x.lineTo(n+1,-1);x.moveTo(-1,1);x.lineTo(1,-1);x.moveTo(n-1,n+1);x.lineTo(n+1,n-1);x.stroke()}
    else{x.fillStyle='#ffb59f';x.arc(n/2,n/2,1.3*dpr,0,7);x.fill()}
    const pt=c.createPattern(p,'repeat');pt.setTransform(new DOMMatrix().scale(1/dpr));return pt})()}
  fill(cat,dpr){return cat==='n'||cat==='x'?this.hatch(this.cx,cat,dpr):COLORS[cat]||COLORS.off}
  cat(g){if(g.t!=='j')return'off';const v=this.value;if(!v)return'on';const c=v(g.j);return c===''||c==null?(g.layer==='s'?'':'off'):c}
  draw(){
    const map=(this.busy()&&(this.flat||this.v.k<(this.slow===2?6:2.5))?this.coarse:this.fine)||this.coarse||this.fine,c=this.cx,w=this.w,h=this.h;if(!w)return;
    const dpr=(this.busy()&&this.slow===2?.8:Math.min(devicePixelRatio||1,2)/(this.slow&&this.busy()?1.6:1)),W=Math.round(w*dpr),H=Math.round(h*dpr);
    if(this.cv.width!==W||this.cv.height!==H){this.cv.width=W;this.cv.height=H}
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    const p=this.p=this.proj(),path=geoPath(p,c),R=this.R,cx=w/2,cy=h/2;
    const sphere=()=>{c.beginPath();this.flat?path({type:'Sphere'}):c.arc(cx,cy,R,0,7)};
    if(!this.flat&&R<Math.hypot(w,h)){const g=c.createRadialGradient(cx,cy,R*.98,cx,cy,R*1.07);g.addColorStop(0,'rgba(127,178,221,.45)');g.addColorStop(1,'rgba(127,178,221,0)');c.fillStyle=g;c.beginPath();c.arc(cx,cy,R*1.07,0,7);c.fill()}
    let sea=COLORS.sea1;if(!this.flat){sea=c.createRadialGradient(cx-R*.35,cy-R*.4,R*.05,cx,cy,R);sea.addColorStop(0,COLORS.sea0);sea.addColorStop(1,COLORS.sea1)}
    sphere();c.fillStyle=sea;c.fill();
    if(this.v.k<12){c.beginPath();path(this.grat||=geoGraticule10());c.strokeStyle=COLORS.grid;c.lineWidth=.7;c.stroke()}
    if(!map)return;
    this.turnTo();c.save();sphere();c.clip();
    const cap=this.cap(),subs=this.subOn(),items=map.list.filter(g=>this.seen(g,cap)),sub=subs?this.sub.list.filter(g=>this.seen(g,cap)):[];
    const paint=list=>{const by={};for(const g of list){const k=this.cat(g);if(k)(by[k]||=[]).push(g)}
      for(const k in by){c.beginPath();this.trace(by[k],path);c.fillStyle=this.fill(k,dpr);c.fill('evenodd')}};
    paint(items.filter(g=>g.layer==='c'));if(this.value)paint(sub);
    const lit=[...items,...sub].filter(g=>g.j&&(g.j===this.sel||this.group.has(g.j)));
    if(lit.length&&!this.value){c.beginPath();this.trace(lit,path);c.fillStyle=COLORS.pick;c.fill('evenodd')}
    paint(items.filter(g=>g.layer==='d'));
    const stroke=(ls,col,lw)=>{c.beginPath();for(const l of ls)if(this.flat)path({type:'LineString',coordinates:l.l});else if(geoDistance([this.v.lon,this.v.lat],l.c)<l.r+cap+.02)this.run(l.v,false);c.strokeStyle=col;c.lineWidth=lw;c.stroke()};
    c.lineJoin='round';
    if(subs)stroke(this.sub.lines,COLORS.subline,.7);
    stroke(map.lines.filter(l=>l.layer==='c'),COLORS.line,this.v.k>2?1.1:.8);
    c.setLineDash([3,3]);stroke(map.lines.filter(l=>l.layer==='d'),'#a9bccb',.8);c.setLineDash([]);
    if(lit.length&&this.value){c.beginPath();this.trace(lit,path);c.strokeStyle=COLORS.halo;c.lineWidth=5;c.stroke();c.strokeStyle=COLORS.pick;c.lineWidth=2.4;c.stroke()}
    if(!this.flat){const g=c.createRadialGradient(cx-R*.35,cy-R*.4,R*.35,cx,cy,R*1.02);g.addColorStop(0,'rgba(6,16,28,0)');g.addColorStop(.7,'rgba(6,16,28,.10)');g.addColorStop(1,'rgba(6,16,28,.55)');sphere();c.fillStyle=g;c.fill()}
    c.restore();
    this.drawDots(c,p,cap,dpr);if(this.v.k>1.9||this.sel)this.labels(c,p,cap,subs);
    this.mark();this.o.ondraw?.(this);
  }
  // 指している国の縁取りは、重い地図を描き直さずに済むよう別の層に描く
  mark(){const t=this.top,g=this.hov;if(!t)return;if(!g&&!this.marked)return;this.marked=!!g;const d=Math.min(devicePixelRatio||1,2),W=Math.round(this.w*d),H=Math.round(this.h*d);if(t.width!==W||t.height!==H){t.width=W;t.height=H}
    const c=t.getContext('2d',CTX),old=this.cx;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,this.w,this.h);if(!g||!this.p)return;
    c.strokeStyle=COLORS.hover;c.lineWidth=1.8;const q=g.f?null:this.shown?.find(s=>s.j===g.j);
    if(q){c.lineWidth=2;c.beginPath();c.arc(q.x,q.y,7,0,7);c.stroke();return}
    if(!g.f)return;c.save();c.beginPath();if(!this.flat){c.arc(this.w/2,this.h/2,this.R,0,7);c.clip();c.beginPath()}
    this.cx=c;this.flat?geoPath(this.p,c)(g.f):g.rings.forEach(r=>this.run(r,true));this.cx=old;c.stroke();c.restore()}
  xy(a,p,cap,edge=1.5){if(!this.flat&&geoDistance([this.v.lon,this.v.lat],a)>Math.min(cap+.01,edge))return null;const q=p(a);return q&&q[0]>-9&&q[1]>-9&&q[0]<this.w+9&&q[1]<this.h+9?q:null}
  drawDots(c,p,cap,dpr){
    this.shown=[];if(!this.dots)return;
    for(const j of this.dots){if(this.size[j]*this.R>3.6)continue;const q=this.xy(this.at[j],p,cap);if(!q)continue;
      const on=j===this.sel||this.group.has(j),cat=this.value?this.value(j)||'off':'on',r=on?6:3.8;this.shown.push({j,x:q[0],y:q[1]});
      c.beginPath();c.arc(q[0],q[1],r+1.4,0,7);c.fillStyle=COLORS.halo;c.fill();c.beginPath();c.arc(q[0],q[1],r,0,7);
      if((cat==='n'||cat==='x')){c.fillStyle=COLORS[cat];c.fill();c.strokeStyle=cat==='n'?'#8ba4b9':'#ffb59f';c.lineWidth=1.4;c.stroke()}
      else{c.fillStyle=on&&!this.value?COLORS.pick:this.value?COLORS[cat]:'#a9d0ee';c.fill()}
      if(on){c.strokeStyle=COLORS.pick;c.lineWidth=2;c.stroke()}}
  }
  labels(c,p,cap,subs){
    const name=this.o.name,boxes=[],list=[];
    for(const j of this.dots){if(subs&&j==='us')continue;const s=this.size[j]*this.R;if(j===this.sel||s>17||(s<=3.6&&this.v.k>3.4)||(s>3.6&&this.v.k>5))list.push([j,this.at[j],j===this.sel?1e9:s,s<=3.6])}
    if(subs)for(const g of this.sub.list){const s=g.size*this.R;if(g.j===this.sel||s>13)list.push([g.j,g.at,g.j===this.sel?1e9:s,false])}
    c.font='500 13px "Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif';c.textBaseline='middle';c.lineJoin='round';const done=new Set;
    for(const[j,a,s,dot]of list.sort((x,y)=>y[2]-x[2])){if(done.has(j)||boxes.length>70)continue;const q=this.xy(a,p,cap,1.2);if(!q)continue;
      const t=name(j),w=c.measureText(t).width,x=dot?q[0]+9:q[0]-w/2,y=q[1],b=[x-3,y-9,x+w+3,y+9];
      if(boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))continue;boxes.push(b);done.add(j);
      c.strokeStyle='rgba(11,31,51,.85)';c.lineWidth=3.5;c.strokeText(t,x,y);c.fillStyle='#fff';c.fillText(t,x,y)}
  }

  // ---- 位置から国・地域を引く ----
  pick(x,y,touch){
    if(!this.p||!this.coarse&&!this.fine)return null;
    let best=null,bd=touch?20:12;for(const d of this.shown||[]){const e=Math.hypot(d.x-x,d.y-y);if(e<bd){bd=e;best=d}}
    let g=null;const inside=this.flat||Math.hypot(x-this.w/2,y-this.h/2)<this.R;
    if(inside){const ll=this.p.invert([x,y]);if(ll&&ll.every(isFinite)){
      const m=(this.fine||this.coarse).list,hit=l=>l.find(g=>geoDistance(ll,g.c)<=g.r+.001&&geoContains(g.f,ll));
      g=hit(m.filter(g=>g.layer==='d'))||(this.subOn()&&hit(this.sub.list))||hit(m.filter(g=>g.layer==='c'))||null}}
    if(best&&(!g||bd<(touch?12:7)))return{j:best.j,t:'j',rel:[]};
    return g?{j:g.j,t:g.t,n:g.n,rel:g.rel,f:g.f,c:g.c,r:g.r,rings:g.rings}:null;
  }
  initPointer(){
    const c=this.cv,ps=new Map;let start=null,pinch=0;const at=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    const gap=()=>{const[a,b]=[...ps.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
    c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);ps.set(e.pointerId,at(e));this.glide=null;this.active=true;
      if(ps.size===1)start={p:at(e),far:false};else{pinch=gap();if(start)start.far=true}this.drag=true});
    c.addEventListener('pointermove',e=>{const q=at(e);
      if(!ps.has(e.pointerId)){if(e.pointerType!=='touch'){this.pend=q;if(!this.hf)this.hf=requestAnimationFrame(()=>{this.hf=0;this.pend&&this.hover(this.pick(...this.pend),this.pend)})}return}
      const o=ps.get(e.pointerId);ps.set(e.pointerId,q);
      if(ps.size===2){const g=gap();if(pinch)this.zoom(g/pinch);pinch=g;this.turn((q[0]-o[0])/2,(q[1]-o[1])/2);return}
      if(start&&!start.far&&Math.hypot(q[0]-start.p[0],q[1]-start.p[1])<(e.pointerType==='touch'?9:4))return;
      if(start&&!start.far){start.far=true;this.hover(null)}
      const dx=q[0]-o[0],dy=q[1]-o[1],t=performance.now(),dt=Math.max(8,t-(this.pt||t));this.pt=t;this.vel={x:dx/dt,y:dy/dt,t};this.turn(dx,dy)});
    const up=e=>{if(!ps.delete(e.pointerId))return;pinch=0;if(ps.size)return;this.drag=false;
      if(e.type==='pointerup'&&start&&!start.far){const q=at(e),g=this.pick(...q,e.pointerType==='touch');this.setSpin(false);this.hover(null);this.o.onpick?.(g)}
      else if(this.vel&&performance.now()-this.vel.t<60&&!this.o.still){this.glide={x:clamp(this.vel.x,-2,2),y:clamp(this.vel.y,-2,2)};this.wake()}
      start=null;this.vel=null};
    c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
    c.addEventListener('pointerleave',()=>{this.pend=null;this.hover(null);if(!ps.size)this.active=false});
    // 画面の縦送りを奪わないよう、地球儀に触れるまではホイールで拡大しない
    c.addEventListener('wheel',e=>{if(!this.active&&!e.ctrlKey){this.o.onhint?.();return}e.preventDefault();this.pend=null;this.hover(null); // 拡大の間は国の縁取りを消す。次に指したときに付け直す
      this.zoom(Math.exp(clamp(-e.deltaY*(e.deltaMode?.05:e.ctrlKey?.01:.0016),-.7,.7)))},{passive:false});
    c.addEventListener('keydown',e=>{const s=60,k={ArrowLeft:()=>this.turn(s,0),ArrowRight:()=>this.turn(-s,0),ArrowUp:()=>this.turn(0,s),ArrowDown:()=>this.turn(0,-s),'+':()=>this.zoom(1.3),'=':()=>this.zoom(1.3),'-':()=>this.zoom(1/1.3),'0':()=>this.home()}[e.key];if(k&&!e.ctrlKey&&!e.metaKey){e.preventDefault();k()}});
  }
  hover(g,q){if(this.anim&&g)return;const same=(g?.j||g?.n||'')===(this.hov?.j||this.hov?.n||'');this.hov=g;this.cv.style.cursor=g?'pointer':'grab';this.o.onhover?.(g,q);if(!same)this.mark()}
}
