// Weitere Zeichenwerkzeuge wie in TradingView: Kanäle und Pitchforks, Fibonacci- und Gann-Werkzeuge, Muster, Elliott, Zyklen,
// Prognosen, Volumen, Formen, Text und Notizen, Emojis. chart-core.js ruft DW2.draw / DW2.hit auf, wenn es den Typ selbst nicht kennt.
// Alle Werkzeuge rechnen in Bildschirm-Pixeln (P = Punkte als {x,y}); Info-Kästchen lassen sich verschieben (d.lx / d.ly, siehe H.box).
"use strict";
window.DW2=(()=>{
const FIBL=[0,.236,.382,.5,.618,.786,1],TAU=Math.PI*2;
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y),mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const far=(a,b,len=6000)=>{const d=dist(a,b)||1;return{x:a.x+(b.x-a.x)/d*len,y:a.y+(b.y-a.y)/d*len}};
const segD=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let t=l?((x-a.x)*dx+(y-a.y)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)};
const pct=v=>(v*100).toFixed(1).replace(".",",").replace(",0","");
function poly(H,pts,c,w,ds,close,fill){const x=H.ctx;if(pts.length<2)return;x.beginPath();x.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)x.lineTo(pts[i].x,pts[i].y);if(close)x.closePath();
  if(fill){x.fillStyle=fill;x.fill()}x.strokeStyle=c;x.lineWidth=w;x.setLineDash(ds||[]);x.stroke();x.setLineDash([])}
function arrowHead(H,a,b,c,s=10){const x=H.ctx,an=Math.atan2(b.y-a.y,b.x-a.x);x.fillStyle=c;x.beginPath();x.moveTo(b.x,b.y);x.lineTo(b.x-s*Math.cos(an-.45),b.y-s*Math.sin(an-.45));x.lineTo(b.x-s*Math.cos(an+.45),b.y-s*Math.sin(an+.45));x.closePath();x.fill()}
function small(H,t,x,y,c,al){const k=H.ctx;k.font='600 10px "JetBrains Mono",monospace';k.textAlign=al||"left";k.textBaseline="middle";k.fillStyle=c;k.fillText(t,x,y)}
// Beschriftete Punkte (Muster, Elliott): Kreis mit Buchstabe über bzw. unter dem Punkt
function labels(H,P,lab,c){const k=H.ctx;P.forEach((q,i)=>{const t=lab[i];if(!t)return;const pv=P[i-1]||P[i+1],up=pv?q.y<=pv.y:true,y=q.y+(up?-14:14);
  k.beginPath();k.arc(q.x,y,8.5,0,TAU);k.fillStyle=H.th.bg;k.fill();k.strokeStyle=c;k.lineWidth=1.5;k.stroke();k.font='700 10px "JetBrains Mono",monospace';k.textAlign="center";k.textBaseline="middle";k.fillStyle=c;k.fillText(t,q.x,y+.5)})}
// Textkasten (mehrzeilig) an Position x,y – verschiebbar über d.lx/d.ly, wird für Treffer und Ziehen gemerkt
function tbox(H,d,lines,x,y,c,opt={}){const k=H.ctx,fs=+d.fs||opt.fs||11;k.font=`${opt.bold?"700":"600"} ${fs}px ${opt.mono===false?"Archivo,system-ui,sans-serif":'"JetBrains Mono",monospace'}`;
  const tw=Math.max(...lines.map(t=>k.measureText(t).width)),lh=fs+4,w=tw+12,h=lines.length*lh+6,b=H.box(d,x,y,w,h,opt.anchor);
  k.fillStyle=opt.fill||H.th.bg;k.globalAlpha=opt.fill?1:.9;if(opt.round){k.beginPath();k.roundRect?k.roundRect(b.x,b.y,w,h,8):k.rect(b.x,b.y,w,h);k.fill()}else k.fillRect(b.x,b.y,w,h);k.globalAlpha=1;
  if(!opt.noStroke){k.strokeStyle=c;k.lineWidth=1;if(opt.round){k.beginPath();k.roundRect?k.roundRect(b.x+.5,b.y+.5,w-1,h-1,8):k.rect(b.x+.5,b.y+.5,w-1,h-1);k.stroke()}else k.strokeRect(b.x+.5,b.y+.5,w-1,h-1)}
  k.textAlign="left";k.textBaseline="middle";lines.forEach((t,i)=>{k.fillStyle=opt.txt||(i?H.th.txt:c);k.fillText(t,b.x+6,b.y+3+lh*i+lh/2)});return b}
// Preise der Kerzen und Zeichnungen sind schon in der Anzeige-Währung umgerechnet
const IDX=(H,t)=>H.tIdx(H.k,t,H.tf),XI=(H,i)=>(i-H.L.from+.5)*H.L.cw;

