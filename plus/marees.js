/* Lite Foil — Marées du spot
   Carte « Marées » dans l'onglet Météo, sous la carte du spot : prochaines pleines et basses mers sur 3 jours,
   marée montante ou descendante, courbe sur 24 h, marnage du jour.
   Fichier autonome : s'installe tout seul, ne lève pas d'erreur si un élément manque, supporte d'être chargé deux fois.
   Essai depuis la console : LFMarees.load(48.65, -2.03, "Saint-Malo")

   Source unique (vérifiée le 17/12/2026) : API marine d'Open-Meteo, déjà utilisée par la météo de l'appli.
     https://marine-api.open-meteo.com/v1/marine?...&minutely_15=sea_level_height_msl&hourly=sea_level_height_msl&timezone=auto&forecast_days=4
     Réponse : minutely_15.time (heure locale du spot, « 2026-12-17T00:15 »), minutely_15.sea_level_height_msl en mètres
     par rapport au niveau moyen (pas au zéro des cartes), utc_offset_seconds. Le pas horaire sert de repli.
   C'est un modèle : pas de coefficient de marée (donnée du SHOM), heures indicatives.
   Charge limitée : coordonnées arrondies à 2 décimales, une réponse gardée 3 heures par spot (sessionStorage),
   aucun appel tant que l'onglet Météo n'a pas été affiché, ni dans les univers Terre et Air. */
