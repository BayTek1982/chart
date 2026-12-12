// Kaufdruck je Börse (Multi-Exchange-CVD): je Börse und Markt (Spot/Perp) Market-Käufe minus Market-Verkäufe in USD je Kerze.
// Historie: Binance Spot und Futures aus den Kerzen (Taker-Kaufvolumen); Bybit, OKX und Coinbase aus den letzten Einzel-Trades (REST).
// Danach live über die öffentlichen WebSockets der Börsen, direkt im Browser. Läuft nur, solange das Fenster eingeschaltet ist.
"use strict";
window.MC=(()=>{
const SRC=[
  {id:"binS",ex:"bin",perp:false,n:"BINANCE SPOT"},{id:"binP",ex:"bin",perp:true,n:"BINANCE PERP"},
  {id:"bybS",ex:"byb",perp:false,n:"BYBIT SPOT"},{id:"bybP",ex:"byb",perp:true,n:"BYBIT PERP"},
  {id:"okxS",ex:"okx",perp:false,n:"OKX SPOT"},{id:"okxP",ex:"okx",perp:true,n:"OKX PERP"},
  {id:"cbS",ex:"cb",perp:false,n:"COINBASE"}];
const COLK={bin:"cBin",byb:"cByb",okx:"cOkx",cb:"cCb"};
let key="",st={},ver=0,cache=null,pT=0;
const gj=async(u,ms=12000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error("HTTP "+r.status);return await r.json()}finally{clearTimeout(t)}};
const want=c=>SRC.filter(s=>c[s.ex]&&(s.perp?c.perp:c.spot));
// Zeit → Beginn der Kerze im Chart (auch für die gerade laufende, die es in S.k vielleicht noch nicht gibt)
function bt(ts){const k=S.k,n=k.length;if(!n)return null;const step=KSTEP[S.tf]||(n>1?k[n-1].t-k[n-2].t:6e4),lt=k[n-1].t;if(ts>=lt)return lt+Math.floor((ts-lt)/step)*step;
  let a=0,b=n-1;if(ts<k[0].t)return null;while(a<b){const m=(a+b+1)>>1;if(k[m].t<=ts)a=m;else b=m-1}return k[a].t}
function add(s,ts,usd){if(!(usd!==0&&isFinite(usd)))return;const t=bt(ts);if(t==null)return;s.b.set(t,(s.b.get(t)||0)+usd);s.first=Math.min(s.first||Infinity,t);ver++;tick()}
let pq=0;function tick(){if(pq)return;pq=setTimeout(()=>{pq=0;if(typeof paint==="function")paint()},700)}
// ---------- Historie ----------
const BTF=tf=>({"1m":"1m","3m":"3m","5m":"5m","15m":"15m","30m":"30m","1h":"1h","2h":"2h","4h":"4h","6h":"6h","8h":"8h","12h":"12h","1d":"1d","1w":"1w","1M":"1M"})[tf];
async function hist(s,sym,k0){const now=Date.now();
  if(s.ex==="bin"){const iv=BTF(S.tf);if(!iv)return now;const base=s.perp?"https://fapi.binance.com/fapi/v1/klines":"https://data-api.binance.vision/api/v3/klines";
    const j=await gj(`${base}?symbol=${sym}USDT&interval=${iv}&limit=1000`);if(!Array.isArray(j))return now;
    // Taker-Käufe in USDT = Feld 10, Gesamtumsatz = Feld 7 → Delta = Käufe − Verkäufe = 2·Käufe − Umsatz
    for(const r of j){const t=+r[0],d=2*(+r[10])-(+r[7]);if(isFinite(d)&&d!==0){s.b.set(t,(s.b.get(t)||0)+d);s.first=Math.min(s.first||Infinity,t)}}return now}
  let tr=[];
  if(s.ex==="byb"){const j=await gj(`https://api.bybit.com/v5/market/recent-trade?category=${s.perp?"linear":"spot"}&symbol=${sym}USDT&limit=${s.perp?1000:60}`);tr=((j.result&&j.result.list)||[]).map(x=>({t:+x.time,u:(+x.price)*(+x.size)*(x.side==="Buy"?1:-1)}))}
  if(s.ex==="okx"){const id=sym+"-USDT"+(s.perp?"-SWAP":"");if(s.perp){const m=await gj(`https://www.okx.com/api/v5/public/instruments?instType=SWAP&instId=${id}`);s.ct=+((m.data||[])[0]||{}).ctVal||0;if(!s.ct)return now}
    const j=await gj(`https://www.okx.com/api/v5/market/trades?instId=${id}&limit=500`);tr=(j.data||[]).map(x=>({t:+x.ts,u:(+x.px)*(+x.sz)*(s.perp?s.ct:1)*(x.side==="buy"?1:-1)}))}
  // Coinbase: „side“ ist die Seite des Makers → Taker kauft, wenn side = sell
  if(s.ex==="cb"){const j=await gj(`https://api.exchange.coinbase.com/products/${sym}-USD/trades?limit=1000`);tr=(Array.isArray(j)?j:[]).map(x=>({t:Date.parse(x.time),u:(+x.price)*(+x.size)*(x.side==="sell"?1:-1)}))}
  let mx=0;for(const x of tr){if(!isFinite(x.t))continue;const t=bt(x.t);if(t==null)continue;s.b.set(t,(s.b.get(t)||0)+x.u);s.first=Math.min(s.first||Infinity,t);mx=Math.max(mx,x.t)}
  s.partial=true;return mx||now}
// ---------- Live ----------
const WS={
  bin:s=>({url:(s.perp?"wss://fstream.binance.com/market/ws/":"wss://data-stream.binance.vision/ws/")+s.sym.toLowerCase()+"usdt@aggTrade",msg:m=>m.e==="aggTrade"?[{t:+m.T,u:(+m.p)*(+m.q)*(m.m?-1:1)}]:null}),
  byb:s=>({url:"wss://stream.bybit.com/v5/public/"+(s.perp?"linear":"spot"),sub:{op:"subscribe",args:["publicTrade."+s.sym+"USDT"]},ping:{op:"ping"},msg:m=>Array.isArray(m.data)&&/^publicTrade/.test(m.topic||"")?m.data.map(x=>({t:+x.T,u:(+x.p)*(+x.v)*(x.S==="Buy"?1:-1)})):null}),
  okx:s=>({url:"wss://ws.okx.com:8443/ws/v5/public",sub:{op:"subscribe",args:[{channel:"trades",instId:s.sym+"-USDT"+(s.perp?"-SWAP":"")}]},ping:"ping",msg:m=>m.arg&&m.arg.channel==="trades"&&Array.isArray(m.data)?m.data.map(x=>({t:+x.ts,u:(+x.px)*(+x.sz)*(s.perp?s.ct||0:1)*(x.side==="buy"?1:-1)})):null}),
  cb:s=>({url:"wss://ws-feed.exchange.coinbase.com",sub:{type:"subscribe",product_ids:[s.sym+"-USD"],channels:["matches"]},msg:m=>m.type==="match"||m.type==="last_match"?[{t:Date.parse(m.time),u:(+m.price)*(+m.size)*(m.side==="sell"?1:-1)}]:null})};
function connect(s){if(s.dead)return;const w=WS[s.ex](s);let so;try{so=new WebSocket(w.url)}catch(e){return}s.ws=so;
  so.onopen=()=>{try{if(w.sub)so.send(JSON.stringify(w.sub))}catch(e){}if(w.ping)s.pi=setInterval(()=>{try{so.send(typeof w.ping==="string"?w.ping:JSON.stringify(w.ping))}catch(e){}},20000)};
  so.onmessage=e=>{if(s.dead||so!==s.ws||e.data==="pong")return;let m;try{m=JSON.parse(e.data)}catch(_){return}const a=w.msg(m);if(!a)return;s.live=true;for(const x of a)if(isFinite(x.t)&&x.t>s.cut)add(s,x.t,x.u)};
  // Verbindung weg: nach 5 s neu – fehlende Trades holt ein neuer Abgleich der Historie (sonst entstünde eine Lücke)
  so.onclose=()=>{clearInterval(s.pi);if(s.dead||so!==s.ws)return;setTimeout(()=>{if(!s.dead&&so===s.ws)restart()},5000)}}
function stopAll(){for(const s of Object.values(st)){s.dead=true;clearInterval(s.pi);try{s.ws&&s.ws.close()}catch(e){}}st={}}
let rt=0;function restart(){if(Date.now()-rt<4000)return;rt=Date.now();key="";}
function sync(c){stopAll();cache=null;ver++;const sym=S.sym;
  for(const d of want(c)){const s=st[d.id]={...d,sym,b:new Map(),cut:Infinity,first:null};
    hist(s,sym).then(cut=>{if(s.dead)return;s.cut=cut;s.ok=true;ver++;tick();connect(s)}).catch(()=>{if(s.dead)return;s.err=true;s.cut=Date.now();ver++;tick();connect(s)})}}
// Reset-Punkte: Tag = 0 Uhr UTC; Sitzung = Asien 0:00, Europa 7:00, USA 13:30 UTC (nur unter 1D); ab 1D wird nicht zurückgesetzt
const SESS=[0,7*60,13*60+30];
function resets(mode){const k=S.k,n=k.length,r=new Array(n).fill(false),day=(KSTEP[S.tf]||0)>=864e5;if(mode==="sicht"||day)return r;
  const mi=t=>{const d=new Date(t);return d.getUTCHours()*60+d.getUTCMinutes()},dn=t=>Math.floor(t/864e5);
  for(let i=1;i<n;i++){const a=k[i-1].t,b=k[i].t;if(dn(a)!==dn(b)){r[i]=true;continue}if(mode==="sitzung"){const x=mi(a),y=mi(b);if(SESS.some(s=>x<s&&y>=s))r[i]=true}}return r}
function arr(){const c=S.cfg.mcvd,k=S.k;if(!k.length)return null;const kk=S.sym+"|"+S.tf+"|"+want(c).map(s=>s.id).join(",");if(kk!==key){key=kk;sync(c)}
  const lt=k[k.length-1].t,ck=ver+"|"+k.length+"|"+lt+"|"+c.reset+"|"+(c.sig?1:0)+"|"+COLK.bin+c.cBin+c.cByb+c.cOkx+c.cCb+"|"+Math.floor(S.view?S.view.from:0);
  if(cache&&cache.ck===ck)return cache.v;
  // ab 1D gibt es kein sinnvolles Zurücksetzen: dann immer ab der ersten sichtbaren Kerze (sonst summiert es über Jahre)
  const day=(KSTEP[S.tf]||0)>=864e5,md=day?"sicht":c.reset,rs=resets(md),src=[];let note=day&&c.reset!=="sicht"?"bei 1D und höher immer so":"";
  for(const d of want(c)){const s=st[d.id];if(!s||!s.b.size)continue;const v=k.map(x=>s.b.has(x.t)?s.b.get(x.t):null);src.push({n:d.n,col:c[COLK[d.ex]],perp:d.perp,d:v})}
  const ld=Object.values(st).filter(s=>!s.ok&&!s.err).length,bad=Object.values(st).filter(s=>s.err&&!s.b.size).map(s=>s.n);
  if(ld)note=(note?note+" · ":"")+"lädt …";else if(!src.length)note=(note?note+" · ":"")+"noch keine Trades – Daten kommen live ab jetzt";if(bad.length&&!ld)note+=(note?" · ":"")+"nicht erreichbar: "+bad.join(", ");
  // Ampel über den aktuellen Abschnitt (ab dem letzten Zurücksetzen bzw. ab der ersten sichtbaren Kerze)
  let sig=null;if(c.sig&&c.spot&&c.perp){let a=md==="sicht"?Math.max(0,Math.floor(S.view?S.view.from:0)):0;if(md!=="sicht")for(let i=k.length-1;i>0;i--)if(rs[i]){a=i;break}
    let sp=0,pe=0,hs=false,hp=false;for(const q of src)for(let i=a;i<k.length;i++){const x=q.d[i];if(x==null)continue;if(q.perp){pe+=x;hp=true}else{sp+=x;hs=true}}
    if(hs&&hp){const tot=Math.abs(sp)+Math.abs(pe)||1;if(sp>0&&pe<0)sig={t:"Spot kauft · Perps verkaufen",col:"#1f9d6b"};else if(sp<0&&pe>0)sig={t:"Spot verkauft · Perps kaufen",col:"#d8433a"};
      else sig={t:sp+pe>=0?"Gleichlauf: alle kaufen":"Gleichlauf: alle verkaufen",col:"#5d6878"}}}
  const v={src,rs,mode:md,note,sig};cache={ck,v};return v}
return{arr,stop:()=>{if(key){key="";stopAll();cache=null}},_st:()=>st};
})();