const D={},HIT={};
// ---------- Linien ----------
D.tang=(H,d,P,c,w,ds)=>{if(P.length<2)return;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);H.ln(P[0].x,P[0].y,P[0].x+70,P[0].y,H.ra(c,.6),1,[4,4]);
  const a=Math.atan2(-(P[1].y-P[0].y),P[1].x-P[0].x),k=H.ctx;k.beginPath();k.strokeStyle=c;k.lineWidth=1;k.arc(P[0].x,P[0].y,34,Math.min(0,-a),Math.max(0,-a));k.stroke();
  tbox(H,d,[(a*180/Math.PI).toFixed(1).replace(".",",")+"°"],P[0].x+40,P[0].y-(a>0?22:-6),c,{bold:1})};
// ---------- Kanäle ----------
D.regr=(H,d,P,c,w,ds)=>{if(P.length<2)return;const k=H.k;let i0=Math.round(IDX(H,d.pts[0].t)),i1=Math.round(IDX(H,d.pts[1].t));if(i0>i1)[i0,i1]=[i1,i0];i0=Math.max(0,i0);i1=Math.min(k.length-1,i1);const n=i1-i0+1;if(n<3)return;
  let sx=0,sy=0,sxx=0,sxy=0;for(let i=i0;i<=i1;i++){const x=i-i0,y=k[i].c;sx+=x;sy+=y;sxx+=x*x;sxy+=x*y}const b=(n*sxy-sx*sy)/(n*sxx-sx*sx||1),a=(sy-b*sx)/n;let e=0;for(let i=i0;i<=i1;i++){const r=k[i].c-(a+b*(i-i0));e+=r*r}const sd=Math.sqrt(e/n),m=+d.dev||2;
  const xa=XI(H,i0),xb=XI(H,d.extR?i1+200:i1),v=i=>a+b*(i-i0),ib=d.extR?i1+200:i1,F=H.F||1;
  const up=[{x:xa,y:H.Y((v(i0)+m*sd)*F)},{x:xb,y:H.Y((v(ib)+m*sd)*F)}],dn=[{x:xa,y:H.Y((v(i0)-m*sd)*F)},{x:xb,y:H.Y((v(ib)-m*sd)*F)}];
  poly(H,[up[0],up[1],dn[1],dn[0]],c,0.01,null,true,H.ra(c,.08));H.ln(xa,H.Y(v(i0)*F),xb,H.Y(v(ib)*F),c,w,[6,4]);H.ln(up[0].x,up[0].y,up[1].x,up[1].y,c,w,ds);H.ln(dn[0].x,dn[0].y,dn[1].x,dn[1].y,c,w,ds)};
D.flat=(H,d,P,c,w,ds)=>{if(P.length<2)return;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);if(P.length<3)return;const y=P[2].y;poly(H,[P[0],P[1],{x:P[1].x,y},{x:P[0].x,y}],c,0.01,null,true,H.ra(c,.1));H.ln(P[0].x,y,P[1].x,y,c,w,ds)};
D.dchan=(H,d,P,c,w,ds)=>{if(P.length<2)return;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);if(P.length<4){if(P[2])H.ln(P[1].x,P[1].y,P[2].x,P[2].y,H.ra(c,.4),1,[4,4]);return}
  poly(H,[P[0],P[1],P[3],P[2]],c,0.01,null,true,H.ra(c,.1));H.ln(P[2].x,P[2].y,P[3].x,P[3].y,c,w,ds)};
// ---------- Pitchforks: Mittellinie vom Ursprung zur Mitte zwischen A und B, Zinken parallel durch A und B ----------
function fork(H,d,P,c,w,ds,kind){if(P.length<2)return;if(P.length<3){H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);return}
  const A=P[1],B=P[2],M=mid(A,B);let O=P[0];if(kind==="s")O={x:P[0].x,y:(P[0].y+A.y)/2};if(kind==="m")O=mid(P[0],A);
  const dx=M.x-O.x,dy=M.y-O.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,ext=q=>({x:q.x+ux*6000,y:q.y+uy*6000});
  let a=A,b=B;if(kind==="i"){a=mid(A,M);b=mid(B,M)}
  poly(H,[a,ext(a),ext(b),b],c,0.01,null,true,H.ra(c,.07));H.ln(O.x,O.y,ext(M).x,ext(M).y,c,w,ds);H.ln(a.x,a.y,ext(a).x,ext(a).y,c,w,ds);H.ln(b.x,b.y,ext(b).x,ext(b).y,c,w,ds);H.ln(A.x,A.y,B.x,B.y,H.ra(c,.7),1,[4,4]);
  if(kind!=="p")H.ln(P[0].x,P[0].y,O.x,O.y,H.ra(c,.5),1,[2,3]);
  [.5].forEach(f=>{const q1={x:a.x+(M.x-a.x)*f,y:a.y+(M.y-a.y)*f},q2={x:b.x+(M.x-b.x)*f,y:b.y+(M.y-b.y)*f};H.ln(q1.x,q1.y,ext(q1).x,ext(q1).y,H.ra(c,.4),1,[3,4]);H.ln(q2.x,q2.y,ext(q2).x,ext(q2).y,H.ra(c,.4),1,[3,4])})}
