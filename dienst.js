// Verbindung zum eigenen Hintergrunddienst (dienst/worker.js): Abgleich zwischen PC und Handy und Alarme bei geschlossener App.
// Aus einem geheimen Schlüssel entstehen zwei: einer weist das Gerät aus, der andere verschlüsselt die Daten. Den zweiten bekommt der Dienst nie.
(function(){
"use strict";
const SL=typeof SLOT!=="undefined"&&!!SLOT,ZK="lcDienst",MK="lcDienstStand",g=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},s=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
let Z=g(ZK,null),K=null,busy=false,off=0,err="",lastOk=0,alH="",dlg=null;
window.dienstAn=()=>!!Z;
const te=new TextEncoder(),b64=b=>{let r="";const a=new Uint8Array(b);for(let i=0;i<a.length;i+=8192)r+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(r).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")},un=t=>Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function keys(sec){const d=async p=>crypto.subtle.digest("SHA-256",te.encode(p+"|"+sec));return{tok:b64(await d("zugang")),enc:await crypto.subtle.importKey("raw",await d("inhalt"),"AES-GCM",false,["encrypt","decrypt"]),mac:await crypto.subtle.importKey("raw",await d("namen"),{name:"HMAC",hash:"SHA-256"},false,["sign"])}}
const zu=async o=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},K.enc,te.encode(JSON.stringify(o)))),a=new Uint8Array(12+c.length);a.set(iv);a.set(c,12);return b64(a)};
const auf=async t=>{const a=un(t);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:a.subarray(0,12)},K.enc,a.subarray(12))))};
const name=async k=>b64(await crypto.subtle.sign("HMAC",K.mac,te.encode(k)));
async function api(p,b,z=Z,k=K){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{const r=await fetch(z.url+p,{method:b===undefined?"GET":"POST",signal:c.signal,headers:{Authorization:"Bearer "+(k?k.tok:""),...(b===undefined?{}:{"Content-Type":"application/json"})},body:b===undefined?undefined:JSON.stringify(b)});let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw new Error(j&&j.fehler||"Der Dienst antwortet nicht richtig (HTTP "+r.status+").");return j}finally{clearTimeout(t)}}

// ---------- Abgleich ----------
// Was mitwandert: Zeichnungen, Watchlisten, Fähnchen, Notizen, Alarme, Indikatoren und Profile, Vorlagen, Favoriten. Ansicht, Fenstergrößen und Farben bleiben je Gerät
const WAHL=/^(bcbD:.+|blcWl|blcFlag|blcFlagX|blcNote|blcAlarms|blcDwT|blcDwTN|blcCtf|blcFav|blcToolFav|blcTileOrd|blcColRec)$/,CFG="blc1#cfg";
const hs=t=>{let a=5381,b=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)+c|0}return(a>>>0).toString(36)+(b>>>0).toString(36)+t.length};
function lokal(){const m={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(WAHL.test(k))m[k]=localStorage.getItem(k)}const b=g("blc1",null);if(b&&b.cfg)m[CFG]=JSON.stringify({cfg:b.cfg,profiles:b.profiles||{}});return m}
const beschaeftigt=()=>!!(S.pend||S.dwd||(typeof drag!=="undefined"&&drag)||(window.alDienst&&alDienst.busy())||document.querySelector(".dwDlg:not([hidden]),#dwDlg:not([hidden])"));
// Wert übernehmen und die offene Seite auffrischen
function setze(k,v){const key=k===CFG?"blc1":k;let neu=v;if(k===CFG){const b=g("blc1",{}),n=JSON.parse(v);b.cfg=n.cfg;b.profiles=n.profiles;neu=JSON.stringify(b)}
  const alt=localStorage.getItem(key);if(alt===neu)return true;try{localStorage.setItem(key,neu)}catch(e){return false}
  if(key==="blcWl"||key==="blcFlag"||key==="blc1"||key==="blcAlarms")dispatchEvent(new StorageEvent("storage",{key,oldValue:alt,newValue:neu}));
  if(k===CFG)try{S.profiles=JSON.parse(neu).profiles||{}}catch(e){}
  if(key===dwKey()){loadDw();paint()}return true}
