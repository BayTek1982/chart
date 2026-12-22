// Hintergrunddienst zum Live-Chart (Cloudflare Worker, eigene Datenbank D1 mit dem Namen „DB“).
// 1. Alarme: prüft jede Minute (Cron „* * * * *“) die Kurse und schickt eine Benachrichtigung aufs Gerät, auch wenn die Seite zu ist (Web Push).
// 2. Abgleich: verwahrt Zeichnungen, Listen und Einstellungen – im Browser verschlüsselt, der Dienst kann sie nicht lesen.
// Zugang: der erste Schlüssel, der sich meldet, gehört dem Besitzer; alle anderen werden abgewiesen.
const HERKUNFT = ["https://chart.kompassapps.de", "http://localhost:8765"];
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;
const MIN = 6e4;
const TFMS = { "1m": 6e4, "5m": 3e5, "15m": 9e5, "1h": 36e5, "4h": 144e5, "1d": 864e5, "1w": 6048e5 };

// ---------- Datenbank ----------
let bereit = false;
async function tabellen(db) {
  if (bereit) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS sync(k TEXT PRIMARY KEY, v TEXT, t INTEGER, rev INTEGER)"),
    db.prepare("CREATE INDEX IF NOT EXISTS sync_rev ON sync(rev)"),
    db.prepare("CREATE TABLE IF NOT EXISTS geraete(ep TEXT PRIMARY KEY, t INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS meldung(id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, al TEXT, titel TEXT, body TEXT, sym TEXT)"),
    db.prepare("INSERT OR IGNORE INTO meta VALUES('rev','0')")]);
  bereit = true;
}
const mget = async (db, k) => { const r = await db.prepare("SELECT v FROM meta WHERE k=?").bind(k).first(); return r ? r.v : null; };
const mset = (db, k, v) => db.prepare("INSERT INTO meta VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=?2").bind(k, v).run();
const mjson = async (db, k, d) => { try { return JSON.parse(await mget(db, k)) ?? d; } catch (e) { return d; } };

// ---------- Hilfen ----------
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hash = async s => b64u(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const fz = v => { const a = Math.abs(v), d = a >= 100 ? 2 : a >= 1 ? 4 : 8; return (+v).toLocaleString("de-DE", { maximumFractionDigits: d }); };

// ---------- Web Push (ohne Inhalt: das Gerät holt sich den Text danach selbst ab) ----------
async function vapid(db) {
  let v = await mjson(db, "vapid", null);
  if (!v) {
    const p = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    v = { priv: await crypto.subtle.exportKey("jwk", p.privateKey), pub: b64u(await crypto.subtle.exportKey("raw", p.publicKey)) };
    await db.prepare("INSERT OR IGNORE INTO meta VALUES('vapid',?)").bind(JSON.stringify(v)).run();
    v = await mjson(db, "vapid", v);
  }
  return v;
}
async function stupsen(db) {
  const { results } = await db.prepare("SELECT ep FROM geraete LIMIT 8").all(); if (!results.length) return 0;
  const v = await vapid(db), key = await crypto.subtle.importKey("jwk", v.priv, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]), enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
  let ok = 0;
  for (const { ep } of results) {
    const kopf = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud: new URL(ep).origin, exp: Math.floor(Date.now() / 1e3) + 12 * 3600, sub: "https://chart.kompassapps.de" });
    const sig = b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(kopf)));
    try {
      const r = await fetch(ep, { method: "POST", headers: { Authorization: `vapid t=${kopf}.${sig}, k=${v.pub}`, TTL: "3600", Urgency: "high" } });
      if (r.ok) ok++; else if (r.status === 404 || r.status === 410) await db.prepare("DELETE FROM geraete WHERE ep=?").bind(ep).run();
    } catch (e) {}
  }
  return ok;
}

