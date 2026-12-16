/* Lite Foil — Annonces vocales pendant une sortie (plus/voix.js)

   Pendant une sortie enregistrée, dit à voix haute : vitesse et vitesse max, distance, durée (toutes les
   1, 2 ou 5 minutes, ou à chaque kilomètre), nouveau record de vitesse de la sortie (30 s au moins entre deux)
   et batterie de l'e-foil (50, 30, 20, 10 %) quand elle est connectée à l'appli (window.__lfDash.soc).

   Le fichier s'installe tout seul, ne modifie aucun code existant et écoute les événements de l'enregistrement :
   « lf-trk-pos », « lf-trk-pause », « lf-trk-stop », « lf-trk-resume » (émis sur document par index.html).

   Voix : même mécanisme que l'espace avion (ulm/nav.js) : speechSynthesis du navigateur, absent du WebView
   Android. Si un module natif Capacitor « TextToSpeech » est un jour installé, il est utilisé d'office.
   Sans voix : le panneau le dit, et propose des bips (WebAudio) à la place.

   Réglages : localStorage « lf.voix.reglages ». Accès extérieur : window.LFVoix. */
(function () {
  "use strict";
  var G = (typeof window !== "undefined") ? window : (typeof globalThis !== "undefined" ? globalThis : this);
  if (!G) return;
  if (G.LFVoix && G.LFVoix.version) return;            // déjà chargé : on ne fait rien une seconde fois
  var D = (typeof document !== "undefined") ? document : null;

  var CLE = "lf.voix.reglages";
  var SEUILS_BATT = [50, 30, 20, 10];
  var REC_ECART_MS = 30000;      // pas plus d'un « nouveau record » toutes les 30 s
  var REC_STABLE_MS = 3000;      // on attend que la pointe soit finie avant de l'annoncer
  var REC_DEBUT_S = 120;         // pas de record pendant les 2 premières minutes (mise en route)
  var REC_MIN_KMH = 8;
  var PERIME_MS = 20000;         // un point plus vieux que ça (rattrapage après écran verrouillé) n'est pas annoncé

  // ------------------------------------------------------------------ réglages
  function reglagesDefaut() {
    return { on: false, vit: true, dist: true, duree: true, rec: true, batt: true, rythme: "2", unite: "kmh", bips: true };
  }
  function reglagesPropres(o) {
    var d = reglagesDefaut(), k;
    if (o && typeof o === "object") {
      for (k in d) { if (d.hasOwnProperty(k) && typeof d[k] === "boolean" && typeof o[k] === "boolean") d[k] = o[k]; }
      if (o.rythme === "1" || o.rythme === "2" || o.rythme === "5" || o.rythme === "km") d.rythme = o.rythme;
      if (o.unite === "kmh" || o.unite === "kn") d.unite = o.unite;
    }
    return d;
  }
  function reglagesLire() {
    try { return reglagesPropres(JSON.parse(G.localStorage.getItem(CLE) || "null")); } catch (e) { return reglagesDefaut(); }
  }
  function reglagesEcrire(c) { try { G.localStorage.setItem(CLE, JSON.stringify(c)); } catch (e) {} }
  var cfg = reglagesLire();

  // ------------------------------------------------------------------ langue
  function langue() {
    var l = "";
    try { if (G.LF_I18N && G.LF_I18N.lang) l = String(G.LF_I18N.lang); } catch (e) {}
    if (!l) { try { l = G.localStorage.getItem("lf-lang") || ""; } catch (e2) {} }
    return (l === "en" || l === "es") ? l : "fr";
  }
  function codeLangue(l) { return l === "en" ? "en-GB" : (l === "es" ? "es-ES" : "fr-FR"); }

  // ------------------------------------------------------------------ phrases dites (logique pure)
  var MOTS = {
    fr: { kmh: "kilomètres heure", kn1: "nœud", kn: "nœuds", max: "Max", virg: "virgule", km1: "kilomètre", km: "kilomètres", m: "mètres",
          min1: "minute", min: "minutes", h1: "heure", h: "heures", moins: "Moins d'une minute", rec: "Nouveau record", batt: "Batterie",
          pc: "pour cent", att: "Attention", essai: "Lite Foil. Les annonces vocales sont prêtes" },
    en: { kmh: "kilometers per hour", kn1: "knot", kn: "knots", max: "Max", virg: "point", km1: "kilometer", km: "kilometers", m: "meters",
          min1: "minute", min: "minutes", h1: "hour", h: "hours", moins: "Less than a minute", rec: "New top speed", batt: "Battery",
          pc: "percent", att: "Warning", essai: "Lite Foil. Voice announcements are ready" },
    es: { kmh: "kilómetros por hora", kn1: "nudo", kn: "nudos", max: "Máxima", virg: "coma", km1: "kilómetro", km: "kilómetros", m: "metros",
          min1: "minuto", min: "minutos", h1: "hora", h: "horas", moins: "Menos de un minuto", rec: "Nuevo récord", batt: "Batería",
          pc: "por ciento", att: "Atención", essai: "Lite Foil. Los anuncios de voz están listos" }
  };
  function mots(l) { return MOTS[l] || MOTS.fr; }
  function vitNombre(kmh, unite) { var v = (+kmh || 0); if (unite === "kn") v = v / 1.852; return Math.max(0, Math.round(v)); }
  function phVitesse(l, kmh, unite) {
    var w = mots(l), n = vitNombre(kmh, unite);
    if (unite === "kn") return n + " " + (n === 1 ? w.kn1 : w.kn) + ".";
    return n + " " + w.kmh + ".";
  }
  function phMax(l, kmh, unite) { return mots(l).max + " " + vitNombre(kmh, unite) + "."; }
  function phDistance(l, m) {
    var w = mots(l); m = +m || 0;
    if (m < 25) return "";
    if (m < 950) return (Math.round(m / 50) * 50) + " " + w.m + ".";
    var km = m / 1000;
    if (km >= 20) return Math.round(km) + " " + w.km + ".";
    var x = Math.round(km * 10), a = Math.floor(x / 10), b = x % 10;
    if (!b) return a + " " + (a === 1 ? w.km1 : w.km) + ".";
    return a + " " + w.virg + " " + b + " " + w.km + ".";
  }
  function phDuree(l, s) {
    var w = mots(l); s = Math.max(0, +s || 0);
    var mn = Math.floor(s / 60), h = Math.floor(mn / 60), r = mn % 60;
    if (mn < 1) return w.moins + ".";
    if (!h) return mn + " " + (mn === 1 ? w.min1 : w.min) + ".";
    return h + " " + (h === 1 ? w.h1 : w.h) + (r ? " " + r + " " + (r === 1 ? w.min1 : w.min) : "") + ".";
  }
  function phRecord(l, kmh, unite) { return mots(l).rec + ". " + phVitesse(l, kmh, unite); }
  function phBatterie(l, pct) { var w = mots(l), n = Math.round(+pct || 0); return (n <= 20 ? w.att + ". " : "") + w.batt + " " + n + " " + w.pc + "."; }
  function phEssai(l, unite) { return mots(l).essai + ". " + phVitesse(l, 32, unite) + " " + phMax(l, 41, unite); }
  // annonce régulière : « 32 kilomètres heure. Max 41. 5 virgule 2 kilomètres. 24 minutes. »
  function phPoint(l, c, e) {
    var a = [], d = c.dist ? phDistance(l, e.dist) : "";
    if (c.rythme === "km" && d) a.push(d);
    if (c.vit) { a.push(phVitesse(l, e.v, c.unite)); a.push(phMax(l, Math.max(+e.max || 0, +e.v || 0), c.unite)); }
    if (c.rythme !== "km" && d) a.push(d);
    if (c.duree) a.push(phDuree(l, e.dur));
    return a.join(" ");
  }

  // ------------------------------------------------------------------ quand annoncer (logique pure)
  function etatNeuf() {
    return { pret: false, rythme: null, perFait: 0, kmFait: 0, maxVu: 0, maxMonteT: 0, recBase: 0, recDitT: -1e15, battVu: false, battFait: {} };
  }
  // seuil de batterie à annoncer (ou 0) ; met à jour S.battFait
  function battSeuil(S, soc) {
    var i, t, bas = 0;
    if (soc == null || !isFinite(+soc)) return 0;
    soc = +soc;
    if (!S.battVu) {               // première valeur connue : les seuils déjà passés ne sont pas annoncés
      S.battVu = true;
      for (i = 0; i < SEUILS_BATT.length; i++) S.battFait[SEUILS_BATT[i]] = (soc <= SEUILS_BATT[i]);
      return 0;
    }
    for (i = 0; i < SEUILS_BATT.length; i++) {
      t = SEUILS_BATT[i];
      if (S.battFait[t] && soc >= t + 5) S.battFait[t] = false;     // batterie changée ou rechargée : le seuil se réarme
      if (!S.battFait[t] && soc <= t) { S.battFait[t] = true; bas = t; }
    }
    return bas;
  }
  /* Un pas = une position. e : { t (ms), v (km/h), max (km/h), dist (m), dur (s, pauses déduites), soc (% ou null) }
     Renvoie null, ou { txt, bips, types:[...] } : ce qu'il faut dire maintenant. */
  function pas(S, c, e, l) {
    var parts = [], types = [], bips = 0, du = false, n;
    var max = Math.max(+e.max || 0, 0), dur = Math.max(+e.dur || 0, 0), dist = Math.max(+e.dist || 0, 0), t = +e.t || 0;
    var minutes = (c.rythme === "km") ? 0 : (+c.rythme || 2);
    if (!S.pret || S.rythme !== c.rythme) {            // début, ou rythme changé en route : on repart du point actuel
      S.perFait = minutes ? Math.floor(dur / (minutes * 60)) : 0;
      S.kmFait = Math.floor(dist / 1000);
      S.rythme = c.rythme;
      if (!S.pret) { S.pret = true; S.maxVu = max; S.maxMonteT = t; S.recBase = max; }
    }
    if (max > S.maxVu + 1e-6) { S.maxVu = max; S.maxMonteT = t; }

    // batterie
    var seuil = battSeuil(S, e.soc);
    if (seuil && c.batt) { parts.push(phBatterie(l, e.soc)); types.push("batt"); bips = 3; }

    // annonce régulière
    if (minutes) { n = Math.floor(dur / (minutes * 60)); if (n > S.perFait) { S.perFait = n; du = true; } S.kmFait = Math.floor(dist / 1000); }
    else { n = Math.floor(dist / 1000); if (n > S.kmFait) { S.kmFait = n; du = true; } }
    if (du) {
      var p = phPoint(l, c, { v: e.v, max: S.maxVu, dist: dist, dur: dur });
      if (p) { parts.push(p); types.push("point"); if (!bips) bips = 1; if (c.vit) S.recBase = S.maxVu; }
    }

    // nouveau record de vitesse de la sortie
    if (dur < REC_DEBUT_S || !c.rec) { S.recBase = S.maxVu; }
    else if (S.maxVu >= REC_MIN_KMH && vitNombre(S.maxVu, c.unite) > vitNombre(S.recBase, c.unite) &&
             t - S.maxMonteT >= REC_STABLE_MS && t - S.recDitT >= REC_ECART_MS) {
      parts.push(phRecord(l, S.maxVu, c.unite)); types.push("record");
      S.recBase = S.maxVu; S.recDitT = t; if (bips < 2) bips = 2;
    }
    if (!parts.length) return null;
    return { txt: parts.join(" "), bips: bips, types: types };
  }

  // ------------------------------------------------------------------ moteur de voix
  var ac = null, dernier = "";
  function horloge() { try { if (G.LFVoix && typeof G.LFVoix._now === "function") return +G.LFVoix._now(); } catch (e) {} return Date.now(); }
  function ttsNatif() {
    try {
      var C = G.Capacitor;
      if (C && C.isNativePlatform && C.isNativePlatform() && C.isPluginAvailable && C.isPluginAvailable("TextToSpeech") &&
          C.Plugins && C.Plugins.TextToSpeech && typeof C.Plugins.TextToSpeech.speak === "function") return C.Plugins.TextToSpeech;
    } catch (e) {}
    return null;
  }
  // même test que ulm/nav.js : le WebView Android (« ; wv) ») annonce parfois speechSynthesis sans rien prononcer
  function ttsWeb() {
    try {
      return ("speechSynthesis" in G) && (typeof G.SpeechSynthesisUtterance !== "undefined") &&
        !/; wv\)/.test((G.navigator && G.navigator.userAgent) || "");
    } catch (e) { return false; }
  }
  function moteur() { return ttsNatif() ? "natif" : (ttsWeb() ? "web" : "aucun"); }
  function bipsPossibles() { try { return !!(G.AudioContext || G.webkitAudioContext); } catch (e) { return false; } }
  function audioPret() {
    try { var C = G.AudioContext || G.webkitAudioContext; if (C && !ac) ac = new C(); if (ac && ac.state === "suspended" && ac.resume) ac.resume(); } catch (e) {}
    return ac;
  }
  function bip(n) {
    try {
      var c = audioPret(); if (!c) return false;
      var t = c.currentTime + 0.02, i, o, g;
      for (i = 0; i < (n || 1); i++) {
        o = c.createOscillator(); g = c.createGain(); o.type = "sine"; o.frequency.value = 980;
        g.gain.setValueAtTime(0.0001, t + i * 0.28); g.gain.exponentialRampToValueAtTime(0.4, t + i * 0.28 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.28 + 0.2);
        o.connect(g); g.connect(c.destination); o.start(t + i * 0.28); o.stop(t + i * 0.28 + 0.22);
      }
      return true;
    } catch (e) { return false; }
  }
  // à appeler sur un geste de l'utilisateur (bouton) : iPhone et navigateurs refusent le son sinon
  function deverrouiller() {
    try { audioPret(); } catch (e) {}
    try {
      if (!ttsNatif() && ttsWeb() && !G.speechSynthesis.speaking) { var u = new G.SpeechSynthesisUtterance(" "); u.volume = 0; G.speechSynthesis.speak(u); }
    } catch (e2) {}
  }
  function parler(txt, l) {
    if (!txt) return false;
    dernier = txt;
    try { if (G.LFVoix && typeof G.LFVoix._sortie === "function") { G.LFVoix._sortie(txt, l); return true; } } catch (e0) {}
    var nat = ttsNatif();
    if (nat) {
      try {
        var go = function () { try { var p = nat.speak({ text: txt, lang: codeLangue(l), rate: 1.0, pitch: 1.0, volume: 1.0, category: "playback" }); if (p && p.catch) p.catch(function () {}); } catch (e) {} };
        var s = nat.stop ? nat.stop() : null;
        if (s && s.then) s.then(go, go); else go();
        return true;
      } catch (e1) {}
    }
    if (ttsWeb()) {
      try {
        var u = new G.SpeechSynthesisUtterance(txt); u.lang = codeLangue(l); u.rate = 1.0; u.volume = 1;
        G.speechSynthesis.cancel(); G.speechSynthesis.speak(u);
        return true;
      } catch (e2) {}
    }
    return false;
  }
  function taire() {
    try { var nat = ttsNatif(); if (nat && nat.stop) { var p = nat.stop(); if (p && p.catch) p.catch(function () {}); } } catch (e) {}
    try { if (ttsWeb()) G.speechSynthesis.cancel(); } catch (e2) {}
  }
  function emettre(r) {
    if (!r) return;
    if (moteur() !== "aucun" || (G.LFVoix && typeof G.LFVoix._sortie === "function")) { parler(r.txt, langue()); return; }
    dernier = r.txt;
    if (cfg.bips) bip(r.bips || 1);
  }

  // ------------------------------------------------------------------ suivi de la sortie en cours
  var ses = null, enPause = false;
  function hav(a, b) {
    var R = 6371000, k = Math.PI / 180, dLat = (b.lat - a.lat) * k, dLon = (b.lon - a.lon) * k;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * k) * Math.cos(b.lat * k) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  function sortieEnregistree() { try { return JSON.parse(G.localStorage.getItem("lf.ph.cur") || "null"); } catch (e) { return null; } }
  function debut(t0, tPremier) {
    var cur = sortieEnregistree(), t = +t0 || +tPremier || horloge(), pauses = [];
    // l'appli garde le vrai début (appui sur GO) et les pauses dans « lf.ph.cur » quand elle le peut
    // (sans début connu, un « lf.ph.cur » de plus de 15 min avant le premier point est un reste d'une autre sortie)
    if (cur && +cur.t0 > 0 && +cur.t0 <= (+tPremier || t) + 2000 && (t0 ? +cur.t0 === +t0 : (+tPremier || t) - (+cur.t0) < 900000)) { t = +cur.t0; if (cur.pauses && cur.pauses.length) pauses = cur.pauses; }
    ses = { t0: t, i: 0, milieu: "", dist: 0, max: 0, der: null, buf: [], trou: false, pauses: pauses, S: etatNeuf() };
    enPause = !!(pauses.length && !pauses[pauses.length - 1][1]);
  }
  function pausesMs(at) {
    var s = 0, i, a, b, P = ses ? ses.pauses : [];
    for (i = 0; i < P.length; i++) { a = +P[i][0]; b = +P[i][1] || at; if (at > a) s += Math.max(0, Math.min(at, b) - a); }
    return s;
  }
  function dureeS(at) { return ses ? Math.max(0, (at - ses.t0 - pausesMs(at)) / 1000) : 0; }
  // vitesse max retenue : comme l'appli (phMaxOk), une pointe GPS isolée ne compte pas
  function maxFiltre(buf, p) {
    var d = 0, prev = p, i = buf.length - 1, dt = 0;
    for (; i >= 0 && buf.length - i <= 40; i--) { d += hav(buf[i], prev); prev = buf[i]; dt = (p.t - buf[i].t) / 1000; if (dt >= 5) break; }
    if (dt < 4 || dt > 20) return 0;
    return Math.min(p.v, d / dt * 3.6 * 1.1 + 1);
  }
  function nombreTexte(id, suffixe) {
    try {
      if (!D) return NaN;
      var el = D.getElementById(id); if (!el) return NaN;
      var s = String(el.textContent || ""); if (suffixe && s.indexOf(suffixe) < 0) return NaN;
      var m = s.replace(/\s/g, "").match(/^(\d+(?:[.,]\d+)?)/); return m ? parseFloat(m[1].replace(",", ".")) : NaN;
    } catch (e) { return NaN; }
  }
  function socActuel() {
    try { var d = G.__lfDash; return (d && d.soc != null && isFinite(+d.soc) && +d.soc >= 0 && +d.soc <= 100) ? +d.soc : null; } catch (e) { return null; }
  }
  /* Une position de l'enregistrement (detail de « lf-trk-pos ») : vitesse en km/h, t = heure réelle en ms.
     Renvoie ce qui a été annoncé ({ txt, bips, types }) ou null. */
  function surPosition(d) {
    if (!d) return null;
    var t = +d.t || horloge();
    if (!ses || d.i === 1 || (d.i && ses.i && d.i < ses.i)) debut(0, t);
    if (d.i) ses.i = +d.i;
    if (d.milieu) ses.milieu = String(d.milieu);
    var p = { lat: +d.lat, lon: +d.lon, v: Math.max(0, +d.speed || 0), t: t };
    var geo = isFinite(p.lat) && isFinite(p.lon);
    if (ses.der && !ses.trou && geo) {
      var dt = (p.t - ses.der.t) / 1000, h = hav(ses.der, p), v = (p.v + ses.der.v) / 2 / 3.6;
      ses.dist += (dt > 0 && dt <= 20) ? (v < 0.3 ? 0 : Math.min(v * dt, h + 15)) : (dt <= 0 ? 0 : h);
      var vm = maxFiltre(ses.buf, p); if (vm > ses.max) ses.max = vm;
    }
    if (geo) { if (ses.trou) { ses.buf = []; ses.trou = false; } ses.der = p; ses.buf.push(p); if (ses.buf.length > 45) ses.buf.shift(); }
    if (enPause) return null;
    // ce que l'appli affiche fait foi (mêmes filtres GPS) ; à défaut, notre propre calcul
    var domD = nombreTexte("phDist", "km"), domM = nombreTexte("phSpdMax", "km/h");
    var e = { t: t, v: p.v, max: (domM > 0 ? domM : ses.max), dist: (domD > 0 ? domD * 1000 : ses.dist), dur: dureeS(t), soc: socActuel() };
    var r = pas(ses.S, cfg, e, langue());
    if (!r || !cfg.on) return null;
    if (ses.milieu === "air") return null;                 // en vol, l'espace avion parle : on ne lui coupe pas la parole
    if (horloge() - t > PERIME_MS) return null;            // vieux point relu après coup
    emettre(r);
    return r;
  }
  function surPause(on) {
    enPause = !!on;
    if (ses) {
      var cur = sortieEnregistree(), P = ses.pauses, l = P[P.length - 1], n = horloge();
      if (cur && cur.pauses && cur.pauses.length && +cur.t0 > 0 && +cur.t0 <= ses.t0 + 2000 && ses.t0 - (+cur.t0) < 600000) { ses.t0 = +cur.t0; ses.pauses = cur.pauses; }
      else if (on) { if (!l || l[1]) P.push([n, 0]); }
      else if (l && !l[1]) l[1] = n;
      if (!on) ses.trou = true;
    }
    if (on) taire();
  }
  function surFin() { ses = null; enPause = false; taire(); }
  function surReprise(d) { try { debut(d && +d.t0 ? +d.t0 : 0, horloge()); } catch (e) {} }

  // ------------------------------------------------------------------ panneau de réglages
  var TXT = {
    fr: { titre: "Annonces vocales", fermer: "Fermer", on: "Activer les annonces", onS: "Pendant une sortie enregistrée, l'appli te dit ta vitesse, ta distance et ta durée.",
          quoi: "Quoi annoncer", vit: "Vitesse et vitesse max", dist: "Distance parcourue", duree: "Durée de la sortie", rec: "Nouveau record de vitesse",
          recS: "Dès que tu bats ta vitesse max de la sortie.", batt: "Batterie de l'e-foil", battS: "À 50, 30, 20 et 10 %, quand la batterie est connectée à l'appli (onglet Batterie).",
          rythme: "À quel rythme", r1: "1 min", r2: "2 min", r5: "5 min", rkm: "Chaque km", unite: "Unité de vitesse", kmh: "km/h", kn: "nœuds",
          essai: "Essayer la voix", essaiBip: "Essayer les bips", pasVoix: "La voix n'est pas disponible sur cet appareil.",
          pasVoixBip: "Tu peux garder des bips à la place : 1 bip à chaque annonce, 2 pour un record, 3 pour la batterie.",
          bips: "Bips à la place de la voix", rien: "Ni voix ni bips possibles sur cet appareil.", ditOk: "Tu devrais entendre : ", bipOk: "Tu devrais entendre un bip. Monte le volume si besoin.",
          note: "Pas d'annonce pendant une pause, et tout s'arrête à la fin de la sortie. En mode Air, c'est l'espace avion qui parle.",
          subOff: "Désactivées", subOn: "Activées", subMin: "toutes les {n} min", subKm: "à chaque kilomètre", subMuet: "voix indisponible sur cet appareil" },
    en: { titre: "Voice announcements", fermer: "Close", on: "Turn on announcements", onS: "During a recorded session, the app tells you your speed, distance and time.",
          quoi: "What to announce", vit: "Speed and top speed", dist: "Distance covered", duree: "Session time", rec: "New top speed",
          recS: "As soon as you beat your top speed of the session.", batt: "E-foil battery", battS: "At 50, 30, 20 and 10%, when the battery is connected to the app (Battery tab).",
          rythme: "How often", r1: "1 min", r2: "2 min", r5: "5 min", rkm: "Every km", unite: "Speed unit", kmh: "km/h", kn: "knots",
          essai: "Try the voice", essaiBip: "Try the beeps", pasVoix: "Voice is not available on this device.",
          pasVoixBip: "You can keep beeps instead: 1 beep for each announcement, 2 for a record, 3 for the battery.",
          bips: "Beeps instead of voice", rien: "Neither voice nor beeps are possible on this device.", ditOk: "You should hear: ", bipOk: "You should hear a beep. Turn the volume up if needed.",
          note: "No announcement while paused, and everything stops at the end of the session. In Air mode, the flight space does the talking.",
          subOff: "Off", subOn: "On", subMin: "every {n} min", subKm: "every kilometer", subMuet: "voice not available on this device" },
    es: { titre: "Anuncios de voz", fermer: "Cerrar", on: "Activar los anuncios", onS: "Durante una salida grabada, la app te dice tu velocidad, tu distancia y tu tiempo.",
          quoi: "Qué anunciar", vit: "Velocidad y velocidad máxima", dist: "Distancia recorrida", duree: "Duración de la salida", rec: "Nuevo récord de velocidad",
          recS: "En cuanto superas tu velocidad máxima de la salida.", batt: "Batería del e-foil", battS: "Al 50, 30, 20 y 10 %, cuando la batería está conectada a la app (pestaña Batería).",
          rythme: "Con qué ritmo", r1: "1 min", r2: "2 min", r5: "5 min", rkm: "Cada km", unite: "Unidad de velocidad", kmh: "km/h", kn: "nudos",
          essai: "Probar la voz", essaiBip: "Probar los pitidos", pasVoix: "La voz no está disponible en este dispositivo.",
          pasVoixBip: "Puedes dejar pitidos en su lugar: 1 pitido en cada anuncio, 2 para un récord, 3 para la batería.",
          bips: "Pitidos en lugar de la voz", rien: "Ni voz ni pitidos posibles en este dispositivo.", ditOk: "Deberías oír: ", bipOk: "Deberías oír un pitido. Sube el volumen si hace falta.",
          note: "Sin anuncios durante una pausa, y todo se detiene al final de la salida. En modo Aire, habla el espacio de vuelo.",
          subOff: "Desactivados", subOn: "Activados", subMin: "cada {n} min", subKm: "cada kilómetro", subMuet: "voz no disponible en este dispositivo" }
  };
  function tx(k) { var t = TXT[langue()] || TXT.fr; return t[k] != null ? t[k] : (TXT.fr[k] || ""); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var message = "";

  var CSS = ""
    + ".lfv-open{width:100%;margin:4px 0 4px}"
    + ".lfv-sheet{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9100;background:rgba(4,14,18,.62);display:flex;align-items:flex-end;justify-content:center}"
    + ".lfv-sheet[hidden]{display:none}"
    + ".lfv-c{box-sizing:border-box;width:100%;max-width:560px;max-height:88vh;overflow-y:auto;-webkit-overflow-scrolling:touch;border-radius:24px 24px 0 0;"
    + "padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));color:#fff;background:linear-gradient(165deg,#07222c 0%,#0b3d47 60%,#0f5a5a 100%);"
    + "box-shadow:0 -8px 40px rgba(0,0,0,.45);font-size:15px;line-height:1.35;text-align:left}"
    + ".lfv-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}"
    + ".lfv-h b{font-size:20px;font-weight:800;color:#fff}"
    + ".lfv-x{width:36px;height:36px;min-height:0;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:15px;box-shadow:none;cursor:pointer;flex:none}"
    + ".lfv-row{display:flex;align-items:center;gap:12px;padding:11px 0;margin:0;border-top:1px solid rgba(255,255,255,.12);font-weight:400;color:#fff;cursor:pointer}"
    + ".lfv-row>span:first-child{flex:1;min-width:0}"
    + ".lfv-row b{display:block;font-size:15px;font-weight:700;color:#fff}"
    + ".lfv-row small{display:block;font-size:12.5px;color:#a9d6d3;margin-top:2px;line-height:1.35}"
    + ".lfv-row.lfv-first{border-top:0}"
    + ".lfv-t{margin:14px 0 2px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#5ff0c8}"
    + ".lfv-tog{-webkit-appearance:none;appearance:none;width:50px;height:30px;min-height:0;margin:0;padding:0;border:0;border-radius:15px;background:rgba(255,255,255,.22);position:relative;flex:0 0 50px;cursor:pointer;transition:background .2s;box-shadow:none}"
    + ".lfv-tog:checked{background:#22cdbd}"
    + ".lfv-tog:after{content:\"\";position:absolute;left:4px;top:4px;width:22px;height:22px;border-radius:50%;background:#fff;transition:left .2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}"
    + ".lfv-tog:checked:after{left:24px}"
    + ".lfv-seg{display:flex;gap:6px;margin:8px 0 2px}"
    + ".lfv-seg button{flex:1;min-width:0;min-height:0;height:44px;padding:0 4px;border:1.5px solid rgba(255,255,255,.28);border-radius:13px;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:14.5px;font-weight:700;box-shadow:none;cursor:pointer}"
    + ".lfv-seg button[aria-pressed=\"true\"]{background:linear-gradient(135deg,#5ff0c8,#22cdbd);border-color:transparent;color:#06282a}"
    + ".lfv-off .lfv-dep{opacity:.45}"
    + ".lfv-warn{margin:0 0 10px;padding:11px 12px;border-radius:14px;background:rgba(255,196,87,.16);border:1px solid rgba(255,196,87,.5);color:#ffe2a8;font-size:14px}"
    + ".lfv-warn b{display:block;color:#ffd27a;font-weight:800;margin-bottom:2px}"
    + ".lfv-try{display:block;width:100%;min-height:0;height:52px;margin:16px 0 0;border:0;border-radius:16px;background:linear-gradient(135deg,#5ff0c8,#22cdbd);color:#06282a;font:inherit;font-size:16px;font-weight:800;box-shadow:none;cursor:pointer}"
    + ".lfv-try[disabled]{opacity:.45}"
    + ".lfv-msg{min-height:18px;margin:8px 2px 0;font-size:13px;color:#bfeee9}"
    + ".lfv-note{margin:8px 2px 0;font-size:12.5px;color:#9cc7c5}";

  function sousTitre() {
    if (!cfg.on) return tx("subOff");
    var s = tx("subOn") + " · " + (cfg.rythme === "km" ? tx("subKm") : tx("subMin").replace("{n}", cfg.rythme));
    if (moteur() === "aucun") s += " · " + (cfg.bips && bipsPossibles() ? tx("bips").toLowerCase() : tx("subMuet"));
    return s;
  }
  function ligne(k, titre, sous, premiere, dep) {
    return '<label class="lfv-row' + (premiere ? " lfv-first" : "") + (dep ? " lfv-dep" : "") + '"><span><b>' + esc(titre) + "</b>" + (sous ? "<small>" + esc(sous) + "</small>" : "") +
      '</span><input type="checkbox" class="lfv-tog" data-k="' + k + '"' + (cfg[k] ? " checked" : "") + "></label>";
  }
  function segment(k, opts) {
    var h = '<div class="lfv-seg lfv-dep" role="group">', i;
    for (i = 0; i < opts.length; i++) h += '<button type="button" data-k="' + k + '" data-v="' + opts[i][0] + '" aria-pressed="' + (cfg[k] === opts[i][0] ? "true" : "false") + '">' + esc(opts[i][1]) + "</button>";
    return h + "</div>";
  }
  function rendu() {
    try {
      var sub = D.getElementById("lfvSub"); if (sub) sub.textContent = sousTitre();
      var ot = D.getElementById("lfvOpenT"); if (ot) ot.textContent = tx("titre");
      var c = D.getElementById("lfvC"); if (!c) return;
      var m = moteur(), bp = bipsPossibles(), h = "";
      h += '<div class="lfv-h"><b>' + esc(tx("titre")) + '</b><button type="button" class="lfv-x" data-a="fermer" aria-label="' + esc(tx("fermer")) + '">✕</button></div>';
      if (m === "aucun") h += '<div class="lfv-warn" id="lfvWarn"><b>' + esc(tx("pasVoix")) + "</b>" + esc(bp ? tx("pasVoixBip") : tx("rien")) + "</div>";
      h += ligne("on", tx("on"), tx("onS"), true, false);
      if (m === "aucun" && bp) h += ligne("bips", tx("bips"), "", false, true);
      h += '<div class="lfv-t lfv-dep">' + esc(tx("quoi")) + "</div>";
      h += ligne("vit", tx("vit"), "", true, true) + ligne("dist", tx("dist"), "", false, true) + ligne("duree", tx("duree"), "", false, true) +
           ligne("rec", tx("rec"), tx("recS"), false, true) + ligne("batt", tx("batt"), tx("battS"), false, true);
      h += '<div class="lfv-t lfv-dep">' + esc(tx("rythme")) + "</div>" + segment("rythme", [["1", tx("r1")], ["2", tx("r2")], ["5", tx("r5")], ["km", tx("rkm")]]);
      h += '<div class="lfv-t lfv-dep">' + esc(tx("unite")) + "</div>" + segment("unite", [["kmh", tx("kmh")], ["kn", tx("kn")]]);
      h += '<button type="button" class="lfv-try" data-a="essai"' + (m === "aucun" && !bp ? " disabled" : "") + ">" + esc(m === "aucun" ? tx("essaiBip") : tx("essai")) + "</button>";
      h += '<div class="lfv-msg" id="lfvMsg" aria-live="polite">' + esc(message) + "</div>";
      h += '<div class="lfv-note">' + esc(tx("note")) + "</div>";
      c.className = "lfv-c" + (cfg.on ? "" : " lfv-off");
      c.innerHTML = h;
    } catch (e) {}
  }
  function ouvrir() { try { message = ""; var s = D.getElementById("lfvSheet"); if (s) { rendu(); s.hidden = false; } } catch (e) {} }
  function fermer() { try { var s = D.getElementById("lfvSheet"); if (s) s.hidden = true; } catch (e) {} }
  function regler(k, v) {
    var o = {}, i; for (i in cfg) if (cfg.hasOwnProperty(i)) o[i] = cfg[i];
    o[k] = v; cfg = reglagesPropres(o); reglagesEcrire(cfg);
    if (k === "on" && !cfg.on) taire();
    if (D) rendu();
  }
  // phrase d'essai : renvoie true si quelque chose a pu être lancé (voix ou bip)
  function essayer() {
    var l = langue(), p = phEssai(l, cfg.unite), ok = false;
    try { deverrouiller(); } catch (e) {}
    if (moteur() !== "aucun" || (G.LFVoix && typeof G.LFVoix._sortie === "function")) { ok = parler(p, l); message = ok ? tx("ditOk") + "« " + p + " »" : tx("pasVoix"); }
    else if (bipsPossibles()) { ok = bip(1); message = tx("pasVoix") + " " + (ok ? tx("bipOk") : ""); }
    else message = tx("pasVoix");
    try { if (D) { var el = D.getElementById("lfvMsg"); if (el) el.textContent = message; } } catch (e2) {}
    return ok;
  }
  function installerPanneau() {
    try {
      if (!D || !D.body) return false;
      if (!D.getElementById("lfvCss")) { var st = D.createElement("style"); st.id = "lfvCss"; st.textContent = CSS; (D.head || D.body).appendChild(st); }
      if (!D.getElementById("lfvOpen")) {
        var tab = D.getElementById("tab-tracking"); if (!tab) return false;
        var b = D.createElement("button"); b.type = "button"; b.id = "lfvOpen"; b.className = "uh-row lfv-open"; b.setAttribute("data-no-i18n", "");
        b.innerHTML = '<span class="uh-ri" style="background:#0b1114;color:#5ff0c8"><svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/></svg></span>' +
          '<span class="uh-rt"><b id="lfvOpenT"></b><small id="lfvSub"></small></span><span class="uh-ch">›</span>';
        var wt = D.getElementById("wtOpen"), opts = tab.querySelector(".tk-opts");
        if (wt && wt.parentNode && tab.contains(wt)) wt.parentNode.insertBefore(b, wt.nextSibling);   // juste sous « Ma montre »
        else if (opts) opts.insertBefore(b, opts.firstChild);
        else tab.appendChild(b);
        b.addEventListener("click", function () { try { deverrouiller(); } catch (e) {} ouvrir(); });
      }
      if (!D.getElementById("lfvSheet")) {
        var s = D.createElement("div"); s.id = "lfvSheet"; s.className = "lfv-sheet"; s.hidden = true; s.setAttribute("data-no-i18n", "");
        s.innerHTML = '<div class="lfv-c" id="lfvC" role="dialog" aria-modal="true"></div>';
        D.body.appendChild(s);
        s.addEventListener("click", function (ev) {
          try {
            var el = ev.target; if (el === s) { fermer(); return; }
            while (el && el !== s && !(el.getAttribute && (el.getAttribute("data-a") || el.getAttribute("data-v")))) el = el.parentNode;
            if (!el || el === s) return;
            var a = el.getAttribute("data-a");
            if (a === "fermer") fermer();
            else if (a === "essai") essayer();
            else if (el.getAttribute("data-v")) regler(el.getAttribute("data-k"), el.getAttribute("data-v"));
          } catch (e) {}
        });
        s.addEventListener("change", function (ev) {
          try {
            var el = ev.target; if (!el || !el.getAttribute || !el.getAttribute("data-k") || el.type !== "checkbox") return;
            var k = el.getAttribute("data-k"), v = !!el.checked;
            if (v && (k === "on" || k === "bips")) deverrouiller();
            regler(k, v);
          } catch (e) {}
        });
      }
      rendu();
      return true;
    } catch (e) { return false; }
  }

  // ------------------------------------------------------------------ branchement
  function brancher() {
    if (!D) return;
    try { D.addEventListener("lf-trk-pos", function (e) { try { surPosition(e && e.detail); } catch (x) {} }); } catch (e1) {}
    try { D.addEventListener("lf-trk-pause", function (e) { try { surPause(!!(e && e.detail && e.detail.on)); } catch (x) {} }); } catch (e2) {}
    try { D.addEventListener("lf-trk-stop", function () { try { surFin(); } catch (x) {} }); } catch (e3) {}
    try { D.addEventListener("lf-trk-resume", function (e) { try { surReprise(e && e.detail); } catch (x) {} }); } catch (e4) {}
    var pret = function () {
      try {
        if (!installerPanneau()) setTimeout(function () { try { installerPanneau(); } catch (x) {} }, 2500);
        // l'appui sur GO est un geste : on en profite pour autoriser le son (iPhone, navigateurs)
        var go = D.getElementById("phStart");
        if (go) go.addEventListener("click", function () { try { if (cfg.on) deverrouiller(); } catch (x) {} });
        if (G.LF_I18N && typeof G.LF_I18N.onChange === "function") G.LF_I18N.onChange(function () { try { rendu(); } catch (x) {} });
      } catch (e) {}
    };
    try { if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", pret); else pret(); } catch (e5) {}
  }

  G.LFVoix = {
    version: 1,
    /* simule une position de l'enregistrement : { lat, lon, speed (km/h), t (ms), i, milieu } ; renvoie l'annonce faite ou null */
    simuler: function (d) { try { return surPosition(d || {}); } catch (e) { return null; } },
    simulerPause: function (on) { try { surPause(!!on); } catch (e) {} },
    simulerFin: function () { try { surFin(); } catch (e) {} },
    essayer: function () { try { return essayer(); } catch (e) { return false; } },
    dire: function (txt) { try { return parler(String(txt || ""), langue()); } catch (e) { return false; } },
    taire: function () { try { taire(); } catch (e) {} },
    ouvrir: function () { try { installerPanneau(); ouvrir(); } catch (e) {} },
    moteur: function () { return moteur(); },                       // "natif", "web" ou "aucun"
    reglages: function (o) { if (o && typeof o === "object") { var k; for (k in o) if (o.hasOwnProperty(k)) regler(k, o[k]); } return reglagesPropres(cfg); },
    etat: function () { return { actif: !!ses, pause: enPause, moteur: moteur(), bips: bipsPossibles(), dernier: dernier, batterie: socActuel(),
      distance: ses ? ses.dist : 0, max: ses ? ses.max : 0, duree: ses ? dureeS(horloge()) : 0 }; },
    _now: null,        // tests : horloge de remplacement
    _sortie: null,     // tests : function(txt, langue) appelée à la place de la voix
    _core: { reglagesDefaut: reglagesDefaut, reglagesPropres: reglagesPropres, etatNeuf: etatNeuf, pas: pas, battSeuil: battSeuil,
             phVitesse: phVitesse, phMax: phMax, phDistance: phDistance, phDuree: phDuree, phRecord: phRecord, phBatterie: phBatterie,
             phEssai: phEssai, phPoint: phPoint, SEUILS_BATT: SEUILS_BATT }
  };

  try { brancher(); } catch (e) {}
})();
