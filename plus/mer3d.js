/* Lite Foil — Carte 3D du spot (partie nautique)
   Relief de la côte en 3D, imagerie satellite, balisage et profondeurs indicatives.
   Fichier autonome : s'installe tout seul, ne lève pas d'erreur si un élément manque, supporte d'être chargé deux fois.
   Essai depuis la console : LFMer3d.open(43.09, 6.15)

   Sources et licences (vérifiées le 17/12/2026) :
   - Satellite : Esri World Imagery, même adresse que ulm/nav.js (mention « © Esri, Maxar, Earthstar Geographics »).
   - Relief : tuiles « terrarium » Mapzen / Tilezen sur AWS Open Data, même adresse que ulm/nav.js (mention Mapzen + sources).
   - Balises : OpenSeaMap, tuiles sous CC BY-SA 2.0, données OpenStreetMap sous ODbL.
       https://www.openseamap.org/index.php?L=1&id=faq — https://wiki.openseamap.org/wiki/h:En:OpenSeaMap_in_Website
   - Profondeurs en Europe : EMODnet Bathymetry (produit de l'Union européenne, CC BY 4.0).
       https://emodnet.ec.europa.eu/en/terms-use-emodnet-online-services-data-and-data-products
   - Profondeurs ailleurs : grille GEBCO (domaine public, source à citer, « NOT be used for navigation »).
       https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use
   Charge limitée sur les serveurs : aucune tuile préchargée ni gardée hors ligne, zoom plafonné,
   une couche éteinte ne demande aucune tuile. Profondeurs grossières : couleurs seulement, jamais de sonde chiffrée. */