// ---------- Kurse: Kerzen [{t,o,h,l,c}] aufsteigend ----------
const holen = async (u, body) => { const r = await fetch(u, { signal: AbortSignal.timeout(6000), headers: { "User-Agent": "live-chart-alarm", ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { method: "POST", body: JSON.stringify(body) } : {}) }); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); };
const reihe = (a, f) => a.map(f).filter(x => x.t > 0 && x.c > 0).sort((x, y) => x.t - y.t);
const arr = r => ({ t: +r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4] });
const OKB = { "1m": "1m", "5m": "5m", "15m": "15m", "1h": "1H", "4h": "4H", "1d": "1Dutc", "1w": "1Wutc" }, BYB = { "1m": 1, "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": "D", "1w": "W" }, BGB = { "1m": "1m", "5m": "5m", "15m": "15m", "1h": "1H", "4h": "4H", "1d": "1Dutc", "1w": "1Wutc" }, CBB = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "1d": 86400 };
const QUELLE = {
  okx: async (s, tf, n) => { const j = await holen(`https://www.okx.com/api/v5/market/candles?instId=${s}-USDT-SWAP&bar=${OKB[tf]}&limit=${Math.min(n, 300)}`); return reihe(j.data || [], arr); },
  binance: async (s, tf, n) => reihe(await holen(`https://data-api.binance.vision/api/v3/klines?symbol=${s}USDT&interval=${tf}&limit=${n}`), arr),
  binf: async (s, tf, n) => reihe(await holen(`https://fapi.binance.com/fapi/v1/klines?symbol=${s}USDT&interval=${tf}&limit=${n}`), arr),
  bybit: async (s, tf, n) => { const j = await holen(`https://api.bybit.com/v5/market/kline?category=linear&symbol=${s}USDT&interval=${BYB[tf]}&limit=${n}`); return reihe(j.result && j.result.list || [], arr); },
  bitget: async (s, tf, n) => { const j = await holen(`https://api.bitget.com/api/v2/mix/market/candles?symbol=${s}USDT&productType=USDT-FUTURES&granularity=${BGB[tf]}&limit=${n}`); return reihe(j.data || [], arr); },
  hl: async (s, tf, n, coin) => reihe(await holen("https://api.hyperliquid.xyz/info", { type: "candleSnapshot", req: { coin: coin || s, interval: tf, startTime: Date.now() - (n + 1) * TFMS[tf], endTime: Date.now() } }), r => ({ t: +r.t, o: +r.o, h: +r.h, l: +r.l, c: +r.c })),
  coinbase: async (s, tf, n) => { if (!CBB[tf]) throw new Error("tf"); return reihe(await holen(`https://api.exchange.coinbase.com/products/${s}-USD/candles?granularity=${CBB[tf]}`), r => ({ t: r[0] * 1e3, o: +r[3], h: +r[2], l: +r[1], c: +r[4] })).slice(-n); },
  bitstamp: async (s, tf, n) => { const j = await holen(`https://www.bitstamp.net/api/v2/ohlc/${s.toLowerCase()}usd/?step=${TFMS[tf] / 1e3}&limit=${n}`); return reihe(j.data && j.data.ohlc || [], r => ({ t: r.timestamp * 1e3, o: +r.open, h: +r.high, l: +r.low, c: +r.close })); }
};
// Eigene Börse zuerst; manche sperren Rechenzentren, dann hilft eine andere. Zusatzmärkte (Aktien, Gold) gibt es nur bei Hyperliquid – dort nie ausweichen
async function kerzen(a, tf, n, st) {
  const nurHL = a.ex === "hl" && /:/.test(a.coin || ""), folge = nurHL ? ["hl"] : [...new Set([st.q && st.q[a.ex + a.sym], a.ex, "okx", "hl", "binance"])].filter(x => QUELLE[x]);
  for (const q of folge) try { const k = await QUELLE[q](a.sym, tf, n, q === "hl" && a.ex === "hl" ? a.coin : null); if (k.length && Date.now() - k[k.length - 1].t < 3 * TFMS[tf] + 9e5) { (st.q = st.q || {})[a.ex + a.sym] = q; return { k, q }; } } catch (e) {}
  return null;
}

