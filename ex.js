// Weitere Börsen (zusätzlich zu OKX Perpetual und Binance Spot, die in index.html fest eingebaut sind).
// Jede Börse ist ein kleiner Baustein mit denselben vier Aufgaben:
//   kl(sym,tf,limit,endTime) → Kerzen [{t,o,h,l,c,v,b?}] aufsteigend (b = Käufer-Volumen, falls die Börse es liefert)
//   tick()                   → alle Märkte mit Kurs und Tagesänderung [{s,p,o,ch,d,v,h,l,g?,n?}]
//   ws                       → Live-Kerzen: url(sym,tf), sub(sock,sym,tf), ping(sock), msg(daten,sym,tf) → Kerze oder null
//   tv(sym)                  → Symbol für den TradingView-Link
// Die Datei hat keine Abhängigkeiten und wird auch von boersen-test.html benutzt (prüft im eigenen Browser, welche Börse erreichbar ist).
"use strict";
const EX=(()=>{
async function gj(u,ms=15000,opt){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,Object.assign({signal:c.signal},opt||{}));if(!r.ok){const e=new Error("HTTP "+r.status);e.status=r.status;throw e}return await r.json()}finally{clearTimeout(t)}}
const pj=(u,body,ms)=>gj(u,ms,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
const MS={"1m":6e4,"3m":18e4,"5m":3e5,"15m":9e5,"30m":18e5,"1h":36e5,"2h":72e5,"4h":144e5,"12h":432e5,"1d":864e5,"1w":6048e5,"1M":2592e6};
const num=v=>{const n=+v;return isFinite(n)?n:null};
const asc=a=>{const m=new Map();a.forEach(x=>{if(x&&x.t>0&&x.c>0)m.set(x.t,x)});return[...m.values()].sort((a,b)=>a.t-b.t)};
// Märkte, die keine Kryptowährung sind, an bekannten Kürzeln erkennen (nur für die Beschriftung in der Suche)
const FX=/^(EUR|GBP|AUD|NZD|CAD|CHF|JPY|USDJPY|USDCHF|USDCAD|EURUSD|GBPUSD|AUDUSD|NZDUSD|EURJPY|GBPJPY|EURGBP)$/,MET=/^(XAU|XAUT|PAXG|XAG|XPT|XPD|GOLD|SILVER|COPPER|WTI|BRENT|OIL|USOIL|UKOIL|NATGAS|CL)$/,IDX=/^(SPX|SPX500|SP500|US500|NDX|NAS100|NASDAQ100|US100|US30|DJI|DAX|GER40|DE40|UK100|JP225|NIKKEI|HK50|VIX|DXY|USDX)$/;
const grp=s=>FX.test(s)?"Forex":MET.test(s)?"Rohstoff":IDX.test(s)?"Index":"";
const chg=(p,o)=>({ch:o>0?(p/o-1)*100:null,d:o>0?p-o:null});

// ---------- Bybit (USDT-Perpetuals) ----------
const BYI={"1m":"1","3m":"3","5m":"5","15m":"15","30m":"30","1h":"60","2h":"120","4h":"240","12h":"720","1d":"D","1w":"W","1M":"M"};
const bybit={id:"bybit",name:"Bybit Perp",short:"Bybit",perp:true,tfs:Object.keys(BYI),tv:s=>"BYBIT:"+s+"USDT.P",
  async kl(sym,tf,limit,end){const j=await gj(`https://api.bybit.com/v5/market/kline?category=linear&symbol=${sym}USDT&interval=${BYI[tf]}&limit=${Math.min(1000,limit||1000)}${end?"&end="+end:""}`);
    if(j.retCode!==0||!j.result||!Array.isArray(j.result.list))return[];return asc(j.result.list.map(r=>({t:+r[0],o:+r[1],h:+r[2],l:+r[3],c:+r[4],v:+r[5]})))},
  async tick(){const j=await gj("https://api.bybit.com/v5/market/tickers?category=linear");return((j.result&&j.result.list)||[]).filter(x=>/USDT$/.test(x.symbol)).map(x=>{const s=x.symbol.slice(0,-4),p=+x.lastPrice,o=+x.prevPrice24h;return{s,p,o,...chg(p,o),v:+x.turnover24h||0,h:num(x.highPrice24h),l:num(x.lowPrice24h),g:grp(s)}})},
  ws:{url:()=>"wss://stream.bybit.com/v5/public/linear",sub:(k,sym,tf)=>k.send(JSON.stringify({op:"subscribe",args:[`kline.${BYI[tf]}.${sym}USDT`]})),ping:k=>k.send(JSON.stringify({op:"ping"})),
    msg(d){const m=JSON.parse(d);if(!m.topic||!m.topic.startsWith("kline.")||!Array.isArray(m.data))return null;const r=m.data[m.data.length-1];return r?{t:+r.start,o:+r.open,h:+r.high,l:+r.low,c:+r.close,v:+r.volume}:null}}};

// ---------- Binance Futures (USDT-Perpetuals) – liefert auch das Käufer-Volumen ----------
const binf={id:"binf",name:"Binance Futures",short:"Binance Fut.",perp:true,tfs:Object.keys(MS),tv:s=>"BINANCE:"+s+"USDT.P",
  async kl(sym,tf,limit,end){const j=await gj(`https://fapi.binance.com/fapi/v1/klines?symbol=${sym}USDT&interval=${tf}&limit=${Math.min(1000,limit||1000)}${end?"&endTime="+end:""}`);
    return Array.isArray(j)?asc(j.map(r=>({t:+r[0],o:+r[1],h:+r[2],l:+r[3],c:+r[4],v:+r[5],b:+r[9]}))):[]},
  async tick(){const j=await gj("https://fapi.binance.com/fapi/v1/ticker/24hr");return(Array.isArray(j)?j:[]).filter(x=>/USDT$/.test(x.symbol)&&+x.closeTime>Date.now()-2*864e5).map(x=>{const s=x.symbol.slice(0,-4),p=+x.lastPrice,o=+x.openPrice;return{s,p,o,...chg(p,o),v:+x.quoteVolume||0,h:num(x.highPrice),l:num(x.lowPrice),g:grp(s)}})},
  ws:{url:(sym,tf)=>`wss://fstream.binance.com/market/ws/${sym.toLowerCase()}usdt@kline_${tf}`,quiet:true,sub(){},ping(){},
    msg(d){const m=JSON.parse(d),k=m&&m.k;return k?{t:+k.t,o:+k.o,h:+k.h,l:+k.l,c:+k.c,v:+k.v,b:+k.V}:null}}};

// ---------- Bitget (USDT-Futures) ----------
const BGI={"1m":"1m","3m":"3m","5m":"5m","15m":"15m","30m":"30m","1h":"1H","2h":"2H","4h":"4H","12h":"12Hutc","1d":"1Dutc","1w":"1Wutc","1M":"1Mutc"};
const bitget={id:"bitget",name:"Bitget Perp",short:"Bitget",perp:true,tfs:Object.keys(BGI),tv:s=>"BITGET:"+s+"USDT.P",
  async kl(sym,tf,limit,end){const q=`symbol=${sym}USDT&productType=USDT-FUTURES&granularity=${BGI[tf]}`,row=r=>({t:+r[0],o:+r[1],h:+r[2],l:+r[3],c:+r[4],v:+r[5]});
    // aktuelle Kerzen: bis 1000 je Abruf; ältere über die Historie (200 je Abruf)
    if(!end){const j=await gj(`https://api.bitget.com/api/v2/mix/market/candles?${q}&limit=${Math.min(1000,limit||1000)}`);return j.code==="00000"&&Array.isArray(j.data)?asc(j.data.map(row)):[]}
    let out=[],e=end;for(let i=0;i<Math.ceil(Math.min(1000,limit||200)/200);i++){const j=await gj(`https://api.bitget.com/api/v2/mix/market/history-candles?${q}&limit=200&endTime=${e}`);const a=j.code==="00000"&&Array.isArray(j.data)?j.data.map(row):[];if(!a.length)break;out=out.concat(a);e=Math.min(...a.map(x=>x.t))-1}
    return asc(out)},
  async tick(){const j=await gj("https://api.bitget.com/api/v2/mix/market/tickers?productType=USDT-FUTURES");return(Array.isArray(j.data)?j.data:[]).filter(x=>/USDT$/.test(x.symbol)).map(x=>{const s=x.symbol.slice(0,-4),p=+x.lastPr,o=+x.openUtc||+x.open24h;return{s,p,o,...chg(p,o),v:+x.usdtVolume||+x.quoteVolume||0,h:num(x.high24h),l:num(x.low24h),g:grp(s)}})},
  ws:{url:()=>"wss://ws.bitget.com/v2/ws/public",sub:(k,sym,tf)=>k.send(JSON.stringify({op:"subscribe",args:[{instType:"USDT-FUTURES",channel:"candle"+BGI[tf],instId:sym+"USDT"}]})),ping:k=>k.send("ping"),
    msg(d){if(d==="pong")return null;const m=JSON.parse(d);if(!m.arg||!Array.isArray(m.data)||!m.data.length)return null;const r=m.data[m.data.length-1];return{t:+r[0],o:+r[1],h:+r[2],l:+r[3],c:+r[4],v:+r[5]}}}};

// ---------- Hyperliquid (Perpetuals; Coin-Namen mit Groß-/Kleinschreibung wie „kPEPE“) ----------
// Zusatzmärkte (HIP-3): eigene kleine Handelsplätze auf Hyperliquid mit Aktien, Indizes, Rohstoffen und Währungen. Sie heißen dort „platz:NAME“ (z. B. xyz:TSLA);
// hier steht nur NAME. Gibt es ihn mehrfach, zählt der Platz mit dem größten Umsatz; die normalen Coins der Börse haben immer Vorrang.
const HLN={},HLX={};let hlT=0,hlX=[],hlXT=0,hlXP=null,hlD=null,hlDT=0;const HLU="https://api.hyperliquid.xyz/info";
const XNM={XYZ100:"Nasdaq 100 (XYZ100)",SP500:"S&P 500",US500:"S&P 500",USA500:"S&P 500",USTECH:"US-Technologie",USA100:"Nasdaq 100",JP225:"Nikkei 225",KR200:"KOSPI 200",GOLD:"Gold",SILVER:"Silber",COPPER:"Kupfer",PLATINUM:"Platin",PALLADIUM:"Palladium",ALUMINIUM:"Aluminium",CL:"Öl (WTI)",WTI:"Öl (WTI)",USOIL:"Öl (WTI)",OIL:"Öl",BRENTOIL:"Öl (Brent)",NATGAS:"Erdgas",GAS:"Erdgas",EUR:"Euro / US-Dollar",GBP:"Pfund / US-Dollar",JPY:"US-Dollar / Yen"};
const XMET=/^(GOLD|SILVER|COPPER|PLATINUM|PALLADIUM|ALUMINIUM|CL|WTI|USOIL|OIL|BRENTOIL|NATGAS|GAS|CORN|WHEAT|URANIUM)$/,XIDX=/^(XYZ100|SP500|US500|USA500|USA100|USTECH|SMALL2000|JP225|KR200|DXY|VIX)$/;
const hlRow=(x,q,s,g,n)=>{const p=+q.markPx||+q.midPx,o=+q.prevDayPx;return x.isDelisted||!(p>0)?null:{s,p,o,...chg(p,o),v:+q.dayNtlVlm||0,h:null,l:null,g,...(n?{n}:{})}};
async function hlMeta(){if(Date.now()-hlT<6e5&&Object.keys(HLN).length)return null;const j=await pj(HLU,{type:"metaAndAssetCtxs"});hlT=Date.now();const u=(j&&j[0]&&j[0].universe)||[];for(const k in HLN)delete HLN[k];u.forEach(x=>{if(x&&x.name&&!x.isDelisted)HLN[String(x.name).toUpperCase()]=x.name});return j}
// Zusatzmärkte höchstens alle 30 s abfragen (die Watchlist fragt alle 5 s – sonst wäre das Abruf-Limit der Börse schnell erreicht); gleichzeitige Anfragen teilen sich einen Abruf
function hlExtra(){if(Date.now()-hlXT<3e4)return Promise.resolve(hlX);if(hlXP)return hlXP;
  return hlXP=(async()=>{try{if(!hlD||Date.now()-hlDT>36e5){const d=await pj(HLU,{type:"perpDexs"},8000);hlD=(Array.isArray(d)?d:[]).filter(x=>x&&x.name).map(x=>x.name).slice(0,10);hlDT=Date.now()}
      const best={};await Promise.all(hlD.map(async dex=>{try{const j=await pj(HLU,{type:"metaAndAssetCtxs",dex},8000),u=(j&&j[0]&&j[0].universe)||[],c=(j&&j[1])||[];
        u.forEach((x,i)=>{if(!x||!x.name)return;const full=String(x.name),s=full.slice(full.indexOf(":")+1).toUpperCase().replace(/[^A-Z0-9]/g,"");if(!s||HLN[s])return;
          const r=hlRow(x,c[i]||{},s,XMET.test(s)?"Rohstoff":XIDX.test(s)?"Index":grp(s)||"Aktie/Sonstiges",XNM[s]);if(r&&(!best[s]||r.v>best[s].r.v))best[s]={r,full}})}catch(e){}}));
      const ks=Object.keys(best);if(ks.length){for(const s of ks)HLX[s]=best[s].full;hlX=ks.map(s=>best[s].r)}hlXT=Date.now()}catch(e){hlXT=Date.now()-2e4}finally{hlXP=null}return hlX})()}
const hlName=s=>HLN[s]||HLX[s]||s;
async function hlReady(sym){if(!Object.keys(HLN).length)try{await hlMeta()}catch(e){}if(!HLN[sym]&&!HLX[sym])await hlExtra()}
const hl={id:"hl",name:"Hyperliquid",short:"Hyperliquid",perp:true,extra:["TSLA","GOLD","XYZ100"],tfs:Object.keys(MS),tv:s=>HLX[s]&&!HLN[s]?s:"HYPERLIQUID:"+s+"USD",
  async kl(sym,tf,limit,end){await hlReady(sym);const n=Math.min(1000,limit||1000),e=end||Date.now(),j=await pj(HLU,{type:"candleSnapshot",req:{coin:hlName(sym),interval:tf,startTime:e-(n+1)*MS[tf],endTime:e}});
    return Array.isArray(j)?asc(j.map(r=>({t:+r.t,o:+r.o,h:+r.h,l:+r.l,c:+r.c,v:+r.v}))).slice(-n):[]},
  async tick(){hlT=0;const j=await hlMeta(),u=(j&&j[0]&&j[0].universe)||[],c=(j&&j[1])||[],a=u.map((x,i)=>{const s=String(x.name).toUpperCase();return hlRow(x,c[i]||{},s,grp(s))}).filter(Boolean);const ex=hlExtra();return a.concat((hlX.length?hlX:await ex).filter(x=>!HLN[x.s]))},
  ws:{url:()=>"wss://api.hyperliquid.xyz/ws",sub:(k,sym,tf)=>k.send(JSON.stringify({method:"subscribe",subscription:{type:"candle",coin:hlName(sym),interval:tf}})),ping:k=>k.send(JSON.stringify({method:"ping"})),
    msg(d){const m=JSON.parse(d),r=m&&m.channel==="candle"&&m.data;return r?{t:+r.t,o:+r.o,h:+r.h,l:+r.l,c:+r.c,v:+r.v}:null}}};

// ---------- BingX (Perpetuals; auch Forex, Indizes, Rohstoffe, Aktien mit den Vorsilben NCFX / NCSI / NCCO / NCSK) ----------
const BXG={NCFX:"Forex",NCSI:"Index",NCCO:"Rohstoff",NCSK:"Aktie"};
const bingx={id:"bingx",name:"BingX Perp",short:"BingX",perp:true,test:true,off:true,tfs:Object.keys(MS),tv:s=>"BINGX:"+s.replace(/^NC(FX|SI|CO|SK)/,"").replace("2USD","USD")+(/^NC/.test(s)?"":"USDT.P"),
  async kl(sym,tf,limit,end){const j=await gj(`https://open-api.bingx.com/openApi/swap/v3/quote/klines?symbol=${sym}-USDT&interval=${tf}&limit=${Math.min(1000,limit||1000)}${end?"&endTime="+end:""}`);
    return j.code===0&&Array.isArray(j.data)?asc(j.data.map(r=>({t:+r.time,o:+r.open,h:+r.high,l:+r.low,c:+r.close,v:+r.volume}))):[]},
  async tick(){const j=await gj("https://open-api.bingx.com/openApi/swap/v2/quote/ticker");return(Array.isArray(j.data)?j.data:[]).filter(x=>/-USDT$/.test(x.symbol)).map(x=>{const s=x.symbol.slice(0,-5).replace(/[^A-Za-z0-9]/g,"").toUpperCase(),p=+x.lastPrice,o=+x.openPrice,pre=s.slice(0,4);
      return{s,p,o,...chg(p,o),v:+x.quoteVolume||0,h:num(x.highPrice),l:num(x.lowPrice),g:BXG[pre]||grp(s),n:BXG[pre]?s.slice(4).replace("2USD","/USD"):""}})},
  // Live-Daten kommen gepackt (gzip) an und werden hier entpackt
  ws:{url:()=>"wss://open-api-swap.bingx.com/swap-market",binary:true,sub:(k,sym,tf)=>k.send(JSON.stringify({id:"k"+Date.now(),reqType:"sub",dataType:`${sym}-USDT@kline_${tf}`})),ping(){},
    async msg(d,sym,tf,sock){let t=d;if(typeof d!=="string"){if(typeof DecompressionStream==="undefined")return null;t=await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("gzip"))).text()}
      if(t==="Ping"||/"ping"/i.test(t.slice(0,20))){try{sock.send("Pong")}catch(e){}return null}const m=JSON.parse(t),a=m&&m.data;const r=Array.isArray(a)?a[a.length-1]:a;if(!r||r.c==null)return null;
      return{t:+(r.T||r.t||r.time),o:+(r.o||r.open),h:+(r.h||r.high),l:+(r.l||r.low),c:+(r.c||r.close),v:+(r.v||r.volume)}}}};

