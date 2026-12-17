/* Lite Foil — Records chronométrés (plus/records.js)

   Pour chaque sortie GPS : meilleure vitesse moyenne sur 2 s, 10 s, 100 m, 500 m, et meilleur temps
   sur un « 250 m aller-retour ». Les records personnels (de tous les temps et de l'année en cours)
   sont gardés par sport, sur le téléphone seulement (localStorage, clés « lf.rec. »).

   Le fichier s'installe tout seul, ne modifie rien d'existant et ne fait rien s'il est chargé deux fois.
   Il lit les sorties dans « lf_phone_sessions » (écrites par index.html) et écoute « lf-sess-saved ».

   API : window.LFRecords.compute(points, options)  → records d'une trace (logique pure, sans écran)
         window.LFRecords.get()                      → objet de tous les records
         window.LFRecords.pub()                      → records de l'année à publier dans le classement (ou null)
         window.LFRecords.recalcAll(fin)             → recalcule à partir de toutes les sorties enregistrées
         window.LFRecords.open()                     → ouvre le panneau « Mes records » */
(function () {
  "use strict";
  var root = (typeof window !== "undefined") ? window : (typeof globalThis !== "undefined" ? globalThis : this);
  if (root.LFRecords && root.LFRecords.__lfr) {
    if (typeof module !== "undefined" && module.exports) module.exports = root.LFRecords;
    return;
  }

  /* =====================================================================================
     1. LOGIQUE PURE (aucun accès à la page) : filtrage GPS et fenêtres glissantes
     ===================================================================================== */

  // Plafond de vraisemblance par sport, en km/h (clé = activityType de la sortie)
  var CAPS = {
    efoil: 65, wingfoil: 75, parawing: 70, windsurf: 100, pumpfoil: 45, kitesurf: 110, surffoil: 60, supdownwind: 45,
    surf: 60, bodyboard: 50, sup: 25, canoe: 35, deriveur: 60, jetski: 130, swim: 12,
    running: 45, marche: 20, rando: 20, trail: 40, velo: 110, ski: 160, snowboard: 130, skate: 80, longboard: 100,
    surfskate: 50, roller: 70, longueur: 45, perche: 45, voiture: 300, moto: 320, vehicule: 300,
    ulm: 350, parapente: 120
  };
  var CAP_DEFAUT = 150;
  // Accélération maximale crédible, en m/s² (6 par défaut ; plus pour les engins à moteur)
  var ACCS = { voiture: 12, moto: 14, vehicule: 12, ulm: 10, jetski: 9 };
  var ACC_DEFAUT = 6;
  var INDOOR = ["muscu", "crosstraining", "hiit", "fitness", "cardio", "yoga", "rameur", "velosalle", "tapis", "boxe"];

  var AR_DIST = 250;   // aller-retour : s'éloigner d'au moins 250 m du point de départ (à vol d'oiseau)…
  var AR_RAYON = 20;   // …puis revenir à moins de 20 m de ce point
  var AR_MAX_S = 600;  // au-delà de 10 minutes, ce n'est plus un aller-retour chronométré
  var CONTEXTE_S = 6;  // durée minimale sur laquelle on compare la vitesse GPS au chemin réellement parcouru

  var KEYS = ["v2s", "v10s", "v100m", "v500m", "ar250"];

  function capOf(sport) { return CAPS[sport] || CAP_DEFAUT; }
  function accOf(sport) { return ACCS[sport] || ACC_DEFAUT; }
  function r2(x) { return Math.round(x * 100) / 100; }

  // Nettoie la trace et la découpe en tronçons continus (aucun trou, aucun saut à l'intérieur d'un tronçon).
  // points : [{ lat, lon, speed (km/h), t (secondes), brk ou gap (vrai = reprise après une pause) }]
  function prepare(points, o) {
    o = o || {};
    var cap = (+o.capKmh > 0 ? +o.capKmh : capOf(o.sport)) / 3.6;
    var aMax = +o.accMax > 0 ? +o.accMax : accOf(o.sport);
    var st = { n: 0, kept: 0, cap: 0, acc: 0, jump: 0, gap: 0, dup: 0, src: "gps", medDt: 0 };
    var P = [], i, p, lat, lon, t, v, sorted = true;
    for (i = 0; i < (points ? points.length : 0); i++) {
      p = points[i]; if (!p) continue;
      lat = +p.lat; lon = +p.lon; t = +p.t; v = +p.speed / 3.6;
      if (!isFinite(lat) || !isFinite(lon) || !isFinite(t) || (lat === 0 && lon === 0) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
      if (!isFinite(v) || v < 0) v = 0;
      if (P.length && t < P[P.length - 1].t) sorted = false;
      P.push({ t: t, v: v, lat: lat, lon: lon, brk: !!(p.brk || p.gap), x: 0, y: 0 });
    }
    st.n = P.length;
    if (P.length < 2) return { segs: [], st: st };
    if (!sorted) P.sort(function (a, b) { return a.t - b.t; });

    // repère local en mètres (suffisant à l'échelle d'une sortie)
    var lat0 = P[0].lat, lon0 = P[0].lon, kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110540;
    for (i = 0; i < P.length; i++) { P[i].x = (P[i].lon - lon0) * kx; P[i].y = (P[i].lat - lat0) * ky; }

    // intervalle habituel entre deux points
    var dts = [], dt, d;
    for (i = 1; i < P.length; i++) { dt = P[i].t - P[i - 1].t; if (dt > 0) dts.push(dt); }
    if (!dts.length) return { segs: [], st: st };
    dts.sort(function (a, b) { return a - b; });
    var med = dts[Math.floor(dts.length / 2)]; st.medDt = med;
    var maxGap = +o.maxGap > 0 ? +o.maxGap : Math.max(3, 2.5 * med);

    // trace sans vitesse GPS (fichier GPX importé, par exemple) : vitesse déduite des positions
    var sumV = 0, sumD = 0;
    for (i = 1; i < P.length; i++) {
      dt = P[i].t - P[i - 1].t; if (dt <= 0 || dt > maxGap) continue;
      sumV += (P[i].v + P[i - 1].v) / 2 * dt; sumD += Math.sqrt(Math.pow(P[i].x - P[i - 1].x, 2) + Math.pow(P[i].y - P[i - 1].y, 2));
    }
    if (sumD > 50 && sumV < 0.3 * sumD) {
      st.src = "pos";
      var Q = [], k;
      for (i = 0; i < P.length; i++) { if (!Q.length || P[i].t > Q[Q.length - 1].t) Q.push(P[i]); }
      P = Q;
      var nv = [];
      for (i = 0; i < P.length; i++) {
        var a = i > 0 ? i - 1 : i, b = i < P.length - 1 ? i + 1 : i;
        if (a < i && (P[i].t - P[a].t > maxGap || P[i].brk)) a = i;
        if (b > i && (P[b].t - P[i].t > maxGap || P[b].brk)) b = i;
        d = 0; for (k = a; k < b; k++) d += Math.sqrt(Math.pow(P[k + 1].x - P[k].x, 2) + Math.pow(P[k + 1].y - P[k].y, 2));
        nv.push(b > a ? d / (P[b].t - P[a].t) : 0);
      }
      for (i = 0; i < P.length; i++) P[i].v = nv[i];
    }

    var segs = [], cur = null, last = null;
    function open(pt) { cur = { t: [pt.t], v: [pt.v], x: [pt.x], y: [pt.y], s: [0], p: [0] }; segs.push(cur); last = pt; }
    for (i = 0; i < P.length; i++) {
      p = P[i];
      if (p.v > cap) { st.cap++; continue; }                       // vitesse invraisemblable pour ce sport
      if (!last) { open(p); continue; }
      dt = p.t - last.t;
      if (dt <= 0) { st.dup++; continue; }                         // deux points à la même seconde
      if (p.brk || dt > maxGap) { st.gap++; open(p); continue; }   // pause ou trou de signal : on repart d'un nouveau tronçon
      // accélération impossible (dt borné : après un point écarté, le suivant doit revenir près du dernier bon point)
      if (Math.abs(p.v - last.v) > aMax * Math.min(Math.max(dt, 0.5), Math.max(1, med))) { st.acc++; continue; }
      d = Math.sqrt(Math.pow(p.x - last.x, 2) + Math.pow(p.y - last.y, 2));
      if (d > (Math.max(p.v, last.v) * 1.5 + 5) * Math.max(dt, 1) + 15) { st.jump++; open(p); continue; }   // saut de position
      cur.t.push(p.t); cur.v.push(p.v); cur.x.push(p.x); cur.y.push(p.y);
      cur.s.push(cur.s[cur.s.length - 1] + (p.v + last.v) / 2 * dt);   // distance d'après la vitesse GPS
      cur.p.push(cur.p[cur.p.length - 1] + d);                         // distance d'après les positions
      last = p;
    }
    var out = [];
    for (i = 0; i < segs.length; i++) if (segs[i].t.length >= 2) { out.push(segs[i]); st.kept += segs[i].t.length; }
    return { segs: out, st: st };
  }

  // distance (vitesse GPS intégrée) à l'instant tq, dans l'intervalle [k, k+1] du tronçon
  function sAt(g, k, tq) {
    if (k >= g.t.length - 1) return g.s[g.t.length - 1];
    var dt = g.t[k + 1] - g.t[k], tau = Math.min(Math.max(tq - g.t[k], 0), dt);
    return g.s[k] + g.v[k] * tau + (g.v[k + 1] - g.v[k]) * tau * tau / (2 * dt);
  }
  // instant où la distance « cible » est atteinte, dans l'intervalle [k, k+1]
  function tAtS(g, k, cible) {
    if (k >= g.t.length - 1) return g.t[g.t.length - 1];
    var dt = g.t[k + 1] - g.t[k], D = cible - g.s[k], a = (g.v[k + 1] - g.v[k]) / dt, tau;
    if (D <= 0) return g.t[k];
    if (Math.abs(a) < 1e-9) tau = g.v[k] > 1e-9 ? D / g.v[k] : dt;
    else { var disc = g.v[k] * g.v[k] + 2 * a * D; tau = disc <= 0 ? dt : (-g.v[k] + Math.sqrt(disc)) / a; }
    return g.t[k] + Math.min(Math.max(tau, 0), dt);
  }
  function idxOf(g, tq) {   // plus grand k tel que t[k] <= tq (recherche par moitiés)
    var lo = 0, hi = g.t.length - 1, m;
    while (lo < hi) { m = (lo + hi + 1) >> 1; if (g.t[m] <= tq) lo = m; else hi = m - 1; }
    return lo;
  }
  function pAtT(g, tq) {
    var k = idxOf(g, tq); if (k >= g.t.length - 1) return g.p[g.t.length - 1];
    return g.p[k] + (g.p[k + 1] - g.p[k]) * (tq - g.t[k]) / (g.t[k + 1] - g.t[k]);
  }
  // La vitesse annoncée par le GPS doit correspondre au chemin réellement parcouru (sur au moins 6 s autour de la fenêtre)
  function plausible(g, ta, tb, src) {
    if (src === "pos") return true;
    var t0 = g.t[0], t1 = g.t[g.t.length - 1];
    if (tb - ta < CONTEXTE_S) {
      var c = (ta + tb) / 2; ta = c - CONTEXTE_S / 2; tb = c + CONTEXTE_S / 2;
      if (ta < t0) { tb += t0 - ta; ta = t0; }
      if (tb > t1) { ta -= tb - t1; tb = t1; }
      if (ta < t0) ta = t0;
    }
    var du = tb - ta; if (!(du > 0)) return false;
    var sd = sAt(g, idxOf(g, tb), tb) - sAt(g, idxOf(g, ta), ta), pd = pAtT(g, tb) - pAtT(g, ta);
    return sd / du <= pd / du * 1.15 + 0.5;
  }

  // meilleure vitesse moyenne (m/s) sur une durée W, dans un tronçon
  function bestTime(g, W, src, best) {
    var n = g.t.length, i, j, te, ts, v;
    if (g.t[n - 1] - g.t[0] < W) return best;
    for (i = 0, j = 0; i < n; i++) {                 // fenêtres qui commencent sur un point
      te = g.t[i] + W; if (te > g.t[n - 1] + 1e-9) break;
      while (j < n - 2 && g.t[j + 1] < te) j++;
      v = (sAt(g, j, te) - g.s[i]) / W;
      if (v > best.v && plausible(g, g.t[i], te, src)) best = { v: v, t: g.t[i], d: W };
    }
    for (i = n - 1, j = n - 2; i > 0; i--) {         // fenêtres qui finissent sur un point
      ts = g.t[i] - W; if (ts < g.t[0] - 1e-9) break;
      while (j > 0 && g.t[j] > ts) j--;
      v = (g.s[i] - sAt(g, j, ts)) / W;
      if (v > best.v && plausible(g, ts, g.t[i], src)) best = { v: v, t: ts, d: W };
    }
    return best;
  }
  // meilleure vitesse moyenne (m/s) sur une distance D, dans un tronçon
  function bestDist(g, D, src, best) {
    var n = g.t.length, i, j, c, te, ts, el, v;
    if (g.s[n - 1] - g.s[0] < D) return best;
    for (i = 0, j = 0; i < n; i++) {
      c = g.s[i] + D; if (c > g.s[n - 1] + 1e-9) break;
      while (j < n - 2 && g.s[j + 1] < c) j++;
      te = tAtS(g, j, c); el = te - g.t[i]; if (!(el > 0)) continue;
      v = D / el;
      if (v > best.v && plausible(g, g.t[i], te, src)) best = { v: v, t: g.t[i], d: el };
    }
    for (i = n - 1, j = n - 2; i > 0; i--) {
      c = g.s[i] - D; if (c < g.s[0] - 1e-9) break;
      while (j > 0 && g.s[j] > c) j--;
      ts = tAtS(g, j, c); el = g.t[i] - ts; if (!(el > 0)) continue;
      v = D / el;
      if (v > best.v && plausible(g, ts, g.t[i], src)) best = { v: v, t: ts, d: el };
    }
    return best;
  }
  // 250 m aller-retour : depuis un point A, s'éloigner d'au moins 250 m (à vol d'oiseau), puis revenir à moins de 20 m de A.
  // Meilleur temps (s) entre le départ de A et le retour. Tout le parcours doit tenir dans un tronçon continu.
  function bestAR(g, cap, src, best) {
    var n = g.t.length, pas = Math.max(1, Math.ceil(n / 20000)), i, j, d, dp, el, loin, f, tf, sd, dx, dy, L2 = AR_DIST * AR_DIST, R2 = AR_RAYON * AR_RAYON;
    if (g.p[n - 1] < 2 * (AR_DIST - AR_RAYON)) return best;
    for (i = 0; i < n - 2; i += pas) {
      loin = false; dp = 0;
      for (j = i + 1; j < n; j++) {
        el = g.t[j] - g.t[i];
        if (el > AR_MAX_S || (best.s > 0 && g.t[j - 1] - g.t[i] >= best.s)) break;
        dx = g.x[j] - g.x[i]; dy = g.y[j] - g.y[i]; d = dx * dx + dy * dy;   // distances au carré tant qu'on cherche
        if (!loin) { if (d >= L2) loin = true; }
        else if (d <= R2) {
          d = Math.sqrt(d); dp = Math.sqrt(dp);
          f = dp > d ? Math.min(Math.max((dp - AR_RAYON) / (dp - d), 0), 1) : 1;   // instant où l'on rentre dans le cercle
          tf = g.t[j - 1] + f * (g.t[j] - g.t[j - 1]); el = tf - g.t[i];
          sd = sAt(g, j - 1, tf) - g.s[i];
          if (el > 0 && (best.s === 0 || el < best.s) && 2 * (AR_DIST - AR_RAYON) / el <= cap
              && (src === "pos" || sd >= 0.8 * 2 * (AR_DIST - AR_RAYON))) best = { s: el, t: g.t[i], m: sd };
          break;
        }
        dp = d;
      }
    }
    return best;
  }

  // Records d'une trace. Vitesses en km/h, temps en secondes ; null quand la sortie ne permet pas de mesurer.
  function compute(points, o) {
    o = o || {};
    var R = { v2s: null, v10s: null, v100m: null, v500m: null, ar250: null, at: {}, stats: null };
    try {
      var pr = prepare(points, o), S = pr.segs, st = pr.st, src = st.src, cap = (+o.capKmh > 0 ? +o.capKmh : capOf(o.sport)) / 3.6;
      var b2 = { v: 0 }, b10 = { v: 0 }, b100 = { v: 0 }, b500 = { v: 0 }, bar = { s: 0 }, i;
      for (i = 0; i < S.length; i++) {
        if (st.medDt <= 2 && src !== "pos") b2 = bestTime(S[i], 2, src, b2);   // trace trop clairsemée : pas de record sur 2 s
        if (st.medDt <= 5) b10 = bestTime(S[i], 10, src, b10);
        b100 = bestDist(S[i], 100, src, b100);
        b500 = bestDist(S[i], 500, src, b500);
        if (o.ar !== false) bar = bestAR(S[i], cap, src, bar);
      }
      if (b2.v > 0) { R.v2s = r2(b2.v * 3.6); R.at.v2s = r2(b2.t); }
      if (b10.v > 0) { R.v10s = r2(b10.v * 3.6); R.at.v10s = r2(b10.t); }
      if (b100.v > 0) { R.v100m = r2(b100.v * 3.6); R.at.v100m = r2(b100.t); }
      if (b500.v > 0) { R.v500m = r2(b500.v * 3.6); R.at.v500m = r2(b500.t); }
      if (bar.s > 0) { R.ar250 = r2(bar.s); R.at.ar250 = r2(bar.t); }
      R.stats = { points: st.n, gardes: st.kept, troncons: S.length, plafond: st.cap, acceleration: st.acc, sauts: st.jump, trous: st.gap, doublons: st.dup, source: src, pasMedian: st.medDt };
    } catch (e) { R.erreur = String(e && e.message || e); }
    return R;
  }

  // true si « a » est meilleur que « b » pour la mesure k (temps : le plus petit ; vitesse : la plus grande)
  function mieux(k, a, b) { if (!(a > 0)) return false; if (!(b > 0)) return true; return k === "ar250" ? a < b - 0.005 : a > b + 0.005; }

  // Range le résultat d'une sortie dans la base ; renvoie la liste des records battus
  function ranger(db, ses, res) {
    var battus = [];
    if (!db.sp) db.sp = {};
    var sk = ses.sport || "other", an = String(ses.an || ""), S = db.sp[sk];
    if (!S) S = db.sp[sk] = { lab: ses.lab || sk, mi: ses.mi || "", all: {}, y: {} };
    if (ses.lab) S.lab = ses.lab; if (ses.mi) S.mi = ses.mi;
    if (!S.all) S.all = {}; if (!S.y) S.y = {};
    if (an && !S.y[an]) S.y[an] = {};
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i], v = res[k]; if (!(v > 0)) continue;
      var e = { v: v, d: ses.date || "", id: ses.id || "" }, oa = S.all[k], oy = an ? S.y[an][k] : null, quoi = "";
      if (an && mieux(k, v, oy && oy.v)) { S.y[an][k] = e; quoi = "an"; }
      if (mieux(k, v, oa && oa.v)) { S.all[k] = e; quoi = "tout"; }
      if (quoi) battus.push({ k: k, v: v, avant: quoi === "tout" ? (oa ? oa.v : 0) : (oy ? oy.v : 0), quoi: quoi, premier: quoi === "tout" ? !oa : !oy, sport: sk, lab: S.lab, mi: S.mi });
    }
    return battus;
  }

  /* ---------- classement entre membres (logique pure) ----------
     Objet publié par membre : { y: "2026", sp: { efoil: { v10: 41.6, v500: 37.9, ar: 46.8 } } }
     v10 et v500 en km/h, ar (250 m aller-retour) en secondes. Les données des autres membres ne sont jamais crues sur parole. */
  var PUB_MAX = 6, RANK_MAX = 50;
  var MES = ["v10", "v500", "ar"];
  var MES_CLE = { v10: "v10s", v500: "v500m", ar: "ar250" };
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function cleOk(k) { return typeof k === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(k) && k !== "__proto__"; }
  function capSur(sport) { return own(CAPS, sport) ? CAPS[sport] : CAP_DEFAUT; }
  function r1(x) { return Math.round(x * 10) / 10; }
  // valeur vraisemblable pour ce sport ? (nombre fini, positif, sous le plafond ; aller-retour : pas plus vite que le plafond)
  function valOk(sport, m, v) {
    if (typeof v !== "number" || !isFinite(v) || !(v > 0)) return false;
    if (m === "ar") return v <= AR_MAX_S && 2 * (AR_DIST - AR_RAYON) / v * 3.6 <= capSur(sport);
    return v <= capSur(sport);
  }
  // records de l'année « an » à publier, à partir de la base locale ; null s'il n'y a rien
  function pubDe(db, an) {
    an = String(an || "");
    if (!db || !db.sp || !an) return null;
    var L = [], sk, S, Y, o, n, i, m, e, v;
    for (sk in db.sp) if (own(db.sp, sk) && cleOk(sk)) {
      S = db.sp[sk]; Y = S && S.y && own(S.y, an) ? S.y[an] : null; if (!Y) continue;
      o = {}; n = 0;
      for (i = 0; i < MES.length; i++) {
        m = MES[i]; e = Y[MES_CLE[m]]; if (!e || !valOk(sk, m, e.v)) continue;
        v = r1(e.v);
        if (!valOk(sk, m, v)) { if (m !== "ar") continue; v = Math.ceil(e.v * 10) / 10; if (!valOk(sk, m, v)) continue; }   // l'arrondi ne doit pas faire sortir du plafond
        o[m] = v; n++;
      }
      if (n) L.push({ k: sk, o: o });
    }
    if (!L.length) return null;
    L.sort(function (a, b) { return (b.o.v10 || 0) - (a.o.v10 || 0) || (b.o.v500 || 0) - (a.o.v500 || 0) || (a.k < b.k ? -1 : 1); });
    var sp = {};
    for (i = 0; i < L.length && i < PUB_MAX; i++) sp[L[i].k] = L[i].o;
    return { y: an, sp: sp };
  }
  // valeur d'un membre pour un sport et une mesure, ou null (mauvaise année, valeur absente ou invraisemblable)
  function valDe(rec, sport, m, an) {
    if (!rec || typeof rec !== "object" || String(rec.y) !== String(an) || !rec.sp || typeof rec.sp !== "object" || !own(rec.sp, sport)) return null;
    var o = rec.sp[sport]; if (!o || typeof o !== "object" || !own(o, m)) return null;
    return valOk(sport, m, o[m]) ? o[m] : null;
  }
  // sports présents dans le classement de l'année (les plus pratiqués d'abord)
  function sportsDe(rows, an) {
    var N = {}, L = [], i, j, k, r, K, vus = {}, id;
    for (i = 0; i < (rows ? rows.length : 0); i++) {
      r = rows[i]; if (!r || typeof r !== "object" || !r.rec || typeof r.rec !== "object" || String(r.rec.y) !== String(an) || !r.rec.sp || typeof r.rec.sp !== "object") continue;
      id = String(r.uid == null ? "" : r.uid); if (id) { if (vus["u" + id]) continue; vus["u" + id] = 1; }
      K = Object.keys(r.rec.sp).slice(0, 2 * PUB_MAX);
      for (j = 0; j < K.length; j++) {
        k = K[j]; if (!cleOk(k)) continue;
        if (valDe(r.rec, k, "v10", an) === null && valDe(r.rec, k, "v500", an) === null && valDe(r.rec, k, "ar", an) === null) continue;
        if (!own(N, k)) { N[k] = 0; L.push(k); }
        N[k]++;
      }
    }
    L.sort(function (a, b) { return N[b] - N[a] || (a < b ? -1 : 1); });
    return L;
  }
  // classement d'un sport pour une mesure. rows : [{ uid, me, name, rec }]
  // → { top : les « max » premiers, moi : la ligne du membre s'il est au-delà (sinon null), n : nombre de classés }
  function classer(rows, sport, m, an, max) {
    var L = [], vus = {}, i, r, v, id, moi = null;
    max = max > 0 ? max : RANK_MAX;
    for (i = 0; i < (rows ? rows.length : 0); i++) {
      r = rows[i]; if (!r || typeof r !== "object") continue;
      id = String(r.uid == null ? "" : r.uid); if (id) { if (vus["u" + id]) continue; vus["u" + id] = 1; }
      v = valDe(r.rec, sport, m, an); if (v === null) continue;
      L.push({ uid: id, me: r.me === true, name: typeof r.name === "string" ? r.name : "", v: v, rang: 0 });
    }
    L.sort(function (a, b) { return (m === "ar" ? a.v - b.v : b.v - a.v) || (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0); });
    for (i = 0; i < L.length; i++) {
      L[i].rang = (i > 0 && L[i].v === L[i - 1].v) ? L[i - 1].rang : i + 1;   // à égalité, même rang
      if (L[i].me && i >= max && !moi) moi = L[i];
    }
    return { top: L.slice(0, max), moi: moi, n: L.length };
  }

  var API = {
    __lfr: 1,
    compute: compute,
    get: function () { return { v: 1, sports: {} }; },
    pub: function () { return null; },
    recalcAll: function (fin) { if (typeof fin === "function") fin(0); },
    open: function () {},
    _core: { prepare: prepare, ranger: ranger, mieux: mieux, capOf: capOf, accOf: accOf, CAPS: CAPS, KEYS: KEYS,
      pubDe: pubDe, valOk: valOk, valDe: valDe, sportsDe: sportsDe, classer: classer }
  };
  root.LFRecords = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (typeof document === "undefined" || typeof window === "undefined") return;   // hors de la page (tests) : on s'arrête là

  /* =====================================================================================
     2. DANS L'APPLI : mémoire des records, écoute des sorties, panneau « Mes records » et classement
     ===================================================================================== */
  try {
    var K_DB = "lf.rec.data", K_SES = "lf_phone_sessions";
    var KN = 1.852;

    // ---------- textes (le panneau porte data-no-i18n : il se traduit lui-même) ----------
    var TX = {
      fr: { titre: "Mes records", sous: "Tes meilleures vitesses chronométrées au GPS", v2s: "2 secondes", v10s: "10 secondes", v100m: "100 mètres", v500m: "500 mètres", ar250: "250 m aller-retour",
        rec: "Record", an: "Année", kn: "nds", vide: "Pas encore de record ici. Enregistre une sortie avec le GPS : tes meilleures vitesses s'afficheront toutes seules.",
        recalc: "Recalculer avec toutes mes sorties", calcul: "Calcul en cours…", fait: "C'est à jour : {n} sorties analysées.", fait1: "C'est à jour : 1 sortie analysée.", fait0: "Aucune sortie avec tracé GPS à analyser.",
        raz: "Tout effacer", razQ: "Effacer tous tes records ? Tu pourras les recalculer à partir des sorties encore sur ce téléphone.",
        note: "Vitesses moyennes mesurées par le GPS. Les points douteux (saut de position, accélération impossible, trou de signal) sont écartés. Aller-retour : tu t'éloignes d'au moins 250 m de ton point de départ, puis tu y reviens à moins de 20 m.",
        bravo: "Record battu !", bravoAn: "Record de l'année !", premier: "Tes premiers records sont enregistrés", avant: "avant", voir: "Voir mes records", fermer: "Fermer", sur: "sur",
        carteS: "2 s, 10 s, 100 m, 500 m et aller-retour",
        ongRec: "Mes records", ongClass: "Classement", sousC: "Les meilleurs de l'année {an}, entre membres", membre: "Membre", toi: "toi",
        connecte: "Connecte-toi pour apparaître dans le classement.", bientot: "Le classement arrive avec la prochaine mise à jour de l'appli.",
        personne: "Personne n'a encore de record cette année dans ce sport. Sois le premier.",
        noteC: "Records de l'année, mesurés par le GPS de chaque membre. Les valeurs invraisemblables sont écartées." },
      en: { titre: "My records", sous: "Your best GPS-timed speeds", v2s: "2 seconds", v10s: "10 seconds", v100m: "100 metres", v500m: "500 metres", ar250: "250 m out and back",
        rec: "Record", an: "Year", kn: "kn", vide: "No record here yet. Record a session with GPS and your best speeds will show up by themselves.",
        recalc: "Recalculate from all my sessions", calcul: "Calculating…", fait: "Up to date: {n} sessions analysed.", fait1: "Up to date: 1 session analysed.", fait0: "No session with a GPS track to analyse.",
        raz: "Clear all", razQ: "Clear all your records? You can recalculate them from the sessions still on this phone.",
        note: "Average speeds measured by GPS. Doubtful points (position jump, impossible acceleration, signal gap) are left out. Out and back: you go at least 250 m away from your starting point, then come back within 20 m of it.",
        bravo: "New record!", bravoAn: "Best of the year!", premier: "Your first records are saved", avant: "before", voir: "See my records", fermer: "Close", sur: "over",
        carteS: "2 s, 10 s, 100 m, 500 m and out and back",
        ongRec: "My records", ongClass: "Leaderboard", sousC: "The best of {an}, among members", membre: "Member", toi: "you",
        connecte: "Sign in to appear in the leaderboard.", bientot: "The leaderboard is coming with the next app update.",
        personne: "Nobody has a record in this sport yet this year. Be the first.",
        noteC: "This year's records, measured by each member's GPS. Implausible values are left out." },
      es: { titre: "Mis récords", sous: "Tus mejores velocidades cronometradas por GPS", v2s: "2 segundos", v10s: "10 segundos", v100m: "100 metros", v500m: "500 metros", ar250: "250 m ida y vuelta",
        rec: "Récord", an: "Año", kn: "kn", vide: "Todavía no hay récords aquí. Graba una salida con el GPS y tus mejores velocidades aparecerán solas.",
        recalc: "Recalcular con todas mis salidas", calcul: "Calculando…", fait: "Al día: {n} salidas analizadas.", fait1: "Al día: 1 salida analizada.", fait0: "Ninguna salida con trazado GPS para analizar.",
        raz: "Borrar todo", razQ: "¿Borrar todos tus récords? Podrás recalcularlos con las salidas que sigan en este teléfono.",
        note: "Velocidades medias medidas por el GPS. Los puntos dudosos (salto de posición, aceleración imposible, corte de señal) se descartan. Ida y vuelta: te alejas al menos 250 m de tu punto de salida y vuelves a menos de 20 m.",
        bravo: "¡Récord batido!", bravoAn: "¡Récord del año!", premier: "Tus primeros récords están guardados", avant: "antes", voir: "Ver mis récords", fermer: "Cerrar", sur: "en",
        carteS: "2 s, 10 s, 100 m, 500 m e ida y vuelta",
        ongRec: "Mis récords", ongClass: "Clasificación", sousC: "Los mejores de {an}, entre miembros", membre: "Miembro", toi: "tú",
        connecte: "Inicia sesión para aparecer en la clasificación.", bientot: "La clasificación llega con la próxima actualización de la app.",
        personne: "Nadie tiene todavía un récord este año en este deporte. Sé el primero.",
        noteC: "Récords del año, medidos por el GPS de cada miembro. Los valores inverosímiles se descartan." }
    };
    var langue = function () {
      var l = "fr";
      try { l = (window.LF_I18N && window.LF_I18N.lang) || localStorage.getItem("lf-lang") || "fr"; } catch (e) {}
      l = String(l).slice(0, 2); return TX[l] ? l : "fr";
    };
    var tx = function (k) { var T = TX[langue()] || TX.fr; return T[k] != null ? T[k] : (TX.fr[k] || k); };
    var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
    var num = function (x, d) { var s = (+x).toFixed(d == null ? 1 : d); return langue() === "en" ? s : s.replace(".", ","); };
    var fmtTemps = function (s) { s = +s || 0; var m = Math.floor(s / 60), r = s - m * 60; return m ? m + ":" + (r < 10 ? "0" : "") + num(r, 1) : num(r, 1) + " s"; };
    var fmtDate = function (iso) { try { var d = new Date(iso); if (isNaN(d.getTime())) return ""; var j = d.getDate(), m = d.getMonth() + 1; return (j < 10 ? "0" : "") + j + "/" + (m < 10 ? "0" : "") + m + "/" + d.getFullYear(); } catch (e) { return ""; } };
    // valeur lisible d'un record : « 38,2 km/h » (et les nœuds pour les sports d'eau) ou un temps
    var fmtVal = function (k, v, mer) { if (k === "ar250") return fmtTemps(v); return num(v, 1) + " km/h" + (mer ? " · " + num(v / KN, 1) + " " + tx("kn") : ""); };

    // ---------- mémoire ----------
    var lire = function () { var d = null; try { d = JSON.parse(localStorage.getItem(K_DB) || "null"); } catch (e) {} if (!d || typeof d !== "object") d = {}; if (!d.sp) d.sp = {}; if (!d.done) d.done = {}; d.v = 1; return d; };
    var ecrire = function (d) { try { localStorage.setItem(K_DB, JSON.stringify(d)); return true; } catch (e) { return false; } };
    var sorties = function () { try { var a = JSON.parse(localStorage.getItem(K_SES) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
    var anneeDe = function (iso) { var d = new Date(iso || 0); return isNaN(d.getTime()) ? "" : String(d.getFullYear()); };
    var mesurable = function (a) { return !!(a && a.id != null && a.points && a.points.length >= 5 && !a.indoor && !a.notrack && INDOOR.indexOf(a.activityType) < 0); };
    var ficheDe = function (a) { return { id: String(a.id), sport: String(a.activityType || "other"), lab: String(a.categoryName || a.activityType || "Sortie").slice(0, 40), mi: String(a.milieu || ""), date: String(a.startedAt || ""), an: anneeDe(a.startedAt) }; };

    // ---------- points reçus en direct (heure à la milliseconde, pauses connues) ----------
    var direct = { pts: [], i: 0, coupe: false, fin: 0 };
    document.addEventListener("lf-trk-pos", function (e) {
      try {
        var p = e.detail; if (!p) return;
        if (direct.fin || (+p.i || 0) <= 1 || (+p.i || 0) < direct.i) { direct.pts = []; direct.fin = 0; direct.coupe = false; }
        direct.i = +p.i || 0;
        direct.pts.push({ lat: p.lat, lon: p.lon, speed: p.speed, t: (+p.t || 0) / 1000, brk: direct.coupe });
        direct.coupe = false;
        if (direct.pts.length > 60000) direct.pts.splice(0, 10000);
        var b = document.getElementById("lfrOpenTrk"); if (b && !b.hidden) b.hidden = true;   // pendant la sortie, le tableau de bord reste seul
      } catch (x) {}
    });
    document.addEventListener("lf-trk-pause", function () { direct.coupe = true; });
    document.addEventListener("lf-trk-resume", function () { direct.coupe = true; });
    document.addEventListener("lf-trk-stop", function () { direct.fin = Date.now(); try { var b = document.getElementById("lfrOpenTrk"); if (b) b.hidden = false; } catch (x) {} });
    // la trace en direct sert seulement si elle correspond bien à la sortie qui vient d'être enregistrée
    var pointsDe = function (a) {
      try {
        var n = a.points.length, m = direct.pts.length;
        if (a.source === "phone" && !a.device && /^phone-/.test(String(a.id)) && direct.fin && Date.now() - direct.fin < 120000 && m >= 5 && m >= n * 0.95 && m <= n * 1.05) return direct.pts;
      } catch (e) {}
      return a.points;
    };

    // ---------- analyse des sorties ----------
    var occupe = false;
    // file : analyse les sorties une par une sans bloquer l'écran
    var traiter = function (liste, db, annoncer, fin, suivi) {
      var i = 0, tous = [], faites = 0;
      var pas = function () {
        try {
          if (i >= liste.length) { ecrire(db); occupe = false; publier(); if (annoncer && tous.length) feliciter(tous); peindre(); if (fin) fin(faites); return; }
          var a = liste[i++];
          if (mesurable(a)) {
            var f = ficheDe(a), res = compute(annoncer ? pointsDe(a) : a.points, { sport: f.sport });
            var b = ranger(db, f, res); faites++;
            if (annoncer && i === 1) tous = b;   // on ne félicite que pour la sortie la plus récente
          }
          if (a && a.id != null) db.done[String(a.id)] = 1;
          if (suivi) suivi(i, liste.length);
        } catch (e) {}
        setTimeout(pas, 15);
      };
      occupe = true; pas();
    };
    // sorties pas encore analysées (la plus récente d'abord)
    var nouvelles = function (annoncer) {
      if (occupe) return;
      var S = sorties(), db = lire(), premiereFois = !localStorage.getItem(K_DB), ids = {}, L = [], k;
      for (k = 0; k < S.length; k++) { if (S[k] && S[k].id != null) { ids[String(S[k].id)] = 1; if (!db.done[String(S[k].id)]) L.push(S[k]); } }
      for (k in db.done) if (db.done.hasOwnProperty(k) && !ids[k]) delete db.done[k];   // sorties qui ne sont plus sur le téléphone
      if (!L.length) { if (premiereFois) ecrire(db); return; }
      traiter(L, db, annoncer && !premiereFois, null, null);
    };
    // tout recalculer : les records des sorties encore présentes sont refaits ; ceux de sorties disparues sont gardés
    var recalcAll = function (fin, suivi) {
      if (occupe) { if (typeof fin === "function") fin(-1); return; }
      var S = sorties(), db = lire(), ids = {}, k, sk, an, m;
      for (k = 0; k < S.length; k++) if (S[k] && S[k].id != null) ids[String(S[k].id)] = 1;
      var purge = function (o) { for (m in o) if (o.hasOwnProperty(m) && (!o[m] || !o[m].id || ids[o[m].id])) delete o[m]; };
      for (sk in db.sp) if (db.sp.hasOwnProperty(sk)) { purge(db.sp[sk].all || {}); for (an in (db.sp[sk].y || {})) if (db.sp[sk].y.hasOwnProperty(an)) purge(db.sp[sk].y[an]); }
      db.done = {};
      traiter(S, db, false, function (n) {
        try {   // un record « de tous les temps » peut avoir été purgé alors qu'une année ancienne en garde un : on le reprend
          var d2 = lire(), s2, y2, k2, e2;
          for (s2 in d2.sp) if (d2.sp.hasOwnProperty(s2)) for (y2 in (d2.sp[s2].y || {})) if (d2.sp[s2].y.hasOwnProperty(y2)) for (k2 in d2.sp[s2].y[y2]) if (d2.sp[s2].y[y2].hasOwnProperty(k2)) {
            e2 = d2.sp[s2].y[y2][k2]; if (e2 && mieux(k2, e2.v, d2.sp[s2].all[k2] && d2.sp[s2].all[k2].v)) d2.sp[s2].all[k2] = e2; }
          ecrire(d2); peindre();
        } catch (e) {}
        if (typeof fin === "function") fin(n);
      }, suivi);
    };
    // records de l'année à publier dans le classement de la communauté (c'est la page qui les envoie), ou null
    var pub = function () { try { return pubDe(lire(), String(new Date().getFullYear())); } catch (e) { return null; } };
    // les records ont changé : la page republie les statistiques du membre, records compris
    var publier = function () { try { if (typeof window.__lfPubStats === "function") window.__lfPubStats(); } catch (e) {} };
    // objet de tous les records (rien n'est envoyé d'ici)
    var get = function () {
      var db = lire(), out = { v: 1, annee: String(new Date().getFullYear()), unites: { vitesse: "km/h", ar250: "s" }, sports: {} }, sk, k, S, o;
      for (sk in db.sp) if (db.sp.hasOwnProperty(sk)) {
        S = db.sp[sk]; o = { nom: S.lab || sk, milieu: S.mi || "", toujours: {}, annee: {} };
        for (k in (S.all || {})) if (S.all.hasOwnProperty(k) && S.all[k]) o.toujours[k] = { valeur: S.all[k].v, date: S.all[k].d, sortie: S.all[k].id };
        var Y = (S.y || {})[out.annee] || {};
        for (k in Y) if (Y.hasOwnProperty(k) && Y[k]) o.annee[k] = { valeur: Y[k].v, date: Y[k].d, sortie: Y[k].id };
        if (Object.keys(o.toujours).length) out.sports[sk] = o;
      }
      return out;
    };

    // ---------- habillage ----------
    var css = function () {
      if (document.getElementById("lfrCss")) return;
      var st = document.createElement("style"); st.id = "lfrCss";
      st.textContent = ""
        + ".lfr-open{display:flex;align-items:center;gap:12px;width:100%;margin:12px 0 0;border:0;cursor:pointer;font:inherit;text-align:left;color:#fff;border-radius:20px;padding:13px 15px;min-height:0;"
        + "background:linear-gradient(120deg,#06181d 0%,#0b3138 55%,#0f5a5c 100%);box-shadow:0 10px 24px rgba(6,40,46,.22)}"
        + ".lfr-open[hidden]{display:none}"
        + "#tab-tracking>.lfr-open{order:2;margin:0 0 14px}"
        + ".lfr-open .lfr-ic{width:44px;height:44px;border-radius:14px;background:rgba(90,205,209,.18);display:flex;align-items:center;justify-content:center;font-size:23px;flex:none}"
        + ".lfr-open .lfr-tx{flex:1;min-width:0}.lfr-open b{display:block;font-size:16px;font-weight:800}.lfr-open small{display:block;font-size:12.5px;opacity:.82;margin-top:2px}"
        + ".lfr-open .lfr-go{font-size:24px;opacity:.8}"
        + "#lfrPanel{position:fixed;top:0;left:0;right:0;bottom:0;z-index:10990;background:rgba(4,14,18,.62);display:flex;align-items:flex-end;justify-content:center}"
        + ".lfr-box{width:100%;max-width:560px;max-height:92%;overflow:auto;-webkit-overflow-scrolling:touch;color:#fff;border-radius:26px 26px 0 0;"
        + "padding:18px 16px calc(var(--lf-sab,0px) + 18px);background:linear-gradient(165deg,#07222c 0%,#0b3d47 60%,#0f5a5c 100%);box-shadow:0 -18px 40px rgba(4,14,18,.5)}"
        + ".lfr-head{display:flex;align-items:flex-start;gap:10px}.lfr-head div{flex:1;min-width:0}"
        + ".lfr-head b{display:block;font-size:22px;font-weight:800;line-height:1.15}.lfr-head small{display:block;font-size:13px;opacity:.78;margin-top:3px}"
        + ".lfr-x{flex:none;width:38px;height:38px;min-height:0;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:17px;cursor:pointer;box-shadow:none;padding:0}"
        + ".lfr-chips{display:flex;gap:8px;overflow-x:auto;margin:14px -4px 4px;padding:2px 4px}"
        + ".lfr-chip{flex:none;min-height:0;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#fff;border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;box-shadow:none}"
        + ".lfr-chip.lfr-on{background:#5acdd1;border-color:#5acdd1;color:#06222a}"
        + ".lfr-tab{width:100%;border-collapse:collapse;margin-top:10px}"
        + ".lfr-tab th{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.7;text-align:left;padding:6px 6px 8px}"
        + ".lfr-tab td{padding:11px 6px;border-top:1px solid rgba(255,255,255,.12);vertical-align:top}"
        + ".lfr-tab td:first-child{font-weight:700;font-size:14.5px;width:30%}"
        + ".lfr-v{display:block;font-size:17px;font-weight:800;color:#7fe7e4;font-variant-numeric:tabular-nums;white-space:nowrap}"
        + ".lfr-s{display:block;font-size:12px;opacity:.72;margin-top:1px;white-space:nowrap}"
        + ".lfr-vide{margin:16px 0 4px;padding:16px;border-radius:16px;background:rgba(255,255,255,.08);font-size:14.5px;line-height:1.45}"
        + ".lfr-note{font-size:12.5px;line-height:1.45;opacity:.72;margin:14px 2px 0}"
        + ".lfr-msg{min-height:18px;font-size:13.5px;margin:12px 2px 0;color:#7fe7e4}"
        + ".lfr-btn{display:block;width:100%;min-height:0;margin-top:10px;border:0;border-radius:16px;padding:14px;font:inherit;font-weight:800;font-size:15.5px;cursor:pointer;color:#06222a;background:linear-gradient(120deg,#5acdd1,#17b9b0);box-shadow:none}"
        + ".lfr-btn[disabled]{opacity:.55}"
        + ".lfr-raz{display:block;width:100%;min-height:0;margin-top:4px;border:0;background:none;color:#fff;opacity:.6;font:inherit;font-size:13px;padding:10px;cursor:pointer;box-shadow:none}"
        + ".lfr-ongs{display:flex;gap:4px;margin:14px 0 0;padding:4px;border-radius:15px;background:rgba(255,255,255,.1)}"
        + ".lfr-ong{flex:1;min-width:0;min-height:0;border:0;border-radius:11px;padding:10px 6px;font:inherit;font-size:14.5px;font-weight:800;color:#fff;background:none;cursor:pointer;box-shadow:none}"
        + ".lfr-ong.lfr-on{background:#5acdd1;color:#06222a}"
        + ".lfr-chips.lfr-mes{margin-top:6px}.lfr-mes .lfr-chip{font-size:13px;padding:7px 12px}"
        + ".lfr-rk{margin-top:10px}"
        + ".lfr-rl{display:flex;align-items:center;gap:10px;padding:10px 8px;border-top:1px solid rgba(255,255,255,.12)}"
        + ".lfr-rl:first-child{border-top:0}"
        + ".lfr-rl.lfr-moi{border-top-color:transparent;border-radius:12px;background:rgba(90,205,209,.2);box-shadow:inset 0 0 0 1px rgba(90,205,209,.6)}"
        + ".lfr-rn{flex:none;width:34px;text-align:center;font-size:14.5px;font-weight:800;opacity:.85;font-variant-numeric:tabular-nums}"
        + ".lfr-rn.lfr-med{font-size:21px;opacity:1}"
        + ".lfr-rp{flex:1;min-width:0;font-size:15px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
        + ".lfr-rp i{font-style:normal;font-size:12px;font-weight:700;opacity:.75;margin-left:6px}"
        + ".lfr-rl .lfr-v{flex:none;font-size:16px}"
        + ".lfr-suite{text-align:center;opacity:.55;padding:2px 0;letter-spacing:.3em}"
        + "#lfrToast{position:fixed;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top,0px));z-index:10995;margin:0 auto;max-width:440px;display:flex;align-items:center;gap:12px;cursor:pointer;"
        + "color:#fff;border-radius:18px;padding:12px 14px;background:linear-gradient(120deg,#06181d 0%,#0b3d47 55%,#0f6a67 100%);border:1px solid rgba(90,205,209,.55);box-shadow:0 14px 34px rgba(4,14,18,.4);"
        + "transform:translateY(-140%);opacity:0;transition:transform .3s,opacity .25s}"
        + "#lfrToast.lfr-in{transform:none;opacity:1}"
        + "#lfrToast .lfr-ic{font-size:28px;flex:none}#lfrToast b{display:block;font-size:15.5px;font-weight:800}#lfrToast span span{display:block;font-size:13.5px;opacity:.9;margin-top:2px}";
      (document.head || document.documentElement).appendChild(st);
    };

    // ---------- félicitations ----------
    var feliciter = function (battus) {
      try {
        var B = battus.filter(function (b) { return !b.premier; }), tout = B.filter(function (b) { return b.quoi === "tout"; }), titre, L;
        if (tout.length) { titre = tx("bravo"); L = tout; }
        else if (B.length) { titre = tx("bravoAn"); L = B; }
        else { L = battus.filter(function (b) { return b.quoi === "tout"; }); if (!L.length) return; titre = tx("premier"); }   // première sortie de l'année seule : rien à annoncer
        var mer = L[0].mi === "mer", lignes = L.slice(0, 3).map(function (b) {
          return tx(b.k) + " : " + fmtVal(b.k, b.v, mer && L.length === 1) + ((!b.premier && b.avant > 0) ? " (" + tx("avant") + " " + fmtVal(b.k, b.avant, false) + ")" : ""); });
        var texte = "🏆 " + titre + " " + lignes.join(" · ");
        var f = window.lfToast || window.toast;
        if (typeof f === "function") { f(texte); return; }
        css();
        var old = document.getElementById("lfrToast"); if (old && old.parentNode) old.parentNode.removeChild(old);
        var el = document.createElement("div"); el.id = "lfrToast"; el.setAttribute("data-no-i18n", ""); el.setAttribute("role", "status");
        el.innerHTML = '<span class="lfr-ic">🏆</span><span><b>' + esc(titre) + (L[0].lab ? " · " + esc(L[0].lab) : "") + '</b>' + lignes.map(function (l) { return "<span>" + esc(l) + "</span>"; }).join("") + '</span>';
        document.body.appendChild(el);
        var parti = false, partir = function () { if (parti) return; parti = true; el.className = ""; setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350); };
        el.addEventListener("click", function () { partir(); ouvrir(L[0].sport); });
        setTimeout(function () { el.className = "lfr-in"; }, 30);
        setTimeout(partir, 9000);
      } catch (e) {}
    };

    // ---------- panneau « Mes records » ----------
    var sportVu = "", msgPanneau = "";
    var ongletVu = "rec", sportClass = "", mesureClass = "v10";   // onglet affiché (« rec » ou « rank »), sport et mesure du classement
    // nom d'un sport que le membre ne pratique pas lui-même (fr|en|es quand le nom change)
    var NOMS = { efoil: "eFoil", wingfoil: "Wing foil", parawing: "Parawing", windsurf: "Windsurf", pumpfoil: "Pump foil", kitesurf: "Kitesurf", surffoil: "Surf foil", supdownwind: "SUP downwind",
      surf: "Surf", bodyboard: "Bodyboard", sup: "SUP", canoe: "Canoë|Canoe|Canoa", deriveur: "Dériveur|Dinghy|Vela ligera", jetski: "Jet-ski", swim: "Natation|Swimming|Natación",
      running: "Course à pied|Running|Carrera", marche: "Marche|Walking|Caminata", rando: "Randonnée|Hiking|Senderismo", trail: "Trail", velo: "Vélo|Cycling|Ciclismo", ski: "Ski|Skiing|Esquí",
      snowboard: "Snowboard", skate: "Skate", longboard: "Longboard", surfskate: "Surfskate", roller: "Roller|Skating|Patines", longueur: "Saut en longueur|Long jump|Salto de longitud",
      perche: "Saut à la perche|Pole vault|Salto con pértiga", voiture: "Voiture|Car|Coche", moto: "Moto|Motorbike|Moto", vehicule: "Véhicule|Vehicle|Vehículo", ulm: "ULM|Microlight|Ultraligero",
      parapente: "Parapente|Paragliding|Parapente" };
    var nomSport = function (db, k) {
      if (db.sp.hasOwnProperty(k) && db.sp[k] && db.sp[k].lab) return String(db.sp[k].lab);
      if (!NOMS.hasOwnProperty(k)) return k;
      var a = NOMS[k].split("|"), i = ["fr", "en", "es"].indexOf(langue()); return a[i] || a[0];
    };
    // lignes du classement fournies par la page ; null si la page ne sait pas encore les donner.
    // Pour le membre lui-même, ses records locaux remplacent la copie du serveur.
    var lignesClass = function () {
      var f = window.__lfRank, R = null, out = [], i, r, loc = pub(), moi = false;
      if (typeof f !== "function") return null;
      try { R = f(); } catch (e) {}
      if (!Array.isArray(R)) R = [];
      for (i = 0; i < R.length; i++) {
        r = R[i]; if (!r || typeof r !== "object") continue;
        if (r.me === true) { moi = true; out.push({ uid: r.uid, me: true, name: r.name, rec: loc }); }
        else out.push({ uid: r.uid, me: false, name: r.name, rec: r.rec });
      }
      return { rows: out, moi: moi, loc: loc };
    };
    var ligneClass = function (e) {
      var med = e.rang <= 3 ? ["🥇", "🥈", "🥉"][e.rang - 1] : "", nom = String(e.name).replace(/\s+/g, " ").replace(/^ | $/g, "").slice(0, 40) || tx("membre");
      return '<div class="lfr-rl' + (e.me ? " lfr-moi" : "") + '" role="listitem"><span class="lfr-rn' + (med ? " lfr-med" : "") + '"' + (med ? ' role="img" aria-label="' + e.rang + '"' : "") + '>' + (med || e.rang) + '</span>'
        + '<span class="lfr-rp">' + esc(nom) + (e.me ? '<i>' + esc(tx("toi")) + '</i>' : "") + '</span>'
        + '<span class="lfr-v">' + esc(mesureClass === "ar" ? fmtTemps(e.v) : num(e.v, 1) + " km/h") + '</span></div>';
    };
    // contenu de l'onglet « Classement »
    var corpsClass = function (db, an) {
      var D = lignesClass(), h = "", i;
      if (!D) return '<div class="lfr-vide">' + esc(tx("bientot")) + '</div>';
      var L = sportsDe(D.rows, an), mien = [], k;
      if (D.loc) for (k in D.loc.sp) if (D.loc.sp.hasOwnProperty(k) && L.indexOf(k) >= 0) mien.push(k);   // les sports du membre d'abord
      L = mien.concat(L.filter(function (s) { return mien.indexOf(s) < 0; }));
      if (L.indexOf(sportClass) < 0) sportClass = L[0] || "";
      if (MES.indexOf(mesureClass) < 0) mesureClass = "v10";
      if (!sportClass) h += '<div class="lfr-vide">' + esc(tx("personne")) + '</div>';
      else {
        h += '<div class="lfr-chips">'; for (i = 0; i < L.length; i++) h += '<button type="button" class="lfr-chip' + (L[i] === sportClass ? " lfr-on" : "") + '" data-lfr-cs="' + esc(L[i]) + '">' + esc(nomSport(db, L[i])) + '</button>'; h += '</div>';
        h += '<div class="lfr-chips lfr-mes">'; for (i = 0; i < MES.length; i++) h += '<button type="button" class="lfr-chip' + (MES[i] === mesureClass ? " lfr-on" : "") + '" data-lfr-me="' + MES[i] + '">' + esc(tx(MES_CLE[MES[i]])) + '</button>'; h += '</div>';
        var C = classer(D.rows, sportClass, mesureClass, an, RANK_MAX);
        if (!C.n) h += '<div class="lfr-vide">' + esc(tx("personne")) + '</div>';
        else {
          h += '<div class="lfr-rk" role="list">'; for (i = 0; i < C.top.length; i++) h += ligneClass(C.top[i]);
          if (C.moi) h += '<div class="lfr-suite" aria-hidden="true">···</div>' + ligneClass(C.moi);
          h += '</div>';
        }
      }
      if (!D.moi && D.loc) h += '<p class="lfr-msg">' + esc(tx("connecte")) + '</p>';   // des records sur le téléphone, mais membre non connecté
      return h + '<p class="lfr-note">' + esc(tx("noteC")) + '</p>';
    };
    var peindre = function () {
      try {
        var box = document.getElementById("lfrBox"); if (!box) return;
        var db = lire(), an = String(new Date().getFullYear()), L = [], sk, i;
        for (sk in db.sp) if (db.sp.hasOwnProperty(sk) && db.sp[sk] && db.sp[sk].all && Object.keys(db.sp[sk].all).length) L.push(sk);
        // le sport de la dernière sortie d'abord
        var der = function (k) { var m = "", a = db.sp[k].all, q; for (q in a) if (a.hasOwnProperty(q) && a[q] && String(a[q].d) > m) m = String(a[q].d); return m; };
        L.sort(function (a, b) { return der(a) < der(b) ? 1 : -1; });
        if (L.indexOf(sportVu) < 0) sportVu = L[0] || "";
        var rk = ongletVu === "rank";
        var h = '<div class="lfr-head"><div><b>🏆 ' + esc(tx(rk ? "ongClass" : "titre")) + '</b><small>' + esc(rk ? tx("sousC").replace("{an}", an) : tx("sous")) + '</small></div><button type="button" class="lfr-x" data-lfr="x" aria-label="' + esc(tx("fermer")) + '">✕</button></div>';
        h += '<div class="lfr-ongs" role="tablist">'
          + '<button type="button" role="tab" aria-selected="' + (rk ? "false" : "true") + '" class="lfr-ong' + (rk ? "" : " lfr-on") + '" data-lfr-tab="rec">' + esc(tx("ongRec")) + '</button>'
          + '<button type="button" role="tab" aria-selected="' + (rk ? "true" : "false") + '" class="lfr-ong' + (rk ? " lfr-on" : "") + '" data-lfr-tab="rank">' + esc(tx("ongClass")) + '</button></div>';
        if (rk) { box.innerHTML = h + corpsClass(db, an); return; }
        if (L.length > 1) { h += '<div class="lfr-chips">'; for (i = 0; i < L.length; i++) h += '<button type="button" class="lfr-chip' + (L[i] === sportVu ? " lfr-on" : "") + '" data-lfr-sp="' + esc(L[i]) + '">' + esc(db.sp[L[i]].lab || L[i]) + '</button>'; h += '</div>'; }
        if (!sportVu) h += '<div class="lfr-vide">' + esc(tx("vide")) + '</div>';
        else {
          var S = db.sp[sportVu], Y = (S.y || {})[an] || {}, mer = S.mi === "mer";
          var cell = function (k, e) { if (!e || !(e.v > 0)) return '<td><span class="lfr-v" style="opacity:.4">—</span></td>';
            var sous = []; if (k !== "ar250" && mer) sous.push(num(e.v / KN, 1) + " " + tx("kn")); var dd = fmtDate(e.d); if (dd) sous.push(dd);
            return '<td><span class="lfr-v">' + esc(k === "ar250" ? fmtTemps(e.v) : num(e.v, 1) + " km/h") + '</span><span class="lfr-s">' + esc(sous.join(" · ")) + '</span></td>'; };
          h += (L.length > 1 ? "" : '<div class="lfr-s" style="margin-top:12px;font-size:14px;font-weight:700;opacity:.9">' + esc(S.lab || sportVu) + '</div>')
            + '<table class="lfr-tab"><thead><tr><th></th><th>' + esc(tx("rec")) + '</th><th>' + esc(tx("an")) + " " + an + '</th></tr></thead><tbody>';
          for (i = 0; i < KEYS.length; i++) h += '<tr><td>' + esc(tx(KEYS[i])) + '</td>' + cell(KEYS[i], S.all[KEYS[i]]) + cell(KEYS[i], Y[KEYS[i]]) + '</tr>';
          h += '</tbody></table>';
        }
        h += '<p class="lfr-msg" id="lfrMsg">' + esc(msgPanneau) + '</p>'
          + '<button type="button" class="lfr-btn" data-lfr="recalc"' + (occupe ? " disabled" : "") + '>' + esc(tx("recalc")) + '</button>'
          + (L.length ? '<button type="button" class="lfr-raz" data-lfr="raz">' + esc(tx("raz")) + '</button>' : "")
          + '<p class="lfr-note">' + esc(tx("note")) + '</p>';
        box.innerHTML = h;
      } catch (e) {}
    };
    var fermer = function () { try { var p = document.getElementById("lfrPanel"); if (p && p.parentNode) p.parentNode.removeChild(p); } catch (e) {} };
    var ouvrir = function (sport) {
      try {
        css(); if (sport) sportVu = String(sport); msgPanneau = ""; ongletVu = "rec";
        var p = document.getElementById("lfrPanel");
        if (!p) {
          p = document.createElement("div"); p.id = "lfrPanel"; p.setAttribute("data-no-i18n", ""); p.setAttribute("role", "dialog"); p.setAttribute("aria-modal", "true");
          p.innerHTML = '<div class="lfr-box" id="lfrBox"></div>';
          p.addEventListener("click", function (e) {
            try {
              if (e.target === p) { fermer(); return; }
              var t = e.target, sp = null, a = null, og = null, cs = null, ms = null;
              while (t && t !== p) { if (t.getAttribute) { sp = sp || t.getAttribute("data-lfr-sp"); a = a || t.getAttribute("data-lfr");
                og = og || t.getAttribute("data-lfr-tab"); cs = cs || t.getAttribute("data-lfr-cs"); ms = ms || t.getAttribute("data-lfr-me"); } t = t.parentNode; }
              if (og) { ongletVu = og === "rank" ? "rank" : "rec"; peindre(); return; }
              if (cs) { sportClass = cs; peindre(); return; }
              if (ms) { mesureClass = ms; peindre(); return; }
              if (sp) { sportVu = sp; peindre(); return; }
              if (a === "x") { fermer(); return; }
              if (a === "recalc") {
                msgPanneau = tx("calcul"); peindre();
                recalcAll(function (n) { if (n < 0) return; msgPanneau = n > 1 ? tx("fait").replace("{n}", n) : (n === 1 ? tx("fait1") : tx("fait0")); peindre(); },
                  function (i, n) { var m = document.getElementById("lfrMsg"); if (m) m.textContent = tx("calcul") + " " + i + "/" + n; });
                peindre(); return;
              }
              if (a === "raz") { if (occupe || !window.confirm(tx("razQ"))) return; try { localStorage.setItem(K_DB, JSON.stringify({ v: 1, sp: {}, done: lire().done })); } catch (x) {} msgPanneau = ""; publier(); peindre(); return; }
            } catch (x) {}
          });
          document.body.appendChild(p);
        }
        peindre();
      } catch (e) {}
    };

    // ---------- boutons d'entrée : onglet Tracking (sous le tableau de bord) et carte « Mes sorties » de l'accueil ----------
    var bouton = function (id) {
      var b = document.createElement("button"); b.type = "button"; b.id = id; b.className = "lfr-open"; b.setAttribute("data-no-i18n", "");
      b.innerHTML = '<span class="lfr-ic">🏆</span><span class="lfr-tx"><b></b><small></small></span><span class="lfr-go">›</span>';
      b.addEventListener("click", function () { ouvrir(); });
      return b;
    };
    var textesBoutons = function () {
      try {
        var L = document.querySelectorAll(".lfr-open"), i, b, s;
        for (i = 0; i < L.length; i++) { b = L[i].querySelector("b"); s = L[i].querySelector("small"); if (b) b.textContent = tx("titre"); if (s) s.textContent = tx("carteS"); }
      } catch (e) {}
    };
    var installer = function () {
      try {
        css();
        var pc = document.getElementById("phoneCard");
        if (pc && pc.parentNode && !document.getElementById("lfrOpenTrk")) pc.parentNode.insertBefore(bouton("lfrOpenTrk"), pc.nextSibling);
        var hs = document.getElementById("hsN"), card = hs;
        while (card && !(card.className && String(card.className).indexOf("home-card") >= 0)) card = card.parentNode;
        if (card && card.appendChild && !document.getElementById("lfrOpenDash")) card.appendChild(bouton("lfrOpenDash"));
        textesBoutons();
      } catch (e) {}
    };

    API.get = get; API.pub = pub; API.recalcAll = recalcAll; API.open = ouvrir;

    var demarrer = function () {
      try {
        installer();
        try { if (window.LF_I18N && window.LF_I18N.onChange) window.LF_I18N.onChange(function () { textesBoutons(); peindre(); }); } catch (e) {}
        // une sortie vient d'être enregistrée (téléphone, montre, télécommande, fichier GPX) : on l'analyse un peu après
        document.addEventListener("lf-sess-saved", function () { setTimeout(function () { try { nouvelles(true); } catch (e) {} }, 1200); });
        // les statistiques de la communauté ont changé : le classement se rafraîchit s'il est à l'écran
        document.addEventListener("lf-comm-stats", function () { try { if (ongletVu === "rank" && document.getElementById("lfrPanel")) peindre(); } catch (e) {} });
        // au premier lancement : les sorties déjà sur le téléphone sont analysées sans rien annoncer
        setTimeout(function () { try { nouvelles(false); } catch (e) {} }, 4000);
      } catch (e) {}
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
  } catch (e) {}
})();