D.pf=(H,d,P,c,w,ds)=>fork(H,d,P,c,w,ds,"p");D.pfs=(H,d,P,c,w,ds)=>fork(H,d,P,c,w,ds,"s");D.pfm=(H,d,P,c,w,ds)=>fork(H,d,P,c,w,ds,"m");D.pfi=(H,d,P,c,w,ds)=>fork(H,d,P,c,w,ds,"i");
// ---------- Fibonacci ----------
D.fibch=(H,d,P,c,w,ds)=>{if(P.length<2)return;if(P.length<3){H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);return}const m=(P[1].y-P[0].y)/((P[1].x-P[0].x)||1e-9),off=P[2].y-(P[0].y+m*(P[2].x-P[0].x));
  [0,.236,.382,.5,.618,.786,1,1.618].forEach(l=>{const y0=P[0].y+off*l,y1=P[1].y+off*l,lc=l===0||l===1?c:H.ra(c,.75);H.ln(P[0].x,y0,P[1].x,y1,lc,l===0||l===1?w:1,ds);small(H,pct(l),Math.max(P[0].x,P[1].x)+4,Math.max(P[0].x,P[1].x)===P[1].x?y1:y0,lc)})};
D.fibtz=(H,d,P,c,w,ds)=>{if(P.length<2)return;const i0=IDX(H,d.pts[0].t),di=IDX(H,d.pts[1].t)-i0;if(Math.abs(di)<.5)return;[0,1,2,3,5,8,13,21,34,55,89,144].forEach(f=>{const x=XI(H,i0+di*f);if(x<-5||x>H.pw+5)return;H.ln(x,0,x,H.L.mainH,f<2?c:H.ra(c,.7),f<2?w:1,ds);small(H,String(f),x+3,12,c)})};
D.fibtt=(H,d,P,c,w,ds)=>{if(P.length<2)return;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,H.ra(c,.6),1,[4,4]);if(P.length<3)return;H.ln(P[1].x,P[1].y,P[2].x,P[2].y,H.ra(c,.6),1,[4,4]);const i0=IDX(H,d.pts[0].t),i1=IDX(H,d.pts[1].t),i2=IDX(H,d.pts[2].t),di=i1-i0;
  [0,.382,.5,.618,1,1.382,1.618,2,2.618].forEach(l=>{const x=XI(H,i2+di*l);if(x<-5||x>H.pw+5)return;H.ln(x,0,x,H.L.mainH,l===0||l===1?c:H.ra(c,.7),1,ds);small(H,pct(l),x+3,12,c)})};
D.fibfan=(H,d,P,c,w,ds)=>{if(P.length<2)return;const [a,b]=P,dx=b.x-a.x,dy=b.y-a.y;H.ctx.strokeStyle=H.ra(c,.35);H.ctx.lineWidth=1;H.ctx.strokeRect(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.abs(dx),Math.abs(dy));
  [.25,.382,.5,.618,.75,1].forEach(l=>{const q1={x:b.x,y:a.y+dy*l},q2={x:a.x+dx*l,y:b.y},e1=far(a,q1),e2=far(a,q2);H.ln(a.x,a.y,e1.x,e1.y,l===1?c:H.ra(c,.75),l===1?w:1,ds);if(l<1)H.ln(a.x,a.y,e2.x,e2.y,H.ra(c,.5),1,ds);small(H,pct(l),b.x+4,q1.y,c)})};
D.fibcir=(H,d,P,c,w,ds)=>{if(P.length<2)return;const r=dist(P[0],P[1]),k=H.ctx;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,H.ra(c,.5),1,[4,4]);[.236,.382,.5,.618,.786,1,1.618,2.618].forEach(l=>{k.beginPath();k.strokeStyle=l===1?c:H.ra(c,.7);k.lineWidth=l===1?w:1;k.setLineDash(ds);k.arc(P[0].x,P[0].y,r*l,0,TAU);k.stroke();k.setLineDash([]);small(H,pct(l),P[0].x+r*l+3,P[0].y-6,c)})};
D.fibspi=(H,d,P,c,w,ds)=>{if(P.length<2)return;const r0=dist(P[0],P[1]),t0=Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x),g=Math.log(1.618033988749895)/(Math.PI/2),k=H.ctx;k.beginPath();k.strokeStyle=c;k.lineWidth=w;k.setLineDash(ds);
  for(let s=-6*Math.PI;s<=3*Math.PI;s+=.05){const r=r0*Math.exp(g*s),x=P[0].x+r*Math.cos(t0+s),y=P[0].y+r*Math.sin(t0+s);s===-6*Math.PI?k.moveTo(x,y):k.lineTo(x,y)}k.stroke();k.setLineDash([]);H.ln(P[0].x,P[0].y,P[1].x,P[1].y,H.ra(c,.5),1,[4,4])};