// ---------- Bausteine für Börsen, die nicht jeden Zeitrahmen fertig liefern und live nur einzelne Trades schicken ----------
// Beginn der Kerze, in die ein Zeitpunkt fällt (Woche ab Montag, Monat ab dem 1., alles UTC)
const bkt=(t,tf)=>{if(tf==="1M"){const d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)}const m=MS[tf],off=tf==="1w"?4*864e5:0;return Math.floor((t-off)/m)*m+off};
// kleine Kerzen zu größeren zusammenfassen; die älteste kann unvollständig sein und fällt weg
function roll(a,tf){const o=[];for(const x of a){const t=bkt(x.t,tf),l=o[o.length-1];if(l&&l.t===t){l.h=Math.max(l.h,x.h);l.l=Math.min(l.l,x.l);l.c=x.c;l.v+=x.v}else o.push({...x,t})}if(o.length>1&&a[0].t!==o[0].t)o.shift();return o}
// Kerzen seitenweise holen: get(vonMs,bisMs) liefert höchstens „max“ Kerzen des Basis-Zeitrahmens; je 4 Abrufe gleichzeitig. Scheitert eine Seite, bleibt nur der lückenlose neueste Teil
async function pages(get,base,tf,limit,end,max,cap){const st=MS[base],f=Math.round(MS[tf]/st),e=end||Date.now(),n=Math.min(cap,Math.ceil((limit||1000)*f/max)),res=new Array(n).fill(null);let i=0;
  const run=async()=>{while(i<n){const q=i++;const b=e-q*max*st;try{res[q]=await get(b-max*st+1,b)}catch(x){if(q===0)throw x}}};await Promise.all([run(),run(),run(),run()]);
  let out=[];for(const r of res){if(!r)break;out=out.concat(r)}out=asc(out.filter(x=>x.t<=e));return(f>1?roll(out,tf):out).slice(-(limit||1000))}