(function(){
  "use strict";
  try{ if(window.LFMer3d && window.LFMer3d.open) return; }catch(e){ return; }

  var GL_URL="https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/5.6.0/maplibre-gl";
  var DEM="https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
  var SAT="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  var SEA="https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png";
  var EMO="https://tiles.emodnet-bathymetry.eu/latest/mean_multicolour/web_mercator/{z}/{x}/{y}.png";
  var GEB="https://wms.gebco.net/mapserv?service=WMS&version=1.3.0&request=GetMap&layers=GEBCO_LATEST&styles=&format=image/png&crs=EPSG:3857&width=256&height=256&bbox={bbox-epsg-3857}";
  var K="lf.mer3d.";
  var OFF="La carte 3D a besoin d'une connexion.";
  var AVIS="Carte indicative. Ne remplace pas une carte marine officielle.";

  var S={ el:null, map:null, ok:false, c:null, follow:true, v3:true, me:null, pin:null, drawT:0, dep:"", args:null, prev:null };
  var TR={ pts:[], on:false, i:null, last:null, lastT:0, spd:null, saveT:0 };

  function lget(k, d){ try{ var v=localStorage.getItem(K+k); return v==null ? d : v; }catch(e){ return d; } }
  function lset(k, v){ try{ localStorage.setItem(K+k, v); }catch(e){} }
  function num(v){ return typeof v==="number" && isFinite(v); }
  function okPos(lat, lon){ return num(lat) && num(lon) && Math.abs(lat)<=85 && Math.abs(lon)<=180 && !(lat===0 && lon===0); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; }); }
  function q(sel){ return S.el ? S.el.querySelector(sel) : null; }
  // zone couverte par EMODnet (mers d'Europe) ; ailleurs on se replie sur GEBCO
  function inEmo(lat, lon){ return lat>=24 && lat<=86 && lon>=-37 && lon<=44; }
  function isLive(){ return !!(TR.on && TR.last && Date.now()-TR.lastT<180000); }

  // ---------- habillage ----------
  function css(){ try{ if(document.getElementById("lfmCss")) return; var st=document.createElement("style"); st.id="lfmCss"; st.textContent=[
    "#lfmBtnMto.lfm-btn{margin:12px 0 12px;background:linear-gradient(135deg,#06181d 0%,#0b3138 52%,#0f6a6c 100%)!important;box-shadow:0 10px 24px rgba(6,40,46,.24)!important}",
    "#lfmBtnMto.lfm-btn .hu-ic{color:#5acdd1}#lfmBtnMto.lfm-btn .hu-ic svg{width:25px;height:25px}",
    "body.uni-terre #lfmBtnMto,body.uni-air #lfmBtnMto,#lfmBtnTrk[hidden]{display:none!important}",
    "#lfmBtnTrk{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;margin-top:10px;min-height:48px;border:0;border-radius:14px;cursor:pointer;font:inherit;font-weight:800;font-size:15px;color:#fff;background:linear-gradient(135deg,#06181d 0%,#0b3138 52%,#0f6a6c 100%)}",
    "#lfmBtnTrk svg{width:21px;height:21px;color:#5acdd1}",
    ".lfm-ov{position:fixed;inset:0;z-index:99998;background:#06181d;color:#fff;font-family:inherit;overscroll-behavior:contain;-webkit-user-select:none;user-select:none}",
    ".lfm-ov *{box-sizing:border-box}",
    "#lfmMap.lfm-map{position:absolute!important;top:0;left:0;right:0;bottom:0}",
    ".lfm-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 26px;background:linear-gradient(180deg,rgba(6,24,29,.86),rgba(6,24,29,0));pointer-events:none}",
    ".lfm-top>*{pointer-events:auto}",
    ".lfm-ti{flex:1;min-width:0;padding-top:3px}.lfm-ti b{display:block;font-size:16px;font-weight:800;line-height:1.2}.lfm-ti span{display:block;font-size:13px;color:#a9e6e8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".lfm-b{width:46px;height:46px;min-height:46px;padding:0;border-radius:14px;border:1px solid rgba(90,205,209,.38);background:rgba(6,24,29,.84);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;font:inherit;font-size:14px;font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,.3)}",
    ".lfm-b svg{width:22px;height:22px}.lfm-b.on{background:#0f6a6c;border-color:#5acdd1;color:#fff}.lfm-b:focus-visible,.lfm-sw input:focus-visible+i{outline:2px solid #5acdd1;outline-offset:2px}",
    ".lfm-side{position:absolute;right:12px;top:calc(env(safe-area-inset-top,0px) + 70px);display:flex;flex-direction:column;gap:8px}",
    ".lfm-chip{display:inline-flex;align-items:center;gap:7px;margin-top:7px;padding:5px 11px;border-radius:100px;background:rgba(15,106,108,.92);font-size:13px;font-weight:700}.lfm-chip[hidden]{display:none}",
    ".lfm-chip i{width:9px;height:9px;border-radius:50%;background:#ff5a5a;animation:lfmP 1.4s infinite}",
    "@keyframes lfmP{0%,100%{opacity:1}50%{opacity:.35}}",
    ".lfm-pan{position:absolute;right:66px;top:calc(env(safe-area-inset-top,0px) + 70px);width:min(290px,calc(100vw - 84px));max-height:calc(100vh - 190px);overflow:auto;padding:12px 13px;border-radius:16px;border:1px solid rgba(90,205,209,.38);background:rgba(6,24,29,.95);box-shadow:0 10px 26px rgba(0,0,0,.42)}.lfm-pan[hidden]{display:none}",
    ".lfm-pan h4{margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#5acdd1}",
    ".lfm-sw{display:flex;align-items:center;gap:11px;padding:9px 0;cursor:pointer;border-top:1px solid rgba(255,255,255,.1)}.lfm-sw:first-of-type{border-top:0}",
    ".lfm-sw input{position:absolute;opacity:0;width:1px;height:1px}",
    ".lfm-sw i{flex:none;width:44px;height:26px;border-radius:26px;background:#33484d;position:relative;transition:background .15s}.lfm-sw i:after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s}",
    ".lfm-sw input:checked+i{background:#19b3ad}.lfm-sw input:checked+i:after{transform:translateX(18px)}",
    ".lfm-sw span{flex:1;min-width:0}.lfm-sw b{display:block;font-size:15px;font-weight:700}.lfm-sw small{display:block;font-size:12px;color:#a9c4c7;line-height:1.3}",
    ".lfm-leg{margin:6px 0 0;font-size:12px;line-height:1.4;color:#cfe3e5}",
    ".lfm-cr{position:absolute;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);max-width:min(430px,calc(100vw - 16px));padding:7px 10px;border-radius:12px;background:rgba(6,24,29,.82);font-size:10.5px;line-height:1.35;color:#d7e6e8;pointer-events:none}",
    ".lfm-cr b{display:block;font-size:12px;color:#fff;margin-bottom:2px}",
    ".lfm-off{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 96px);padding:8px 13px;border-radius:100px;background:#c97d00;color:#fff;font-size:13px;font-weight:700;white-space:nowrap}.lfm-off[hidden]{display:none}",
    ".lfm-msg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(320px,calc(100vw - 48px));padding:18px 16px;border-radius:18px;border:1px solid rgba(90,205,209,.38);background:rgba(6,24,29,.95);text-align:center;font-size:15px;font-weight:600;line-height:1.4}.lfm-msg[hidden]{display:none}",
    ".lfm-msg button{display:block;width:100%;margin-top:13px;min-height:46px;border:0;border-radius:13px;background:#19b3ad;color:#04262a;font:inherit;font-weight:800;font-size:15px;cursor:pointer}.lfm-msg button[hidden]{display:none}",
    ".lfm-me{width:20px;height:20px;border-radius:50%;background:#19e0d6;border:3px solid #fff;box-shadow:0 0 0 6px rgba(25,224,214,.3),0 2px 6px rgba(0,0,0,.5)}",
    ".lfm-pin{width:16px;height:16px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#5acdd1;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.5)}",
    "@media (prefers-reduced-motion:reduce){.lfm-chip i{animation:none}.lfm-sw i,.lfm-sw i:after{transition:none}}"
  ].join("\n"); document.head.appendChild(st); }catch(e){} }

  var IC={
    map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l5-9 4 6 3-4 6 7z"/><path d="M2 21c2 0 2-1.4 4-1.4S8 21 10 21s2-1.4 4-1.4 2 1.4 4 1.4 2-1.4 4-1.4"/></svg>',
    x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    minus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
    center:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>',
    lay:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>'
  };

  // ---------- MapLibre : chargé comme dans ulm/nav.js, réutilisé s'il est déjà là ----------
  function glLoad(cb){ if(window.maplibregl) return cb(true); var done=false, fin=function(ok){ if(done) return; done=true; try{ cb(ok); }catch(e){} };
    try{
      if(!document.querySelector('link[href="'+GL_URL+'.css"]')){ var l=document.createElement("link"); l.rel="stylesheet"; l.href=GL_URL+".css"; document.head.appendChild(l); }
      var sc=document.createElement("script"); sc.src=GL_URL+".js"; sc.onload=function(){ fin(!!window.maplibregl); }; sc.onerror=function(){ fin(false); }; document.head.appendChild(sc);
    }catch(e){ fin(false); }
    setTimeout(function(){ fin(!!window.maplibregl); }, 9000); }

  // ---------- sortie en cours : position et trace en direct ----------
  function onPos(e){ try{ var d=e && e.detail; if(!d) return; var lat=+d.lat, lon=+d.lon; if(!okPos(lat, lon)) return;
      var i=num(d.i) ? d.i : null;
      if(!TR.on || (i!=null && i<=1) || (i!=null && TR.i!=null && i<TR.i)) TR.pts=[];   // nouvelle sortie : on repart d'une trace vide
      TR.on=true; TR.i=i; TR.last={ lat:lat, lon:lon }; TR.lastT=Date.now(); TR.spd=(d.speed!=null && isFinite(+d.speed)) ? +d.speed : null;
      var n=TR.pts.length, p=n ? TR.pts[n-1] : null;
      if(!p || Math.abs(p[0]-lon)>0.00002 || Math.abs(p[1]-lat)>0.00002) TR.pts.push([lon, lat]);
      if(TR.pts.length>6000) TR.pts=TR.pts.filter(function(_, k){ return k%2===0; });
      if(Date.now()-TR.saveT>30000){ TR.saveT=Date.now(); lset("pos", JSON.stringify({ lat:+lat.toFixed(4), lon:+lon.toFixed(4), t:TR.saveT })); }
      if(d.milieu) trkSync(d.milieu);
      if(S.map) live(false);
    }catch(err){} }
  function onStop(){ try{ TR.on=false; TR.i=null; if(S.map) live(true); }catch(e){} }

  function live(force){ try{ if(!S.map || !S.ok) return; var now=Date.now(); if(!force && now-S.drawT<1000) return; S.drawT=now;
      var src=S.map.getSource("lfm-tr"); if(src) src.setData({ type:"Feature", properties:{}, geometry:{ type:"LineString", coordinates:TR.pts.length>1 ? TR.pts : [] } });
      var ch=q("#lfmChip"), on=isLive();
      if(ch){ ch.hidden=!on; if(on){ var tx=q("#lfmChipTx"); if(tx) tx.textContent="En direct"+(TR.spd!=null ? " · "+Math.round(TR.spd)+" km/h" : ""); } }
      if(TR.last){ if(!S.me){ var e=document.createElement("div"); e.className="lfm-me"; e.setAttribute("aria-label","Ta position"); S.me=new window.maplibregl.Marker({ element:e }).setLngLat([TR.last.lon, TR.last.lat]).addTo(S.map); }
        else S.me.setLngLat([TR.last.lon, TR.last.lat]);
        if(on && S.follow) S.map.easeTo({ center:[TR.last.lon, TR.last.lat], duration:800 }); }
    }catch(e){} }

  // ---------- calques ----------
  function vis(id, on){ try{ if(S.map && S.map.getLayer(id)) S.map.setLayoutProperty(id, "visibility", on ? "visible" : "none"); }catch(e){} }
  function sync(){ try{ if(!S.map) return; var sea=lget("sea","1")==="1", dep=lget("dep","1")==="1", c=S.map.getCenter(), emo=inEmo(c.lat, c.lng);
      S.dep = dep ? (emo ? "emo" : "geb") : "";
      if(S.ok){ vis("lfm-sea", sea); vis("lfm-emo", S.dep==="emo"); vis("lfm-geb", S.dep==="geb"); }
      var a=["Satellite © Esri, Maxar, Earthstar Geographics", "Relief : Mapzen, USGS, SRTM (Terrain Tiles, AWS)"];
      if(sea) a.push("Balises © OpenSeaMap (CC BY-SA 2.0), données © contributeurs OpenStreetMap (ODbL)");
      if(S.dep==="emo") a.push("Profondeurs : EMODnet Bathymetry, produit de l'Union européenne (CC BY 4.0)");
      if(S.dep==="geb") a.push("Profondeurs : GEBCO Compilation Group, grille GEBCO (non destinée à la navigation)");
      var cr=q("#lfmCrTx"); if(cr) cr.textContent=a.join(" · ");
      var ds=q("#lfmDepSrc"); if(ds) ds.textContent = emo ? "EMODnet (Europe), maille d'environ 100 m" : "GEBCO (monde), maille d'environ 450 m";
    }catch(e){} }

  function set3d(on, anim){ try{ S.v3=!!on; lset("v3", on ? "1" : "0"); var b=q('[data-lfm="v3d"]');
      if(b){ b.textContent = on ? "3D" : "2D"; b.classList.toggle("on", !!on); b.setAttribute("aria-pressed", on ? "true" : "false"); b.setAttribute("aria-label", on ? "Vue 3D active, passer en 2D" : "Vue 2D active, passer en 3D"); }
      if(!S.map || !S.ok) return;
      try{ S.map.setTerrain(on ? { source:"dem", exaggeration:1.5 } : null); }catch(e){}
      var o={ pitch:on ? 62 : 0, bearing:on ? S.map.getBearing() : 0, duration:anim===false ? 0 : 600 }; S.map.easeTo(o);
    }catch(e){} }

  function recenter(){ try{ if(!S.map) return; S.follow=true; var b=q('[data-lfm="center"]'); if(b) b.classList.add("on");
      var c=isLive() ? TR.last : S.c; if(c) S.map.easeTo({ center:[c.lon, c.lat], zoom:Math.max(S.map.getZoom(), 11.5), duration:700 }); }catch(e){} }

  // ---------- messages ----------
  function msg(t, retry){ try{ var m=q("#lfmMsg"); if(!m) return; if(!t){ m.hidden=true; return; } var x=q("#lfmMsgTx"); if(x) x.textContent=t; var r=q('[data-lfm="retry"]'); if(r) r.hidden=!retry; m.hidden=false; }catch(e){} }
  function net(){ try{ if(!S.el) return; var off=navigator.onLine===false, o=q("#lfmOff"); if(o) o.hidden=!(off && S.map); if(off && !S.map) msg(OFF, true); }catch(e){} }

  // ---------- la carte ----------
  function mk(){ var G=window.maplibregl, c=S.c, host=q("#lfmMap"); if(!G || !host || !c) throw new Error("lfm");
    S.v3=lget("v3","1")==="1";
    var none={ visibility:"none" };
    var style={ version:8,
      sources:{
        sat:{ type:"raster", tiles:[SAT], tileSize:256, maxzoom:17 },
        dem:{ type:"raster-dem", tiles:[DEM], tileSize:256, maxzoom:11, encoding:"terrarium" },
        dem2:{ type:"raster-dem", tiles:[DEM], tileSize:256, maxzoom:11, encoding:"terrarium" },
        emo:{ type:"raster", tiles:[EMO], tileSize:256, minzoom:3, maxzoom:10 },
        geb:{ type:"raster", tiles:[GEB], tileSize:256, maxzoom:7 },
        sea:{ type:"raster", tiles:[SEA], tileSize:256, minzoom:9, maxzoom:16 } },
      layers:[
        { id:"bg", type:"background", paint:{ "background-color":"#0a1220" } },
        { id:"sat", type:"raster", source:"sat" },
        { id:"hs", type:"hillshade", source:"dem2", paint:{ "hillshade-exaggeration":0.3 } },
        { id:"lfm-emo", type:"raster", source:"emo", layout:none, paint:{ "raster-opacity":0.6, "raster-hue-rotate":180 } },
        { id:"lfm-geb", type:"raster", source:"geb", layout:none, paint:{ "raster-opacity":0.45 } },
        { id:"lfm-sea", type:"raster", source:"sea", minzoom:9, layout:none } ],
      sky:{ "sky-color":"#6fb1ff", "horizon-color":"#e6f1ff", "fog-color":"#dfeaf5", "sky-horizon-blend":0.6, "horizon-fog-blend":0.7, "fog-ground-blend":0.4 } };
    if(S.v3) style.terrain={ source:"dem", exaggeration:1.5 };
    var map=new G.Map({ container:host, attributionControl:false, center:[c.lon, c.lat], zoom:12.2, pitch:S.v3 ? 62 : 0, bearing:0, maxPitch:75, minZoom:4, maxZoom:15.5, fadeDuration:100, refreshExpiredTiles:false, style:style });
    S.map=map;
    map.on("error", function(){});   // une tuile absente (mer vide, hors zone) ne doit rien casser
    map.on("load", function(){ try{ if(S.map!==map) return;
        map.addSource("lfm-tr", { type:"geojson", data:{ type:"FeatureCollection", features:[] } });
        map.addLayer({ id:"lfm-trb", type:"line", source:"lfm-tr", layout:{ "line-cap":"round", "line-join":"round" }, paint:{ "line-color":"#04262a", "line-width":7, "line-opacity":0.6 } });
        map.addLayer({ id:"lfm-tr", type:"line", source:"lfm-tr", layout:{ "line-cap":"round", "line-join":"round" }, paint:{ "line-color":"#19e0d6", "line-width":3.5 } });
        var pe=document.createElement("div"); pe.className="lfm-pin"; S.pin=new G.Marker({ element:pe, anchor:"bottom-left" }).setLngLat([c.lon, c.lat]).addTo(map);
        S.ok=true; msg(""); sync(); live(true); net();
      }catch(e){} });
    map.on("dragstart", function(){ S.follow=false; var b=q('[data-lfm="center"]'); if(b) b.classList.remove("on"); });
    map.on("moveend", function(){ sync(); });
  }

  function start(c){ S.c=c; try{ var s=q("#lfmSub"); if(s) s.textContent=c.name || "Autour de ta position"; }catch(e){}
    if(navigator.onLine===false){ msg(OFF, true); return; }
    msg("Chargement de la carte 3D…");
    glLoad(function(ok){ if(!S.el || S.map) return; if(!ok){ msg(OFF, true); return; }
      try{ mk(); set3d(S.v3, false); sync(); }
      catch(e){ try{ if(S.map) S.map.remove(); }catch(e2){} S.map=null; S.ok=false; msg("La carte 3D n'est pas disponible sur cet appareil."); } }); }

  // spot choisi dans la météo, sinon dernière position connue ; on ne redemande le GPS que si rien n'est connu
  function known(){ try{ if(isLive()) return { lat:TR.last.lat, lon:TR.last.lon, name:"Ta sortie en cours" }; }catch(e){}
    try{ var p=JSON.parse(localStorage.getItem("lf.meteo.pos")||"null"); if(p){ var la=+p.lat, lo=+(p.lng!=null ? p.lng : p.lon); if(okPos(la, lo)) return { lat:la, lon:lo, name:p.name||"" }; } }catch(e){}
    try{ if(TR.last) return { lat:TR.last.lat, lon:TR.last.lon, name:"Ta dernière position" }; }catch(e){}
    try{ var k=JSON.parse(lget("pos","null")); if(k && okPos(+k.lat, +k.lon)) return { lat:+k.lat, lon:+k.lon, name:"Ta dernière position" }; }catch(e){}
    return null; }

  function build(){ css(); var el=document.createElement("div"); el.id="lfmOv"; el.className="lfm-ov"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-label","Carte 3D du spot");
    var sea=lget("sea","1")==="1", dep=lget("dep","1")==="1";
    el.innerHTML=
      '<div id="lfmMap" class="lfm-map"></div>'+
      '<div class="lfm-top"><div class="lfm-ti"><b>Carte 3D du spot</b><span id="lfmSub"></span><div class="lfm-chip" id="lfmChip" hidden><i></i><span id="lfmChipTx">En direct</span></div></div>'+
        '<button type="button" class="lfm-b" data-lfm="close" aria-label="Fermer la carte 3D">'+IC.x+'</button></div>'+
      '<div class="lfm-side">'+
        '<button type="button" class="lfm-b" data-lfm="lay" aria-label="Calques" aria-expanded="false">'+IC.lay+'</button>'+
        '<button type="button" class="lfm-b on" data-lfm="v3d" aria-pressed="true">3D</button>'+
        '<button type="button" class="lfm-b on" data-lfm="center" aria-label="Recentrer">'+IC.center+'</button>'+
        '<button type="button" class="lfm-b" data-lfm="zin" aria-label="Zoomer">'+IC.plus+'</button>'+
        '<button type="button" class="lfm-b" data-lfm="zout" aria-label="Dézoomer">'+IC.minus+'</button></div>'+
      '<div class="lfm-pan" id="lfmPan" hidden><h4>Calques</h4>'+
        '<label class="lfm-sw"><input type="checkbox" data-lfm-l="sea"'+(sea?" checked":"")+'><i></i><span><b>Balises</b><small>OpenSeaMap, visibles en zoomant sur la côte</small></span></label>'+
        '<label class="lfm-sw"><input type="checkbox" data-lfm-l="dep"'+(dep?" checked":"")+'><i></i><span><b>Profondeurs indicatives</b><small id="lfmDepSrc">EMODnet (Europe)</small></span></label>'+
        '<p class="lfm-leg">Les couleurs changent par tranche de profondeur (en Europe : turquoise pour les petits fonds, puis bleu en descendant). Données grossières : aucune sonde précise, ne t\'y fie pas pour passer sur un haut-fond.</p></div>'+
      '<div class="lfm-off" id="lfmOff" hidden>Hors connexion : la carte ne se met plus à jour</div>'+
      '<div class="lfm-cr"><b>'+esc(AVIS)+'</b><span id="lfmCrTx"></span></div>'+
      '<div class="lfm-msg" id="lfmMsg" role="status" hidden><span id="lfmMsgTx"></span><button type="button" data-lfm="retry" hidden>Réessayer</button></div>';
    el.addEventListener("click", function(ev){ try{ var t=ev.target, b=t && t.closest ? t.closest("[data-lfm]") : null;
        if(!b){ var pn=q("#lfmPan"); if(pn && !pn.hidden && !(t.closest && t.closest("#lfmPan"))) panel(false); return; }
        var a=b.getAttribute("data-lfm");
        if(a==="close") return close();
        if(a==="retry"){ var g=S.args||[]; close(); return open(g[0], g[1], g[2]); }
        if(a==="lay") return panel(q("#lfmPan").hidden);
        if(a==="v3d") return set3d(!S.v3);
        if(a==="center") return recenter();
        if(a==="zin" && S.map) return S.map.zoomIn();
        if(a==="zout" && S.map) return S.map.zoomOut();
      }catch(e){} });
    el.addEventListener("change", function(ev){ try{ var k=ev.target && ev.target.getAttribute && ev.target.getAttribute("data-lfm-l"); if(!k) return; lset(k, ev.target.checked ? "1" : "0"); sync(); }catch(e){} });
    document.body.appendChild(el); S.el=el; }
  function panel(on){ try{ var p=q("#lfmPan"), b=q('[data-lfm="lay"]'); if(p) p.hidden=!on; if(b){ b.classList.toggle("on", !!on); b.setAttribute("aria-expanded", on ? "true" : "false"); } }catch(e){} }

  function onKey(e){ try{ if(S.el && (e.key==="Escape" || e.key==="Esc")) close(); }catch(err){} }

  function open(lat, lon, name){ try{
      lat=(lat==null||lat==="") ? NaN : +lat; lon=(lon==null||lon==="") ? NaN : +lon;
      if(S.el){ if(okPos(lat, lon)){ S.c={ lat:lat, lon:lon, name:name||"" }; if(S.map){ S.map.jumpTo({ center:[lon, lat] }); if(S.pin) S.pin.setLngLat([lon, lat]); } } return; }
      S.args=[okPos(lat, lon) ? lat : null, okPos(lat, lon) ? lon : null, name]; S.follow=true; S.prev=document.activeElement;
      build(); document.addEventListener("keydown", onKey);
      try{ var cb=q('[data-lfm="close"]'); if(cb) cb.focus(); }catch(e){}
      if(navigator.onLine===false){ msg(OFF, true); return; }
      var c=okPos(lat, lon) ? { lat:lat, lon:lon, name:name||"" } : known();
      if(c) return start(c);
      if(!navigator.geolocation){ msg("Choisis d'abord un spot dans l'onglet Météo : la carte 3D s'ouvrira dessus."); return; }
      msg("Recherche de ta position…");
      navigator.geolocation.getCurrentPosition(function(g){ try{ if(!S.el || S.map) return; start({ lat:g.coords.latitude, lon:g.coords.longitude, name:"Autour de ta position" }); }catch(e){} },
        function(){ msg("Position introuvable. Choisis un spot dans l'onglet Météo, puis rouvre la carte 3D."); }, { enableHighAccuracy:false, timeout:12000, maximumAge:600000 });
    }catch(e){ try{ msg("La carte 3D n'est pas disponible sur cet appareil."); }catch(e2){} } }

  function close(){ try{ document.removeEventListener("keydown", onKey); }catch(e){}
    try{ if(S.me) S.me.remove(); if(S.pin) S.pin.remove(); }catch(e){}
    try{ if(S.map) S.map.remove(); }catch(e){}
    try{ if(S.el && S.el.parentNode) S.el.parentNode.removeChild(S.el); }catch(e){}
    var pv=S.prev; S.el=null; S.map=null; S.ok=false; S.me=null; S.pin=null; S.c=null; S.dep=""; S.prev=null;
    try{ if(pv && pv.focus) pv.focus(); }catch(e){} }

  // ---------- boutons « Carte 3D » dans la météo du spot et sous la carte en direct du suivi ----------
  function trkSync(m){ try{ var b=document.getElementById("lfmBtnTrk"); if(!b) return;
      if(!m){ var s=document.querySelector('#phSeg button[aria-selected="true"]'); m=s ? s.getAttribute("data-m") : ""; }
      b.hidden=!!(m && m!=="mer"); }catch(e){} }
  function inject(){ try{ css();
      var card=document.getElementById("mtoSearchCard");
      if(card && card.parentNode && !document.getElementById("lfmBtnMto")){ var b=document.createElement("button"); b.type="button"; b.id="lfmBtnMto"; b.className="home-ulm lfm-btn";
        b.innerHTML='<span class="hu-ic">'+IC.map+'</span><span class="hu-tx"><b>Carte 3D du spot</b><small>Relief de la côte, balises et profondeurs indicatives</small></span><span class="hu-go">›</span>';
        b.addEventListener("click", function(){ open(); }); card.parentNode.insertBefore(b, card.nextSibling); }
      var stl=document.getElementById("btnStlMap"), wrap=document.getElementById("mapWrap"), par=stl ? stl.parentNode : (wrap ? wrap.parentNode : null);
      if(par && !document.getElementById("lfmBtnTrk")){ var t=document.createElement("button"); t.type="button"; t.id="lfmBtnTrk";
        t.innerHTML=IC.map+'<span>Carte 3D du spot</span>'; t.addEventListener("click", function(){ open(); });
        if(stl) par.insertBefore(t, stl); else par.appendChild(t);
        var seg=document.getElementById("phSeg"); if(seg) seg.addEventListener("click", function(){ setTimeout(function(){ trkSync(); }, 60); });
        trkSync(); }
    }catch(e){} }

  try{ document.addEventListener("lf-trk-pos", onPos); document.addEventListener("lf-trk-stop", onStop); }catch(e){}
  try{ window.addEventListener("offline", net); window.addEventListener("online", function(){ try{ net(); if(S.el && !S.map && S.c){ start(S.c); } }catch(e){} }); }catch(e){}
  try{ if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", inject); else inject(); setTimeout(inject, 1500); }catch(e){}

  try{ window.LFMer3d={ open:open, close:close, isOpen:function(){ return !!S.el; } }; }catch(e){}
})();