D.fibarc=(H,d,P,c,w,ds)=>{if(P.length<2)return;const r=dist(P[0],P[1]),a=Math.atan2(P[0].y-P[1].y,P[0].x-P[1].x),k=H.ctx;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,H.ra(c,.5),1,[4,4]);
  [.382,.5,.618,1].forEach(l=>{k.beginPath();k.strokeStyle=l===1?c:H.ra(c,.75);k.lineWidth=l===1?w:1;k.setLineDash(ds);k.arc(P[1].x,P[1].y,r*l,a-Math.PI/2,a+Math.PI/2);k.stroke();k.setLineDash([]);small(H,pct(l),P[1].x+r*l*Math.cos(a)+3,P[1].y+r*l*Math.sin(a),c)})};
D.fibwed=(H,d,P,c,w,ds)=>{if(P.length<2)return;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);if(P.length<3)return;H.ln(P[0].x,P[0].y,P[2].x,P[2].y,c,w,ds);const r=dist(P[0],P[1]),a1=Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x),a2=Math.atan2(P[2].y-P[0].y,P[2].x-P[0].x),k=H.ctx;
  let s=a1,e=a2;if(((e-s)%TAU+TAU)%TAU>Math.PI)[s,e]=[e,s];[.382,.5,.618,.786,1,1.272,1.618].forEach(l=>{k.beginPath();k.strokeStyle=l===1?c:H.ra(c,.7);k.lineWidth=1;k.arc(P[0].x,P[0].y,r*l,s,e);k.stroke();small(H,pct(l),P[0].x+r*l*Math.cos(s)+3,P[0].y+r*l*Math.sin(s),c)})};
D.pfan=(H,d,P,c,w,ds)=>{if(P.length<2)return;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,H.ra(c,.5),1,[4,4]);if(P.length<3)return;H.ln(P[1].x,P[1].y,P[2].x,P[2].y,H.ra(c,.5),1,[4,4]);
  [0,.236,.382,.5,.618,.786,1].forEach(l=>{const q={x:P[1].x+(P[2].x-P[1].x)*l,y:P[1].y+(P[2].y-P[1].y)*l},e=far(P[0],q);H.ln(P[0].x,P[0].y,e.x,e.y,l===.5?c:H.ra(c,.7),l===.5?w:1,ds);small(H,pct(l),q.x+4,q.y,c)})};
// ---------- Gann ----------
function grid(H,a,b,c,w,ds,lv,fill){const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y),k=H.ctx;if(fill){k.fillStyle=fill;k.fillRect(x0,y0,x1-x0,y1-y0)}
  lv.forEach(l=>{const x=a.x+(b.x-a.x)*l,y=a.y+(b.y-a.y)*l;H.ln(x,y0,x,y1,l===0||l===1?c:H.ra(c,.6),l===0||l===1?w:1,l===0||l===1?ds:[3,3]);H.ln(x0,y,x1,y,l===0||l===1?c:H.ra(c,.6),l===0||l===1?w:1,l===0||l===1?ds:[3,3]);if(l>0&&l<1){small(H,String(l).replace(".",","),x,y0-6,c,"center");small(H,String(l).replace(".",","),x1+4,y,c)}})}
D.gbox=(H,d,P,c,w,ds)=>{if(P.length<2)return;grid(H,P[0],P[1],c,w,ds,[0,.25,.382,.5,.618,.75,1],H.ra(c,.05))};
function gsq(H,d,P,c,w,ds,fix){if(P.length<2)return;let b=P[1];if(fix){const s=Math.abs(b.x-P[0].x);b={x:b.x,y:P[0].y+(b.y<P[0].y?-s:s)}}const a=P[0];grid(H,a,b,c,w,ds,[0,.25,1/3,.5,2/3,.75,1],H.ra(c,.04));
  H.ln(a.x,a.y,b.x,b.y,c,1,ds);H.ln(a.x,b.y,b.x,a.y,c,1,ds);[.25,1/3,.5,2/3,.75].forEach(l=>{H.ln(a.x,a.y,b.x,a.y+(b.y-a.y)*l,H.ra(c,.45),1);H.ln(a.x,a.y,a.x+(b.x-a.x)*l,b.y,H.ra(c,.45),1)})}