// laufende Kerze aus Trades: Start mit der letzten Kerze der Börse, danach zählt jeder Trade {t,p,q} dazu
async function build(sock,A,sym,tf,tr){if(!tr||!(tr.p>0))return null;const t=bkt(tr.t,tf);
  if(!sock._b){if(!sock._w)sock._w=A.kl(sym,tf,2).then(a=>{sock._b=a[a.length-1]||null}).catch(()=>{});await sock._w;sock._w=null;if(!sock._b||t>sock._b.t)sock._b={t,o:tr.p,h:tr.p,l:tr.p,c:tr.p,v:0}}
  const b=sock._b;if(t<b.t)return null;if(t>b.t)sock._b={t,o:tr.p,h:tr.p,l:tr.p,c:tr.p,v:tr.q||0};else{b.h=Math.max(b.h,tr.p);b.l=Math.min(b.l,tr.p);b.c=tr.p;b.v+=tr.q||0}return{...sock._b}}

// ---------- Kandidaten: noch ausgeblendet (off), bis der Börsen-Test im Browser grün ist ----------
// Coinbase (Spot in US-Dollar)
const CBG={"1m":"1m","3m":"1m","5m":"5m","15m":"15m","30m":"15m","1h":"1h","2h":"1h","4h":"1h","12h":"1h","1d":"1d","1w":"1d","1M":"1d"};
const coinbase={id:"coinbase",name:"Coinbase Spot",short:"Coinbase",perp:false,test:true,off:true,tfs:Object.keys(CBG),tv:s=>"COINBASE:"+s+"USD",
  async kl(sym,tf,limit,end){const base=CBG[tf],g=MS[base]/1e3;return pages(async(a,b)=>{const j=await gj(`https://api.exchange.coinbase.com/products/${sym}-USD/candles?granularity=${g}&start=${new Date(a).toISOString()}&end=${new Date(b).toISOString()}`);
      return Array.isArray(j)?j.map(r=>({t:+r[0]*1e3,o:+r[3],h:+r[2],l:+r[1],c:+r[4],v:+r[5]})):[]},base,tf,limit,end,299,12)},
  async tick(){const j=await gj("https://api.exchange.coinbase.com/products/spark-lines");return Object.keys(j||{}).filter(k=>/-USD$/.test(k)&&Array.isArray(j[k])&&j[k].length).map(k=>{const a=j[k].slice().sort((x,y)=>x[0]-y[0]),s=k.slice(0,-4),p=+a[a.length-1][4],o=+a[0][3];return{s,p,o,...chg(p,o),v:0,h:Math.max(...a.map(r=>+r[2])),l:Math.min(...a.map(r=>+r[1])),g:""}})},
  ws:{url:()=>"wss://ws-feed.exchange.coinbase.com",quiet:true,sub:(k,sym)=>k.send(JSON.stringify({type:"subscribe",product_ids:[sym+"-USD"],channels:["matches"]})),ping(){},
    msg(d,sym,tf,sock){const m=JSON.parse(d);return m.type==="match"||m.type==="last_match"?build(sock,coinbase,sym,tf,{t:Date.parse(m.time),p:+m.price,q:m.type==="match"?+m.size:0}):null}}};