// ---------- Prüfung ----------
const ema = (v, l) => { const o = [], k = 2 / (l + 1); let e = null, s = 0; v.forEach((x, i) => { if (e == null) { s += x; if (i === l - 1) e = s / l; } else e = k * x + (1 - k) * e; o.push(e); }); return o; };
const sma = (v, l) => { let s = 0; return v.map((x, i) => { s += x; if (i >= l) s -= v[i - l]; return i >= l - 1 ? s / l : null; }); };
const rsi = (v, l = 14) => { let g = 0, d = 0; return v.map((x, i) => { if (!i) return null; const c = x - v[i - 1], u = Math.max(c, 0), n = Math.max(-c, 0); if (i <= l) { g += u / l; d += n / l; if (i < l) return null; } else { g = (g * (l - 1) + u) / l; d = (d * (l - 1) + n) / l; } return d === 0 ? 100 : 100 - 100 / (1 + g / d); }); };
function indikator(a, k) {
  const c = k.map(x => x.c); if (c.length < 40) return null;
  if (/^rsi/.test(a.c)) { const r = rsi(c); return i => r[i] == null ? null : a.c === "rsiU" ? r[i] > a.p : r[i] < a.p; }
  if (/^(ema|sma)/.test(a.c)) { const m = (a.c[0] === "e" ? ema : sma)(c, Math.max(1, Math.min(250, Math.round(a.p) || 21))); return i => m[i] == null ? null : a.c.endsWith("U") ? c[i] > m[i] : c[i] < m[i]; }
  const f = ema(c, 12), s = ema(c, 26), md = c.map((_, i) => f[i] != null && s[i] != null ? f[i] - s[i] : null), st = md.findIndex(x => x != null); if (st < 0) return null;
  const sg = new Array(st).fill(null).concat(ema(md.slice(st), 9)); return i => sg[i] == null ? null : a.c === "macdU" ? md[i] > sg[i] : md[i] < sg[i];
}
const stand = (a, t) => a.ln ? a.ln[0] === a.ln[2] ? a.ln[1] : a.ln[1] + (a.ln[3] - a.ln[1]) * (t - a.ln[0]) / (a.ln[2] - a.ln[0]) : a.p;
const extra = (a, p) => (a.more || []).every(m => m.c === "gt" ? p > m.p : p < m.p);
// Ein Kurs-Alarm über alle Minutenkerzen seit der letzten Prüfung; s = gemerkter Zustand. Gibt den Kurs zurück, bei dem er auslöst, sonst null.
// Die Minute, in der der Alarm angelegt wurde, zählt nicht mit: ihr Hoch/Tief kann von vorher stammen.
export function pruefe(a, k, s, now) {
  const last = k[k.length - 1];
  if (s.m == null) { s.m = Math.floor(now / MIN) * MIN; s.p = last.c; if (a.c === "gt" || a.c === "lt") { s.w = a.c === "gt" ? last.c > a.p : last.c < a.p; if (s.w && a.trig === "once" && extra(a, last.c)) return last.c; } if (a.trig === "close") s.b = Math.floor(now / (TFMS[a.tf] || 9e5)); return null; }
  const ev = (p0, hi, lo, c, t) => { const lv = stand(a, t), lp = stand(a, t - MIN); // lp: Höhe der Linie eine Minute vorher, damit auch eine schräge Linie durch einen ruhigen Kurs auffällt
    if (a.c === "up") return p0 < lv && hi >= lv ? lv : null; if (a.c === "dn") return p0 > lv && lo <= lv ? lv : null;
    if (a.c === "x") return (p0 < lp && hi >= lv) || (p0 > lp && lo <= lv) ? lv : null;
    if (a.c === "mv") { const q = [...k].reverse().find(x => x.t <= t - a.min * MIN); if (!q) return null; const pc = (c / q.c - 1) * 100, w = a.dir === "up" ? pc >= a.p : a.dir === "dn" ? pc <= -a.p : Math.abs(pc) >= a.p, was = s.w; s.w = w; return w && !was ? c : null; }
    const w = a.c === "gt" ? c > a.p : c < a.p, was = s.w; s.w = w; return w && !was ? c : null; };
  let aus = null;
  if (a.trig === "close") {
    const T = TFMS[a.tf] || 9e5, b = Math.floor(now / T); if (b === s.b) return null; s.b = b; const z = k.find(x => x.t === b * T - MIN); if (!z) return null;
    const p0 = s.cp ?? s.p; s.cp = z.c; const r = ev(p0, z.c, z.c, z.c, z.t); return r != null && extra(a, z.c) ? z.c : null;
  }
  for (const q of k) {
    if (q.t <= s.m) continue; const zu = q.t + MIN <= now;
    if (!(s.f >= q.t)) { const r = ev(s.p, q.h, q.l, q.c, q.t); if (r != null && extra(a, q.c)) { const T = TFMS[a.tf] || 9e5, bar = Math.floor(q.t / T); if (a.trig !== "bar" || s.lb !== bar) { s.lb = bar; s.f = q.t; aus = r; } } }
    s.p = q.c; if (zu) s.m = q.t; if (aus != null && a.trig === "once") break;
  }
  return aus;
}
const TFL = { "1h": "1H", "4h": "4H", "1d": "1D", "1w": "1W" };
export async function runde(db, now = Date.now()) {
  await tabellen(db); const al = await mjson(db, "alarme", []); if (!al.length) return 0; const st = await mjson(db, "stand", {}), cache = {}; let n = 0, rufe = 0; const da = new Set();
  for (const a of al) {
    da.add(a.id); const s = st[a.id] = st[a.id] && st[a.id].v === a.v ? st[a.id] : { v: a.v }; if (s.aus || (a.exp && now > a.exp)) continue;
    const tf = a.ind ? a.tf : "1m"; if (a.ind) { const b = Math.floor(now / TFMS[tf]); if (s.b === b && s.ok) continue; if (s.b !== b) s.ok = false; s.b = b; }
    const ck = a.ex + "|" + a.sym + "|" + tf, want = a.ind ? 300 : a.c === "mv" ? Math.min(300, a.min + 10) : 10;
    if (!cache[ck] || cache[ck].n < want) { if (rufe > 34) continue; rufe++; const r = await kerzen(a, tf, want, st); cache[ck] = { n: want, r }; }
    const r = cache[ck].r; if (!r) continue; let p = null;
    if (a.ind) { const L = r.k.length, j = now < r.k[L - 1].t + TFMS[tf] ? L - 2 : L - 1, f = indikator(a, r.k); if (!f || j < 1) continue; s.ok = true; if (s.lb === r.k[j].t) continue; const erst = s.lb == null; s.lb = r.k[j].t; if (!erst && f(j) && f(j - 1) === false) p = r.k[j].c; }
    else { if (s.q && s.q !== r.q && s.m != null) { s.p = r.k[r.k.length - 1].c; s.m = Math.floor(now / MIN) * MIN; } s.q = r.q; p = pruefe(a, r.k, s, now); } // andere Kursquelle: neu ansetzen, sonst löst der kleine Preisunterschied aus
    if (p == null) continue; n++; if (a.trig === "once") s.aus = 1;
    await db.prepare("INSERT INTO meldung(t,al,titel,body,sym) VALUES(?,?,?,?,?)").bind(now, String(a.id), a.txt.slice(0, 160), `Kurs ${fz(p)} $${a.note ? " · " + a.note : ""}`, a.sym).run();
  }
  for (const k in st) if (k !== "q" && !da.has(k) && ![...da].some(x => String(x) === k)) delete st[k];
  await mset(db, "stand", JSON.stringify(st));
  if (n) { await db.prepare("DELETE FROM meldung WHERE id <= (SELECT MAX(id) FROM meldung) - 100").run(); await stupsen(db); }
  return n;
}
function saubereAlarme(L) {
  const z = v => typeof v === "number" && isFinite(v), o = [];
  for (const a of Array.isArray(L) ? L.slice(0, 200) : []) {
    if (!a || !/^[\w.:-]{1,60}$/.test(String(a.id)) || !/^[A-Z0-9]{1,20}$/.test(a.sym || "") || !QUELLE[a.ex] || !z(a.p) || typeof a.txt !== "string") continue;
    if (a.coin && !/^[A-Za-z0-9]{1,12}(:[A-Za-z0-9]{1,20})?$/.test(a.coin)) continue; if (a.ln && !(Array.isArray(a.ln) && a.ln.length === 4 && a.ln.every(z))) continue; if (a.ind && !TFMS[a.tf]) continue;
    o.push({ id: String(a.id), v: String(a.v || "").slice(0, 40), sym: a.sym, ex: a.ex, coin: a.coin || undefined, c: String(a.c).slice(0, 6), p: a.p, ln: a.ln, ind: !!a.ind, trig: a.trig, tf: a.tf, min: Math.min(240, Math.max(1, +a.min || 15)), dir: a.dir, exp: z(a.exp) ? a.exp : undefined, more: Array.isArray(a.more) ? a.more.slice(0, 3).filter(m => m && z(m.p)) : undefined, note: String(a.note || "").slice(0, 80), txt: a.txt });
  } return o;
}