// Beide Geräte haben dieselbe Liste geändert: Einträge zusammenführen (bei gleichem Eintrag gewinnt dieses Gerät), statt eine Seite zu verlieren
function misch(k,hier,dort){if(!/^bcbD:|^blcAlarms$/.test(k))return null;try{const a=JSON.parse(hier),b=JSON.parse(dort);if(!Array.isArray(a)||!Array.isArray(b))return null;const ids=new Set(a.map(x=>x&&x.id));return JSON.stringify(a.concat(b.filter(x=>x&&!ids.has(x.id))))}catch(e){return null}}
async function runde(){if(!Z||SL||busy||!K)return;if(beschaeftigt())return;busy=true;try{
    const M=g(MK,{seit:0,meld:null,k:{}}),L=lokal(),now=Date.now()+off,put=[],von={};let gr=0;
    for(const k in L){const h=hs(L[k]),m=M.k[k];if(m&&m.h===h){if(m.d)delete m.d;continue}const e=M.k[k]=m||{t:0};if(!e.d)e.d=now;
      if(L[k].length>6e5||gr>2e6||put.length>=60)continue;const n=await name(k),v=await zu({k,v:L[k]});gr+=v.length;put.push({k:n,v,t:Math.floor(now),b:e.t});von[n]={k,h,t:Math.floor(now)}}
    s(MK,M);const r=await api("/sync",{seit:M.seit,meld:M.meld||0,put});off=r.jetzt-Date.now();
    for(const n of r.ok){const o=von[n];if(o)M.k[o.k]={t:o.t,h:o.h}}
    let voll=true;for(const it of r.items){let o;try{o=await auf(it.v)}catch(e){continue}const k=o.k;if(k!==CFG&&!WAHL.test(k))continue;const m=M.k[k];if(m&&m.t===it.t&&!m.d)continue;
      if(beschaeftigt()){voll=false;break}const cur=lokal()[k],dirty=cur!=null&&(!m||m.h!==hs(cur))&&cur!==o.v;
      if(dirty){const x=misch(k,cur,o.v);if(x!=null){if(!setze(k,x)){voll=false;break}M.k[k]={t:it.t,h:hs(o.v),...(x!==o.v?{d:now}:{})};continue}
        if(m&&m.d>it.t){M.k[k]={t:it.t,h:hs(o.v),d:m.d};continue}} // hier ist neuer: bleibt, geht in der nächsten Runde hoch
      if(!setze(k,o.v)){voll=false;break}M.k[k]={t:it.t,h:hs(o.v)}}
    if(voll&&r.items.length)M.seit=Math.max(M.seit,...r.items.map(x=>x.rev));
    if(M.meld==null)M.meld=r.meld.length?r.meld[r.meld.length-1].id:0;else for(const x of r.meld){M.meld=Math.max(M.meld,x.id);if(x.al!=="probe")melde(x)}
    s(MK,M);await alarme();if(err){err="";zeig()}lastOk=Date.now()}
  catch(e){const t=netz(e);if(t!==err){err=t;zeig()}}finally{busy=false}}
const netz=e=>e&&(e.name==="TypeError"||e.name==="AbortError")?"Der Dienst ist gerade nicht erreichbar.":String(e&&e.message||e);

// ---------- Alarme ----------
// Linien-Alarme aus allen gespeicherten Zeichnungen: der Dienst rechnet die Höhe der Linie zu jeder Minute selbst aus
function linien(){const o=[];for(let i=0;i<localStorage.length;i++){const m=/^bcbD:k:([A-Z0-9]{1,20})$/.exec(localStorage.key(i));if(!m)continue;for(const d of g(m[0],[])||[]){if(!d||!d.alarm||!Array.isArray(d.pts)||!d.pts[0])continue;const p=d.pts;
    const ln=d.type==="tl"&&p[1]&&p[1].t!==p[0].t?[p[0].t,p[0].p,p[1].t,p[1].p]:d.type==="hl"||d.type==="ray"?[p[0].t,p[0].p,p[0].t,p[0].p]:null;if(!ln)continue;
    o.push({id:"ln:"+d.id,v:ln.join("|")+"|"+(d.alarmOnce?1:0),sym:m[1],c:"x",p:p[0].p,ln,trig:d.alarmOnce?"once":"every",txt:`${m[1]}: ${{tl:"Trendlinie",hl:"Horizontale Linie",ray:"Strahl"}[d.type]} gekreuzt`})}}return o}
async function alarme(){if(!window.alDienst)return;const ex=S.ex,L=alDienst.liste().concat(linien()).map(a=>({...a,ex,...(ex==="hl"?{coin:EX.hlCoin(a.sym)}:{})})),h=hs(JSON.stringify(L));if(h===alH)return;await api("/alarme",{liste:L});alH=h}
function melde(x){if(x.al.startsWith("ln:")){const id=x.al.slice(3),k="bcbD:k:"+x.sym,a=g(k,[]),d=Array.isArray(a)&&a.find(q=>q&&String(q.id)===id);if(d&&d.alarmOnce&&d.alarm){d.alarm=false;setze(k,JSON.stringify(a))}}window.alDienst&&alDienst.gemeldet(x)}
async function pushAn(pub){if(!("serviceWorker"in navigator)||!("PushManager"in window))throw new Error("Dieser Browser kann keine Benachrichtigungen bei geschlossener App. Auf dem iPhone muss die Seite zuerst zum Home-Bildschirm hinzugefügt werden.");
  if(await Notification.requestPermission()!=="granted")throw new Error("Benachrichtigungen sind nicht erlaubt. Bitte in den Browser-Einstellungen für chart.kompassapps.de freigeben.");
  const r=await navigator.serviceWorker.ready;let p=await r.pushManager.getSubscription();if(p&&p.options&&p.options.applicationServerKey&&b64(p.options.applicationServerKey)!==pub){await p.unsubscribe();p=null}
  if(!p)p=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:un(pub)});await api("/geraet",{ep:p.endpoint});const c=await caches.open("chart-dienst");await c.put("/dienst-zugang",new Response(JSON.stringify({url:Z.url,tok:K.tok})));Z.push=true;s(ZK,Z)}