// Bitstamp (Spot in US-Dollar)
const BSG={"1m":60,"3m":180,"5m":300,"15m":900,"30m":1800,"1h":3600,"2h":7200,"4h":14400,"12h":43200,"1d":86400};
const bitstamp={id:"bitstamp",name:"Bitstamp Spot",short:"Bitstamp",perp:false,test:true,off:true,tfs:Object.keys(MS),tv:s=>"BITSTAMP:"+s+"USD",
  async kl(sym,tf,limit,end){const base=BSG[tf]?tf:"1d";return pages(async(a,b)=>{const j=await gj(`https://www.bitstamp.net/api/v2/ohlc/${sym.toLowerCase()}usd/?step=${BSG[base]}&limit=1000&start=${Math.ceil(a/1e3)}&end=${Math.floor(b/1e3)}`);
      return((j&&j.data&&j.data.ohlc)||[]).map(r=>({t:+r.timestamp*1e3,o:+r.open,h:+r.high,l:+r.low,c:+r.close,v:+r.volume}))},base,tf,limit,end,1000,4)},
  async tick(){const j=await gj("https://www.bitstamp.net/api/v2/ticker/");return(Array.isArray(j)?j:[]).filter(x=>/\/USD$/.test(x.pair||"")).map(x=>{const s=x.pair.slice(0,-4),p=+x.last,o=+x.open_24||+x.open;return{s,p,o,...chg(p,o),v:(+x.volume||0)*p,h:num(x.high),l:num(x.low),g:""}}).filter(x=>x.p>0)},
  ws:{url:()=>"wss://ws.bitstamp.net",quiet:true,sub:(k,sym)=>k.send(JSON.stringify({event:"bts:subscribe",data:{channel:"live_trades_"+sym.toLowerCase()+"usd"}})),ping:k=>k.send(JSON.stringify({event:"bts:heartbeat"})),
    msg(d,sym,tf,sock){const m=JSON.parse(d);return m.event==="trade"&&m.data?build(sock,bitstamp,sym,tf,{t:Math.floor(+m.data.microtimestamp/1e3)||+m.data.timestamp*1e3,p:+m.data.price,q:+m.data.amount}):null}}};