D.gsq=(H,d,P,c,w,ds)=>gsq(H,d,P,c,w,ds,false);D.gsqf=(H,d,P,c,w,ds)=>gsq(H,d,P,c,w,ds,true);
D.gfan=(H,d,P,c,w,ds)=>{if(P.length<2)return;const [a,b]=P,dx=b.x-a.x,dy=b.y-a.y;[[8,"8×1"],[4,"4×1"],[3,"3×1"],[2,"2×1"],[1,"1×1"],[1/2,"1×2"],[1/3,"1×3"],[1/4,"1×4"],[1/8,"1×8"]].forEach(([r,t])=>{const q={x:a.x+dx,y:a.y+dy*r},e=far(a,q);H.ln(a.x,a.y,e.x,e.y,r===1?c:H.ra(c,.7),r===1?w:1,ds);small(H,t,q.x+4,q.y,c)})};
// ---------- Muster, Elliott, Zyklen ----------
function lpoly(H,d,P,c,w,ds,lab){poly(H,P,c,w,ds);if(!d.nolab)labels(H,P,lab,c)}
D.tripat=(H,d,P,c,w,ds)=>{lpoly(H,d,P,c,w,ds,["A","B","C","D"]);if(P.length>=3){const e=far(P[0],P[2]);H.ln(P[0].x,P[0].y,e.x,e.y,H.ra(c,.6),1,[5,4])}if(P.length>=4){const e=far(P[1],P[3]);H.ln(P[1].x,P[1].y,e.x,e.y,H.ra(c,.6),1,[5,4]);poly(H,P,c,0.01,null,true,H.ra(c,.08))}};
D.drives=(H,d,P,c,w,ds)=>lpoly(H,d,P,c,w,ds,["","1","A","2","B","3"]);
D.ewtri=(H,d,P,c,w,ds)=>lpoly(H,d,P,c,w,ds,["0","A","B","C","D","E"]);
D.ewwxy=(H,d,P,c,w,ds)=>lpoly(H,d,P,c,w,ds,["0","W","X","Y"]);
D.ewwxz=(H,d,P,c,w,ds)=>lpoly(H,d,P,c,w,ds,["0","W","X","Y","X","Z"]);
D.cyc=(H,d,P,c,w,ds)=>{if(P.length<2)return;const i0=IDX(H,d.pts[0].t),di=IDX(H,d.pts[1].t)-i0;if(Math.abs(di)<1)return;for(let n=0;n<80;n++){const x=XI(H,i0+di*n);if(x>H.pw+5)break;if(x<-5)continue;H.ln(x,0,x,H.L.mainH,n<2?c:H.ra(c,.7),n<2?w:1,ds)}};
D.tcyc=(H,d,P,c,w,ds)=>{if(P.length<2)return;const i0=IDX(H,d.pts[0].t),di=IDX(H,d.pts[1].t)-i0,rx=Math.abs(di*H.L.cw)/2,ry=Math.max(6,Math.abs(P[1].y-P[0].y)),k=H.ctx;if(rx<2)return;
  for(let n=0;n<60;n++){const x=XI(H,i0+di*n)+(di>0?rx:-rx);if(x-rx>H.pw)break;k.beginPath();k.strokeStyle=c;k.lineWidth=w;k.setLineDash(ds);k.ellipse(x,P[0].y,rx,ry,0,Math.PI,TAU);k.stroke();k.setLineDash([])}};
D.sine=(H,d,P,c,w,ds)=>{if(P.length<2)return;const hx=P[1].x-P[0].x;if(Math.abs(hx)<3)return;const k=H.ctx;k.beginPath();k.strokeStyle=c;k.lineWidth=w;k.setLineDash(ds);for(let x=0;x<=H.pw;x+=2){const y=P[0].y+(P[1].y-P[0].y)*(1-Math.cos(Math.PI*(x-P[0].x)/hx))/2;x?k.lineTo(x,y):k.moveTo(x,y)}k.stroke();k.setLineDash([])};
// ---------- Prognosen und Volumen ----------
D.fcast=(H,d,P,c,w,ds)=>{if(P.length<2)return;const up=d.pts[1].p>=d.pts[0].p,col=up?"#3ccf8a":"#ff6b5e";H.ln(P[0].x,P[0].y,P[1].x,P[1].y,col,w,[6,4]);arrowHead(H,P[0],P[1],col,11);
  const k=H.ctx;k.beginPath();k.arc(P[0].x,P[0].y,4,0,TAU);k.fillStyle=col;k.fill();const pc=(d.pts[1].p/d.pts[0].p-1)*100,bars=Math.round(IDX(H,d.pts[1].t)-IDX(H,d.pts[0].t));
  tbox(H,d,[`${pc>=0?"+":""}${pc.toFixed(2).replace(".",",")} % · ${H.fmt(d.pts[1].p-d.pts[0].p)}`,`Ziel ${H.fmt(d.pts[1].p)} · ${Math.abs(bars)} Kerzen`],P[1].x+10,P[1].y-17,col,{bold:1})};