async function pushAus(){try{const r=await navigator.serviceWorker.ready,p=await r.pushManager.getSubscription();if(p){try{await api("/geraet",{ep:p.endpoint,weg:1})}catch(e){}await p.unsubscribe()}await caches.delete("chart-dienst")}catch(e){}if(Z){Z.push=false;s(ZK,Z)}}

// ---------- Verbinden ----------
const adr=t=>{let u;try{u=new URL(/^https?:\/\//.test(t.trim())?t.trim():"https://"+t.trim())}catch(e){return null}return u.protocol==="https:"||u.hostname==="localhost"?u.origin:null};
async function verbinde(url,sec,neu){const k=await keys(sec),z={url,sec};if(neu){const i=await api("/",undefined,z,k);if(i.dienst!=="live-chart")throw new Error("Unter dieser Adresse läuft nicht der Live-Chart-Dienst.");if(!i.frei)throw new Error("Dieser Dienst ist schon mit einem anderen Gerät verbunden. Nimm dort den Kopplungs-Link.")}
  const r=await api("/start",{},z,k);Z={...z,pub:r.push};K=k;alH="";localStorage.removeItem(MK);s(ZK,Z);s(MK,{seit:0,meld:null,k:{}})}
const koppel=()=>location.origin+location.pathname+"#koppeln="+encodeURIComponent(JSON.stringify([Z.url,Z.sec]));
async function gekoppelt(roh){let a;try{a=JSON.parse(decodeURIComponent(roh))}catch(e){}if(!Array.isArray(a)||!adr(String(a[0]))||!/^[\w-]{40,50}$/.test(a[1])){toast("Dieser Kopplungs-Link ist nicht vollständig.");return}
  if(Z&&Z.sec===a[1]){toast("Dieses Gerät ist schon verbunden.");return}
  if(!confirm(`Dieses Gerät mit deinem Dienst verbinden?\n\n${new URL(a[0]).host}\n\nÜbernimmt Zeichnungen, Watchlisten, Alarme und Indikatoren von dort. Was es dort noch nicht gibt, bleibt und wird hochgeladen. Zur Sicherheit wird vorher eine Sicherungsdatei gespeichert.\n\nNur bestätigen, wenn der Link von dir selbst stammt.`))return;
  try{$("bakSave").click();await verbinde(adr(a[0]),a[1],false);
    // erster Abgleich: der Stand des Dienstes gilt (die jetzigen Werte zählen als „nicht geändert“)
    const r=await api("/sync",{seit:0,meld:0,put:[]}),M=g(MK,{});for(const it of r.items){try{const o=await auf(it.v);if((o.k===CFG||WAHL.test(o.k))&&setze(o.k,o.v))M.k[o.k]={t:it.t,h:hs(o.v)}}catch(e){}}
    M.seit=Math.max(0,...r.items.map(x=>x.rev));M.meld=Math.max(0,...r.meld.map(x=>x.id));s(MK,M);toast("Verbunden – "+r.items.length+" Einträge übernommen.",4000);await runde();dienstAuf()}catch(e){toast(netz(e),6000)}}
function zeig(t,cls){if(!dlg)return;const an=!!Z,h=an?`<p class="${err?"no":"ok"}">${err?"✗ "+esc(err):"✓ Verbunden"+(lastOk?" · zuletzt abgeglichen "+new Date(lastOk).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})+" Uhr":"")}</p>
    <h4>Alarme auf diesem Gerät</h4><p>${Z.push?"An. Alarme kommen auch, wenn die App zu ist.":"Aus. Schalte sie auf jedem Gerät ein, das dich benachrichtigen soll."}</p><div class="row">${Z.push?`<button class="btn" data-d="probe">Probe-Alarm schicken</button><button class="btn ghost" data-d="paus">Ausschalten</button>`:`<button class="btn" data-d="pan">Alarme hier einschalten</button>`}</div>
    <h4>Zweites Gerät verbinden</h4><p>Öffne diesen Link auf dem anderen Gerät. Er ist wie ein Schlüssel: nur an dich selbst schicken.</p><div class="row"><button class="btn ghost" data-d="link">Kopplungs-Link kopieren</button>${navigator.share?`<button class="btn ghost" data-d="teil">Teilen …</button>`:""}</div>
    <h4>Trennen</h4><p>Deine Daten bleiben auf diesem Gerät.</p><div class="row"><button class="btn ghost" data-d="weg">Verbindung trennen</button></div>`
  :`<p>Mit einem kleinen eigenen Dienst bekommst du Alarme auch bei geschlossener App, und PC und Handy haben immer dieselben Zeichnungen, Listen und Einstellungen. Die Daten werden vorher verschlüsselt.</p><p>Einmal einrichten, kostenlos, etwa 10 Minuten: <a href="dienst.html" target="_blank" rel="noopener" style="color:var(--gold)">Anleitung öffnen</a></p>
    <h4>Adresse deines Dienstes</h4><input type="url" id="dnU" placeholder="https://live-chart.dein-name.workers.dev" autocomplete="off"><div class="row"><button class="btn" data-d="neu">Verbinden</button></div><p>Ist schon ein anderes Gerät verbunden? Dann öffne hier den Kopplungs-Link von dort.</p>`;
  const alt=$("dnU")&&$("dnU").value;dlg.firstChild.innerHTML=`<h3><span>Handy-Alarme &amp; Abgleich</span><button class="btn ghost" data-d="x" aria-label="Schließen">✕</button></h3>${t?`<p class="${cls||"ok"}">${esc(t)}</p>`:""}${h}`;if(alt&&$("dnU"))$("dnU").value=alt}
window.dienstAuf=()=>{if(!dlg){dlg=document.createElement("div");dlg.className="dnM";dlg.innerHTML=`<div class="dnB" role="dialog" aria-modal="true" aria-label="Handy-Alarme und Abgleich"></div>`;document.body.appendChild(dlg);dlg.addEventListener("click",klick)}zeig()};
async function klick(e){if(e.target===dlg){dlg.remove();dlg=null;return}const b=e.target.closest("[data-d]");if(!b)return;const d=b.dataset.d;if(d==="x"){dlg.remove();dlg=null;return}b.disabled=true;try{
    if(d==="neu"){const u=adr($("dnU").value);if(!u)throw new Error("Bitte die Adresse eintragen, die Cloudflare dir zeigt.");await verbinde(u,b64(crypto.getRandomValues(new Uint8Array(32))),true);await runde();zeig("Verbunden. Deine Daten sind hochgeladen.")}
    if(d==="pan"){await pushAn(Z.pub);await alarme();zeig("Alarme sind auf diesem Gerät eingeschaltet. Schick dir einen Probe-Alarm.")}
    if(d==="paus"){await pushAus();zeig()}
    if(d==="probe"){const r=await api("/probe",{});zeig(r.geraete?"Probe-Alarm ist unterwegs.":"Kein Gerät hat den Alarm angenommen. Schalte die Alarme hier aus und wieder ein.",r.geraete?"ok":"no")}
    if(d==="link"){await navigator.clipboard.writeText(koppel());zeig("Link kopiert. Öffne ihn auf dem anderen Gerät.")}
    if(d==="teil")await navigator.share({title:"Live-Chart verbinden",url:koppel()});
    if(d==="weg"&&confirm("Verbindung auf diesem Gerät trennen?")){await pushAus();Z=null;K=null;err="";localStorage.removeItem(ZK);localStorage.removeItem(MK);zeig()}}
  catch(x){if(x.name!=="AbortError"||d!=="teil")zeig(netz(x),"no")}finally{b.disabled=false}}
if(SL)return;
{const b=$("dnBtn");if(b)b.onclick=()=>{moreClose();dienstAuf()}}
const tick=()=>{if(document.visibilityState==="visible")runde()};
const hk=()=>{const m=/^#koppeln=(.+)$/.exec(location.hash);if(!m)return;history.replaceState(null,"",location.pathname+location.search);setTimeout(()=>gekoppelt(m[1]),1200)};
hk();addEventListener("hashchange",hk);
if(Z)keys(Z.sec).then(k=>{K=k;setTimeout(tick,1500)});
// Änderungen gehen nach spätestens 6 s hoch, Neues vom anderen Gerät kommt alle 20 s; beim Verlassen der Seite sofort
let lz=0;setInterval(()=>{if(!Z||!K||document.visibilityState!=="visible")return;const M=g(MK,null);if(!M)return;const L=lokal();let neu=false;for(const k in L)if(!M.k[k]||M.k[k].h!==hs(L[k])){neu=true;break}if(neu||Date.now()-lz>20000){lz=Date.now();runde()}},6000);
document.addEventListener("visibilitychange",()=>{if(Z&&K)runde()});
})();