// Kraken Futures (Perpetuals in US-Dollar; Bitcoin heißt dort XBT)
const KRG={"1m":"1m","3m":"1m","5m":"5m","15m":"15m","30m":"30m","1h":"1h","2h":"1h","4h":"4h","12h":"12h","1d":"1d","1w":"1w","1M":"1d"},krS=s=>"PF_"+(s==="BTC"?"XBT":s)+"USD";
const krakenf={id:"krakenf",name:"Kraken Futures",short:"Kraken Fut.",perp:true,test:true,off:true,tfs:Object.keys(MS),tv:s=>"KRAKEN:"+(s==="BTC"?"XBT":s)+"USD.PM",
  async kl(sym,tf,limit,end){const base=KRG[tf];return pages(async(a,b)=>{const j=await gj(`https://futures.kraken.com/api/charts/v1/trade/${krS(sym)}/${base}?from=${Math.floor(a/1e3)}&to=${Math.floor(b/1e3)}`);
      return((j&&j.candles)||[]).map(r=>({t:+r.time,o:+r.open,h:+r.high,l:+r.low,c:+r.close,v:+r.volume}))},base,tf,limit,end,2000,3)},
  async tick(){const j=await gj("https://futures.kraken.com/derivatives/api/v3/tickers");return((j&&j.tickers)||[]).filter(x=>/^PF_[A-Z0-9]+USD$/i.test(x.symbol||"")&&!x.suspended).map(x=>{let s=x.symbol.toUpperCase().slice(3,-3);if(s==="XBT")s="BTC";const p=+x.last||+x.markPrice,o=+x.open24h;return{s,p,o,...chg(p,o),v:+x.volumeQuote||0,h:num(x.high24h),l:num(x.low24h),g:grp(s)}}).filter(x=>x.p>0)},
  ws:{url:()=>"wss://futures.kraken.com/ws/v1",sub:(k,sym)=>{k.send(JSON.stringify({event:"subscribe",feed:"heartbeat"}));k.send(JSON.stringify({event:"subscribe",feed:"trade",product_ids:[krS(sym)]}))},ping(){},
    msg(d,sym,tf,sock){const m=JSON.parse(d);return m.feed==="trade"&&m.price?build(sock,krakenf,sym,tf,{t:+m.time,p:+m.price,q:+m.qty}):null}}};

const all={bybit,binf,bitget,hl,bingx,coinbase,bitstamp,krakenf},byName={};Object.values(all).forEach(a=>{byName[a.name]=a});
return{all,byName,MS,get:id=>all[id]||null,src:name=>byName[name]||null};
})();
if(typeof module!=="undefined")module.exports=EX;