D.barpat=(H,d,P,c,w,ds)=>{if(P.length<2)return;const k=H.k,F=H.F||1;let i0=Math.round(IDX(H,d.pts[0].t)),i1=Math.round(IDX(H,d.pts[1].t));if(i0>i1)[i0,i1]=[i1,i0];i0=Math.max(0,i0);i1=Math.min(k.length-1,i1);
  const xa=XI(H,i0)-H.L.cw/2,xb=XI(H,i1)+H.L.cw/2;let lo=Infinity,hi=-Infinity;for(let i=i0;i<=i1;i++){lo=Math.min(lo,k[i].l);hi=Math.max(hi,k[i].h)}H.ctx.strokeStyle=H.ra(c,.6);H.ctx.setLineDash([4,3]);H.ctx.strokeRect(xa,H.Y(hi*F),xb-xa,H.Y(lo*F)-H.Y(hi*F));H.ctx.setLineDash([]);
  if(P.length<3)return;const s=Math.round(IDX(H,d.pts[2].t)),sh=d.pts[2].p-k[i0].o,bw=Math.max(1,H.L.cw*.6),x=H.ctx;x.globalAlpha=.45;
  for(let i=i0;i<=i1;i++){const q=k[i],cx=XI(H,s+i-i0),col=q.c>=q.o?"#3ccf8a":"#ff6b5e",yo=H.Y((Math.max(q.o,q.c)+sh)*F),yc=H.Y((Math.min(q.o,q.c)+sh)*F);H.ln(cx,H.Y((q.h+sh)*F),cx,H.Y((q.l+sh)*F),col,1);x.fillStyle=col;x.fillRect(cx-bw/2,yo,bw,Math.max(1,yc-yo))}x.globalAlpha=1};
D.sector=(H,d,P,c,w,ds)=>{if(P.length<2)return;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);if(P.length<3)return;const r=dist(P[0],P[1]),a1=Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x),a2=Math.atan2(P[2].y-P[0].y,P[2].x-P[0].x),k=H.ctx;
  let s=a1,e=a2;if(((e-s)%TAU+TAU)%TAU>Math.PI)[s,e]=[e,s];k.beginPath();k.moveTo(P[0].x,P[0].y);k.arc(P[0].x,P[0].y,r,s,e);k.closePath();k.fillStyle=H.ra(c,.12);k.fill();k.strokeStyle=c;k.lineWidth=w;k.setLineDash(ds);k.stroke();k.setLineDash([])};
D.avwap=(H,d,P,c,w,ds)=>{const k=H.k,i0=Math.max(0,Math.round(IDX(H,d.pts[0].t))),F=H.F||1;if(i0>=k.length)return;let pv=0,vv=0;const x=H.ctx;x.beginPath();x.strokeStyle=c;x.lineWidth=w;x.setLineDash(ds);let last=null;
  for(let i=i0;i<k.length;i++){const q=k[i],tp=(q.h+q.l+q.c)/3,v=q.v>0?q.v:1;pv+=tp*v;vv+=v;const y=H.Y(pv/vv*F),xx=XI(H,i);i===i0?x.moveTo(xx,y):x.lineTo(xx,y);last={x:xx,y,v:pv/vv}}x.stroke();x.setLineDash([]);
  x.beginPath();x.arc(P[0].x,H.Y(k[i0].h*F)-6,3,0,TAU);x.fillStyle=c;x.fill();if(last)tbox(H,d,["VWAP "+H.fmt(last.v*F)],Math.min(H.pw-110,last.x+8),last.y-9,c,{bold:1})};
// ---------- Formen ----------
D.arrmk=(H,d,P,c,w)=>{if(P.length<2)return;const [a,b]=P,L=dist(a,b)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,nx=-uy,ny=ux,hw=4+w*1.5,hl=Math.min(L*.4,18+w*3),hb=hw*2.6,bx=b.x-ux*hl,by=b.y-uy*hl;
  poly(H,[{x:a.x+nx*hw*.4,y:a.y+ny*hw*.4},{x:bx+nx*hw,y:by+ny*hw},{x:bx+nx*hb,y:by+ny*hb},b,{x:bx-nx*hb,y:by-ny*hb},{x:bx-nx*hw,y:by-ny*hw},{x:a.x-nx*hw*.4,y:a.y-ny*hw*.4}],c,1,null,true,c)};
D.rrect=(H,d,P,c,w,ds)=>{if(P.length<2)return;if(P.length<3){H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);return}const [a,b,q]=P,L=dist(a,b)||1,nx=-(b.y-a.y)/L,ny=(b.x-a.x)/L,o=(q.x-a.x)*nx+(q.y-a.y)*ny;
  poly(H,[a,b,{x:b.x+nx*o,y:b.y+ny*o},{x:a.x+nx*o,y:a.y+ny*o}],c,w,ds,true,H.ra(d.fill||c,(d.fop!=null?+d.fop:15)/100))};