// ---------- Anfragen ----------
async function anfrage(req, env) {
  const db = env.DB; if (!db) return { s: 500, j: { fehler: "Die Datenbank ist nicht verbunden (Bindung „DB“ fehlt)." } };
  await tabellen(db); const u = new URL(req.url), tok = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
  if (u.pathname === "/") return { s: 200, j: { dienst: "live-chart", v: 1, frei: !(await mget(db, "besitzer")) } };
  if (!/^[\w-]{40,60}$/.test(tok)) return { s: 401, j: { fehler: "Kein Zugang." } }; const h = await hash(tok);
  if (u.pathname === "/start" && req.method === "POST") await db.prepare("INSERT OR IGNORE INTO meta VALUES('besitzer',?)").bind(h).run();
  if (await mget(db, "besitzer") !== h) return { s: 401, j: { fehler: "Dieser Dienst gehört schon zu einem anderen Schlüssel." } };
  const body = req.method === "POST" ? await req.text() : ""; if (body.length > 4e6) return { s: 413, j: { fehler: "Zu groß." } }; let b = {}; try { b = body ? JSON.parse(body) : {}; } catch (e) { return { s: 400, j: { fehler: "Unlesbar." } }; }
  if (u.pathname === "/start") return { s: 200, j: { ok: 1, push: (await vapid(db)).pub } };
  if (u.pathname === "/sync") {
    const put = (Array.isArray(b.put) ? b.put : []).filter(x => x && /^[\w-]{20,60}$/.test(x.k) && typeof x.v === "string" && x.v.length < 9e5 && Number.isSafeInteger(x.t)).slice(0, 80); let ok = [];
    if (put.length) {
      const rev = +(await db.prepare("UPDATE meta SET v=CAST(v AS INTEGER)+1 WHERE k='rev' RETURNING v").first()).v;
      // geschrieben wird nur, wenn seit dem letzten Stand des Geräts (b) niemand sonst geändert hat – sonst führt das Gerät zusammen
      const r = await db.batch(put.map(x => db.prepare("INSERT INTO sync VALUES(?1,?2,?3,?4) ON CONFLICT(k) DO UPDATE SET v=?2,t=?3,rev=?4 WHERE sync.t=?5 RETURNING k").bind(x.k, x.v, x.t, rev, x.b || 0)));
      ok = r.flatMap(x => (x.results || []).map(y => y.k));
    }
    const { results } = await db.prepare("SELECT k,v,t,rev FROM sync WHERE rev>? ORDER BY rev LIMIT 200").bind(+b.seit || 0).all(), m = await db.prepare("SELECT id,t,al,titel,body,sym FROM meldung WHERE id>? ORDER BY id LIMIT 30").bind(+b.meld || 0).all();
    return { s: 200, j: { jetzt: Date.now(), ok, items: results, meld: m.results } };
  }
  if (u.pathname === "/alarme" && req.method === "POST") { const l = saubereAlarme(b.liste); await mset(db, "alarme", JSON.stringify(l)); return { s: 200, j: { ok: 1, n: l.length } }; }
  if (u.pathname === "/geraet" && req.method === "POST") {
    let ep; try { ep = new URL(b.ep); } catch (e) { return { s: 400, j: { fehler: "Adresse fehlt." } }; } if (ep.protocol !== "https:" || !PUSH_HOSTS.test(ep.hostname)) return { s: 400, j: { fehler: "Unbekannter Benachrichtigungs-Dienst." } };
    if (b.weg) await db.prepare("DELETE FROM geraete WHERE ep=?").bind(ep.href).run(); else await db.prepare("INSERT OR REPLACE INTO geraete VALUES(?,?)").bind(ep.href, Date.now()).run(); return { s: 200, j: { ok: 1 } };
  }
  if (u.pathname === "/probe" && req.method === "POST") { await db.prepare("INSERT INTO meldung(t,al,titel,body,sym) VALUES(?,?,?,?,?)").bind(Date.now(), "probe", "Probe-Alarm", "Die Verbindung steht – so kommen deine Alarme an.", "").run(); return { s: 200, j: { geraete: await stupsen(db) } }; }
  if (u.pathname === "/neu") { const m = await db.prepare("SELECT id,t,al,titel,body,sym FROM meldung WHERE t>? ORDER BY id DESC LIMIT 5").bind(Date.now() - 36e5).all(); return { s: 200, j: { meld: m.results } }; }
  return { s: 404, j: { fehler: "Gibt es nicht." } };
}
export default {
  async fetch(req, env) {
    const o = req.headers.get("Origin"), H = { "Access-Control-Allow-Origin": HERKUNFT.includes(o) ? o : HERKUNFT[0], "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "86400", Vary: "Origin", "Cache-Control": "no-store" };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
    try { const r = await anfrage(req, env); return Response.json(r.j, { status: r.s, headers: H }); } catch (e) { return Response.json({ fehler: "Interner Fehler" }, { status: 500, headers: H }); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(runde(env.DB)); }
};
