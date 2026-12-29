/* قلم الآلة: phones <-> the operator's laptop, with no server of ours and no account.
   MQTT (the protocol the IoT workshop teaches) over two free public relays at once.
   - The laptop talks to both relays; a phone takes one and moves to the other if it drops.
   - Every message from the laptop is signed, so a joker in the hall cannot fake a question or a result.
   - A phone keeps resending its answer until the laptop confirms it has it. */
(function () {
  'use strict';
  const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const BASE = 'aou-qalam/1/';
  const enc = new TextEncoder(), dec = new TextDecoder();

  // ---------- a very small MQTT 3.1.1 client: connect, subscribe, publish at QoS 0 ----------
  function mqtt(url, h) {
    const id = 'q' + Math.random().toString(36).slice(2, 12);
    let ws, buf = new Uint8Array(0), up = false, dead = false, ping, wait = 800, last = 0, guard, again;
    const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
    const pack = (type, body) => {
      const n = body.length, L = []; let x = n;
      do { let d = x % 128; x = Math.floor(x / 128); if (x) d |= 128; L.push(d); } while (x);
      const o = new Uint8Array(1 + L.length + n); o[0] = type; o.set(L, 1); o.set(body, 1 + L.length); return o;
    };
    const send = (p) => { if (ws && ws.readyState === 1) { ws.send(p); return true; } return false; };
    function open() {
      if (dead) return;
      buf = new Uint8Array(0);
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { retry(); return; }
      ws.binaryType = 'arraybuffer';
      clearTimeout(guard); guard = setTimeout(() => { if (!up) try { ws.close(); } catch (e) { } }, 9000);
      ws.onopen = () => send(pack(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str(id)]));
      ws.onmessage = (e) => { last = Date.now(); const n = new Uint8Array(e.data), t = new Uint8Array(buf.length + n.length); t.set(buf); t.set(n, buf.length); buf = t; read(); };
      ws.onclose = () => { clearInterval(ping); if (up) { up = false; h.state(false); } retry(); };
      ws.onerror = () => { };
    }
    function retry() { if (dead) return; clearTimeout(again); again = setTimeout(open, wait + Math.random() * 400); wait = Math.min(wait * 1.7, 9000); }
    function read() {
      for (;;) {
        if (buf.length < 2) return;
        let n = 0, m = 1, i = 1, d;
        do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * m; m *= 128; } while (d & 128);
        if (buf.length < i + n) return;
        const type = buf[0] >> 4, b = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (type === 2) {
          if (b[1] !== 0) { ws.close(); return; }
          up = true; wait = 800; clearTimeout(guard);
          h.subs.forEach((s, k) => send(pack(0x82, [0, k + 1, ...str(s), 0])));
          clearInterval(ping);
          ping = setInterval(() => { if (Date.now() - last > 28000) { try { ws.close(); } catch (e) { } return; } send(pack(0xc0, [])); }, 15000);
          h.state(true);
        } else if (type === 3) { const tl = (b[0] << 8) | b[1]; h.message(dec.decode(b.slice(2, 2 + tl)), dec.decode(b.slice(2 + tl))); }
      }
    }
    open();
    return {
      get up() { return up; },
      pub(topic, text, retain) { return up && send(pack(retain ? 0x31 : 0x30, [...str(topic), ...enc.encode(text)])); },
      /* called when a phone is unlocked: iPhones often keep a dead socket that still says it is open */
      poke() {
        if (up && ws.readyState === 1 && Date.now() - last < 8000) return;
        const old = ws; old.onclose = old.onmessage = null; try { old.close(); } catch (e) { }
        clearInterval(ping); clearTimeout(guard); clearTimeout(again); if (up) { up = false; h.state(false); } wait = 800; open();
      },
      stop() { dead = true; clearInterval(ping); clearTimeout(guard); clearTimeout(again); try { ws.close(); } catch (e) { } }
    };
  }

  // ---------- signing ----------
  const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))), un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SG = { name: 'ECDSA', hash: 'SHA-256' };
  const finger = async (pub) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(pub)))].slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join('');
  async function makeKeys() {
    const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']);
    const pub = b64(await crypto.subtle.exportKey('raw', k.publicKey));
    return { priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub, fp: await finger(pub) };
  }

  /* the operator's side: onMsg(playerId, object), onState([relay1 up, relay2 up]) */
  async function host(room, keys, onMsg, onState) {
    const priv = await crypto.subtle.importKey('jwk', keys.priv, EC, false, ['sign']), top = BASE + room + '/';
    const L = [], last = {}; // last text per topic, sent again when a relay returns
    RELAYS.forEach((u, i) => L.push(mqtt(u, {
      subs: [top + 'p/+'],
      state: (on) => { onState(L.map((x) => x.up)); if (on) Object.entries(last).forEach(([t, m]) => L[i].pub(top + t, m, true)); },
      message: (t, m) => {
        if (m.length > 900) return;
        const id = t.slice(top.length + 2); if (!/^[a-z0-9]{10}$/.test(id)) return;
        let o; try { o = JSON.parse(m); } catch (e) { return; }
        if (o && typeof o === 'object') onMsg(id, o);
      }
    })));
    let order = Promise.resolve();
    return {
      send(topic, obj) {
        const body = JSON.stringify(obj);
        order = order.then(async () => {
          const sig = b64(await crypto.subtle.sign(SG, priv, enc.encode(topic + body)));
          last[topic] = keys.pub + '|' + sig + '|' + body;
          L.forEach((x) => x.pub(top + topic, last[topic], true));
        }).catch((e) => console.error('send', e));
      },
      clear() { ['s', 'r'].forEach((t) => { delete last[t]; L.forEach((x) => x.pub(top + t, '', true)); }); },
      stop() { L.forEach((x) => x.stop()); }
    };
  }

  /* a phone. fp is the fingerprint inside the QR code; without it we trust the first key met in this room */
  function phone(room, id, fp, on) {
    const top = BASE + room + '/', seen = { s: 0, r: 0 };
    let cur = Math.random() < 0.5 ? 0 : 1, c, pinned = null, key = null, fail = 0, chain = Promise.resolve();
    async function check(topic, m) {
      const a = m.indexOf('|'), b = m.indexOf('|', a + 1); if (a < 0 || b < 0) return;
      const pub = m.slice(0, a), sig = m.slice(a + 1, b), body = m.slice(b + 1);
      if (pinned && pub !== pinned) return;
      let k = key;
      if (!pinned) { if (fp && (await finger(pub)) !== fp) return; k = await crypto.subtle.importKey('raw', un64(pub), EC, false, ['verify']); }
      if (!(await crypto.subtle.verify(SG, k, un64(sig), enc.encode(topic + body)))) return;
      pinned = pub; key = k;
      const o = JSON.parse(body);
      if (o.q <= seen[topic]) return; // an old copy that arrived late
      seen[topic] = o.q; on.data(topic, o);
    }
    function start() {
      c = mqtt(RELAYS[cur], {
        subs: [top + 's', top + 'r'],
        state: (u) => { if (u) fail = 0; on.state(u); },
        message: (t, m) => { chain = chain.then(() => check(t.slice(top.length), m)).catch(() => { }); }
      });
    }
    const t = setInterval(() => { if (c.up) { fail = 0; return; } if (++fail >= 4) { fail = 0; c.stop(); cur = 1 - cur; start(); } }, 1500);
    start();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) c.poke(); });
    addEventListener('online', () => c.poke()); addEventListener('pageshow', (e) => { if (e.persisted) c.poke(); });
    return { send(o) { return c.pub(top + 'p/' + id, JSON.stringify(o), false); }, get up() { return c.up; }, stop() { clearInterval(t); c.stop(); } };
  }

  window.Net = { host, phone, makeKeys, RELAYS };
})();