D.poly=(H,d,P,c,w,ds)=>poly(H,P,c,w,ds);
D.path=(H,d,P,c,w,ds)=>{poly(H,P,c,w,ds);if(P.length>1)arrowHead(H,P[P.length-2],P[P.length-1],c,9+w*2)};
function quad(H,a,cp,b,c,w,ds,fill){const k=H.ctx;k.beginPath();k.moveTo(a.x,a.y);k.quadraticCurveTo(cp.x,cp.y,b.x,b.y);if(fill){k.fillStyle=fill;k.fill()}k.strokeStyle=c;k.lineWidth=w;k.setLineDash(ds);k.stroke();k.setLineDash([])}
D.arc=(H,d,P,c,w,ds)=>{if(P.length<2)return;if(P.length<3){H.ln(P[0].x,P[0].y,P[1].x,P[1].y,H.ra(c,.5),1,[4,4]);return}const m=mid(P[0],P[1]);quad(H,P[0],{x:2*P[2].x-m.x,y:2*P[2].y-m.y},P[1],c,w,ds,H.ra(d.fill||c,(d.fop!=null?+d.fop:12)/100))};
D.curve=(H,d,P,c,w,ds)=>{if(P.length<2)return;if(P.length<3){H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,w,ds);return}quad(H,P[0],P[2],P[1],c,w,ds)};
D.dcurve=(H,d,P,c,w,ds)=>{if(P.length<2)return;const k=H.ctx;if(P.length<4){poly(H,P,H.ra(c,.5),1,[4,4]);return}k.beginPath();k.moveTo(P[0].x,P[0].y);k.bezierCurveTo(P[2].x,P[2].y,P[3].x,P[3].y,P[1].x,P[1].y);k.strokeStyle=c;k.lineWidth=w;k.setLineDash(ds);k.stroke();k.setLineDash([])};
D.circ=(H,d,P,c,w,ds)=>{if(P.length<2)return;const k=H.ctx;k.beginPath();k.arc(P[0].x,P[0].y,dist(P[0],P[1]),0,TAU);k.fillStyle=H.ra(d.fill||c,(d.fop!=null?+d.fop:12)/100);k.fill();k.strokeStyle=c;k.lineWidth=w;k.setLineDash(ds);k.stroke();k.setLineDash([])};
// ---------- Text und Notizen ----------
const TX=d=>String(d.text||"");
D.hint=(H,d,P,c,w)=>{if(P.length<2)return;const k=H.ctx;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,1);k.beginPath();k.arc(P[0].x,P[0].y,4,0,TAU);k.fillStyle=c;k.fill();tbox(H,d,TX(d).split("\n").slice(0,6),P[1].x,P[1].y-10,c,{mono:false,round:1,txt:H.th.txt,fs:12,anchor:1})};
D.kurs=(H,d,P,c,w)=>{if(P.length<2)return;const k=H.ctx;H.ln(P[0].x,P[0].y,P[1].x,P[1].y,c,1);k.beginPath();k.arc(P[0].x,P[0].y,4,0,TAU);k.fillStyle=c;k.fill();const t=[H.fmt(d.pts[0].p*(H.F||1))];if(d.text)t.push(TX(d));tbox(H,d,t,P[1].x,P[1].y-10,c,{bold:1,fill:c,txt:"#fff",noStroke:1,anchor:1})};
D.pin=(H,d,P,c)=>{const k=H.ctx,x=P[0].x,y=P[0].y;k.beginPath();k.moveTo(x,y);k.lineTo(x-6,y-14);k.arc(x,y-20,8,Math.PI*.8,Math.PI*.2);k.closePath();k.fillStyle=c;k.fill();k.beginPath();k.arc(x,y-20,3,0,TAU);k.fillStyle=H.th.bg;k.fill();
  H.box(d,x-10,y-30,20,30,1);if(d.text)tbox(H,d,TX(d).split("\n").slice(0,4),x+12,y-40,c,{mono:false,round:1,txt:H.th.txt,fs:12})};
D.flag=(H,d,P,c)=>{const k=H.ctx,x=P[0].x,y=P[0].y;H.ln(x,y,x,y-30,c,2);k.beginPath();k.moveTo(x,y-30);k.lineTo(x+20,y-24);k.lineTo(x,y-17);k.closePath();k.fillStyle=c;k.fill();H.box(d,x-4,y-32,26,34,1);if(d.text)small(H,TX(d),x+24,y-24,c)};
D.comment=(H,d,P,c)=>{const b=tbox(H,d,TX(d).split("\n").slice(0,6),P[0].x+6,P[0].y-34,c,{mono:false,round:1,txt:H.th.txt,fs:12,anchor:1}),k=H.ctx;k.beginPath();k.moveTo(P[0].x,P[0].y);k.lineTo(b.x+8,b.y+b.h);k.lineTo(b.x+20,b.y+b.h);k.closePath();k.fillStyle=c;k.fill()};
D.sign=(H,d,P,c)=>{const k=H.ctx,x=P[0].x,y=P[0].y;H.ln(x,y,x,y-26,c,2);k.font='700 12px Archivo,system-ui,sans-serif';const t=TX(d)||"→",tw=k.measureText(t).width,b=H.box(d,x,y-46,tw+26,20,1);
  k.beginPath();k.moveTo(b.x,b.y);k.lineTo(b.x+tw+16,b.y);k.lineTo(b.x+tw+26,b.y+10);k.lineTo(b.x+tw+16,b.y+20);k.lineTo(b.x,b.y+20);k.closePath();k.fillStyle=c;k.fill();k.fillStyle="#fff";k.textAlign="left";k.textBaseline="middle";k.fillText(t,b.x+7,b.y+10.5)};