(function(){
  "use strict";
  try{ if(window.LFMarees && window.LFMarees.compute) return; }catch(e){ return; }

  var API="https://marine-api.open-meteo.com/v1/marine";
  var K="lf.marees.";
  var TTL=3*3600000;        // une réponse sert 3 heures
  var FLAT=0.3;             // en dessous de 30 cm entre une pleine mer et une basse mer : marée quasi nulle
  var SWING=0.05;           // un extrême ne compte que si la mer a bougé d'au moins 5 cm de chaque côté
  var FAR=60;               // point de grille du modèle à plus de 60 km du spot : on n'affiche rien
  var H=3600000, MIN=60000;

  var S={ el:null, key:"", spot:null, data:null, ext:[], flat:false, status:"idle", cache:false, req:0, errT:0, seen:false, deb:0, pend:{} };

  var TX={
    fr:{ k:"Marées du spot", h:"Marées", up:"Marée montante", down:"Marée descendante", nh:"pleine mer dans {d}", nl:"basse mer dans {d}",
      hi:"Pleine mer", lo:"Basse mer", range:"Marnage du jour", today:"Aujourd'hui", tom:"Demain", now:"maintenant",
      flat:"Marée quasi nulle ici (moins de 30 cm).", ref:"Hauteur par rapport au niveau moyen de la mer, pas au zéro des cartes marines.",
      avis:"Marées calculées par un modèle (Open-Meteo). Indicatif : ne remplace pas l'annuaire officiel des marées. Les heures peuvent s'écarter d'une heure près des côtes, dans les baies et les estuaires.",
      svg:"Courbe de la marée sur 24 heures", next:"Prochaines marées", days:["dim.","lun.","mar.","mer.","jeu.","ven.","sam."] },
    en:{ k:"Spot tides", h:"Tides", up:"Rising tide", down:"Falling tide", nh:"high tide in {d}", nl:"low tide in {d}",
      hi:"High tide", lo:"Low tide", range:"Today's tidal range", today:"Today", tom:"Tomorrow", now:"now",
      flat:"Almost no tide here (less than 30 cm).", ref:"Height relative to mean sea level, not to chart datum.",
      avis:"Tides computed by a model (Open-Meteo). Indicative only: does not replace official tide tables. Times can be off by up to an hour near the coast, in bays and estuaries.",
      svg:"Tide curve over 24 hours", next:"Next tides", days:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"] },
    es:{ k:"Mareas del spot", h:"Mareas", up:"Marea subiendo", down:"Marea bajando", nh:"pleamar en {d}", nl:"bajamar en {d}",
      hi:"Pleamar", lo:"Bajamar", range:"Amplitud de marea de hoy", today:"Hoy", tom:"Mañana", now:"ahora",
      flat:"Aquí casi no hay marea (menos de 30 cm).", ref:"Altura respecto al nivel medio del mar, no al cero de las cartas náuticas.",
      avis:"Mareas calculadas por un modelo (Open-Meteo). Orientativo: no sustituye al anuario oficial de mareas. Las horas pueden desviarse hasta una hora cerca de la costa, en bahías y estuarios.",
      svg:"Curva de la marea en 24 horas", next:"Próximas mareas", days:["dom.","lun.","mar.","mié.","jue.","vie.","sáb."] }
  };
  function lang(){ var l="fr"; try{ l=(window.LF_I18N && window.LF_I18N.lang) || localStorage.getItem("lf-lang") || "fr"; }catch(e){} l=String(l).slice(0,2).toLowerCase(); return TX[l] ? l : "fr"; }
  function tx(k){ var T=TX[lang()]||TX.fr; return T[k]!=null ? T[k] : TX.fr[k]; }

  function num(v){ return typeof v==="number" && isFinite(v); }
  function okPos(lat, lon){ return num(lat) && num(lon) && Math.abs(lat)<=85 && Math.abs(lon)<=180 && !(lat===0 && lon===0); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; }); }
  function p2(n){ return (n<10?"0":"")+n; }
  function keyOf(lat, lon){ return lat.toFixed(2)+","+lon.toFixed(2); }
  function km(a, b, c, d){ var r=Math.PI/180, x=(d-b)*r*Math.cos((a+c)/2*r), y=(c-a)*r; return Math.sqrt(x*x+y*y)*6371; }

  // heure de l'API (« 2026-12-17T00:15 », heure locale du spot) lue comme une heure UTC : tous les calculs se font dans cette « heure du spot »
  function toMs(x){ if(typeof x==="number") return x; if(x instanceof Date) return x.getTime();
    var m=/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?/.exec(String(x||""));
    if(m) return Date.UTC(+m[1], +m[2]-1, +m[3], +m[4], +m[5], +(m[6]||0));
    return Date.parse(x); }

  // ---------- calcul des extrêmes (fonction pure) ----------
  // times : dates ISO ou millisecondes ; values : hauteurs en mètres (null accepté). Renvoie [{ t, h, type:"high"|"low" }] dans l'ordre du temps.
  // Méthode : maximums et minimums locaux d'au moins « minSwing » de relief (les paliers et le bruit de 1 cm ne comptent pas),
  // puis parabole ajustée autour du sommet pour l'heure et la hauteur (3 points au pas horaire, une dizaine au pas de 15 min).
  function compute(times, values, opt){
    var T=[], V=[], out=[], i, n, t, v;
    try{
      if(!times || !values || times.length==null || values.length==null) return out;
      n=Math.min(times.length, values.length);
      for(i=0;i<n;i++){ v=values[i]; if(v==null || v==="") continue; v=+v; t=toMs(times[i]); if(!num(v) || !num(t)) continue; if(T.length && t<=T[T.length-1]) continue; T.push(t); V.push(v); }
      n=T.length; if(n<5) return out;
      var d=(opt && num(opt.minSwing) && opt.minSwing>0) ? opt.minSwing : SWING;
      var dir=0, hi=0, lo=0, piv=[];
      for(i=1;i<n;i++){
        if(dir===0){ if(V[i]>V[hi]) hi=i; if(V[i]<V[lo]) lo=i;
          if(V[hi]-V[i]>=d){ if(hi>0) piv.push([hi, 1]); dir=-1; lo=i; }
          else if(V[i]-V[lo]>=d){ if(lo>0) piv.push([lo, -1]); dir=1; hi=i; } }
        else if(dir===1){ if(V[i]>V[hi]) hi=i; else if(V[hi]-V[i]>=d){ piv.push([hi, 1]); dir=-1; lo=i; } }
        else { if(V[i]<V[lo]) lo=i; else if(V[i]-V[lo]>=d){ piv.push([lo, -1]); dir=1; hi=i; } }
      }
      for(i=0;i<piv.length;i++){ var c=piv[i][0], s=piv[i][1], j=c; while(j+1<n && V[j+1]===V[c]) j++; c=Math.round((c+j)/2);   // palier : on part du milieu
        if(c<=0 || c>=n-1) continue;
        var r=fit(T, V, c, s); out.push({ t:Math.round(r.t), h:r.h, type:s>0 ? "high" : "low" }); }
    }catch(e){}
    return out; }

  // parabole aux moindres carrés autour de l'indice c (fenêtre de ± 75 min, au moins les deux voisins)
  function fit(T, V, c, sign){ var n=T.length, st=Math.max(T[c]-T[c-1], T[c+1]-T[c]), W=Math.max(75*MIN, st*1.01), a=c, b=c, k;
    while(a>0 && T[c]-T[a-1]<=W) a--; while(b<n-1 && T[b+1]-T[c]<=W) b++;
    var s0=0, s1=0, s2=0, s3=0, s4=0, y0=0, y1=0, y2=0;
    for(k=a;k<=b;k++){ var x=(T[k]-T[c])/H, y=V[k]-V[c], xx=x*x; s0++; s1+=x; s2+=xx; s3+=xx*x; s4+=xx*xx; y0+=y; y1+=x*y; y2+=xx*y; }
    var D=s4*(s2*s0-s1*s1)-s3*(s3*s0-s1*s2)+s2*(s3*s1-s2*s2);
    if(s0>=3 && Math.abs(D)>1e-12){
      var A=(y2*(s2*s0-s1*s1)-s3*(y1*s0-s1*y0)+s2*(y1*s1-s2*y0))/D;
      var B=(s4*(y1*s0-y0*s1)-y2*(s3*s0-s1*s2)+s2*(s3*y0-s2*y1))/D;
      var C=(s4*(s2*y0-s1*y1)-s3*(s3*y0-s2*y1)+y2*(s3*s1-s2*s2))/D;
      if(A*sign<0){ var x0=-B/(2*A), lim=Math.max(st/H, 0.5);
        if(Math.abs(x0)<=lim) return { t:T[c]+x0*H, h:V[c]+C-B*B/(4*A) }; } }
    return { t:T[c], h:V[c] }; }

  // ---------- données ----------
  function cget(k){ try{ var c=JSON.parse(sessionStorage.getItem(K+k)||"null"); if(!c || !num(c.ts) || Date.now()-c.ts>TTL || c.ts>Date.now()+MIN) return null;
      if(c.none) return { none:true, ts:c.ts };
      if(!c.t || !c.v || c.t.length!==c.v.length || c.t.length<5) return null;
      return { T:c.t.map(function(m){ return m*MIN; }), V:c.v, off:+c.off||0, step:c.step||"", ts:c.ts };
    }catch(e){ return null; } }
  function cset(k, d){ try{ sessionStorage.setItem(K+k, JSON.stringify(d.none ? { ts:d.ts, none:1 } : { ts:d.ts, off:d.off, step:d.step, t:d.T.map(function(t){ return Math.round(t/MIN); }), v:d.V })); }catch(e){} }

  // réponse de l'API → { T, V, off, step } ou { none:true } quand le point n'a pas de marée exploitable (terre, lac, erreur du service)
  function parse(j, lat, lon){ var ts=Date.now();
    try{
      if(!j || j.error) return { none:true, ts:ts };
      if(num(j.latitude) && num(j.longitude) && km(lat, lon, j.latitude, j.longitude)>FAR) return { none:true, ts:ts };
      var names=["minutely_15", "hourly"], n, i;
      for(n=0;n<names.length;n++){ var b=j[names[n]]; if(!b || !b.time || !b.sea_level_height_msl) continue;
        var T=[], V=[], a=b.sea_level_height_msl;
        for(i=0;i<b.time.length && i<a.length;i++){ if(a[i]==null) continue; var v=+a[i], t=toMs(b.time[i]); if(num(v) && num(t)){ T.push(t); V.push(v); } }
        if(T.length>=12) return { T:T, V:V, off:(+j.utc_offset_seconds||0)*1000, step:names[n], ts:ts }; }
    }catch(e){}
    return { none:true, ts:ts }; }

  function fetchData(k, lat, lon){
    var c=cget(k); if(c){ c.cached=true; return Promise.resolve(c); }
    if(S.pend[k]) return S.pend[k];
    var u=API+"?latitude="+lat.toFixed(2)+"&longitude="+lon.toFixed(2)+"&minutely_15=sea_level_height_msl&hourly=sea_level_height_msl&timezone=auto&forecast_days=4";
    var p=fetch(u).then(function(r){ if(!r) return null; if(r.status===400) return r.json().catch(function(){ return { error:true }; }); if(!r.ok) return null; return r.json(); })
      .then(function(j){ if(!j) return null; var d=parse(j, lat, lon); cset(k, d); return d; })
      .catch(function(){ return null; })
      .then(function(d){ delete S.pend[k]; return d; });
    S.pend[k]=p; return p; }

  function levelAt(d, t){ var T=d.T, V=d.V, n=T.length, a=0, b=n-1; if(t<=T[0]) return V[0]; if(t>=T[b]) return V[b];
    while(b-a>1){ var m=(a+b)>>1; if(T[m]<=t) a=m; else b=m; }
    return V[a]+(V[b]-V[a])*(t-T[a])/(T[b]-T[a]); }
  function nowL(){ return Date.now()+(S.data ? S.data.off : 0); }   // « maintenant » en heure du spot
  function analyse(d){ var e=compute(d.T, d.V), mx=0, i; for(i=1;i<e.length;i++){ var g=Math.abs(e[i].h-e[i-1].h); if(g>mx) mx=g; }
    S.ext=e; S.swing=mx; S.flat=!(e.length>=2 && mx>=FLAT); }

  // ---------- textes ----------
  function fNum(x, dec){ var s=x.toFixed(dec); return lang()==="en" ? s : s.replace(".", ","); }
  function fH(h){ var r=Math.round(h*10)/10; return (r>0 ? "+" : r<0 ? "−" : "")+fNum(Math.abs(r), 1)+" m"; }
  function fT(t){ var d=new Date(t), h=d.getUTCHours(), m=d.getUTCMinutes(); return lang()==="fr" ? h+" h "+p2(m) : p2(h)+":"+p2(m); }
  function fHour(h){ return lang()==="fr" ? h+" h" : p2(h)+":00"; }
  function fDur(ms){ var m=Math.max(1, Math.round(ms/MIN)); if(m<60) return m+" min"; var h=Math.floor(m/60); m-=h*60; return h+" h "+p2(m)+(lang()==="fr" ? "" : " min"); }
  function dayN(t){ return Math.floor(t/86400000); }
  function fDay(t, now){ var k=dayN(t)-dayN(now); if(k===0) return tx("today"); if(k===1) return tx("tom"); var d=new Date(t); return tx("days")[d.getUTCDay()]+" "+d.getUTCDate(); }

  // ---------- courbe sur 24 h ----------
  function svg(d, now){ var T=d.T, n=T.length, t0=Math.max(T[0], Math.min(now-3*H, T[n-1]-24*H)), t1=Math.min(T[n-1], t0+24*H); if(t1-t0<6*H) return "";
    var W=320, HT=124, x0=8, x1=312, y0=22, y1=92, i, lo=Infinity, hi=-Infinity, pts=[];
    for(i=0;i<n;i++){ if(T[i]<t0 || T[i]>t1) continue; if(d.V[i]<lo) lo=d.V[i]; if(d.V[i]>hi) hi=d.V[i]; pts.push(i); }
    if(pts.length<4) return ""; if(hi-lo<0.1){ var mid=(hi+lo)/2; hi=mid+0.05; lo=mid-0.05; }
    function X(t){ return x0+(t-t0)/(t1-t0)*(x1-x0); } function Y(v){ return y1-(v-lo)/(hi-lo)*(y1-y0); }
    function f(v){ return (Math.round(v*10)/10).toString(); }
    var line="", k; for(k=0;k<pts.length;k++){ i=pts[k]; line+=(k ? "L" : "M")+f(X(T[i]))+" "+f(Y(d.V[i])); }
    var area=line+"L"+f(X(T[pts[pts.length-1]]))+" "+(y1+8)+"L"+f(X(T[pts[0]]))+" "+(y1+8)+"Z";
    var s='<svg class="lfma-svg" viewBox="0 0 '+W+' '+HT+'" role="img" aria-label="'+esc(tx("svg"))+'" focusable="false">';
    if(lo<0 && hi>0) s+='<path d="M'+x0+' '+f(Y(0))+'H'+x1+'" class="lfma-z"/>';
    s+='<path d="'+area+'" class="lfma-a"/><path d="'+line+'" class="lfma-l"/>';
    var nx=(now>=t0 && now<=t1) ? X(now) : null;
    // graduations : 0 h, 6 h, 12 h, 18 h du spot
    var g=Math.ceil(t0/(6*H))*6*H; for(;g<=t1;g+=6*H){ var gx=X(g); s+='<path d="M'+f(gx)+' '+(y1+8)+'v4" class="lfma-g"/>';
      if(nx==null || Math.abs(gx-nx)>34) s+='<text x="'+f(Math.max(16, Math.min(W-16, gx)))+'" y="118" text-anchor="middle" class="lfma-t">'+fHour(new Date(g).getUTCHours())+'</text>'; }
    if(!S.flat){ for(k=0;k<S.ext.length;k++){ var e=S.ext[k]; if(e.t<t0 || e.t>t1) continue; var ex=X(e.t), ey=Y(Math.max(lo, Math.min(hi, e.h)));
        s+='<circle cx="'+f(ex)+'" cy="'+f(ey)+'" r="2.6" class="lfma-e"/><text x="'+f(Math.max(20, Math.min(W-20, ex)))+'" y="'+f(e.type==="high" ? ey-7 : ey+15)+'" text-anchor="middle" class="lfma-t lfma-te">'+fT(e.t)+'</text>'; } }
    if(nx!=null){ var ny=Y(levelAt(d, now)); s+='<path d="M'+f(nx)+' '+(y0-12)+'V'+(y1+12)+'" class="lfma-n"/><circle cx="'+f(nx)+'" cy="'+f(ny)+'" r="4.6" class="lfma-nd"/>'+
        '<text x="'+f(Math.max(30, Math.min(W-30, nx)))+'" y="118" text-anchor="middle" class="lfma-t lfma-tn">'+esc(tx("now"))+'</text>'; }
    return s+'</svg>'; }

  // ---------- la carte ----------
  function html(){ var d=S.data, now=nowL(), i, e;
    var h='<div class="lfma-top"><div><div class="lfma-k">'+esc(tx("k"))+'</div><h3>'+esc(tx("h"))+'</h3></div>'+(S.spot && S.spot.name ? '<span class="lfma-spot">'+esc(S.spot.name)+'</span>' : '')+'</div>';
    if(S.flat) return h+'<p class="lfma-flat">'+esc(tx("flat"))+'</p><p class="lfma-avis">'+esc(tx("avis"))+'</p>';
    var next=null, list=[]; for(i=0;i<S.ext.length;i++){ e=S.ext[i]; if(e.t>now && e.t<=now+72*H){ if(!next) next=e; list.push(e); } }
    if(next){ var up=next.type==="high";
      h+='<div class="lfma-now"><span class="lfma-ar'+(up ? "" : " dn")+'" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></span>'+
        '<div><b>'+esc(tx(up ? "up" : "down"))+'</b><small>'+esc(tx(up ? "nh" : "nl").replace("{d}", fDur(next.t-now)))+' ('+fT(next.t)+')</small></div></div>'; }
    h+=svg(d, now);
    // marnage du jour : plus haute pleine mer moins plus basse basse mer d'aujourd'hui, sinon la prochaine paire
    var dh=null, dl=null, td=dayN(now); for(i=0;i<S.ext.length;i++){ e=S.ext[i]; if(dayN(e.t)!==td) continue; if(e.type==="high"){ if(dh==null || e.h>dh) dh=e.h; } else if(dl==null || e.h<dl) dl=e.h; }
    if(dh==null || dl==null){ dh=dl=null; for(i=0;i<list.length;i++){ if(list[i].type==="high" && dh==null) dh=list[i].h; if(list[i].type==="low" && dl==null) dl=list[i].h; } }
    if(dh!=null && dl!=null && dh>dl) h+='<div class="lfma-rg"><span>'+esc(tx("range"))+'</span><b>'+fNum(dh-dl, 1)+' m</b></div>';
    if(list.length){ h+='<div class="lfma-sec">'+esc(tx("next"))+'</div>'; var cur=null;
      for(i=0;i<list.length;i++){ e=list[i]; var dn=dayN(e.t); if(dn!==cur){ if(cur!=null) h+='</ul>'; cur=dn; h+='<div class="lfma-day">'+esc(fDay(e.t, now))+'</div><ul class="lfma-ls">'; }
        h+='<li class="'+(e.type==="high" ? "hi" : "lo")+'"><span>'+esc(tx(e.type==="high" ? "hi" : "lo"))+'</span><b>'+fT(e.t)+'</b><i>'+fH(e.h)+'</i></li>'; }
      h+='</ul>'; }
    return h+'<p class="lfma-ref">'+esc(tx("ref"))+'</p><p class="lfma-avis">'+esc(tx("avis"))+'</p>'; }

  function hide(){ try{ if(S.el) S.el.hidden=true; }catch(e){} }
  function render(){ try{ if(!S.el) return; if((S.status!=="ok" && S.status!=="flat") || !S.data){ hide(); return; }
      S.el.setAttribute("aria-label", tx("h")); S.el.innerHTML=html(); S.el.hidden=false; }catch(e){ hide(); } }

  function css(){ try{ if(document.getElementById("lfmaCss")) return; var st=document.createElement("style"); st.id="lfmaCss"; st.textContent=[
    "#lfmaCard.lfma{margin:12px 0;border-radius:22px;padding:15px 14px 13px;color:#fff;background:linear-gradient(135deg,#06181d 0%,#0b3138 52%,#0f6a6c 100%);box-shadow:0 12px 28px rgba(6,40,46,.24);font-family:inherit}",
    "#lfmaCard.lfma[hidden],body.uni-terre #lfmaCard,body.uni-air #lfmaCard{display:none!important}",
    ".lfma *{box-sizing:border-box}",
    ".lfma-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}",
    ".lfma-k{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5acdd1}",
    ".lfma-top h3{margin:2px 0 0;font-size:20px;font-weight:800;line-height:1.2;color:#fff}",
    ".lfma-spot{max-width:55%;margin-top:2px;padding:5px 11px;border-radius:100px;background:rgba(255,255,255,.1);font-size:13px;font-weight:700;color:#d9f3f4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".lfma-now{display:flex;align-items:center;gap:11px;margin-top:13px}",
    ".lfma-ar{flex:none;width:40px;height:40px;border-radius:13px;background:rgba(90,205,209,.18);color:#5acdd1;display:flex;align-items:center;justify-content:center}",
    ".lfma-ar svg{width:22px;height:22px}.lfma-ar.dn svg{transform:rotate(180deg)}",
    ".lfma-now b{display:block;font-size:17px;font-weight:800;line-height:1.2}.lfma-now small{display:block;font-size:13.5px;color:#cfe3e5;margin-top:1px}",
    ".lfma-svg{display:block;width:100%;height:auto;margin-top:10px;overflow:visible}",
    ".lfma-a{fill:rgba(90,205,209,.16);stroke:none}.lfma-l{fill:none;stroke:#5acdd1;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}",
    ".lfma-z{fill:none;stroke:rgba(255,255,255,.28);stroke-width:1;stroke-dasharray:3 4}.lfma-g{fill:none;stroke:rgba(255,255,255,.4);stroke-width:1}",
    ".lfma-t{font-size:10.5px;font-weight:600;fill:#cfe3e5;font-family:inherit}.lfma-te{fill:#fff;font-weight:700}.lfma-tn{fill:#ffd166;font-weight:800}",
    ".lfma-e{fill:#fff}.lfma-n{fill:none;stroke:#ffd166;stroke-width:1.4;stroke-dasharray:3 3}.lfma-nd{fill:#ffd166;stroke:#06181d;stroke-width:2}",
    ".lfma-rg{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding:9px 12px;border-radius:13px;background:rgba(255,255,255,.08);font-size:14px;color:#d9f3f4}.lfma-rg b{font-size:16px;font-weight:800;color:#fff}",
    ".lfma-sec{margin-top:13px;font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5acdd1}",
    ".lfma-day{margin:9px 2px 5px;font-size:13.5px;font-weight:700;color:#fff}",
    ".lfma-ls{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:6px}",
    ".lfma-ls li{display:grid;grid-template-columns:1fr auto;align-items:baseline;column-gap:8px;padding:8px 11px;border-radius:13px;background:rgba(255,255,255,.08);border-left:3px solid #5acdd1}",
    ".lfma-ls li.lo{border-left-color:#7f9ea3}",
    ".lfma-ls li span{grid-column:1/-1;font-size:12px;font-weight:600;color:#cfe3e5}.lfma-ls li b{font-size:17px;font-weight:800;color:#fff}.lfma-ls li i{font-style:normal;font-size:13px;font-weight:600;color:#d9f3f4;white-space:nowrap}",
    ".lfma-flat{margin:12px 0 0;font-size:15px;font-weight:600;line-height:1.4;color:#fff}",
    ".lfma-ref{margin:12px 0 0;font-size:12px;line-height:1.4;color:#d9f3f4}",
    ".lfma-avis{margin:8px 0 0;padding-top:8px;border-top:1px solid rgba(255,255,255,.14);font-size:11.5px;line-height:1.4;color:#cfe3e5}",
    "@media (max-width:340px){.lfma-ls{grid-template-columns:1fr}}"
  ].join("\n"); document.head.appendChild(st); }catch(e){} }

  // ---------- spot affiché : le même que la météo et la carte 3D (lf.meteo.pos), sinon le premier favori ----------
  function spot(){
    try{ var p=JSON.parse(localStorage.getItem("lf.meteo.pos")||"null"); if(p){ var la=+p.lat, lo=+(p.lng!=null ? p.lng : p.lon); if(p.lat!=null && okPos(la, lo)) return { lat:la, lon:lo, name:p.name||"" }; } }catch(e){}
    try{ var f=(JSON.parse(localStorage.getItem("lf.meteo.favs")||"[]")||[])[0]; if(f && f.lat!=null && okPos(+f.lat, +f.lon)) return { lat:+f.lat, lon:+f.lon, name:f.name||"" }; }catch(e){}
    return null; }
  function uniOff(){ try{ var c=document.body.classList; return c.contains("uni-terre") || c.contains("uni-air"); }catch(e){ return false; } }

  function go(sp){ var k=keyOf(sp.lat, sp.lon), id=++S.req;
    if(k!==S.key || (S.status!=="ok" && S.status!=="flat")){ S.data=null; S.ext=[]; hide(); S.status="loading"; }
    S.key=k; S.spot={ lat:sp.lat, lon:sp.lon, name:sp.name||"" };
    var p; try{ p=fetchData(k, sp.lat, sp.lon); }catch(e){ p=null; }
    if(!p || !p.then){ S.status="err"; S.errT=Date.now(); hide(); return (typeof Promise!=="undefined") ? Promise.resolve(state()) : null; }
    return p.then(function(d){ if(id!==S.req) return state();
      if(!d){ if(!S.data){ S.status="err"; S.errT=Date.now(); hide(); } return state(); }   // panne de réseau : on garde l'ancienne courbe si elle existe
      if(d.none){ S.data=null; S.ext=[]; S.status="none"; S.ts=d.ts; hide(); return state(); }
      S.data=d; S.ts=d.ts; S.cache=!!d.cached; analyse(d); S.status=S.flat ? "flat" : "ok"; render(); return state(); }); }

  // vérifie le spot affiché ; ne rappelle l'API que si le spot a changé ou si la réponse a plus de 3 heures
  function check(){ try{ inject(); if(!S.el || !S.seen || uniOff()) return; if(typeof fetch!=="function" || typeof Promise==="undefined") return;
      var sp=spot(); if(!sp){ S.key=""; S.status="idle"; S.data=null; hide(); return; }
      if(keyOf(sp.lat, sp.lon)===S.key && S.status!=="idle"){ if(S.spot) S.spot.name=sp.name||"";
        if(S.status==="loading") return;
        if(S.status==="err"){ if(Date.now()-S.errT>60000) go(sp); return; }
        if(Date.now()-(S.ts||0)>TTL){ go(sp); return; }
        render(); return; }
      go(sp); }catch(e){} }
  function later(ms){ try{ clearTimeout(S.deb); S.deb=setTimeout(check, ms==null ? 350 : ms); }catch(e){} }

  function load(lat, lon, nom){ try{ lat=+lat; lon=+lon; if(!okPos(lat, lon)) return Promise.resolve(state()); inject(); S.seen=true; return go({ lat:lat, lon:lon, name:nom||"" }); }catch(e){ try{ return Promise.resolve(state()); }catch(e2){ return null; } } }
  function state(){ return { status:S.status, spot:S.spot ? { lat:S.spot.lat, lon:S.spot.lon, name:S.spot.name } : null, key:S.key, flat:!!S.flat, extremes:S.ext.slice(), swing:S.swing||0,
    step:S.data ? S.data.step : "", utcOffsetMs:S.data ? S.data.off : 0, fetchedAt:S.ts||0, fromCache:!!S.cache, visible:!!(S.el && !S.el.hidden) }; }

  // ---------- installation : sous la carte du spot, après le bouton de la carte 3D s'il est là ----------
  function inject(){ try{ if(S.el && S.el.parentNode) return; css();
      var card=document.getElementById("mtoSearchCard"); if(!card || !card.parentNode) return;
      var el=document.getElementById("lfmaCard");
      if(!el){ el=document.createElement("section"); el.id="lfmaCard"; el.className="lfma"; el.hidden=true; el.setAttribute("data-no-i18n", ""); el.setAttribute("aria-label", tx("h"));
        var ref=document.getElementById("lfmBtnMto"); if(!ref || ref.parentNode!==card.parentNode) ref=card;
        card.parentNode.insertBefore(el, ref.nextSibling); }
      S.el=el; watch(card);
    }catch(e){} }

  function watch(card){ try{ if(S.w) return; S.w=true;
      // le spot change : la météo réécrit lf.meteo.pos puis le libellé #mtoSpot
      try{ var sp=document.getElementById("mtoSpot"); if(sp && window.MutationObserver) new MutationObserver(function(){ later(); }).observe(sp, { childList:true, characterData:true, subtree:true }); }catch(e){}
      // changement d'univers (mer, terre, air)
      try{ if(window.MutationObserver) new MutationObserver(function(){ later(); }).observe(document.body, { attributes:true, attributeFilter:["class"] }); }catch(e){}
      // premier appel seulement quand l'onglet Météo est réellement affiché
      try{ if(window.IntersectionObserver){ new IntersectionObserver(function(en){ for(var i=0;i<en.length;i++){ if(en[i].isIntersecting || en[i].intersectionRatio>0){ if(!S.seen){ S.seen=true; later(50); } else later(); break; } } }).observe(card); }
        else { S.seen=true; later(50); } }catch(e){ S.seen=true; later(50); }
      try{ window.addEventListener("storage", function(ev){ if(!ev || !ev.key || ev.key==="lf.meteo.pos") later(); }); }catch(e){}
      try{ document.addEventListener("visibilitychange", function(){ if(!document.hidden) later(); }); }catch(e){}
      try{ if(window.LF_I18N && typeof window.LF_I18N.onChange==="function") window.LF_I18N.onChange(function(){ try{ render(); }catch(e){} }); }catch(e){}
      try{ setInterval(function(){ try{ if(!document.hidden && S.seen) check(); }catch(e){} }, 5*MIN); }catch(e){}   // le repère « maintenant » avance
    }catch(e){} }

  try{ window.LFMarees={ load:load, compute:compute, state:state, refresh:function(){ check(); return state(); } }; }catch(e){}
  try{ if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", inject); else inject(); setTimeout(inject, 1500); }catch(e){}
})();
