/* Lite Foil — Zone de navigation (plus/zone.js)

   Le rider (ou un loueur) définit un cercle : un centre (le départ de la sortie, ou un point fixe)
   et un rayon. Pendant une sortie enregistrée, l'appli prévient le rider quand il approche du bord,
   puis l'alerte nettement quand il sort (bandeau, vibration, signal sonore), et le lui dit quand il
   est de retour. C'est une alerte pour le rider uniquement : rien n'est bridé, personne n'est prévenu.

   Le fichier s'installe tout seul. Il écoute les événements du suivi émis sur document
   (lf-trk-pos, lf-trk-pause, lf-trk-stop, lf-trk-resume) et n'ouvre jamais son propre suivi GPS
   pendant une sortie. Réglages mémorisés dans localStorage, clé « lf.zone.cfg ».

   Essai depuis la console : LFZone.enable(true); LFZone._sim(600); LFZone._sim(600);  (voir LFZone.aide) */
(function () {
  "use strict";

  // =====================================================================================
  // 1. Logique pure (aucun accès à la page) : testable avec node.
  // =====================================================================================
  var core = (function () {
    var DEF = {
      rMin: 200,        // rayon minimum (m)
      rMax: 3000,       // rayon maximum (m)
      rDef: 500,        // rayon proposé
      nearFrac: 0.15,   // « proche du bord » : dans les derniers 15 % du rayon
      need: 2,          // points GPS consécutifs demandés avant de changer d'état
      repeatMs: 20000,  // rappel de l'alerte tant qu'on reste dehors
      warnGapMs: 60000  // pas plus d'un avertissement « proche » par minute
    };

    function num(x) { return typeof x === "number" && isFinite(x); }

    // Distance en mètres entre deux points {lat, lon} (haversine).
    function dist(a, b) {
      if (!a || !b || !num(a.lat) || !num(a.lon) || !num(b.lat) || !num(b.lon)) return NaN;
      var R = 6371000, k = Math.PI / 180;
      var dLat = (b.lat - a.lat) * k, dLon = (b.lon - a.lon) * k;
      var x = Math.sin(dLat / 2) * Math.sin(dLat / 2)
        + Math.cos(a.lat * k) * Math.cos(b.lat * k) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
    }

    // Point situé à « m » mètres du point c, dans la direction « brg » (degrés, 0 = nord).
    function offset(c, m, brg) {
      var k = Math.PI / 180, b = (brg || 0) * k, perDeg = 111194.9;
      var cosLat = Math.cos(c.lat * k); if (Math.abs(cosLat) < 0.01) cosLat = 0.01;
      return { lat: c.lat + (m * Math.cos(b)) / perDeg, lon: c.lon + (m * Math.sin(b)) / (perDeg * cosLat) };
    }

    function clampR(r) {
      r = +r; if (!isFinite(r)) r = DEF.rDef;
      return Math.max(DEF.rMin, Math.min(DEF.rMax, Math.round(r)));
    }

    // Marge qui évite de clignoter quand on longe une limite.
    function hyst(r) { return Math.max(5, r * 0.03); }

    // « in » (dedans), « near » (proche du bord) ou « out » (dehors) ; null si la mesure est inutilisable.
    function classify(d, r, nearFrac) {
      if (!num(d) || d < 0 || !num(r) || r <= 0) return null;
      var nf = num(nearFrac) ? nearFrac : DEF.nearFrac;
      if (d > r) return "out";
      if (d >= r * (1 - nf)) return "near";
      return "in";
    }

    function newState() {
      return { zone: "in", cOut: 0, cNotOut: 0, cNear: 0, cIn: 0, announced: false, lastAlert: 0, lastWarn: 0, d: null, n: 0 };
    }

    /* Fait avancer l'état d'un point GPS.
       s : { d: distance au centre (m), r: rayon (m), t: heure (ms), acc: précision (m, facultatif),
             stale: true si le point est ancien (rattrapage) : l'état suit, mais aucune alerte n'est émise }
       Renvoie { state, events, ignored }. events : "warn", "exit", "repeat", "back". */
    function step(st, s, opt) {
      var o = opt || {}, ev = [];
      var need = o.need || DEF.need, nf = num(o.nearFrac) ? o.nearFrac : DEF.nearFrac;
      var repeatMs = num(o.repeatMs) ? o.repeatMs : DEF.repeatMs, warnGapMs = num(o.warnGapMs) ? o.warnGapMs : DEF.warnGapMs;
      if (!st) st = newState();
      var d = s ? s.d : NaN, r = s ? s.r : NaN, t = (s && num(s.t)) ? s.t : 0, live = !(s && s.stale);
      var raw = classify(d, r, nf);
      if (!raw) return { state: st, events: ev, ignored: true };
      // point trop imprécis pour ce rayon : on ne s'y fie pas
      if (s && num(s.acc) && s.acc > Math.max(50, r * 0.25)) return { state: st, events: ev, ignored: true };

      // marge anti-clignotement près des limites
      if (st.zone === "out" && raw !== "out" && d > r - hyst(r)) raw = "out";
      else if (st.zone === "near" && raw === "in" && d > r * (1 - nf) - hyst(r)) raw = "near";

      st.d = d; st.n++;
      if (raw === "out") { st.cOut++; st.cNotOut = 0; } else { st.cNotOut++; st.cOut = 0; }
      if (raw === "in") { st.cIn++; st.cNear = 0; } else { st.cNear++; st.cIn = 0; }

      var prev = st.zone;
      if (prev !== "out") {
        if (st.cOut >= need) { st.zone = "out"; st.announced = false; }
        else if (prev === "in" && st.cNear >= need) st.zone = "near";
        else if (prev === "near" && st.cIn >= need) st.zone = "in";
      } else if (st.cNotOut >= need) {
        // retour : on revient forcément par le bord, sans redonner l'avertissement « proche »
        st.zone = raw === "in" ? "in" : "near";
        if (st.announced && live) ev.push("back");
        st.announced = false; st.lastWarn = t;
      }

      if (st.lastAlert > t) st.lastAlert = t;   // horloge revenue en arrière
      if (st.lastWarn > t) st.lastWarn = t;

      if (st.zone === "out" && live) {
        if (!st.announced) { ev.push("exit"); st.announced = true; st.lastAlert = t; }
        else if (t - st.lastAlert >= repeatMs) { ev.push("repeat"); st.lastAlert = t; }
      } else if (st.zone === "near" && prev === "in" && live) {
        if (!st.lastWarn || t - st.lastWarn >= warnGapMs) { ev.push("warn"); st.lastWarn = t; }
      }
      return { state: st, events: ev, ignored: false };
    }

    // « 350 m », « 1,5 km », « 2 km »
    function fmt(m) {
      if (!num(m)) return "—";
      m = Math.max(0, m);
      if (m < 1000) return Math.round(m) + " m";
      var k = (Math.round(m / 100) / 10).toFixed(1).replace(".", ",");
      return k.replace(/,0$/, "") + " km";
    }

    return { DEF: DEF, dist: dist, offset: offset, clampR: clampR, hyst: hyst, classify: classify, newState: newState, step: step, fmt: fmt };
  })();

  if (typeof module !== "undefined" && module.exports) module.exports = core;   // tests node
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.LFZone && window.LFZone._loaded) return;                           // déjà chargé

  // =====================================================================================
  // 2. Réglages mémorisés
  // =====================================================================================
  var KEY = "lf.zone.cfg";
  var cfg = { on: false, r: core.DEF.rDef, mode: "depart", lat: null, lon: null };

  function okLL(p) { return !!p && typeof p.lat === "number" && typeof p.lon === "number" && isFinite(p.lat) && isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180; }
  function cfgLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || "null");
      if (o && typeof o === "object") {
        cfg.on = !!o.on; cfg.r = core.clampR(o.r);
        cfg.mode = o.mode === "fixe" ? "fixe" : "depart";
        if (okLL({ lat: +o.lat, lon: +o.lon }) && o.lat != null && o.lon != null) { cfg.lat = +o.lat; cfg.lon = +o.lon; }
      }
    } catch (e) {}
  }
  function cfgSave() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} watchSync(); }
  // 17/12 : le réglage part aussi vers l'Apple Watch (module natif LfWatch, méthode setZone) ; la montre alerte toute seule pendant ses sorties
  function watchSync() { try { if (window.__lfWatch && window.__lfWatch.wearNow) window.__lfWatch.wearNow(); } catch (e) {}
    try { var C = window.Capacitor, W = C && C.Plugins && C.Plugins.LfWatch; if (!W || typeof W.setZone !== "function") return;
      var p = W.setZone({ zn: JSON.stringify({ on: !!cfg.on, r: cfg.r, mode: cfg.mode, lat: cfg.lat, lon: cfg.lon }) }); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  try { setTimeout(watchSync, 4000); } catch (e) {}

  // =====================================================================================
  // 3. État de la sortie en cours
  // =====================================================================================
  var R = { active: false, paused: false, first: null, last: null, st: core.newState(), burst: 0, burstT: 0, map: null, circle: null, dot: null };
  var here = null;   // dernière position connue hors sortie (bouton « Ma position »)

  function fixedCenter() { return (cfg.mode === "fixe" && okLL({ lat: cfg.lat, lon: cfg.lon })) ? { lat: cfg.lat, lon: cfg.lon } : null; }
  // Centre réellement utilisé pour les alertes (null tant qu'il n'est pas connu).
  function center() { return fixedCenter() || R.first || null; }
  // Centre montré dans le panneau quand la sortie n'a pas commencé.
  function previewCenter() { return center() || R.last || here || null; }

  function resetAlerts() { R.st = core.newState(); banHide(); }
  function endRun() { R.active = false; R.paused = false; R.first = null; R.last = null; resetAlerts(); paintAll(); }

  // Traite une position (événement du suivi, ou simulation depuis la console).
  function feed(p, opt) {
    var o = opt || {}, out = { zone: null, d: null, events: [], ignored: false };
    if (!okLL(p)) { out.ignored = true; return out; }
    R.active = true;
    if (!R.first) R.first = { lat: p.lat, lon: p.lon };
    R.last = { lat: p.lat, lon: p.lon, t: p.t || Date.now() };
    if (!cfg.on) { out.off = true; return out; }
    var c = center(); if (!c) { out.ignored = true; return out; }
    // Rattrapage (l'appli relit d'un coup les points enregistrés écran éteint) : pas d'alerte sur de vieux points.
    R.burst++;
    if (!R.burstT) R.burstT = setTimeout(function () { R.burst = 0; R.burstT = 0; }, 0);
    var now = Date.now();
    var stale = (o.stale != null) ? !!o.stale : (R.burst > 1 || (p.t > 0 && now - p.t > 60000));
    var d = core.dist(c, p);
    var res = core.step(R.st, { d: d, r: cfg.r, t: (typeof o.t === "number") ? o.t : now, acc: (typeof p.acc === "number") ? p.acc : null, stale: stale });
    R.st = res.state;
    out.zone = R.st.zone; out.d = Math.round(d); out.events = res.events; out.ignored = res.ignored; out.stale = stale;
    for (var i = 0; i < res.events.length; i++) { try { alertFor(res.events[i], d); } catch (e) {} }
    try { banLive(d); } catch (e) {}
    return out;
  }

  // =====================================================================================
  // 4. Alertes : bandeau, vibration, son
  // =====================================================================================
  var actx = null;
  function audio() {
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; actx = new AC(); }
      if (actx.state === "suspended" && actx.resume) { var pr = actx.resume(); if (pr && pr.catch) pr.catch(function () {}); }
      return actx;
    } catch (e) { return null; }
  }
  // Les navigateurs n'autorisent le son qu'après un geste : on prépare le son au premier toucher (bouton GO compris).
  function audioUnlock() { if (cfg.on) audio(); }

  function tone(ctx, f, t0, dur, vol, type) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function sound(kind) {
    try {
      var ctx = audio(); if (!ctx) return;
      var t = ctx.currentTime + 0.03, i;
      if (kind === "out") { for (i = 0; i < 3; i++) { tone(ctx, 988, t + i * 0.42, 0.18, 0.4, "square"); tone(ctx, 659, t + i * 0.42 + 0.2, 0.18, 0.4, "square"); } }
      else if (kind === "back") { tone(ctx, 659, t, 0.16, 0.25, "sine"); tone(ctx, 988, t + 0.17, 0.26, 0.25, "sine"); }
      else { tone(ctx, 740, t, 0.22, 0.14, "sine"); }
    } catch (e) {}
  }
  function vibrate(pattern) {
    try { if (navigator.vibrate && navigator.vibrate(pattern)) return; } catch (e) {}
    // iPhone : pas de navigator.vibrate ; on passe par le module de vibration de l'appli s'il est là
    try {
      var H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (H && H.vibrate) { var pr = H.vibrate({ duration: typeof pattern === "number" ? pattern : 400 }); if (pr && pr.catch) pr.catch(function () {}); }
    } catch (e) {}
  }

  var ban = null, banKind = "", banT = 0;
  function banHost() { return document.fullscreenElement || document.webkitFullscreenElement || document.body; }
  function banEl() {
    if (ban && ban.parentNode) { if (ban.parentNode !== banHost()) { try { banHost().appendChild(ban); } catch (e) {} } return ban; }
    ban = document.createElement("div");
    ban.id = "lfzBanner"; ban.className = "lfz-ban"; ban.hidden = true;
    ban.setAttribute("role", "alert"); ban.setAttribute("aria-live", "assertive");
    ban.innerHTML = '<i class="lfz-ban-ic" data-no-i18n></i><div class="lfz-ban-tx"><b id="lfzBanT"></b><small><span id="lfzBanS"></span> <span id="lfzBanD" data-no-i18n></span></small></div>'
      + '<button type="button" class="lfz-ban-x" id="lfzBanX" aria-label="Fermer">✕</button>';
    banHost().appendChild(ban);
    ban.addEventListener("click", function () { banHide(); });
    return ban;
  }
  function banShow(kind, title, sub, dtx, ms) {
    var b = banEl(); if (!b) return;
    banKind = kind; b.className = "lfz-ban lfz-ban-" + kind;
    var ic = b.querySelector(".lfz-ban-ic"); if (ic) ic.textContent = kind === "out" ? "⚠️" : (kind === "back" ? "✅" : "↩️");
    var T = document.getElementById("lfzBanT"), S = document.getElementById("lfzBanS"), D = document.getElementById("lfzBanD");
    if (T && T.textContent !== title) T.textContent = title;
    if (S && S.textContent !== (sub || "")) S.textContent = sub || "";
    if (D) D.textContent = dtx || "";
    b.hidden = false;
    if (banT) { clearTimeout(banT); banT = 0; }
    if (ms) banT = setTimeout(function () { banT = 0; if (banKind === kind) banHide(); }, ms);
  }
  function banHide() { try { if (banT) { clearTimeout(banT); banT = 0; } banKind = ""; if (ban) ban.hidden = true; } catch (e) {} }
  // Tant que le bandeau « dehors » est affiché, la distance au bord suit la position.
  function banLive(d) {
    if (banKind === "out" && ban && !ban.hidden) { var D = document.getElementById("lfzBanD"); if (D) D.textContent = core.fmt(d - cfg.r); }
    if (banKind === "out" && R.st.zone !== "out") banHide();
    if (banKind === "warn" && R.st.zone === "in") banHide();
    paintMapStyle(); panelStatus();
  }
  function alertFor(ev, d) {
    if (ev === "exit" || ev === "repeat") {
      banShow("out", "Tu es sorti de la zone", "Fais demi-tour. Distance au bord :", core.fmt(d - cfg.r), 0);
      vibrate([500, 150, 500, 150, 500]); sound("out");
    } else if (ev === "back") {
      banShow("back", "De retour dans la zone", "", "", 5000);
      vibrate(180); sound("back");
    } else if (ev === "warn") {
      banShow("warn", "Tu approches du bord de la zone", "Il te reste", core.fmt(cfg.r - d), 7000);
      vibrate(120); sound("warn");
    }
  }

  // =====================================================================================
  // 5. Le cercle sur la carte du suivi
  //    La carte est créée dans un bloc fermé de index.html : on la récupère proprement à sa création,
  //    par le point d'extension prévu par Leaflet (L.Map.addInitHook), en la reconnaissant à son conteneur #map.
  // =====================================================================================
  function hookLeaflet() {
    try {
      var L = window.L; if (!L || !L.Map || !L.Map.addInitHook) return false;
      if (L.Map.__lfzHook) return true;
      L.Map.__lfzHook = 1;
      L.Map.addInitHook(function () {
        var m = this;
        try { var c = m.getContainer && m.getContainer(); if (c && c.id === "map") { R.map = m; R.circle = null; R.dot = null; setTimeout(paintMap, 0); } } catch (e) {}
      });
      return true;
    } catch (e) { return false; }
  }
  function zoneColor() { return R.st.zone === "out" ? "#ff4d5e" : (R.st.zone === "near" ? "#ffb020" : "#19e3ff"); }
  function paintMap() {
    try {
      var L = window.L, m = R.map; if (!L || !m) return;
      var c = cfg.on ? center() : null;
      if (!c) { if (R.circle) { m.removeLayer(R.circle); R.circle = null; } if (R.dot) { m.removeLayer(R.dot); R.dot = null; } return; }
      var col = zoneColor();
      if (!R.circle) R.circle = L.circle([c.lat, c.lon], { radius: cfg.r, color: col, weight: 2.5, opacity: 0.95, dashArray: "8 7", fillColor: col, fillOpacity: 0.07, interactive: false }).addTo(m);
      else { R.circle.setLatLng([c.lat, c.lon]); R.circle.setRadius(cfg.r); R.circle.setStyle({ color: col, fillColor: col }); }
      if (!R.dot) R.dot = L.circleMarker([c.lat, c.lon], { radius: 4, color: "#fff", weight: 2, fillColor: "#0b6d72", fillOpacity: 1, interactive: false }).addTo(m);
      else R.dot.setLatLng([c.lat, c.lon]);
    } catch (e) {}
  }
  var lastCol = "";
  function paintMapStyle() {
    try {
      if (!R.circle) { paintMap(); return; }
      var col = zoneColor(); if (col === lastCol) return; lastCol = col;
      R.circle.setStyle({ color: col, fillColor: col });
    } catch (e) {}
  }

  // =====================================================================================
  // 6. Bouton d'entrée dans l'onglet Tracking
  // =====================================================================================
  function entryText() {
    var el = document.getElementById("lfzOpenS"); if (!el) return;
    var html;
    if (!cfg.on) html = "<span>Désactivée : touche pour la régler</span>";
    else html = "<span>Alerte au-delà de</span> <span data-no-i18n>" + core.fmt(cfg.r) + "</span> <span>" + (cfg.mode === "fixe" && fixedCenter() ? "autour du point choisi" : "autour de ton départ") + "</span>";
    if (el.__lfz !== html) { el.__lfz = html; el.innerHTML = html; }
    var b = document.getElementById("lfzOpen"); if (b) { if (cfg.on) b.classList.add("lfz-on"); else b.classList.remove("lfz-on"); }
  }
  function entryInsert() {
    try {
      if (document.getElementById("lfzOpen")) return true;
      var tab = document.getElementById("tab-tracking"); if (!tab) return false;
      var b = document.createElement("button");
      b.type = "button"; b.id = "lfzOpen"; b.className = "uh-row lfz-open";
      b.innerHTML = '<span class="uh-ri" style="background:#0b1114;color:#5ff0c8"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" stroke-dasharray="3.2 2.6"/><circle cx="12" cy="12" r="1.8"/></svg></span>'
        + '<span class="uh-rt"><b>Zone de navigation</b><small id="lfzOpenS"></small></span><span class="uh-ch" data-no-i18n>›</span>';
      b.addEventListener("click", function () { panelOpen(); });
      var ref = tab.querySelector(".tk-opts #wtOpen"), opts = tab.querySelector(".tk-opts");
      if (ref && ref.parentNode) ref.parentNode.insertBefore(b, ref.nextSibling);
      else if (opts) opts.insertBefore(b, opts.firstChild);
      else tab.appendChild(b);
      entryText();
      return true;
    } catch (e) { return false; }
  }

  // =====================================================================================
  // 7. Panneau de réglage
  // =====================================================================================
  var P = { ov: null, map: null, circle: null, dot: null, me: null, fitKey: "" };
  var TILE = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";   // même fond que la carte du suivi

  function $(id) { return document.getElementById(id); }

  function panelBuild() {
    if (P.ov && P.ov.parentNode) return P.ov;
    var ov = document.createElement("div");
    ov.id = "lfzOv"; ov.className = "lfz-ov"; ov.hidden = true;
    var chips = [300, 500, 1000, 2000], ch = "";
    for (var i = 0; i < chips.length; i++) ch += '<button type="button" data-r="' + chips[i] + '" data-no-i18n>' + core.fmt(chips[i]) + '</button>';
    ov.innerHTML = '<div class="lfz-sheet" role="dialog" aria-modal="true" aria-label="Zone de navigation">'
      + '<div class="lfz-h"><b>Zone de navigation</b><button type="button" class="lfz-x" id="lfzX" aria-label="Fermer">✕</button></div>'
      + '<div class="lfz-body">'
      + '<label class="lfz-row"><span><b>Alerte de zone</b><small>Tu es prévenu quand tu approches du bord, puis quand tu sors.</small></span><input type="checkbox" class="lfz-tog" id="lfzOn"></label>'
      + '<div class="lfz-mapw"><div id="lfzMap" class="lfz-map"></div></div>'
      + '<p class="lfz-hint" id="lfzHint"></p>'
      + '<div class="lfz-lab">Centre de la zone</div>'
      + '<div class="lfz-seg" id="lfzSeg"><button type="button" data-mode="depart">Départ de la sortie</button><button type="button" data-mode="fixe">Point fixe</button></div>'
      + '<button type="button" class="lfz-btn" id="lfzHere">📍 Centrer sur ma position</button>'
      + '<div class="lfz-lab"><span>Rayon</span> <b id="lfzRv" data-no-i18n></b></div>'
      + '<input type="range" class="lfz-range" id="lfzR" min="' + core.DEF.rMin + '" max="' + core.DEF.rMax + '" step="50" aria-label="Rayon de la zone">'
      + '<div class="lfz-chips" id="lfzChips">' + ch + '</div>'
      + '<p class="lfz-stat" id="lfzStat" hidden><span id="lfzStatT"></span> <b id="lfzStatD" data-no-i18n></b></p>'
      + '<p class="lfz-note">C’est une alerte pour toi seulement : l’appli ne bride pas le moteur et ne prévient personne.</p>'
      + '<p class="lfz-note lfz-note2">Garde l’appli ouverte à l’écran pendant la sortie : écran verrouillé, le téléphone peut retarder l’alerte.</p>'
      + '</div>'
      + '<div class="lfz-foot"><button type="button" class="lfz-btn" id="lfzTest">🔔 Tester l’alerte</button><button type="button" class="lfz-ok" id="lfzOk">OK</button></div>'
      + '</div>';
    document.body.appendChild(ov);
    P.ov = ov;

    ov.addEventListener("click", function (e) { if (e.target === ov) panelClose(); });
    $("lfzX").addEventListener("click", panelClose);
    $("lfzOk").addEventListener("click", panelClose);
    $("lfzOn").addEventListener("change", function () { cfg.on = !!this.checked; if (cfg.on) audio(); changed(true); });
    $("lfzR").addEventListener("input", function () { cfg.r = core.clampR(this.value); changed(false); });
    $("lfzR").addEventListener("change", function () { cfg.r = core.clampR(this.value); changed(true); });
    $("lfzChips").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("button[data-r]") : null; if (!b) return;
      cfg.r = core.clampR(b.getAttribute("data-r")); changed(true);
    });
    $("lfzSeg").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("button[data-mode]") : null; if (!b) return;
      var m = b.getAttribute("data-mode");
      if (m === "fixe") {
        if (!okLL({ lat: cfg.lat, lon: cfg.lon })) { var c = previewCenter(); if (c) { cfg.lat = c.lat; cfg.lon = c.lon; } else locate(true); }
        cfg.mode = "fixe";
      } else cfg.mode = "depart";
      changed(true);
    });
    $("lfzHere").addEventListener("click", function () { locate(true); });
    $("lfzTest").addEventListener("click", function () {
      audio();
      banShow("out", "Tu es sorti de la zone", "Ceci est un essai de l’alerte.", "", 5000);
      vibrate([500, 150, 500, 150, 500]); sound("out");
    });
    return ov;
  }

  // Position du téléphone pour placer le centre. Pendant une sortie, on reprend la dernière position du suivi
  // (jamais de second suivi GPS) ; sinon une seule demande de position.
  function locate(setFixed) {
    function use(p) {
      here = { lat: p.lat, lon: p.lon };
      if (setFixed) { cfg.mode = "fixe"; cfg.lat = p.lat; cfg.lon = p.lon; }
      P.fitKey = ""; changed(true);
    }
    try {
      if (R.active && R.last) { use(R.last); return; }
      if (!navigator.geolocation) { hint("Position indisponible sur cet appareil. Touche la carte pour placer le centre."); return; }
      hint("Recherche de ta position…");
      navigator.geolocation.getCurrentPosition(function (pos) {
        try { if (pos && pos.coords && okLL({ lat: pos.coords.latitude, lon: pos.coords.longitude })) use({ lat: pos.coords.latitude, lon: pos.coords.longitude }); } catch (e) {}
      }, function () { hint("Position introuvable. Autorise la localisation, ou touche la carte pour placer le centre."); },
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 15000 });
    } catch (e) {}
  }

  var hintForced = "";
  function hint(tx) { hintForced = tx || ""; var h = $("lfzHint"); if (h && h.textContent !== tx) h.textContent = tx; }

  // Un réglage a changé : mémoriser, repartir d'un état propre, tout redessiner.
  function changed(save) {
    hintForced = "";
    if (save) { cfgSave(); resetAlerts(); }
    paintAll();
  }

  function panelPaint() {
    if (!P.ov || P.ov.hidden) return;
    try {
      var on = $("lfzOn"); if (on && on.checked !== cfg.on) on.checked = cfg.on;
      var r = $("lfzR"); if (r && +r.value !== cfg.r) r.value = cfg.r;
      var rv = $("lfzRv"); if (rv) rv.textContent = core.fmt(cfg.r);
      var i, bs = $("lfzSeg").querySelectorAll("button");
      for (i = 0; i < bs.length; i++) { if (bs[i].getAttribute("data-mode") === cfg.mode) bs[i].classList.add("on"); else bs[i].classList.remove("on"); }
      bs = $("lfzChips").querySelectorAll("button");
      for (i = 0; i < bs.length; i++) { if (+bs[i].getAttribute("data-r") === cfg.r) bs[i].classList.add("on"); else bs[i].classList.remove("on"); }
      if (!hintForced) {
        var h = $("lfzHint"), tx;
        if (cfg.mode === "fixe" && fixedCenter()) tx = "Touche la carte pour déplacer le centre.";
        else if (R.active && R.first) tx = "La zone est centrée sur le départ de ta sortie. Touche la carte pour choisir un autre centre.";
        else tx = "La zone sera centrée sur le point de départ de ta prochaine sortie. Touche la carte pour choisir un point fixe.";
        if (h && h.textContent !== tx) h.textContent = tx;
      }
      panelStatus(); panelMap();
    } catch (e) {}
  }
  function panelStatus() {
    try {
      if (!P.ov || P.ov.hidden) return;
      var s = $("lfzStat"); if (!s) return;
      var c = center(), show = !!(R.active && R.last && c && cfg.on);
      if (s.hidden === show) s.hidden = !show;
      if (!show) return;
      var d = core.dist(c, R.last), tx = d > cfg.r ? "Tu es hors de la zone, à" : "Tu es dans la zone. Bord à";
      var T = $("lfzStatT"), D = $("lfzStatD");
      if (T && T.textContent !== tx) T.textContent = tx;
      if (D) D.textContent = core.fmt(Math.abs(cfg.r - d));
      if (P.me && window.L) P.me.setLatLng([R.last.lat, R.last.lon]);
    } catch (e) {}
  }

  function panelMap() {
    var el = $("lfzMap"); if (!el) return;
    var L = window.L, c = previewCenter();
    if (!L || !L.map) { schema(el, c); return; }
    try {
      if (!P.map) {
        el.innerHTML = "";
        P.map = L.map(el, { zoomControl: true, attributionControl: true }).setView([46.6, 2.4], 5);
        L.tileLayer(TILE, { maxZoom: 19, maxNativeZoom: 17, attribution: "© Esri, Maxar, Earthstar Geographics" }).addTo(P.map);
        P.map.on("click", function (e) {
          try { cfg.mode = "fixe"; cfg.lat = e.latlng.lat; cfg.lon = e.latlng.lng; changed(true); } catch (x) {}
        });
      }
      var m = P.map;
      setTimeout(function () { try { m.invalidateSize(); } catch (e) {} }, 80);
      if (!c) { if (P.circle) { m.removeLayer(P.circle); P.circle = null; } if (P.dot) { m.removeLayer(P.dot); P.dot = null; } return; }
      var sure = !!center(), col = cfg.on ? "#19e3ff" : "#c9d6da";
      if (!P.circle) P.circle = L.circle([c.lat, c.lon], { radius: cfg.r, color: col, weight: 2.5, dashArray: sure ? null : "8 7", fillColor: col, fillOpacity: 0.12, interactive: false }).addTo(m);
      else { P.circle.setLatLng([c.lat, c.lon]); P.circle.setRadius(cfg.r); P.circle.setStyle({ color: col, fillColor: col, dashArray: sure ? null : "8 7" }); }
      if (!P.dot) P.dot = L.circleMarker([c.lat, c.lon], { radius: 5, color: "#fff", weight: 2, fillColor: "#0b6d72", fillOpacity: 1, interactive: false }).addTo(m);
      else P.dot.setLatLng([c.lat, c.lon]);
      var me = (R.active && R.last) ? R.last : null;
      if (me) { if (!P.me) P.me = L.circleMarker([me.lat, me.lon], { radius: 6, color: "#fff", weight: 2, fillColor: "#ff7a1a", fillOpacity: 1, interactive: false }).addTo(m); else P.me.setLatLng([me.lat, me.lon]); }
      else if (P.me) { m.removeLayer(P.me); P.me = null; }
      // recadrer seulement quand le cercle a changé (pas à chaque position)
      var key = c.lat.toFixed(5) + "," + c.lon.toFixed(5) + "," + cfg.r;
      if (key !== P.fitKey) {
        P.fitKey = key;
        var k = 111194.9, dLat = cfg.r / k, dLon = cfg.r / (k * Math.max(0.05, Math.cos(c.lat * Math.PI / 180)));
        setTimeout(function () { try { m.invalidateSize(); m.fitBounds([[c.lat - dLat, c.lon - dLon], [c.lat + dLat, c.lon + dLon]], { padding: [18, 18], animate: false }); } catch (e) {} }, 100);
      }
    } catch (e) { try { schema(el, c); } catch (x) {} }
  }

  // Sans Leaflet (hors ligne, carte non chargée) : un simple schéma du cercle.
  function schema(el, c) {
    var me = "", zone = 70, near = zone * (1 - core.DEF.nearFrac);
    if (c && R.active && R.last) {
      var d = core.dist(c, R.last), k = Math.PI / 180;
      var brg = Math.atan2((R.last.lon - c.lon) * Math.cos(c.lat * k), (R.last.lat - c.lat));
      var rr = Math.min(96, d / cfg.r * zone);
      me = '<circle cx="' + (110 + rr * Math.sin(brg)).toFixed(1) + '" cy="' + (100 - rr * Math.cos(brg)).toFixed(1) + '" r="6" fill="#ff7a1a" stroke="#fff" stroke-width="2"/>';
    }
    el.innerHTML = '<svg viewBox="0 0 220 200" class="lfz-svg" data-no-i18n aria-hidden="true">'
      + '<circle cx="110" cy="100" r="' + zone + '" fill="rgba(25,227,255,.12)" stroke="#19e3ff" stroke-width="2.5"/>'
      + '<circle cx="110" cy="100" r="' + near.toFixed(1) + '" fill="none" stroke="#ffb020" stroke-width="1.2" stroke-dasharray="4 5"/>'
      + '<circle cx="110" cy="100" r="4.5" fill="#0b6d72" stroke="#fff" stroke-width="2"/>'
      + '<line x1="110" y1="100" x2="180" y2="100" stroke="#fff" stroke-width="1.2" stroke-dasharray="3 4"/>'
      + '<text x="145" y="93" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">' + core.fmt(cfg.r) + '</text>' + me + '</svg>';
  }

  function panelOpen() {
    try {
      var ov = panelBuild(); if (!ov) return;
      ov.hidden = false; P.fitKey = ""; hintForced = "";
      panelPaint();
    } catch (e) {}
  }
  function panelClose() { try { if (P.ov) P.ov.hidden = true; } catch (e) {} }

  function paintAll() { try { entryText(); } catch (e) {} try { lastCol = ""; paintMap(); } catch (e) {} try { panelPaint(); } catch (e) {} }

  // =====================================================================================
  // 8. Habillage
  // =====================================================================================
  function css() {
    if (document.getElementById("lfzCss")) return;
    var s = document.createElement("style"); s.id = "lfzCss";
    s.textContent = ''
      + '.lfz-open.lfz-on .uh-ri{box-shadow:0 0 0 2px #2bd4c4}'
      + '.lfz-ov{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9400;background:rgba(8,20,26,.55);display:flex;align-items:flex-end;justify-content:center}'
      + '.lfz-ov[hidden],.lfz-ban[hidden],.lfz-stat[hidden]{display:none!important}'
      + '.lfz-sheet{width:100%;max-width:560px;max-height:92vh;display:flex;flex-direction:column;border-radius:24px 24px 0 0;color:#fff;'
      + 'background:linear-gradient(165deg,#07222c 0%,#0b3d47 55%,#0f6a67 100%);box-shadow:0 -8px 40px rgba(0,0,0,.35);padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px))}'
      + '.lfz-h{display:flex;align-items:center;gap:10px;margin:0 2px 8px}.lfz-h b{flex:1;font-size:19px;font-weight:800}'
      + '.lfz-sheet button{font:inherit;min-height:0;box-shadow:none;cursor:pointer;-webkit-tap-highlight-color:transparent}'
      + '.lfz-x{flex:none;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:15px}'
      + '.lfz-body{overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1;min-height:0;padding:0 2px}'
      + '.lfz-row{display:flex;align-items:center;gap:12px;padding:8px 0 12px;margin:0;font-weight:400;color:#fff}'
      + '.lfz-row>span{flex:1;min-width:0}.lfz-row b{display:block;font-size:15.5px;font-weight:800}.lfz-row small{display:block;font-size:12.5px;color:rgba(255,255,255,.72);margin-top:1px}'
      + '.lfz-tog{-webkit-appearance:none;appearance:none;flex:0 0 52px;width:52px;height:31px;margin:0;padding:0;border-radius:16px;background:rgba(255,255,255,.22);position:relative;cursor:pointer;transition:background .2s;border:0;outline:0}'
      + '.lfz-tog:before{content:"";position:absolute;top:3px;left:3px;width:25px;height:25px;border-radius:50%;background:#fff;transition:transform .2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}'
      + '.lfz-tog:checked{background:#2bd4c4}.lfz-tog:checked:before{transform:translateX(21px)}'
      + '.lfz-mapw{border-radius:18px;overflow:hidden;background:#06181f;border:1px solid rgba(255,255,255,.14)}'
      + '.lfz-map{height:220px;width:100%}.lfz-svg{display:block;width:100%;height:100%}'
      + '.lfz-hint{margin:8px 2px 0;font-size:12.5px;line-height:1.35;color:rgba(255,255,255,.75)}'
      + '.lfz-lab{margin:14px 2px 8px;font-size:13px;font-weight:700;letter-spacing:.02em;color:rgba(255,255,255,.8);display:flex;align-items:baseline;gap:8px}'
      + '.lfz-lab b{font-size:19px;font-weight:800;color:#5ff0c8}'
      + '.lfz-seg{display:flex;gap:6px;background:rgba(255,255,255,.1);border-radius:14px;padding:4px}'
      + '.lfz-seg button{flex:1;border:0;border-radius:11px;padding:10px 6px;background:transparent;color:#fff;font-size:14px;font-weight:700}'
      + '.lfz-seg button.on{background:#2bd4c4;color:#062a30}'
      + '.lfz-btn{display:block;width:100%;margin-top:8px;border:1px solid rgba(255,255,255,.28);border-radius:14px;padding:11px 12px;background:rgba(255,255,255,.08);color:#fff;font-size:14.5px;font-weight:700}'
      + '.lfz-range{-webkit-appearance:none;appearance:none;display:block;width:100%;height:30px;margin:0;padding:0;background:transparent;border:0;accent-color:#2bd4c4}'
      + '.lfz-range::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:rgba(255,255,255,.28)}'
      + '.lfz-range::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-10px;border-radius:50%;background:#2bd4c4;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)}'
      + '.lfz-range::-moz-range-track{height:6px;border-radius:3px;background:rgba(255,255,255,.28)}'
      + '.lfz-range::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#2bd4c4;border:3px solid #fff}'
      + '.lfz-chips{display:flex;gap:6px;margin-top:6px}'
      + '.lfz-chips button{flex:1;border:1px solid rgba(255,255,255,.28);border-radius:100px;padding:8px 4px;background:transparent;color:#fff;font-size:13.5px;font-weight:700}'
      + '.lfz-chips button.on{background:#fff;color:#0b3d47;border-color:#fff}'
      + '.lfz-stat{margin:12px 2px 0;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.1);font-size:14px}.lfz-stat b{color:#5ff0c8}'
      + '.lfz-note{margin:12px 2px 0;font-size:13px;line-height:1.4;color:rgba(255,255,255,.88)}.lfz-note2{margin-top:6px;font-size:12px;color:rgba(255,255,255,.62)}'
      + '.lfz-foot{display:flex;gap:8px;margin-top:12px;flex:none}.lfz-foot .lfz-btn{margin-top:0;flex:1}'
      + '.lfz-ok{flex:1;border:0;border-radius:14px;padding:12px;background:#2bd4c4;color:#062a30;font-size:16px;font-weight:800}'
      + '.lfz-ban{position:fixed;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top,0px));z-index:2147483000;max-width:540px;margin:0 auto;display:flex;align-items:center;gap:10px;'
      + 'padding:12px 12px 12px 14px;border-radius:18px;color:#fff;background:#0b3d47;box-shadow:0 12px 34px rgba(0,0,0,.4);font:16px/1.3 "Instrument Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}'
      + '.lfz-ban-ic{font-style:normal;font-size:24px;flex:none}.lfz-ban-tx{flex:1;min-width:0}'
      + '.lfz-ban-tx b{display:block;font-size:16px;font-weight:800}.lfz-ban-tx small{display:block;font-size:13px;opacity:.92}'
      + '.lfz-ban-x{flex:none;width:32px;height:32px;min-height:0;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.2);color:#fff;font:inherit;font-size:14px;box-shadow:none;cursor:pointer}'
      + '.lfz-ban-warn{background:#8a5a00;border:1.5px solid #ffb020}'
      + '.lfz-ban-back{background:#0d6b45;border:1.5px solid #5ff0c8}'
      + '.lfz-ban-out{background:#c21f31;border:2px solid #fff;animation:lfzPulse 1s ease-in-out infinite}'
      + '.lfz-ban-out .lfz-ban-tx b{font-size:18px}'
      + '@keyframes lfzPulse{0%,100%{box-shadow:0 12px 34px rgba(0,0,0,.4),0 0 0 0 rgba(255,77,94,.7)}50%{box-shadow:0 12px 34px rgba(0,0,0,.4),0 0 0 10px rgba(255,77,94,0)}}';
    (document.head || document.documentElement).appendChild(s);
  }

  // =====================================================================================
  // 9. Mise en place
  // =====================================================================================
  function onPos(e) {
    try {
      var d = e && e.detail; if (!d) return;
      if (d.i === 1) { R.first = null; R.st = core.newState(); banHide(); }           // nouvelle sortie
      if (d.first && okLL({ lat: +d.first.lat, lon: +d.first.lon })) R.first = { lat: +d.first.lat, lon: +d.first.lon };
      var hadCircle = !!R.circle;
      feed({ lat: +d.lat, lon: +d.lon, t: +d.t || 0, acc: (typeof d.acc === "number") ? d.acc : null });
      if (!hadCircle && cfg.on) paintMap();
    } catch (x) {}
  }

  function boot() {
    try { cfgLoad(); } catch (e) {}
    try { css(); } catch (e) {}
    try {
      document.addEventListener("lf-trk-pos", onPos);
      document.addEventListener("lf-trk-resume", function () { try { R.active = true; R.paused = false; } catch (e) {} });
      document.addEventListener("lf-trk-pause", function (e) { try { R.paused = !!(e && e.detail && e.detail.on); if (R.paused && banKind === "warn") banHide(); } catch (x) {} });
      document.addEventListener("lf-trk-stop", function () { try { endRun(); } catch (e) {} });
      document.addEventListener("pointerdown", audioUnlock, true);
      document.addEventListener("touchend", audioUnlock, true);
      document.addEventListener("click", audioUnlock, true);
    } catch (e) {}

    // carte du suivi : poser le crochet dès que Leaflet est chargé (il est en « defer »), avant la création de la carte
    try {
      if (!hookLeaflet()) {
        var sc = document.querySelector('script[src*="leaflet"]');
        if (sc) sc.addEventListener("load", function () { hookLeaflet(); });
        var n = 0, iv = setInterval(function () { if (hookLeaflet() || ++n > 120) clearInterval(iv); }, 500);
      }
    } catch (e) {}

    function dom() {
      try { hookLeaflet(); } catch (e) {}
      try {
        if (!entryInsert()) { var k = 0, it = setInterval(function () { if (entryInsert() || ++k > 30) clearInterval(it); }, 1000); }
      } catch (e) {}
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", dom); else dom();
  }

  // =====================================================================================
  // 10. Accès depuis l'extérieur (et essais depuis la console)
  // =====================================================================================
  window.LFZone = {
    _loaded: true,
    core: core,
    aide: "Essai : LFZone.enable(true); LFZone._sim(600); LFZone._sim(600); → alerte de sortie (rayon 500 m). "
      + "Rappel : relance LFZone._sim(600) après 20 s. Retour : LFZone._sim(100) deux fois. Fin : LFZone._end().",
    open: function () { panelOpen(); },
    close: function () { panelClose(); },
    get: function () { return { on: cfg.on, r: cfg.r, mode: cfg.mode, lat: cfg.lat, lon: cfg.lon }; },
    set: function (o) {
      try {
        o = o || {};
        if (o.on != null) cfg.on = !!o.on;
        if (o.r != null) cfg.r = core.clampR(o.r);
        if (o.mode === "fixe" || o.mode === "depart") cfg.mode = o.mode;
        if (okLL({ lat: +o.lat, lon: +o.lon }) && o.lat != null && o.lon != null) { cfg.lat = +o.lat; cfg.lon = +o.lon; }
        changed(true);
      } catch (e) {}
      return this.get();
    },
    enable: function (on) { return this.set({ on: on !== false }); },
    state: function () {
      var c = center();
      return { on: cfg.on, r: cfg.r, mode: cfg.mode, sortie: R.active, centre: c, zone: R.st.zone, distance: (c && R.last) ? Math.round(core.dist(c, R.last)) : null, carteDuSuivi: !!R.map };
    },
    // Simule une position reçue du suivi (sans toucher à l'enregistrement). opts : { t, acc, stale }
    _test: function (lat, lon, opts) {
      try {
        var o = { stale: false }, k;   // une simulation compte toujours comme un point frais, sauf demande contraire
        if (opts) for (k in opts) o[k] = opts[k];
        return feed({ lat: +lat, lon: +lon, t: Date.now(), acc: typeof o.acc === "number" ? o.acc : null }, o);
      }
      catch (e) { return { error: String(e) }; }
    },
    // Simule une position à « m » mètres du centre (cap en degrés, 0 = nord). Sans centre connu : un départ fictif à Marseille.
    _sim: function (m, cap) {
      try {
        var c = center() || R.last || here;
        if (!c) { c = { lat: 43.2796, lon: 5.3500 }; R.first = { lat: c.lat, lon: c.lon }; }
        var p = core.offset(c, +m || 0, +cap || 0), res = this._test(p.lat, p.lon);
        paintMap();
        if (res && res.off) res.note = "Zone désactivée : LFZone.enable(true)";
        return res;
      } catch (e) { return { error: String(e) }; }
    },
    _end: function () { try { endRun(); } catch (e) {} return this.state(); }
  };

  try { boot(); } catch (e) {}
})();