D.table=(H,d,P,c)=>{const rows=TX(d).split(/;|\n/).filter(s=>s.trim()).slice(0,12).map(r=>r.split("|").map(s=>s.trim()).slice(0,6));if(!rows.length)return;const k=H.ctx,fs=+d.fs||12;k.font=`600 ${fs}px Archivo,system-ui,sans-serif`;
  const nc=Math.max(...rows.map(r=>r.length)),cw=[];for(let j=0;j<nc;j++)cw[j]=Math.max(...rows.map(r=>r[j]?k.measureText(r[j]).width:0))+14;const rh=fs+10,W=cw.reduce((a,b)=>a+b,0),Ht=rows.length*rh,b=H.box(d,P[0].x,P[0].y,W,Ht,1);
  k.fillStyle=H.th.bg;k.globalAlpha=.92;k.fillRect(b.x,b.y,W,Ht);k.globalAlpha=1;k.fillStyle=H.ra(c,.25);k.fillRect(b.x,b.y,W,rh);k.strokeStyle=c;k.lineWidth=1;k.strokeRect(b.x+.5,b.y+.5,W-1,Ht-1);
  rows.forEach((r,i)=>{let x=b.x;if(i)H.ln(b.x,b.y+i*rh,b.x+W,b.y+i*rh,H.ra(c,.4),1);for(let j=0;j<nc;j++){if(r[j]){k.fillStyle=i?H.th.txt:c;k.textAlign="left";k.textBaseline="middle";k.fillText(r[j],x+7,b.y+i*rh+rh/2+.5)}x+=cw[j];if(j<nc-1&&i===0)H.ln(x,b.y,x,b.y+Ht,H.ra(c,.4),1)}})};
D.emoji=(H,d,P)=>{const k=H.ctx,fs=+d.fs||28;k.font=`${fs}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;k.textAlign="center";k.textBaseline="middle";k.fillText(TX(d)||"🙂",P[0].x,P[0].y);H.box(d,P[0].x-fs/2-2,P[0].y-fs/2-2,fs+4,fs+4,1)};

// ---------- Treffer (zum Anwählen) ----------
const POLY=new Set(["tripat","drives","ewtri","ewwxy","ewwxz","poly","path","dchan","flat"]),ONE=new Set(["pin","flag","sign","comment","table","emoji","avwap"]);
function hit(d,P,x,y,H){const tol=7,b=H.LB[d.id];if(b&&x>=b.x-3&&x<=b.x+b.w+3&&y>=b.y-3&&y<=b.y+b.h+3)return true;
  if(ONE.has(d.type))return Math.hypot(x-P[0].x,y-P[0].y)<14;
  if(POLY.has(d.type)){for(let i=1;i<P.length;i++)if(segD(x,y,P[i-1],P[i])<tol)return true;if(d.type==="dchan"&&P.length>3&&segD(x,y,P[2],P[3])<tol)return true;return false}
  if(["tang","fcast","arrmk","hint","kurs","curve","dcurve","arc"].includes(d.type)){for(let i=1;i<P.length;i++)if(segD(x,y,P[i-1],P[i])<tol)return true;if(d.type==="arc"&&P.length>2)return segD(x,y,P[0],P[2])<tol||segD(x,y,P[1],P[2])<tol;return false}
  if(["circ","fibcir","fibspi"].includes(d.type)){if(P.length<2)return false;const r=dist(P[0],P[1]);return Math.abs(Math.hypot(x-P[0].x,y-P[0].y)-r)<tol||Math.hypot(x-P[0].x,y-P[0].y)<tol}
  if(["fibtz","cyc","fibtt"].includes(d.type))return P.some(q=>Math.abs(x-q.x)<tol)||(P.length>1&&segD(x,y,P[0],P[1])<tol);
  if(["sine","tcyc"].includes(d.type))return P.some(q=>Math.hypot(x-q.x,y-q.y)<12);
  const xs=P.map(q=>q.x),ys=P.map(q=>q.y);return x>=Math.min(...xs)-tol&&x<=Math.max(...xs)+tol&&y>=Math.min(...ys)-tol&&y<=Math.max(...ys)+tol}
return{draw:D,hit};
})();
