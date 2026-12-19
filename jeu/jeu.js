/* Lite Foil — Course 3D (jeu). Création originale Lite Foil : mer, ciel, côte et planche dessinés par programme,
   aucune image ni donnée de tiers. Fichier autonome servi par jeu/index.html, ne touche à rien d'autre dans l'appli.
   Temps et fantôme gardés sur l'appareil (localStorage « lf.jeu.* »). Rien n'est envoyé sur Internet.
   Rendu : reflets réels du décor dans l'eau, lumière du ciel sur les matières, ombres, halo lumineux et étalonnage des couleurs. */
(function(){
"use strict";
var $=function(id){ return document.getElementById(id); };
var LG=(function(){ var l=""; try{ l=localStorage.getItem("lf.lang")||localStorage.getItem("lang")||""; }catch(e){} l=(l||navigator.language||"fr").slice(0,2).toLowerCase(); return (l==="en"||l==="es") ? l : "fr"; })();
var TX={
 fr:{ title:"Course 3D", intro:"Tu pars couché sur la planche. Accélère : tu te lèves vers 10 km/h, puis la planche décolle. Passe les bouées dans l'ordre. Ne coupe jamais les gaz d'un coup : tu passes par-dessus.", go:"Jouer", tiltOn:"Direction : en penchant le téléphone", tiltOff:"Direction : au pouce (à gauche de l'écran)", how:"Téléphone : le joystick. Haut pour avancer, bas pour ralentir, côtés pour tourner. Ordinateur : flèches du clavier.", best:"Ton meilleur temps : ", noBest:"Pas encore de temps.", gate:"BOUÉE", fin:"Arrivée", end:"Terminé", rec:"Nouveau record !", again:"Rejouer", back:"Retour à l'appli", go2:"PARTEZ", gaz:"GAZ", foil:"EN VOL", hull:"SUR L'EAU", gold:"Or", silver:"Argent", bronze:"Bronze", spotNote:"Décor inspiré du lieu, pas une carte exacte", spd:"Vitesse de pointe : ", srcOk:"marque imaginaire du jeu", srcNo:"marque imaginaire du jeu", hit:"Bouée touchée !", fall:"Chute ! Relâche les gaz en douceur", vent:"Décrochage !", land:"Échoué", wrong:"Bouée manquée", err:"3D indisponible", errP:"Cet appareil ne permet pas d'afficher la 3D." },
 en:{ title:"3D Race", intro:"You start lying on the board. Accelerate: you get up around 10 km/h, then the board takes off. Pass the buoys in order. Never cut the throttle at once: you go over the front.", go:"Play", tiltOn:"Steering: tilt the phone", tiltOff:"Steering: thumb (left side of the screen)", how:"Phone: the joystick. Up to go, down to slow, sides to turn. Computer: arrow keys.", best:"Your best time: ", noBest:"No time yet.", gate:"BUOY", fin:"Finish", end:"Finished", rec:"New record!", again:"Play again", back:"Back to the app", go2:"GO", gaz:"THROTTLE", foil:"FLYING", hull:"ON WATER", gold:"Gold", silver:"Silver", bronze:"Bronze", spotNote:"Scenery inspired by the place, not an exact map", spd:"Top speed: ", srcOk:"fictional in-game brand", srcNo:"fictional in-game brand", hit:"You hit a buoy!", fall:"Fall! Ease off the throttle gently", vent:"Foil breach!", land:"Aground", wrong:"Missed buoy", err:"3D unavailable", errP:"This device cannot display 3D." },
 es:{ title:"Carrera 3D", intro:"Sales tumbado en la tabla. Acelera: te levantas hacia 10 km/h y la tabla despega. Pasa las boyas en orden. Nunca cortes el gas de golpe: sales por delante.", go:"Jugar", tiltOn:"Dirección: inclinando el teléfono", tiltOff:"Dirección: con el pulgar (izquierda de la pantalla)", how:"Teléfono: el joystick. Arriba para avanzar, abajo para frenar, lados para girar. Ordenador: flechas del teclado.", best:"Tu mejor tiempo: ", noBest:"Aún sin tiempo.", gate:"BOYA", fin:"Meta", end:"Terminado", rec:"¡Nuevo récord!", again:"Otra vez", back:"Volver a la app", go2:"YA", gaz:"GAS", foil:"EN VUELO", hull:"EN EL AGUA", gold:"Oro", silver:"Plata", bronze:"Bronce", spotNote:"Decorado inspirado en el lugar, no un mapa exacto", spd:"Velocidad punta: ", srcOk:"marca imaginaria del juego", srcNo:"marca imaginaria del juego", hit:"¡Boya tocada!", fall:"¡Caída! Suelta el gas con suavidad", vent:"¡Ventilación!", land:"Varado", wrong:"Boya saltada", err:"3D no disponible", errP:"Este dispositivo no puede mostrar 3D." }
}[LG];
function fail(){ $("errT").textContent=TX.err; $("errP").textContent=TX.errP; $("pErr").hidden=false; $("pStart").hidden=true; }
if(!window.THREE){ fail(); return; }
/* Spots : décors inspirés des lieux, dessinés par programme (aucune carte ni photo). Même parcours partout. */
var SPOTS=(function(){ var B={ hor:[0.62,0.76,0.90], zen:[0.07,0.27,0.66], cloud:0.66, sun:[-0.50,0.36,-0.66], sunC:0xffedd2, sunI:3.1, deep:[0.003,0.055,0.115], shal:[0.015,0.36,0.34], lag:[0.30,0.62,0.52], wav:1, rel:1, hmax:300, cliff:0, bw:10, rs:0.62,
    sand:[0.86,0.78,0.60], veg:[0.13,0.22,0.07], dry:[0.30,0.20,0.08], rock:[0.60,0.54,0.46], tree:{ n:4200, thr:0.58, hmax:235, col:[0.10,0.21,0.065] }, palm:0, cyp:420, islH:46,
    b:{ n:190, sp:430, sl:2.6, hm:60, tw:0, th:0, roof:0xa8502f, pal:[0xf3ead8, 0xf0d9b0, 0xe9c9a0, 0xfaf5ea, 0xe6b98f, 0xe8a98a] } };
  function mk(o){ var r={}, k; for(k in B) r[k]=B[k]; for(k in o) r[k]=o[k]; return r; }
  var TROP={ zen:[0.06,0.30,0.72], deep:[0.004,0.075,0.17], shal:[0.03,0.52,0.50], lag:[0.42,0.82,0.72] };
  return [
   mk({ id:"canet", n:{ fr:"Canet-en-Roussillon · le port", en:"Canet-en-Roussillon · harbour", es:"Canet-en-Roussillon · el puerto" }, port:1, wav:0.3, rel:0.10, hmax:35, bw:45, sand:[0.90,0.82,0.62], tree:{ n:1500, thr:0.56, hmax:235, col:[0.10,0.21,0.065] }, cyp:60, islH:0,
        b:{ n:260, sp:800, sl:2.6, hm:60, tw:0.14, th:24, roof:0xb5532e, pal:[0xfaf5ea, 0xf3ead8, 0xf0e2c8, 0xe9d2b0, 0xffffff] } }),
   mk({ id:"nice", n:{ fr:"Nice" }, rel:0.8, hmax:260, bw:14, sand:[0.63,0.63,0.61], cyp:300, islH:0,
        b:{ n:230, sp:560, sl:3.2, hm:70, tw:0.08, th:26, roof:0xb5532e, pal:[0xf0c987, 0xe8a96b, 0xf3d9a0, 0xe9b08a, 0xf5e6c8, 0xd98a6a] } }),
   mk({ id:"monaco", n:{ fr:"Monaco" }, rs:1.15, rel:1.5, hmax:420, bw:0, tree:{ n:2500, thr:0.58, hmax:330, col:[0.10,0.21,0.065] }, cyp:200, islH:0,
        b:{ n:320, sp:520, sl:7, hm:150, tw:0.38, th:46, roof:0xa8502f, pal:[0xe9dcc4, 0xdccbb0, 0xcdbfa8, 0xefe6d2, 0xb9c4cb, 0xe0bd92, 0xd9a98a] } }),
   mk({ id:"egypte", n:{ fr:"Égypte · mer Rouge", en:"Egypt · Red Sea", es:"Egipto · mar Rojo" }, hor:[0.80,0.80,0.77], zen:[0.10,0.33,0.72], cloud:1.25, sun:[-0.35,0.62,-0.50], sunI:3.4, deep:[0.004,0.07,0.16], shal:[0.02,0.50,0.50], lag:[0.42,0.82,0.72], wav:0.6,
        rel:0.9, hmax:260, bw:22, sand:[0.88,0.76,0.55], veg:[0.62,0.47,0.30], dry:[0.14,0.12,0.08], rock:[0.66,0.46,0.32], tree:{ n:0, thr:9, hmax:0, col:[0,0,0] }, palm:240, cyp:0, islH:9,
        b:{ n:120, sp:500, sl:2.6, hm:40, tw:0.10, th:16, roof:0, pal:[0xf5efe2, 0xeadfc8, 0xe3d2b0, 0xfaf7ee] } }),
   mk({ id:"martinique", n:{ fr:"Martinique" }, rs:1.25, zen:TROP.zen, cloud:0.56, deep:TROP.deep, shal:[0.02,0.42,0.40], lag:[0.32,0.72,0.62], rel:1.5, hmax:420, bw:16, sand:[0.50,0.44,0.36], veg:[0.07,0.24,0.07], dry:[0.10,0.12,0.03], rock:[0.36,0.33,0.30],
        tree:{ n:4200, thr:0.50, hmax:380, col:[0.06,0.24,0.07] }, palm:520, cyp:0, islH:40, b:{ n:150, sp:430, sl:3, hm:60, tw:0, th:0, roof:0xb23a2a, pal:[0xf7e9c9, 0xf2b6a0, 0x9fd3c7, 0xf6d55c, 0xe98074, 0xffffff, 0x8ecae6] } }),
   mk({ id:"guadeloupe", n:{ fr:"Guadeloupe" }, zen:TROP.zen, cloud:0.60, deep:TROP.deep, shal:TROP.shal, lag:[0.46,0.86,0.76], wav:0.7, rel:0.6, hmax:200, bw:30, sand:[0.95,0.90,0.78], veg:[0.08,0.25,0.07], dry:[0.10,0.12,0.03],
        tree:{ n:3000, thr:0.53, hmax:190, col:[0.06,0.24,0.07] }, palm:700, cyp:0, islH:12, b:{ n:110, sp:430, sl:2.6, hm:60, tw:0, th:0, roof:0xc0442e, pal:[0xf7e9c9, 0xf2b6a0, 0x9fd3c7, 0xf6d55c, 0xffffff, 0x8ecae6] } }),
   mk({ id:"angleterre", n:{ fr:"Angleterre", en:"England", es:"Inglaterra" }, hor:[0.72,0.76,0.80], zen:[0.28,0.42,0.62], cloud:0.42, sun:[-0.45,0.30,-0.60], sunC:0xfff1e0, sunI:2.5, deep:[0.010,0.07,0.09], shal:[0.06,0.22,0.20], lag:[0.30,0.42,0.38], wav:1.5,
        rel:0.18, hmax:90, cliff:34, bw:10, sand:[0.70,0.66,0.58], veg:[0.16,0.34,0.10], dry:[0.06,0.06,0.02], rock:[0.90,0.89,0.85], tree:{ n:900, thr:0.62, hmax:90, col:[0.08,0.20,0.06] }, cyp:0, islH:0,
        b:{ n:90, sp:430, sl:2.6, hm:70, tw:0, th:0, roof:0x4a4f57, pal:[0xf2efe8, 0xd9d4c8, 0xb9654a, 0xc9b79c, 0xe8e4da] } }),
   mk({ id:"usa", n:{ fr:"États-Unis · Floride", en:"USA · Florida", es:"EE. UU. · Florida" }, zen:TROP.zen, deep:[0.004,0.08,0.18], shal:[0.03,0.50,0.50], lag:[0.40,0.80,0.72], wav:0.8, rel:0.05, hmax:20, bw:55, sand:[0.93,0.88,0.76],
        tree:{ n:600, thr:0.56, hmax:60, col:[0.08,0.24,0.07] }, palm:650, cyp:0, islH:0, b:{ n:300, sp:900, sl:2.6, hm:40, tw:0.6, th:95, roof:0, pal:[0xf4f6f8, 0xcfe3ee, 0x9fc4d6, 0xe8eef2, 0xf7efe0, 0x7fb0c9] } }),
   mk({ id:"dubai", n:{ fr:"Dubaï · canaux", en:"Dubai · canals", es:"Dubái · canales" }, city:1, hor:[0.82,0.80,0.74], zen:[0.12,0.34,0.70], cloud:1.3, sun:[-0.42,0.50,-0.55], sunC:0xffe6c4, sunI:3.4, deep:[0.006,0.16,0.20], shal:[0.02,0.46,0.46], lag:[0.40,0.78,0.70], wav:0.35,
        rel:0.05, hmax:20, bw:60, sand:[0.88,0.78,0.58], veg:[0.66,0.52,0.34], dry:[0.12,0.10,0.07], rock:[0.66,0.48,0.34], tree:{ n:0, thr:9, hmax:0, col:[0,0,0] }, palm:0, cyp:0, islH:0,
        b:{ n:0, sp:430, sl:2.6, hm:40, tw:0, th:0, roof:0, pal:[0xdfeaf0, 0x9fc4d6, 0x7fa8c4, 0xe9e2d0, 0xc8d6de, 0x5f8fb0, 0xf2ead8] } }) ]; })();
var DUEL=(function(){ var m=/^#defi-([a-z]+)-([0-2])-(\d{3,6})-(.{0,40})$/.exec(location.hash||""); if(!m) return null; var nm=""; try{ nm=decodeURIComponent(m[4]); }catch(e){} nm=nm.replace(/[<>&"']/g, "").slice(0, 16)||"?"; for(var i=0;i<SPOTS.length;i++) if(SPOTS[i].id===m[1]) return { spot:m[1], c:+m[2], t:+m[3]/100, name:nm }; return null; })();
function reloadTo(scr){ try{ sessionStorage.setItem("lf.jeu.scr", scr||"setup"); }catch(e){} location.reload(); }
var SP=(function(){ var id=""; try{ id=localStorage.getItem("lf.jeu.spot")||""; }catch(e){} if(DUEL) id=DUEL.spot; try{ }catch(e){} for(var i=0;i<SPOTS.length;i++) if(SPOTS[i].id===id) return SPOTS[i]; return SPOTS[0]; })();
/* Personnalisation : circuit, aile, moteur (catégories génériques, pas des produits), couleurs de la planche et du rider. */
var CFG=(function(){ var c=null; try{ c=JSON.parse(localStorage.getItem("lf.jeu.cfg")); }catch(e){} c=c||{}; function n(k, d, m){ var v=c[k]; c[k]=(typeof v==="number" && v>=0 && v<m) ? Math.floor(v) : d; } n("c",0,3); n("r",1,3); n("b",0,8); n("w",1,3); n("m",2,3); n("bc",0,9); n("su",0,6); n("ve",0,7); n("he",0,5); n("sk",0,4); n("p",0,6); n("vl",0,5); return c; })();
if(DUEL) CFG.c=DUEL.c;
var BOARDS=[{ id:"cruiser", n:"Cruiser", L:0.84, W:0.35, top:0.90, acc:0.92, tr:0.88, cost:0, col:0x10b9c0 }, { id:"sport", n:"Sport", L:0.76, W:0.31, top:0.94, acc:1, tr:1, cost:0, col:0x10b9c0 },
  { id:"free", n:"Freestyle", L:0.66, W:0.30, top:0.93, acc:1.06, tr:1.16, cost:150, col:0xf2c230 }, { id:"race", n:"Race", L:0.75, W:0.26, top:0.98, acc:1.06, tr:0.97, cost:400, col:0xe0483a }, { id:"pro", n:"Carbone Pro", L:0.71, W:0.275, top:1, acc:1.14, tr:1.08, cost:900, col:0x16181c },
  /* les deux vraies planches Lite Foil : Ultra (50 km/h, pont gris) et Elite (70 km/h, pont à chevrons) */
  { id:"ultra", n:"Lite Foil Ultra", L:0.80, W:0.36, top:1, acc:1.08, tr:1.04, cost:0, col:0x8fb3d6, sk:2, ph:"ultra" }, { id:"elite", n:"Lite Foil Elite", L:0.74, W:0.30, top:1.4, acc:1.2, tr:1, cost:1500, col:0x8fb3d6, sk:1, ph:"elite" }];
var OWN=(function(){ var o=null; try{ o=JSON.parse(localStorage.getItem("lf.jeu.own")); }catch(e){} return Array.isArray(o) ? o : ["cruiser", "sport"]; })(), COINS=(function(){ var c=0; try{ c=+localStorage.getItem("lf.jeu.coins")||0; }catch(e){} return Math.max(0, Math.floor(c)); })();
(function(){ var v=CFG.bd; CFG.bd=(typeof v==="number" && v>=0 && v<BOARDS.length && OWN.indexOf(BOARDS[Math.floor(v)].id)>=0) ? Math.floor(v) : 1; })();
var WINGS=[{ to:3.8, tr:0.85, rr:0.78, top:0.84 }, { to:4.4, tr:1, rr:1, top:0.94 }, { to:5.2, tr:1.14, rr:1.28, top:1 }], MOTS=[{ acc:0.72, top:0.88 }, { acc:1, top:0.95 }, { acc:1.22, top:1 }];
var COLS={ bc:[0, 0x10b9c0, 0xf2f2ee, 0x16181c, 0xe0483a, 0xf2c230, 0x2c6fd6, 0xe86fb0, 0x3aa655], su:[0x0c7f86, 0x0c0e11, 0xc23b3b, 0x2c56b8, 0xd9a520, 0x8a3fb0], ve:[0x12b4bb, 0xe0483a, 0xf2c230, 0xf26b1d, 0x1b1d22, 0xf2f2ee, 0xe86fb0], he:[0xf4f5f6, 0x16181c, 0x12b4bb, 0xe0483a, 0xf2c230], sk:[0xc18f6c, 0xf0c8a8, 0x8d5a3c, 0x5a3a28] };
var CT={ fr:{ c:["Circuit : grand tour", "Circuit : sprint", "Circuit : slalom"], w:["Aile : grande · stable", "Aile : moyenne", "Aile : petite · course"], m:["Moteur : éco", "Moteur : standard", "Moteur : puissant"], bc:"Planche", p:["Rider : homme", "Rider : femme", "Rider : Jerem", "Rider : Jade Morer", "Rider : Charly Most", "Rider : David Mailfert"], su:"Combinaison", ve:"Gilet", he:"Casque", sk:"Peau", cfg:" · ce réglage : ", r:["Adversaires : aucun", "Adversaires : 3", "Adversaires : 5"], b:["Mode battle : non", "Mode battle : course", "Mode battle : arène", "Mode : vague géante", "Mode : triathlon", "Mode : boss Cricri", "Battle : ville", "Mode : balade libre"], vl:["Ville : Port blanc", "Ville : Néon de nuit", "Ville : Vieux quartier", "Ville : Oasis", "Ville : Station de neige"], it:["Turbo", "Bouée", "Bouclier", "Triple bouée", "Piège", "Bouée chercheuse", "Poulpe", "Étoile de mer", "Triple étoile de mer", "Requin blanc", "Double fusée", "Étoile des profondeurs"], hitU:"Chute !", hitB:"Touché !", map:"Carte des spots", mapT:"Choisis ton spot", you:"Vous", champ:"Championnat · 8 manches", quit:"Quitter le championnat", rnd:"Manche", next:"Manche suivante", pts:"pts", fin:"Classement final", win:"Vous êtes champion !", menu:"Retour au menu", gen:"Classement général" },
  en:{ c:["Track: grand tour", "Track: sprint", "Track: slalom"], w:["Large wing · stable", "Medium wing", "Small wing · race"], m:["Eco motor", "Standard motor", "Powerful motor"], bc:"Board", p:["Rider: man", "Rider: woman", "Rider: Jerem", "Rider: Jade Morer", "Rider: Charly Most", "Rider: David Mailfert"], su:"Wetsuit", ve:"Vest", he:"Helmet", sk:"Skin", cfg:" · this setup: ", r:["Opponents : none", "Opponents : 3", "Opponents : 5"], b:["Battle : off", "Battle : race", "Battle : arena", "Mode: giant wave", "Mode: triathlon", "Mode: boss Cricri", "Battle: city", "Mode: free ride"], vl:["City : White harbour", "City : Neon night", "City : Old quarter", "City : Oasis", "City : Snow resort"], it:["Turbo", "Buoy", "Shield", "Triple buoy", "Trap", "Seeker buoy", "Octopus", "Starfish", "Triple starfish", "Great white shark", "Double rocket", "Star of the deep"], hitU:"You got hit!", hitB:"Hit!", map:"Spot map", mapT:"Choose your spot", you:"You", champ:"Championship · 8 rounds", quit:"Quit the championship", rnd:"Round", next:"Next round", pts:"pts", fin:"Final standings", win:"You are the champion!", menu:"Back to menu", gen:"Standings" },
  es:{ c:["Circuito: gran vuelta", "Circuito: sprint", "Circuito: eslalon"], w:["Ala grande · estable", "Ala mediana", "Ala pequeña · carrera"], m:["Motor eco", "Motor estándar", "Motor potente"], bc:"Tabla", p:["Rider: hombre", "Rider: mujer", "Rider: Jerem", "Rider: Jade Morer", "Rider: Charly Most", "Rider: David Mailfert"], su:"Traje", ve:"Chaleco", he:"Casco", sk:"Piel", cfg:" · este ajuste: ", r:["Rivales : ninguno", "Rivales : 3", "Rivales : 5"], b:["Batalla : no", "Batalla : carrera", "Batalla : arena", "Mode: giant wave", "Mode: triathlon", "Mode: boss Cricri", "Batalla: ciudad", "Modo: paseo libre"], vl:["Ciudad : Puerto blanco", "Ciudad : Neón de noche", "Ciudad : Casco viejo", "Ciudad : Oasis", "Ciudad : Estación de nieve"], it:["Turbo", "Boya", "Escudo", "Triple boya", "Trampa", "Boya buscadora", "Pulpo", "Estrella de mar", "Triple estrella", "Tiburón blanco", "Doble cohete", "Estrella de las profundidades"], hitU:"¡Tocado!", hitB:"¡Le has dado!", map:"Mapa de spots", mapT:"Elige tu spot", you:"Tú", champ:"Campeonato · 8 mangas", quit:"Salir del campeonato", rnd:"Manga", next:"Manga siguiente", pts:"pts", fin:"Clasificación final", win:"¡Eres el campeón!", menu:"Volver al menú", gen:"Clasificación general" } }[LG];
function g3(a){ return "vec3("+a[0].toFixed(3)+","+a[1].toFixed(3)+","+a[2].toFixed(3)+")"; }
var T=THREE, renderer, UP=new THREE.Vector3(0,1,0);
try{ renderer=new T.WebGLRenderer({ canvas:$("c"), antialias:false, powerPreference:"high-performance" }); }catch(e){ fail(); return; }
var POST=false; try{ POST=renderer.capabilities.isWebGL2 && !!renderer.extensions.get("EXT_color_buffer_float"); }catch(e){}
var QL=(("ontouchstart" in window) || navigator.maxTouchPoints>0) ? 1 : 2, PR=[1, 1.35, 1.75], QLT=QL===1; /* téléphone : la qualité descend toute seule jusqu'au niveau -1 (très léger) et s'en souvient */ if(QLT){ try{ var ql0=parseInt(localStorage.getItem("lf.jeu.ql3"), 10); QL=0; if(ql0>=-2 && ql0<=0) QL=ql0; }catch(e){ QL=0; } }
if(POST){ renderer.outputEncoding=T.LinearEncoding; renderer.toneMapping=T.NoToneMapping; } else { renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=0.85; }
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
var scene=new T.Scene(), cam=new T.PerspectiveCamera(62, 1, 0.3, 14000);
var HOR=new T.Color(SP.hor[0], SP.hor[1], SP.hor[2]); scene.fog=new T.Fog(HOR, 300, 6500);
var SUN=new T.Vector3(SP.sun[0], SP.sun[1], SP.sun[2]).normalize();
var sun=new T.DirectionalLight(SP.sunC, SP.sunI); scene.add(sun, sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(1024, 1024); var sc=sun.shadow.camera; sc.left=-2.6; sc.right=2.6; sc.top=2.6; sc.bottom=-2.6; sc.near=1; sc.far=90; sc.updateProjectionMatrix(); sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.02;
scene.add(new T.HemisphereLight(0xbfdcff, 0x1d3a44, 0.22));

/* ---------- bruit et relief ---------- */
function hash(x, y){ var s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); }
function vnoise(x, y){ var xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi, u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  var a=hash(xi,yi), b=hash(xi+1,yi), c=hash(xi,yi+1), d=hash(xi+1,yi+1); return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
function fbm(x, y){ var s=0, a=0.5; for(var i=0;i<4;i++){ s+=a*vnoise(x,y); x*=2.03; y*=2.03; a*=0.5; } return s; }
var COAST=330, ISL={ x:470, z:40, r:95, h:SP.islH };
function inland(x, z){ return -(z+COAST) + 80*Math.sin(x/300) + 45*Math.sin(x/121+1.3); }
/* ---------- port de Canet-en-Roussillon : le vrai plan ----------
   Relevé à la main sur la carte OpenStreetMap (© les contributeurs d'OpenStreetMap), puis redessiné par nous : chenal ouest, bassin des Corbières,
   Anneaux du Roussillon, jetée centrale, bassin le Gouffre, la Crouste, avant-port, jetée Nord et jetée Sud. Aucune tuile n'est embarquée.
   Repère du relevé : E = mètres vers l'est, N = mètres vers le nord. Dans le jeu : x = N, z = E - 545 (la mer reste du côté des z positifs). */
var PORT=null;
if(SP.port) PORT=(function(){
  var Z0=545, E0=-812, N0=-392, CS=4, NE=360, NN=206, W=NE*CS, H=NN*CS, QY=1.4, i, j, k;
  function sdPoly(P){ return function(e, n){ var d=1e9, ins=false, a, b; for(a=0, b=P.length-1;a<P.length;b=a++){ var ax=P[b][0], ay=P[b][1], ex=P[a][0]-ax, ey=P[a][1]-ay, t=((e-ax)*ex+(n-ay)*ey)/(ex*ex+ey*ey); t=t<0 ? 0 : t>1 ? 1 : t; var dd=Math.hypot(e-ax-ex*t, n-ay-ey*t); if(dd<d) d=dd; if((ay>n)!==(P[a][1]>n) && e<ax+(n-ay)/ey*ex) ins=!ins; } return ins ? -d : d; }; }
  function dSeg(e, n, ax, ay, bx, by){ var ex=bx-ax, ey=by-ay, t=((e-ax)*ex+(n-ay)*ey)/(ex*ex+ey*ey||1); t=t<0 ? 0 : t>1 ? 1 : t; return Math.hypot(e-ax-ex*t, n-ay-ey*t); }
  function sdCap(P, r){ return function(e, n){ var d=1e9; for(var a=1;a<P.length;a++){ var dd=dSeg(e, n, P[a-1][0], P[a-1][1], P[a][0], P[a][1]); if(dd<d) d=dd; } return d-r; }; }
  /* l'eau */
  var CHN=[[-760,170],[-725,151],[-647,114],[-568,70],[-490,26],[-412,-13],[-333,-24],[-262,-20]];
  var WAT=[
    sdPoly([[-391,261],[-367,287],[-255,282],[-119,227],[-103,198],[-22,161],[79,120],[173,86],[184,7],[155,-14],[152,-36],[204,-36],[225,-54],[250,-54],[250,-107],[152,-109],[141,-122],[105,-165],[79,-181],[-103,-81],[-137,-68],[-151,-81],[-195,-74],[-203,-57],[-292,-54],[-263,13],[-226,83],[-242,138],[-373,214],[-370,240]]),
    sdPoly([[249,440],[240,300],[235,150],[250,70],[272,19],[228,-31],[241,-48],[238,-54],[233,-107],[233,-124],[225,-166],[300,-200],[440,-210],[330,-228],[262,-276],[228,-300],[150,-345],[95,-400],[720,-400],[720,440]]),
    sdCap(CHN, 31),
    sdPoly([[-284,-97],[-166,-94],[-229,-193],[-307,-147]]),
    sdPoly([[-185,-66],[-164,-72],[-164,-99],[-185,-99]]) ];
  /* la terre posée dans l'eau : jetée centrale, môles et digues */
  var JC=[[-66,40],[-130,-94]], JET=[ sdCap([[199,147],[230,95],[277,27],[319,-15],[413,-51.5],[488,-84]], 9), sdCap([[222,-187],[476,-204]], 9), sdCap([[450,-163],[452,-198]], 4.5), sdCap([[572,-98],[418,-292]], 16) ];
  var ADD=[ sdCap(JC, 17), sdPoly([[-22,165],[-48,122],[-30,100],[12,84],[56,56],[79,122],[30,152]]), sdCap([[152,72],[124,15]], 4.5) ].concat(JET);
  var G=new Float32Array((NE+1)*(NN+1));
  for(j=0;j<=NN;j++) for(i=0;i<=NE;i++){ var e=E0+i*CS, n=N0+j*CS, w=1e9, l=1e9, d; for(k=0;k<WAT.length;k++){ d=WAT[k](e, n); if(d<w) w=d; } for(k=0;k<ADD.length;k++){ d=ADD[k](e, n); if(d<l) l=d; } G[j*(NE+1)+i]=Math.max(w, -l); }
  /* distance au bord de l'eau : positive sur la terre, négative dans l'eau ; null hors du plan */
  function fe(e, n){ var u=(e-E0)/CS, v=(n-N0)/CS; if(u<0 || v<0 || u>=NE || v>=NN) return null; var iu=u|0, iv=v|0, fu=u-iu, fv=v-iv, o=iv*(NE+1)+iu, a=G[o], b=G[o+1], c=G[o+NE+1]; return a+(b-a)*fu+(c-a)*fv+(a-b-c+G[o+NE+2])*fu*fv; }
  function jet(e, n){ if(e<236) return false; for(var a=0;a<JET.length;a++) if(JET[a](e, n)<0.6) return true; return false; }
  function sand(e, n){ return (e>205 && n>-35 && n<52 && e<300) || (n<-203 && e>140) || (n>118 && e>206); }
  /* hauteur du sol : quais à 1,40 m, digues un peu plus hautes, plages en pente douce */
  function he(e, n, f){ if(jet(e, n)) return 2.0; if(sand(e, n)) return Math.min(QY, 0.04+f*0.11); return QY; }
  function din(e, n){ return Math.min(e-E0, E0+W-e, n-N0, N0+H-n); }
  /* le parcours : du fond du chenal ouest jusqu'à la mer, par les Corbières, le nord de la jetée centrale, le Gouffre et l'avant-port */
  var TR=[[-715,146],[-647,114],[-568,70],[-490,26],[-412,-12],[-333,-23],[-262,-21],[-206,20],[-190,100],[-224,165],[-290,200],[-318,232],[-285,250],[-225,225],[-150,170],[-92,120],[-29,71],[25,25],[75,-45],[125,-78],[185,-79],[240,-81],[320,-92],[400,-104],[462,-117],[504,-112],[525,-80],[527,-15]];
  function dTr(e, n){ var d=1e9; for(var a=1;a<TR.length;a++){ var dd=dSeg(e, n, TR[a-1][0], TR[a-1][1], TR[a][0], TR[a][1]); if(dd<d) d=dd; } return d; }
  /* pontons [E, N, E, N, côtés] : 0 = bateaux des deux côtés, 1 ou -1 = d'un seul côté */
  var PT=[[-160,-78,-145,120,0], [-51.4,-111.6,-7,-31,0], [-16.4,-131,25.6,-54.7,0], [18.6,-150.2,53.3,-87.2,0], [53.7,-169.5,81.2,-119.6,0], [226,-160,335,-158,1]];
  (function(){ var ux=-0.431, uy=-0.902, nx=-0.902, ny=0.431; [25, 57, 89, 121].forEach(function(t){ var rx=JC[0][0]+ux*t+nx*16, ry=JC[0][1]+uy*t+ny*16; PT.push([rx, ry, rx+nx*23, ry+ny*23, 0]); }); })();
  /* quais où l'on amarre cul à quai : lignes approchées, recalées ensuite sur le vrai bord */
  var QB=[[-260,20,-228,80],[-228,88,-240,135],[-250,145,-365,210],[-360,285,-260,282],[-250,280,-125,229],[-100,195,-28,163],[85,118,168,88],[176,80,184,10],[-52,27,-100,-73],[108,-160,138,-120],[-95,-88,70,-178],
    [250,-177,440,-190],[330,-24,455,-72],[-285,-52,-210,-55],[-280,-100,-175,-97],[-300,-140,-235,-188],[-170,-100,-228,-190]];
  for(i=1;i<CHN.length;i++){ var a0=CHN[i-1], b0=CHN[i], cl=Math.hypot(b0[0]-a0[0], b0[1]-a0[1]), cnx=-(b0[1]-a0[1])/cl*29, cny=(b0[0]-a0[0])/cl*29; QB.push([a0[0]+cnx, a0[1]+cny, b0[0]+cnx, b0[1]+cny], [a0[0]-cnx, a0[1]-cny, b0[0]-cnx, b0[1]-cny]); }
  var mob=(("ontouchstart" in window) || navigator.maxTouchPoints>0), ST=mob ? 9.6 : 6.4, BER=[], BOL=[], HS={};
  function grad(e, n){ var gx=fe(e+2, n)-fe(e-2, n), gy=fe(e, n+2)-fe(e, n-2), gl=Math.hypot(gx, gy)||1; return [gx/gl, gy/gl]; }
  function free(e, n, own){ for(var a=0;a<BER.length;a++){ var q=BER[a], dd=Math.hypot(q[0]-e, q[1]-n); if(dd<(q[5]===own ? 5.6 : 9.5)) return false; } return true; }
  function berth(e, n, bx, by, own){ /* centre du bateau, direction de l'étrave */
    if(e>205 || Math.hypot(e-185, n+152)<95) return false; /* pas de bateau dans l'avant-port et l'entrée, ni autour de la grande roue */ var f=fe(e, n), ft=fe(e+bx*6.5, n+by*6.5); if(f===null || ft===null || f>-3.2 || ft>-2.5 || dTr(e, n)<20.5 || dTr(e+bx*5.5, n+by*5.5)<15.5 || !free(e, n, own)) return false;
    var hs=Math.abs(Math.sin(e*12.9898+n*78.233)*43758.5453)%1; if(hs<0.1) return false; BER.push([e, n, bx, by, (hs*7.3)%1<0.56 ? 0 : 1, own, 0.86+((hs*3.7)%1)*0.3]); return true; }
  PT.forEach(function(p, pi){ var L=Math.hypot(p[2]-p[0], p[3]-p[1]), ux=(p[2]-p[0])/L, uy=(p[3]-p[1])/L, nx=-uy, ny=ux, s, sd; for(s=7;s<L-2.5;s+=ST) for(sd=-1;sd<=1;sd+=2){ if(p[4] && p[4]!==sd) continue; berth(p[0]+ux*s+nx*sd*6.9, p[1]+uy*s+ny*sd*6.9, nx*sd, ny*sd, "p"+pi+sd); } });
  QB.forEach(function(p, qi){ var L=Math.hypot(p[2]-p[0], p[3]-p[1]), ux=(p[2]-p[0])/L, uy=(p[3]-p[1])/L, s, it; for(s=3;s<L;s+=ST){ var e=p[0]+ux*s, n=p[1]+uy*s, f=fe(e, n), g, ok=f!==null; for(it=0;ok && it<4;it++){ g=grad(e, n); e-=g[0]*(f+0.5); n-=g[1]*(f+0.5); f=fe(e, n); if(f===null) ok=false; }
      if(!ok || Math.abs(f+0.5)>1.2 || Math.hypot(e-p[0]-ux*s, n-p[1]-uy*s)>26) continue; g=grad(e, n); if(berth(e-g[0]*6.1, n-g[1]*6.1, -g[0], -g[1], "q"+qi)) BOL.push([e+g[0]*1.3, n+g[1]*1.3]); } });
  /* ce qu'on heurte : les coques (deux ronds par bateau) et les pontons */
  function hput(e, n){ var key=Math.floor(e/16)+"_"+Math.floor(n/16); (HS[key]||(HS[key]=[])).push(e, n); }
  BER.forEach(function(q){ hput(q[0]+q[2]*2.6, q[1]+q[3]*2.6); hput(q[0]-q[2]*2.6, q[1]-q[3]*2.6); });
  function hit(x, z){ var e=z+Z0, n=x, a, b, c; if(e<E0 || e>E0+W || n<N0 || n>N0+H) return false; for(a=0;a<PT.length;a++) if(dSeg(e, n, PT[a][0], PT[a][1], PT[a][2], PT[a][3])<1.9) return true;
    var ce=Math.floor(e/16), cn=Math.floor(n/16); for(a=-1;a<=1;a++) for(b=-1;b<=1;b++){ var L=HS[(ce+a)+"_"+(cn+b)]; if(L) for(c=0;c<L.length;c+=2) if(Math.hypot(L[c]-e, L[c+1]-n)<3.3) return true; } return false; }
  return { Z0:Z0, E0:E0, N0:N0, CS:CS, NE:NE, NN:NN, W:W, H:H, QY:QY, G:G, fe:fe, he:he, jet:jet, sand:sand, din:din, grad:grad, dTr:dTr, hit:hit, TR:TR, PT:PT, BER:BER, BOL:BOL, JC:JC, mob:mob,
    trk:TR.map(function(p){ return [p[1], p[0]-Z0]; }),
    f:function(x, z){ return fe(z+Z0, x); },
    hl:function(x, z, f){ return he(z+Z0, x, f); },
    near:function(x, z){ var d=-din(z+Z0, x); if(d>=160) return 0; var t=1-Math.max(0, d)/160; return t*t*(3-2*t); },
    tm:function(x, z, h){ var e=z+Z0, d=din(e, x); if(d<0) return h; if(d>45) return -9; var f=fe(e, x); return f!==null && f>0 ? h-0.35 : Math.min(h, -3); } };
})();
function distTrack(x, z){ var m=1e9; for(var i=1;i<PTS.length;i++){ var a=PTS[i-1], b=PTS[i], dx=b[0]-a[0], dz=b[1]-a[1], t=((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz); t=t<0 ? 0 : t>1 ? 1 : t; var d=Math.hypot(x-a[0]-dx*t, z-a[1]-dz*t); if(d<m) m=d; } return m; }
function ground(x, z){
  var pf=null; if(PORT){ pf=PORT.f(x, z); if(pf!==null && pf>0) return PORT.hl(x, z, pf); }
  if(SP.city && typeof PTS!=="undefined" && PTS){ var dc=distTrack(x, z); if(dc>21 && dc<92) return 1.4; }
  var d=inland(x, z), h;
  if(d>0){ var n=fbm(x/260+3.1, z/260+7.7), n2=fbm(x/38+1.7, z/38+4.2); h=Math.pow(d, 0.86)*(0.35+1.05*n)*SP.rel+Math.min(1, d/40)*(n2-0.5)*9*Math.min(1, SP.rel*2.5); h=Math.min(h, SP.hmax*(1+0.2*n)); if(d<26) h*=d/26; h=Math.max(h, d*0.03, Math.min(3.2, d*0.12));
    if(SP.cliff){ var cf=Math.max(0, Math.min(1, (d-9)/13)); h=Math.max(h, SP.cliff*cf*cf*(3-2*cf)*(0.75+0.5*fbm(x/170+9, 2.2))); } } else h=d*0.07;
  var r=Math.hypot(x-ISL.x, z-ISL.z), k=r/ISL.r, hi=k<1 ? ISL.h*(1-k*k)*(0.7+0.6*fbm(x/60, z/60)) : -(r-ISL.r)*0.08;
  h=ISL.h>0 ? Math.max(h, hi) : h;
  if(PORT){ if(pf!==null) return Math.min(h, -3); if(h>0.2){ var pk=PORT.near(x, z); if(pk>0) h+=(PORT.QY-h)*pk; } }
  return h;
}

/* ---------- houle (même formule côté image et côté physique) ---------- */
var WAV=[[-0.9,-0.44,55,0.17],[0.82,0.57,34,0.17],[0.45,0.89,21,0.10],[0.98,-0.18,11.5,0.05],[-0.3,0.95,6.4,0.026]].map(function(w){ return new T.Vector4(w[0], w[1], 2*Math.PI/w[2], w[3]*SP.wav); });
var uT={ value:0 }, uCen={ value:new T.Vector3() }, uRefl={ value:null }, uRefM={ value:new T.Matrix4() }, uShad={ value:new T.Vector4(0,0,0,0) };
function waveH(x, z, t){ var h=0; for(var i=0;i<5;i++){ var w=WAV[i]; h+=w.w*Math.sin(w.z*(w.x*x+w.y*z)-Math.sqrt(9.81*w.z)*t); } return h; }

var GL_SKY=[
"uniform vec3 uSun;",
"vec3 skyCol(vec3 d){ float t=max(d.y,0.); vec3 c=mix("+g3(SP.hor)+", "+g3(SP.zen)+", pow(t,0.40));",
" float s=max(dot(d,uSun),0.); c+=vec3(1.,0.80,0.52)*pow(s,6.)*0.30; c+=vec3(1.,0.9,0.7)*pow(s,60.)*0.5; c+=vec3(1.,0.93,0.80)*pow(s,1400.)*40.; return c; }"].join("\n");
var GL_NOISE=[
"float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }",
"float vn(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),u.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),u.x), u.y); }",
"float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }"].join("\n");
var GL_OUT="#include <tonemapping_fragment>\n#include <encodings_fragment>";

/* ---------- ciel ---------- */
var skyMat=new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, fog:false, uniforms:{ uSun:{ value:SUN }, uT:uT },
  vertexShader:"varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader:[ "varying vec3 vD; uniform float uT;", GL_SKY, GL_NOISE,
   "void main(){ vec3 d=normalize(vD); vec3 c=skyCol(d);",
   " vec2 q=d.xz/(max(d.y,0.)+0.10)*1.05+vec2(uT*0.004,0.); float n=fb(q)+0.35*fb(q*3.1+4.); float cl=smoothstep("+SP.cloud.toFixed(2)+","+(SP.cloud+0.36).toFixed(2)+",n)*smoothstep(0.012,0.2,d.y);",
   " float lit=fb(q+uSun.xz*0.22)+0.35*fb((q+uSun.xz*0.22)*3.1+4.); float sh=clamp((n-lit)*2.2+0.55,0.,1.);",
   " vec3 cc=mix(vec3(1.35,1.28,1.18), vec3(0.50,0.57,0.70), sh); c=mix(c,cc,cl*0.92);",
   " gl_FragColor=vec4(c,1.);", GL_OUT, "}" ].join("\n") });
var skyGeo=new T.SphereGeometry(9000, 32, 16), sky=new T.Mesh(skyGeo, skyMat); sky.frustumCulled=false; scene.add(sky);
(function(){ try{ var pm=new T.PMREMGenerator(renderer), es=new T.Scene(); es.add(new T.Mesh(skyGeo, skyMat)); scene.environment=pm.fromScene(es, 0.03, 1, 20000).texture; pm.dispose(); }catch(e){} })();
/* Reflets : vrai ciel photographié (Poly Haven, « Kloofendal 48d Partly Cloudy (Pure Sky) », Greg Zaal et Jarod Guest, licence CC0), tourné pour que son soleil
   tombe sur celui du spot. Chargé après coup : en cas d'échec on garde le ciel dessiné. */
(function(){ if(!window.fetch) return; fetch("ciel.hdr").then(function(r){ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(function(buf){ var d=new Uint8Array(buf), p=0, line="", W=0, H=0, m;
  while(p<d.length){ var ch=d[p++]; if(ch===10){ m=/^-Y (\d+) \+X (\d+)$/.exec(line); if(m){ H=+m[1]; W=+m[2]; break; } line=""; } else line+=String.fromCharCode(ch); }
  if(!W || !H || W>4096) throw 0; var out=new Uint16Array(W*H*4), sl=new Uint8Array(W*4), x, y, c, best=0, bu=0, tH=T.DataUtils.toHalfFloat, one=tH(1);
  for(y=0;y<H;y++){ if(d[p]!==2 || d[p+1]!==2 || ((d[p+2]<<8)|d[p+3])!==W) throw 0; p+=4;
    for(c=0;c<4;c++){ x=0; while(x<W){ var n=d[p++]; if(n>128){ n-=128; var v=d[p++]; while(n--) sl[(x++)*4+c]=v; } else { while(n--) sl[(x++)*4+c]=d[p++]; } } }
    for(x=0;x<W;x++){ var e=sl[x*4+3], f=e ? Math.pow(2, e-136) : 0, r=sl[x*4]*f, g=sl[x*4+1]*f, b=sl[x*4+2]*f, lum=r+g+b; if(lum>best){ best=lum; bu=(x+0.5)/W; }
      var o=((H-1-y)*W+x)*4; out[o]=tH(Math.min(r, 180)); out[o+1]=tH(Math.min(g, 180)); out[o+2]=tH(Math.min(b, 180)); out[o+3]=one; } }
  var tx=new T.DataTexture(out, W, H, T.RGBAFormat, T.HalfFloatType); tx.magFilter=tx.minFilter=T.LinearFilter; tx.needsUpdate=true;
  var es=new T.Scene(), sp=new T.Mesh(new T.SphereGeometry(100, 48, 24), new T.MeshBasicMaterial({ map:tx, side:T.BackSide, toneMapped:false })), ph=bu*Math.PI*2;
  sp.rotation.y=Math.atan2(SUN.x, SUN.z)-Math.atan2(-Math.cos(ph), Math.sin(ph)); es.add(sp);
  var pm=new T.PMREMGenerator(renderer), old=scene.environment; scene.environment=pm.fromScene(es, 0, 1, 1000).texture; pm.dispose(); if(old && old.dispose) old.dispose(); tx.dispose(); window.__lfSky=1; }).catch(function(){}); })();

/* ---------- mer ---------- */
function seaMat(near){ return new T.ShaderMaterial({ fog:false,
  uniforms:{ uSun:{ value:SUN }, uT:uT, uCen:uCen, uW:{ value:WAV }, uNear:{ value:near }, uIsl:{ value:new T.Vector4(ISL.x, ISL.z, ISL.h>0 ? ISL.r : -1000, COAST+(PORT ? 1900 : 0)) }, uRefl:uRefl, uRefM:uRefM, uShad:uShad },
  vertexShader:[ "uniform vec4 uW[5]; uniform vec3 uCen; uniform float uT, uNear; varying vec3 vP; varying float vH;",
   "void main(){ vec4 wp=modelMatrix*vec4(position,1.); float f=uNear*(1.-smoothstep(100.,143.,length(wp.xz-uCen.xz))); float h=0.;",
   " for(int i=0;i<5;i++){ h+=uW[i].w*sin(uW[i].z*dot(uW[i].xy,wp.xz)-sqrt(9.81*uW[i].z)*uT); }",
   " wp.y+=h*f; vP=wp.xyz; vH=h; gl_Position=projectionMatrix*viewMatrix*wp; }" ].join("\n"),
  fragmentShader:[ "uniform vec4 uW[5]; uniform vec3 uCen; uniform vec4 uIsl, uShad; uniform float uT, uNear; uniform sampler2D uRefl; uniform mat4 uRefM; varying vec3 vP; varying float vH;", GL_SKY, GL_NOISE,
   "void main(){ float dc=length(vP.xz-uCen.xz); if(uNear>0.5){ if(dc>147.) discard; } else { if(dc<146.) discard; }",
   " vec2 g=vec2(0.); for(int i=0;i<5;i++){ float ph=uW[i].z*dot(uW[i].xy,vP.xz)-sqrt(9.81*uW[i].z)*uT; g+=uW[i].xy*(uW[i].w*uW[i].z*cos(ph)); }",
   " float dv=length(vP-cameraPosition); float rf=0.10+0.90*clamp(1.-dv/520.,0.,1.); float nf=clamp(1.-dv/90.,0.,1.);",
   " for(int i=0;i<8;i++){ float fi=float(i); vec2 d=vec2(cos(fi*2.39+0.6),sin(fi*2.39+0.6)); float k=0.8+fi*fi*0.36; float ph=k*dot(d,vP.xz)-sqrt(9.81*k)*uT+fi*1.7; g+=d*cos(ph)*(0.052-0.004*fi)*rf; }",
   " vec2 p1=vP.xz*0.55+vec2(uT*0.30,uT*0.19), p2=vP.xz*2.6-vec2(uT*0.55,uT*0.36); float e=0.35;",
   " float c0=fb(p1); g+=vec2(fb(p1+vec2(e,0.))-c0, fb(p1+vec2(0.,e))-c0)*0.75*rf; float c1=vn(p2)+0.5*vn(p2*2.3+3.); g+=vec2(vn(p2+vec2(e,0.))+0.5*vn((p2+vec2(e,0.))*2.3+3.)-c1, vn(p2+vec2(0.,e))+0.5*vn((p2+vec2(0.,e))*2.3+3.)-c1)*0.30*nf;",
   " vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec3 V=normalize(cameraPosition-vP);",
   " float fr=0.02+0.98*pow(1.-max(dot(N,V),0.),5.); fr=mix(fr, 0.55, smoothstep(300.,2500.,dv)*0.5);",
   " vec4 rp=uRefM*vec4(vP.x,0.,vP.z,1.); vec2 ruv=rp.xy/rp.w+N.xz*vec2(0.05,0.09)*clamp(45./dv,0.12,1.);",
   " vec3 refl=texture2D(uRefl, clamp(ruv,0.003,0.997)).rgb; vec3 R=reflect(-V,N); R.y=abs(R.y)+0.02; R=normalize(R); float sp=max(dot(R,uSun),0.);",
   " refl+=vec3(1.,0.92,0.78)*(pow(sp,900.)*26.+pow(sp,90.)*0.55);",
   " float din=-(vP.z+uIsl.w)+80.*sin(vP.x/300.)+45.*sin(vP.x/121.+1.3); float sh=smoothstep(-210.,-3.,din); sh=max(sh, smoothstep(uIsl.z+160.,uIsl.z+3.,length(vP.xz-uIsl.xy)));",
   " vec3 body=mix("+g3(SP.deep)+", "+g3(SP.shal)+", sh*sh); body=mix(body, "+g3(SP.lag)+", smoothstep(0.90,1.,sh)*0.55);",
   " body+=vec3(0.0,0.11,0.09)*clamp(vH*2.0+0.3,0.,1.)*(0.35+0.65*pow(max(dot(V.xz,-normalize(uSun.xz)),0.),2.));",
   " vec3 col=mix(body,refl,fr);",
   " float fo=smoothstep(0.972,1.,sh)*smoothstep(0.35,0.7,fb(vP.xz*0.5+vec2(sin(uT*0.7)*1.5,uT*0.2))); fo+=smoothstep(0.60,0.80,c0)*smoothstep(0.24,0.42,vH)*0.30*rf; col=mix(col,vec3(1.05),clamp(fo,0.,1.));",
   " vec2 dd=vP.xz-uShad.xy; vec2 sd=normalize(uSun.xz); float sa=dot(dd,sd), sb=dot(dd,vec2(-sd.y,sd.x)); col*=1.-0.42*uShad.w*exp(-(sa*sa/(uShad.z*uShad.z)+sb*sb/0.2));",
   " float fg=1.-exp(-dv*dv*0.00000009); col=mix(col, skyCol(normalize(vec3(-V.x,0.012,-V.z))), fg);",
   " gl_FragColor=vec4(col,1.);", GL_OUT, "}" ].join("\n") }); }
var seaNear=new T.Mesh(new T.PlaneGeometry(300, 300, 250, 250).rotateX(-Math.PI/2), seaMat(1));
var seaFar=new T.Mesh(new T.PlaneGeometry(26000, 26000, 8, 8).rotateX(-Math.PI/2), seaMat(0));
seaNear.frustumCulled=false; seaFar.frustumCulled=false; scene.add(seaNear, seaFar);

/* ---------- côte, île, pins, cyprès, village ---------- */
function detail(mat, k, win){ mat.onBeforeCompile=function(s){
  s.vertexShader=s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 lfw=vec4(position,1.);\n#ifdef USE_INSTANCING\nlfw=instanceMatrix*lfw;\n#endif\nvWP=(modelMatrix*lfw).xyz;");
  s.fragmentShader=s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;\n"+GL_NOISE).replace("#include <color_fragment>", "#include <color_fragment>\nfloat lfd=fb(vWP.xz*"+k.toFixed(3)+"); float lfe=fb(vWP.xz*"+(k*7.3).toFixed(3)+"+7.+vWP.y*0.3); diffuseColor.rgb*=0.50+0.72*lfd+0.42*(lfe-0.5);"+(win ? " float wy=fract(vWP.y/3.1), wx=fract((vWP.x*0.8+vWP.z*0.6)/2.7); float wf=1.-smoothstep(220.,750.,length(vWP-cameraPosition)); diffuseColor.rgb*=mix(0.84, mix(1., 0.50, step(0.38,wy)*step(wy,0.82)*step(0.22,wx)*step(wx,0.80)), wf);" : "")); }; return mat; }
(function(){
  var c=new T.Color(), A=[0,0,0];
  function colAt(x, z, h){ var n=fbm(x/45, z/45), n2=fbm(x/13+5, z/13+2), s=(Math.abs(ground(x+4, z)-h)+Math.abs(ground(x, z+4)-h))/4, r, g, b, S0=SP.sand, V=SP.veg, D=SP.dry, R=SP.rock, isl=ISL.h>0 && Math.hypot(x-ISL.x, z-ISL.z)<ISL.r+20;
    if(h<0.2){ r=0.34; g=0.44; b=0.38; } else if(h<1.5 || (!isl && s<0.5 && inland(x, z)<SP.bw)){ r=S0[0]; g=S0[1]; b=S0[2]; }
    else if(s>SP.rs || h>SP.hmax*0.85){ var w=n2; r=R[0]+0.20*w; g=R[1]+0.19*w; b=R[2]+0.18*w; }
    else { var dry=Math.max(0, Math.min(1, (n2-0.42)*4)); r=V[0]+D[0]*dry+0.08*n; g=V[1]+D[1]*dry+0.10*n; b=V[2]+D[2]*dry; var t=Math.min(1, (h-1.5)/3); r=S0[0]+(r-S0[0])*t; g=S0[1]+(g-S0[1])*t; b=S0[2]+(b-S0[2])*t; }
    A[0]=r; A[1]=g; A[2]=b; }
  function land(x0, z0, W, D, nx, nz, cut){ var geo=new T.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI/2); geo.translate(x0+W/2, 0, z0+D/2); var p=geo.attributes.position, col=new Float32Array(p.count*3);
    for(var i=0;i<p.count;i++){ var x=p.getX(i), z=p.getZ(i), h=ground(x, z); colAt(x, z, h); if(cut && x>cut[0]+45 && x<cut[1]-45 && z>cut[2]+45 && z<cut[3]-45) h-=9+SP.cliff*1.6; if(PORT) h=PORT.tm(x, z, h); p.setY(i, h); col[i*3]=A[0]; col[i*3+1]=A[1]; col[i*3+2]=A[2]; }
    geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.computeVertexNormals(); var m=new T.Mesh(geo, detail(new T.MeshStandardMaterial({ vertexColors:true, roughness:0.96, metalness:0, envMapIntensity:0.55 }), 0.21)); scene.add(m); return m; }
  var NS=[-1250, 1500, -COAST-640, -COAST+230];
  land(-2500, -COAST-2700, 5300, 3200, 190, 115, NS);
  land(NS[0], NS[2], NS[1]-NS[0], NS[3]-NS[2], 500, 158, null);
  if(ISL.h>0) land(ISL.x-210, ISL.z-210, 420, 420, 110, 110, null);
  var m=new T.Matrix4(), q=new T.Quaternion(), s=new T.Vector3(), v=new T.Vector3(), i, x, z, h, k=0, N=Math.max(1, SP.tree.n);
  var cg=new T.IcosahedronGeometry(1, 2), cp=cg.attributes.position; for(i=0;i<cp.count;i++){ var f=0.78+0.44*hash(Math.round(cp.getX(i)*40)+Math.round(cp.getZ(i)*17), Math.round(cp.getY(i)*40)); cp.setXYZ(i, cp.getX(i)*f, cp.getY(i)*f*0.58+1.75, cp.getZ(i)*f); } cg.computeVertexNormals();
  var canopy=new T.InstancedMesh(cg, detail(new T.MeshStandardMaterial({ color:0xffffff, roughness:0.92, envMapIntensity:0.5 }), 0.9), N), trunk=new T.InstancedMesh(new T.CylinderGeometry(0.09, 0.14, 1.5, 6).translate(0, 0.72, 0), new T.MeshStandardMaterial({ color:0x4a3526, roughness:1 }), N);
  for(i=0;i<70000 && k<SP.tree.n;i++){ x=-1900+hash(i,1.3)*3900; z=-COAST-hash(i,7.9)*hash(i,8.8)*1700+130; var isl=hash(i,4.4)<0.05; if(isl){ x=ISL.x+(hash(i,2.2)-0.5)*170; z=ISL.z+(hash(i,5.1)-0.5)*170; }
    h=ground(x, z); if(h<(isl?9:2.8) || h>SP.tree.hmax || (!isl && inland(x, z)<SP.bw+6) || fbm(x/90, z/90)+0.25*fbm(x/17, z/17)<SP.tree.thr || Math.abs(ground(x+4, z)-h)>3.4) continue;
    var sc=2.4+hash(i,9.9)*3.2; q.setFromAxisAngle(UP, hash(i,3)*6.28); s.set(sc*(0.85+hash(i,6)*0.4), sc, sc*(0.85+hash(i,6.5)*0.4)); v.set(x, h-0.3, z); m.compose(v, q, s); canopy.setMatrixAt(k, m); trunk.setMatrixAt(k, m);
    var gg=0.75+hash(i,12)*0.5; canopy.setColorAt(k, c.setRGB(SP.tree.col[0]*gg, SP.tree.col[1]*gg, SP.tree.col[2]*gg)); k++; }
  canopy.count=trunk.count=k; scene.add(canopy, trunk);
  var CY=Math.max(1, SP.cyp), ck=0, cyp=new T.InstancedMesh(new T.ConeGeometry(1, 9, 8).translate(0, 4.5, 0), detail(new T.MeshStandardMaterial({ color:0x13260f, roughness:0.95, envMapIntensity:0.4 }), 1.3), CY);
  for(i=0;i<9000 && ck<SP.cyp;i++){ x=-520+hash(i,41)*960; z=-COAST-hash(i,43)*260+90; h=ground(x, z); if(h<3 || h>80 || hash(i,47)>0.5) continue; sc=0.8+hash(i,49)*0.7; s.set(sc, sc*(0.9+hash(i,51)*0.6), sc); v.set(x, h-0.3, z); q.identity(); m.compose(v, q, s); cyp.setMatrixAt(ck++, m); }
  cyp.count=ck; scene.add(cyp);
  var H=Math.max(1, SP.b.n), hk=0, houses=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,0.5,0), detail(new T.MeshStandardMaterial({ roughness:0.88, envMapIntensity:0.6 }), 0.8, true), H), roofs=new T.InstancedMesh(new T.ConeGeometry(0.80, 0.36, 4).rotateY(Math.PI/4).translate(0,1.18,0), new T.MeshStandardMaterial({ color:SP.b.roof||0xa8502f, roughness:0.85 }), H);
  var pal=SP.b.pal;
  for(i=0;i<14000 && hk<SP.b.n;i++){ x=-SP.b.sp+hash(i,11)*SP.b.sp*1.82; z=-COAST-hash(i,13)*hash(i,14)*230+95; h=ground(x, z); if((PORT && PORT.f(x, z)!==null) || h<1.6 || h>SP.b.hm || inland(x, z)<SP.bw*0.8 || Math.abs(ground(x+5,z)-h)>SP.b.sl) continue;
    var tw=hash(i,37)<SP.b.tw, w=tw ? 13+hash(i,17)*10 : 7+hash(i,17)*6, hh=tw ? SP.b.th*(0.4+0.6*hash(i,19)) : 5+hash(i,19)*8; q.setFromAxisAngle(UP, hash(i,23)*0.7); s.set(w, hh, w*(0.8+hash(i,29)*0.5)); v.set(x, h-(tw ? 3 : 0.8), z); m.compose(v, q, s);
    houses.setMatrixAt(hk, m); houses.setColorAt(hk, c.setHex(pal[Math.floor(hash(i,31)*pal.length)])); if(tw || !SP.b.roof){ s.set(0, 0, 0); m.compose(v, q, s); } roofs.setMatrixAt(hk, m); hk++; }
  houses.count=roofs.count=hk; scene.add(houses, roofs);
  if(SP.palm){ /* palmiers : tronc fin et couronne de palmes retombantes */
    var pp=[], pi=[], f, t, nb=0; for(f=0;f<9;f++){ var an=f*0.698+0.2, ca=Math.cos(an), sa=Math.sin(an), L=1.5+0.35*hash(f, 3); for(t=0;t<=4;t++){ var u=t/4, rr=u*L, yy=3.0+0.55*u-1.25*u*u, ww=0.26*Math.sin(Math.PI*(0.12+0.88*u));
        pp.push(ca*rr-sa*ww, yy-0.10*(t>0), sa*rr+ca*ww, ca*rr, yy, sa*rr, ca*rr+sa*ww, yy-0.10*(t>0), sa*rr-ca*ww); if(t<4){ var o=nb+t*3; pi.push(o, o+3, o+1, o+1, o+3, o+4, o+1, o+4, o+2, o+2, o+4, o+5); } } nb+=15; }
    var pg=new T.BufferGeometry(); pg.setAttribute("position", new T.Float32BufferAttribute(pp, 3)); pg.setIndex(pi); pg.computeVertexNormals();
    var PN=SP.palm, pk=0, fr=new T.InstancedMesh(pg, new T.MeshStandardMaterial({ color:0x2f6b22, roughness:0.8, side:T.DoubleSide, envMapIntensity:0.5 }), PN), tk=new T.InstancedMesh(new T.CylinderGeometry(0.045, 0.085, 3.05, 6).translate(0, 1.5, 0), new T.MeshStandardMaterial({ color:0x6b5540, roughness:1 }), PN);
    for(i=0;i<60000 && pk<PN;i++){ var pisl=ISL.h>0 && ISL.h<20 && hash(i,71)<0.10; if(pisl){ x=ISL.x+(hash(i,72)-0.5)*130; z=ISL.z+(hash(i,73)-0.5)*130; } else { x=-1000+hash(i,61)*2000; z=-COAST-hash(i,63)*170+100; }
      h=ground(x, z); if((PORT && PORT.f(x, z)!==null) || h<1.3 || h>16 || Math.abs(ground(x+4, z)-h)>1.6 || hash(i,67)>0.45+0.5*fbm(x/60, z/60)) continue;
      sc=2.0+hash(i,69)*1.7; q.setFromAxisAngle(UP, hash(i,75)*6.28); s.set(sc, sc*(0.85+hash(i,77)*0.5), sc); v.set(x, h-0.3, z); m.compose(v, q, s); fr.setMatrixAt(pk, m); tk.setMatrixAt(pk, m); pk++; }
    fr.count=tk.count=pk; fr.castShadow=tk.castShadow=false; scene.add(fr, tk); }
})();

/* ---------- planche Lite Foil et rider ---------- */
var LOGOS=[], LOGO_ON=true;
var carbon=new T.MeshPhysicalMaterial({ color:0x08090b, roughness:0.38, metalness:0.2, clearcoat:1, clearcoatRoughness:0.12 });
var turq=new T.MeshPhysicalMaterial({ color:0x10b9c0, roughness:0.35, metalness:0, clearcoat:1, clearcoatRoughness:0.06 });
/* tissage carbone (sergé 2x2) dessiné par programme : couleur, relief et brillance */
(function(){ var n=64, cv=document.createElement("canvas"), bv=document.createElement("canvas"); cv.width=cv.height=bv.width=bv.height=n; var c=cv.getContext("2d"), b=bv.getContext("2d"), q=n/4, x, y;
  for(y=0;y<4;y++) for(x=0;x<4;x++){ var warp=((x+y)%4)<2, g=c.createLinearGradient(x*q, y*q, warp ? x*q+q : x*q, warp ? y*q : y*q+q); g.addColorStop(0, "#15171b"); g.addColorStop(0.5, warp ? "#4a4f58" : "#33373e"); g.addColorStop(1, "#15171b"); c.fillStyle=g; c.fillRect(x*q, y*q, q, q);
    var g2=b.createLinearGradient(x*q, y*q, warp ? x*q+q : x*q, warp ? y*q : y*q+q); g2.addColorStop(0, "#555"); g2.addColorStop(0.5, "#fff"); g2.addColorStop(1, "#555"); b.fillStyle=g2; b.fillRect(x*q, y*q, q, q); }
  var tx=new T.CanvasTexture(cv), bx=new T.CanvasTexture(bv); [tx, bx].forEach(function(t){ t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(14, 14); t.anisotropy=4; }); tx.encoding=T.sRGBEncoding;
  carbon.map=tx; carbon.bumpMap=bx; carbon.bumpScale=0.0025; carbon.color.setHex(0x8c9099); carbon.roughness=0.3; carbon.metalness=0.35; })();
function limb(a, b, r, mat, r2){ var va=new T.Vector3(a[0],a[1],a[2]), vb=new T.Vector3(b[0],b[1],b[2]), d=vb.clone().sub(va), L=d.length(), geo;
  if(r2){ geo=new T.CylinderGeometry(r2, r, L, 14, 1); var g=new T.Group(), c=new T.Mesh(geo, mat), s1=new T.Mesh(new T.SphereGeometry(r, 14, 10), mat), s2=new T.Mesh(new T.SphereGeometry(r2, 14, 10), mat); s1.position.y=-L/2; s2.position.y=L/2; g.add(c, s1, s2); g.position.copy(va).addScaledVector(d, 0.5); g.quaternion.setFromUnitVectors(UP, d.normalize()); return g; }
  var me=new T.Mesh(new T.CapsuleGeometry(r, L, 8, 16), mat); me.position.copy(va).addScaledVector(d, 0.5); me.quaternion.setFromUnitVectors(UP, d.normalize()); return me; }
function hullGeo(L, W){ var sh=new T.Shape(), n=64, i, a; for(i=0;i<=n;i++){ a=i/n*Math.PI*2; var cs=Math.cos(a), sn=Math.sin(a), y=L*sn, w=W*Math.sign(cs)*Math.pow(Math.abs(cs), 0.62)*(sn>0 ? 1-0.42*Math.pow(sn, 2.4) : 1-0.12*sn*sn); if(i===0) sh.moveTo(w, y); else sh.lineTo(w, y); }
  return new T.ExtrudeGeometry(sh, { depth:0.07, bevelEnabled:true, bevelThickness:0.032, bevelSize:0.034, bevelSegments:6, curveSegments:10 }); }
function makeBoard(){
  var g=new T.Group(), n=64, i, a;
  var hull=new T.Mesh(hullGeo(0.76, 0.31), turq); g.userData.hull=hull;
  g.userData.shape=function(L, W, sk){ sk=sk||0; var u=g.userData; if(u.deck){ u.deck.visible=!!sk; if(sk) u.deck.material=u.dkM[sk]; u.deck.scale.set(W/0.31, L/0.76, 1); u.pad.visible=!sk; u.pin.visible=!sk; u.kick.visible=false; u.kick.material=u.dkK[sk||1]; u.belly.visible=!!sk; if(sk){ u.belly.geometry.dispose(); u.belly.geometry=hullGeo(L*0.6, W*0.9); u.belly.position.z=-L*0.36; } } /* vraies planches : modèle 3D fait d'après les photos (coque, pont, mât, ailes), à la place de la planche dessinée */
    u.want=sk; u.real=u.real||{}; if(u.proc){ u.proc.visible=!(sk && u.real[sk]); for(var rk in u.real) u.real[rk].visible=(+rk===sk); if(sk && !u.real[sk] && typeof propLoad==="function") propLoad(sk===1 ? "elite" : "ultra", function(pr){ if(!u.real[sk]){ var mt=pr.mat.clone(); mt.roughness=0.55; mt.envMapIntensity=0.7; var rm=new T.Mesh(pr.geo, mt), sx=(sk===2 ? 1.52 : 1.5)/1.9, sy=0.95/(pr.m.dy-pr.m.min[1]); rm.rotation.y=-Math.PI/2; rm.scale.set(sx, sy, sx); rm.position.y=-pr.m.dy*sy; rm.castShadow=true; rm.userData.q={ sx:sx, sy:sy, dy:pr.m.dy, lo:pr.m.min[1] }; g.add(rm); u.real[sk]=rm;
      /* dessus de la planche : la vraie photo du pont, plaquée sur les faces du dessus du modèle */
      (function(){ var P=pr.geo.attributes.position.array, I=pr.geo.index.array, dy=pr.m.dy, a=[1e9, -1e9, 1e9, -1e9], q, k; for(q=0;q<P.length;q+=3) if(P[q+1]>dy-0.14){ a[0]=Math.min(a[0], P[q]); a[1]=Math.max(a[1], P[q]); a[2]=Math.min(a[2], P[q+2]); a[3]=Math.max(a[3], P[q+2]); }
        var vp=[], vu=[]; for(q=0;q<I.length;q+=3){ var i0=I[q]*3, i1=I[q+1]*3, i2=I[q+2]*3, ex=P[i1]-P[i0], ey=P[i1+1]-P[i0+1], ez=P[i1+2]-P[i0+2], fx=P[i2]-P[i0], fy=P[i2+1]-P[i0+1], fz=P[i2+2]-P[i0+2], nx=ey*fz-ez*fy, ny=ez*fx-ex*fz, nz=ex*fy-ey*fx, nl=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
          if(ny/nl<0.55 || (P[i0+1]+P[i1+1]+P[i2+1])/3<dy-0.09) continue; [i0, i1, i2].forEach(function(i){ vp.push(P[i], P[i+1]+0.003, P[i+2]); vu.push((P[i+2]-a[2])/(a[3]-a[2]), 1-(P[i]-a[0])/(a[1]-a[0])); }); }
        var dg=new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(new Float32Array(vp), 3)); dg.setAttribute("uv", new T.BufferAttribute(new Float32Array(vu), 2)); dg.computeVertexNormals();
        var dt=new T.TextureLoader().load("props/"+(sk===1 ? "elite" : "ultra")+"_top.jpg"); dt.encoding=T.sRGBEncoding; dt.anisotropy=8;
        rm.add(new T.Mesh(dg, new T.MeshStandardMaterial({ map:dt, roughness:sk===1 ? 0.45 : 0.9, envMapIntensity:0.6, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3 }))); })(); } u.real[sk].visible=(u.want===sk); if(u.want===sk) u.proc.visible=false; }); }
    hull.geometry.dispose(); hull.geometry=hullGeo(L, W); if(g.userData.pad) g.userData.pad.scale.set(W/0.31, L/0.76, 1); if(g.userData.det) g.userData.det.scale.set(W/0.31, 1, L/0.76); };
  /* détails du pont : liseré du pad, poignée de portage, trappe de batterie, voyant, platine de mât, carénage d'hélice */
  var det=new T.Group(), wht=new T.MeshStandardMaterial({ color:0xaab6ba, roughness:0.6, envMapIntensity:0.4 }), dark=new T.MeshStandardMaterial({ color:0x0c0e11, roughness:0.6 }), k;
  var rs=new T.Shape(), rh=new T.Path(); for(k=0;k<=64;k++){ var ra=k/64*Math.PI*2; if(k===0){ rs.moveTo(0.247, -0.12); rh.moveTo(0.237, -0.12); } else { rs.lineTo(0.247*Math.cos(ra), -0.12+0.532*Math.sin(ra)); rh.lineTo(0.237*Math.cos(ra), -0.12+0.522*Math.sin(ra)); } } rs.holes.push(rh);
  var pin=new T.Mesh(new T.ShapeGeometry(rs), wht); pin.rotation.x=-Math.PI/2; pin.position.y=0.0012; det.add(pin); g.userData.pin=pin;
  /* vraies planches : décroché arrière (cale de pied relevée) et marche sous la coque */
  var kick=new T.Mesh(new T.BoxGeometry(0.3, 0.03, 0.13), dark); kick.position.set(0, 0.014, 0.615); kick.rotation.x=-0.3; kick.visible=false; det.add(kick); g.userData.kick=kick;
  var belly=new T.Mesh(hullGeo(0.46, 0.28), turq); belly.rotation.x=-Math.PI/2; belly.scale.z=0.75; belly.position.y=-0.165; belly.visible=false; g.add(belly); g.userData.belly=belly;
  var hdl=new T.Mesh(new T.CapsuleGeometry(0.011, 0.09, 4, 10), dark); hdl.rotation.z=Math.PI/2; hdl.scale.y=1; hdl.position.set(0, 0.001, -0.665); det.add(hdl);
  [-1, 1].forEach(function(o){ var lt=new T.Mesh(new T.BoxGeometry(0.03, 0.008, 0.016), new T.MeshStandardMaterial({ color:0xc9d1d9, roughness:0.25, metalness:0.9 })); lt.position.set(o*0.2, 0.004, -0.2); det.add(lt); });
  var led=new T.Mesh(new T.SphereGeometry(0.011, 10, 8), new T.MeshStandardMaterial({ color:0x35ff8a, emissive:0x35ff8a, emissiveIntensity:2.2 })); led.scale.y=0.4; led.position.set(0, 0.003, 0.695); det.add(led);
  var plt=new T.Mesh(new T.BoxGeometry(0.1, 0.022, 0.22), carbon); plt.position.set(0, -0.118, 0.42); det.add(plt);
  g.add(det); g.userData.det=det;
  var grd=new T.Mesh(new T.TorusGeometry(0.088, 0.007, 8, 28), carbon); grd.position.set(0, -0.9, 0.67); g.add(grd);
  [-1, 1].forEach(function(o){ var st=new T.Mesh(new T.BoxGeometry(0.006, 0.006, 0.05), carbon); st.position.set(o*0.088, -0.9, 0.655); g.add(st); });
  hull.rotation.x=-Math.PI/2; hull.position.y=-0.105; g.add(hull);
  var ps=new T.Shape(); for(i=0;i<=n;i++){ a=i/n*Math.PI*2; var px=0.235*Math.cos(a), py=-0.12+0.52*Math.sin(a); if(i===0) ps.moveTo(px, py); else ps.lineTo(px, py); }
  var pcv=document.createElement("canvas"); pcv.width=pcv.height=128; var px2=pcv.getContext("2d"); px2.fillStyle="#1a1d21"; px2.fillRect(0,0,128,128); px2.strokeStyle="#0b0d0f"; px2.lineWidth=3; for(i=-128;i<256;i+=16){ px2.beginPath(); px2.moveTo(i,0); px2.lineTo(i+128,128); px2.stroke(); px2.beginPath(); px2.moveTo(i+128,0); px2.lineTo(i,128); px2.stroke(); }
  var ptx=new T.CanvasTexture(pcv); ptx.wrapS=ptx.wrapT=T.RepeatWrapping; ptx.repeat.set(9, 9); ptx.encoding=T.sRGBEncoding;
  var pad=new T.Mesh(new T.ShapeGeometry(ps), new T.MeshStandardMaterial({ map:ptx, roughness:0.97, envMapIntensity:0.3 })); pad.rotation.x=-Math.PI/2; pad.position.y=0.0015; g.add(pad); g.userData.pad=pad;
  (function(){ var ds=new T.Shape(), q; for(q=0;q<=64;q++){ var da=q/64*Math.PI*2, dc=Math.cos(da), dn=Math.sin(da), dy=0.76*dn*0.985, dw=0.31*0.985*Math.sign(dc)*Math.pow(Math.abs(dc), 0.62)*(dn>0 ? 1-0.42*Math.pow(dn, 2.4) : 1-0.12*dn*dn); if(q===0) ds.moveTo(dw, dy); else ds.lineTo(dw, dy); }
    function tex(draw){ var cv=document.createElement("canvas"); cv.width=256; cv.height=512; draw(cv.getContext("2d")); var t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(1/0.62, 1/1.52); t.offset.set(0.5, 0.5); t.encoding=T.sRGBEncoding; t.anisotropy=8; return t; }
    var tE=tex(function(c){ c.fillStyle="#101214"; c.fillRect(0, 0, 256, 512); c.lineCap="butt"; c.lineJoin="miter";
      /* chevrons décalés vers un bord, pointe vers le nez : turquoise, orange, gris */
      var L=[[40, "#6fd9d6", 30], [84, "#f08a3c", 12], [108, "#5d6268", 22], [150, "#6fd9d6", 16], [178, "#f08a3c", 9], [214, "#6fd9d6", 40], [268, "#5d6268", 14], [296, "#f08a3c", 16], [334, "#6fd9d6", 22], [372, "#5d6268", 26], [414, "#f08a3c", 10], [440, "#6fd9d6", 30], [486, "#5d6268", 16]];
      L.forEach(function(l, k){ c.strokeStyle=l[1]; c.lineWidth=l[2]; c.beginPath(); var ax=92, y=l[0]; if(k%3===1){ c.moveTo(-10, y+90); c.lineTo(ax, y); c.lineTo(170, y+62); } else if(k%3===2){ c.moveTo(60, y+30); c.lineTo(ax, y); c.lineTo(270, y+150); } else { c.moveTo(-10, y+90); c.lineTo(ax, y); c.lineTo(270, y+150); } c.stroke(); });
      c.fillStyle="#101214"; c.fillRect(0, 0, 256, 34); c.fillRect(0, 478, 256, 34); });
    var tU=tex(function(c){ c.fillStyle="#4c5055"; c.fillRect(0, 0, 256, 512); c.fillStyle="#44484d"; for(var y=0;y<512;y+=6) for(var x=(y/6%2)*3;x<256;x+=6) c.fillRect(x, y, 2, 2); c.fillStyle="#8fb3d6"; c.fillRect(0, 430, 256, 82); c.fillStyle="#4c5055"; c.beginPath(); c.ellipse(128, 300, 150, 190, 0, 0, 6.3); c.fill(); });
    var deck=new T.Mesh(new T.ShapeGeometry(ds), null); g.userData.dkM=[null, new T.MeshPhysicalMaterial({ map:tE, roughness:0.4, clearcoat:0.8, clearcoatRoughness:0.15 }), new T.MeshStandardMaterial({ map:tU, roughness:0.96, envMapIntensity:0.3 })]; g.userData.dkK=[null, new T.MeshStandardMaterial({ color:0x101214, roughness:0.7 }), new T.MeshStandardMaterial({ color:0x44484d, roughness:0.96 })];
    deck.material=g.userData.dkM[1]; deck.rotation.x=-Math.PI/2; deck.position.y=0.0018; deck.visible=false; g.add(deck); g.userData.deck=deck; })();
  new T.TextureLoader().load("../onb-logo.png", function(tx){ tx.encoding=T.sRGBEncoding; var r=tx.image.height/tx.image.width, lg=new T.Mesh(new T.PlaneGeometry(0.34, 0.34*r), new T.MeshBasicMaterial({ map:tx, transparent:true, toneMapped:false, color:0xd9f3f3 }));
    lg.rotation.x=-Math.PI/2; lg.rotation.z=Math.PI; lg.position.set(0, 0.004, -0.5); lg.visible=LOGO_ON; LOGOS.push(lg); (g.userData.proc || g).add(lg); });
  var mast=new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.78, 24), carbon); mast.scale.set(0.016, 1, 0.12); mast.position.set(0, -0.5, 0.42); g.add(mast);
  g.add(limb([0,-0.9,0.02],[0,-0.9,0.78], 0.022, carbon), limb([0,-0.9,0.36],[0,-0.9,0.60], 0.045, carbon));
  function wing(span, chord, z){ var s=new T.Shape(); for(var i=0;i<=48;i++){ var a=i/48*Math.PI*2, x=span/2*Math.cos(a), y=chord/2*Math.sin(a)*(1-0.25*Math.abs(Math.cos(a)))-0.05*Math.cos(a)*Math.cos(a)*span*0.5; if(i===0) s.moveTo(x, y); else s.lineTo(x, y); }
    var w=new T.Mesh(new T.ExtrudeGeometry(s, { depth:0.006, bevelEnabled:true, bevelThickness:0.007, bevelSize:0.008, bevelSegments:3, curveSegments:8 }), carbon); w.rotation.x=-Math.PI/2; w.position.set(0, -0.91, z); return w; }
  g.add(wing(0.86, 0.20, 0.06), wing(0.38, 0.09, 0.80));
  var prop=new T.Group(); for(i=0;i<3;i++){ var bl=new T.Mesh(new T.BoxGeometry(0.012, 0.075, 0.03), carbon); bl.position.y=0.045; var hb=new T.Group(); hb.add(bl); hb.rotation.z=i*2.094; bl.rotation.y=0.5; prop.add(hb); }
  prop.position.set(0, -0.9, 0.67); g.add(prop); g.userData.prop=prop;
  var proc=new T.Group(); while(g.children.length) proc.add(g.children[0]); g.add(proc); g.userData.proc=proc;
  return g;
}
/* Rider articulé : trois poses (couché, à genoux, debout) et tout ce qu'il y a entre les deux. */
/* Corps du rider : modèle « Universal Base Characters » de Quaternius (licence CC0), chargé après coup. Son squelette suit les mêmes points
   d'articulation que le rider dessiné, qui reste affiché tant que le modèle n'est pas arrivé ou s'il ne se charge pas. */
var SKA=null, SKS={}, RIDERS=[];
function skSwap(g, key){ if(g.userData.noSkin || g.userData.skKey===key) return; g.userData.skKey=key; if(g.userData.sk){ g.remove(g.userData.sk.hold); g.userData.sk=null; (g.userData.old||[]).forEach(function(o){ o.visible=true; }); } try{ skAttach(g); }catch(e){} }
function skAttach(g){ var SKA=SKS[g.userData.skKey||"m"]; if(!SKA || g.userData.sk || g.userData.noSkin) return; var j=SKA.j, jn=j.skins[0].joints, bones=[], idx={}, par=[], names=[], i, k, hold=new T.Group();
  for(i=0;i<jn.length;i++){ var nd=j.nodes[jn[i]], b=new T.Bone(); b.name=nd.name; if(nd.translation) b.position.fromArray(nd.translation); if(nd.rotation) b.quaternion.fromArray(nd.rotation); if(nd.scale) b.scale.fromArray(nd.scale); bones.push(b); idx[jn[i]]=i; names.push(nd.name); par.push(-1); }
  for(i=0;i<jn.length;i++){ (j.nodes[jn[i]].children||[]).forEach(function(c){ if(idx[c]!=null){ bones[i].add(bones[idx[c]]); par[idx[c]]=i; } }); }
  for(i=0;i<bones.length;i++) if(par[i]<0) hold.add(bones[i]);
  hold.updateMatrixWorld(true);
  var sk={ s:SKA.s, hold:hold, bones:bones, par:par, names:names, ix:{}, R0:[], P0:[], Lq:[], Lp:[], d0:[], kind:[], aim:[], Wq:[], Wp:[] }, sc=new T.Vector3();
  var AIM={ thigh_l:["calf_l","KF"], calf_l:["foot_l","AF"], foot_l:["ball_l","TF","AF"], thigh_r:["calf_r","KB"], calf_r:["foot_r","AB"], foot_r:["ball_r","TB","AB"], upperarm_l:["lowerarm_l","EF"], lowerarm_l:["hand_l","HF"], upperarm_r:["lowerarm_r","EB"], lowerarm_r:["hand_r","HB"] };
  var TOR={ pelvis:1, spine_01:1, spine_02:1, spine_03:1, neck_01:1, clavicle_l:1, clavicle_r:1 };
  for(i=0;i<bones.length;i++){ sk.ix[names[i]]=i; var q=new T.Quaternion(), p=new T.Vector3(); bones[i].matrixWorld.decompose(p, q, sc); sk.R0.push(q); sk.P0.push(p); sk.Lq.push(bones[i].quaternion.clone()); sk.Lp.push(bones[i].position.clone()); sk.Wq.push(new T.Quaternion()); sk.Wp.push(new T.Vector3()); }
  for(i=0;i<bones.length;i++){ var am=AIM[names[i]]; sk.kind.push(TOR[names[i]] ? 1 : names[i]==="Head" ? 2 : am ? 3 : 0); sk.aim.push(am||null);
    sk.d0.push(am ? sk.P0[sk.ix[am[0]]].clone().sub(sk.P0[i]).normalize().applyQuaternion(sk.R0[i].clone().invert()) : null); }
  var skel=new T.Skeleton(bones, SKA.ibm.map(function(m){ return m.clone(); }));
  var bodyM=null; SKA.parts.forEach(function(pt){ var mt=pt.mat; if(g.userData.mats && g.userData.skKey!=="j" && g.userData.skKey!=="c" && g.userData.skKey!=="d"){ /* Jérémy et Charly gardent leur propre tenue */ if(!bodyM){ bodyM=mt.clone(); var cv=g.userData.mats.ve.color;
        bodyM.onBeforeCompile=function(sh){ sh.uniforms.uVe={ value:cv };
          sh.fragmentShader="uniform vec3 uVe;\n"+sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n float vk=smoothstep(0.05, 0.16, min(diffuseColor.g, diffuseColor.b)-diffuseColor.r); float vl=max(diffuseColor.g, diffuseColor.b); diffuseColor.rgb=mix(diffuseColor.rgb, uVe*(0.35+vl*2.2), vk);"); }; /* le gilet prend la couleur du rider */
        bodyM.customProgramCacheKey=function(){ return "lfvest"; }; } mt=bodyM; }
      var m=new T.SkinnedMesh(pt.geo, mt); m.bind(skel, new T.Matrix4()); m.frustumCulled=false; m.castShadow=true; hold.add(m); });
  hold.scale.setScalar(sk.s); g.add(hold); (g.userData.old||[]).forEach(function(o){ o.visible=false; }); g.userData.sk=sk; if(g.userData.lastPose) g.userData.pose.apply(null, g.userData.lastPose); }
var skV={ up:new T.Vector3(), le:new T.Vector3(), fw:new T.Vector3(), a:new T.Vector3(), b:new T.Vector3(), c:new T.Vector3(), m:new T.Matrix4(), qT:new T.Quaternion(), qH:new T.Quaternion(), q:new T.Quaternion(), ba:new T.Quaternion(), co:new T.Vector3(), yp:new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI) };
/* course à pied : animations de marche et de course livrées avec le personnage, mélangées selon la vitesse */
var CLIPS={}, skC={ a:new T.Quaternion(), b:new T.Quaternion(), c:new T.Quaternion(), y:new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI) };
function clipQ(C, nm, u, out){ var arr=C.q[nm], f=(u-Math.floor(u))*(C.n-1), i0=Math.min(C.n-2, Math.floor(f)); skC.c.fromArray(arr, i0*4); out.fromArray(arr, i0*4+4); skC.c.slerp(out, f-i0); return out.copy(skC.c); }
function clipH(C, k, u){ var arr=C[k], f=(u-Math.floor(u))*(C.n-1), i0=Math.min(C.n-2, Math.floor(f)); return arr[i0]+(arr[i0+1]-arr[i0])*(f-i0); }
function skClip(sk, CL, rn){ var W=CL.walk, R=CL.run, n=sk.bones.length, i, p, q=skC.a, q2=skC.b;
  if(CL.i0==null){ var tl=W.q.thigh_l, tr=W.q.thigh_r, best=1e9; CL.i0=0; for(i=0;i<W.n-1;i++){ var dd=Math.abs(tl[i*4]-tr[i*4])+Math.abs(tl[i*4+3]-tr[i*4+3]); if(dd<best){ best=dd; CL.i0=i/(W.n-1); } } }
  for(i=0;i<n;i++){ var nm=sk.names[i]; p=sk.par[i]; if(W.q[nm]){ clipQ(W, nm, CL.i0, q); clipQ(W, nm, rn.pw, q2); q.slerp(q2, rn.wm); clipQ(R, nm, rn.pr, q2); q.slerp(q2, rn.wr); } else q.copy(sk.Lq[i]);
    if(p<0){ if(nm==="pelvis"){ sk.Wq[i].multiplyQuaternions(skC.y, q); var hy=clipH(W, "hy", CL.i0); hy+=(clipH(W, "hy", rn.pw)-hy)*rn.wm; hy+=(clipH(R, "hy", rn.pr)-hy)*rn.wr; sk.Wp[i].set(0, hy, 0); } else { sk.Wq[i].copy(sk.R0[i]); sk.Wp[i].copy(sk.P0[i]); } continue; }
    sk.Wq[i].multiplyQuaternions(sk.Wq[p], q); sk.Wp[i].copy(sk.Lp[i]).applyQuaternion(sk.Wq[p]).add(sk.Wp[p]); } }
function skPose(g, J, U, hd, rem, rn){ var sk=g.userData.sk, V=skV, k=1/sk.s, n=sk.bones.length, i, p, pass;
  V.up.subVectors(J.N, J.P).normalize(); V.le.subVectors(J.SF, J.SB).normalize(); V.fw.crossVectors(V.le, V.up).normalize(); V.le.crossVectors(V.up, V.fw); V.m.makeBasis(V.le, V.up, V.fw); V.qT.setFromRotationMatrix(V.m);
  V.a.copy(U).normalize(); V.b.set(0, 0, -0.75).addScaledVector(V.fw, 0.5); V.c.crossVectors(V.a, V.b).normalize(); V.b.crossVectors(V.c, V.a); V.m.makeBasis(V.c, V.a, V.b); V.qH.setFromRotationMatrix(V.m);
  V.co.set(0, 0, 0); var CL=rn && CLIPS[g.userData.skKey||"m"]; if(CL) skClip(sk, CL, rn);
  for(pass=CL ? 2 : 0;pass<2;pass++){
    for(i=0;i<n;i++){ p=sk.par[i]; if(p<0){ if(sk.names[i]==="pelvis"){ sk.Wq[i].multiplyQuaternions(V.qT, sk.R0[i]); sk.Wp[i].copy(J.P).multiplyScalar(k).add(V.co); } else { sk.Wq[i].copy(sk.R0[i]); sk.Wp[i].copy(sk.P0[i]); } continue; } /* squelette sans os racine : le bassin est posé directement */
      sk.Wp[i].copy(sk.Lp[i]).applyQuaternion(sk.Wq[p]).add(sk.Wp[p]); if(sk.names[i]==="pelvis") sk.Wp[i].copy(J.P).multiplyScalar(k).add(V.co);
      var kd=sk.kind[i]; if(kd===1) sk.Wq[i].multiplyQuaternions(V.qT, sk.R0[i]); else if(kd===2) sk.Wq[i].multiplyQuaternions(V.qH, sk.R0[i]);
      else { V.ba.multiplyQuaternions(sk.Wq[p], sk.Lq[i]); if(kd===3){ var am=sk.aim[i]; V.a.copy(J[am[1]]).multiplyScalar(k); if(am[2]) V.b.copy(J[am[2]]).multiplyScalar(k); else V.b.copy(sk.Wp[i]); V.a.sub(V.b); if(V.a.lengthSq()<1e-8){ sk.Wq[i].copy(V.ba); continue; } V.a.normalize();
          V.b.copy(sk.d0[i]).applyQuaternion(V.ba); V.q.setFromUnitVectors(V.b, V.a); sk.Wq[i].multiplyQuaternions(V.q, V.ba); } else sk.Wq[i].copy(V.ba); } }
    if(pass===0){ V.co.copy(J.AF).add(J.AB).multiplyScalar(k).sub(sk.Wp[sk.ix.foot_l]).sub(sk.Wp[sk.ix.foot_r]).multiplyScalar(0.5); } }
  for(i=0;i<n;i++){ p=sk.par[i]; if(p<0){ if(sk.names[i]==="pelvis"){ sk.bones[i].quaternion.copy(sk.Wq[i]); sk.bones[i].position.copy(sk.Wp[i]); } continue; } V.q.copy(sk.Wq[p]).invert(); sk.bones[i].quaternion.multiplyQuaternions(V.q, sk.Wq[i]); if(sk.names[i]==="pelvis") sk.bones[i].position.copy(sk.Wp[i]).sub(sk.Wp[p]).applyQuaternion(V.q); }
  i=sk.ix.Head; hd.position.set(0, 0.105, 0.02).applyQuaternion(V.qH).add(sk.Wp[i]).multiplyScalar(sk.s); hd.quaternion.multiplyQuaternions(V.qH, V.yp);
  rem.position.copy(sk.Wp[sk.ix.hand_r]).multiplyScalar(sk.s); }
[["m", "rider2", 0.917], ["f", "rider3", 0.923], ["j", "rider4", 1], ["k", "rider5", 0.923], ["c", "rider6", 0.97], ["d", "rider7", 0.97]].forEach(function(MD){ var mKey=MD[0], mDir=MD[1]; if(!window.fetch) return; fetch(mDir+"/course.json").then(function(r){ return r.ok ? r.json() : null; }).then(function(c){ if(c && c.run && c.walk) CLIPS[mKey]=c; }).catch(function(){}); Promise.all([fetch(mDir+"/corps.gltf").then(function(r){ if(!r.ok) throw 0; return r.json(); }), fetch(mDir+"/corps.bin").then(function(r){ if(!r.ok) throw 0; return r.arrayBuffer(); })]).then(function(R){ var j=R[0], dv=new DataView(R[1]);
  function acc(ai){ var a=j.accessors[ai], bv=j.bufferViews[a.bufferView], nc={ SCALAR:1, VEC2:2, VEC3:3, VEC4:4, MAT4:16 }[a.type], ct=a.componentType, sz=ct===5126 || ct===5125 ? 4 : ct===5123 ? 2 : 1, st=bv.byteStride||nc*sz, o0=(bv.byteOffset||0)+(a.byteOffset||0), out=ct===5126 ? new Float32Array(a.count*nc) : ct===5125 ? new Uint32Array(a.count*nc) : new Uint16Array(a.count*nc), x, c;
    for(x=0;x<a.count;x++) for(c=0;c<nc;c++){ var o=o0+x*st+c*sz; out[x*nc+c]=ct===5126 ? dv.getFloat32(o, true) : ct===5125 ? dv.getUint32(o, true) : ct===5123 ? dv.getUint16(o, true) : dv.getUint8(o); } return { a:out, n:nc, ct:ct, norm:!!a.normalized }; }
  var TL=new T.TextureLoader(); function tex(u, srgb){ var t=TL.load(mDir+"/"+u); t.flipY=false; t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=4; if(srgb) t.encoding=T.sRGBEncoding; return t; }
  var bodyMat=new T.MeshStandardMaterial({ map:tex("peau.jpg", 1), normalMap:tex("peau_n.jpg", 0), roughness:0.62, envMapIntensity:0.7, side:T.DoubleSide }), mats=[bodyMat, bodyMat, bodyMat]; /* personnage Lite Foil : combinaison, gilet d'impact et casque d'origine */
  /* tenue : combinaison sur tout le corps sauf tête, mains et pieds ; gilet d'impact sur le buste (masques par sommet) */
  var jn0=j.skins[0].joints.map(function(n){ return j.nodes[n].name; });
  function suitMask(geo){ var P=geo.attributes.position, N=geo.attributes.normal, SI=geo.attributes.skinIndex.array, SW=geo.attributes.skinWeight.array, n=P.count, M=new Float32Array(n*2), i, k; function ss(a, b, x){ x=Math.max(0, Math.min(1, (x-a)/(b-a))); return x*x*(3-2*x); }
    for(i=0;i<n;i++){ var x=Math.abs(P.getX(i)), y=P.getY(i), ext=0, arm=0; for(k=0;k<4;k++){ var nm=jn0[SI[i*4+k]]||"", w=SW[i*4+k]; if(/^(hand|index|middle|pinky|ring|thumb|foot|ball)/.test(nm)) ext+=w; if(/^(upperarm|lowerarm)/.test(nm)) arm+=w; }
      var skin=Math.max(ss(0.42, 0.6, ext), x<0.25 ? ss(1.545, 1.575, y) : 0), vest=ss(1.0, 1.03, y)*(1-ss(1.49, 1.52, y))*(1-ss(0.165, 0.2, x))*(1-ss(0.3, 0.5, arm)); M[i*2]=1-skin; M[i*2+1]=vest;
      if(vest>0.01){ var d=0.014*vest; P.setXYZ(i, P.getX(i)+N.getX(i)*d, P.getY(i)+N.getY(i)*d, P.getZ(i)+N.getZ(i)*d); } }
    geo.setAttribute("suitM", new T.BufferAttribute(M, 2)); }
  /* jambes : le modèle est livré jambes serrées, la peau d'une jambe suit en partie les os de l'autre et quelques facettes relient les deux.
     On rend chaque sommet à sa jambe et on retire les facettes qui font le pont. */
  function legFix(geo, idx){ var P=geo.attributes.position, SI=geo.attributes.skinIndex.array, SW=geo.attributes.skinWeight.array, n=P.count, side=new Int8Array(n), i, k, re=/^(thigh|calf|foot|ball)_([lr])$/, mir={}, cnt=[0, 0];
    jn0.forEach(function(nm, a){ var m=re.exec(nm); if(m) mir[a]=jn0.indexOf(m[1]+"_"+(m[2]==="l" ? "r" : "l")); });
    for(i=0;i<n;i++){ var wl=0, wr=0; for(k=0;k<4;k++){ var m=re.exec(jn0[SI[i*4+k]]||""); if(m){ if(m[2]==="l") wl+=SW[i*4+k]; else wr+=SW[i*4+k]; } } if(wl+wr<0.02) continue;
      var x=P.getX(i), sd=wl>wr*3 ? 1 : wr>wl*3 ? -1 : Math.abs(x)>0.004 ? (x>0 ? 1 : -1) : (wl>=wr ? 1 : -1); /* poids nets : on garde la jambe ; poids partagés : on tranche par le côté */ if(P.getY(i)<0.86 && wl+wr>0.5) side[i]=sd;
      for(k=0;k<4;k++){ var a=SI[i*4+k], m2=re.exec(jn0[a]||""); if(m2 && (m2[2]==="l" ? 1 : -1)!==sd && mir[a]>=0 && SW[i*4+k]>0){ SI[i*4+k]=mir[a]; cnt[0]++; } } }
    var out=[]; for(i=0;i<idx.length;i+=3){ var a0=side[idx[i]], b0=side[idx[i+1]], c0=side[idx[i+2]]; if((a0>0 || b0>0 || c0>0) && (a0<0 || b0<0 || c0<0)){ cnt[1]++; continue; } out.push(idx[i], idx[i+1], idx[i+2]); }
    (window.__lfLeg=window.__lfLeg||{})[mKey]=cnt; return n>65535 ? new Uint32Array(out) : new Uint16Array(out); }
  var parts=[]; j.nodes.forEach(function(nd){ if(nd.mesh==null || nd.skin==null) return; j.meshes[nd.mesh].primitives.forEach(function(pr){ var geo=new T.BufferGeometry(), A=pr.attributes, w=acc(A.WEIGHTS_0), wa=w.a, x;
      geo.setAttribute("position", new T.BufferAttribute(acc(A.POSITION).a, 3)); geo.setAttribute("normal", new T.BufferAttribute(acc(A.NORMAL).a, 3)); geo.setAttribute("uv", new T.BufferAttribute(acc(A.TEXCOORD_0).a, 2));
      geo.setAttribute("skinIndex", new T.BufferAttribute(new Uint16Array(acc(A.JOINTS_0).a), 4)); if(w.ct!==5126){ var f=new Float32Array(wa.length), dvd=w.ct===5123 ? 65535 : 255; for(x=0;x<wa.length;x++) f[x]=wa[x]/dvd; wa=f; } geo.setAttribute("skinWeight", new T.BufferAttribute(wa, 4));
      geo.setIndex(new T.BufferAttribute(legFix(geo, acc(pr.indices).a), 1)); var mt=mats[2]; parts.push({ geo:geo, mat:mt }); }); });
  var ib=acc(j.skins[0].inverseBindMatrices).a, ibm=[]; for(var q=0;q<ib.length/16;q++) ibm.push(new T.Matrix4().fromArray(ib, q*16));
  SKS[mKey]={ j:j, parts:parts, ibm:ibm, mats:mats, s:MD[2] }; RIDERS.forEach(function(g){ if((g.userData.skKey||"m")!==mKey) return; try{ skAttach(g); }catch(e){ g.userData.noSkin=1; } }); window.__lfSk=(window.__lfSk||0)+1; }).catch(function(){}); });
/* course à pied : foulée calculée (ph = avancée dans la foulée, a = 0 à l'arrêt, 1 en pleine course) */
function runPose(J, ph, a){ var s=Math.sin(ph), hy=0.93+Math.abs(Math.cos(ph))*0.035*a-0.03*a, lean=0.03+0.10*a, tw=s*0.06*a;
  function leg(K, A, Tt, x, p){ var th=Math.sin(p)*0.62*a, sh=th-(0.05+0.2*a+1.0*a*Math.max(0, Math.cos(p))), dn=Math.min(1, Math.max(0, -sh));
    K.set(x, hy-0.44*Math.cos(th), -0.44*Math.sin(th)); A.set(x, Math.max(0.09, K.y-0.43*Math.cos(sh)), K.z-0.43*Math.sin(sh)); Tt.set(x*1.1, Math.max(0.03, A.y-0.05-0.08*dn), A.z-0.14*Math.cos(dn)); }
  function arm(Sh, E, H, sd, sw){ var ua=sw*0.6*a-0.1*a, fa=ua+0.15+1.3*a; E.set(Sh.x+sd*0.05, Sh.y-0.27*Math.cos(ua), Sh.z-0.27*Math.sin(ua)); H.set(E.x-sd*0.04, E.y-0.25*Math.cos(fa), E.z-0.25*Math.sin(fa)); }
  J.P.set(0, hy, 0); J.N.set(0, hy+0.49, -lean); J.H.set(0, hy+0.67, -lean*1.45); J.U.set(0, 1, -0.12*a);
  J.SF.set(-0.19, hy+0.46, -lean+tw); J.SB.set(0.19, hy+0.46, -lean-tw);
  leg(J.KF, J.AF, J.TF, -0.10, ph); leg(J.KB, J.AB, J.TB, 0.10, ph+Math.PI); arm(J.SF, J.EF, J.HF, -1, -s); arm(J.SB, J.EB, J.HB, 1, s); }
function makeRider(){
  var g=new T.Group(), suit=new T.MeshPhysicalMaterial({ color:0x0c0e11, roughness:0.55, clearcoat:0.35, clearcoatRoughness:0.5 }), suit2=new T.MeshPhysicalMaterial({ color:0x0c7f86, roughness:0.55, clearcoat:0.3, clearcoatRoughness:0.5 }), skin=new T.MeshStandardMaterial({ color:0xc18f6c, roughness:0.62 }), vest=new T.MeshStandardMaterial({ color:0x12b4bb, roughness:0.72 }), white=new T.MeshPhysicalMaterial({ color:0xf4f5f6, roughness:0.22, clearcoat:1 }), dark=new T.MeshPhysicalMaterial({ color:0x050608, roughness:0.08, metalness:0.6, clearcoat:1 });
  var POSE=[
   { P:[0,0.115,0.25], N:[0,0.175,-0.25], H:[0,0.27,-0.40], SF:[-0.19,0.155,-0.22], SB:[0.19,0.155,-0.22], EF:[-0.275,0.10,-0.39], EB:[0.275,0.10,-0.39], HF:[-0.245,0.065,-0.57], HB:[0.245,0.065,-0.57], KF:[-0.145,0.095,0.62], KB:[0.145,0.095,0.62], AF:[-0.185,0.045,0.99], AB:[0.185,0.045,0.99], TF:[-0.195,-0.035,1.105], TB:[0.195,-0.035,1.105], U:[0,0.5,-0.87] },
   { P:[0,0.43,0.22], N:[0,0.87,0.03], H:[0,1.03,-0.02], SF:[-0.19,0.84,0.04], SB:[0.19,0.84,0.04], EF:[-0.255,0.59,-0.11], EB:[0.255,0.59,-0.11], HF:[-0.235,0.37,-0.30], HB:[0.235,0.37,-0.30], KF:[-0.10,0.085,-0.05], KB:[0.10,0.085,-0.05], AF:[-0.10,0.075,0.42], AB:[0.10,0.075,0.42], TF:[-0.10,0.045,0.56], TB:[0.10,0.045,0.56], U:[0,1,-0.12] },
   { P:[0.035,0.92,0.06], N:[0.07,1.42,-0.02], H:[0.082,1.60,-0.05], SF:[0.065,1.385,-0.185], SB:[0.065,1.385,0.185], EF:[0.165,1.175,-0.39], EB:[0.155,1.165,0.39], HF:[0.27,1.10,-0.565], HB:[0.30,1.05,0.495], KF:[0.075,0.51,-0.19], KB:[0.085,0.51,0.30], AF:[0.01,0.10,-0.27], AB:[0.02,0.10,0.38], TF:[0.14,0.05,-0.29], TB:[0.15,0.05,0.40], U:[0,1,0] } ];
  var J={}, k, segs=[], ST=POSE[2]; for(k in ST) J[k]=new T.Vector3();
  function lathe(L, pr, mat){ var pts=[new T.Vector2(0.001, -L/2-pr[0][1]*0.6)], i; for(i=0;i<pr.length;i++) pts.push(new T.Vector2(pr[i][1], -L/2+pr[i][0]*L)); pts.push(new T.Vector2(0.001, L/2+pr[pr.length-1][1]*0.6)); var sp=new T.SplineCurve(pts).getPoints(26); return new T.Mesh(new T.LatheGeometry(sp, 18), mat); }
  function seg(a, b, r, mat, r2, sx, sz, torso){ var va=new T.Vector3().fromArray(ST[a]), L=va.distanceTo(new T.Vector3().fromArray(ST[b])), m=Array.isArray(r) ? lathe(L, r, mat) : limb([0,-L/2,0],[0,L/2,0], r, mat, r2); g.add(m); segs.push({ m:m, a:a, b:b, L:L, sx:sx||1, sz:sz||1, t:!!torso }); }
  var CALF=[[0,0.038],[0.25,0.044],[0.62,0.064],[0.85,0.056],[1,0.054]], THIGH=[[0,0.056],[0.2,0.064],[0.6,0.084],[0.9,0.092],[1,0.085]], UARM=[[0,0.054],[0.3,0.052],[0.55,0.049],[1,0.040]], FARM=[[0,0.041],[0.25,0.046],[0.7,0.036],[1,0.030]];
  seg("AF","KF",CALF,suit); seg("KF","P",THIGH,suit); seg("AB","KB",CALF,suit); seg("KB","P",THIGH,suit);
  seg("AF","TF",[[0,0.050],[0.5,0.052],[1,0.040]],dark,0,1.25,0.7); seg("AB","TB",[[0,0.050],[0.5,0.052],[1,0.040]],dark,0,1.25,0.7);
  seg("P","N",[[0,0.120],[0.22,0.108],[0.40,0.112],[0.68,0.140],[0.86,0.128],[0.95,0.085],[1,0.055]],suit,0,0.80,1.16,true);
  seg("P","N",[[0.30,0.118],[0.42,0.122],[0.68,0.151],[0.84,0.140],[0.90,0.118]],vest,0,0.86,1.14,true); /* gilet d'impact */
  seg("P","N",[[0.40,0.128],[0.44,0.130],[0.48,0.128]],dark,0,0.86,1.14,true); seg("P","N",[[0.60,0.150],[0.64,0.153],[0.68,0.152]],dark,0,0.86,1.14,true); /* sangles */
  seg("SF","EF",UARM,suit2); seg("EF","HF",FARM,suit); seg("SB","EB",UARM,suit2); seg("EB","HB",FARM,suit); seg("N","H",0.047,skin);
  seg("AF","KF",[[0.02,0.041],[0.16,0.045],[0.30,0.052]],suit2); seg("AB","KB",[[0.02,0.041],[0.16,0.045],[0.30,0.052]],suit2); seg("KF","P",[[0.02,0.060],[0.10,0.064],[0.18,0.066]],dark); seg("KB","P",[[0.02,0.060],[0.10,0.064],[0.18,0.066]],dark);
  var pel=new T.Mesh(new T.SphereGeometry(0.135, 18, 14), suit); pel.scale.set(0.95,0.82,1.12); var ch=new T.Mesh(new T.SphereGeometry(0.165, 20, 16), vest); ch.scale.set(0.001,0.001,0.001);
  var belt=new T.Group(), st1=new T.Mesh(new T.TorusGeometry(0.143, 0.012, 8, 28), dark); st1.rotation.x=Math.PI/2; st1.scale.set(0.82,1.14,1); belt.add(st1);
  var j1=new T.Mesh(new T.SphereGeometry(0.062, 14, 10), suit2), j2=j1.clone(), h1=(function(){ var hg=new T.Group(), pm=new T.Mesh(new T.BoxGeometry(0.030, 0.085, 0.078), skin); pm.position.y=0.045; hg.add(pm); for(var fi=0;fi<4;fi++){ var fg=limb([0.004, 0.085, -0.029+fi*0.0195], [0.034, 0.118, -0.029+fi*0.0195], 0.0095, skin); var f2=limb([0.034, 0.118, -0.029+fi*0.0195], [0.052, 0.092, -0.029+fi*0.0195], 0.0085, skin); hg.add(fg, f2); } hg.add(limb([0.0, 0.03, 0.04], [0.03, 0.07, 0.052], 0.011, skin)); return hg; })(), h2=h1.clone(), rem=new T.Mesh(new T.CapsuleGeometry(0.022, 0.07, 4, 10), turq);
  var hd=new T.Group(), head=new T.Mesh(new T.SphereGeometry(0.1, 22, 18), skin); head.scale.set(0.90,1.10,1.0); var helm=new T.Mesh(new T.SphereGeometry(0.117, 24, 16, 0, Math.PI*2, 0, Math.PI*0.55), white); helm.position.set(0,0.018,0.005); helm.rotation.x=0.10;
  var vis=new T.Mesh(new T.BoxGeometry(0.105, 0.034, 0.022), dark); vis.position.set(0.003,0.012,-0.098); vis.scale.set(1.25, 0.9, 1); vis.position.set(0, 0.012, -0.090);
  var nose=new T.Mesh(new T.ConeGeometry(0.014, 0.036, 8), skin); nose.rotation.x=-Math.PI/2+0.5; nose.position.set(0, -0.022, -0.096); var jaw=new T.Mesh(new T.SphereGeometry(0.062, 14, 10), skin); jaw.scale.set(0.95, 0.7, 0.9); jaw.position.set(0, -0.07, -0.03);
  var brim=new T.Mesh(new T.CylinderGeometry(0.10, 0.118, 0.012, 20, 1, false, Math.PI*0.75, Math.PI*0.5), white); brim.position.set(0, 0.045, -0.02); var strap=new T.Mesh(new T.TorusGeometry(0.098, 0.006, 6, 20, Math.PI), dark); strap.rotation.set(0, Math.PI/2, Math.PI); strap.position.set(0, -0.005, 0.0);
  hd.add(head, helm, vis, nose, jaw, brim, strap);
  [0.062,-0.062].forEach(function(o){ var e=new T.Mesh(new T.SphereGeometry(0.03, 10, 8), white); e.position.set(o*1.55,0,0); e.scale.set(0.5,1.2,1.1); hd.add(e); });
  g.add(pel, ch, belt, j1, j2, h1, h2, rem, hd);
  var vx=new T.Vector3(), vy=new T.Vector3(), vz=new T.Vector3(), d=new T.Vector3(), mt=new T.Matrix4(), qT=new T.Quaternion(), a=new T.Vector3(), b=new T.Vector3();
  function basis(y, zr, q){ vy.copy(y).normalize(); vx.crossVectors(vy, zr).normalize(); vz.crossVectors(vx, vy).normalize(); mt.makeBasis(vx, vy, vz); q.setFromRotationMatrix(mt); }
  g.userData.old=segs.map(function(x){ return x.m; }).concat([pel, ch, belt, j1, j2, h1, h2, head, helm, vis, nose, jaw, brim, strap], hd.children.slice(7));
  g.userData.pose=function(u, rl, cr, tt, tk, rn){ g.userData.lastPose=[u, rl, cr, tt, tk]; u=Math.max(0, Math.min(1.9999, u)); var w=Math.max(0, Math.min(1, u-1)); rl=(rl||0)*w; cr=(cr||0)*w; tt=tt||0; tk=Math.max(0, Math.min(1, tk||0))*w; tk=tk*tk*(3-2*tk); var i=Math.floor(u), f=u-i, A=POSE[i], B=POSE[i+1], s; f=f*f*(3-2*f);
    for(k in J){ a.fromArray(A[k]); b.fromArray(B[k]); J[k].lerpVectors(a, b, f); }
    if(rn){ w=0; runPose(J, rn.ph, rn.a); }
    if(w>0){ var dy=cr*0.13+Math.sin(tt*1.6)*0.004*w, ar=Math.abs(rl), sw=Math.sin(tt*2.3)*0.012*w, up=["P","N","H","SF","SB","EF","EB","HF","HB"];
      for(i=0;i<up.length;i++){ J[up[i]].y-=dy*(up[i]==="P" ? 1 : 1.12); J[up[i]].x+=rl*(up[i]==="P" ? 0.05 : 0.16); }
      J.KF.x+=cr*0.075; J.KB.x+=cr*0.075; J.KF.y-=dy*0.45; J.KB.y-=dy*0.45; J.KF.z-=cr*0.03; J.KB.z+=cr*0.03;
      /* bras : ils s'écartent et font contrepoids dans les virages, le bras extérieur monte, l'intérieur descend vers l'eau */
      var ro=Math.max(0, -rl), ri=Math.max(0, rl); sw*=1+ar*3;
      J.HF.y+=ar*0.10+ro*0.34-ri*0.20+sw; J.HF.z-=ar*0.16; J.HF.x-=rl*0.30; J.EF.y+=ar*0.05+ro*0.16-ri*0.10; J.EF.z-=ar*0.09; J.EF.x-=rl*0.14;
      J.HB.y+=ar*0.10+ro*0.30-ri*0.22-sw; J.HB.z+=ar*0.18; J.HB.x-=rl*0.26; J.EB.y+=ar*0.05+ro*0.14-ri*0.10; J.EB.z+=ar*0.10; J.EB.x-=rl*0.12; J.H.x+=rl*0.05; J.H.z-=cr*0.02;
      if(tk>0){ /* position de vitesse : accroupi, buste penché vers l'avant, bras avant tendu bas, bras arrière replié dans le dos */
        var ty=tk*(1-ar*0.6); for(i=0;i<up.length;i++) J[up[i]].y-=ty*(up[i]==="P" ? 0.10 : 0.15); J.KF.x+=ty*0.06; J.KB.x+=ty*0.06; J.KF.y-=ty*0.04; J.KB.y-=ty*0.04;
        J.N.z-=ty*0.08; J.SF.z-=ty*0.09; J.SB.z-=ty*0.07; J.H.z-=ty*0.15; J.H.y-=ty*0.03; J.N.x+=ty*0.05; J.SF.x+=ty*0.05; J.SB.x+=ty*0.05; J.H.x+=ty*0.07;
        a.set(0.20, J.SF.y-0.36, J.SF.z-0.36); J.HF.lerp(a, ty*0.85); a.set(0.22, J.SF.y-0.20, J.SF.z-0.19); J.EF.lerp(a, ty*0.85);
        a.set(-0.09, J.P.y+0.13, J.P.z+0.06); J.HB.lerp(a, ty*0.85); a.set(-0.04, J.SB.y-0.26, J.SB.z+0.13); J.EB.lerp(a, ty*0.85); } }
    d.subVectors(J.N, J.P); a.subVectors(J.SB, J.SF).normalize(); basis(d, a, qT);
    for(i=0;i<segs.length;i++){ s=segs[i]; d.subVectors(J[s.b], J[s.a]); var L=d.length(); s.m.position.copy(J[s.a]).addScaledVector(d, 0.5); if(s.t) s.m.quaternion.copy(qT); else s.m.quaternion.setFromUnitVectors(UP, d.normalize()); s.m.scale.set(s.sx, L/s.L, s.sz); }
    pel.position.copy(J.P); pel.quaternion.copy(qT); ch.position.lerpVectors(J.P, J.N, 0.72); ch.quaternion.copy(qT); belt.position.lerpVectors(J.P, J.N, 0.5); belt.quaternion.copy(qT);
    j1.position.copy(J.SF); j2.position.copy(J.SB); h1.position.copy(J.HF); h2.position.copy(J.HB); d.subVectors(J.HF, J.EF).normalize(); h1.quaternion.setFromUnitVectors(UP, d); h1.position.addScaledVector(d, -0.03); d.subVectors(J.HB, J.EB).normalize(); h2.quaternion.setFromUnitVectors(UP, d); h2.position.addScaledVector(d, -0.03); rem.position.copy(J.HB); rem.position.y+=0.02;
    hd.position.copy(J.H); a.set(0,0,1); basis(J.U, a, hd.quaternion); if(g.userData.sk) skPose(g, J, J.U, hd, rem, rn); };
  g.userData.mats={ su:suit2, ve:vest, he:white, sk:skin }; g.userData.pose(2); RIDERS.push(g); try{ skAttach(g); }catch(e){ g.userData.noSkin=1; } return g;
}
function shadows(o){ o.traverse(function(m){ if(m.isMesh){ m.castShadow=true; m.receiveShadow=true; } }); return o; }
/* garage : showroom 3D de notre dessin (plateau tournant, rampes de lumière, logo), posé haut au-dessus de l'eau */
var GAR={ g:null, y:320 };
function garBuild(){ var g=new T.Group(), i, B=function(c){ return new T.MeshBasicMaterial({ color:c, fog:false }); };
  var room=new T.Mesh(new T.BoxGeometry(34, 14, 34), new T.MeshBasicMaterial({ color:0x070a0f, side:T.BackSide, fog:false })); room.position.y=6.6; g.add(room);
  var fl=new T.Mesh(new T.CircleGeometry(17, 48), new T.MeshBasicMaterial({ color:0x0b0f14, fog:false })); fl.rotation.x=-Math.PI/2; fl.position.y=0.001; fl.receiveShadow=true; g.add(fl);
  var pl=new T.Mesh(new T.CylinderGeometry(2.6, 2.75, 0.14, 48), new T.MeshBasicMaterial({ color:0x1b2129, fog:false })); pl.position.y=0.07; g.add(pl); GAR.pl=pl;
  var rg=new T.Mesh(new T.TorusGeometry(2.68, 0.035, 8, 64), B(0x35e0d0)); rg.rotation.x=Math.PI/2; rg.position.y=0.15; g.add(rg);
  var rg2=new T.Mesh(new T.RingGeometry(3.4, 3.5, 64), B(0x1b6f78)); rg2.rotation.x=-Math.PI/2; rg2.position.y=0.004; g.add(rg2);
  /* mur du fond : rampes de lumière verticales et grand panneau au logo */
  for(i=0;i<9;i++){ var br=new T.Mesh(new T.BoxGeometry(0.16, 5.2, 0.08), B(i%3===1 ? 0xb8503a : 0x1f9aa0)); br.position.set(-9.5+i*0.62, 3.1, -7.5); g.add(br); }
  for(i=0;i<9;i++){ var br2=new T.Mesh(new T.BoxGeometry(0.16, 5.2, 0.08), B(i%3===1 ? 0xb8503a : 0x1f9aa0)); br2.position.set(4.6+i*0.62, 3.1, -7.5); g.add(br2); }
  var pn=new T.Mesh(new T.PlaneGeometry(7.6, 4.6), B(0x071821)); pn.position.set(0, 3.2, -7.6); g.add(pn);
  var pe=new T.Mesh(new T.PlaneGeometry(7.75, 4.75), B(0x1b8f96)); pe.position.set(0, 3.2, -7.63); g.add(pe);
  new T.TextureLoader().load("../onb-logo.png", function(tx){ tx.encoding=T.sRGBEncoding; var r=tx.image.height/tx.image.width, w=5.6, lg=new T.Mesh(new T.PlaneGeometry(w, w*r), new T.MeshBasicMaterial({ map:tx, transparent:true, toneMapped:false, fog:false })); lg.position.set(0, 3.2, -7.55); g.add(lg); });
  /* portique et projecteurs */
  var tm=new T.MeshStandardMaterial({ color:0x2b3037, roughness:0.5, metalness:0.7 });
  [-1, 1].forEach(function(o){ var t1=new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 20, 8), tm); t1.rotation.z=Math.PI/2; t1.position.set(0, 7.4, o*2.6-1); g.add(t1); });
  for(i=0;i<9;i++){ var t2=new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 5.3, 6), tm); t2.rotation.x=Math.PI/2; t2.rotation.z=(i%2 ? 0.5 : -0.5); t2.position.set(-8+i*2, 7.4, -1); g.add(t2); }
  [[-4.5, -3.6], [0, -3.6], [4.5, -3.6], [-3, 1.6], [3, 1.6]].forEach(function(p){ var c=new T.Mesh(new T.CylinderGeometry(0.2, 0.3, 0.5, 14), tm); c.position.set(p[0], 7.05, p[1]); g.add(c); var l=new T.Mesh(new T.CircleGeometry(0.27, 16), B(0xfff6e0)); l.rotation.x=Math.PI/2; l.position.set(p[0], 6.79, p[1]); g.add(l);
    var cone=new T.Mesh(new T.ConeGeometry(2.2, 6.7, 24, 1, true), new T.MeshBasicMaterial({ color:0xcfeaff, transparent:true, opacity:0.014, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending, fog:false })); cone.position.set(p[0], 3.45, p[1]); g.add(cone); });
  var sh=new T.Mesh(new T.CircleGeometry(1.5, 32), new T.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:0.45, depthWrite:false, fog:false })); sh.rotation.x=-Math.PI/2; sh.scale.set(0.55, 1.15, 1); sh.position.y=0.146; g.add(sh); GAR.sh=sh;
  var kl=new T.PointLight(0xdff3ff, 1.1, 26, 1.6); kl.position.set(3.5, 5.5, 5); g.add(kl); var kl2=new T.PointLight(0x35e0d0, 0.7, 22, 1.6); kl2.position.set(-5, 3, -4); g.add(kl2);
  g.visible=false; scene.add(g); GAR.g=g; }
function garReal(on){ var R=board.userData.real||{}, k; for(k in R){ var q=R[k].userData.q; if(q){ R[k].scale.y=on ? q.sx : q.sy; R[k].position.y=-q.dy*(on ? q.sx : q.sy); } } if(!on) board.rotation.set(0, 0, 0); }
function garShow(){ if(!GAR.g) garBuild(); var g=GAR.g, Y=GAR.y, first=!g.visible; g.visible=true; g.position.set(S.x, Y, S.z); garReal(true);
  /* planche en vraies proportions, penchée vers la caméra, qui tourne sur le plateau ; avatar debout à côté */
  var sp=time*0.45, tall=cam.aspect<1, R=board.userData.real||{}, rm=R[board.userData.want], hgt=rm && rm.visible ? (rm.userData.q.dy-rm.userData.q.lo)*rm.userData.q.sx : 0.96;
  rig.position.set(S.x-0.55, Y+0.14+hgt+0.22, S.z); rig.rotation.set(0, 0, 0); board.rotation.set(0.3, sp, 0); board.visible=true; GAR.sh.position.x=-0.55; GAR.sh.rotation.z=-sp;
  rider.visible=true; rider.position.set(2.15, -hgt-0.22, 0.55); rider.rotation.set(0, Math.PI+0.25, 0); rider.scale.y=rider.scale.x; rider.userData.pose(2, 0, 0, time, 0, { ph:0, a:0, pw:0, pr:0, wm:0, wr:0 });
  var d=tall ? 6.2 : 4.6; tmp.set(S.x+0.5, Y+(tall ? 2.1 : 1.7), S.z+d); if(first) camPos.copy(tmp); else camPos.lerp(tmp, 0.1); camLook.set(S.x+0.35, Y+(tall ? -1.75 : 0.55), S.z); }
var rig=new T.Group(), board=shadows(makeBoard()), rider=shadows(makeRider()); rig.add(board, rider); scene.add(rig);
var ghost=new T.Group(), gMat=new T.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.26, depthWrite:false });
(function(){ var b=makeBoard(), r=makeRider(); r.userData.noSkin=1; ghost.userData.r=r; ghost.add(b, r); ghost.traverse(function(o){ if(o.isMesh) o.material=gMat; }); ghost.visible=false; scene.add(ghost); })();

/* ---------- parcours ---------- */
var TRK=[[[0,231],[-119,217],[-231,154],[-280,42],[-224,-84],[-105,-161],[28,-189],[161,-147],[238,-49],[301,63],[266,168],[140,231],[0,231]],
  [[0,231],[-105,214],[-180,150],[-190,60],[-110,5],[10,-10],[120,30],[175,120],[140,231],[0,231]],
  [[0,231],[-110,205],[-205,160],[-275,70],[-215,-10],[-250,-95],[-160,-150],[-60,-105],[40,-165],[140,-105],[215,-20],[255,80],[215,170],[110,231],[0,231]]];
function trkLen(p){ var L=0; for(var i=1;i<p.length;i++) L+=Math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1]); return L; }
var PTS=PORT ? PORT.trk : TRK[CFG.c], GW=13, gates=[];
var bOr=new T.MeshPhysicalMaterial({ color:0xf2560c, roughness:0.42, clearcoat:0.6, clearcoatRoughness:0.3 }), bTq=new T.MeshPhysicalMaterial({ color:0x10b9c0, roughness:0.42, clearcoat:0.6, emissive:0x0a5e60, emissiveIntensity:0 }), bWh=new T.MeshPhysicalMaterial({ color:0xf4f4f2, roughness:0.42, clearcoat:0.6 });
function buoy(big){ var g=new T.Group(), s=big?1.6:1, pts=[], i; for(i=0;i<=14;i++){ var t=i/14; pts.push(new T.Vector2((0.50-0.09*t+0.035*Math.sin(t*Math.PI))*s*(i===0?0.86:1), (t*1.3-0.15)*s)); }
  var body=new T.Mesh(new T.LatheGeometry(pts, 24), big?bWh:bOr), band=new T.Mesh(new T.CylinderGeometry(0.452*s, 0.482*s, 0.30*s, 24, 1, true), bTq); band.position.y=0.60*s;
  var top=new T.Mesh(new T.SphereGeometry(0.41*s, 24, 12, 0, Math.PI*2, 0, Math.PI/2), big?bTq:bOr); top.position.y=1.15*s; top.scale.y=1.25; g.add(body, band, top); return g; }
(function(){
  for(var i=0;i<PTS.length;i++){ var p=PTS[i], a=PTS[Math.max(0,i-1)], b=PTS[Math.min(PTS.length-1,i+1)]; if(i===0){ a=PORT ? p : [20,231]; b=PTS[1]; } if(i===PTS.length-1){ a=PTS[i-1]; b=PORT ? p : [-20,231]; }
    var dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx, dz), nx=-dz/L, nz=dx/L, fin=(i===0||i===PTS.length-1);
    var G={ x:p[0], z:p[1], ax:p[0]+nx*GW, az:p[1]+nz*GW, bx:p[0]-nx*GW, bz:p[1]-nz*GW, dx:dx/L, dz:dz/L, fin:fin, m:[] };
    if(i<PTS.length-1){ G.m.push(buoy(fin), buoy(fin)); G.m[0].position.set(G.ax, 0, G.az); G.m[1].position.set(G.bx, 0, G.bz); scene.add(G.m[0], G.m[1]); } else if(PORT){ G.m.push(buoy(true), buoy(true)); G.m[0].position.set(G.ax, 0, G.az); G.m[1].position.set(G.bx, 0, G.bz); scene.add(G.m[0], G.m[1]); } else G.m=gates[0].m;
    gates.push(G); }
  var cv=document.createElement("canvas"); cv.width=1024; cv.height=128; var x=cv.getContext("2d"); x.fillStyle="#0b2530"; x.fillRect(0,0,1024,128); x.fillStyle="#18c5c9"; x.fillRect(0,0,1024,10); x.fillRect(0,118,1024,10);
  var tx=new T.CanvasTexture(cv); tx.encoding=T.sRGBEncoding; var im=new Image(); im.onload=function(){ var h=100, w=h*im.width/im.height; for(var k=0;k<3;k++) x.drawImage(im, 512+(k-1)*340-w/2, 14, w, h); tx.needsUpdate=true; }; im.src="../onb-logo.png";
  var G0=gates[0], ban=new T.Mesh(new T.PlaneGeometry(GW*2, 1.5), new T.MeshStandardMaterial({ map:tx, side:T.DoubleSide, roughness:0.8 }));
  ban.position.set(G0.x, 6.2, G0.z); ban.rotation.y=Math.atan2(G0.dx, G0.dz)+Math.PI; scene.add(ban);
  [0,1].forEach(function(k){ var po=new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 6.4, 10), bWh); po.position.set(k?G0.bx:G0.ax, 3.8, k?G0.bz:G0.az); scene.add(po); });
  if(PORT){ var GF=gates[gates.length-1], ban2=ban.clone(); ban2.position.set(GF.x, 6.2, GF.z); ban2.rotation.y=Math.atan2(GF.dx, GF.dz)+Math.PI; scene.add(ban2); [0,1].forEach(function(k){ var po=new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 6.4, 10), bWh); po.position.set(k?GF.bx:GF.ax, 3.8, k?GF.bz:GF.az); scene.add(po); }); }
  /* balisage sur l'eau comme en ville : flèches le long du parcours, bouées plus grosses, colonnes de lumière sur la prochaine porte */
  gates.forEach(function(G, n){ if(n<gates.length-1) G.m.forEach(function(b){ b.scale.setScalar(1.5); }); });
  var ac=document.createElement("canvas"); ac.width=ac.height=64; var ax=ac.getContext("2d"); ax.strokeStyle="#ffffff"; ax.lineWidth=12; ax.lineCap="round"; ax.lineJoin="round"; ax.beginPath(); ax.moveTo(10, 44); ax.lineTo(32, 18); ax.lineTo(54, 44); ax.stroke();
  var arr=[], d=new T.Object3D(), t; for(i=0;i<PTS.length-1;i++){ var A=PTS[i], B=PTS[i+1], ex=B[0]-A[0], ez=B[1]-A[1], EL=Math.hypot(ex, ez); ex/=EL; ez/=EL; for(t=14;t<EL-10;t+=11) arr.push([A[0]+ex*t, A[1]+ez*t, Math.atan2(-ex, -ez), i]); }
  var am=new T.InstancedMesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map:new T.CanvasTexture(ac), transparent:true, opacity:1, depthWrite:false, fog:false }), arr.length); d.rotation.order="YXZ";
  arr.forEach(function(p, n){ d.position.set(p[0], 0.16, p[1]); d.rotation.set(-Math.PI/2, p[2], 0); d.updateMatrix(); am.setMatrixAt(n, d.matrix); }); am.frustumCulled=false; am.renderOrder=2; scene.add(am);
  var bm=new T.MeshBasicMaterial({ color:0x35e0d0, transparent:true, opacity:0.3, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending, fog:false }), bea=[0, 1].map(function(){ var b=new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 44, 20, 1, true), bm); b.renderOrder=3; scene.add(b); return b; });
  var cA=new T.Color(0x35e0d0), cB=new T.Color(0x2a6f86), last=-9;
  window.__lfMarks=function(on, gi){ am.visible=on; bea[0].visible=bea[1].visible=on; if(!on) return; var G=gates[Math.min(gi, gates.length-1)]; bea[0].position.set(G.ax, 22, G.az); bea[1].position.set(G.bx, 22, G.bz); bm.opacity=0.24+0.1*Math.sin(Date.now()/160);
    if(gi!==last){ last=gi; arr.forEach(function(p, n){ am.setColorAt(n, p[3]===gi-1 ? cA : p[3]>=gi ? cB : cB); }); arr.forEach(function(p, n){ if(p[3]<gi-1) am.setColorAt(n, new T.Color(0x16323c)); }); am.instanceColor.needsUpdate=true; } };
})();
/* Port de Canet : sol peint, quais, pontons, bateaux à quai, immeubles, digues en enrochement, feux d'entrée et grande roue au pied de la jetée Sud.
   Décor de notre dessin d'après le plan du lieu ; les bateaux et les immeubles sont nos modèles (créés sur Meshy), sans marque ni enseigne. */
if(PORT) (function(){ var c=new T.Color(), m=new T.Matrix4(), q=new T.Quaternion(), sc=new T.Vector3(), v=new T.Vector3(), QY=PORT.QY, Z0=PORT.Z0, E0=PORT.E0, N0=PORT.N0, CS=PORT.CS, NE=PORT.NE, NN=PORT.NN, G=PORT.G, fe=PORT.fe, W1=NE+1, i, j, a, b;
  var WH=[185, -152]; function park(e, n){ return e>82 && e<222 && n>-262 && n<-126; } function tech(e, n){ return e>-130 && e<190 && n>128 && n<340; }
  /* --- le sol, peint une fois : pierre de bord, quai, route, trottoir, parking, plages --- */
  var TW=PORT.mob ? 1024 : 2048, TH=Math.round(TW*PORT.H/PORT.W), cv=document.createElement("canvas"); cv.width=TW; cv.height=TH; var cx=cv.getContext("2d"), id=cx.createImageData(TW, TH), D=id.data, sa=SP.sand;
  for(j=0;j<TH;j++){ var n=N0+(1-(j+0.5)/TH)*PORT.H; for(i=0;i<TW;i++){ var e=E0+(i+0.5)/TW*PORT.W, f=fe(e, n), r, g, bl, o=(j*TW+i)*4, nz=0.9+0.2*hash(i*0.37+j*1.31, j*0.73-i*0.11);
      if(f===null || f<1.1){ r=152; g=148; bl=140; }
      else if(PORT.jet(e, n)){ r=g=134; bl=130; if(f>3.2){ r=g=bl=120; } }
      else if(PORT.sand(e, n)){ r=sa[0]*255; g=sa[1]*255; bl=sa[2]*255; }
      else if(f<8){ r=134; g=130; bl=122; }
      else if(f<8.3 || (f>14.7 && f<15)){ r=g=bl=205; nz=1; }
      else if(f<14.7){ r=58; g=60; bl=64; if(Math.abs(f-11.5)<0.11){ r=g=bl=168; } }
      else if(f<17.4){ r=168; g=162; bl=152; }
      else if(park(e, n)){ r=62; g=64; bl=68; if((((n+262)%16)+16)%16<5.2 && (e-82)%2.7<0.17){ r=g=bl=200; } }
      else if(tech(e, n)){ r=g=150; bl=146; }
      else { var lw=vnoise(e/41+5.3, n/41+2.1); if(lw>0.66){ r=88; g=108; bl=64; } else { r=178; g=162; bl=134; } }
      D[o]=Math.min(255, r*nz); D[o+1]=Math.min(255, g*nz); D[o+2]=Math.min(255, bl*nz); D[o+3]=255; } }
  cx.putImageData(id, 0, 0); var tex=new T.CanvasTexture(cv); tex.encoding=T.sRGBEncoding; try{ tex.anisotropy=Math.min(8, renderer.capabilities.getMaxAnisotropy()); }catch(e1){}
  /* --- le maillage : bords nets tirés de la distance à l'eau, murs de quai verticaux --- */
  var P=[], U=[];
  function vx(e, n, f, y){ P.push(n, y===undefined ? PORT.he(e, n, f) : y, e-Z0); U.push((e-E0)/PORT.W, (n-N0)/PORT.H); }
  function tri(A, B, C){ vx(A[0], A[1], A[2]); vx(B[0], B[1], B[2]); vx(C[0], C[1], C[2]); }
  function cell(ci, cj){ var e0=E0+ci*CS, n0=N0+cj*CS, o=cj*W1+ci, C=[[e0, n0, G[o]], [e0+CS, n0, G[o+1]], [e0+CS, n0+CS, G[o+W1+1]], [e0, n0+CS, G[o+W1]]], pl=[], k, A, B, t;
    for(k=0;k<4;k++){ A=C[k]; B=C[(k+1)%4]; if(A[2]>0) pl.push(A); if((A[2]>0)!==(B[2]>0)){ t=A[2]/(A[2]-B[2]); pl.push([A[0]+(B[0]-A[0])*t, A[1]+(B[1]-A[1])*t, 0, 1]); } }
    if(pl.length<3) return; for(k=1;k<pl.length-1;k++) tri(pl[0], pl[k], pl[k+1]);
    for(k=0;k<pl.length;k++){ A=pl[k]; B=pl[(k+1)%pl.length]; if(A[3] && B[3]){ var ya=PORT.he(A[0], A[1], 0), yb=PORT.he(B[0], B[1], 0); vx(A[0], A[1], 0, ya); vx(B[0], B[1], 0, yb); vx(B[0], B[1], 0, -2.6); vx(A[0], A[1], 0, ya); vx(B[0], B[1], 0, -2.6); vx(A[0], A[1], 0, -2.6); } } }
  for(j=0;j<NN;j+=4) for(i=0;i<NE;i+=4){ var deep=j+4<=NN; for(b=0;b<=4 && deep;b++) for(a=0;a<=4;a++) if(G[(j+b)*W1+i+a]<24){ deep=false; break; }
    if(deep){ var be=E0+i*CS, bn=N0+j*CS, bs=CS*4; tri([be, bn, 30], [be+bs, bn, 30], [be+bs, bn+bs, 30]); tri([be, bn, 30], [be+bs, bn+bs, 30], [be, bn+bs, 30]); }
    else for(b=0;b<4 && j+b<NN;b++) for(a=0;a<4;a++) cell(i+a, j+b); }
  var geo=new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute("uv", new T.BufferAttribute(new Float32Array(U), 2)); geo.computeVertexNormals();
  var quay=new T.Mesh(geo, new T.MeshStandardMaterial({ map:tex, roughness:0.93, metalness:0, envMapIntensity:0.4, side:T.DoubleSide })); quay.receiveShadow=true; quay.frustumCulled=false; scene.add(quay); P=U=null;
  function inst(geo2, mat, arr, f){ var im=new T.InstancedMesh(geo2, mat, Math.max(1, arr.length)); im.count=arr.length; arr.forEach(function(e, k){ q.set(0, 0, 0, 1); sc.set(1, 1, 1); f(e); m.compose(v, q, sc); im.setMatrixAt(k, m); }); im.frustumCulled=false; scene.add(im); return im; }
  function gy(e, n){ var f=fe(e, n); return f!==null && f>0 ? PORT.he(e, n, f) : QY; }
  /* --- pontons flottants et leurs pieux --- */
  var dk=[], pil=[]; PORT.PT.forEach(function(p){ var L=Math.hypot(p[2]-p[0], p[3]-p[1]), ue=(p[2]-p[0])/L, un=(p[3]-p[1])/L, s, k=0; dk.push([(p[1]+p[3])/2-un*1.5, (p[0]+p[2])/2-ue*1.5-Z0, L+3, Math.atan2(-ue, un)]);
    for(s=4;s<L;s+=13){ var sd=(k++%2) ? 1 : -1; pil.push([p[1]+un*s+ue*sd*1.45, p[0]+ue*s-un*sd*1.45-Z0]); } });
  inst(new T.BoxGeometry(1, 0.44, 2.5).translate(0, 0.3, 0), new T.MeshStandardMaterial({ color:0xb7b0a2, roughness:0.9 }), dk, function(e){ v.set(e[0], 0, e[1]); q.setFromAxisAngle(UP, e[3]); sc.set(e[2], 1, 1); });
  inst(new T.BoxGeometry(1, 0.5, 2.1).translate(0, 0.02, 0), new T.MeshStandardMaterial({ color:0x2c3136, roughness:0.8 }), dk, function(e){ v.set(e[0], 0, e[1]); q.setFromAxisAngle(UP, e[3]); sc.set(e[2]-0.4, 1, 1); });
  inst(new T.CylinderGeometry(0.2, 0.2, 3.4, 8).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color:0x3a3f45, roughness:0.6, metalness:0.4 }), pil, function(e){ v.set(e[0], 0, e[1]); });
  /* --- bittes d'amarrage, réverbères, palmiers le long des quais --- */
  inst(new T.CylinderGeometry(0.16, 0.2, 0.55, 8).translate(0, 0.27, 0), new T.MeshStandardMaterial({ color:0x23262b, roughness:0.6, metalness:0.5 }), PORT.BOL, function(e){ v.set(e[1], gy(e[0], e[1]), e[0]-Z0); });
  var lamp=[], palm=[], all=[], st=PORT.mob ? 5 : 3;
  for(j=3;j<NN-3;j+=st) for(i=3;i<NE-3;i+=st){ var le=E0+i*CS, ln=N0+j*CS, lf=G[j*W1+i]; if(lf<2.5 || lf>10.5 || PORT.sand(le, ln) || PORT.jet(le, ln)) continue; var gr=PORT.grad(le, ln); le-=gr[0]*(lf-6.3); ln-=gr[1]*(lf-6.3); var lf2=fe(le, ln); if(lf2===null || Math.abs(lf2-6.3)>1.3) continue;
    var okp=true; for(a=0;a<all.length;a++) if(Math.hypot(all[a][0]-le, all[a][1]-ln)<10){ okp=false; break; } if(!okp) continue; all.push([le, ln]); (all.length%2 ? lamp : palm).push([ln, le-Z0, hash(i, j)]); }
  inst(new T.CylinderGeometry(0.07, 0.1, 6.5, 6).translate(0, 3.25, 0), new T.MeshStandardMaterial({ color:0xe9edf0, roughness:0.5, metalness:0.4 }), lamp, function(e){ v.set(e[0], QY, e[1]); });
  inst(new T.SphereGeometry(0.3, 10, 8).translate(0, 6.6, 0), new T.MeshBasicMaterial({ color:0xfff3cf }), lamp, function(e){ v.set(e[0], QY, e[1]); });
  var pg=[], fi; for(fi=0;fi<9;fi++){ var fr=new T.PlaneGeometry(0.5, 4.4, 2, 5); fr.translate(0, 2.2, 0); var fp=fr.attributes.position, fj; for(fj=0;fj<fp.count;fj++){ var fy=fp.getY(fj)/4.4, fx=fp.getX(fj); fp.setZ(fj, -fy*fy*2.6-Math.abs(fx)*0.5); fp.setY(fj, fp.getY(fj)*(1-0.3*fy)); fp.setX(fj, fx*(1-0.8*fy*fy)*(0.35+1.3*Math.sin(Math.min(1, fy*1.6)*1.57))); } fr.rotateX(0.75+(fi%3)*0.28); fr.rotateY(fi*0.698); fr.translate(0, 6.3, 0); pg.push(fr); }
  var leafM=new T.MeshStandardMaterial({ color:0x2f5f24, roughness:0.85, side:T.DoubleSide });
  function palmAt(e){ v.set(e[0], QY, e[1]); q.setFromAxisAngle(UP, e[2]*6.28); var k=0.85+e[2]*0.4; sc.set(k, k, k); }
  pg.forEach(function(g2){ inst(g2, leafM, palm, palmAt); }); inst(new T.CylinderGeometry(0.17, 0.27, 6.4, 7).translate(0, 3.2, 0), new T.MeshStandardMaterial({ color:0x7a654c, roughness:1 }), palm, palmAt);
  /* --- la ville autour : immeubles de front de port (nos modèles) et pâtés de maisons plus loin --- */
  var near=[], far=[], pal=[0xb9ab94, 0xc4b59c, 0xa89b88, 0xcdb89a, 0xb0a696, 0xc9a98a], bst=PORT.mob ? 11 : 9;
  for(j=6;j<NN-6;j+=bst) for(i=6;i<NE-6;i+=bst){ var hs=hash(i*1.7, j*2.3), ee=E0+i*CS+(hs-0.5)*9, nn=N0+j*CS+(hash(j, i)-0.5)*9, ff=fe(ee, nn);
    if(ff===null || ff<36 || ee>230 || PORT.sand(ee, nn) || park(ee, nn) || Math.hypot(ee-WH[0], nn-WH[1])<50 || hs<0.1 || (tech(ee, nn) && hs<0.62)) continue;
    var g2r=PORT.grad(ee, nn), nearB=ff<125; (nearB ? near : far).push([nn, ee-Z0, Math.atan2(g2r[1], g2r[0]), 16+hash(i, j*3)*11, nearB ? 11+Math.floor(hash(i+3, j)*4)*3.1 : 7+Math.floor(hash(i+3, j)*3)*3.1, 13+hash(i*5, j)*5, Math.floor(hash(i+1, j*3)*pal.length)]); }
  near.push([-12, -Z0-91, 1.125, 9, 6, 20, 4]); /* sanitaires des plaisanciers, sur la jetée centrale */
  var bxG=new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), wallM=detail(new T.MeshStandardMaterial({ roughness:0.7, metalness:0, envMapIntensity:0.45 }), 0.8, true), roofM=new T.MeshStandardMaterial({ color:0x9a4a2c, roughness:0.9 });
  function bAt(e){ q.setFromAxisAngle(UP, e[2]); sc.set(e[3], e[4], e[5]); v.set(e[0], QY-0.1, e[1]); } function rAt(e){ q.setFromAxisAngle(UP, e[2]); sc.set(e[3]+0.9, 0.55, e[5]+0.9); v.set(e[0], QY-0.1+e[4], e[1]); }
  [near, far].forEach(function(L, n2){ var tw=inst(bxG, wallM, L, bAt), rf=inst(bxG, roofM, L, rAt); L.forEach(function(e, k){ tw.setColorAt(k, c.setHex(pal[e[6]])); }); if(tw.instanceColor) tw.instanceColor.needsUpdate=true; if(!n2){ near.tw=tw; near.rf=rf; } });
  setTimeout(function(){ propLoad("imm1", function(pr){ var mi=pr.m.min, ma=pr.m.max, wh=new T.Color(0xffffff), bi=inst(pr.geo, pr.mat, near, function(e){ var sy=e[4]/(ma[1]-mi[1]); q.setFromAxisAngle(UP, e[2]); sc.set(e[3]/(ma[0]-mi[0]), sy, e[5]/(ma[2]-mi[2])); v.set(e[0], QY-mi[1]*sy, e[1]); });
      near.forEach(function(e, k){ bi.setColorAt(k, c.setHex(pal[e[6]]).lerp(wh, 0.7)); }); bi.instanceColor.needsUpdate=true; near.tw.visible=false; near.rf.visible=false; }); }, 0);
  /* capitainerie blanche à bandeau bleu, sur le terre-plein de l'avant-port */
  (function(){ var wm=new T.MeshStandardMaterial({ color:0xf3f3ef, roughness:0.7 }), bm=new T.MeshStandardMaterial({ color:0x1d5c8a, roughness:0.5 }), gp=new T.Group(), b1=new T.Mesh(new T.BoxGeometry(9, 5.5, 24), wm); b1.position.y=2.75; var b2=new T.Mesh(new T.BoxGeometry(9.2, 0.7, 24.2), bm); b2.position.y=5.2; var b3=new T.Mesh(new T.BoxGeometry(6, 11, 6), wm); b3.position.set(0, 5.5, 8); var b4=new T.Mesh(new T.BoxGeometry(7, 1.8, 7), new T.MeshStandardMaterial({ color:0x1d2b36, roughness:0.2, metalness:0.6 })); b4.position.set(0, 10.4, 8); gp.add(b1, b2, b3, b4); gp.position.set(-116, QY, 192-Z0); scene.add(gp); })();
  /* --- enrochements au pied des digues, côté large --- */
  var rk=[]; for(j=1;j<NN;j++) for(i=1;i<NE;i++){ var rf0=G[j*W1+i]; if(rf0<0.2 || rf0>4.4) continue; var re=E0+i*CS, rn=N0+j*CS; if(!PORT.jet(re, rn)) continue; var rg=PORT.grad(re, rn), hr=hash(i*3.1, j*1.9), xe=re-rg[0]*(rf0+1.1+hr*1.6), xn=rn-rg[1]*(rf0+1.1+hr*1.6), busy=PORT.dTr(xe, xn)<17;
    for(a=0;!busy && a<PORT.BER.length;a++) if(Math.hypot(PORT.BER[a][0]-xe, PORT.BER[a][1]-xn)<13) busy=true; if(busy) continue; rk.push([xn, xe-Z0, hr, 0.35]); if(hr>0.35) rk.push([xn-rg[1]*2.2, xe-rg[0]*2.2-Z0, (hr*7)%1, -0.35]); }
  var rkG=new T.IcosahedronGeometry(1, 0), rkP=rkG.attributes.position; for(i=0;i<rkP.count;i++){ var rj=0.8+0.4*hash(Math.round(rkP.getX(i)*31), Math.round(rkP.getY(i)*17+rkP.getZ(i)*7)); rkP.setXYZ(i, rkP.getX(i)*rj, rkP.getY(i)*rj*0.75, rkP.getZ(i)*rj); } rkG.computeVertexNormals();
  inst(rkG, new T.MeshStandardMaterial({ color:0x4b4946, roughness:0.95, flatShading:true }), rk, function(e){ v.set(e[0], e[3], e[1]); q.setFromAxisAngle(UP, e[2]*6.28); var k=1.5+e[2]*1.5; sc.set(k, k, k); });
  /* --- bateaux : nos deux modèles, regroupés par quartier pour ne dessiner que ceux qu'on voit --- */
  setTimeout(function(){ ["voilier", "vedette"].forEach(function(nm, ty){ propLoad(nm, function(pr){ var mn=pr.m.min, mx=pr.m.max, len=Math.max(mx[0]-mn[0], mx[2]-mn[2]), alongX=(mx[0]-mn[0])>=(mx[2]-mn[2]), k0=(ty ? 9.5 : 11)/len, wl=pr.m.wl!=null ? pr.m.wl : mn[1]+(mx[1]-mn[1])*(ty ? 0.2 : 0.16), ry=(alongX ? Math.PI/2 : 0)+(pr.m.rev ? Math.PI : 0), CL={};
      pr.mat.envMapIntensity=0.7; pr.mat.roughness=0.55;
      PORT.BER.forEach(function(e){ if(e[4]!==ty) return; var key=Math.floor(e[0]/170)+"_"+Math.floor(e[1]/170); (CL[key]||(CL[key]=[])).push(e); });
      Object.keys(CL).forEach(function(key){ var arr=CL[key], ox=0, oz=0, rad=0; arr.forEach(function(e){ ox+=e[1]; oz+=e[0]-Z0; }); ox/=arr.length; oz/=arr.length; arr.forEach(function(e){ rad=Math.max(rad, Math.hypot(e[1]-ox, e[0]-Z0-oz)); });
        var g2=new T.BufferGeometry(); g2.attributes=pr.geo.attributes; g2.index=pr.geo.index; g2.boundingSphere=new T.Sphere(new T.Vector3(0, 4, 0), rad+16);
        var im=new T.InstancedMesh(g2, pr.mat, arr.length); im.position.set(ox, 0, oz); (window.__lfCull||(window.__lfCull=[])).push([im, ox, oz, rad]); arr.forEach(function(e, k){ var kk=k0*e[6]; q.setFromAxisAngle(UP, Math.atan2(e[3], e[2])+ry); sc.set(kk, kk, kk); v.set(e[1]-ox, -wl*kk+0.02, e[0]-Z0-oz); m.compose(v, q, sc); im.setMatrixAt(k, m); }); scene.add(im); }); }); }); }, 0);
  /* --- feux d'entrée : vert au bout de la jetée Nord, rouge sur la tête de la digue Sud --- */
  var wm2=new T.MeshStandardMaterial({ color:0xf2f2ee, roughness:0.7 });
  [[488, -84, 0x1f9a4a], [572, -98, 0xd8281e]].forEach(function(e){ var g3=new T.Group(), t=new T.Mesh(new T.CylinderGeometry(0.9, 1.25, 9, 14), wm2); t.position.y=4.5; var bd=new T.Mesh(new T.CylinderGeometry(1.0, 1.0, 1.6, 14), new T.MeshStandardMaterial({ color:e[2], roughness:0.5 })); bd.position.y=5.2; var bk=new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 0.22, 14), wm2); bk.position.y=9.1; var lt=new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 1.3, 10), new T.MeshBasicMaterial({ color:e[2] })); lt.position.y=9.85; var cp=new T.Mesh(new T.ConeGeometry(0.75, 0.8, 10), new T.MeshStandardMaterial({ color:e[2], roughness:0.5 })); cp.position.y=10.9; g3.add(t, bd, bk, lt, cp); g3.position.set(e[1], 2.0, e[0]-Z0); scene.add(g3); });
  /* --- grande roue, sur le parking du port au pied de la jetée Sud : on la voit de tout l'avant-port et en sortant --- */
  var R=25, HY=R+4.5, gw=new T.Group(), wh=new T.Group(), stl=new T.MeshStandardMaterial({ color:0xf4f6f8, roughness:0.4, metalness:0.5 }), led=new T.MeshBasicMaterial({ color:0xfff2c2 });
  [-1.3, 1.3].forEach(function(o){ var r1=new T.Mesh(new T.TorusGeometry(R, 0.22, 8, 72), stl); r1.position.z=o; var r2=new T.Mesh(new T.TorusGeometry(R*0.62, 0.12, 6, 60), stl); r2.position.z=o; var r3=new T.Mesh(new T.TorusGeometry(R+0.25, 0.07, 5, 72), led); r3.position.z=o*1.12; wh.add(r1, r2, r3); });
  var spk=new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.07, R, 5).translate(0, R/2, 0), stl, 48), e3=new T.Euler(), NG=20, gon=[], gcol=[0x10b9c0, 0xf4f6f8, 0xf2a03a, 0x10b9c0, 0xe2483a];
  for(i=0;i<48;i++){ var an=(i>>1)/24*6.283; q.setFromEuler(e3.set(0, 0, an)); v.set(0, 0, i%2 ? 1.3 : -1.3); sc.set(1, 1, 1); m.compose(v, q, sc); spk.setMatrixAt(i, m); } wh.add(spk);
  function fuse(list){ var P=[], N=[], C=[], k2, cc=new T.Color(); list.forEach(function(e){ var g=e[0].toNonIndexed(), p=g.attributes.position.array, nn=g.attributes.normal.array; cc.setHex(e[1]); for(k2=0;k2<p.length;k2+=3){ P.push(p[k2]+e[2], p[k2+1]+e[3], p[k2+2]+e[4]); N.push(nn[k2], nn[k2+1], nn[k2+2]); C.push(cc.r, cc.g, cc.b); } }); var o=new T.BufferGeometry(); o.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); o.setAttribute("normal", new T.BufferAttribute(new Float32Array(N), 3)); o.setAttribute("color", new T.BufferAttribute(new Float32Array(C), 3)); return o; }
  var gMat=new T.MeshStandardMaterial({ vertexColors:true, roughness:0.42, metalness:0.2 }), gGeo=gcol.map(function(cl){ return fuse([[new T.CylinderGeometry(1.15, 0.95, 1.7, 10), cl, 0, -1.9, 0], [new T.CylinderGeometry(1.17, 1.17, 0.6, 10), 0x1d2b36, 0, -1.55, 0], [new T.ConeGeometry(1.3, 0.5, 10), 0xf4f6f8, 0, -0.8, 0], [new T.CylinderGeometry(0.05, 0.05, 0.8, 5), 0xf4f6f8, 0, -0.4, 0]]); }), axl=[];
  for(i=0;i<NG;i++){ var ga=i/NG*6.283, gg=new T.Mesh(gGeo[i%gcol.length], gMat); gg.position.set(Math.cos(ga)*R, Math.sin(ga)*R, 0); axl.push([new T.CylinderGeometry(0.06, 0.06, 2.6, 5).rotateX(Math.PI/2), 0xf4f6f8, gg.position.x, gg.position.y, 0]); wh.add(gg); gon.push(gg); }
  wh.add(new T.Mesh(fuse(axl), gMat));
  var hub=new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 3.4, 20), new T.MeshStandardMaterial({ color:0x10b9c0, roughness:0.4, metalness:0.4 })); hub.rotation.x=Math.PI/2; wh.add(hub); wh.position.y=HY; gw.add(wh);
  [[-9, -3.2], [9, -3.2], [-9, 3.2], [9, 3.2]].forEach(function(f){ var a1=new T.Vector3(0, HY, f[1]*0.55), b1=new T.Vector3(f[0], 0, f[1]), lg=new T.Mesh(new T.CylinderGeometry(0.32, 0.42, a1.distanceTo(b1), 8), stl); lg.position.copy(a1).add(b1).multiplyScalar(0.5); lg.quaternion.setFromUnitVectors(UP, a1.clone().sub(b1).normalize()); gw.add(lg); });
  var bs=new T.Mesh(new T.BoxGeometry(24, 0.5, 9), new T.MeshStandardMaterial({ color:0xdfe4e8, roughness:0.8 })); bs.position.y=0.25; gw.add(bs);
  gw.position.set(WH[1], QY, WH[0]-Z0); gw.rotation.y=0.2; scene.add(gw);
  hub.onBeforeRender=function(){ var t=performance.now()*0.00011; wh.rotation.z=t; for(var k=0;k<gon.length;k++) gon[k].rotation.z=-t; };
  /* --- plan du port pour la petite carte --- */
  var mc=document.createElement("canvas"); mc.width=mc.height=236; var mx2=mc.getContext("2d"), mi2=mx2.createImageData(236, 236), MD=mi2.data;
  for(j=0;j<236;j++) for(i=0;i<236;i++){ var mf=fe((i-118)/0.16-92, 20-(j-118)/0.16), mo=(j*236+i)*4; if(mf===null) continue; if(mf>0){ MD[mo]=236; MD[mo+1]=226; MD[mo+2]=204; MD[mo+3]=mf<14 ? 150 : 70; } else { MD[mo]=30; MD[mo+1]=110; MD[mo+2]=160; MD[mo+3]=150; } }
  mx2.putImageData(mi2, 0, 0); PORT.mini=mc;
  window.__lfPort={ trk:PORT.trk, hit:PORT.hit, wheel:[WH[1], WH[0]-Z0], boats:PORT.BER.length, near:near.length, far:far.length, rocks:rk.length, lamps:lamp.length, palms:palm.length }; })();
if(SP.city) (function(){ var c=new T.Color(), m=new T.Matrix4(), q=new T.Quaternion(), sc=new T.Vector3(), v=new T.Vector3(), i, x, z, d;
  var geo=new T.PlaneGeometry(960, 780, 240, 195).rotateX(-Math.PI/2); geo.translate(10, 0, 25); var p=geo.attributes.position, col=new Float32Array(p.count*3);
  for(i=0;i<p.count;i++){ x=p.getX(i); z=p.getZ(i); d=distTrack(x, z); var on=d>21 && d<92, n=fbm(x/9, z/9); p.setY(i, on ? 1.4 : -3); var g=on ? 0.70+0.14*n : 0.4; col[i*3]=g*1.02; col[i*3+1]=g*0.97; col[i*3+2]=g*0.86; }
  geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.computeVertexNormals(); var quay=new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors:true, roughness:0.9, envMapIntensity:0.5 })); quay.receiveShadow=true; scene.add(quay);
  var N=460, k=0, tw=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,0.5,0), detail(new T.MeshStandardMaterial({ roughness:0.35, metalness:0.25, envMapIntensity:1.1 }), 0.8, true), N), pal=SP.b.pal;
  for(i=0;i<40000 && k<N;i++){ x=-460+hash(i,81)*940; z=-350+hash(i,83)*760; d=distTrack(x, z); if(d<36 || d>80 || hash(i,85)>0.5) continue; var w=12+hash(i,87)*13, hh=28+Math.pow(hash(i,89), 2.2)*190; if(d<46) hh=Math.min(hh, 70);
    q.setFromAxisAngle(UP, Math.floor(hash(i,91)*4)*0.39); sc.set(w, hh, w*(0.8+hash(i,93)*0.5)); v.set(x, 1.3, z); m.compose(v, q, sc); tw.setMatrixAt(k, m); tw.setColorAt(k, c.setHex(pal[Math.floor(hash(i,95)*pal.length)])); k++; }
  tw.count=k; scene.add(tw);
  var cx=0, cz=0; for(i=0;i<PTS.length-1;i++){ cx+=PTS[i][0]; cz+=PTS[i][1]; } cx/=PTS.length-1; cz/=PTS.length-1; /* grande flèche au centre de la boucle : forme de notre invention */
  var sp=new T.Group(), sm=new T.MeshStandardMaterial({ color:0xcfdde6, roughness:0.25, metalness:0.5, envMapIntensity:1.2 }), hh0=0, R=[[26,120],[19,100],[12,90],[5,70],[1.2,60]]; R.forEach(function(r){ var e=new T.Mesh(new T.CylinderGeometry(r[0]*0.72, r[0], r[1], 7), sm); e.position.y=hh0+r[1]/2; hh0+=r[1]; sp.add(e); }); sp.position.set(cx, 1.3, cz); scene.add(sp);
  var PN=260, pk=0, tr=new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.26, 7, 6).translate(0, 3.5, 0), new T.MeshStandardMaterial({ color:0x6b5540, roughness:1 }), PN), cr=new T.InstancedMesh(new T.IcosahedronGeometry(2.6, 1).scale(1, 0.38, 1).translate(0, 7.2, 0), new T.MeshStandardMaterial({ color:0x2f6b22, roughness:0.85, flatShading:true }), PN);
  for(i=0;i<30000 && pk<PN;i++){ x=-430+hash(i,61)*880; z=-320+hash(i,63)*700; d=distTrack(x, z); if(d<24 || d>29) continue; var s2=0.8+hash(i,65)*0.5; q.setFromAxisAngle(UP, hash(i,67)*6.28); sc.set(s2, s2, s2); v.set(x, 1.3, z); m.compose(v, q, sc); tr.setMatrixAt(pk, m); cr.setMatrixAt(pk, m); pk++; }
  tr.count=cr.count=pk; scene.add(tr, cr); })();
var mark=new T.Mesh(new T.ConeGeometry(1.1, 2.2, 4), new T.MeshBasicMaterial({ color:0x35e0d0, transparent:true, opacity:0.9 })); mark.rotation.x=Math.PI; scene.add(mark);

/* ---------- sillage et embruns ---------- */
var WK=90, wk=[], wkGeo=new T.BufferGeometry(), wkPos=new Float32Array(WK*2*3), wkA=new Float32Array(WK*2), wkIdx=[], i;
for(i=0;i<WK-1;i++){ wkIdx.push(i*2, i*2+1, i*2+2, i*2+1, i*2+3, i*2+2); }
wkGeo.setIndex(wkIdx); wkGeo.setAttribute("position", new T.BufferAttribute(wkPos, 3)); wkGeo.setAttribute("al", new T.BufferAttribute(wkA, 1));
var wake=new T.Mesh(wkGeo, new T.ShaderMaterial({ transparent:true, depthWrite:false, side:T.DoubleSide, uniforms:{ uT:uT }, vertexShader:"attribute float al; varying float vA; varying vec3 vP; void main(){ vA=al; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader:[GL_NOISE, "uniform float uT; varying float vA; varying vec3 vP; void main(){ float n=fb(vP.xz*2.6)+0.4*fb(vP.xz*9.+uT*0.4); gl_FragColor=vec4(vec3(1.0,1.03,1.04), vA*smoothstep(0.42,0.95,n+vA*0.55));", GL_OUT, "}"].join("\n") })); wake.frustumCulled=false; scene.add(wake);
var NP=900, pp=new Float32Array(NP*3), pv=new Float32Array(NP*3), pl=new Float32Array(NP), pi=0, pGeo=new T.BufferGeometry(); pGeo.setAttribute("position", new T.BufferAttribute(pp, 3)); pGeo.setAttribute("life", new T.BufferAttribute(pl, 1));
for(i=0;i<NP;i++) pp[i*3+1]=-50;
var spray=new T.Points(pGeo, new T.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uS:{ value:600 } }, vertexShader:"attribute float life; varying float vL; uniform float uS; void main(){ vL=life; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=uS*(0.10+0.22*(1.-clamp(life,0.,1.)))/-mv.z; gl_Position=projectionMatrix*mv; }",
  fragmentShader:["varying float vL; void main(){ float d=length(gl_PointCoord-0.5)*2.; float a=smoothstep(1.,0.2,d)*clamp(vL*1.6,0.,1.)*0.55; gl_FragColor=vec4(vec3(1.1,1.12,1.15), a);", GL_OUT, "}"].join("\n") })); spray.frustumCulled=false; scene.add(spray);
function splash(x, y, z, vx, vz, n, pw){ for(var k=0;k<n;k++){ var j=pi=(pi+1)%NP; pp[j*3]=x+(Math.random()-0.5)*0.3; pp[j*3+1]=y; pp[j*3+2]=z+(Math.random()-0.5)*0.3; pv[j*3]=vx+(Math.random()-0.5)*pw; pv[j*3+1]=Math.random()*pw*0.9+0.6; pv[j*3+2]=vz+(Math.random()-0.5)*pw; pl[j]=0.45+Math.random()*0.55; } }

/* ---------- reflets, halo lumineux, étalonnage ---------- */
var rc=new T.PerspectiveCamera(), CLIP=[new T.Plane(new T.Vector3(0,1,0), 0.25)], NOCLIP=[], BIAS=new T.Matrix4().set(0.5,0,0,0.5, 0,0.5,0,0.5, 0,0,0.5,0.5, 0,0,0,1);
var FT=POST ? T.HalfFloatType : T.UnsignedByteType, reflRT=new T.WebGLRenderTarget(4, 4, { type:FT, depthBuffer:true }), mainRT=null, b1=null, b2=null; uRefl.value=reflRT.texture;
var qs=new T.Scene(), qc=new T.OrthographicCamera(-1,1,1,-1,0,1), quad=new T.Mesh(new T.PlaneGeometry(2,2), null); quad.frustumCulled=false; qs.add(quad);
var QV="varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }";
function qm(fs, un){ return new T.ShaderMaterial({ vertexShader:QV, fragmentShader:fs, uniforms:un, depthTest:false, depthWrite:false, toneMapped:false }); }
var mBright=qm("uniform sampler2D t; varying vec2 vU; void main(){ vec3 c=min(texture2D(t,vU).rgb, vec3(40.)); float l=max(max(c.r,c.g),c.b); gl_FragColor=vec4(c*smoothstep(1.0,2.2,l),1.); }", { t:{ value:null } });
var mBlur=qm("uniform sampler2D t; uniform vec2 d; varying vec2 vU; void main(){ vec3 c=texture2D(t,vU).rgb*0.227; c+=(texture2D(t,vU+d*1.385).rgb+texture2D(t,vU-d*1.385).rgb)*0.316; c+=(texture2D(t,vU+d*3.231).rgb+texture2D(t,vU-d*3.231).rgb)*0.070; gl_FragColor=vec4(c,1.); }", { t:{ value:null }, d:{ value:new T.Vector2() } });
var mFinal=qm(["uniform sampler2D t, b; uniform float uT, uV; varying vec2 vU;",
  "void main(){ vec2 o=(vU-0.5); vec3 c=texture2D(t,vU).rgb; c+=texture2D(b,vU).rgb*0.55; c*=0.80;",
  " c=(c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14); c=clamp(c,0.,1.);",
  " float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(l),c,1.14); c=mix(c, c*c*(3.-2.*c), 0.28); c*=vec3(1.02,1.0,0.985);",
  " c*=1.-0.42*pow(length(o)*1.28,2.6); c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(vU*913.+uT,vec2(12.9898,78.233)))*43758.5453)-0.5)*0.012;",
  " gl_FragColor=vec4(c,1.); }"].join("\n"), { t:{ value:null }, b:{ value:null }, uT:uT, uV:{ value:0 } });
function pass(m, target){ quad.material=m; renderer.setRenderTarget(target); renderer.render(qs, qc); }

/* ---------- son ---------- */
var AU=null, sndOn=true;
/* Son fabriqué par programme (aucun fichier son) : moteur électrique, eau sur la coque, sifflement du foil, vent, clapot, plouf. */
function audio(){ if(AU){ try{ if(AU.a.state!=="running") AU.a.resume(); }catch(e){} return; } if(!sndOn) return; try{ if(navigator.audioSession) navigator.audioSession.type="playback"; }catch(e){}
  try{ var C=window.AudioContext||window.webkitAudioContext, a=new C(); try{ a.resume(); }catch(e){} var mg=a.createGain(), cp=a.createDynamicsCompressor(); mg.gain.value=0.9; mg.connect(cp); cp.connect(a.destination);
  var buf=a.createBuffer(1, a.sampleRate*3, a.sampleRate), d=buf.getChannelData(0), i, b0=0; for(i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  var bw=a.createBuffer(1, a.sampleRate*3, a.sampleRate), e=bw.getChannelData(0); for(i=0;i<e.length;i++){ b0=0.985*b0+0.015*(Math.random()*2-1); e[i]=b0*6; }
  function src(bf){ var n=a.createBufferSource(); n.buffer=bf; n.loop=true; n.start(); return n; }
  function chain(n, type, f, q){ var fl=a.createBiquadFilter(), g=a.createGain(); fl.type=type; fl.frequency.value=f; fl.Q.value=q||0.7; g.gain.value=0; n.connect(fl); fl.connect(g); g.connect(mg); return { f:fl, g:g }; }
  function osc(type){ var o=a.createOscillator(); o.type=type; o.start(); return o; }
  var o1=osc("sawtooth"), o2=osc("triangle"), o3=osc("sine"), mx=a.createGain(); mx.gain.value=1; var g2=a.createGain(), g3=a.createGain(); g2.gain.value=0.55; g3.gain.value=0.35; o1.connect(mx); o2.connect(g2); g2.connect(mx); o3.connect(g3); g3.connect(mx);
  var mot=chain(mx, "lowpass", 700, 1.2), hull=chain(src(buf), "bandpass", 900, 0.6), foil=chain(src(buf), "highpass", 3200, 0.5), wind=chain(src(bw), "lowpass", 500, 0.4), sea=chain(src(bw), "lowpass", 380, 0.3);
  var lfo=osc("sine"), lg=a.createGain(); lfo.frequency.value=0.13; lg.gain.value=0.018; lfo.connect(lg); lg.connect(sea.g.gain);
  AU={ a:a, mg:mg, o1:o1, o2:o2, o3:o3, mot:mot, hull:hull, foil:foil, wind:wind, sea:sea, buf:buf }; }catch(e){ AU=null; } }
function plouf(big){ if(!AU || !sndOn) return; try{ var a=AU.a, n=a.createBufferSource(), f=a.createBiquadFilter(), g=a.createGain(), t=a.currentTime; n.buffer=AU.buf; f.type="lowpass"; f.frequency.setValueAtTime(big ? 2600 : 1800, t); f.frequency.exponentialRampToValueAtTime(260, t+(big ? 1.1 : 0.5));
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(big ? 0.55 : 0.2, t+0.03); g.gain.exponentialRampToValueAtTime(0.001, t+(big ? 1.3 : 0.6)); n.connect(f); f.connect(g); g.connect(AU.mg); n.start(t, Math.random()*1.5); n.stop(t+1.4); }catch(e){} }
function ding(f){ if(!AU || !sndOn) return; try{ var a=AU.a, t=a.currentTime; [1, 1.5].forEach(function(m, k){ var o=a.createOscillator(), g=a.createGain(); o.type="sine"; o.frequency.value=f*m; g.gain.setValueAtTime(0.001, t+k*0.07); g.gain.exponentialRampToValueAtTime(0.14, t+k*0.07+0.01); g.gain.exponentialRampToValueAtTime(0.001, t+k*0.07+0.45); o.connect(g); g.connect(AU.mg); o.start(t+k*0.07); o.stop(t+k*0.07+0.5); }); }catch(e){} }
function zap(f0, f1, d, ty, vol){ if(!AU || !sndOn) return; try{ var a=AU.a, t=a.currentTime, o=a.createOscillator(), g=a.createGain(); o.type=ty||"sawtooth"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t+d); g.gain.setValueAtTime(vol||0.10, t); g.gain.exponentialRampToValueAtTime(0.001, t+d); o.connect(g); g.connect(AU.mg); o.start(t); o.stop(t+d+0.02); }catch(e){} }
function beep(f, d){ if(!AU || !sndOn) return; try{ var o=AU.a.createOscillator(), g=AU.a.createGain(); o.frequency.value=f; g.gain.value=0.12; g.gain.exponentialRampToValueAtTime(0.001, AU.a.currentTime+d); o.connect(g); g.connect(AU.mg); o.start(); o.stop(AU.a.currentTime+d); }catch(e){} }

/* ---------- état du jeu ---------- */
var SPK=SP.port ? SP.id+"p" : SP.id, K="lf.jeu.", MED=[135, 155, 185].map(function(t){ return Math.round(t*trkLen(PTS)/trkLen(TRK[0])); });
function lget(k){ try{ return JSON.parse(localStorage.getItem(K+k)); }catch(e){ return null; } }
function lset(k, v){ try{ localStorage.setItem(K+k, JSON.stringify(v)); }catch(e){} }
/* Marques : seulement le nom et la vitesse de pointe annoncée. Aucun logo ni dessin d'une autre marque : la planche reste la même, seule sa couleur change.
   ok:1 = chiffre lu sur le site de la marque ; ok:0 = chiffre trouvé ailleurs (presse, forum), à confirmer. */
var BRANDS=[{ id:"lf", n:"Lite Foil", v:50, c:0x10b9c0, ok:1, logo:1 }, { id:"flite", n:"Glideboard", v:55, c:0xdcdcd6, ok:1 }, { id:"waydoo", n:"Wavoo", v:52, c:0x30353d, ok:1 },
  { id:"pwr", n:"NRG-Foil", v:60, c:0xb89a3a, ok:0 }, { id:"lift", n:"Rise Foils", v:50, c:0x1d3557, ok:0 }, { id:"manta", n:"Raya Foils", v:40, c:0x5b6b3a, ok:0 }];
var BR=BRANDS[0], best=null, ghostRec=null;
function vrFor(kmh){ var v=kmh/3.6; return v/(1-(0.0035*v*v+0.05)/(3.5*MOTS[CFG.m].acc*BOARDS[CFG.bd].acc)); }
function topKmh(){ return Math.round(BR.v*WINGS[CFG.w].top*MOTS[CFG.m].top*BOARDS[CFG.bd].top); }
function showBoard(i){ var b=BOARDS[i]; board.userData.shape(b.L, b.W, b.sk); turq.color.setHex(BR.logo ? (COLS.bc[CFG.bc] || b.col) : BR.c); }
var RIDF=[1, 1, 1.04, 1.02, 1.06, 1.03]; /* homme, femme : moyens ; Jade +2 % ; Jérémy +4 % ; Charly +6 % de vitesse max */
function applyCfg(){ var r=[0.5, 0.6875, 0.875, 1], tp=BR.v*WINGS[CFG.w].top*MOTS[CFG.m].top*BOARDS[CFG.bd].top*(RIDF[CFG.p]||1); showBoard(CFG.bd); for(var k=0;k<4;k++) MODES[k].vr=vrFor(Math.max(k===0 ? 22 : 0, tp*r[k]));
  var mm=rider.userData.mats; ["su","ve","he","sk"].forEach(function(k){ mm[k].color.setHex(COLS[k][CFG[k]]); }); skSwap(rider, ["m", "f", "j", "k", "c", "d"][CFG.p]||"m"); rider.scale.setScalar(CFG.p===3 ? 0.8 : 1); /* Jade : taille d'une enfant de 10 ans */
  if($("brV")) $("brV").textContent=TX.spd+BR.v+" km/h"+CT.cfg+topKmh()+" km/h"; }
function saveCfg(){ lset("cfg", CFG); }
function setBrand(i){ BR=BRANDS[(i+BRANDS.length)%BRANDS.length]; lset("brand", BR.id);
  LOGO_ON=!!BR.logo; LOGOS.forEach(function(l){ l.visible=LOGO_ON; });
  best=lget("b4_"+SPK+"_"+CFG.c+"_"+BR.id); ghostRec=lget("g4_"+SPK+"_"+CFG.c+"_"+BR.id); if(!(typeof best==="number" && best>20 && best<3600)) best=null; if(!Array.isArray(ghostRec)) ghostRec=null;
  if($("brN")){ $("brN").textContent=BR.n; $("brS").textContent=BR.ok ? TX.srcOk : TX.srcNo; $("tBest").textContent=best!=null ? TX.best+fmt(best) : TX.noBest; } applyCfg(); }
var S={ x:14, z:231, yaw:Math.PI/2, v:0, roll:0, hgt:0, pitch:0, thr:0, steer:0, t:0, gi:1, st:"menu", cd:0, vent:0, rec:[], recT:0, px:14, pz:231, camM:0, msgT:0, tiltOk:false, tilt:false, tv:0, acc:0, hd:Math.PI/2, rv:0, u:0, fall:0, cut:0, fv:0, spl:0 };
var MODES=[{ n:"LOW", c:"#35e04a", vr:7.08, w:1150, b:6 }, { n:"MED", c:"#ffd21e", vr:10.17, w:2100, b:8 }, { n:"HIGH", c:"#ff2d3d", vr:13.73, w:3300, b:10 }, { n:"RACE", c:"#2f8fff", vr:16.5, w:4400, b:10 }];
var mode=lget("mode"); if(!(mode===0 || mode===1 || mode===2 || mode===3)) mode=2;
var BAT={ soc:1, w:0, temp:27, avg:900, vavg:7, vmax:0 };
function nextMode(){ mode=(mode+1)%4; BAT.avg=MODES[mode].w*0.6; BAT.vavg=MODES[mode].vr*0.75; lset("mode", mode); beep(520+mode*90, 0.08); }
var keys={}, tThr=0, tSteer=0, thrId=null, stId=null, stX0=0;
var camPos=new T.Vector3(23, 3.2, 232), camLook=new T.Vector3(), tmp=new T.Vector3(), tmp2=new T.Vector3();
function fmt(t){ var m=Math.floor(t/60), s=t-m*60; return m+":"+(s<10?"0":"")+s.toFixed(2); }
function say(txt, small, dur){ var e=$("msg"); e.textContent=txt; e.className="hud"+(small?" s":""); e.style.opacity=1; S.msgT=dur||1; }
/* ---------- adversaires (pilotés par le jeu) et championnat ---------- */
var CHAMP=lget("champ"); if(!(CHAMP && CHAMP.on && Array.isArray(CHAMP.pts) && CHAMP.pts.length===6 && CHAMP.round>=0 && CHAMP.round<8)) CHAMP=null;
var bots=[], PTSC=[10, 8, 6, 5, 4, 3];
var JT={ fr:{ j:"SAUT", sb:"Départ canon !", sl:"Aspiration !", cu:"Courant !", ld:"Belle réception !" }, en:{ j:"JUMP", sb:"Rocket start!", sl:"Slipstream!", cu:"Current!", ld:"Clean landing!" }, es:{ j:"SALTO", sb:"¡Salida cañón!", sl:"¡Rebufo!", cu:"¡Corriente!", ld:"¡Buena recepción!" } }[LG];
var GT={ fr:{ cr:"crédits", g:"Garage", gd:"Tes planches : gagne des crédits en course pour en débloquer", st:["Vitesse", "Accélération", "Virage", "Stabilité"], sel:"Choisir cette planche", cur:"Planche sélectionnée ✓", buy:"Débloquer · ", miss:"Il manque " },
  en:{ cr:"credits", g:"Garage", gd:"Your boards: earn credits in races to unlock more", st:["Speed", "Acceleration", "Turning", "Stability"], sel:"Choose this board", cur:"Board selected ✓", buy:"Unlock · ", miss:"Missing " },
  es:{ cr:"créditos", g:"Garaje", gd:"Tus tablas: gana créditos en carrera para desbloquear más", st:["Velocidad", "Aceleración", "Giro", "Estabilidad"], sel:"Elegir esta tabla", cur:"Tabla seleccionada ✓", buy:"Desbloquear · ", miss:"Faltan " } }[LG];
var HT={ fr:{ sub:"COURSE 3D", m1:"Course simple", d1:"Un spot, un circuit, tes réglages", m2:"Championnat du monde", d2:"8 manches, 8 spots, des points à chaque arrivée", d2b:"Reprendre · manche ", d4:"Arène : cache-toi derrière les rochers, 3 vies, le dernier debout gagne", m3:"Multijoueur", d3:"Course en direct avec un code, ou temps à battre", menu:"‹ Menu", mt:"Multijoueur", mp:"Crée une course et donne le code à tes amis, ou entre le code d'une course. Jusqu'à 6 riders en direct.", nm:"Ton pseudo", mgo:"Faire un temps à envoyer", send:"Défier un ami avec ce temps", copied:"Lien copié : colle-le dans un message", duel:"Défi de ", take:"Relever le défi", quitD:"Quitter le défi", won:"Défi gagné !", lost:"Défi perdu", shareT:"Bats mon temps sur Lite Foil Course 3D : " },
  en:{ sub:"3D RACE", m1:"Single race", d1:"One spot, one track, your setup", m2:"World championship", d2:"8 rounds, 8 spots, points at every finish", d2b:"Resume · round ", d4:"Arena: hide behind the rocks, 3 lives, last one standing wins", m3:"Multiplayer", d3:"Challenge a friend: your time to beat, sent by link", menu:"‹ Menu", mt:"Multiplayer", mp:"Create a race and share the code with friends, or enter a race code. Up to 6 riders live.", nm:"Your nickname", mgo:"Set a time to send", send:"Challenge a friend with this time", copied:"Link copied: paste it in a message", duel:"Challenge from ", take:"Take the challenge", quitD:"Quit the challenge", won:"Challenge won!", lost:"Challenge lost", shareT:"Beat my time on Lite Foil 3D Race: " },
  es:{ sub:"CARRERA 3D", m1:"Carrera simple", d1:"Un spot, un circuito, tus ajustes", m2:"Campeonato del mundo", d2:"8 mangas, 8 spots, puntos en cada llegada", d2b:"Continuar · manga ", d4:"Arena: escóndete tras las rocas, 3 vidas, gana el último en pie", m3:"Multijugador", d3:"Reta a un amigo: tu tiempo a batir, enviado por enlace", menu:"‹ Menú", mt:"Multijugador", mp:"Crea una carrera y comparte el código, o introduce el código de una carrera. Hasta 6 riders en directo.", nm:"Tu apodo", mgo:"Hacer un tiempo para enviar", send:"Retar a un amigo con este tiempo", copied:"Enlace copiado: pégalo en un mensaje", duel:"Reto de ", take:"Aceptar el reto", quitD:"Salir del reto", won:"¡Reto ganado!", lost:"Reto perdido", shareT:"Bate mi tiempo en Lite Foil Carrera 3D: " } }[LG];
(function(){ var oth=BRANDS.filter(function(b){ return !b.logo; }); for(var i=0;i<5;i++){ var br=oth[i%oth.length], g=new T.Group(), n0=LOGOS.length, bd=makeBoard(), rd=makeRider(), mat=turq.clone(); if(i%2===0) skSwap(rd, "f"); mat.color.setHex(br.c);
    LOGOS.splice(n0).forEach(function(l){ l.visible=false; }); g.add(bd, rd); g.traverse(function(o){ if(o.isMesh && o.material===turq) o.material=mat; });
    var mm=rd.userData.mats; mm.su.color.setHex(COLS.su[(i+1)%6]); mm.ve.color.setHex(COLS.ve[(i+1)%7]); mm.he.color.setHex(COLS.he[(i+1)%5]); mm.sk.color.setHex(COLS.sk[(i+2)%4]);
    g.rotation.order="YXZ"; g.visible=false; scene.add(g); bots.push({ g:g, r:rd, br:br, on:false }); } })();
var MP={ on:false, code:"", host:false, uid:"", meta:null, pl:{}, ids:[], t0:0, sendT:0, be:null };
function arenaOn(){ return (CFG.b===2 || CFG.b===5 || CFG.b===6) && !CHAMP && !DUEL && !MP.on; } function cityOn(){ return CFG.b===6 && !CHAMP && !DUEL && !MP.on; } function bossOn(){ return CFG.b===5 && !CHAMP && !DUEL && !MP.on; } function botName(b){ return bossOn() ? "Cricri" : b.br.n; }
function portRace(){ return !!PORT && !arenaOn() && !waveOn(); }
/* balade libre : on se promène dans la carte, sans portes, sans chrono à battre, sans adversaires */
function freeOn(){ return CFG.b===7 && !CHAMP && !DUEL && !MP.on; }
function waveOn(){ return CFG.b===3 && !CHAMP && !DUEL && !MP.on; }
function nBots(){ return MP.on ? Math.min(5, MP.ids.length) : CHAMP ? 5 : (waveOn() || triOn() || freeOn()) ? 0 : bossOn() ? 1 : arenaOn() ? [3, 3, 5][CFG.r] : [0, 3, 5][CFG.r]; }
/* Arène : une zone fermée sur l'eau, des rochers et des pontons pour se cacher, trois vies chacun, le dernier debout gagne. */
var AR={ x:14, z:231, R:52 }, OBS=[], arG=new T.Group(); arG.visible=false; scene.add(arG);
var AT={ fr:{ win:"Victoire !", out:"Éliminé", time:"Temps écoulé", lim:"Limite de l'arène", rock:"Rocher !", lv:"vies", left:"riders", go:"Dernier debout !" }, en:{ win:"Victory!", out:"Knocked out", time:"Time's up", lim:"Arena limit", rock:"Rock!", lv:"lives", left:"riders", go:"Last one standing!" }, es:{ win:"¡Victoria!", out:"Eliminado", time:"Tiempo agotado", lim:"Límite de la arena", rock:"¡Roca!", lv:"vidas", left:"riders", go:"¡El último en pie!" } }[LG];
(function(){ var bx0=1e9, bx1=-1e9, bz0=1e9, bz1=-1e9, i, k, bestD=1e9; PTS.forEach(function(p){ bx0=Math.min(bx0, p[0]); bx1=Math.max(bx1, p[0]); bz0=Math.min(bz0, p[1]); bz1=Math.max(bz1, p[1]); });
  function wet(x, z, R){ if(ground(x, z)>-1.2) return false; for(var a=0;a<12;a++){ var c=Math.cos(a*0.5236), d=Math.sin(a*0.5236); if(ground(x+c*R, z+d*R)>-1.2 || ground(x+c*R*0.55, z+d*R*0.55)>-1.2) return false; } return true; }
  [100, 85, 70, 55, 40, 30, 22].some(function(R){ for(var x=bx0-260;x<=bx1+260;x+=20) for(var z=bz0-260;z<=bz1+260;z+=20){ if(wet(x, z, R+6)){ var d=Math.hypot(x-14, z-231); if(d<bestD){ bestD=d; AR.x=x; AR.z=z; AR.R=R; } } } return bestD<1e9; });
  var R=AR.R, rockM=new T.MeshStandardMaterial({ color:0x5f5a50, roughness:0.95, flatShading:true }), woodM=new T.MeshStandardMaterial({ color:0x9a7446, roughness:0.85 }), rg=new T.IcosahedronGeometry(1, 1);
  for(i=0;i<12;i++){ var an=i*0.5236+hash(i*3.1, 7.7)*0.4, rr=R*(0.28+0.5*hash(i*5.3, 2.1)), ox=AR.x+Math.cos(an)*rr, oz=AR.z+Math.sin(an)*rr;
    if(i%4===3){ var pg=new T.Group(), dk=new T.Mesh(new T.BoxGeometry(9, 0.5, 4.2), woodM); dk.position.y=0.75; pg.add(dk); for(k=0;k<4;k++){ var po=new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 3.4, 8), woodM); po.position.set(k<2 ? -4 : 4, 0, k%2 ? -1.8 : 1.8); pg.add(po); } var hut=new T.Mesh(new T.BoxGeometry(3.2, 2.6, 3), new T.MeshStandardMaterial({ color:0xf2efe6, roughness:0.8 })); hut.position.set(0, 2.3, 0); pg.add(hut); pg.position.set(ox, 0, oz); pg.rotation.y=an; arG.add(pg); OBS.push({ x:ox, z:oz, r:4.6 }); }
    else { var rs=2.6+2.6*hash(i*1.9, 4.4), rk=new T.Mesh(rg, rockM); rk.scale.set(rs*1.15, rs*1.5, rs); rk.rotation.set(hash(i, 1)*3, hash(i, 2)*6, 0); rk.position.set(ox, rs*0.35, oz); arG.add(rk); OBS.push({ x:ox, z:oz, r:rs*1.05 }); } }
  for(i=0;i<44;i++){ var bb=buoy(false); bb.position.set(AR.x+Math.cos(i/44*6.2832)*(R+4), 0, AR.z+Math.sin(i/44*6.2832)*(R+4)); arG.add(bb); } })();
function arFree(x, z){ for(var j=0;j<OBS.length;j++) if(Math.hypot(x-OBS[j].x, z-OBS[j].z)<OBS[j].r+3) return false; return true; }
/* ---------- mode vague géante : une houle qui déferle d'un bout à l'autre ; on la prend au moteur, on coupe, on file devant l'écume ---------- */
var WV={ act:0, m:null, z:0, lb:0, cx:0, H:0, t:0, n:0, sc:0, ws:0, lost:0, gap:4, rows:[], fo:0, nx:170, nu:44, X0:-520, DX:2.4, Wf:24, Wb:46, HM:10.5 };
var WT={ fr:{ w:"Vague", in:"Mets-toi dos au large et laisse la vague te prendre", cut:"Coupe le moteur : points doublés", eat:"Avalé par l'écume !", miss:"Vague ratée", nx:"Vague suivante…", end:"Session terminée", pts:"pts", rec:"Record : ", off:"MOTEUR COUPÉ", tube:"PRÈS DU ROULEAU", tb:"DANS LE TUBE" },
  en:{ w:"Wave", in:"Turn your back to the open sea and let the wave pick you up", cut:"Cut the motor: double points", eat:"Eaten by the white water!", miss:"Wave missed", nx:"Next wave…", end:"Session over", pts:"pts", rec:"Best: ", off:"MOTOR OFF", tube:"NEAR THE CURL", tb:"IN THE BARREL" },
  es:{ w:"Ola", in:"Ponte de espaldas al mar y deja que la ola te lleve", cut:"Corta el motor: puntos dobles", eat:"¡Tragado por la espuma!", miss:"Ola perdida", nx:"Siguiente ola…", end:"Sesión terminada", pts:"pts", rec:"Récord: ", off:"MOTOR CORTADO", tube:"CERCA DEL TUBO", tb:"EN EL TUBO" } }; WT=WT[LG]||WT.en;
function wvF(u){ return (u>=WV.Wf || u<=-WV.Wb) ? 0 : u>=0 ? Math.pow(1-u/WV.Wf, 2.6) : Math.pow(Math.cos(Math.PI*u/(2*WV.Wb)), 2); } /* face creuse devant, dos long derrière */
function wvBr(x){ var k=(x-WV.lb)/12; return k<=0 ? 0 : k>=1 ? 1 : k*k*(3-2*k); }
function wvHx(x){ var d=WV.lb-x, k=d<=30 ? 1 : d>=170 ? 0 : 1-(d-30)/140; k=k*k*(3-2*k); return WV.H*(0.6+0.4*k); }
function wvH(x, z){ if(!WV.act) return 0; var f=wvF(WV.z-z); return wvHx(x)*f*(1-0.55*wvBr(x))+0.5*Math.min(1, f*30); }
function wvC(x){ var d=WV.lb-x; if(d<=-12 || d>=52) return 0; var c=d<=12 ? 1 : (52-d)/40; c=c*c*(3-2*c); return d<0 ? c*(1+d/12) : c; } /* 0 = houle lisse, 1 = lèvre entièrement jetée : le tube se forme juste devant le déferlement */
/* la vague est une seule nappe : dos, crête, dessus de la lèvre, pointe, dessous de la lèvre (plafond du tube), face, creux.
   Rendu d'eau par pixel : couleur selon l'épaisseur d'eau traversée par la lumière, reflet du ciel, écume en dentelle, lèvre déchiquetée. */
function wvBuild(){ var nA=12, nB=14, nC=14, nD=26, nu=nA+nB+nC+nD, nx=WV.nx, n=(nx+1)*(nu+1), geo=new T.BufferGeometry(), ix=[], i, j; WV.nu=nu; WV.nA=nA; WV.nB=nB; WV.nC=nC;
  geo.setAttribute("position", new T.BufferAttribute(new Float32Array(n*3), 3)); geo.setAttribute("wa", new T.BufferAttribute(new Float32Array(n*4), 4)); geo.setAttribute("uv", new T.BufferAttribute(new Float32Array(n*2), 2)); geo.setAttribute("wt", new T.BufferAttribute(new Float32Array(n), 1)); geo.setAttribute("wi", new T.BufferAttribute(new Float32Array(n), 1));
  for(i=0;i<nx;i++) for(j=0;j<nu;j++){ var a=i*(nu+1)+j, b=a+nu+1; ix.push(a, b, a+1, a+1, b, b+1); } geo.setIndex(ix);
  WV.us=[]; WV.pj=[]; for(j=0;j<=nu;j++){ var u=0, p=0; if(j<=nA){ u=-WV.Wb*Math.pow(1-j/nA, 1.6); p=u; } else if(j<=nA+nB) p=(j-nA)/nB*11; else if(j<=nA+nB+nC) p=11+(j-nA-nB)/nC*11; else { u=1+(WV.Wf+7)*Math.pow((j-nA-nB-nC)/nD, 1.7); p=22+u; } WV.us.push(u); WV.pj.push(p); }
  var mat=new T.ShaderMaterial({ side:T.DoubleSide, fog:false, transparent:true, uniforms:{ uSun:{ value:SUN }, uT:uT },
    vertexShader:"attribute vec4 wa; attribute float wt, wi; varying vec3 vP, vN; varying vec4 vA; varying vec2 vU; varying float vT, vI; void main(){ vec4 wp=modelMatrix*vec4(position,1.); vP=wp.xyz; vN=normal; vA=wa; vU=uv; vT=wt; vI=wi; gl_Position=projectionMatrix*viewMatrix*wp; }",
    fragmentShader:[ "uniform float uT; varying vec3 vP, vN; varying vec4 vA; varying vec2 vU; varying float vT, vI;", GL_SKY, GL_NOISE,
     "void main(){ float al=vT<0. ? clamp(1.+vT,0.,1.) : 1.; al*=al; if(al<0.01) discard; if(vT>0.02 && fb(vec2(vU.x*1.7, uT*1.2))*1.25+0.12<vT) discard;", /* pointe de la lèvre : franges et gouttes */
     " vec3 V=normalize(cameraPosition-vP); vec3 N=normalize(vN); if(dot(N,V)<0.) N=-N;",
     " float fn=fb(vec2(vU.x*0.45, vU.y*0.35+uT*0.5)), fn2=vn(vec2(vU.x*2.2, vU.y*1.6+uT*1.5));",
     " float fo=smoothstep(0.40,0.62, vA.x*1.3+(fn-0.5)*0.95*(1.-vA.x*0.55)+(fn2-0.5)*0.28);",
     " float st=smoothstep(0.66,0.82, fb(vec2(vU.x*1.4, vU.y*0.06+uT*0.12)))*vA.w; fo=max(fo, st*0.45);", /* veines d'écume étirées vers la crête */
     " vec2 q=vec2(vU.x*0.55, vU.y*0.32+uT*0.45); float e=0.3, n0=vn(q)+0.5*vn(q*2.7); vec2 gb=vec2(vn(q+vec2(e,0.))+0.5*vn((q+vec2(e,0.))*2.7)-n0, vn(q+vec2(0.,e))+0.5*vn((q+vec2(0.,e))*2.7)-n0);",
     " float dv=length(cameraPosition-vP); N=normalize(N+vec3(gb.x, gb.y*0.5, gb.y)*0.34*(1.-fo)*clamp(40./dv,0.25,1.));",
     " vec3 body=mix("+g3(SP.deep)+"*0.9, vec3(0.014,0.15,0.19), smoothstep(0.,0.8,vA.z)); body*=1.-0.5*vI;",
     " float back=0.40+0.60*pow(max(dot(V.xz,-normalize(uSun.xz)),0.),2.); body=mix(body, vec3(0.05,0.40,0.36), clamp(vA.y*(0.55+0.65*back),0.,1.));", /* eau mince : la lumière passe au travers */
     " float fr=0.02+0.98*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); R.y=abs(R.y)+0.02; R=normalize(R); float sp=max(dot(R,uSun),0.);",
     " vec3 refl=skyCol(R)*0.9+vec3(1.,0.92,0.78)*(pow(sp,400.)*9.+pow(sp,60.)*0.3); vec3 col=mix(body, refl, fr*(1.-0.45*vA.y)*(1.-0.8*vI));",
     " float dl=max(dot(N,uSun),0.); float fsh=smoothstep(0.25,0.75,fb(vec2(vU.x*0.22+3., vU.y*0.2+uT*0.35))); vec3 fc=(vec3(0.50,0.62,0.72)*(0.60+0.30*N.y)+vec3(1.,0.95,0.86)*dl*0.48)*(0.56+0.34*fsh+0.30*fn2);",
     " col=mix(col, fc, fo); gl_FragColor=vec4(col,al);", GL_OUT, "}" ].join("\n") });
  WV.m=new T.Mesh(geo, mat); WV.m.frustumCulled=false; WV.m.visible=false; WV.m.castShadow=true; scene.add(WV.m);
  var v=document.createElement("div"); v.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;background:radial-gradient(ellipse at 50% 52%,rgba(0,0,0,0) 34%,rgba(0,26,30,.55) 72%,rgba(0,10,14,.92) 100%)"; document.body.appendChild(v); WV.vg=v; }
function wvMistBuild(){ var N=(("ontouchstart" in window) || navigator.maxTouchPoints>0) ? 240 : 1500, g=new T.BufferGeometry(); WV.mN=N; WV.mP=new Float32Array(N*3); WV.mV=new Float32Array(N*3); WV.mL=new Float32Array(N); WV.mS=new Float32Array(N); WV.mR=new Float32Array(N); WV.mi=0; for(var i=0;i<N;i++) WV.mP[i*3+1]=-60;
  g.setAttribute("position", new T.BufferAttribute(WV.mP, 3)); g.setAttribute("life", new T.BufferAttribute(WV.mL, 1)); g.setAttribute("sz", new T.BufferAttribute(WV.mS, 1));
  WV.mm=new T.Points(g, new T.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uS:spray.material.uniforms.uS }, vertexShader:"attribute float life, sz; varying float vL; uniform float uS; void main(){ vL=life; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=min(uS*sz*(1.6-0.6*life)/-mv.z, "+(QLT ? "140." : "420.")+"); gl_Position=projectionMatrix*mv; }",
    fragmentShader:["varying float vL; void main(){ float d=length(gl_PointCoord-0.5)*2.; float a=smoothstep(1.,0.,d); a*=a*min(1.,(1.-vL)*7.)*vL*0.30; gl_FragColor=vec4(vec3(0.90,0.95,1.0), a);", GL_OUT, "}"].join("\n") })); WV.mm.frustumCulled=false; WV.mm.renderOrder=4; scene.add(WV.mm); }
function wvEmit(x, y, z, vx, vy, vz, sz, life){ var i=WV.mi=(WV.mi+1)%WV.mN; WV.mP[i*3]=x; WV.mP[i*3+1]=y; WV.mP[i*3+2]=z; WV.mV[i*3]=vx; WV.mV[i*3+1]=vy; WV.mV[i*3+2]=vz; WV.mS[i]=sz; WV.mL[i]=1; WV.mR[i]=1/life; }
function wvMist(){ if(!WV.mm) wvMistBuild(); WV.mm.visible=true; var N=WV.mN, P=WV.mP, V=WV.mV, L=WV.mL, dt=Math.min(0.05, Math.max(0, time-(WV.mt||time))), i, r=Math.random; WV.mt=time;
  for(i=0;i<N;i++){ if(L[i]<=0) continue; L[i]-=dt*WV.mR[i]; if(L[i]<=0){ L[i]=0; P[i*3+1]=-60; continue; } V[i*3+1]-=3.2*dt; P[i*3]+=V[i*3]*dt; P[i*3+1]+=V[i*3+1]*dt; P[i*3+2]+=V[i*3+2]*dt; if(P[i*3+1]<0.2){ P[i*3+1]=0.2; V[i*3+1]=0; } }
  if(WV.H>4 && dt>0 && QL>=0){ var k=dt*60*(N/1500), n, H=WV.H, q;
    for(n=k*4+r()|0;n>0;n--){ q=r()*85; var cq=wvC(WV.lb-q); wvEmit(WV.lb-q, wvHx(WV.lb-q)*(0.96-0.3*cq*r())+0.5, WV.z-r()*H*0.6*cq, (r()-0.5)*2, 1.5+r()*3, 2+r()*5, 1.4+r()*2.2, 1.1+r()*0.8); } /* panache soufflé de la crête */
    for(n=k*6+r()|0;n>0;n--) wvEmit(WV.lb+4-r()*22, 0.6+r()*2, WV.z-H*(0.92+0.2*r()), (r()-0.5)*6, 4+r()*8, -8.5-r()*5, 2.6+r()*3.6, 1.1+r()*0.7); /* gerbe là où la lèvre frappe l'eau */
    for(n=k*6+r()|0;n>0;n--) wvEmit(WV.lb+r()*75, 1+r()*H*0.32, WV.z-2-r()*22, (r()-0.5)*3, 1+r()*4.5, -8.5+(r()-0.5)*4, 3+r()*4.5, 1.4+r()*0.9); } /* nuage au-dessus de l'écume */
  var g=WV.mm.geometry; g.attributes.position.needsUpdate=true; g.attributes.life.needsUpdate=true; g.attributes.sz.needsUpdate=true; }
function wvN(a, b){ return Math.sin(a*1.31+b*0.7)*0.5+Math.sin(a*0.47-b*1.9+1.7)*0.3+Math.sin(a*2.9+b*3.3)*0.2; }
function wvDraw(){ if(!WV.m){ if(!WV.act) return; wvBuild(); } WV.m.visible=!!WV.act; if(!WV.act && WV.mm && WV.mm.visible){ WV.mm.visible=false; for(var mi=0;mi<WV.mN;mi++){ WV.mL[mi]=0; WV.mP[mi*3+1]=-60; } } if(WV.vg) WV.vg.style.opacity=WV.act ? ((S.tbK||0)*0.85).toFixed(2) : "0"; if(!WV.act) return;
  var G=WV.m.geometry, pa=G.attributes.position.array, wa=G.attributes.wa.array, ua=G.attributes.uv.array, ta=G.attributes.wt.array, ia=G.attributes.wi.array, nx=WV.nx, nu=WV.nu, nA=WV.nA, nB=WV.nB, nC=WV.nC, i, j, o=0, o2=0, o4=0, og=0, x0=Math.round(S.x/WV.DX)*WV.DX-nx*WV.DX*0.5, tt=time;
  for(i=0;i<=nx;i++){ var x=x0+i*WV.DX, br=wvBr(x), edge=Math.min(1, Math.min(i, nx-i)/14); edge=edge*edge*(3-2*edge); var swell=1+0.07*Math.sin(x*0.05+tt*0.4)+0.03*Math.sin(x*0.19-tt*0.7), H=wvHx(x)*edge*swell, Hb=H*(1-0.55*br), c=wvC(x)*edge*Math.min(1, WV.H/6), bm=c*1.66*(1+0.07*wvN(x*0.33, tt*1.4)), Ru=H*1.05*(0.35+0.65*c)*(1+0.05*wvN(x*0.21+3, tt*0.9)), Ry=Hb*0.86, th0=Hb*0.105, base=0.5*edge-(1-edge)*0.8;
    for(j=0;j<=nu;j++, o+=3, o2+=2, o4+=4, og++){ var py, pz, w=0, thin=0, hf=0, sk=0, tip=0, isd=0;
      if(j<=nA || j>nA+nB+nC){ var u=WV.us[j], f=wvF(u), hh=H*f*(1-0.55*br);
        if(br>0){ var fb=(u>-10 && u<WV.Wf+8) ? Math.max(0, 1-Math.abs(u-5)/(WV.Wf+2)) : 0, boil=0.5+0.5*wvN(x*0.55+tt*2.2, u*0.6-tt*3.1)+0.22*wvN(x*1.9-tt*3, u*1.7+tt*2.4); hh=hh*(1-br*0.25)+br*fb*H*0.32*boil; w=Math.max(w, br*Math.min(1, fb*2.4)*0.63); }
        if(f>0.86 && br<1) w=Math.max(w, (f-0.86)*6*(0.6+0.4*wvN(x*1.9, tt*4))*(1-0.85*c)); /* crête qui fume */
        var ins=(u>0 && u<Ru) ? c*(1-u/Ru) : 0; /* sous la lèvre : plus sombre, teinté par le plafond */
        py=(j===0 || j===nu) ? -0.8 : hh+0.5*Math.min(1, f*30)*edge-(1-edge)*0.8; pz=WV.z-u;
        isd=ins; thin=u>0 ? Math.pow(f, 1.2)*0.72*(1-0.6*ins)+ins*0.10 : f*f*0.30; hf=(u>0 ? Math.pow(f, 0.6) : f*0.5)*(1-0.55*ins); sk=u>0 ? Math.min(1, f*1.6)*(1-br)*(1-0.85*ins) : 0.12*f; tip=-(1-Math.min(1, f*5)); }
      else { var outer=j<=nA+nB, s=outer ? (j-nA)/nB : 1-(j-nA-nB)/nC, be=s*bm, sb=Math.sin(be), cb=Math.cos(be), ul=Ru*sb, yl=Hb-Ry*(1-cb)+s*s*c*0.8*wvN(x*1.7+tt*2, tt*3+s);
        if(!outer){ var th=th0*Math.pow(1-s, 0.7)+0.10*c; ul+=1-s-th*sb; yl-=th*cb; }
        py=Math.max(0.2, yl)+base; pz=WV.z-ul; tip=c*Math.max(0, (s-0.55)/0.45); w=Math.max(c*Math.max(0, (s-0.72)/0.28)*0.9, br);
        if(outer){ thin=0.12+0.50*s*s; hf=0.9; sk=0.35; w=Math.max(w, (1-s)*(1-0.85*c)*0.8*(0.6+0.4*wvN(x*1.9, tt*4))); }
        else { thin=0.10+0.62*s*s; hf=0.85; sk=0.35*c; isd=c; } }
      pa[o]=x; pa[o+1]=py; pa[o+2]=pz; wa[o4]=Math.min(1, w); wa[o4+1]=thin; wa[o4+2]=hf; wa[o4+3]=sk; ta[og]=tip; ia[og]=isd; ua[o2]=x; ua[o2+1]=WV.pj[j]; } }
  G.attributes.position.needsUpdate=true; G.attributes.wa.needsUpdate=true; G.attributes.uv.needsUpdate=true; G.attributes.wt.needsUpdate=true; G.attributes.wi.needsUpdate=true; G.computeVertexNormals(); wvMist(); }
function waveStart(){ WV.act=1; WV.n++; WV.cx=S.x; WV.z=S.z+95; WV.lb=S.x+75; WV.t=0; WV.H=0; WV.ws=0; WV.lost=0; say("🌊 "+WT.w+" "+WV.n+" / 3", false, 1.6); S.wvTip=0; }
function waveDone(msg){ var pts=Math.round(WV.lost ? WV.ws*0.5 : WV.ws); WV.sc+=pts; WV.rows.push({ n:WT.w+" "+WV.n, t:pts, me:0 }); WV.act=0; WV.gap=3.6; S.wvOn=0; if(msg) say(msg, true, 1.6); if(WV.n<3){ WV.tp=1; } }
function waveRules(dt){ if(!WV.act){ S.tbK=0; S.tbS=0; S.tbT=0; WV.gap-=dt; if(WV.tp && WV.gap<2.2 && !S.fall){ WV.tp=0; S.x=14; S.z=231; S.px=S.x; S.pz=S.z; S.yaw=Math.PI/2; S.hd=S.yaw; S.v=Math.min(S.v, 5); S.roll=0; S.rv=0; camPos.set(S.x+9, 3.2, S.z+1); say(WT.nx, true, 1.4); }
    if(WV.gap<=0){ if(WV.n>=3){ waveEnd(); return; } waveStart(); } return; }
  WV.t+=dt; WV.z-=8.5*dt; WV.H=Math.min(WV.HM, 3+WV.t*0.9); WV.lb-=(6.4+WV.t*0.07)*dt;
  var u=WV.z-S.z, hh=wvH(S.x, S.z), on=hh>WV.H*0.18 && u>-5 && !S.fall;
  if(!S.fall && !S.jy && hh>0.05){ var fx=-Math.sin(S.yaw), fz=-Math.cos(S.yaw), m=(wvH(S.x+fx*0.6, S.z+fz*0.6)-wvH(S.x-fx*0.6, S.z-fz*0.6))/1.2; S.v=Math.max(0, Math.min(19, S.v-9.81*m*0.62*dt)); }
  S.wvOn=on ? 1 : 0; S.wvM=0;
  var dR=WV.lb-S.x, tube=on && WV.H>7 && dR>1.5 && dR<24 && u>1.2 && u<WV.H*0.97; S.tbK=(S.tbK||0)+((tube ? 1 : 0)-(S.tbK||0))*Math.min(1, dt*4);
  if(tube){ S.tbT=(S.tbT||0)+dt; if(!S.tbS){ S.tbS=1; say("🌀 "+WT.tb+" !", true, 1.2); ding(880); } if(Math.random()<dt*14) splash(S.x-1-Math.random()*9, hh+3+Math.random()*2, S.z-1-Math.random()*4, 0, -3, 3, 1.2); }
  else if(S.tbS){ S.tbS=0; if(S.tbT>0.8 && !S.fall){ var tbB=Math.round(S.tbT*40); WV.ws+=tbB; say("🌀 Tube "+S.tbT.toFixed(1)+" s  +"+tbB, true, 1.8); ding(1175); } S.tbT=0; }
  if(on){ var off=S.thr<0.15, near=(WV.lb-S.x)<16; S.wvM=(off ? 2 : 1)*(tube ? 4 : near ? 2 : 1); WV.ws+=dt*10*S.wvM*(0.5+Math.min(1, S.v/12)); if(!off && !S.wvTip && WV.ws>25){ S.wvTip=1; say(WT.cut, true, 1.8); }
    if(S.x>WV.lb-1.5 && u<WV.Wf*0.85){ S.fall=0.001; S.fv=S.v; S.spl=0; WV.lost=1; say(WT.eat, true, 1.8); beep(140, 0.5); S.wvOn=0; } }
  else if(WV.t<6 && !S.wvTip2){ S.wvTip2=1; say(WT.in, true, 2.6); }
  WV.fo-=dt; if(WV.fo<=0){ WV.fo=0.05; splash(WV.lb+Math.random()*10, 1+Math.random()*WV.H*0.5, WV.z-3-Math.random()*12, 0, 0, 110, 8); splash(WV.lb-4-Math.random()*30, WV.H*0.95, WV.z+Math.random()*2, 0, 0, 30, 5); if(WV.H>5) splash(WV.lb-1-Math.random()*20, 0.8, WV.z-WV.H*(0.95+Math.random()*0.15), 0, -5, 40, 6); }
  if(WV.lost && WV.t>3){ if(!(S.fall>0)) waveDone(""); } else if(WV.t>44 || ground(S.x, WV.z-22)>-1.3 || WV.lb<WV.cx+WV.X0+60) waveDone(WV.ws<15 ? WT.miss : ""); else if(u<-WV.Wb-25 && WV.t>12) waveDone(WT.miss); }
function waveHud(){ return "🌊 "+Math.min(3, Math.max(1, WV.n))+" / 3  ·  "+Math.round(WV.sc+(WV.act ? WV.ws : 0))+" "+WT.pts+(S.wvM>1 ? "  ·  ×"+S.wvM+" "+(S.tbS ? WT.tb : S.thr<0.15 ? WT.off : WT.tube) : ""); }
function waveEnd(){ S.st="end"; var rec=+lget("wv_"+SP.id)||0, nr=WV.sc>rec; if(nr){ rec=WV.sc; lset("wv_"+SP.id, rec); } var gain=Math.min(150, 10+Math.round(WV.sc/12));
  $("eTitle").textContent=nr ? "🏆 "+TX.rec : WT.end; $("eTime").textContent=WV.sc+" "+WT.pts; $("eMed").textContent=""; $("eBest").textContent=WT.rec+rec+" "+WT.pts; $("eDuel").textContent=""; $("bDuel").hidden=true; $("bAgain").textContent=TX.again; S.cNext="";
  $("eRank").innerHTML=tableHtml(WV.rows, function(r){ return r.t+" "+WT.pts; }); COINS+=gain; try{ localStorage.setItem("lf.jeu.coins", COINS); }catch(e){} $("eCoin").textContent="+"+gain+" "+GT.cr+"  ·  "+COINS+" "+GT.cr; $("pEnd").hidden=false; ding(784); campEnd(WV.sc>=150 ? 1 : 9); }
if(("ontouchstart" in window) || navigator.maxTouchPoints>0){ WV.nx=104; WV.DX=3.9; } /* téléphone : vague moins maillée */
window.__lfWV=WV;
/* ---------- Campagne : sept niveaux à débloquer l'un après l'autre, jusqu'au boss Cricri ---------- */
var CAMPL=[{ b:0, r:1, c:1, g:2, fr:"Sprint d'échauffement", en:"Warm-up sprint", es:"Sprint de calentamiento", of:"Finis dans les 2 premiers", oe:"Finish in the top 2", os:"Termina entre los 2 primeros" },
  { b:1, r:1, c:1, g:2, fr:"Première bataille", en:"First battle", es:"Primera batalla", of:"Course avec objets : finis dans les 2 premiers", oe:"Race with items: finish in the top 2", os:"Carrera con objetos: termina entre los 2 primeros" },
  { b:3, r:0, c:0, g:1, fr:"La vague géante", en:"The giant wave", es:"La ola gigante", of:"Marque 150 points sur la vague", oe:"Score 150 points on the wave", os:"Consigue 150 puntos en la ola" },
  { b:2, r:1, c:0, g:1, fr:"L'arène", en:"The arena", es:"La arena", of:"Sois le dernier debout", oe:"Be the last one standing", os:"Sé el último en pie" },
  { b:4, r:0, c:1, g:1, fr:"Triathlon en ville", en:"City triathlon", es:"Triatlón en la ciudad", of:"Termine l'e-foil et la course à pied", oe:"Finish the e-foil lap and the run", os:"Termina el e-foil y la carrera a pie" },
  { b:1, r:2, c:0, g:1, fr:"Grand tour de combat", en:"Grand battle tour", es:"Gran vuelta de combate", of:"5 adversaires, des objets : gagne la course", oe:"5 rivals, items: win the race", os:"5 rivales, objetos: gana la carrera" },
  { b:5, r:0, c:0, g:1, fr:"Boss : Cricri", en:"Boss: Cricri", es:"Jefe: Cricri", of:"Bats Cricri dans son arène", oe:"Beat Cricri in his arena", os:"Vence a Cricri en su arena" }];
var CAMP=lget("camp"); if(!(CAMP && typeof CAMP.done==="number")) CAMP={ done:0 }; var CAMPC=+lget("campCur")||0; if(CAMPC){ var cl0=CAMPL[CAMPC-1]; if(!cl0 || cl0.b!==CFG.b || CHAMP || DUEL) CAMPC=0; }
var KT=LG==="fr" ? { t:"Campagne", d:"7 niveaux à débloquer, jusqu'au boss Cricri", lv:"Niveau", ok:"réussi !", nx:"Niveau suivant débloqué", ko:"Objectif manqué : ", all:"Campagne terminée : Cricri est battu !", lock:"Termine le niveau précédent", back:"Retour" }
  : LG==="es" ? { t:"Campaña", d:"7 niveles por desbloquear, hasta el jefe Cricri", lv:"Nivel", ok:"¡superado!", nx:"Siguiente nivel desbloqueado", ko:"Objetivo fallado: ", all:"Campaña terminada: ¡Cricri derrotado!", lock:"Termina el nivel anterior", back:"Volver" }
  : { t:"Campaign", d:"7 levels to unlock, up to the boss Cricri", lv:"Level", ok:"cleared!", nx:"Next level unlocked", ko:"Goal missed: ", all:"Campaign complete: Cricri is beaten!", lock:"Clear the previous level", back:"Back" };
function campTxt(L, k){ return L[k==="n" ? (LG==="fr" ? "fr" : LG==="es" ? "es" : "en") : (LG==="fr" ? "of" : LG==="es" ? "os" : "oe")]; }
function campGo(n){ var L=CAMPL[n-1]; if(!L || n>CAMP.done+1) return; lset("champ", null); lset("campCur", n); CFG.b=L.b; CFG.r=L.r; CFG.c=L.c; saveCfg(); reloadTo("setup"); }
function campEnd(pos){ if(!CAMPC) return; var L=CAMPL[CAMPC-1], e=$("eMed"); if(pos<=L.g){ var first=CAMP.done<CAMPC; if(first){ CAMP.done=CAMPC; lset("camp", CAMP); COINS+=60; try{ localStorage.setItem("lf.jeu.coins", COINS); }catch(x){} } e.textContent="✅ "+KT.lv+" "+CAMPC+" "+KT.ok+(CAMPC>=CAMPL.length ? "  👑 "+KT.all : first ? "  ·  "+KT.nx : ""); } else e.textContent="❌ "+KT.ko+campTxt(L, "o"); }
function campDraw(){ var box=$("campL"); box.innerHTML=""; CAMPL.forEach(function(L, i){ var n=i+1, open=n<=CAMP.done+1, b=document.createElement("button"); b.className="mbtn"+(n===CAMPL.length ? " red" : n<=CAMP.done ? " gold" : " blue"); b.style.opacity=open ? 1 : 0.45; b.innerHTML="<span><i>"+(n<=CAMP.done ? "✅" : open ? (n===CAMPL.length ? "👑" : "▶") : "🔒")+"</i><b>"+n+" · "+campTxt(L, "n")+"</b><em>"+(open ? campTxt(L, "o") : KT.lock)+"</em></span>"; b.onclick=function(){ campGo(n); }; box.appendChild(b); }); }
$("h9t").textContent=KT.t; $("h9d").textContent=KT.d; $("campT").textContent=KT.t; $("campB").textContent="‹ "+KT.back;
$("hm9").onclick=function(){ $("campT").textContent=KT.t; campDraw(); $("pCamp").hidden=false; }; $("campB").onclick=function(){ $("pCamp").hidden=true; };
/* ---------- Triathlon : un tour en e-foil, puis course à pied dans la ville ---------- */
var TRI={ run:0, CX:4000, CZ:4000, P:50, GY:0.6, g:null, ph:0, amp:0, ci:1, t1:0, stun:0, inv:0, cars:[], trees:[], bea:[], pts:[[0,0],[0,2],[2,2],[2,4],[4,4]] };
var TT=LG==="fr" ? { go:"Pose la planche et cours !", car:"Attention aux voitures !", end:"Triathlon terminé", foil:"E-foil", runL:"Course à pied", rec:"Record : ", btn:"COURIR" }
  : LG==="es" ? { go:"¡Deja la tabla y corre!", car:"¡Cuidado con los coches!", end:"Triatlón terminado", foil:"E-foil", runL:"Carrera a pie", rec:"Récord: ", btn:"CORRER" }
  : { go:"Drop the board and run!", car:"Watch out for cars!", end:"Triathlon finished", foil:"E-foil", runL:"Run", rec:"Best: ", btn:"RUN" };
function triOn(){ return CFG.b===4 && !CHAMP && !DUEL && !MP.on; }
/* modèles 3D réalistes (créés sur Meshy) : géométrie compacte + textures, chargés à la demande */
var PROPS={};
function propLoad(n, cb){ var pr=PROPS[n]; if(pr){ if(pr.geo) cb(pr); else pr.q.push(cb); return; } pr=PROPS[n]={ q:[cb] };
  fetch("props/"+n+".json").then(function(r){ return r.json(); }).then(function(m){ return fetch("props/"+n+".bin").then(function(r){ return r.arrayBuffer(); }).then(function(ab){ var nv=m.nv, geo=new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(ab, 0, nv*3), 3)); geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(ab, nv*12, nv*3), 3)); geo.setAttribute("uv", new T.BufferAttribute(new Float32Array(ab, nv*24, nv*2), 2)); geo.setIndex(new T.BufferAttribute(new Uint32Array(ab, nv*32, m.ni), 1));
      var TL=new T.TextureLoader(), d=TL.load("props/"+n+"_d.jpg"), nm=m.ds ? null : TL.load("props/"+n+"_n.jpg"); d.flipY=false; if(nm) nm.flipY=false; d.encoding=T.sRGBEncoding; d.anisotropy=8; pr.geo=geo; pr.m=m; pr.mat=new T.MeshStandardMaterial(m.ds ? { map:d, roughness:0.9, metalness:0, side:T.DoubleSide } : { map:d, normalMap:nm, roughness:0.85, metalness:0 }); pr.q.forEach(function(f){ f(pr); }); pr.q=[]; }); }).catch(function(){}); }
var VTH=[{ road:"#3b3e44", pave:"#b7b3a8", base:"#6f6b63", wall:"#efeae0", sill:"#d9d3c6", tint:[0xb9ac96, 0xbfbdb6, 0x9fb0bd, 0xc09a80, 0xc4b07c, 0xa9a39a], roof:0x8c8982, lc:0x4f8f4a, leaf:[0.30, 0.42, 0.34], tree:0, aw:[0xd8443a, 0x1fb8ae, 0xe9b72e, 0x2f6fd0, 0x3f9a55, 0xe07b2a, 0xf2efe6], fl:[0x35e0d0, 0xffffff, 0xffd66b] },
  { night:1, road:"#1c1e26", pave:"#3a3d48", base:"#22242c", wall:"#565b6c", sill:"#3c4050", tint:[0x8a90b0, 0x9a86b4, 0x7696b0, 0xa0869a], roof:0x23252d, lc:0xffffff, leaf:[0.42, 0.4, 0.13], tree:0, aw:[0xff2bd6, 0x19f0ff, 0xffe53b, 0x7cff4f, 0xff5a36], fl:[0xff2bd6, 0x19f0ff, 0xffe53b] },
  { road:"#5a5148", pave:"#c9b79a", base:"#7a6a58", wall:"#f3e6d2", sill:"#c9a987", tint:[0xe7a08a, 0xf0c56a, 0xe58f6b, 0xd9b0a0, 0xf2d9a0, 0xc98a70], roof:0xb5552f, lc:0xffffff, leaf:[0.25, 0.5, 0.2], tree:0, aw:[0x8a2f2a, 0x2f5d3a, 0xd9a441, 0x1f3f6b], fl:[0xd8443a, 0xffffff, 0x2f8a47] },
  { road:"#b99a6b", pave:"#e3cfa0", base:"#a88c5e", wall:"#f1dfb4", sill:"#cfae78", tint:[0xf2e2b8, 0xe9cf98, 0xf5ead0, 0xdcc08a], roof:0xe6d2a2, lc:0xffffff, leaf:[0.27, 0.65, 0.15], tree:2, aw:[0xd9731c, 0x1fb8ae, 0xb3261e, 0x6b3fa0], fl:[0xe07b2a, 0x1fb8ae, 0xffffff] },
  { road:"#8f98a3", pave:"#eef3f7", base:"#c9d2da", wall:"#d9b48a", sill:"#8a5f3c", tint:[0xc79a6a, 0xb5835a, 0xd8b48c, 0xa87650], roof:0xf4f8fb, lc:0xffffff, leaf:[0.40, 0.5, 0.13], tree:1, aw:[0xb3261e, 0x1f5fbf, 0x2f8a47, 0xf2efe6], fl:[0xd8443a, 0xffffff, 0x1f5fbf] }];
/* éclairage de la ville : de nuit, soleil éteint, vitres allumées et ciel étoilé */
function triLook(on){ var nt=!!(on && TRI.th && TRI.th.night); if(!TRI.l0) TRI.l0=[sun.intensity, sun.color.getHex(), renderer.toneMappingExposure]; sun.intensity=nt ? TRI.l0[0]*0.16 : TRI.l0[0]; sun.color.setHex(nt ? 0x8fa8ff : TRI.l0[1]); renderer.toneMappingExposure=nt ? 0.62 : TRI.l0[2]; }
function triBuild(){ if(TRI.g){ if(TRI.vl===CFG.vl) return; scene.remove(TRI.g); TRI.g=null; TRI.trees=[]; TRI.cars=[]; TRI.bea=[]; TRI.sig=[]; TRI.bar=null; } TRI.vl=CFG.vl; var TH=VTH[CFG.vl]||VTH[0]; TRI.th=TH; var g=new T.Group(), P=TRI.P, CX=TRI.CX, CZ=TRI.CZ, GY=TRI.GY, i, j, k, d=new T.Object3D(), col=new T.Color();
  /* sol : une tuile de 50 m (chaussée, passages piétons, trottoir, pied d'immeuble) répétée */
  var cv=document.createElement("canvas"); cv.width=cv.height=1024; var x=cv.getContext("2d"), u=1024/50, e, t;
  x.clearRect(0, 0, 1024, 1024);
  x.fillStyle="#f1efe6"; for(e=0;e<2;e++) for(t=9;t<41;t+=4){ x.fillRect(e ? 1024-0.15*u : 0, t*u, 0.15*u, 2*u); x.fillRect(t*u, e ? 1024-0.15*u : 0, 2*u, 0.15*u); }
  for(e=0;e<2;e++) for(k=0;k<2;k++) for(t=0.5;t<4.3;t+=0.95){ var a0=e ? (50-t-0.5)*u : t*u, b0=k ? 41.2*u : 5.6*u; x.fillRect(a0, b0, 0.5*u, 3.2*u); x.fillRect(b0, a0, 3.2*u, 0.5*u); }
  
  var gt=new T.CanvasTexture(cv); gt.wrapS=gt.wrapT=T.RepeatWrapping; gt.repeat.set(7, 7); gt.anisotropy=8; gt.encoding=T.sRGBEncoding;
  var gm=new T.Mesh(new T.PlaneGeometry(7*P, 7*P), new T.MeshStandardMaterial({ map:gt, roughness:0.75, transparent:true, depthWrite:false })); gm.rotation.x=-Math.PI/2; gm.position.set(CX+2.5*P, GY+0.02, CZ+2.5*P); gm.renderOrder=1; g.add(gm);
  /* vraies matières photo (Poly Haven, CC0) : bitume ou pavés sur la chaussée, dalles sur des trottoirs surélevés */
  var RT=[["asphalt_02", 0xffffff, "concrete_pavement", 0xe4dfd6], ["asphalt_02", 0x9aa0b8, "concrete_pavement", 0x8a90a8], ["cobblestone_05", 0xffffff, "concrete_pavement", 0xf0d8b4], ["cobblestone_05", 0xf3d9a4, "concrete_pavement", 0xf6e2b6], ["snow_floor", 0xffffff, "snow_floor", 0xffffff]][CFG.vl]||["asphalt_02", 0xffffff, "concrete_pavement", 0xe4dfd6], TL=new T.TextureLoader();
  function ptex(n, r, col2){ var tx=TL.load("tex/"+n+".jpg"); tx.wrapS=tx.wrapT=T.RepeatWrapping; tx.repeat.set(r, r); tx.anisotropy=8; if(col2) tx.encoding=T.sRGBEncoding; return tx; }
  var rdM=new T.MeshStandardMaterial({ map:ptex(RT[0]+"_d", 100, 1), normalMap:ptex(RT[0]+"_n", 100), color:RT[1], roughness:0.92 }); rdM.normalScale.set(0.8, 0.8); var rd=new T.Mesh(new T.PlaneGeometry(7*P, 7*P), rdM); rd.rotation.x=-Math.PI/2; rd.position.set(CX+2.5*P, GY, CZ+2.5*P); rd.receiveShadow=true; g.add(rd);
  var swM=new T.MeshStandardMaterial({ map:ptex(RT[2]+"_d", 12, 1), normalMap:ptex(RT[2]+"_n", 12), color:RT[3], roughness:0.9 }), sw=new T.InstancedMesh(new T.BoxGeometry(41, 0.16, 41), swM, 49), swn=0; for(i=-1;i<6;i++) for(j=-1;j<6;j++){ d.position.set(CX+i*P+25, GY+0.06, CZ+j*P+25); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); sw.setMatrixAt(swn++, d.matrix); } sw.receiveShadow=true; sw.frustumCulled=false; g.add(sw);
  /* immeubles : quatre par pâté de maisons, trois hauteurs */
  var wc=document.createElement("canvas"); wc.width=wc.height=64; var w2=wc.getContext("2d"); w2.fillStyle=TH.wall; w2.fillRect(0, 0, 64, 64); w2.fillStyle=TH.sill; w2.fillRect(0, 58, 64, 6); var gr=w2.createLinearGradient(0, 12, 0, 50); gr.addColorStop(0, "#8fb4cc"); gr.addColorStop(0.45, "#3f5a70"); gr.addColorStop(1, "#2a3c4c"); w2.fillStyle=gr; w2.fillRect(16, 12, 32, 38); w2.strokeStyle="#fbfaf6"; w2.lineWidth=3; w2.strokeRect(16, 12, 32, 38); w2.beginPath(); w2.moveTo(32, 12); w2.lineTo(32, 50); w2.stroke();
  var roof=new T.MeshStandardMaterial({ color:TH.roof, roughness:0.9 }), HS=[9.6, 16, 25.6], FL=[3, 5, 8], lots=[[], [], []], tint=TH.tint, lit=null; if(TH.night){ var lc2=document.createElement("canvas"); lc2.width=lc2.height=64; var l2=lc2.getContext("2d"); l2.fillStyle="#000"; l2.fillRect(0, 0, 64, 64); l2.fillStyle="#fff"; l2.fillRect(18, 14, 28, 34); lit=lc2; }
  for(i=-1;i<6;i++) for(j=-1;j<6;j++) for(k=0;k<4;k++){ var hc=Math.floor(Math.random()*3); if((i<0 || j<0 || i>4 || j>4) && hc<1) hc=1; lots[hc].push([CX+i*P+8+8.5+(k%2)*17, CZ+j*P+8+8.5+(k>>1)*17, Math.floor(Math.random()*tint.length)]); }
  /* rez-de-chaussée en boutiques, auvents de couleur, édicules sur les toits */
  var sc=document.createElement("canvas"); sc.width=128; sc.height=64; var sx=sc.getContext("2d"); sx.fillStyle="#e9e4d8"; sx.fillRect(0, 0, 128, 64); sx.fillStyle="#3a352e"; sx.fillRect(0, 56, 128, 8); var sgr=sx.createLinearGradient(0, 8, 0, 54); sgr.addColorStop(0, "#9fc3d6"); sgr.addColorStop(0.5, "#46647a"); sgr.addColorStop(1, "#22303c"); sx.fillStyle=sgr; sx.fillRect(8, 8, 74, 46); sx.fillRect(94, 8, 26, 48); sx.strokeStyle="#2b2722"; sx.lineWidth=3; sx.strokeRect(8, 8, 74, 46); sx.strokeRect(94, 8, 26, 48); sx.beginPath(); sx.moveTo(45, 8); sx.lineTo(45, 54); sx.stroke(); sx.fillStyle="#f6e7a8"; sx.fillRect(12, 40, 66, 10); sx.fillStyle="#d8b24a"; sx.fillRect(115, 32, 3, 6);
  var stx=new T.CanvasTexture(sc); stx.wrapS=stx.wrapT=T.RepeatWrapping; stx.repeat.set(3, 1); stx.encoding=T.sRGBEncoding; stx.anisotropy=4; var shpM=new T.MeshStandardMaterial({ map:stx, roughness:0.55 }), shpG=new T.BoxGeometry(16.7, 3.4, 16.7), canG=new T.BoxGeometry(18.1, 0.2, 18.1), canM=TH.night ? new T.MeshBasicMaterial() : new T.MeshStandardMaterial({ roughness:0.7 }), hutG=new T.BoxGeometry(4.6, 2.2, 5.6), hutM=new T.MeshStandardMaterial({ color:0xa9a59c, roughness:0.85 }), AW=TH.aw;
  lots.forEach(function(L, c){ if(!L.length) return; var shp=new T.InstancedMesh(shpG, shpM, L.length), can=new T.InstancedMesh(canG, canM, L.length), hut=new T.InstancedMesh(hutG, hutM, L.length); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
    L.forEach(function(b, n){ d.position.set(b[0], GY+1.7, b[1]); d.updateMatrix(); shp.setMatrixAt(n, d.matrix); d.position.set(b[0], GY+3.5, b[1]); d.updateMatrix(); can.setMatrixAt(n, d.matrix); can.setColorAt(n, col.setHex(AW[(n*3+c*2)%AW.length])); d.position.set(b[0]+((n*7)%5-2)*1.6, GY+HS[c]+1.1, b[1]+((n*3)%5-2)*1.4); d.updateMatrix(); hut.setMatrixAt(n, d.matrix); });
    shp.frustumCulled=false; can.frustumCulled=false; hut.frustumCulled=false; can.castShadow=true; g.add(shp, can, hut); var wt=new T.CanvasTexture(wc); wt.wrapS=wt.wrapT=T.RepeatWrapping; wt.repeat.set(5, FL[c]); wt.encoding=T.sRGBEncoding; wt.anisotropy=4; var wm=new T.MeshStandardMaterial({ map:wt, roughness:0.8 }); if(lit){ var lt=new T.CanvasTexture(lit); lt.wrapS=lt.wrapT=T.RepeatWrapping; lt.repeat.set(5, FL[c]); wm.emissiveMap=lt; wm.emissive.setHex([0xffc46a, 0x9fd8ff, 0xffe0a0][c]); wm.emissiveIntensity=0.85; } var bg=new T.BoxGeometry(16.4, HS[c], 16.4); bg.translate(0, HS[c]/2, 0);
    var im=new T.InstancedMesh(bg, [wm, wm, roof, roof, wm, wm], L.length); L.forEach(function(b, n){ d.position.set(b[0], GY, b[1]); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); im.setMatrixAt(n, d.matrix); im.setColorAt(n, col.setHex(tint[b[2]])); }); im.frustumCulled=false; g.add(im);
    if(!TH.night) propLoad("imm1", function(pr){ if(TRI.g!==g && TRI.g) return; var m=pr.m, sx=16.4/(m.max[0]-m.min[0]), sz=16.4/(m.max[2]-m.min[2]), hh=[17.5, 20.5, 24][c], sy=hh/(m.max[1]-m.min[1]), bm2=new T.InstancedMesh(pr.geo, pr.mat, L.length), d2=new T.Object3D(), c2=new T.Color(), wh=new T.Color(0xffffff);
      L.forEach(function(b, n){ d2.position.set(b[0], GY-m.min[1]*sy, b[1]); var ox=(((b[0]-CX)%P+P)%P)>25, oz=(((b[1]-CZ)%P+P)%P)>25; d2.rotation.set(0, (ox ? (oz ? 0 : 1) : (oz ? 3 : 2))*Math.PI/2+(window.__lfRot||0), 0); d2.scale.set(sx, sy*(0.94+((n*7)%5)*0.03), sz); d2.updateMatrix(); bm2.setMatrixAt(n, d2.matrix); bm2.setColorAt(n, c2.setHex(tint[b[2]]).lerp(wh, 0.62)); }); bm2.frustumCulled=false; g.add(bm2); im.visible=false; shp.visible=false; can.visible=false; hut.visible=false; });
  });
  /* arbres le long des trottoirs */
  for(k=0;k<6;k++) for(t=0;t<5;t++) for(e=0;e<3;e++) for(i=-1;i<=1;i+=2){ var q=t*P+12.5+e*12.5; TRI.trees.push([CX+k*P+i*6.3, CZ+q], [CX+q, CZ+k*P+i*6.3]); }
  var tg=new T.CylinderGeometry(0.13, 0.24, 3.2, 8); tg.translate(0, 1.6, 0); var tm=new T.InstancedMesh(tg, new T.MeshStandardMaterial({ color:0x5b4532, roughness:0.9 }), TRI.trees.length), fg=TH.tree===1 ? new T.ConeGeometry(1.5, 4.4, 8) : TH.tree===2 ? new T.ConeGeometry(2.5, 1.1, 7) : triBlob(); if(TH.tree) fg.translate(0, TH.tree===1 ? 3.6 : 3.0, 0); var fm=new T.InstancedMesh(fg, new T.MeshStandardMaterial(TH.tree ? { color:TH.lc, roughness:0.85, flatShading:true } : { color:0xffffff, roughness:0.95, vertexColors:true, map:triLeafTex() }), TRI.trees.length);
  TRI.trees.forEach(function(p, n){ var sc=0.85+Math.random()*0.4; p[2]=sc; p[3]=Math.random()*6; d.position.set(p[0], GY, p[1]); d.rotation.set(0, p[3], 0); d.scale.set(sc, sc, sc); d.updateMatrix(); tm.setMatrixAt(n, d.matrix); fm.setMatrixAt(n, d.matrix); fm.setColorAt(n, TH.tree ? col.setHSL(TH.leaf[0]+Math.random()*0.06, TH.leaf[1], TH.leaf[2]+Math.random()*0.1) : col.setHSL(0.25+Math.random()*0.03, 0.3, 0.62+Math.random()*0.1)); }); tm.frustumCulled=false; fm.frustumCulled=false; g.add(tm, fm);
  TRI.rt=null; if(TH.tree===9) propLoad("arb1", function(pr){ if(TRI.g!==g && TRI.g) return; var m=pr.m, NR=Math.min(20, TRI.trees.length), im=new T.InstancedMesh(pr.geo, pr.mat, NR), ord=[]; TRI.trees.forEach(function(p, n){ ord.push(n); }); im.frustumCulled=false; g.add(im); TRI.rt={ im:im, tm:tm, fm:fm, n:NR, ord:ord, k:6.1/(m.max[1]-m.min[1]), y0:m.min[1], t:-9, o:new T.Object3D() }; });
  /* flèches au sol le long du parcours, balises et arche d'arrivée */
  var ac=document.createElement("canvas"); ac.width=ac.height=64; var ax=ac.getContext("2d"); ax.strokeStyle="#ffffff"; ax.lineWidth=11; ax.lineCap="round"; ax.lineJoin="round"; ax.beginPath(); ax.moveTo(10, 44); ax.lineTo(32, 18); ax.lineTo(54, 44); ax.stroke();
  var arr=[]; for(i=0;i<TRI.pts.length-1;i++){ var A=TRI.pts[i], B=TRI.pts[i+1], dx=B[0]-A[0], dz=B[1]-A[1], L=Math.hypot(dx, dz)*P; dx/=L/P; dz/=L/P; for(t=8;t<L-5;t+=5) arr.push([CX+A[0]*P+dx*t, CZ+A[1]*P+dz*t, Math.atan2(-dx, -dz)]); }
  var at=new T.CanvasTexture(ac); at.wrapS=at.wrapT=T.RepeatWrapping; TRI.at=at; var am=new T.InstancedMesh(new T.PlaneGeometry(3.8, 3.8), new T.MeshBasicMaterial({ map:at, color:0x35e0d0, transparent:true, opacity:0.95, depthWrite:false }), arr.length); d.rotation.order="YXZ";
  arr.forEach(function(p, n){ d.position.set(p[0], GY+0.04, p[1]); d.rotation.set(-Math.PI/2, p[2], 0); d.scale.set(1, 1, 1); d.updateMatrix(); am.setMatrixAt(n, d.matrix); }); am.frustumCulled=false; am.renderOrder=2; g.add(am); TRI.am=am; d.rotation.order="XYZ";
  var bm=new T.MeshBasicMaterial({ color:0x35e0d0, transparent:true, opacity:0.2, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending });
  for(i=1;i<TRI.pts.length;i++){ var be=new T.Mesh(new T.CylinderGeometry(4.2, 4.2, 46, 28, 1, true), bm); be.position.set(CX+TRI.pts[i][0]*P, GY+23, CZ+TRI.pts[i][1]*P); be.renderOrder=3; g.add(be); TRI.bea.push(be); }
  var as=new T.Shape(); [[0, 1.5], [1.35, 0.15], [0.55, 0.15], [0.55, -1.4], [-0.55, -1.4], [-0.55, 0.15], [-1.35, 0.15]].forEach(function(p, n){ if(n) as.lineTo(p[0], p[1]); else as.moveTo(p[0], p[1]); }); var ag=new T.ExtrudeGeometry(as, { depth:0.3, bevelEnabled:false }); ag.translate(0, 0, -0.15); var sm=new T.MeshBasicMaterial({ color:0x35e0d0 }), sm2=new T.MeshBasicMaterial({ color:0x0c1014 }), bx=new T.Matrix4(); TRI.sig=[];
  for(i=1;i<TRI.pts.length-1;i++){ var pa=TRI.pts[i-1], pb=TRI.pts[i], pc=TRI.pts[i+1], din=new T.Vector3(pb[0]-pa[0], 0, pb[1]-pa[1]).normalize(), dout=new T.Vector3(pc[0]-pb[0], 0, pc[1]-pb[1]).normalize(), zz=din.clone().negate(), xx=new T.Vector3().crossVectors(dout, zz); if(xx.lengthSq()<0.5) continue;
    var sg=new T.Group(), s1=new T.Mesh(ag, sm), s2=new T.Mesh(ag, sm2); s2.scale.set(1.18, 1.12, 0.6); s2.position.z=-0.1; sg.add(s2, s1); sg.quaternion.setFromRotationMatrix(bx.makeBasis(xx, dout, zz)); sg.scale.setScalar(1.7); var bp=new T.Vector3(CX+pb[0]*P, GY+4.6, CZ+pb[1]*P).addScaledVector(din, 6.5); sg.position.copy(bp); g.add(sg); TRI.sig.push({ m:sg, b:bp, d:dout, i:i }); }
  var F=TRI.pts[TRI.pts.length-1], G0=TRI.pts[TRI.pts.length-2], alx=F[0]!==G0[0], pm=new T.MeshStandardMaterial({ color:0xf4f4f0, roughness:0.5 }), cc=document.createElement("canvas"); cc.width=128; cc.height=32; var cx2=cc.getContext("2d"); for(i=0;i<16;i++) for(j=0;j<4;j++){ cx2.fillStyle=(i+j)%2 ? "#10b9c0" : "#0c1014"; cx2.fillRect(i*8, j*8, 8, 8); }
  var ach=new T.Group(), p1=new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 5.4, 10), pm), p2=p1.clone(), bn=new T.Mesh(new T.BoxGeometry(11.4, 1.3, 0.25), new T.MeshBasicMaterial({ map:new T.CanvasTexture(cc) })); p1.position.set(-5.6, 2.7, 0); p2.position.set(5.6, 2.7, 0); bn.position.set(0, 4.9, 0); ach.add(p1, p2, bn); ach.position.set(CX+F[0]*P, GY, CZ+F[1]*P); ach.rotation.y=alx ? Math.PI/2 : 0; g.add(ach); TRI.ach=ach;
  /* voitures : elles roulent sur la chaussée, le trottoir est à l'abri */
  function prof(pts, w){ var sh=new T.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for(var n=1;n<pts.length;n++){ var p=pts[n]; if(p.length===4) sh.quadraticCurveTo(p[0], p[1], p[2], p[3]); else sh.lineTo(p[0], p[1]); } sh.closePath(); var eg=new T.ExtrudeGeometry(sh, { depth:w, bevelEnabled:true, bevelSize:0.07, bevelThickness:0.07, bevelSegments:3, curveSegments:10 }); eg.translate(0, 0, -w/2); eg.rotateY(-Math.PI/2); return eg; }
  var cb=prof([[-2.02, 0.34], [-2.08, 0.5, -2.02, 0.7], [-1.9, 0.82, -1.0, 0.9], [-0.9, 0.93], [1.6, 0.96], [1.95, 0.95, 2.02, 0.84], [2.06, 0.6, 2.0, 0.34]], 1.62), ck=prof([[-0.98, 0.9], [-0.42, 1.34], [-0.3, 1.4, 0.2, 1.41], [0.85, 1.4, 1.0, 1.34], [1.62, 0.93]], 1.34), cr=new T.BoxGeometry(1.3, 0.05, 1.15), cw=new T.CylinderGeometry(0.34, 0.34, 0.24, 18); cw.rotateZ(Math.PI/2); var chb=new T.CylinderGeometry(0.2, 0.2, 0.26, 14); chb.rotateZ(Math.PI/2); var cl=new T.BoxGeometry(0.34, 0.13, 0.06), cbp=new T.BoxGeometry(1.7, 0.16, 0.1), csh=new T.PlaneGeometry(2.1, 4.5); csh.rotateX(-Math.PI/2);
  var glass=new T.MeshStandardMaterial({ color:0x18242e, roughness:0.12, metalness:0.6 }), tyre=new T.MeshStandardMaterial({ color:0x141518, roughness:0.9 }), hubM=new T.MeshStandardMaterial({ color:0xc9ccd0, roughness:0.35, metalness:0.7 }), hl=new T.MeshBasicMaterial({ color:0xfff3c8 }), tl2=new T.MeshBasicMaterial({ color:0xd81f1f }), bpM=new T.MeshStandardMaterial({ color:0x202226, roughness:0.7 }), shM=new T.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:0.28, depthWrite:false }), cols=[0xb3261e, 0xe0b422, 0xe9e9e4, 0x1f5fbf, 0x23262c, 0x2f8a47, 0x8a8f96, 0xd9731c, 0x0f6f78, 0x6b1f2a];
  for(i=0;i<12;i++){ var cg=new T.Group(), paint=new T.MeshPhysicalMaterial({ color:cols[i%cols.length], roughness:0.3, metalness:0.35, clearcoat:0.8, clearcoatRoughness:0.2 }), b1m=new T.Mesh(cb, paint), k1=new T.Mesh(ck, glass), rf=new T.Mesh(cr, paint), sd=new T.Mesh(csh, shM); rf.position.set(0, 1.44, 0.28); sd.position.y=0.03; cg.add(b1m, k1, rf, sd);
    [[-0.78, -1.3], [0.78, -1.3], [-0.78, 1.28], [0.78, 1.28]].forEach(function(wp){ var wm2=new T.Mesh(cw, tyre), hb=new T.Mesh(chb, hubM); wm2.position.set(wp[0], 0.34, wp[1]); hb.position.copy(wm2.position); cg.add(wm2, hb); });
    [[-0.55, -2.12, hl], [0.55, -2.12, hl], [-0.55, 2.1, tl2], [0.55, 2.1, tl2]].forEach(function(lp){ var lm=new T.Mesh(cl, lp[2]); lm.position.set(lp[0], 0.7, lp[1]); cg.add(lm); }); var bp1=new T.Mesh(cbp, bpM), bp2=new T.Mesh(cbp, bpM); bp1.position.set(0, 0.42, -2.1); bp2.position.set(0, 0.42, 2.08); cg.add(bp1, bp2);
    var c={ ax:i%2, k:[0, 2, 4, 1, 2, 3, 4][i%7], dir:i%4<2 ? 1 : -1, t:(i*53)%350, v:6+(i%5)*1.1, m:cg }; cg.rotation.y=c.ax===0 ? (c.dir>0 ? Math.PI : 0) : (c.dir>0 ? -Math.PI/2 : Math.PI/2); b1m.castShadow=true; k1.castShadow=true; g.add(cg); c.col=cols[i%cols.length]; c.sd=sd; TRI.cars.push(c); }
  /* vraies voitures 3D : le modèle blanc est teinté à la couleur de chaque voiture */
  propLoad("voi1", function(pr){ if(TRI.g!==g && TRI.g) return; var m=pr.m, k=4.15/(m.max[0]-m.min[0]), wh=new T.Color(0xffffff); TRI.cars.forEach(function(c){ var mt=pr.mat.clone(); mt.color.setHex(c.col).lerp(wh, 0.08).multiplyScalar(0.82); mt.roughness=0.38; var cm=new T.Mesh(pr.geo, mt); cm.scale.setScalar(k); cm.rotation.y=-Math.PI/2; cm.position.y=-m.min[1]*k; cm.castShadow=true; c.m.children.forEach(function(ch){ ch.visible=ch===c.sd; }); c.m.add(cm); }); });
  /* réverbères à globe et guirlandes de fanions aux couleurs de la course */
  var LP=[], FN=[]; for(k=0;k<6;k++) for(t=0;t<5;t++){ for(e=0;e<2;e++) for(i=-1;i<=1;i+=2){ var q2=t*P+18.75+e*12.5; LP.push([CX+k*P+i*5.4, CZ+q2], [CX+q2, CZ+k*P+i*5.4]); } for(j=-6;j<=6;j++){ var sag=GY+6.1-0.7*(1-(j/6)*(j/6)); FN.push([CX+k*P+j, sag, CZ+t*P+25, 0, j], [CX+t*P+25, sag, CZ+k*P+j, 1, j]); } }
  var pol=new T.CylinderGeometry(0.06, 0.09, 4.3, 7); pol.translate(0, 2.15, 0); var polM=new T.InstancedMesh(pol, new T.MeshStandardMaterial({ color:0x22282e, roughness:0.5, metalness:0.6 }), LP.length), glb=new T.SphereGeometry(0.3, 12, 9); glb.translate(0, 4.5, 0); var glbM=new T.InstancedMesh(glb, new T.MeshBasicMaterial({ color:0xfff4cf }), LP.length);
  d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); LP.forEach(function(p, n){ d.position.set(p[0], GY, p[1]); d.updateMatrix(); polM.setMatrixAt(n, d.matrix); glbM.setMatrixAt(n, d.matrix); }); polM.frustumCulled=false; glbM.frustumCulled=false; g.add(polM, glbM);
  var fs2=new T.Shape(); fs2.moveTo(-0.42, 0); fs2.lineTo(0.42, 0); fs2.lineTo(0, -0.95); fs2.closePath(); var fnM=new T.InstancedMesh(new T.ShapeGeometry(fs2), new T.MeshBasicMaterial({ side:T.DoubleSide }), FN.length), FC=TH.fl;
  FN.forEach(function(p, n){ d.position.set(p[0], p[1], p[2]); d.rotation.set(0, p[3] ? Math.PI/2 : 0, 0); d.updateMatrix(); fnM.setMatrixAt(n, d.matrix); fnM.setColorAt(n, col.setHex(FC[((p[4]+6)%3)])); }); d.rotation.set(0, 0, 0); fnM.frustumCulled=false; g.add(fnM);
  if(TH.tree===1){ var sn=new T.ConeGeometry(0.8, 1.5, 8); sn.translate(0, 5.2, 0); var snM=new T.InstancedMesh(sn, new T.MeshStandardMaterial({ color:0xffffff, roughness:0.9, flatShading:true }), TRI.trees.length); TRI.trees.forEach(function(p, n){ d.position.set(p[0], GY, p[1]); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); snM.setMatrixAt(n, d.matrix); }); snM.frustumCulled=false; g.add(snM); }
  if(TH.night){ var dc=document.createElement("canvas"); dc.width=1024; dc.height=512; var dx2=dc.getContext("2d"), dg=dx2.createLinearGradient(0, 0, 0, 512); dg.addColorStop(0, "#03040e"); dg.addColorStop(0.5, "#0a1030"); dg.addColorStop(0.62, "#2a1a4a"); dg.addColorStop(1, "#06070f"); dx2.fillStyle=dg; dx2.fillRect(0, 0, 1024, 512); for(i=0;i<700;i++){ dx2.fillStyle="rgba(255,255,255,"+(0.3+Math.random()*0.7).toFixed(2)+")"; var sr=Math.random()<0.1 ? 1.6 : 0.8; dx2.fillRect(Math.random()*1024, Math.random()*290, sr, sr); } dx2.fillStyle="#f4f1e0"; dx2.beginPath(); dx2.arc(760, 110, 16, 0, 6.2832); dx2.fill();
    var dt2=new T.CanvasTexture(dc); dt2.encoding=T.sRGBEncoding; var dome=new T.Mesh(new T.SphereGeometry(900, 32, 16), new T.MeshBasicMaterial({ map:dt2, side:T.BackSide, fog:false, depthWrite:false })); dome.position.set(CX+2.5*P, GY, CZ+2.5*P); dome.renderOrder=1; dome.frustumCulled=false; g.add(dome);
    g.traverse(function(o){ if(!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(function(m){ if(m.envMapIntensity!==undefined) m.envMapIntensity=0.1; }); }); }
  TRI.g=g; scene.add(g); }
function triMarks(){ TRI.bea.forEach(function(b, n){ b.visible=(n===TRI.ci-1); }); (TRI.sig||[]).forEach(function(sg){ sg.m.visible=(sg.i===TRI.ci); }); }
function triGo(){ triBuild(); triLook(true); TRI.run=1; TRI.t1=S.t; TRI.ci=1; TRI.tap=9; TRI.wm=0; TRI.wr=0; TRI.ph=0; TRI.amp=0; TRI.stun=1.3; TRI.inv=4; TRI.g.visible=true; triMarks();
  S.x=TRI.CX-5.6; S.z=TRI.CZ+3; S.px=S.x; S.pz=S.z; S.yaw=Math.PI; S.hd=S.yaw; S.v=0; S.roll=0; S.rv=0; S.hgt=0; S.jy=0; S.thr=0; S.steer=0; S.pitch=0; S.u=2; S.fall=0; S.boost=0; S.rear=0; S.tk=0; tThr=0; thrId=null;
  camPos.set(S.x, TRI.GY+3, S.z-8); camLook.set(S.x, TRI.GY+1.2, S.z+6); $("bJump").hidden=true; $("bRear").hidden=true; $("bRun").textContent=TT.btn; $("bRun").hidden=false; document.body.classList.add("intri"); say(TT.go, true, 2.4); ding(988); }
/* ---------- Battle en ville : on se bat à pied dans neuf carrefours fermés par des barrières ---------- */
function cityWall(x, z){ var P=TRI.P, u=((x-TRI.CX)%P+P)%P, w=((z-TRI.CZ)%P+P)%P; if(u>8 && u<P-8 && w>8 && w<P-8) return true; return x<TRI.CX+P-9 || x>TRI.CX+3*P+9 || z<TRI.CZ+P-9 || z>TRI.CZ+3*P+9; }
function cityGo(){ triBuild(); triLook(true); var P=TRI.P, i, k; TRI.run=1; TRI.bt=1; TRI.t1=0; TRI.ci=1; TRI.tap=9; TRI.wm=0; TRI.wr=0; TRI.ph=0; TRI.amp=0; TRI.stun=0; TRI.inv=0; TRI.g.visible=true; TRI.bea.forEach(function(b){ b.visible=false; }); TRI.sig.forEach(function(sg){ sg.m.visible=false; }); TRI.am.visible=false; TRI.ach.visible=false;
  if(!TRI.bar){ TRI.bar=new T.Group(); var cv=document.createElement("canvas"); cv.width=128; cv.height=16; var x=cv.getContext("2d"); for(i=0;i<8;i++){ x.fillStyle=i%2 ? "#f4f4f0" : "#d8262c"; x.fillRect(i*16, 0, 16, 16); } var bt=new T.CanvasTexture(cv); bt.encoding=T.sRGBEncoding; var bm=new T.MeshStandardMaterial({ map:bt, roughness:0.6 }), bg=new T.BoxGeometry(15.4, 0.5, 0.3), pg=new T.BoxGeometry(0.3, 1.3, 0.3);
    for(k=1;k<=3;k++) for(i=0;i<4;i++){ var gb=new T.Group(), r1=new T.Mesh(bg, bm), r2=new T.Mesh(bg, bm), q1=new T.Mesh(pg, bm), q2=new T.Mesh(pg, bm); r1.position.y=1.15; r2.position.y=0.55; q1.position.set(-7.5, 0.65, 0); q2.position.set(7.5, 0.65, 0); gb.add(r1, r2, q1, q2); if(i<2){ gb.position.set(TRI.CX+k*P, TRI.GY, TRI.CZ+(i ? 3*P+9.6 : P-9.6)); } else { gb.position.set(TRI.CX+(i===3 ? 3*P+9.6 : P-9.6), TRI.GY, TRI.CZ+k*P); gb.rotation.y=Math.PI/2; } TRI.bar.add(gb); } TRI.g.add(TRI.bar); }
  TRI.bar.visible=true; S.x=TRI.CX+P; S.z=TRI.CZ+P; S.px=S.x; S.pz=S.z; S.yaw=Math.PI; S.hd=S.yaw; S.steer=0; tThr=0; thrId=null;
  var st=[[3, 3], [1, 3], [3, 1], [2, 3], [3, 2]]; bots.forEach(function(b, n){ if(!b.on) return; b.x=TRI.CX+st[n][0]*P; b.z=TRI.CZ+st[n][1]*P; b.yaw=n%2 ? Math.PI : 0; b.v=0; b.nd=null; b.ph=n; b.pw=n*0.3; b.pr=n*0.3; b.wm=0; b.wr=0; b.fall=0; b.done=0; b.g.children[0].visible=false; });
  $("bJump").hidden=true; $("bRear").hidden=true; $("bRun").textContent=TT.btn; $("bRun").hidden=false; document.body.classList.add("intri"); }
function cityBots(dt){ var P=TRI.P, CX=TRI.CX, CZ=TRI.CZ, i, j; function cl(v){ return Math.max(1, Math.min(3, v)); } function sg(v){ return v>0 ? 1 : -1; }
  for(i=0;i<bots.length;i++){ var b=bots[i]; if(!b.on) continue; if(b.fall>0){ b.fall-=dt; b.v=0; if(b.fall<=0 && b.dead){ b.on=false; b.g.visible=false; } continue; }
    var tx, tz, best=1e9, d; if(b.item>1){ var E=[S].concat(bots.filter(function(o){ return o!==b && o.on && !o.dead; })); for(j=0;j<E.length;j++){ if(E[j]===S && S.lives<=0) continue; d=Math.hypot(E[j].x-b.x, E[j].z-b.z)*(E[j]===S ? 0.55 : 1); if(d<best){ best=d; tx=E[j].x; tz=E[j].z; } } }
    else { for(j=0;j<12 && j<BT.cr.length;j++){ var c=BT.cr[j]; if(c.t>0) continue; d=Math.hypot(c.x-b.x, c.z-b.z)+((i*37+j*11)%25); if(d<best){ best=d; tx=c.x; tz=c.z; } } }
    if(tx===undefined){ tx=S.x; tz=S.z; }
    if(!b.nd || Math.hypot(b.x-b.nd[0], b.z-b.nd[1])<1.4){ var ci=cl(Math.round((b.x-CX)/P)), cj=cl(Math.round((b.z-CZ)/P)), ti=cl(Math.round((tx-CX)/P)), tj=cl(Math.round((tz-CZ)/P)), op=[]; if(ti!==ci) op.push([ci+sg(ti-ci), cj]); if(tj!==cj) op.push([ci, cj+sg(tj-cj)]);
      if(!op.length){ var ox=tx-(CX+ci*P), oz=tz-(CZ+cj*P); if(Math.abs(ox)>Math.abs(oz)) op.push([cl(ci+sg(ox)), cj]); else op.push([ci, cl(cj+sg(oz))]); }
      var pk=op[Math.floor(Math.random()*op.length)]; if(pk[0]===ci && pk[1]===cj) pk=Math.random()<0.5 ? [cl(ci+(ci>1 ? -1 : 1)), cj] : [ci, cl(cj+(cj>1 ? -1 : 1))]; b.nd=[CX+pk[0]*P+((i%3)-1)*1.6, CZ+pk[1]*P+((i%2) ? 1.4 : -1.4)]; }
    var rel=Math.atan2(-(b.nd[0]-b.x), -(b.nd[1]-b.z))-b.yaw; rel=Math.atan2(Math.sin(rel), Math.cos(rel)); b.yaw+=Math.max(-5*dt, Math.min(5*dt, rel));
    var vt=(5.3+(i%3)*0.45)*(b.boost>0 ? 1.35 : 1)*(Math.abs(rel)>0.8 ? 0.35 : 1); b.v+=Math.max(-12*dt, Math.min(7*dt, vt-b.v)); b.x-=Math.sin(b.yaw)*b.v*dt; b.z-=Math.cos(b.yaw)*b.v*dt; b.u=2; b.hgt=0; b.roll=0;
    b.ph+=b.v*dt*2.1; b.pw+=(0.5+0.28*b.v)*dt; b.pr+=(1.18+0.055*b.v)*dt; var a2=Math.max(0, Math.min(1, (b.v-0.12)/0.7)), b2=Math.max(0, Math.min(1, (b.v-2.3)/1.6)); b.wm+=(a2-b.wm)*Math.min(1, dt*9); b.wr+=(b2-b.wr)*Math.min(1, dt*7); } }
function cityBotDraw(b, i){ var dn=b.fall>0 ? Math.min(1, b.fall*2.5) : 0; b.g.position.set(b.x, TRI.GY+triY(b.x, b.z)+dn*0.22, b.z); b.g.rotation.set(-dn*1.45, b.yaw, 0); b.g.children[0].visible=false; b.r.visible=true; b.r.position.set(0, 0, 0); b.r.rotation.set(0, 0, 0); b.r.scale.y=1; b.r.userData.pose(2, 0, 0, time+i, 0, { ph:b.ph||0, a:Math.min(1, b.v/6.5), pw:b.pw||0, pr:b.pr||0, wm:b.wm||0, wr:b.wr||0 }); }
function triTap(){ if(!TRI.run || S.st!=="run" || TRI.stun>0) return; S.v=Math.min(8.2, S.v+1.0); TRI.tap=0; }
function triStepSnd(k){ if(!AU || !sndOn) return; try{ var a=AU.a, n=a.createBufferSource(), f=a.createBiquadFilter(), g=a.createGain(), t=a.currentTime; n.buffer=AU.buf; f.type="lowpass"; f.frequency.setValueAtTime(1500+k*900, t); f.frequency.exponentialRampToValueAtTime(180, t+0.07); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.10+0.16*k, t+0.006); g.gain.exponentialRampToValueAtTime(0.001, t+0.1); n.connect(f); f.connect(g); g.connect(AU.mg); n.start(t, Math.random()*2, 0.12); }catch(e){} }
function triHonk(){ if(!AU || !sndOn) return; try{ var a=AU.a, t=a.currentTime; [392, 494].forEach(function(fq){ var o=a.createOscillator(), g=a.createGain(); o.type="square"; o.frequency.value=fq; g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.07, t+0.02); g.gain.setValueAtTime(0.07, t+0.38); g.gain.exponentialRampToValueAtTime(0.001, t+0.5); o.connect(g); g.connect(AU.mg); o.start(t); o.stop(t+0.52); }); }catch(e){} }
function triSnd(){ if(!AU || !sndOn) return; try{ var a=AU.a, ct=a.currentTime, i, dm=1e9, cv=0; if(!TRI.sn){ var o=a.createOscillator(), o2=a.createOscillator(), f=a.createBiquadFilter(), g=a.createGain(), n=a.createBufferSource(), f2=a.createBiquadFilter(), g2=a.createGain(), g3=a.createGain(), f3=a.createBiquadFilter(), n3=a.createBufferSource();
      o.type="sawtooth"; o2.type="square"; o.frequency.value=70; o2.frequency.value=35; f.type="lowpass"; f.frequency.value=260; g.gain.value=0; o.connect(f); o2.connect(f); f.connect(g); g.connect(AU.mg); o.start(); o2.start();
      n.buffer=AU.buf; n.loop=true; f2.type="bandpass"; f2.frequency.value=1100; f2.Q.value=0.5; g2.gain.value=0; n.connect(f2); f2.connect(g2); g2.connect(AU.mg); n.start();
      n3.buffer=AU.buf; n3.loop=true; f3.type="lowpass"; f3.frequency.value=320; g3.gain.value=0; n3.connect(f3); f3.connect(g3); g3.connect(AU.mg); n3.start(0, 1.3); TRI.sn={ o:o, o2:o2, g:g, g2:g2, g3:g3 }; }
    var on=TRI.run && S.st!=="menu" && S.st!=="replay"; for(i=0;i<TRI.cars.length && on;i++){ var p=TRI.cars[i].m.position, d=Math.hypot(p.x-S.x, p.z-S.z); if(d<dm){ dm=d; cv=TRI.cars[i].v; } }
    var k=on ? Math.max(0, 1-dm/38) : 0; k*=k; TRI.sn.o.frequency.setTargetAtTime(62+cv*5, ct, 0.2); TRI.sn.o2.frequency.setTargetAtTime(31+cv*2.5, ct, 0.2); TRI.sn.g.gain.setTargetAtTime(0.11*k, ct, 0.12); TRI.sn.g2.gain.setTargetAtTime(0.09*k, ct, 0.12); TRI.sn.g3.gain.setTargetAtTime(on ? 0.035 : 0, ct, 0.4); /* rumeur de la ville */
    if(on){ AU.mot.g.gain.setTargetAtTime(0, ct, 0.05); AU.hull.g.gain.setTargetAtTime(0, ct, 0.05); AU.foil.g.gain.setTargetAtTime(0, ct, 0.05); AU.sea.g.gain.setTargetAtTime(0.008, ct, 0.3); AU.wind.g.gain.setTargetAtTime(0.10*Math.min(1, S.v/8)*Math.min(1, S.v/8), ct, 0.2); } }catch(e){} }
function triGait(dt){ var v=S.v, a, b, f0=TRI.wr>0.5 ? Math.floor(TRI.pr*2+0.3) : Math.floor(TRI.pw*2+0.3); if(TRI.fs!==f0){ TRI.fs=f0; if(v>0.5 && S.st==="run") triStepSnd(Math.min(1, v/8)); } TRI.pw=(TRI.pw||0)+(0.5+0.28*v)*dt; TRI.pr=(TRI.pr||0)+(1.18+0.055*v)*dt; a=Math.max(0, Math.min(1, (v-0.12)/0.7)); b=Math.max(0, Math.min(1, (v-2.3)/1.6)); a=a*a*(3-2*a); b=b*b*(3-2*b); TRI.wm=(TRI.wm||0)+(a-(TRI.wm||0))*Math.min(1, dt*9); TRI.wr=(TRI.wr||0)+(b-(TRI.wr||0))*Math.min(1, dt*7); }
function triHud(){ var P=TRI.P, c=TRI.pts[TRI.ci], dd=c ? Math.hypot(S.x-(TRI.CX+c[0]*P), S.z-(TRI.CZ+c[1]*P)) : 0, i; for(i=TRI.ci;i<TRI.pts.length-1;i++) dd+=Math.hypot(TRI.pts[i+1][0]-TRI.pts[i][0], TRI.pts[i+1][1]-TRI.pts[i][1])*P; return "🏃 "+Math.round(dd)+" m"; }
function triStep(dt){ var P=TRI.P, i, st;
  if(S.st!=="run"){ S.v=Math.max(0, S.v-9*dt); TRI.ph+=S.v*dt*2.1; TRI.amp+=(Math.min(1, S.v/6.5)-TRI.amp)*Math.min(1, dt*6); triGait(dt); return; }
  S.t+=dt; if(TRI.inv>0) TRI.inv-=dt; if(TRI.stun>0){ TRI.stun-=dt; S.v=0; } if(TRI.bt){ cityBots(dt); battleStep(dt); if(S.boost>0 && !(TRI.stun>0)) S.v=Math.max(S.v, 10.5); }
  st=(keys.ArrowLeft||keys.KeyA ? 1 : 0)-(keys.ArrowRight||keys.KeyD ? 1 : 0); if(st===0) st=-(stId!=null ? tSteer : (S.tilt && S.tiltOk ? S.tv : 0));
  S.steer+=(st-S.steer)*Math.min(1, dt*10); S.yaw+=S.steer*2.3*dt; S.hd=S.yaw; TRI.tap=(TRI.tap||0)+dt; if(jId!=null && jUp>0.15 && !(TRI.stun>0)){ S.v=Math.min(8.2*Math.min(1, jUp*1.15), S.v+14*dt); TRI.tap=0; } if(jId!=null && jDn>0.2) TRI.tap=9; S.v=Math.max(0, S.v-(TRI.tap>0.42 ? 11 : 0.7+0.33*S.v)*dt); /* plus d'appui : elle s'arrête tout de suite */
  S.px=S.x; S.pz=S.z; S.x-=Math.sin(S.yaw)*S.v*dt; S.z-=Math.cos(S.yaw)*S.v*dt;
  /* immeubles : on ne traverse pas les murs */
  var m=7.7, u=((S.x-TRI.CX)%P+P)%P, w=((S.z-TRI.CZ)%P+P)%P; if(u>m && u<P-m && w>m && w<P-m){ var du=Math.min(u-m, P-m-u), dw=Math.min(w-m, P-m-w); if(du<dw) S.x+=(u-m<P-m-u ? -(u-m) : P-m-u); else S.z+=(w-m<P-m-w ? -(w-m) : P-m-w); S.v*=Math.max(0, 1-dt*5); }
  S.x=Math.max(TRI.CX-7, Math.min(TRI.CX+5*P+7, S.x)); S.z=Math.max(TRI.CZ-7, Math.min(TRI.CZ+5*P+7, S.z)); if(TRI.bt){ var qx=Math.max(TRI.CX+P-8.6, Math.min(TRI.CX+3*P+8.6, S.x)), qz=Math.max(TRI.CZ+P-8.6, Math.min(TRI.CZ+3*P+8.6, S.z)); if(qx!==S.x || qz!==S.z){ S.x=qx; S.z=qz; if(!(S.limT>0)){ S.limT=2.5; say(AT.lim, true, 0.9); beep(300, 0.1); } } }
  for(i=0;i<TRI.trees.length;i++){ var tr=TRI.trees[i], tx=S.x-tr[0], tz=S.z-tr[1]; if(Math.abs(tx)<0.6 && Math.abs(tz)<0.6){ var td=Math.hypot(tx, tz)||0.01; if(td<0.6){ S.x=tr[0]+tx/td*0.6; S.z=tr[1]+tz/td*0.6; S.x+=(tx>=0 ? 1 : -1)*dt*1.2; S.v*=Math.max(0, 1-dt*1.5); } } }
  for(i=0;i<TRI.cars.length;i++){ var c=TRI.cars[i], cx, cz; c.t+=c.v*dt*c.dir; if(c.t>350) c.t-=350; if(c.t<0) c.t+=350; if(c.ax===0){ cx=TRI.CX+c.k*P-c.dir*2.2; cz=TRI.CZ-50+c.t; } else { cx=TRI.CX-50+c.t; cz=TRI.CZ+c.k*P+c.dir*2.2; } c.m.position.set(cx, TRI.GY, cz);
    var ca=Math.abs(c.ax===0 ? S.x-cx : S.z-cz), cl=Math.abs(c.ax===0 ? S.z-cz : S.x-cx); if(ca<1.35 && cl<2.7 && !(TRI.inv>0)){ TRI.stun=0.9; TRI.inv=2.4; S.v=0; say(TT.car, true, 1.3); triHonk(); } }
  if(TRI.bt){ arenaRules(dt); if(S.st!=="run") return; } else { var cp=TRI.pts[TRI.ci]; if(Math.hypot(S.x-(TRI.CX+cp[0]*P), S.z-(TRI.CZ+cp[1]*P))<6.5){ TRI.ci++; if(TRI.ci>=TRI.pts.length){ triEnd(); return; } ding(1175); triMarks(); } }
  TRI.ph+=S.v*dt*2.1; TRI.amp+=(Math.min(1, S.v/6.5)-TRI.amp)*Math.min(1, dt*8); triGait(dt); }
function triY(x, z){ var P=TRI.P, u=((x-TRI.CX)%P+P)%P, w=((z-TRI.CZ)%P+P)%P; return (u>4.5 && u<P-4.5 && w>4.5 && w<P-4.5) ? 0.14 : 0; }
/* les vrais arbres 3D ne sont posés que sur les plus proches du joueur ; les autres gardent la forme légère */
/* feuillage plein : plusieurs boules bosselées fondues ensemble, ombrées du bas vers le haut */
function triBlob(){ var B=[[0,4.0,0,1.45],[0.95,3.7,0.3,1.05],[-0.85,3.75,0.5,1.0],[0.2,3.65,-0.95,1.05],[-0.4,4.75,-0.2,1.0],[0.5,4.6,0.55,0.9],[-0.6,3.5,-0.7,0.9]], P=[], N=[], C=[], U=[];
  B.forEach(function(b, bi){ var ic=new T.IcosahedronGeometry(1, 2).attributes.position, i, x, y, z, k, l; for(i=0; i<ic.count; i++){ x=ic.getX(i); y=ic.getY(i); z=ic.getZ(i); k=b[3]*(1+0.13*Math.sin(x*7.1+bi*2.3)*Math.cos(y*6.3+bi)+0.1*Math.sin(z*9.2+x*4.1+bi*1.7)); P.push(b[0]+x*k, b[1]+y*k*0.9, b[2]+z*k); N.push(x, y, z); l=0.5+0.42*(b[1]+y*k-2.6)/3.2+0.12*Math.sin(x*13+z*11+bi)*Math.cos(y*12); l=Math.max(0.3, Math.min(1.05, l)); C.push(l*0.6, l*0.7, l*0.36); U.push(Math.atan2(z, x)/6.2832*3+bi*0.37, y*1.4+bi*0.21); } });
  var g=new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); return g; }
/* texture de feuilles dessinée par nous : petites touches claires et sombres */
function triLeafTex(){ if(TRI.lt) return TRI.lt; var c=document.createElement("canvas"), x=c.getContext("2d"), i, a; c.width=c.height=256; x.fillStyle="#9db077"; x.fillRect(0, 0, 256, 256);
  for(i=0; i<2600; i++){ a=Math.random(); x.fillStyle=a<0.4 ? "rgba(38,62,26,"+(0.35+Math.random()*0.4)+")" : a<0.8 ? "rgba(150,186,92,"+(0.4+Math.random()*0.4)+")" : "rgba(226,238,160,"+(0.3+Math.random()*0.35)+")"; x.beginPath(); x.ellipse(Math.random()*256, Math.random()*256, 2+Math.random()*4, 1+Math.random()*2.2, Math.random()*3.14, 0, 6.3); x.fill(); }
  var t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.encoding=T.sRGBEncoding; t.anisotropy=4; TRI.lt=t; return t; }
function triTrees(){ var rt=TRI.rt; if(!rt || time-rt.t<0.4) return; rt.t=time; var L=TRI.trees, o=rt.o, i, p, sc; for(i=0; i<L.length; i++){ p=L[i]; p[4]=(p[0]-S.x)*(p[0]-S.x)+(p[1]-S.z)*(p[1]-S.z); } rt.ord.sort(function(a, b){ return L[a][4]-L[b][4]; });
  for(i=0; i<L.length; i++){ var n=rt.ord[i], near=i<rt.n; p=L[n]; sc=near ? 0.0001 : p[2]; o.position.set(p[0], TRI.GY, p[1]); o.rotation.set(0, p[3], 0); o.scale.set(sc, sc, sc); o.updateMatrix(); rt.tm.setMatrixAt(n, o.matrix); if(near){ sc=p[2]*rt.k; o.position.y=TRI.GY-rt.y0*sc; o.scale.set(sc, sc, sc); o.updateMatrix(); rt.im.setMatrixAt(i, o.matrix); } }
  rt.tm.instanceMatrix.needsUpdate=true; rt.im.instanceMatrix.needsUpdate=true; }
function triDraw(){ triTrees(); TRI.sy=(TRI.sy||0)+(triY(S.x, S.z)-(TRI.sy||0))*0.3; if(TRI.at) TRI.at.offset.y=-((time*0.9)%1); (TRI.sig||[]).forEach(function(sg){ if(sg.m.visible) sg.m.position.copy(sg.b).addScaledVector(sg.d, Math.sin(time*4.5)*0.7); }); rig.position.set(S.x, TRI.GY+TRI.sy, S.z); rig.rotation.set(0, S.yaw, 0); rider.visible=true; rider.position.set(0, 0, 0); rider.rotation.set(0, 0, 0); rider.scale.y=rider.scale.x; rider.userData.pose(2, 0, 0, time, 0, { ph:TRI.ph, a:TRI.amp, pw:TRI.pw||0, pr:TRI.pr||0, wm:TRI.wm||0, wr:TRI.wr||0 }); }
function triEnd(){ S.st="end"; var t=S.t, key="tri_"+SP.id+"_"+CFG.c, rec=+lget(key)||0, nr=!rec || t<rec, gain=40; if(nr){ rec=Math.round(t*100)/100; lset(key, rec); }
  $("eTitle").textContent=nr ? "🏆 "+TX.rec : TT.end; $("eTime").textContent=fmt(t); $("eMed").textContent=""; $("eBest").textContent=TT.rec+fmt(rec); $("eDuel").textContent=""; $("bDuel").hidden=true; $("bAgain").textContent=TX.again; S.cNext="";
  $("eRank").innerHTML=tableHtml([{ n:"🌊 "+TT.foil, t:TRI.t1, me:0 }, { n:"🏃 "+TT.runL, t:t-TRI.t1, me:0 }], function(r){ return fmt(r.t); }); COINS+=gain; try{ localStorage.setItem("lf.jeu.coins", COINS); }catch(e){} $("eCoin").textContent="+"+gain+" "+GT.cr+"  ·  "+COINS+" "+GT.cr; $("bRun").hidden=true; $("pEnd").hidden=false; ding(784); campEnd(1); }
function triSetup(){ triLook(false); TRI.run=0; TRI.bt=0; TRI.stun=0; if(TRI.bar) TRI.bar.visible=false; if(TRI.am){ TRI.am.visible=true; TRI.ach.visible=true; } if(TRI.g) TRI.g.visible=false; if(typeof board!=="undefined" && board) board.visible=true; $("bRun").hidden=true; document.body.classList.remove("intri"); }
$("bRun").addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); triTap(); });

addEventListener("keydown", function(e){ if(TRI.run && !e.repeat && (e.code==="Space" || e.code==="ArrowUp" || e.code==="KeyW")) triTap(); });
window.__lfTri=TRI;
function waveSetup(){ WV.act=0; WV.n=0; WV.sc=0; WV.ws=0; WV.rows=[]; WV.gap=4; WV.tp=0; S.wvOn=0; S.wvM=0; S.wvTip=0; S.wvTip2=0; S.tbK=0; S.tbS=0; S.tbT=0; if(WV.m) WV.m.visible=false; if(waveOn() || freeOn()){ gates.forEach(function(G){ if(G.m) G.m.forEach(function(m){ m.visible=false; }); }); CUR.forEach(function(c){ c.m.visible=false; }); } document.body.classList.toggle("inwv", waveOn()); }
function arenaSetup(){ var on=arenaOn(), i; arG.visible=on && !cityOn(); document.body.classList.toggle("inar", on); gates.forEach(function(G){ if(G.m) G.m.forEach(function(m){ m.visible=!on; }); }); CUR.forEach(function(c){ c.m.visible=!on; });
  BT.cr.forEach(function(c, k){ if(c.rx===undefined){ c.rx=c.x; c.rz=c.z; } if(!on){ c.x=c.rx; c.z=c.rz; return; } if(cityOn()){ if(k>=12){ c.t=1e9; return; } var hz=k<6, ci2=hz ? 1+(k%2) : 1+(k%3), cj2=hz ? 1+Math.floor(k/2) : 1+Math.floor((k-6)/3); c.x=TRI.CX+(ci2+(hz ? 0.5 : 0))*TRI.P+(hz ? 0 : (k%2 ? 3 : -3)); c.z=TRI.CZ+(cj2+(hz ? 0 : 0.5))*TRI.P+(hz ? (k%2 ? 3 : -3) : 0); return; }
    if(k>=18){ c.t=1e9; return; } var a=k*2.4, r=AR.R*(0.2+0.7*((k*0.618)%1)), x=AR.x+Math.cos(a)*r, z=AR.z+Math.sin(a)*r, n=0; while(!arFree(x, z) && n++<8){ a+=0.4; x=AR.x+Math.cos(a)*r; z=AR.z+Math.sin(a)*r; } c.x=x; c.z=z; });
  if(!on) return; S.lives=3; S.arEnd=0; var n=nBots()+1; function put(e, k){ var a=k/n*6.2832+1.57, r=AR.R*0.72; e.x=AR.x+Math.cos(a)*r; e.z=AR.z+Math.sin(a)*r; e.yaw=Math.atan2(-(AR.x-e.x), -(AR.z-e.z)); }
  put(S, 0); S.px=S.x; S.pz=S.z; S.hd=S.yaw; bots.forEach(function(b, k){ if(!b.on) return; put(b, k+1); b.lives=bossOn() ? 8 : 3; b.dead=0; b.wp=null; b.g.visible=true; b.bt=0; b.ink=0; bossLook(b, bossOn()); }); }
/* Cricri, le boss : plus grand, couronné, huit vies, et il sort un objet toutes les deux secondes */
function bossLook(b, on){ b.g.scale.setScalar(on ? 1.85 : 1); if(on && !b.crown){ var cr=new T.Group(), gm=new T.MeshStandardMaterial({ color:0xffcf3a, emissive:0xb07a00, emissiveIntensity:0.9, metalness:0.7, roughness:0.3 }), rg=new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.1, 16, 1, true), gm), k; gm.side=T.DoubleSide; cr.add(rg); for(k=0;k<6;k++){ var sp=new T.Mesh(new T.ConeGeometry(0.055, 0.2, 6), gm); sp.position.set(Math.cos(k/6*6.2832)*0.2, 0.14, Math.sin(k/6*6.2832)*0.2); cr.add(sp); } b.crown=cr; b.g.add(cr); }
  if(b.crown) b.crown.visible=!!on; var mm=b.r && b.r.userData.mats; if(mm){ if(on){ if(!b.col0) b.col0=mm.ve.color.getHex(); mm.ve.color.setHex(0xc81e2c); } else if(b.col0){ mm.ve.color.setHex(b.col0); } } }
function arTurn(e, nx, nz, k, me){ var fx=-Math.sin(e.yaw), fz=-Math.cos(e.yaw), dn=fx*nx+fz*nz; if(dn>=0) return; fx-=k*dn*nx; fz-=k*dn*nz; e.yaw=Math.atan2(-fx, -fz); if(me){ S.hd=S.yaw; S.rv=0; } }
function arBlock(e, me){ var d=Math.hypot(e.x-AR.x, e.z-AR.z), j; if(d>AR.R){ var nx=(AR.x-e.x)/d, nz=(AR.z-e.z)/d; e.x=AR.x-nx*AR.R; e.z=AR.z-nz*AR.R; arTurn(e, nx, nz, 2, me); if(me && !(S.limT>0)){ S.limT=2.5; say(AT.lim, true, 0.9); beep(300, 0.1); } }
  for(j=0;j<OBS.length;j++){ var o=OBS[j], dx=e.x-o.x, dz=e.z-o.z, q=Math.hypot(dx, dz), rr=o.r+0.7; if(q<rr && q>0.001){ e.x=o.x+dx/q*rr; e.z=o.z+dz/q*rr; arTurn(e, dx/q, dz/q, 1.5, me); if(e.v>6){ e.v*=0.9; if(me && !(S.rkT>0)){ S.rkT=1.2; say(AT.rock, true, 0.8); beep(120, 0.2); splash(e.x, 0.3, e.z, 0, 0, 40, 4); } } } } }
function arenaHud(){ var n=1; bots.forEach(function(b){ if(b.on && !b.dead) n++; }); var left=Math.max(0, 180-S.t), m=Math.floor(left/60), sc=Math.floor(left-m*60); return "❤".repeat(Math.max(0, S.lives))+"♡".repeat(Math.max(0, 3-S.lives))+"  ·  "+(bossOn() ? "👑 Cricri "+"❤".repeat(Math.max(0, bots[0].lives)) : n+" "+AT.left)+"  ·  "+m+":"+(sc<10 ? "0" : "")+sc+(S.shield ? "  🛡" : ""); }
function arenaRules(dt){ S.limT=Math.max(0, (S.limT||0)-dt); S.rkT=Math.max(0, (S.rkT||0)-dt); if(!cityOn()) arBlock(S, true); var alive=0; bots.forEach(function(b){ if(b.on && !b.dead) alive++; });
  var over=S.lives<=0 ? "out" : alive===0 ? "win" : S.t>=180 ? "time" : ""; if(!over){ S.arEnd=0; return; } S.arEnd+=dt; if(S.arEnd<1.6) return;
  var rows=[{ n:CT.you, me:1, l:S.lives }]; bots.forEach(function(b){ if(b.on || b.dead) rows.push({ n:botName(b), l:Math.max(0, b.lives) }); }); rows.sort(function(a, b){ return b.l-a.l; }); var win=rows[0].me && S.lives>0, gain=win ? (bossOn() ? 300 : 150) : 30;
  S.st="end"; $("bRun").hidden=true; $("eTitle").textContent=win ? "🏆 "+AT.win : over==="time" ? AT.time : AT.out; $("eTime").textContent=fmt(S.t); $("eMed").textContent=""; $("eBest").textContent=""; $("eDuel").textContent=""; $("bDuel").hidden=true; $("bAgain").textContent=TX.again; S.cNext="";
  $("eRank").innerHTML=tableHtml(rows, function(r){ return r.l>0 ? "❤".repeat(r.l) : "✕"; }); COINS+=gain; try{ localStorage.setItem("lf.jeu.coins", COINS); }catch(e){} $("eCoin").textContent="+"+gain+" "+GT.cr+"  ·  "+COINS+" "+GT.cr; $("pEnd").hidden=false; if(win) ding(1175); campEnd(win ? 1 : 9); }
function arenaBots(dt){ for(var i=0;i<bots.length;i++){ var b=bots[i]; if(!b.on) continue; if(b.fall>0){ b.fall-=dt; b.v=Math.max(0, b.v-b.v*3*dt); b.u=0; b.hgt+=(0-b.hgt)*Math.min(1, dt*5); if(b.fall<=0 && b.dead){ b.on=false; b.g.visible=false; } continue; }
    var tx, tz, j, best=1e9; if(b.item>1){ var E=[S].concat(bots.filter(function(o){ return o!==b && o.on && !o.dead; })); for(j=0;j<E.length;j++){ if(E[j]===S && S.lives<=0) continue; var d=Math.hypot(E[j].x-b.x, E[j].z-b.z)*(E[j]===S ? 0.55 : 1); if(d<best){ best=d; tx=E[j].x; tz=E[j].z; } } }
    else { for(j=0;j<BT.cr.length;j++){ var c=BT.cr[j]; if(c.t>0) continue; var d2=Math.hypot(c.x-b.x, c.z-b.z)+((i*37+j*11)%20); if(d2<best){ best=d2; tx=c.x; tz=c.z; } } }
    if(tx===undefined){ if(!b.wp || Math.hypot(b.wp[0]-b.x, b.wp[1]-b.z)<6){ var wa=hash(S.t+i, i*3.3)*6.2832, wr=AR.R*0.7*hash(i*1.3, S.t); b.wp=[AR.x+Math.cos(wa)*wr, AR.z+Math.sin(wa)*wr]; } tx=b.wp[0]; tz=b.wp[1]; }
    if(Math.hypot(b.x-AR.x, b.z-AR.z)>AR.R-10){ tx=AR.x; tz=AR.z; }
    var rel=Math.atan2(-(tx-b.x), -(tz-b.z))-b.yaw; rel=Math.atan2(Math.sin(rel), Math.cos(rel));
    for(j=0;j<OBS.length;j++){ var o=OBS[j], ox=o.x-b.x, oz=o.z-b.z, od=Math.hypot(ox, oz); if(od<o.r+9){ var oa=Math.atan2(-ox, -oz)-b.yaw; oa=Math.atan2(Math.sin(oa), Math.cos(oa)); if(Math.abs(oa)<0.7) rel=(oa>0 ? -1 : 1)*1.1; } } /* contourner les rochers */
    var kmh=b.v*3.6, ut=Math.max(0, Math.min(1, (kmh-10)/6))*2; b.u+=Math.max(-2.2*dt, Math.min(1.25*dt, ut-b.u)); var l=Math.max(0, Math.min(1, (b.v-4.4)/1.6))*Math.max(0, Math.min(1, (b.u-1.5)*2.5));
    var vt=b.vt*0.72*(b.boost>0 ? 1.25 : 1)*(1-0.35*Math.min(1, Math.abs(rel))); if(b.v<vt) b.v+=2.5*dt; else b.v-=3.2*dt;
    var my=b.v>4 ? 9.81*Math.tan(0.6)/b.v*0.82 : 0.75, yr=Math.max(-my, Math.min(my, rel*2.2)); b.yaw+=yr*dt; b.roll+=(Math.atan(yr*b.v/8.04)*l-b.roll)*Math.min(1, dt*5); b.hgt+=(0.6*l-b.hgt)*Math.min(1, dt*2);
    b.x-=Math.sin(b.yaw)*b.v*dt; b.z-=Math.cos(b.yaw)*b.v*dt; arBlock(b, false); } }
function botsReset(){ var n=nBots(), sd=CHAMP ? CHAMP.round*13+5 : Math.floor(Math.random()*997); bots.forEach(function(b, i){ b.on=i<n; b.g.visible=b.on; var ln=(i%2 ? 1 : -1)*3.5*(1+Math.floor(i/2)); b.x=15+(i>1 ? 2.5 : 0); b.z=231+ln; if(portRace()){ var PG=gates[0], bk=15+(i>1 ? 2.5 : 0); b.x=PG.x-PG.dx*bk-PG.dz*ln; b.z=PG.z-PG.dz*bk+PG.dx*ln; } b.off=Math.max(-6, Math.min(6, ln*0.6));
    b.sk=0.74+0.10*hash(sd+1.7, i*7.3+0.9); b.vt=b.br.v/3.6*0.94*b.sk; b.yaw=portRace() ? Math.atan2(-gates[0].dx, -gates[0].dz) : Math.PI/2; b.v=0; b.gi=1; b.done=0; b.t=0; b.u=0; b.hgt=0; b.roll=0; b.fall=0; }); }
function prog(gi, x, z){ if(gi>=gates.length) return 1e9; var G=gates[gi]; return gi*10000-Math.hypot(G.x-x, G.z-z); }
function myPos(){ var p=prog(S.gi, S.x, S.z), r=1; bots.forEach(function(b){ if(b.on && (b.done || prog(b.gi, b.x, b.z)>p)) r++; }); return r; }
function botsStep(dt){ if(MP.on){ netBots(dt); return; } if(S.st!=="run") return; if(arenaOn()){ arenaBots(dt); return; } for(var i=0;i<bots.length;i++){ var b=bots[i]; if(!b.on || b.done) continue; if(b.fall>0){ b.fall-=dt; b.v=Math.max(0, b.v-b.v*3*dt); b.u=0; b.hgt+=(0-b.hgt)*Math.min(1, dt*5); continue; }
    var G=gates[b.gi], nx=(G.ax-G.x)/GW, nz=(G.az-G.z)/GW, tx=G.x+nx*b.off+G.dx*4, tz=G.z+nz*b.off+G.dz*4, rel=Math.atan2(-(tx-b.x), -(tz-b.z))-b.yaw; rel=Math.atan2(Math.sin(rel), Math.cos(rel));
    var kmh=b.v*3.6, ut=Math.max(0, Math.min(1, (kmh-10)/6))*2; b.u+=Math.max(-2.2*dt, Math.min(1.25*dt, ut-b.u)); var l=Math.max(0, Math.min(1, (b.v-4.4)/1.6))*Math.max(0, Math.min(1, (b.u-1.5)*2.5));
    var vt=b.vt*(b.boost>0 ? 1.2 : 1)*(1-0.40*Math.min(1, Math.abs(rel)/1.0)); if(b.v<vt) b.v+=2.5*dt*Math.max(0.05, 1-b.v/(b.vt*1.2)); else b.v-=3.2*dt;
    var my=b.v>4 ? 9.81*Math.tan(0.6)/b.v*0.82 : 0.75, yr=Math.max(-my, Math.min(my, rel*2.2)); b.yaw+=yr*dt; b.roll+=(Math.atan(yr*b.v/8.04)*l-b.roll)*Math.min(1, dt*5); b.hgt+=(0.6*l-b.hgt)*Math.min(1, dt*2);
    b.x-=Math.sin(b.yaw)*b.v*dt; b.z-=Math.cos(b.yaw)*b.v*dt; if((b.x-G.x)*G.dx+(b.z-G.z)*G.dz>=0){ b.gi++; if(b.gi>=gates.length){ b.done=1; b.t=S.t; } } } }
/* contacts : on se pousse, on perd de la vitesse ; un choc violent fait tomber */
function bump(dt){ if(S.st!=="run") return; var E=[{ me:1, x:S.x, z:S.z, v:S.v, yaw:S.yaw, f:S.fall>0 }], i, j; bots.forEach(function(b){ if(b.on && !b.done) E.push(b); }); S.bumpT=Math.max(0, (S.bumpT||0)-dt);
  for(i=0;i<E.length;i++) for(j=i+1;j<E.length;j++){ var a=E[i], b=E[j]; if((a.me ? a.f : a.fall>0) || b.fall>0) continue; var dx=b.x-a.x, dz=b.z-a.z, d=Math.hypot(dx, dz); if(d>=1.7 || d<0.001) continue; var fx=-Math.sin(a.yaw), fz=-Math.cos(a.yaw); if(Math.abs(dx*fx+dz*fz)>1.5 || Math.abs(dx*fz-dz*fx)>0.62) continue;
      var nx=dx/d, nz=dz/d, ov=Math.max(0.02, Math.min(0.1, (1.62-d)/2)), va=-(Math.sin(a.yaw)*nx+Math.cos(a.yaw)*nz)*a.v, vb=-(Math.sin(b.yaw)*nx+Math.cos(b.yaw)*nz)*b.v, cl=va-vb; /* vitesse de rapprochement */
      a.x-=nx*ov; a.z-=nz*ov; b.x+=nx*ov; b.z+=nz*ov; if(cl>1.5){ a.v*=0.95; b.v*=0.95; b.yaw+=(Math.random()-0.5)*0.12; }
      if(a.me){ S.x=a.x; S.z=a.z; S.v=a.v; if(cl>1.5 && !S.bumpT){ S.bumpT=0.6; beep(110, 0.18); splash((a.x+b.x)/2, 0.3, (a.z+b.z)/2, 0, 0, 30, 3.5); S.rv+=(Math.random()-0.5)*1.6; }
        if(cl>7){ b.fall=2.6; splash(b.x, 0.3, b.z, 0, 0, 120, 5); hitMe(); } }
      else if(cl>7){ a.fall=2.6; b.fall=2.6; } } }
function botsDraw(){ for(var i=0;i<bots.length;i++){ var b=bots[i]; if(!b.on) continue; if(TRI.bt){ cityBotDraw(b, i); continue; } b.g.position.set(b.x, waveH(b.x, b.z, time)*0.2+0.05+b.hgt, b.z); b.g.rotation.set(0, b.yaw, b.roll); b.r.visible=!(b.fall>1.2); if(b.fall>0){ var ft=Math.min(1, b.fall*2.4); b.g.rotation.x=ft*1.35; b.g.rotation.z+=ft*0.9; b.g.position.y-=ft*0.55; } /* on voit l'adversaire basculer et tomber à l'eau */ b.r.userData.pose(b.u, b.roll, Math.min(1, b.v/14)*0.55+Math.abs(b.roll)*0.9, time+i*1.7, (b.v-6.5)/3.2); } }
function raceTable(){ var rows=[{ n:CT.you, t:S.t, me:1, k:0 }]; bots.forEach(function(b, i){ if(b.on) rows.push({ n:(MP.on && b.nn) || b.br.n, t:b.done ? b.t : null, p:prog(b.gi, b.x, b.z), k:i+1 }); });
  rows.sort(function(a, b){ if(a.t!=null && b.t!=null) return a.t-b.t; if(a.t!=null) return -1; if(b.t!=null) return 1; return b.p-a.p; }); return rows; }
function tableHtml(rows, f){ return rows.map(function(r, i){ return '<div style="display:flex;justify-content:space-between;gap:10px;padding:3px 8px;border-radius:8px;'+(r.me ? 'background:rgba(53,224,208,.22);font-weight:800' : '')+'"><span>'+(i+1)+'. '+r.n+'</span><span>'+f(r, i)+'</span></div>'; }).join(""); }
/* ---------- mode battle : caisses à ramasser, turbo, vague à lancer, bouclier (objets et règles de notre invention) ---------- */
var BT={ cr:[], pr:[] }, crMat=new T.MeshStandardMaterial({ color:0x35e0d0, emissive:0x1aa59a, emissiveIntensity:1.5, roughness:0.3, flatShading:true }), prMat=new T.MeshStandardMaterial({ color:0xff7a1a, emissive:0xc23c08, emissiveIntensity:0.9, roughness:0.45 }), hmMat=new T.MeshStandardMaterial({ color:0xff2d55, emissive:0xff2d55, emissiveIntensity:1.6, roughness:0.35 }), prGeo=new T.LatheGeometry([[0,-0.55],[0.42,-0.42],[0.56,-0.05],[0.5,0.2],[0.24,0.5],[0.13,0.95],[0,1]].map(function(p){ return new T.Vector2(p[0], p[1]); }), 14); /* les projectiles sont des bouées qu'on lance */
var BEAMG=new T.CylinderGeometry(0.5, 0.9, 12, 10, 1, true), BEAMM=new T.MeshBasicMaterial({ color:0xffe27a, transparent:true, opacity:0.3, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide }), SHG=new T.SphereGeometry(1.45, 22, 14), SHM=new T.MeshBasicMaterial({ color:0x6ffff0, transparent:true, opacity:0.26, depthWrite:false, blending:T.AdditiveBlending }), shMe=new T.Mesh(SHG, SHM); shMe.visible=false; shMe.renderOrder=5; scene.add(shMe);
var ICO=["⚡", "🟠", "🛡", "🟠🟠🟠", "💥", "🎯", "🐙", "⭐", "🌟", "🦈", "🚀", "💫"], stGeo=(function(){ var sh=new T.Shape(), i; for(i=0;i<10;i++){ var a=i/10*6.2832, r=i%2 ? 0.5 : 1.25; if(i) sh.lineTo(Math.sin(a)*r, Math.cos(a)*r); else sh.moveTo(Math.sin(a)*r, Math.cos(a)*r); } sh.closePath(); var g=new T.ExtrudeGeometry(sh, { depth:0.3, bevelEnabled:true, bevelSize:0.12, bevelThickness:0.12, bevelSegments:2 }); g.translate(0, 0, -0.15); g.rotateX(Math.PI/2); return g; })(), stMat=new T.MeshStandardMaterial({ color:0xff6f8f, emissive:0xd8345a, emissiveIntensity:1.1, roughness:0.45 }), trMat=new T.MeshStandardMaterial({ color:0xff8a3c, emissive:0xd0481a, emissiveIntensity:1.2, roughness:0.4 });
(function(){ var cv=document.createElement("canvas"); cv.width=cv.height=64; var x=cv.getContext("2d"); cv.width=cv.height=256; var gr=x.createLinearGradient(0, 0, 0, 256), i2, a2; gr.addColorStop(0, "#5fd0ff"); gr.addColorStop(0.5, "#1f8ff0"); gr.addColorStop(1, "#0b55c4"); x.fillStyle=gr; x.fillRect(0, 0, 256, 256);
  x.strokeStyle="rgba(190,240,255,.55)"; x.lineWidth=5; for(i2=0;i2<4;i2++){ x.beginPath(); for(a2=0;a2<=256;a2+=8){ var wy=40+i2*26+Math.sin(a2/22+i2*1.7)*9; if(a2) x.lineTo(a2, wy); else x.moveTo(a2, wy); } x.stroke(); }
  x.fillStyle="rgba(150,225,255,.6)"; x.beginPath(); x.moveTo(0, 200); for(a2=0;a2<=256;a2+=8) x.lineTo(a2, 196+Math.sin(a2/18)*14); x.lineTo(256, 256); x.lineTo(0, 256); x.fill();
  function star(cx, cy, R, rot){ x.beginPath(); for(var q=0;q<10;q++){ var an=rot+q/10*6.2832, rr=q%2 ? R*0.46 : R; x.lineTo(cx+Math.sin(an)*rr, cy-Math.cos(an)*rr); } x.closePath(); x.fillStyle="#ff8a1f"; x.fill(); x.lineWidth=5; x.strokeStyle="#c9550a"; x.lineJoin="round"; x.stroke(); x.fillStyle="#ffd08a"; for(q=0;q<5;q++){ an=rot+q/5*6.2832; for(var w=1;w<4;w++){ x.beginPath(); x.arc(cx+Math.sin(an)*R*w*0.22, cy-Math.cos(an)*R*w*0.22, R*0.045, 0, 6.3); x.fill(); } } }
  star(128, 122, 74, 0.2); x.fillStyle="#ffd9b8"; [[44, 60], [206, 214]].forEach(function(sp){ x.beginPath(); x.arc(sp[0], sp[1], 24, 3.1416, 6.2832); x.lineTo(sp[0], sp[1]+14); x.closePath(); x.fill(); x.strokeStyle="#d79a70"; x.lineWidth=2; for(var q=-2;q<=2;q++){ x.beginPath(); x.moveTo(sp[0], sp[1]+12); x.lineTo(sp[0]+q*10, sp[1]-20+Math.abs(q)*5); x.stroke(); } });
  [[212, 50, 13], [36, 150, 9], [60, 224, 11], [226, 132, 7], [150, 30, 6]].forEach(function(bb){ x.beginPath(); x.arc(bb[0], bb[1], bb[2], 0, 6.3); x.fillStyle="rgba(210,245,255,.35)"; x.fill(); x.lineWidth=2.5; x.strokeStyle="rgba(235,252,255,.95)"; x.stroke(); });
  x.strokeStyle="rgba(225,250,255,.95)"; x.lineWidth=10; x.strokeRect(5, 5, 246, 246);
  var tx=new T.CanvasTexture(cv); tx.encoding=T.sRGBEncoding; crMat.map=tx; crMat.emissiveMap=tx; crMat.color.set(0xffffff); crMat.emissive.set(0xffffff); crMat.emissiveIntensity=0.75; crMat.flatShading=false; crMat.transparent=true; crMat.opacity=0.93; crMat.roughness=0.12;
  var cg=new T.BoxGeometry(1.25, 1.25, 1.25); for(var i=1;i<gates.length-1;i++){ var A=gates[i], B=gates[i+1], nx=(A.ax-A.x)/GW, nz=(A.az-A.z)/GW; for(var k=-1;k<=1;k++){ var m=new T.Mesh(cg, crMat); m.scale.setScalar(1.55); m.visible=false; scene.add(m); var bm=new T.Mesh(BEAMG, BEAMM); bm.visible=false; bm.renderOrder=4; scene.add(bm); BT.cr.push({ x:(A.x+B.x)/2+nx*4.5*k, z:(A.z+B.z)/2+nz*4.5*k, m:m, bm:bm, t:0 }); } } })();
function battleOn(){ return !MP.on && (CFG.b===1 || CFG.b===2 || CFG.b===5 || CFG.b===6) && nBots()>0; }
function battleReset(){ S.ink=0; BT.cr.forEach(function(c){ c.t=0; }); BT.pr.forEach(function(p){ scene.remove(p.m); }); BT.pr.length=0; S.item=0; S.rl=0; S.shield=0; S.boost=0; S.star=0; bots.forEach(function(b){ b.star=0; b.item=0; b.shield=0; b.boost=0; b.hold=0; }); }
/* tirage au sort : la roulette tourne 1,3 s avant de donner l'objet */
function give(e, me){ var r=Math.random(), it=r<0.13 ? 1 : r<0.27 ? 2 : r<0.37 ? 3 : r<0.46 ? 4 : r<0.54 ? 5 : r<0.61 ? 6 : r<0.71 ? 7 : r<0.80 ? 8 : r<0.87 ? 9 : r<0.93 ? 10 : r<0.96 ? 11 : 12; if(me){ S.rl=1.3; S.rollIt=it; ding(660); return; } if(it===3) e.shield=1; else e.item=it; }
function trap(x, z, yaw){ var m=new T.Mesh(prGeo, trMat); scene.add(m); BT.pr.push({ x:x+Math.sin(yaw)*3.2, z:z+Math.cos(yaw)*3.2, yaw:yaw, v:0, life:25, o:-2, m:m }); plouf(false); }
/* le poulpe crache son encre sur tous les autres : écran taché pour le joueur, adversaires qui zigzaguent et ralentissent */
function ink(o){ zap(520, 90, 0.6, "sawtooth", 0.14); plouf(true); if(o!==-1){ if(S.star>0){} else if(S.shield){ S.shield=0; say("🛡", true, 0.7); } else if(!(S.fall>0)){ S.ink=5; inkDraw(); say("🐙 "+CT.it[6]+" !", true, 1.2); } } else say("🐙 "+CT.it[6]+" !", true, 0.9); bots.forEach(function(b, j){ if(j!==o && b.on && !b.dead && !b.done){ if(b.star>0){} else if(b.shield) b.shield=0; else b.ink=4.5; } }); }
window.__lfInk=ink;
function inkDraw(){ var cv=$("ink"), w=cv.width=Math.round(innerWidth/2), hh=cv.height=Math.round(innerHeight/2), x=cv.getContext("2d"), i, k; x.clearRect(0, 0, w, hh); x.fillStyle="#07090c";
  for(i=0;i<6;i++){ var cx=w*(0.12+0.76*Math.random()), cy=hh*(0.1+0.55*Math.random()), r=Math.min(w, hh)*(0.08+0.09*Math.random()); x.beginPath(); for(k=0;k<=72;k++){ var a=k/72*6.2832, rr=r*(0.82+0.22*Math.sin(a*3+i)+0.12*Math.sin(a*7+i*2)+0.06*Math.sin(a*13+i)); if(k) x.lineTo(cx+Math.cos(a)*rr, cy+Math.sin(a)*rr*0.9); else x.moveTo(cx+Math.cos(a)*rr, cy+Math.sin(a)*rr*0.9); } x.fill();
    for(k=0;k<3;k++){ var dx=cx+(Math.random()-0.5)*r*1.2, dl=r*(0.8+Math.random()*1.6), dw=r*(0.07+Math.random()*0.08); x.fillRect(dx-dw/2, cy, dw, dl); x.beginPath(); x.arc(dx, cy+dl, dw*0.9, 0, 6.2832); x.fill(); }
    for(k=0;k<6;k++){ x.beginPath(); x.arc(cx+(Math.random()-0.5)*r*3.2, cy+(Math.random()-0.5)*r*3, r*(0.04+Math.random()*0.1), 0, 6.2832); x.fill(); } } }
function sharkMesh(){ var g=new T.Group(), gm=new T.MeshStandardMaterial({ color:0x8fa3b3, roughness:0.45 }), wm=new T.MeshStandardMaterial({ color:0xf2f5f7, roughness:0.5 }), bd=new T.Mesh(new T.SphereGeometry(1, 14, 10), gm), bl=new T.Mesh(new T.SphereGeometry(0.93, 14, 8), wm), fin=new T.Mesh(new T.ConeGeometry(0.42, 1.15, 4), gm), tl=new T.Mesh(new T.ConeGeometry(0.5, 1.5, 4), gm), mo=new T.Mesh(new T.SphereGeometry(0.4, 10, 6), new T.MeshBasicMaterial({ color:0xb01228 }));
  bd.scale.set(0.72, 0.68, 2.3); bl.scale.set(0.7, 0.55, 2.2); bl.position.y=-0.16; fin.scale.z=0.32; fin.position.set(0, 0.95, 0.1); fin.rotation.x=-0.35; tl.scale.x=0.25; tl.position.set(0, 0.2, 2.5); tl.rotation.x=1.2; mo.scale.set(1, 0.5, 1); mo.position.set(0, -0.22, -1.85); g.add(bd, bl, fin, tl, mo);
  [-1, 1].forEach(function(sd){ var e=new T.Mesh(new T.SphereGeometry(0.09, 6, 5), new T.MeshBasicMaterial({ color:0x0a0a0a })); e.position.set(sd*0.42, 0.22, -1.5); var pf=new T.Mesh(new T.ConeGeometry(0.3, 1.1, 4), gm); pf.scale.z=0.25; pf.position.set(sd*0.85, -0.2, -0.3); pf.rotation.z=-sd*1.9; g.add(e, pf); }); g.scale.setScalar(1.25); return g; }
/* double fusée : tout le monde file à toute allure pendant 6 s */
function rocketAll(o){ S.boost=6; bots.forEach(function(b){ if(b.on && !b.done) b.boost=6; }); zap(120, 2200, 1.1, "sawtooth", 0.2); ding(1318); plouf(true); say("🚀🚀 "+CT.it[10]+" !", true, 1.6); }
/* étoile des profondeurs : invincible 10 s, halo doré autour du rider */
var starHalo=null;
function deepStar(o, e){ e.star=10; zap(520, 2400, 0.9, "sine", 0.2); ding(1568); if(o===-1) say("💫 "+CT.it[11]+" !", true, 1.6); }
function starStep(dt){ if(S.star>0) S.star-=dt; var on=S.star>0 && S.st==="run"; if(on && !starHalo){ starHalo=new T.Mesh(new T.SphereGeometry(0.72, 20, 14), new T.MeshBasicMaterial({ color:0xffd23c, transparent:true, opacity:0.3, depthWrite:false, blending:T.AdditiveBlending })); starHalo.position.y=0.62; starHalo.renderOrder=5; rig.add(starHalo); } if(starHalo){ starHalo.visible=on; if(on){ var k=1+Math.sin(time*9)*0.08; starHalo.scale.set(k, k*1.15, k); starHalo.material.opacity=(S.star<2 ? 0.14+0.16*Math.abs(Math.sin(time*14)) : 0.3); } } }
function shoot(o, e, it){ if(it===7){ ink(o); return; } if(it===11){ rocketAll(o); return; } if(it===12){ deepStar(o, e); return; }
  if(it===9){ [-0.2, 0, 0.2].forEach(function(da){ fire(o, e.x, e.z, e.yaw+da, e.v); var s3=BT.pr[BT.pr.length-1]; s3.st=1; s3.v=e.v+31; s3.life=3.2; s3.m.geometry=stGeo; s3.m.material=stMat; }); zap(900, 2100, 0.4, "triangle", 0.12); return; }
  if(it===10){ fire(o, e.x, e.z, e.yaw, e.v); var sk=BT.pr[BT.pr.length-1]; scene.remove(sk.m); sk.m=sharkMesh(); scene.add(sk.m); sk.hm=1; sk.sk=1; sk.life=14; zap(90, 60, 0.9, "sawtooth", 0.2); if(o===-1) say("🦈 "+CT.it[9]+" !", true, 1.1); return; } if(it===8){ fire(o, e.x, e.z, e.yaw, e.v); var sp=BT.pr[BT.pr.length-1]; sp.st=1; sp.v=e.v+31; sp.life=3.2; sp.m.geometry=stGeo; sp.m.material=stMat; zap(900, 1900, 0.3, "triangle", 0.1); return; } if(it===6){ fire(o, e.x, e.z, e.yaw, e.v); var hp=BT.pr[BT.pr.length-1]; hp.hm=1; hp.life=12; hp.m.material=hmMat; hp.m.scale.setScalar(1.25); zap(500, 1500, 0.5, "triangle", 0.12); } else if(it===5) trap(e.x, e.z, e.yaw); else if(it===4){ fire(o, e.x, e.z, e.yaw-0.16, e.v); fire(o, e.x, e.z, e.yaw, e.v); fire(o, e.x, e.z, e.yaw+0.16, e.v); } else fire(o, e.x, e.z, e.yaw, e.v); }
function fire(o, x, z, yaw, v){ var m=new T.Mesh(prGeo, prMat); scene.add(m); BT.pr.push({ x:x-Math.sin(yaw)*2, z:z-Math.cos(yaw)*2, yaw:yaw, v:v+24, life:2.4, o:o, m:m }); plouf(false); }
function useItem(){ if(!battleOn() || S.st!=="run" || !S.item || S.fall>0) return; if(S.item===11){ rocketAll(-1); } else if(S.item===12){ deepStar(-1, S); } else if(S.item===1){ S.boost=3; ding(990); zap(160, 1700, 0.8, "sawtooth", 0.16); plouf(true); splash(S.x, 0.3, S.z, 0, 0, 160, 7); say("⚡ "+CT.it[0]+" !", true, 0.9); } else { zap(1100, 260, 0.28, "square", 0.08); shoot(-1, S, S.item); } S.item=0; }
function hitMe(){ if(S.star>0){ ding(1318); return; } if(TRI.bt){ if(TRI.inv>0) return; if(S.shield){ S.shield=0; ding(330); zap(1400, 180, 0.4, "triangle", 0.16); say("🛡", true, 0.7); return; } S.lives=Math.max(0, S.lives-1); TRI.stun=1.3; TRI.inv=2.6; S.v=0; say(CT.hitU, true, 1.4); beep(140, 0.4); return; } if(S.fall>0) return; if(arenaOn() && !S.shield){ S.lives=Math.max(0, S.lives-1); } if(S.shield){ S.shield=0; ding(330); zap(1400, 180, 0.4, "triangle", 0.16); say("🛡", true, 0.7); return; } S.fall=0.001; S.fv=S.v; S.spl=0; S.v*=0.4; say(CT.hitU, true, 1.6); beep(140, 0.4); }
function battleStep(dt){ if(S.st!=="run" || !battleOn()) return; var i, j, c, b, p;
  if(S.boost>0) S.boost-=dt; starStep(dt);
  if(S.rl>0){ S.rl-=dt; if(S.rl<=0){ var it=S.rollIt; S.rl=0; if(it===3){ S.shield=1; zap(380, 1500, 0.45, "sine", 0.16); } else S.item=it; say(ICO[it-1]+" "+CT.it[it-1], true, 1.2); ding(1046); } else { var tk=Math.floor(S.rl*11); if(tk!==S.rlK){ S.rlK=tk; beep(820+(tk%3)*160, 0.05); } } }
  for(i=0;i<BT.cr.length;i++){ c=BT.cr[i]; if(c.t>0){ c.t-=dt; continue; } if(!S.item && !(S.rl>0) && !S.fall && Math.hypot(S.x-c.x, S.z-c.z)<2.6){ give(S, true); c.t=8; continue; } for(j=0;j<bots.length;j++){ b=bots[j]; if(b.on && !b.done && !b.item && !(b.fall>0) && Math.hypot(b.x-c.x, b.z-c.z)<2.6){ give(b, false); c.t=8; break; } } }
  for(j=0;j<bots.length;j++){ b=bots[j]; if(!b.on || b.done) continue; if(b.boost>0) b.boost-=dt; if(b.star>0) b.star-=dt; if(b.ink>0){ b.ink-=dt; b.yaw+=Math.sin(time*7+j*2)*1.3*dt; b.v=Math.max(0, b.v-b.v*0.9*dt); } if(!b.item && !(b.fall>0)){ b.bt=(b.bt||0)+dt; if(b.bt>(bossOn() ? 3.3 : 5.5)){ b.bt=0; b.item=[2, 4, 8, 6, 7, 9, 8, 2, 10, 9][Math.floor(Math.random()*10)]; b.hold=0; } }
    if(b.fall>0 || !b.item) continue; if(b.item===1){ b.boost=3; b.item=0; continue; } if(b.item===7){ b.hold+=dt; if(b.hold>1.2){ ink(j); b.item=0; b.hold=0; } continue; } b.hold+=dt; var go=b.hold>(b.item>=5 ? 1.5 : 3.5), aim=0, T2=[{ x:S.x, z:S.z }].concat(bots.filter(function(o){ return o.on && o!==b && !o.done; }));
    for(i=0;i<T2.length && !go;i++){ var ex=T2[i].x-b.x, ez=T2[i].z-b.z, ed=Math.hypot(ex, ez), an=Math.atan2(-ex, -ez)-b.yaw; an=Math.atan2(Math.sin(an), Math.cos(an)); if(ed>4 && ed<46 && Math.abs(an)<(TRI.bt ? 0.3 : 0.2)){ go=true; aim=an; } } if(go){ var y0=b.yaw; b.yaw+=aim; shoot(j, b, b.item); b.yaw=y0; b.item=0; b.hold=0; } } /* les adversaires visent : ils tirent dès qu'une cible passe devant eux */
  for(i=BT.pr.length-1;i>=0;i--){ p=BT.pr[i];
    if(p.hm){ var tg=null, tp=-1e9, q; if(p.o!==-1 && !S.fall && !(arenaOn() && S.lives<=0)){ tg=S; tp=arenaOn() ? -Math.hypot(S.x-p.x, S.z-p.z) : prog(S.gi, S.x, S.z); } for(j=0;j<bots.length;j++){ b=bots[j]; if(j===p.o || !b.on || b.done || b.fall>0) continue; q=arenaOn() ? -Math.hypot(b.x-p.x, b.z-p.z) : prog(b.gi, b.x, b.z); if(q>tp){ tp=q; tg=b; } } /* la bouée chercheuse vise le mieux classé */
      if(tg){ var hw=Math.atan2(-(tg.x-p.x), -(tg.z-p.z))-p.yaw; hw=Math.atan2(Math.sin(hw), Math.cos(hw)); p.yaw+=Math.max(-3.2*dt, Math.min(3.2*dt, hw)); } p.v=38; }
    p.x-=Math.sin(p.yaw)*p.v*dt; p.z-=Math.cos(p.yaw)*p.v*dt; p.life-=dt; var hit=false;
    if(TRI.bt){ if(cityWall(p.x, p.z)) hit=true; } else if(arenaOn()){ for(j=0;j<OBS.length;j++){ if(Math.hypot(p.x-OBS[j].x, p.z-OBS[j].z)<OBS[j].r+0.3){ hit=true; break; } } if(Math.hypot(p.x-AR.x, p.z-AR.z)>AR.R+4) hit=true; } /* les rochers arrêtent les bouées : on peut se cacher derrière */
    var hr=p.st ? 3.1 : 2.1; if(!hit && p.o!==-1 && !(S.jy>0.7) && Math.hypot(S.x-p.x, S.z-p.z)<hr){ hitMe(); hit=true; }
    for(j=0;j<bots.length && !hit;j++){ b=bots[j]; if(b.on && !b.done && p.o!==j && !(b.fall>0) && Math.hypot(b.x-p.x, b.z-p.z)<hr*(bossOn() ? 1.5 : 1)){ if(b.star>0){} else if(b.shield) b.shield=0; else { b.fall=bossOn() ? 1.5 : 2.8; splash(b.x, 0.3, b.z, 0, 0, 220, 7); plouf(true); if(p.o===-1){ ding(1175); say("💥 "+CT.hitB, true, 0.9); } if(arenaOn()){ b.lives--; if(b.lives<=0) b.dead=1; } } hit=!p.st; } } /* l'étoile de mer traverse et fauche tout sur son passage */
    if(hit || p.life<=0){ splash(p.x, 0.3, p.z, 0, 0, 40, 4); scene.remove(p.m); BT.pr.splice(i, 1); } } }
function battleDraw(){ var on=battleOn() && (S.st==="run" || S.st==="count"), i, c, p; for(i=0;i<BT.cr.length;i++){ c=BT.cr[i]; c.m.visible=on && c.t<=0; c.bm.visible=c.m.visible; if(c.m.visible){ var cy=(TRI.bt ? TRI.GY : 0)+1.5+waveH(c.x, c.z, time)*0.4+Math.sin(time*2+i)*0.2; c.m.position.set(c.x, cy, c.z); c.m.rotation.set(0.35, time*1.4+i, 0.35); c.bm.position.set(c.x, cy+6, c.z); } }
  shMe.visible=on && S.shield>0 && !(S.fall>0.6); if(shMe.visible){ shMe.position.set(S.x, (TRI.bt ? TRI.GY : 0)+1.15+S.hgt+(S.jy||0), S.z); shMe.scale.setScalar(1+Math.sin(time*6)*0.05); }
  for(i=0;i<bots.length;i++){ var sb=bots[i]; if(!sb.g) continue; if(sb.shield && !sb.sh){ sb.sh=new T.Mesh(SHG, SHM); sb.sh.position.y=1.05; sb.sh.renderOrder=5; sb.g.add(sb.sh); } if(sb.sh) sb.sh.visible=on && sb.shield>0; }
  var fv=62+(S.boost>0 && S.st==="run" ? 17 : 0); if(Math.abs(cam.fov-fv)>0.05){ cam.fov+=(fv-cam.fov)*0.1; cam.updateProjectionMatrix(); }
  for(i=0;i<BT.pr.length;i++){ p=BT.pr[i]; p.m.position.set(p.x, (TRI.bt ? TRI.GY : 0)+0.9+waveH(p.x, p.z, time)*0.3+(p.v>0 ? 0.3+Math.abs(Math.sin(p.life*8))*0.7 : 0), p.z); if(p.sk){ p.m.rotation.set(0, p.yaw, Math.sin(time*9)*0.18); p.m.position.y-=0.5; } else if(p.st) p.m.rotation.set(0.25, time*14, 0); else if(p.v>0) p.m.rotation.set(time*8, 0, time*5); }
  var ik=$("ink"); if(S.ink>0){ S.ink-=Math.min(0.05, 1/60); if(S.st!=="run") S.ink=0; ik.style.opacity=Math.min(1, S.ink/1.2); ik.style.transform="translateY("+((5-S.ink)*2.2).toFixed(1)+"%)"; } else if(ik.style.opacity!=="0") ik.style.opacity="0";
  for(i=0;i<bots.length;i++){ var cb2=bots[i]; if(cb2.crown && cb2.crown.visible){ cb2.crown.position.set(0, 1.02+cb2.u*0.38, 0); cb2.crown.rotation.y=time*1.5; } }
  var bt=$("bItem"), show=on && S.st==="run" && (S.item>0 || S.rl>0); if(bt.hidden===show){ bt.hidden=!show; } if(show){ var tx=S.rl>0 ? ICO[Math.floor(time*12)%ICO.length] : ICO[S.item-1]; bt.className=S.rl>0 ? "roll" : ""; if(bt.textContent!==tx) bt.textContent=tx; } }
var RP=[];
function rpPlay(){ if(RP.length<20) return; $("pEnd").hidden=true; S.st="replay"; S.rpT=0; S.fall=0; document.body.classList.add("inrp"); }
function rpStop(){ if(S.st!=="replay") return; S.st="end"; S.fall=0; document.body.classList.remove("inrp"); $("pEnd").hidden=false; }
function rpApply(dt){ S.rpT+=dt; var gi=S.rpT*10, i0=Math.floor(gi), f=gi-i0; if(i0>=RP.length-1){ rpStop(); return; } var A=RP[i0], B=RP[i0+1], a=A[0], b=B[0];
  function L(p, q, k){ return p[k]+(q[k]-p[k])*f; } function LA(p, q, k){ var d=q[k]-p[k]; d=Math.atan2(Math.sin(d), Math.cos(d)); return p[k]+d*f; }
  S.x=L(a, b, 0); S.z=L(a, b, 1); S.yaw=LA(a, b, 2); S.hd=S.yaw; S.roll=L(a, b, 3); S.hgt=L(a, b, 4); S.jy=L(a, b, 5); S.u=L(a, b, 6); S.fall=a[7]>0 && b[7]>0 ? L(a, b, 7) : 0; S.v=L(a, b, 8); S.fv=S.v; S.thr=0.75; S.acc=0;
  for(var i=0;i<bots.length;i++){ var o=bots[i], p=A[i+1], q=B[i+1]; if(!o.on || !p || !q) continue; o.x=L(p, q, 0); o.z=L(p, q, 1); o.yaw=LA(p, q, 2); o.roll=L(p, q, 3); o.hgt=L(p, q, 4); o.u=L(p, q, 5); o.fall=p[6]>0 && q[6]>0 ? L(p, q, 6) : 0; } }
function reset(){ podOff(); RP.length=0; document.body.classList.remove("inrp"); botsReset(); battleReset(); S.x=14; S.z=231; S.px=S.x; S.pz=S.z; S.yaw=Math.PI/2; S.hd=S.yaw; S.sf=null; arenaSetup(); if(portRace()){ var PG=gates[0]; S.x=PG.x-PG.dx*14; S.z=PG.z-PG.dz*14; S.px=S.x; S.pz=S.z; S.yaw=Math.atan2(-PG.dx, -PG.dz); S.hd=S.yaw; } waveSetup(); triSetup(); if(cityOn()) cityGo(); S.rv=0; S.u=0; S.fall=0; S.cut=0; S.v=0; S.roll=0; S.hgt=0; S.jy=0; S.jv=0; S.jq=0; S.jc=0; S.trk=0; S.spin=0; S.slip=0; S.sbP=0; S.sbAt=9; S.pitch=0; S.t=0; S.gi=1; S.vent=0; S.rec=[]; S.recT=0; BAT.soc=1; BAT.w=0; BAT.temp=27; BAT.vmax=0; BAT.avg=MODES[mode].w*0.6; BAT.vavg=MODES[mode].vr*0.75; S.st="count"; S.cd=3.2; wk.length=0; $("pEnd").hidden=true; $("pStart").hidden=true; ghost.visible=false; camPos.set(S.x+9, 3.2, S.z+1); if(portRace()) camPos.set(S.x-gates[0].dx*9, 3.2, S.z-gates[0].dz*9); }
function finish(){ if(triOn() && !TRI.run){ triGo(); return; } S.st="end"; var t=S.t, rec=(best==null || t<best); try{ lbSend(t); }catch(e){} if(rec){ best=t; lset("b4_"+SPK+"_"+CFG.c+"_"+BR.id, Math.round(t*100)/100); ghostRec=S.rec; lset("g4_"+SPK+"_"+CFG.c+"_"+BR.id, S.rec); }
  $("eTitle").textContent=rec ? TX.rec : TX.end; $("eTime").textContent=fmt(t); $("eMed").textContent=t<=MED[0] ? "● "+TX.gold : t<=MED[1] ? "● "+TX.silver : t<=MED[2] ? "● "+TX.bronze : ""; $("eBest").textContent=TX.best+fmt(best);
  var er=$("eRank"), rows=nBots() ? raceTable() : null; er.innerHTML=""; $("bAgain").textContent=TX.again;
  if(rows){ var pos=1; rows.forEach(function(r, i){ if(r.me) pos=i+1; }); $("eTitle").textContent="P"+pos+" / "+rows.length+(rec ? " · "+TX.rec : ""); campEnd(pos); er.innerHTML=tableHtml(rows, function(r){ return r.t!=null ? fmt(r.t) : "…"; });
    if(CHAMP){ rows.forEach(function(r, i){ CHAMP.pts[r.k]+=PTSC[i]||0; }); CHAMP.round++; var gen=[{ n:CT.you, me:1, k:0 }].concat(bots.map(function(b, i){ return { n:b.br.n, k:i+1 }; })); gen.sort(function(a, b){ return CHAMP.pts[b.k]-CHAMP.pts[a.k]; });
      var last=CHAMP.round>=8; er.innerHTML+='<div style="margin:10px 0 4px;font-weight:800;opacity:.85">'+(last ? CT.fin : CT.gen+" · "+CT.rnd.toLowerCase()+" "+CHAMP.round+" / 8")+'</div>'+tableHtml(gen, function(r){ return CHAMP.pts[r.k]+" "+CT.pts; });
      if(last){ if(gen[0].me) $("eTitle").textContent=CT.win; lset("champ", null); $("bAgain").textContent=CT.menu; S.cNext="menu"; } else { lset("champ", CHAMP); $("bAgain").textContent=CT.next; S.cNext="next"; } } }
  var gain=20+(t<=MED[0] ? 60 : t<=MED[1] ? 35 : t<=MED[2] ? 20 : 0); if(rows){ rows.forEach(function(r, i){ if(r.me) gain+=[50, 30, 15][i]||0; }); if(CHAMP===null && S.cNext==="menu" && $("eTitle").textContent===CT.win) gain+=200; }
  COINS+=gain; try{ localStorage.setItem("lf.jeu.coins", COINS); }catch(e){} $("eCoin").textContent="+"+gain+" "+GT.cr+"  ·  "+COINS+" "+GT.cr;
  var bd=$("bDuel"), ed=$("eDuel"); ed.textContent=DUEL ? (HT.duel+DUEL.name+" : "+fmt(DUEL.t)+"  →  "+(t<DUEL.t ? HT.won : HT.lost)) : ""; bd.hidden=!!CHAMP; bd.textContent=HT.send;
  bd.onclick=function(){ var nm=""; try{ nm=localStorage.getItem("lf.jeu.name")||""; }catch(e){} var url=location.origin+location.pathname+"#defi-"+SP.id+"-"+CFG.c+"-"+Math.round(t*100)+"-"+encodeURIComponent(nm||"?"), txt=HT.shareT+fmt(t);
    function cp(){ try{ navigator.clipboard.writeText(txt+" "+url).then(function(){ bd.textContent=HT.copied; }, function(){ window.prompt(HT.copied, url); }); }catch(e){ window.prompt(HT.copied, url); } }
    if(navigator.share){ navigator.share({ text:txt, url:url }).catch(function(){}); } else cp(); };
  $("pEnd").hidden=false; ding(520); ding(784); if(rows && rows.length>=2){ try{ podShow(rows); }catch(e){ podOff(); $("pEnd").hidden=false; } } }
/* ---------- podium : les trois premiers montent sur un ponton à trois marches avant l'écran de fin ---------- */
var POD={ g:null, cl:[], x:0, z:0, ry:0 };
function podBuild(){ var g=new T.Group(), wood=new T.MeshStandardMaterial({ color:0xd9c7a3, roughness:0.8 }), cols=[0xf2c230, 0xc9d1d9, 0xc8793a], hs=[1.1, 0.8, 0.6], xs=[0, -1.6, 1.6];
  var deck=new T.Mesh(new T.BoxGeometry(6, 0.3, 2.6), wood); deck.position.y=0.3; g.add(deck);
  for(var i=0;i<3;i++){ var m=new T.Mesh(new T.BoxGeometry(1.5, hs[i], 1.5), new T.MeshStandardMaterial({ color:cols[i], roughness:0.35, metalness:0.55 })); m.position.set(xs[i], 0.45+hs[i]/2, 0); g.add(m);
    var cv=document.createElement("canvas"); cv.width=cv.height=128; var c=cv.getContext("2d"); c.fillStyle="#06141c"; c.font="900 104px Arial"; c.textAlign="center"; c.textBaseline="middle"; c.fillText(String(i+1), 64, 70);
    var pl=new T.Mesh(new T.PlaneGeometry(0.5, 0.5), new T.MeshBasicMaterial({ map:new T.CanvasTexture(cv), transparent:true })); pl.position.set(xs[i], 0.45+hs[i]/2, 0.76); g.add(pl); }
  shadows(g); g.visible=false; scene.add(g); POD.g=g; POD.hs=hs; POD.xs=xs; }
function podOff(){ S.podT=0; document.body.classList.remove("inpod"); if(POD.g){ POD.cl.forEach(function(c){ POD.g.remove(c); }); POD.g.visible=false; } POD.cl=[]; var l=$("podL"); if(l) l.hidden=true; }
function podEnd(){ if(!(S.podT>0)) return; podOff(); if(S.st==="end") $("pEnd").hidden=false; }
function podShow(rows){ if(!POD.g) podBuild(); podOff(); var fx=-Math.sin(S.yaw), fz=-Math.cos(S.yaw), g=POD.g;
  POD.x=S.x+fx*30-fz*12; POD.z=S.z+fz*30+fx*12; POD.ry=Math.atan2(S.x-POD.x, S.z-POD.z); g.position.set(POD.x, 0, POD.z); g.rotation.y=POD.ry; g.visible=true;
  rows.slice(0, 3).forEach(function(r, i){ var src=r.me ? rider : (bots[r.k-1] && bots[r.k-1].r); if(!src) return; var c=makeRider(); skSwap(c, src.userData.skKey||"m"); ["su", "ve", "he", "sk"].forEach(function(mk){ c.userData.mats[mk].color.copy(src.userData.mats[mk].color); }); c.userData.pose(1.99, 0, 0, 0); c.position.set(POD.xs[i], 0.45, -1.5); c.rotation.set(0, 0, 0); c.visible=true; c.userData={ i:i, t0:[3.2, 1.9, 0.6][i] }; g.add(c); POD.cl.push(c);
    /* récompense : coupe pour le premier, médaille pour les deux autres */
    var aw=new T.Group(), met=new T.MeshStandardMaterial({ color:[0xf2c230, 0xc9d1d9, 0xc8793a][i], roughness:0.25, metalness:0.85 });
    if(i===0){ var pts=[[0.07,0],[0.09,0.02],[0.025,0.06],[0.025,0.16],[0.07,0.2],[0.13,0.3],[0.15,0.42]].map(function(p){ return new T.Vector2(p[0], p[1]); }); aw.add(new T.Mesh(new T.LatheGeometry(pts, 20), met));
      [-1, 1].forEach(function(o){ var hd=new T.Mesh(new T.TorusGeometry(0.06, 0.012, 8, 16), met); hd.position.set(o*0.16, 0.31, 0); aw.add(hd); }); aw.userData={ y:0.45+POD.hs[i]+1.95, z:0.05 }; aw.scale.setScalar(1.5); }
    else { var md=new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.016, 22), met); md.rotation.x=Math.PI/2; aw.add(md); var rb=new T.Mesh(new T.BoxGeometry(0.035, 0.26, 0.006), new T.MeshStandardMaterial({ color:0x35e0d0, roughness:0.6 })); rb.position.y=0.17; aw.add(rb); aw.userData={ y:0.45+POD.hs[i]+1.12, z:0.2 }; }
    aw.userData.i=i; aw.userData.aw=1; aw.userData.t0=c.userData.t0+1.1; aw.position.set(POD.xs[i], aw.userData.y+1.5, aw.userData.z); aw.visible=false; g.add(aw); POD.cl.push(aw); });
  $("podL").innerHTML=rows.slice(0, 3).map(function(r, i){ return '<span'+(r.me ? ' class="me"' : '')+'>'+["🥇", "🥈", "🥉"][i]+" "+lbEsc(r.n)+'</span>'; }).join(""); $("podL").hidden=false; $("pEnd").hidden=true; S.podT=10; POD.snap=1; document.body.classList.add("inpod"); }
function podAnim(){ var e=10-S.podT; POD.cl.forEach(function(c){ var u=c.userData, k=Math.max(0, Math.min(1, (e-u.t0)/0.8));
  if(u.aw){ c.visible=k>0; var q=1-(1-k)*(1-k); c.position.y=u.y+1.5*(1-q); c.rotation.y=u.i===0 ? e*1.6 : (1-q)*6; if(k>0 && !u.dg){ u.dg=1; ding([1568, 1319, 1175][u.i]); } }
  else { var top=0.45+POD.hs[u.i]; c.position.z=-1.5*(1-k); c.position.y=0.45+(top-0.45)*k+Math.sin(Math.PI*k)*0.75+(k>=1 ? Math.abs(Math.sin((e-u.t0)*5))*0.06*(u.i===0 ? 1 : 0) : 0); } }); }
addEventListener("pointerdown", function(){ if(S.podT>0 && S.podT<8.5) podEnd(); });
function champGo(round){ try{ localStorage.setItem("lf.jeu.spot", SPOTS[round%SPOTS.length].id); }catch(e){} CFG.c=round%3; saveCfg(); reloadTo(); }

/* ---------- commandes ---------- */
var CAMN={ fr:["Poursuite", "Rapprochée", "Large", "Hélico", "Embarquée"], en:["Chase", "Close", "Wide", "Helicopter", "On-board"], es:["Persecución", "Cercana", "Amplia", "Helicóptero", "A bordo"] }[LG];
(function(){ var c=null; try{ c=localStorage.getItem("lf.jeu.cam"); }catch(e){} c=(c===null || c==="") ? 1 : +c; S.camM=(c>=0 && c<5) ? Math.floor(c) : 1; })(); /* vue rapprochée par défaut */
/* figures : un appui = saut, deux appuis = 180 sauté (on repart dans l'autre sens), trois appuis à 40 km/h au moins = 360 sauté */
function jumpPress(){ var n=performance.now(); if(n-(S.jpT||0)<120) return; S.jpT=n; /* un toucher envoie deux signaux : on n'en compte qu'un */ S.jc=(S.jcT>0 ? (S.jc||0) : 0)+1; S.jcT=0.75; }
function nextCam(){ S.camM=(S.camM+1)%5; try{ localStorage.setItem("lf.jeu.cam", S.camM); }catch(e){} say("🎥 "+CAMN[S.camM], true, 1.1); }
addEventListener("keydown", function(e){ keys[e.code]=1; if(e.code==="KeyR") reset(); if(e.code==="KeyC") nextCam(); if(e.code==="KeyM" || e.code==="KeyB") nextMode(); if(e.code==="KeyE" || e.code==="ShiftLeft" || e.code==="ShiftRight") useItem(); if(e.code==="Enter" && S.st!=="run" && S.st!=="count"){ audio(); reset(); } if(e.code.indexOf("Arrow")===0 || e.code==="Space") e.preventDefault(); });
addEventListener("keyup", function(e){ keys[e.code]=0; });
["pointerdown", "touchend", "click"].forEach(function(ev){ document.addEventListener(ev, function(){ audio(); }, true); });
var touch=("ontouchstart" in window) || navigator.maxTouchPoints>0; if(touch){ $("joy").style.display="block"; document.body.classList.add("hasjoy"); }
var jId=null, jUp=0, jDn=0;
function joySet(e){ var r=$("joy").getBoundingClientRect(), R=r.width/2, K=R*0.6; if(R<8) return; var dx=(e.clientX-r.left-R)/K, dy=(e.clientY-r.top-R)/K, l=Math.hypot(dx, dy); if(l>1){ dx/=l; dy/=l; } $("joyK").style.transform="translate("+(dx*K).toFixed(1)+"px,"+(dy*K).toFixed(1)+"px)"; var ax=Math.abs(dx)<0.16 ? 0 : dx, ay=Math.abs(dy)<0.16 ? 0 : dy; tSteer=Math.max(-1, Math.min(1, ax*1.3)); jUp=Math.min(1, Math.max(0, -ay)*1.3); jDn=Math.min(1, Math.max(0, ay)*1.3); tThr=jUp; }
function joyEnd(){ jId=null; stId=null; tSteer=0; tThr=0; jUp=0; jDn=0; $("joyK").style.transform="translate(0px,0px)"; }
$("joy").addEventListener("pointerdown", function(e){ jId=e.pointerId; stId=e.pointerId; joySet(e); e.preventDefault(); });
function gazY(y){ var r=$("gaz").getBoundingClientRect(); return Math.max(0, Math.min(1, (r.bottom-8-y)/(r.height-16))); }

$("gaz").addEventListener("pointerdown", function(e){ thrId=e.pointerId; tThr=Math.max(0.3, gazY(e.clientY)); e.preventDefault(); });
addEventListener("pointermove", function(e){ if(e.pointerId===jId) joySet(e); else if(e.pointerId===thrId) tThr=gazY(e.clientY); else if(e.pointerId===stId) tSteer=Math.max(-1, Math.min(1, (e.clientX-stX0)/70)); });
var rearId=null;
addEventListener("pointerdown", function(e){ if(e.pointerType==="mouse" || !touch || S.st!=="run") return; function inb(id, mt, mb){ var el=$(id); if(el.hidden) return false; var r=el.getBoundingClientRect(); return r.width>0 && e.clientX>r.left-10 && e.clientX<r.right+34 && e.clientY>r.top-mt && e.clientY<r.bottom+mb; }
  var jr=$("joy").getBoundingClientRect(); if(jId==null && jr.width>8 && e.clientX>jr.left-36 && e.clientY>jr.top-36 && e.clientX<jr.right+36 && e.clientY<jr.bottom+36){ jId=e.pointerId; stId=e.pointerId; joySet(e); return; }
  if(inb("bJump", 7, 40)){ S.jq=0.5; jumpPress(); } else if(inb("bRear", 22, 7)){ S.rear=1; rearId=e.pointerId; } }, true);
function up(e){ if(e.pointerId===rearId){ rearId=null; S.rear=0; } if(e.pointerId===jId){ joyEnd(); return; } if(e.pointerId===thrId){ thrId=null; tThr=0; } if(e.pointerId===stId){ stId=null; tSteer=0; } }
addEventListener("pointerup", up); addEventListener("pointercancel", up);
function onTilt(e){ if(e.gamma==null || e.beta==null) return; S.tiltOk=true; var a=(screen.orientation && screen.orientation.angle) || window.orientation || 0, v=a===90 ? e.beta : (a===270 || a===-90) ? -e.beta : e.gamma; var n=Math.max(-1, Math.min(1, v/26)); S.tv=(n<0?-1:1)*Math.pow(Math.abs(n), 1.35); }
function askTilt(){ try{ if(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission){ DeviceOrientationEvent.requestPermission().then(function(r){ if(r==="granted") addEventListener("deviceorientation", onTilt); }).catch(function(){}); } else addEventListener("deviceorientation", onTilt); }catch(e){} }
function tiltLabel(){ $("bTilt").textContent=S.tilt ? TX.tiltOn : TX.tiltOff; }
$("bTilt").onclick=function(){ S.tilt=!S.tilt; lset("tilt", S.tilt); if(S.tilt) askTilt(); tiltLabel(); };
$("bGo").onclick=function(){ S.setup=0; audio(); if(S.tilt) askTilt(); reset(); };
(function(){ var scr=""; try{ scr=sessionStorage.getItem("lf.jeu.scr")||""; sessionStorage.removeItem("lf.jeu.scr"); }catch(e){}
  function home(on){ $("pHome").hidden=!on; $("pStart").hidden=true; $("pMulti").hidden=true; S.setup=on ? 0 : 1; if(!on) flow(); }
  function startNow(){ $("pStart").hidden=true; $("pMap").hidden=true; window.__flow=0; $("bGo").onclick(); }
  function flow(){ if(CHAMP && CHAMP.round>0){ setTimeout(startNow, 400); return; } riderSel(function(){ if(CHAMP || DUEL){ startNow(); return; } window.__flow=1; if(window.__openMap) window.__openMap(); else startNow(); }); }
  window.__startNow=startNow;
  var TB={ fr:["Course", "Machine", "Rider"], en:["Race", "Machine", "Rider"], es:["Carrera", "Máquina", "Rider"] }[LG]; function tab(t){ $("card").className="card tab-"+t; S.tabR=t==="r" ? 1 : 0; ["c","m","r"].forEach(function(k, n){ var e=$("tb"+k); e.textContent=TB[n]; e.className=k===t ? "on" : ""; e.onclick=function(){ tab(k); }; }); } tab("c");
  $("hSub").textContent=HT.sub; (function(){ var q=LG==="fr" ? ["JOUER", "Choisis ton mode de jeu", "Modes de jeu", "Compétition", "Progression"] : LG==="es" ? ["JUGAR", "Elige tu modo de juego", "Modos de juego", "Competición", "Progreso"] : ["PLAY", "Choose your game mode", "Game modes", "Competition", "Progress"]; $("hPt").textContent=q[0]; $("hPd").textContent=q[1]; $("hsA").textContent=q[2]; $("hsB").textContent=q[3]; $("hsC").textContent=q[4]; $("hmP").onclick=function(){ $("hm1").onclick(); };
    var hd=LG==="fr" ? ["Course personnalisée", "8 manches pour devenir champion", "Joue avec tes amis", "Dernier survivant", "Personnalise tes planches", "Défi de vitesse", "Défi multisport", "Le défi ultime", "7 niveaux à débloquer"] : LG==="es" ? ["Carrera personalizada", "8 mangas para ser campeón", "Juega con tus amigos", "Último superviviente", "Personaliza tus tablas", "Reto de velocidad", "Reto multideporte", "El reto definitivo", "7 niveles por desbloquear"] : ["Custom race", "8 rounds to become champion", "Play with your friends", "Last one standing", "Customise your boards", "Speed challenge", "Multisport challenge", "The ultimate challenge", "7 levels to unlock"];
    window.__lfHd=function(){ for(var k=1;k<=9;k++){ var e=$("h"+k+"d"); if(e && !(k===2 && CHAMP)) e.textContent=hd[k-1]; } }; setTimeout(window.__lfHd, 0); })(); $("h1t").textContent=HT.m1; $("h1d").textContent=HT.d1; $("h2t").textContent=HT.m2; $("h2d").textContent=CHAMP ? HT.d2b+(CHAMP.round+1)+" / 8 · "+CHAMP.pts[0]+" "+CT.pts : HT.d2; $("h3t").textContent=HT.m3; $("h3d").textContent=HT.d3;
  $("bMenu").textContent=HT.menu; $("bMenu").onclick=function(){ home(true); }; $("mlT").textContent=HT.mt; $("mlP").textContent=HT.mp; $("mlN").placeholder=HT.nm; $("mlGo").textContent=HT.mgo; $("mlBack").textContent=HT.menu;
  try{ $("mlN").value=localStorage.getItem("lf.jeu.name")||""; }catch(e){} $("mlN").oninput=function(){ try{ localStorage.setItem("lf.jeu.name", this.value.replace(/[<>&"']/g, "").slice(0, 16)); }catch(e){} };
  $("hm1").onclick=function(){ if(CHAMP || CFG.b){ lset("champ", null); CFG.b=0; saveCfg(); reloadTo("setup"); return; } home(false); };
  $("h4t").textContent="Battle"; $("h4d").textContent=HT.d4; $("h6t").textContent=LG==="fr" ? "Vague géante" : LG==="es" ? "Ola gigante" : "Giant wave"; $("h6d").textContent=LG==="fr" ? "Prends la vague, coupe le moteur et file devant l'écume" : LG==="es" ? "Coge la ola, corta el motor y escapa de la espuma" : "Catch the wave, cut the motor and outrun the white water";
  $("h7t").textContent="Triathlon"; $("h7d").textContent=LG==="fr" ? "Un tour en e-foil, puis course à pied dans la ville" : LG==="es" ? "Una vuelta en e-foil y luego carrera a pie por la ciudad" : "One e-foil lap, then a foot race through the city";
  $("hm7").onclick=function(){ lset("champ", null); CFG.b=4; saveCfg(); reloadTo("setup"); };
  $("h8t").textContent="Boss Cricri"; $("h8d").textContent=LG==="fr" ? "Duel en arène contre Cricri : 8 vies, des poulpes et des étoiles de mer" : LG==="es" ? "Duelo en la arena contra Cricri: 8 vidas, pulpos y estrellas de mar" : "Arena duel against Cricri: 8 lives, octopuses and starfish";
  $("hm8").onclick=function(){ lset("champ", null); CFG.b=5; saveCfg(); reloadTo("setup"); };
  $("hm6").onclick=function(){ lset("champ", null); CFG.b=3; saveCfg(); reloadTo("setup"); };
  function batGo(m){ lset("champ", null); lset("campCur", 0); CFG.b=m; if(!CFG.r) CFG.r=1; saveCfg(); reloadTo("setup"); }
  $("hm4").onclick=function(){ var box=$("campL"); box.innerHTML=""; $("campT").textContent="Battle"; [[2, "🌊", LG==="fr" ? "Sur l'eau" : LG==="es" ? "En el agua" : "On the water", LG==="fr" ? "Arène en e-foil, rochers pour se cacher" : LG==="es" ? "Arena en e-foil, rocas para esconderse" : "E-foil arena, rocks to hide behind", "blue"], [6, "🏙", LG==="fr" ? "Dans la ville" : LG==="es" ? "En la ciudad" : "In the city", LG==="fr" ? "À pied dans les rues, 3 vies, le dernier debout gagne" : LG==="es" ? "A pie por las calles, 3 vidas, gana el último en pie" : "On foot in the streets, 3 lives, last one standing wins", "red"]].forEach(function(o){ var b=document.createElement("button"); b.className="mbtn "+o[4]; b.innerHTML="<span><i>"+o[1]+"</i><b>"+o[2]+"</b><em>"+o[3]+"</em></span>"; b.onclick=function(){ batGo(o[0]); }; box.appendChild(b); }); $("pCamp").hidden=false; };
  $("hm2").onclick=function(){ if(CHAMP) home(false); else $("bChamp").onclick(); };
  var gi=CFG.bd; function gdraw(){ var b=BOARDS[gi], own=OWN.indexOf(b.id)>=0 || !b.cost, gw=WINGS[CFG.w], gm=MOTS[CFG.m], v=[b.top*gw.top*gm.top, b.acc*gm.acc/1.39, b.tr*gw.tr/1.32, (2.04-b.tr*gw.tr)/1.3], gnm=function(t){ var k=t.indexOf(":"); return k>=0 ? t.slice(k+1).trim() : t; }; showBoard(gi); $("gWn").textContent=gnm(CT.w[CFG.w]); $("gMn").textContent=gnm(CT.m[CFG.m]); $("gL0").textContent=CT.bc; $("gL1").textContent=LG==="fr" ? "Aile" : LG==="es" ? "Ala" : "Wing"; $("gL2").textContent=LG==="fr" ? "Moteur" : "Motor"; $("gN").textContent=b.n; $("gC").textContent=COINS+" "+GT.cr; $("gPh").hidden=!b.ph; if(b.ph){ $("gPh1").src="img/"+b.ph+"-cote.jpg"; $("gPh2").src="img/"+b.ph+"-pont.jpg"; $("gPhT").textContent=b.n+" · "+Math.round(50*b.top)+" km/h"; }
    $("gS").innerHTML=GT.st.map(function(t, k){ return '<div><span>'+t+'</span><i><u style="width:'+Math.round(Math.min(1, v[k])*100)+'%"></u></i></div>'; }).join("");
    var a=$("gA"); a.disabled=false; if(own){ a.textContent=gi===CFG.bd ? GT.cur : GT.sel; } else if(COINS>=b.cost){ a.textContent=GT.buy+b.cost+" "+GT.cr; } else { a.textContent=GT.miss+(b.cost-COINS)+" "+GT.cr; a.disabled=true; } }
  $("h5t").textContent=GT.g; $("h5d").textContent=GT.gd; $("gBack").textContent=HT.menu;
  $("hm5").onclick=function(){ $("pHome").hidden=true; $("pGar").hidden=false; S.gar=1; if(S.st==="end") S.st="menu"; gi=CFG.bd; gdraw(); };
  $("gBack").onclick=function(){ $("pGar").hidden=true; S.gar=0; showBoard(CFG.bd); home(true); };
  $("gP").onclick=function(){ gi=(gi+BOARDS.length-1)%BOARDS.length; gdraw(); }; [["gWp", "w", -1, WINGS], ["gWx", "w", 1, WINGS], ["gMp", "m", -1, MOTS], ["gMx", "m", 1, MOTS]].forEach(function(q){ $(q[0]).onclick=function(){ CFG[q[1]]=(CFG[q[1]]+q[2]+q[3].length)%q[3].length; saveCfg(); applyCfg(); showBoard(gi); beep(700, 0.05); gdraw(); }; }); $("gX").onclick=function(){ gi=(gi+1)%BOARDS.length; gdraw(); };
  $("gA").onclick=function(){ var b=BOARDS[gi]; if(OWN.indexOf(b.id)<0){ if(COINS<b.cost) return; COINS-=b.cost; OWN.push(b.id); try{ localStorage.setItem("lf.jeu.coins", COINS); localStorage.setItem("lf.jeu.own", JSON.stringify(OWN)); }catch(e){} ding(880); } CFG.bd=gi; saveCfg(); applyCfg(); gdraw(); };
  $("hm3").onclick=function(){ $("pHome").hidden=true; $("pMulti").hidden=false; }; $("mlBack").onclick=function(){ if(MP.on) mpLeave(); home(true); }; $("mlGo").onclick=function(){ if(CHAMP){ lset("champ", null); reloadTo("setup"); return; } home(false); };
  var hd=$("hDuel"); if(DUEL){ var ds=SPOTS.filter(function(p){ return p.id===DUEL.spot; })[0]; hd.hidden=false; $("hDt").textContent=HT.duel+DUEL.name+" : "+fmt(DUEL.t)+" · "+(ds.n[LG]||ds.n.fr); $("hDgo").textContent=HT.take; $("hDq").textContent=HT.quitD;
    $("hDgo").onclick=function(){ home(false); }; $("hDq").onclick=function(){ try{ history.replaceState(null, "", location.pathname); }catch(e){ location.hash=""; } reloadTo("home"); }; $("sPrev").style.visibility=$("sNext").style.visibility="hidden"; }
  function machSel(){ var pm=$("pMach"), bi, own=function(b){ return !b.cost || OWN.indexOf(b.id)>=0; };
    var MT={ fr:{ t:"Ta machine", l:["Planche", "Aile", "Moteur"], st:["Vitesse", "Accélération", "Maniabilité", "Stabilité"], go:"GO", bk:"‹ Globe", sz:["Grande · stable", "Moyenne", "Courte · vive"], w:["Grande · stable", "Moyenne", "Petite · course"], m:["Éco", "Standard", "Puissant"] },
      en:{ t:"Your machine", l:["Board", "Wing", "Motor"], st:["Speed", "Acceleration", "Handling", "Stability"], go:"GO", bk:"‹ Globe", sz:["Long · stable", "Medium", "Short · lively"], w:["Large · stable", "Medium", "Small · race"], m:["Eco", "Standard", "Powerful"] },
      es:{ t:"Tu máquina", l:["Tabla", "Ala", "Motor"], st:["Velocidad", "Aceleración", "Manejo", "Estabilidad"], go:"GO", bk:"‹ Globo", sz:["Larga · estable", "Mediana", "Corta · viva"], w:["Grande · estable", "Mediana", "Pequeña · carrera"], m:["Eco", "Estándar", "Potente"] } }[LG] || null;
    if(!MT) MT={ t:"Ta machine", l:["Planche", "Aile", "Moteur"], st:["Vitesse", "Accélération", "Maniabilité", "Stabilité"], go:"GO", bk:"‹ Globe", sz:["Grande · stable", "Moyenne", "Courte · vive"], w:["Grande · stable", "Moyenne", "Petite · course"], m:["Éco", "Standard", "Puissant"] };
    $("pMap").hidden=true; pm.hidden=false; S.gar=1; $("mcT").textContent=MT.t; $("mcGo").textContent=MT.go; $("mcBk").textContent=MT.bk;
    function row(n, name, sub, f){ return '<div class="mcrow"><small>'+MT.l[n]+'</small><button data-d="-1" data-r="'+n+'">‹</button><div><b>'+name+'</b><i>'+sub+'</i></div><button data-d="1" data-r="'+n+'">›</button></div>'; }
    function draw(){ var b=BOARDS[CFG.bd], w=WINGS[CFG.w], m=MOTS[CFG.m], v=[b.top*w.top*m.top, b.acc*m.acc/1.39, b.tr*w.tr/1.32, (2.04-b.tr*w.tr)/1.3];
      $("mcR").innerHTML=row(0, b.n, MT.sz[b.L>=0.8 ? 0 : b.L>=0.72 ? 1 : 2])+row(1, MT.w[CFG.w], "")+row(2, MT.m[CFG.m], topKmh()+" km/h max");
      $("mcB").innerHTML=MT.st.map(function(t, n){ var p=Math.max(8, Math.min(100, Math.round(v[n]*100))); return '<div class="rsbar"><span>'+t+'</span><i><b style="width:'+p+'%"></b></i><em>'+p+'</em></div>'; }).join("");
      [].forEach.call($("mcR").querySelectorAll("button"), function(x){ x.onclick=function(){ var r=+x.getAttribute("data-r"), d=+x.getAttribute("data-d"); if(r===0){ var k=CFG.bd; for(var t=0;t<BOARDS.length;t++){ k=(k+d+BOARDS.length)%BOARDS.length; if(own(BOARDS[k])) break; } CFG.bd=k; } else if(r===1) CFG.w=(CFG.w+d+3)%3; else CFG.m=(CFG.m+d+3)%3; saveCfg(); applyCfg(); try{ beep(640, 0.04); }catch(e){} draw(); }; }); }
    $("mcGo").onclick=function(){ pm.hidden=true; S.gar=0; if(window.__mapGo) window.__mapGo(); };
    $("mcBk").onclick=function(){ pm.hidden=true; S.gar=0; $("pMap").hidden=false; };
    draw(); }
  window.__machSel=machSel;
  function riderSel(done){ var O=[0, 1, 3, 5, 2, 4], i=Math.max(0, O.indexOf(CFG.p)), p0=$("pRider");
    var RS={ fr:{ t:"Choisis ton rider", go:"Choisir", st:["Vitesse", "Puissance", "Agilité", "Technique"], lv:["Moyen", "Moyen", "Très fort", "Fort", "Le plus fort", "Expert"], nm:["Le rider", "La rideuse", "Jerem", "Jade Morer", "Charly Most", "David Mailfert"] },
      en:{ t:"Choose your rider", go:"Choose", st:["Speed", "Power", "Agility", "Skill"], lv:["Average", "Average", "Very strong", "Strong", "The strongest", "Expert"], nm:["The rider", "The rider", "Jerem", "Jade Morer", "Charly Most", "David Mailfert"] },
      es:{ t:"Elige tu rider", go:"Elegir", st:["Velocidad", "Potencia", "Agilidad", "Técnica"], lv:["Medio", "Medio", "Muy fuerte", "Fuerte", "El más fuerte", "Experto"], nm:["El rider", "La rider", "Jerem", "Jade Morer", "Charly Most", "David Mailfert"] } }[LG] || null;
    if(!RS) RS={ t:"Choisis ton rider", go:"Choisir", st:["Vitesse", "Puissance", "Agilité", "Technique"], lv:["Moyen", "Moyen", "Très fort", "Fort", "Le plus fort", "Expert"], nm:["Le rider", "La rideuse", "Jerem", "Jade Morer", "Charly Most", "David Mailfert"] };
    var ST=[[58, 60, 64, 55], [57, 55, 70, 58], [84, 82, 80, 86], [70, 66, 86, 74], [96, 95, 90, 97], [78, 80, 72, 82]], IM=[null, null, "rider4", "rider5", "rider6", "rider7"], ST5=[2, 2, 4, 3, 5, 4];
    $("rsT").textContent=RS.t; $("rsGo").textContent=RS.go; p0.hidden=false; $("pHome").hidden=true; $("pStart").hidden=true; S.setup=1; S.tabR=1; S.rsel=1;
    function show(){ var k=O[i]; if(CFG.p!==k){ CFG.p=k; saveCfg(); applyCfg(); }
      $("rsNm").textContent=RS.nm[k]; $("rsL").textContent=RS.lv[k]; var st=""; for(var n=0;n<5;n++) st+=n<ST5[k] ? "★" : "☆"; $("rsS").textContent=st;
      var im=$("rsI"); if(IM[k]){ im.src=IM[k]+"/photo.jpg"; im.hidden=false; } else im.hidden=true;
      $("rsB").innerHTML=RS.st.map(function(t, n){ return '<div class="rsbar"><span>'+t+'</span><i><b style="width:'+ST[k][n]+'%"></b></i><em>'+ST[k][n]+'</em></div>'; }).join("");
      $("rsD").innerHTML=O.map(function(q, n){ return '<i'+(n===i ? ' class="on"' : '')+'></i>'; }).join("");
      $("rsP").style.visibility=i>0 ? "visible" : "hidden"; $("rsN").style.visibility=i<O.length-1 ? "visible" : "hidden"; }
    function go(d){ var j=Math.max(0, Math.min(O.length-1, i+d)); if(j===i) return; i=j; try{ beep(600+i*80, 0.05); }catch(e){} show(); }
    $("rsP").onclick=function(e){ e.stopPropagation(); go(-1); }; $("rsN").onclick=function(e){ e.stopPropagation(); go(1); };
    var x0=null; p0.onpointerdown=function(e){ x0=e.clientX; }; p0.onpointerup=function(e){ if(x0===null) return; var dx=e.clientX-x0; x0=null; if(Math.abs(dx)>45) go(dx<0 ? 1 : -1); };
    $("rsGo").onclick=function(e){ e.stopPropagation(); try{ audio(); }catch(e2){} p0.hidden=true; S.rsel=0; S.tabR=0; if(window.__cfgDraw) window.__cfgDraw(); if(done) done(); else home(true); };
    show(); }
  if(scr==="go"){ $("pHome").hidden=true; $("pStart").hidden=true; S.setup=1; setTimeout(startNow, 700); } else home(scr!=="setup"); })();
$("bAgain").onclick=function(){ if(MP.on){ mpLobby(); return; } if(S.cNext==="next"){ champGo(CHAMP.round); return; } if(S.cNext==="menu"){ reloadTo("home"); return; } audio(); if(S.tilt) askTilt(); reset(); };
(function(){ var b=$("bChamp"), inf=$("chI"); if(CHAMP){ b.textContent=CT.quit; inf.textContent=CT.champ.split(" · ")[0]+" · "+CT.rnd.toLowerCase()+" "+(CHAMP.round+1)+" / 8 · "+CHAMP.pts[0]+" "+CT.pts; $("sPrev").style.visibility=$("sNext").style.visibility="hidden"; b.onclick=function(){ lset("champ", null); reloadTo("home"); }; }
  else { b.style.display="none"; inf.style.display="none"; b.textContent=CT.champ; inf.textContent=""; b.onclick=function(){ lset("champ", { on:1, round:0, pts:[0, 0, 0, 0, 0, 0] }); champGo(0); }; } })();
$("bRe").onclick=function(){ audio(); reset(); }; $("bCam").onclick=nextCam; $("bCam").textContent="🎥";
$("bSnd").onclick=function(){ sndOn=!sndOn; this.style.opacity=sndOn?1:0.45; if(AU) AU.mg.gain.value=sndOn ? 0.9 : 0; else audio(); };
function toApp(){ try{ location.replace("../index.html"); }catch(e){ location.href="../index.html"; } }
function quit(){ if($("pHome").hidden){ try{ if(MP.on) mpLeave(); }catch(e){} reloadTo("home"); } else toApp(); } /* en course : retour au menu du jeu ; au menu : retour à l'appli */
$("bQuit").onclick=$("bBack").onclick=function(){ document.body.classList.remove("inrp"); quit(); };
$("bReplay").textContent="▶ Replay"; $("bReplay").onclick=rpPlay; $("bRp").onclick=rpStop;
$("rem").addEventListener("pointerdown", function(e){ audio(); nextMode(); e.preventDefault(); e.stopPropagation(); });

/* ---------- textes ---------- */
$("tTitle").textContent=TX.title; $("tIntro").textContent=TX.intro; $("bGo").textContent=TX.go; $("tHow").textContent=TX.how; $("bAgain").textContent=TX.again; $("bBack").textContent=TX.back; $("gazT").textContent=TX.gaz;
$("tMed").innerHTML="<span>● "+TX.gold+" "+fmt(MED[0])+"</span><span>● "+TX.silver+" "+fmt(MED[1])+"</span><span>● "+TX.bronze+" "+fmt(MED[2])+"</span>";
(function(){ var id=lget("brand"), i=0; BRANDS.forEach(function(b, k){ if(b.id===id) i=k; }); setBrand(i); })();
(function(){ var i=SPOTS.indexOf(SP), tm=0; function show(){ var p=SPOTS[i]; $("spN").textContent="📍 "+(p.n[LG]||p.n.fr); $("spD").textContent=CHAMP ? TX.spotNote : CT.map; } show();
  function go(d){ i=(i+d+SPOTS.length)%SPOTS.length; show(); try{ localStorage.setItem("lf.jeu.spot", SPOTS[i].id); }catch(e){} clearTimeout(tm); tm=setTimeout(function(){ reloadTo(); }, 900); }
  $("sPrev").onclick=function(){ go(-1); }; $("sNext").onclick=function(){ go(1); };
  /* carte des spots : globe 3D Lite Foil. Continents dessinés à la main par nous (contours simplifiés, style jeu), aucune donnée de tiers. */
  var GEO={ canet:[42.70, 3.03, "🏖"], nice:[43.69, 7.27, "⛱"], monaco:[43.74, 7.42, "🏙"], egypte:[27.25, 33.82, "🏜"], martinique:[14.62, -61.05, "🌋"], guadeloupe:[16.25, -61.55, "🏝"], angleterre:[50.75, -1.30, "🏰"], usa:[25.77, -80.13, "🌴"], dubai:[25.20, 55.27, "🌇"] }, sel=i, mw=$("mapW"), btn={};
  var LAND=[[[-168,66],[-162,70],[-140,70],[-125,70],[-95,72],[-80,73],[-62,66],[-55,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,25.2],[-81.5,25.3],[-82.6,28.5],[-85,30],[-90,29.2],[-97,26],[-97,22],[-92,18.5],[-87,21.5],[-88,15.8],[-83.5,15],[-83,10],[-77.5,8.5],[-80,7.2],[-85.5,10.5],[-92,14.5],[-105,20],[-110,23],[-112.5,30],[-117,32.5],[-124,40],[-124.5,48],[-130,55],[-140,60],[-152,58.5],[-165,60.5]],
   [[-50,60],[-42,60],[-20,70],[-18,80],[-35,83.5],[-60,82],[-72,77],[-55,68]],
   [[-77.5,8.5],[-72,12],[-62,10.5],[-50,2],[-35,-5],[-39,-15],[-48,-26],[-58,-35],[-65,-41],[-68,-52],[-74,-52],[-73.5,-40],[-71.5,-30],[-70.3,-18],[-76,-14],[-81,-5],[-80,0],[-77.5,4]],
   [[-9.5,36.9],[-9.4,43],[-2,43.4],[-4.5,48],[1.5,50.5],[4,51.5],[5,53],[8.5,57],[10.5,54.5],[12.5,54.5],[21,55],[24,60],[22,65],[17,62.5],[12,59],[5.5,58],[5,62],[15,69],[28,71],[40,67],[60,69],[70,73],[90,76],[110,77],[130,72],[150,71],[170,70],[180,68],[178,64],[163,60],[156,57],[156,51],[142,54],[140,47],[132,43],[129,35],[126,37],[122,40],[118,38],[122,31],[120,25],[110,20.5],[108,16],[109,12],[105,8.6],[100,13],[100.5,7],[103.5,1.3],[98,8],[97.5,17],[92,22],[88,22],[80,15],[77.5,8],[73,17],[72.5,22],[66.5,25],[57,25.5],[56.4,26.4],[51,30],[48,30],[50,26.5],[51.5,24.3],[54.5,24.2],[56.4,24.8],[59.8,22.5],[57,18.8],[52,16],[44,12.7],[43,15],[39,22],[35,28],[34.5,27.8],[32.6,29.9],[32.3,31.3],[34.5,31.5],[35.9,35.5],[36,36.8],[29,36.5],[26.5,39.3],[26.3,40.7],[23.5,40.3],[24,37.5],[21.5,37],[20,40],[19.4,42],[13.6,45.7],[12.3,44.5],[16,41.5],[18.5,40.1],[16,38],[15.6,40],[12,41.7],[10.3,43.8],[8.5,44.3],[7.5,43.8],[6,43.1],[4.5,43.4],[3.1,43],[3.2,41.9],[0.6,40.6],[0,38.8],[-0.7,37.6],[-2.2,36.7],[-5.6,36]],
   [[-17,21],[-16.6,12.5],[-12.5,7.5],[-7.5,4.4],[2,6.3],[9,4],[9.3,-1],[13,-8.5],[11.8,-17],[15,-27],[18.4,-34],[25,-34],[32.5,-27],[35.5,-21],[40.5,-15],[39.5,-5],[44,0],[51,11.5],[43.3,11.8],[38.5,18],[37.2,21.5],[35.6,23.9],[34.3,26.5],[33.9,27.2],[32.6,29.9],[32.3,31.3],[29,30.9],[25,31.7],[20,30.8],[19,30.3],[15.2,32.3],[11.1,33.2],[10.3,36.9],[3,36.8],[-2,35.1],[-5.9,35.8],[-9.8,31],[-13.2,27.7]],
   [[-5.7,50.1],[1.3,51.2],[1.7,52.7],[0.2,53.5],[-1.8,55.7],[-2.1,57.7],[-5,58.6],[-6.2,56.5],[-4.9,54.8],[-3.1,53.3],[-4.7,52.6],[-5.3,51.7],[-3.2,51.4]],
   [[-6,52.1],[-6,54.5],[-8,55.2],[-10.2,54],[-9.8,51.6]],[[-24,64],[-14,64.5],[-15,66.3],[-22.5,66.4]],
   [[113.5,-22],[122,-17.5],[130,-12.3],[136.8,-12],[142,-10.8],[146,-19],[153.3,-25],[150,-37.5],[141,-38.3],[135.5,-35],[129,-31.7],[115,-34.3]],
   [[130.5,31.2],[135,33.8],[140.5,35.5],[141.9,39.5],[141.5,45.4],[140.1,41.4],[139.5,38],[133,35.5]],
   [[109.5,1.8],[117,7],[119,1],[116,-4],[110.2,-2.9]],[[95.3,5.5],[106,-5.9],[104,-4],[98,2.2]],[[131,-1],[141,-2.5],[150.5,-10.5],[141,-9],[138,-8.3]],
   [[43.5,-25.5],[47.2,-25],[50.4,-15.5],[49.3,-12],[44,-17]],[[-85,21.9],[-74.2,20.1],[-77.7,19.9],[-82,22.7]],[[-74.4,18.4],[-68.4,18.5],[-70,19.9],[-73,19.9]],
   [[172.7,-34.5],[178.5,-37.7],[174.6,-41.3],[171,-46],[166.6,-46.2],[172,-41]],[[-61.2,14.4],[-60.8,14.4],[-61,14.9],[-61.25,14.85]],[[-61.8,16],[-61.2,16.1],[-61.6,16.5],[-61.8,16.35]],[[-180,-72],[180,-72],[180,-90],[-180,-90]]];
  var GL=null;
  function gInit(){ if(GL) return GL; var W=2048, Hh=1024, cv=document.createElement("canvas"); cv.width=W; cv.height=Hh; var x=cv.getContext("2d");
    var og=x.createLinearGradient(0, 0, 0, Hh); og.addColorStop(0, "#0a4a7a"); og.addColorStop(0.5, "#0d6ea3"); og.addColorStop(1, "#0a4a7a"); x.fillStyle=og; x.fillRect(0, 0, W, Hh);
    function P(q){ return [(q[0]+180)/360*W, (90-q[1])/180*Hh]; }
    function path(pl){ x.beginPath(); pl.forEach(function(q, n){ var p=P(q); if(n) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); }
    x.lineJoin="round"; LAND.forEach(function(pl){ path(pl); x.strokeStyle="rgba(80,230,225,.35)"; x.lineWidth=26; x.stroke(); x.strokeStyle="rgba(120,240,230,.5)"; x.lineWidth=12; x.stroke(); });
    LAND.forEach(function(pl, li){ path(pl); x.fillStyle=(li===1 || li===LAND.length-1) ? "#e8f2f4" : "#7ec96a"; x.fill(); x.strokeStyle="#f3e2a8"; x.lineWidth=3.5; x.stroke(); });
    for(var k=0;k<2600;k++){ var rx=Math.random()*W, ry=Math.random()*Hh; var d=x.getImageData(rx|0, ry|0, 1, 1).data; if(d[1]>150 && d[0]<160){ x.fillStyle="rgba(40,120,60,"+(0.15+Math.random()*0.25)+")"; x.beginPath(); x.arc(rx, ry, 2+Math.random()*6, 0, 6.3); x.fill(); } }
    var gc=document.createElement("canvas"); mw.innerHTML=""; mw.appendChild(gc); gc.style.cssText="position:absolute;inset:0;width:100%;height:100%;touch-action:none";
    var R=new T.WebGLRenderer({ canvas:gc, antialias:true, alpha:true }); R.setPixelRatio(Math.min(2, window.devicePixelRatio||1)); R.outputEncoding=T.sRGBEncoding;
    var SC=new T.Scene(), CAM=new T.PerspectiveCamera(32, 1, 0.1, 50); CAM.position.set(0, 0, 4.6);
    SC.add(new T.HemisphereLight(0xdff6ff, 0x0b2a44, 0.9)); var sl=new T.DirectionalLight(0xffffff, 0.9); sl.position.set(-3, 2.5, 4); SC.add(sl);
    var tx=new T.CanvasTexture(cv); tx.encoding=T.sRGBEncoding; try{ tx.anisotropy=Math.min(8, R.capabilities.getMaxAnisotropy()); }catch(e){}
    var grp=new T.Group(); SC.add(grp); grp.rotation.order="XYZ"; grp.add(new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.MeshStandardMaterial({ map:tx, roughness:0.75, metalness:0 })));
    var at=new T.Mesh(new T.SphereGeometry(1.09, 64, 48), new T.ShaderMaterial({ transparent:true, side:T.BackSide, depthWrite:false, blending:T.AdditiveBlending, vertexShader:"varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader:"varying vec3 vN; void main(){ float k=pow(0.72-dot(vN, vec3(0.,0.,1.)), 3.); gl_FragColor=vec4(0.3,0.9,1.0,1.)*k*1.6; }" })); SC.add(at);
    function v3(lat, lon){ var ph=(lon+180)/360*Math.PI*2, th=(90-lat)/180*Math.PI; return new T.Vector3(-Math.cos(ph)*Math.sin(th), Math.cos(th), Math.sin(ph)*Math.sin(th)); }
    var pins={}; SPOTS.forEach(function(p){ var g=GEO[p.id]; if(!g) return; var v=v3(g[0], g[1]), m=new T.Mesh(new T.SphereGeometry(0.018, 12, 8), new T.MeshBasicMaterial({ color:0xffd21e })); m.position.copy(v).multiplyScalar(1.012); grp.add(m); pins[p.id]={ v:v, m:m }; });
    GL={ R:R, SC:SC, CAM:CAM, grp:grp, pins:pins, v3:v3, rx:0.5, ry:0, trx:0.5, try_:0, dist:4.6, tdist:4.6, on:false, drag:null };
    var dn=null; gc.addEventListener("pointerdown", function(e){ dn={ x:e.clientX, y:e.clientY, rx:GL.trx, ry:GL.try_, t:Date.now() }; try{ gc.setPointerCapture(e.pointerId); }catch(e2){} });
    gc.addEventListener("pointermove", function(e){ if(!dn || GL.pz) return; var k=2.2/Math.max(200, gc.clientWidth)*(GL.dist/4.6); GL.try_=dn.ry+(e.clientX-dn.x)*k; GL.trx=Math.max(-1.3, Math.min(1.3, dn.rx+(e.clientY-dn.y)*k)); });
    var tp={}; function pd(){ var k=Object.keys(tp); if(k.length<2) return 0; var a=tp[k[0]], b=tp[k[1]]; return Math.hypot(a.x-b.x, a.y-b.y); }
    gc.addEventListener("pointerdown", function(e){ tp[e.pointerId]={ x:e.clientX, y:e.clientY }; if(Object.keys(tp).length===2){ GL.pz={ d:pd(), t:GL.tdist }; dn=null; } }, true);
    gc.addEventListener("pointermove", function(e){ if(tp[e.pointerId]) tp[e.pointerId]={ x:e.clientX, y:e.clientY }; if(GL.pz && Object.keys(tp).length===2){ var d=pd(); if(d>10) GL.tdist=Math.max(1.3, Math.min(7, GL.pz.t*GL.pz.d/d)); } }, true);
    function up(e){ delete tp[e.pointerId]; if(Object.keys(tp).length<2) GL.pz=null; dn=null; } gc.addEventListener("pointerup", up); gc.addEventListener("pointercancel", up);
    gc.addEventListener("wheel", function(e){ e.preventDefault(); GL.tdist=Math.max(1.3, Math.min(7, GL.tdist*Math.exp(e.deltaY*0.0015))); }, { passive:false });
    GL.zoom=function(f){ GL.tdist=Math.max(1.3, Math.min(7, GL.tdist*f)); }; window.__gz=GL.zoom;
    return GL; }
  function gFocus(id){ var g=gInit(), q=GEO[id]; if(!q) return; var v=g.v3(q[0], q[1]); var ry=Math.atan2(-v.x, v.z); while(ry-g.try_>Math.PI) ry-=Math.PI*2; while(ry-g.try_<-Math.PI) ry+=Math.PI*2; g.try_=ry; g.trx=q[0]/180*Math.PI; var asp=mw.clientWidth/Math.max(1, mw.clientHeight); g.tdist=Math.max(2.7, Math.min(6, 0.95/(0.287*asp))); }
  function gLoop(){ var g=GL; if(!g || !g.on) return; requestAnimationFrame(gLoop); var w=mw.clientWidth, hh=mw.clientHeight; if(g.w!==w || g.h!==hh){ g.w=w; g.h=hh; g.R.setSize(w, hh, false); g.CAM.aspect=w/Math.max(1, hh); g.CAM.updateProjectionMatrix(); }
    g.rx+=(g.trx-g.rx)*0.08; g.ry+=(g.try_-g.ry)*0.08; g.dist+=(g.tdist-g.dist)*0.06; g.grp.rotation.set(g.rx, g.ry, 0); g.CAM.position.set(0, 0, g.dist); g.CAM.lookAt(0, 0, 0); g.grp.updateMatrixWorld(true);
    var t=performance.now()/1000; SPOTS.forEach(function(p, n){ var pi=g.pins[p.id], b=btn[p.id]; if(!pi || !b) return; var wp=pi.v.clone().multiplyScalar(1.02).applyMatrix4(g.grp.matrixWorld), nv=wp.clone().normalize(), cd=g.CAM.position.clone().normalize(), vis=nv.dot(cd)>0.18;
      var sp=wp.clone().project(g.CAM); b.style.left=((sp.x+1)/2*100)+"%"; b.style.top=((1-sp.y)/2*100)+"%"; b.style.opacity=vis ? 1 : 0; b.style.pointerEvents=vis ? "auto" : "none"; pi.m.scale.setScalar(n===sel ? 1.6+Math.sin(t*5)*0.3 : 1); pi.m.material.color.setHex(n===sel ? 0xffd21e : 0x35e0d4); });
    mw.classList.toggle("zm", g.dist<2.3); g.R.render(g.SC, g.CAM); }
  function drawMapW(){ gInit(); setTimeout(function(){ if(window.__flow) $("mGo").textContent=LG==="fr" ? "Partir" : LG==="es" ? "Salir" : "Go"; }, 0); for(var k in btn) btn[k].className="pin"+(k===SPOTS[sel].id ? " on" : ""); var p=SPOTS[sel]; $("mSel").textContent=p.n[LG]||p.n.fr; $("mGo").textContent=p===SP ? "OK" : (LG==="fr" ? "Y aller" : LG==="es" ? "Ir" : "Go");
    var ch=$("mChips"); if(ch){ ch.innerHTML=""; SPOTS.forEach(function(q, n){ var c=document.createElement("button"); c.className=n===sel ? "on" : ""; c.textContent=(GEO[q.id] ? GEO[q.id][2]+" " : "")+(q.n[LG]||q.n.fr).split(" · ")[0]; c.onclick=function(){ sel=n; drawMapW(); }; ch.appendChild(c); if(n===sel) setTimeout(function(){ try{ c.scrollIntoView({ inline:"center", block:"nearest", behavior:"smooth" }); }catch(e){} }, 30); }); }
    gFocus(p.id); if(!GL.on){ GL.on=true; gLoop(); } }
  gInit(); SPOTS.forEach(function(p, n){ var q=GEO[p.id]; if(!q) return; var b=document.createElement("button"); b.innerHTML='<i>'+q[2]+'</i><b>'+(p.n[LG]||p.n.fr).split(" · ")[0]+'</b>'; b.onclick=function(){ sel=n; drawMapW(); }; btn[p.id]=b; mw.appendChild(b); });
  new MutationObserver(function(){ if($("pMap").hidden && GL) GL.on=false; }).observe($("pMap"), { attributes:true, attributeFilter:["hidden"] });
  $("mGo").onclick=function(){ var fl=window.__flow; if(SPOTS[sel]===SP){ $("pMap").hidden=true; if(fl && window.__startNow) window.__startNow(); return; } try{ localStorage.setItem("lf.jeu.spot", SPOTS[sel].id); }catch(e){} reloadTo(fl ? "go" : undefined); };
  window.__mapGo=function(){ $("mGo").onclick(); };
  window.__openMap=function(){ sel=SPOTS.indexOf(SP); if(sel<0) sel=0; drawMapW(); $("pMap").hidden=false; var mb=$("mMach"); if(mb){ mb.hidden=false; mb.textContent=LG==="fr" ? "⚙ Machine" : LG==="es" ? "⚙ Máquina" : "⚙ Machine"; mb.onclick=function(){ if(window.__machSel) window.__machSel(); }; } $("mGo").textContent=LG==="fr" ? "Partir" : LG==="es" ? "Salir" : "Go"; };
  $("mT").textContent=CT.mapT; $("spN").parentNode.onclick=function(){ if(CHAMP || DUEL) return; drawMapW(); $("pMap").hidden=false; }; $("mClose").onclick=function(){ $("pMap").hidden=true; if(window.__flow){ window.__flow=0; reloadTo("home"); } };
  (function(){ var rb=$("bRear"); function on(e){ e.preventDefault(); e.stopPropagation(); S.rear=1; } function off(e){ if(e) e.preventDefault(); S.rear=0; } ["pointerdown", "touchstart"].forEach(function(ev){ rb.addEventListener(ev, on, { passive:false }); }); ["pointerup", "pointercancel", "pointerleave", "touchend", "touchcancel"].forEach(function(ev){ rb.addEventListener(ev, off, { passive:false }); }); })();
  $("bJump").textContent=JT.j; ["pointerdown", "touchstart"].forEach(function(ev){ $("bJump").addEventListener(ev, function(e){ e.preventDefault(); e.stopPropagation(); S.jq=0.5; jumpPress(); }, { passive:false }); });
  $("bItem").onclick=useItem; ["pointerdown", "touchstart"].forEach(function(ev){ $("bItem").addEventListener(ev, function(e){ e.preventDefault(); e.stopPropagation(); useItem(); }, { passive:false }); }); })();
(function(){ var box=$("cfg"); function chip(k){ var c=COLS[k][CFG[k]] || BR.c; return '<span style="display:inline-block;width:14px;height:14px;border-radius:50%;vertical-align:-2px;margin-left:6px;border:1px solid rgba(255,255,255,.6);background:#'+("00000"+c.toString(16)).slice(-6)+'"></span>'; }
  window.__cfgDraw=function(){ draw(); }; function draw(){ box.innerHTML=""; ["c","r","b","vl","w","m","bc","p","ve"].forEach(function(k){ if((CHAMP && (k==="c" || k==="r")) || (DUEL && k==="c")) return; if(k==="vl" && !(CFG.b===4 || CFG.b===6)) return; var b=document.createElement("button"), col=!!COLS[k]; b.setAttribute("data-g", k==="vl" || ("crb".indexOf(k)>=0 && k.length===1) ? "c" : (k==="w" || k==="m" || k==="bc") ? "m" : "r"); /* p = choix du personnage, rangé avec le rider */ if(col) b.innerHTML=CT[k]+chip(k); else { var pt=String(CT[k][CFG[k]]).split(" : "); b.innerHTML=pt.length>1 ? "<small>"+pt[0]+"</small><b>"+pt[1]+"</b>" : "<b>"+pt[0]+"</b>"; } if(!col) b.className="w";
      if(k==="p" && CFG.p===2){ var ims="width:58px;height:58px;border-radius:12px;object-fit:cover;display:block;margin:0 auto 4px;border:2px solid rgba(255,255,255,.75)"; b.innerHTML='<img src="rider4/avatar.jpg" alt="" style="'+ims+'"><img src="rider4/photo.jpg" alt="" style="'+ims+'"><small>'+String(CT.p[2]).split(" : ")[0].split(": ")[0]+'</small><b>Jerem <span title="Belgique" style="display:inline-block;width:20px;height:14px;vertical-align:-1px;border-radius:2px;background:linear-gradient(90deg,#111 0 33.3%,#fdda24 33.3% 66.6%,#ef3340 66.6%)"></span></b>'; } /* Jerem : avatar 3D au-dessus, vraie photo dessous, drapeau belge */
      if(k==="p" && CFG.p===3){ var im2="width:58px;height:58px;border-radius:12px;object-fit:cover;display:block;margin:0 auto 4px;border:2px solid rgba(255,255,255,.75)"; b.innerHTML='<img src="rider5/avatar.jpg" alt="" style="'+im2+'"><img src="rider5/photo.jpg" alt="" style="'+im2+'"><small>'+String(CT.p[3]).split(" : ")[0].split(": ")[0]+'</small><b>Jade Morer <span title="France" style="display:inline-block;width:20px;height:14px;vertical-align:-1px;border-radius:2px;background:linear-gradient(90deg,#0055a4 0 33.3%,#fff 33.3% 66.6%,#ef4135 66.6%)"></span></b>'; } /* Jade Morer : avatar 3D, vraie photo, drapeau français */
      if(k==="p" && CFG.p===4){ var im3="width:58px;height:58px;border-radius:12px;object-fit:cover;display:block;margin:0 auto 4px;border:2px solid rgba(255,255,255,.75)"; b.innerHTML='<img src="rider6/avatar.jpg" alt="" style="'+im3+'"><img src="rider6/photo.jpg" alt="" style="'+im3+'"><small>'+String(CT.p[4]).split(" : ")[0].split(": ")[0]+'</small><b>Charly Most</b>'; } /* Charly Most : avatar 3D au-dessus, vraie photo dessous */
      if(k==="p" && CFG.p===5){ var im4="width:58px;height:58px;border-radius:12px;object-fit:cover;display:block;margin:0 auto 4px;border:2px solid rgba(255,255,255,.75)"; b.innerHTML='<img src="rider7/avatar.jpg" alt="" style="'+im4+'"><img src="rider7/photo.jpg" alt="" style="'+im4+'"><small>'+String(CT.p[5]).split(" : ")[0].split(": ")[0]+'</small><b>David Mailfert</b>'; }
      b.onclick=function(){ CFG[k]=(CFG[k]+1)%(col ? COLS[k].length : CT[k].length); saveCfg(); if(k==="c"){ b.textContent=CT.c[CFG.c]; setTimeout(function(){ reloadTo(); }, 500); return; } applyCfg(); draw(); }; box.appendChild(b); }); }
  draw(); $("bPrev").addEventListener("click", draw); $("bNext").addEventListener("click", draw); })();
$("bPrev").onclick=function(){ setBrand(BRANDS.indexOf(BR)-1); }; $("bNext").onclick=function(){ setBrand(BRANDS.indexOf(BR)+1); };
S.tilt=touch && lget("tilt")!==false; if(!touch) $("bTilt").hidden=true; tiltLabel();

/* ---------- physique ---------- */
/* courants : bandes d'eau vive qui accélèrent quand on passe dessus */
var CUR=[], curTex=(function(){ var cv=document.createElement("canvas"); cv.width=64; cv.height=64; var x=cv.getContext("2d"); x.strokeStyle="#ffffff"; x.lineWidth=9; x.lineCap="round"; x.lineJoin="round"; for(var k=0;k<2;k++){ x.beginPath(); x.moveTo(10, 28+k*32); x.lineTo(32, 8+k*32); x.lineTo(54, 28+k*32); x.stroke(); } var t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(1, 3); return t; })();
(function(){ var mat=new T.MeshBasicMaterial({ map:curTex, color:0x7ffff0, transparent:true, opacity:0.75, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide }), geo=new T.PlaneGeometry(4.6, 11);
  for(var i=1;i<gates.length-1;i+=2){ var A=gates[i], B=gates[i+1], nx=(A.ax-A.x)/GW, nz=(A.az-A.z)/GW, k=(i%4===1 ? 3 : -3), x=A.x+(B.x-A.x)*0.28+nx*k, z=A.z+(B.z-A.z)*0.28+nz*k, m=new T.Mesh(geo, mat);
    m.rotation.set(-Math.PI/2, 0, Math.atan2(-(B.x-A.x), -(B.z-A.z))); m.position.set(x, 0.22, z); m.renderOrder=3; scene.add(m); CUR.push({ x:x, z:z, t:0, m:m }); } })();
function step(dt){
  if(TRI.run){ triStep(dt); return; }
  botsStep(dt); bump(dt); battleStep(dt); if(MP.on) mpSend(dt);
  if(S.boost>0 && !battleOn()) S.boost-=dt; if(S.boost>0 && S.st==="run") splash(S.x+Math.sin(S.hd)*1.2, 0.3, S.z+Math.cos(S.hd)*1.2, 0, 0, 7, 4.5); curTex.offset.y-=dt*1.6;
  var jb=$("bJump"), jshow=touch && S.st==="run"; if(jb.hidden===jshow){ jb.hidden=!jshow; $("bRear").hidden=!jshow; if(!jshow) S.rear=0; }
  var thr=0, st=0;
  if(S.st==="run"){ thr=Math.max(tThr, (keys.ArrowUp||keys.KeyW||keys.Space) ? 1 : 0); st=(keys.ArrowLeft||keys.KeyA ? 1 : 0)-(keys.ArrowRight||keys.KeyD ? 1 : 0); if(st===0) st=-(stId!=null ? tSteer : (S.tilt && S.tiltOk ? S.tv : 0)); if(keys.ArrowDown||keys.KeyS) thr=0; if(jDn>0.2){ thr=0; S.v=Math.max(0, S.v-S.v*0.75*jDn*dt); } }
  if(S.fall>0){ thr=0; st=0; }
  var M=MODES[mode], WG=WINGS[CFG.w], MO=MOTS[CFG.m], BD=BOARDS[CFG.bd]; S.thr+=(thr-S.thr)*Math.min(1, dt*(mode===3 ? 14 : 6)); S.steer+=(st-S.steer)*Math.min(1, dt*9);
  var kmh=S.v*3.6, ut=Math.max(0, Math.min(1, (kmh-10)/6))*2; if(ut<S.u) ut=Math.min(S.u, Math.max(0, Math.min(1, (kmh-4)/5))*2); if(S.fall>0.7) ut=0;
  S.u+=Math.max(-2.2*dt, Math.min(1.25*dt, ut-S.u)); /* couché, puis à genoux, puis debout */
  var lift=Math.max(0, Math.min(1, (S.v-WG.to)/1.6)); lift=lift*lift*(3-2*lift)*Math.max(0, Math.min(1, (S.u-1.5)*2.5)); /* on ne vole que debout */
  if(S.st==="run" && !S.fall && thr<0.05 && S.thr<0.12 && S.v>5.5 && lift>0.5 && !S.jy && !S.wvOn){ S.cut+=dt; if(S.cut>0.8){ S.fall=0.001; S.fv=S.v; S.spl=0; say(TX.fall, true, 1.8); beep(140, 0.5); } } else S.cut=0;
  if(S.st==="run" && !S.fall && S.v>2 && !(S.jy>0.7) && !arenaOn() && !waveOn() && !freeOn()){ for(var bi=0;bi<gates.length-1;bi++){ var BG=gates[bi], br=(bi===0 ? 1.5 : 1.05); for(var sd=-1;sd<=1;sd+=2){ var bx=sd<0 ? BG.ax : BG.bx, bz=sd<0 ? BG.az : BG.bz, ex=S.x-bx, ez=S.z-bz, ed=Math.hypot(ex, ez);
        if(ed<br){ ed=Math.max(ed, 0.01); S.x=bx+ex/ed*(br+0.6); S.z=bz+ez/ed*(br+0.6); S.fall=0.001; S.fv=S.v; S.spl=0; S.v*=0.3; say(TX.hit, true, 1.8); beep(140, 0.4); } } } } /* toucher une bouée fait tomber */
  var rt=S.steer*0.66*WG.tr*BD.tr*(0.35+0.65*lift); S.rv+=((rt-S.roll)*26*WG.rr-S.rv*8.2)*dt; S.roll+=S.rv*dt; /* la planche s'incline avec de l'inertie, puis elle tourne */
  var tn=Math.tan(S.roll), yr=lift*9.81*tn/Math.max(S.v, 4)*0.82+(1-lift)*S.steer*0.75*Math.min(1, S.v/2+0.25); yr=Math.max(-1.25, Math.min(1.25, yr)); S.yaw+=yr*dt;
  var sl=0, ci; if(S.st==="run" && !S.fall){ if(S.v>6) for(ci=0;ci<bots.length;ci++){ var sb=bots[ci]; if(!sb.on || sb.done || sb.fall>0) continue; var sx=sb.x-S.x, sz=sb.z-S.z, sd2=Math.hypot(sx, sz); if(sd2>2.5 && sd2<15){ var sa=Math.atan2(-sx, -sz)-S.hd; sa=Math.atan2(Math.sin(sa), Math.cos(sa)); if(Math.abs(sa)<0.16) sl=1; } }
    for(ci=0;ci<CUR.length && !arenaOn() && !waveOn();ci++){ var cu=CUR[ci]; if(cu.t>0) cu.t-=dt; if(!S.jy && Math.hypot(S.x-cu.x, S.z-cu.z)<3.4){ S.boost=Math.max(S.boost, 1.6); if(!(cu.t>0)){ say("» "+JT.cu, true, 0.9); ding(990); } cu.t=2; } } }
  S.slip=sl ? Math.min(2, (S.slip||0)+dt) : Math.max(0, (S.slip||0)-dt*2); sl=S.slip>0.8; if(sl && !S.slS){ say("≋ "+JT.sl, true, 0.9); ding(784); } S.slS=sl; /* aspiration : rester dans le sillage d'un autre rider */
  var bo=S.boost>0, acc=S.thr*3.5*MO.acc*BD.acc*(bo ? 2.6 : sl ? 1.25 : 1)*(1-S.v/(M.vr*(bo ? 1.42 : sl ? 1.09 : 1)))-0.0035*S.v*S.v-(1-lift)*(0.16*S.v+0.02*S.v*S.v)-0.75*lift*tn*tn*S.v*0.11-0.05;
  acc-=(1-S.thr)*(1-S.thr)*(0.9+0.40*S.v)*lift+(1-S.thr)*(1-lift)*0.35; /* gaz relâchés : le foil freine fort */
  if(S.fall>0){ S.fall+=dt; acc-=S.v*2.0; if(S.fall>3.1){ S.fall=0; S.u=0; } }
  if(S.vent>0){ S.vent-=dt; acc-=3.2; }
  var pw=M.w*Math.pow(S.thr, 1.4)*(0.45+0.55*Math.min(1, S.v/(M.vr*0.8))); BAT.w+=(pw-BAT.w)*Math.min(1, dt*5); BAT.soc=Math.max(0.05, BAT.soc-pw*dt/3600/1554); BAT.temp+=((27+pw/4400*38)-BAT.temp)*dt*0.03; if(S.v>3){ BAT.avg+=(pw-BAT.avg)*dt*0.12; BAT.vavg+=(S.v-BAT.vavg)*dt*0.12; } if(S.v>BAT.vmax) BAT.vmax=S.v;
  S.v=Math.max(0, S.v+acc*dt); S.acc+=(acc-S.acc)*Math.min(1, dt*4);
  if(lift>0.9 && Math.abs(S.roll)>0.6 && S.v>11.5){ S.tv2=(S.tv2||0)+dt; if(S.tv2>1.6){ S.tv2=0; S.vent=0.7; say(TX.vent, true, 1.2); splash(S.x, 0.3, S.z, 0, 0, 120, 5); beep(160, 0.4); } } else S.tv2=0;
  var dh=S.yaw-S.hd; dh=Math.atan2(Math.sin(dh), Math.cos(dh)); S.hd+=dh*Math.min(1, dt*(3+lift*5)); S.px=S.x; S.pz=S.z; S.x-=Math.sin(S.hd)*S.v*dt; S.z-=Math.cos(S.hd)*S.v*dt;
  S.hgt+=((lift*0.6-0.11*lift*Math.min(1, Math.abs(tn))+(S.vent>0?-0.25:0))-S.hgt)*Math.min(1, dt*2.2); S.hgt=Math.max(0, S.hgt);
  /* saut : en vol seulement ; on passe par-dessus les bouées et les vagues ; réception gaz ouverts = petit turbo, gaz coupés ou trop penché = chute */
  var jk=(keys.KeyJ || keys.ControlLeft) ? 1 : 0; if(jk && !S.jkP) jumpPress(); S.jkP=jk; if(S.jcT>0) S.jcT-=dt; else if(!S.jy) S.jc=0;
  if(S.jq>0) S.jq-=dt; var jp=(keys.KeyJ || keys.ControlLeft || S.jq>0) ? 1 : 0; /* l'appui reste valable une demi-seconde : le saut part dès que la planche vole */
  if(jp && !S.jy && !S.fall && S.st==="run" && lift<=0.3 && S.jq>0.42) say(LG==="fr" ? "Plus vite pour sauter !" : LG==="es" ? "¡Más rápido para saltar!" : "Go faster to jump!", true, 1);
  if(jp && !S.jy && !S.fall && S.st==="run" && lift>0.3){ S.jq=0; S.jv=6.1; S.jy=0.01; S.trk=0; S.spin=0; S.jT=0; S.t40=0; beep(520, 0.12); splash(S.x, 0.3, S.z, 0, 0, 50, 4); }
  if(S.jy>0){ S.jT=(S.jT||0)+dt; if(S.jT<0.55 && !S.fall){ if(S.jc>=2 && !S.trk){ S.trk=1; S.jv+=1.5; S.sd=(S.steer||0)<0 ? -1 : 1; beep(660, 0.1); }
      if(S.jc>=3 && S.trk===1){ if(S.v*3.6>=40){ S.trk=2; S.jv+=1.3; beep(880, 0.1); } else if(!S.t40){ S.t40=1; say(LG==="fr" ? "40 km/h minimum pour le 360" : LG==="es" ? "40 km/h mínimo para el 360" : "40 km/h minimum for the 360", true, 1.3); } } }
    var tg=S.trk===2 ? 6.2832 : S.trk===1 ? 3.1416 : 0; if(tg){ var trm=(S.jv+Math.sqrt(Math.max(0, S.jv*S.jv+26*S.jy)))/13; S.spin=(S.spin||0)+(tg-(S.spin||0))*Math.min(1, dt/Math.max(0.05, trm-0.06)); }
    S.jv-=13*dt; S.jy+=S.jv*dt; if(S.jy<=0){ S.jy=0; S.jv=0; var tk=S.trk||0; S.trk=0; S.spin=0; S.jc=0; if(tk===1 && !S.fall){ S.yaw+=Math.PI; S.hd=S.yaw; S.v*=0.7; say("180 !", true, 1.2); } else if(tk===2 && !S.fall){ S.boost=Math.max(S.boost||0, 1.8); say("360 !", true, 1.4); } splash(S.x, 0.3, S.z, 0, 0, 110, 5.5); plouf(false); if(Math.abs(S.roll)<0.5){ if(S.thr>0.4){ S.boost=Math.max(S.boost, 1.1); say(JT.ld, true, 1); ding(1046); } } else if(!S.fall){ S.fall=0.001; S.fv=S.v; S.spl=0; say(TX.fall, true, 1.6); beep(140, 0.5); } } }
  if(ground(S.x, S.z)>-0.35 || (PORT && !TRI.run && !TRI.bt && PORT.hit(S.x, S.z))){ S.v=0; if(freeOn() && S.sf){ S.x=S.sf[0]; S.z=S.sf[1]; S.yaw=S.sf[2]+Math.PI; S.hd=S.yaw; S.fsT=0; } else { var g=gates[Math.max(0, S.gi-1)]; S.x=g.x-g.dx*4; S.z=g.z-g.dz*4; S.yaw=Math.atan2(-g.dx, -g.dz); S.hd=S.yaw; } S.rv=0; S.roll=0; S.px=S.x; S.pz=S.z; say(TX.land, true, 1.4); }
  if(S.st==="run"){ S.t+=dt; S.recT+=dt; if(S.recT>=0.1){ S.recT-=0.1; if(RP.length<4000){ var fr=[[S.x, S.z, S.yaw, S.roll, S.hgt, S.jy||0, S.u, S.fall||0, S.v]]; bots.forEach(function(o){ fr.push(o.on ? [o.x, o.z, o.yaw, o.roll||0, o.hgt||0, o.u||0, o.fall||0] : null); }); RP.push(fr); }
      if(S.rec.length<6000) S.rec.push([Math.round(S.x*10)/10, Math.round(S.z*10)/10, Math.round(S.yaw*100)/100, Math.round(S.roll*100)/100, Math.round(S.hgt*100)/100]); }
    if(arenaOn()){ arenaRules(dt); return; } if(waveOn()){ waveRules(dt); return; }
    if(freeOn()){ S.fsT=(S.fsT||0)+dt; if(S.fsT>1.2 && !S.fall && ground(S.x, S.z)<-1.2 && !(PORT && PORT.hit(S.x, S.z))){ S.fsT=0; S.sf=[S.x, S.z, S.yaw]; } return; }
    var G=gates[S.gi], d0=(S.px-G.x)*G.dx+(S.pz-G.z)*G.dz, d1=(S.x-G.x)*G.dx+(S.z-G.z)*G.dz;
    if(d0<0 && d1>=0){ var lat=Math.abs((S.x-G.x)*(-G.dz)+(S.z-G.z)*G.dx); if(lat<=GW+0.6){ S.gi++; ding(660); if(S.gi>=gates.length){ finish(); } } else if(lat<GW*4) say(TX.wrong, true, 1.2); } }
}

/* ---------- affichage ---------- */
var mapX=$("map").getContext("2d"), lastHud=0, slow=0, fast=0;
function drawMap(){ var x=mapX, q, i; x.clearRect(0,0,236,236); var pm=portRace(); function P(a, b){ return pm ? [118+(b+PORT.Z0+92)*0.16, 118-(a-20)*0.16] : [118+a*0.36, 118+(b-20)*0.36]; } if(pm && PORT.mini) x.drawImage(PORT.mini, 0, 0);
  x.strokeStyle="rgba(255,255,255,.55)"; x.lineWidth=3; x.lineJoin="round"; x.beginPath(); PTS.forEach(function(p, i){ var q=P(p[0], p[1]); if(i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke();
  for(i=1;i<gates.length && !freeOn();i++){ q=P(gates[i].x, gates[i].z); x.fillStyle=i===S.gi ? "#35e0d0" : i<S.gi ? "rgba(255,255,255,.3)" : "#ff8a3d"; x.beginPath(); x.arc(q[0], q[1], i===S.gi?7:4.5, 0, 7); x.fill(); }
  if(ghost.visible){ q=P(ghost.position.x, ghost.position.z); x.fillStyle="rgba(255,255,255,.7)"; x.beginPath(); x.arc(q[0], q[1], 5, 0, 7); x.fill(); }
  bots.forEach(function(b){ if(!b.on) return; q=P(b.x, b.z); x.fillStyle="#"+("00000"+b.br.c.toString(16)).slice(-6); x.strokeStyle="#fff"; x.lineWidth=1.5; x.beginPath(); x.arc(q[0], q[1], 5, 0, 7); x.fill(); x.stroke(); });
  q=P(S.x, S.z); x.save(); x.translate(q[0], q[1]); x.rotate(pm ? -S.yaw-Math.PI/2 : -S.yaw); x.fillStyle="#fff"; x.beginPath(); x.moveTo(0,-10); x.lineTo(7,8); x.lineTo(0,4); x.lineTo(-7,8); x.closePath(); x.fill(); x.restore(); }
/* écran de la télécommande Lite Foil : mode, heure, vitesse, barres de gaz, watts, batteries, volts, température */
var remX=$("rem").getContext("2d"), FN='"Barlow Condensed","Arial Narrow","Roboto Condensed",Impact,sans-serif';
function rtxt(t, x, y, px, col, al){ var c=remX; c.save(); c.translate(x, y); c.transform(0.74, 0, -0.16, 1, 0, 0); c.font="800 "+px+"px "+FN; c.fillStyle=col; c.textAlign=al||"left"; c.textBaseline="alphabetic"; c.fillText(t, 0, 0); c.restore(); }
/* LOW, MED, HIGH : écran à arc lumineux de la télécommande 1.18.9 (mêmes positions que sur le vrai écran de 240 x 280) */
function drawArc(){ var c=remX, M=MODES[mode], d=new Date(), k, a, A0=2.3561945, SP=4.712389, cap=M.b/10, fr=Math.min(cap, S.thr*cap), CX=120, CY=140, R=88;
  c.save(); c.beginPath(); if(c.roundRect) c.roundRect(0,0,240,280,36); else c.rect(0,0,240,280); c.clip(); c.fillStyle="#000"; c.fillRect(0,0,240,280);
  c.fillStyle=M.c; c.beginPath(); c.moveTo(34,12); c.lineTo(98,12); c.lineTo(90,38); c.lineTo(26,38); c.closePath(); c.fill(); rtxt(M.n, 63, 34, 25, mode===2 ? "#fff" : "#06080a", "center");
  c.strokeStyle="#8a94a3"; c.lineWidth=1.2; c.strokeRect(110,20,16,9); c.fillStyle="#8a94a3"; c.fillRect(126,23,2,3); c.fillStyle="#35e04a"; c.fillRect(112,22,10,5); c.font="700 11px system-ui,sans-serif"; c.fillStyle="#aeb7c4"; c.textAlign="left"; c.fillText("86%", 131, 29);
  rtxt((d.getHours()<10?"0":"")+d.getHours()+":"+(d.getMinutes()<10?"0":"")+d.getMinutes(), 220, 36, 26, "#fff", "right");
  c.lineCap="round"; c.lineWidth=12; c.strokeStyle="#1b1e1c"; c.beginPath(); c.arc(CX, CY, R, A0, A0+SP*cap); c.stroke();
  c.lineCap="butt"; c.lineWidth=1.2; c.strokeStyle="#33363a"; for(k=cap+0.035;k<=1.0001;k+=0.022){ a=A0+SP*k; c.beginPath(); c.moveTo(CX+(R-6)*Math.cos(a), CY+(R-6)*Math.sin(a)); c.lineTo(CX+(R+6)*Math.cos(a), CY+(R+6)*Math.sin(a)); c.stroke(); }
  if(fr>=0.012){ c.lineCap="round"; c.globalAlpha=0.22; c.lineWidth=20; c.strokeStyle=M.c; c.beginPath(); c.arc(CX, CY, R, A0, A0+SP*fr); c.stroke(); c.globalAlpha=0.45; c.lineWidth=16; c.stroke(); c.globalAlpha=1; c.lineWidth=12; c.stroke();
    a=A0+SP*fr; c.fillStyle=M.c; c.globalAlpha=0.6; c.beginPath(); c.arc(CX+R*Math.cos(a), CY+R*Math.sin(a), 8, 0, 7); c.fill(); c.globalAlpha=1; c.fillStyle="#fff"; c.beginPath(); c.arc(CX+R*Math.cos(a), CY+R*Math.sin(a), 4.5, 0, 7); c.fill(); }
  var sp=Math.round(S.v*3.6); rtxt(String(sp), 122, 172, 100, "#fff", "center"); c.font="800 11px system-ui,sans-serif"; c.fillStyle=M.c; c.textAlign="center"; c.fillText("km/h", 120, 184);
  rtxt(Math.round(BAT.w/10)*10+" W", 122, 207, 24, "#fff", "center");
  var soc=Math.round(BAT.soc*100), mn=Math.round(BAT.soc*1554/Math.max(250, BAT.avg)*60), km=Math.round(mn/60*BAT.vavg*3.6);
  rtxt(soc+"%", 26, 240, 24, soc>25 ? "#35e04a" : "#ff2d3d"); rtxt(mn+" min", 118, 240, 24, "#fff", "center"); rtxt(km+" km", 220, 240, 24, "#fff", "right");
  c.font="700 11px system-ui,sans-serif"; c.fillStyle="#aeb7c4"; c.textAlign="center"; c.fillText(Math.round(46+12.6*BAT.soc-2.2*S.thr)+" V   "+Math.round(BAT.temp)+"°C   MAX "+Math.round(BAT.vmax*3.6), 120, 259); c.restore(); }
/* Autres marques : écran neutre, volontairement différent du nôtre et qui ne copie l'écran d'aucune marque (leur dessin leur appartient). */
function drawGen(){ var c=remX, k, n=mode+1, sf="system-ui,-apple-system,Segoe UI,Roboto,sans-serif"; c.fillStyle="#101214"; c.beginPath(); if(c.roundRect) c.roundRect(4, 4, 232, 272, 26); else c.rect(4, 4, 232, 272); c.fill(); c.strokeStyle="#3a3f45"; c.lineWidth=2; c.stroke();
  c.textAlign="center"; c.fillStyle="#9aa3ab"; c.font="600 15px "+sf; c.fillText(BR.n, 120, 34);
  c.fillStyle="#f2f4f5"; c.font="700 92px "+sf; c.fillText(String(Math.round(S.v*3.6)), 120, 138); c.fillStyle="#9aa3ab"; c.font="500 16px "+sf; c.fillText("km/h", 120, 162);
  for(k=0;k<4;k++){ c.fillStyle=k<n ? "#e8eaec" : "#2b3035"; c.fillRect(52+k*36, 182, 28, 10); } c.fillStyle="#9aa3ab"; c.font="500 13px "+sf; c.fillText((LG==="fr" ? "Niveau " : LG==="es" ? "Nivel " : "Level ")+n+" / 4", 120, 212);
  c.strokeStyle="#9aa3ab"; c.lineWidth=1.5; c.strokeRect(70, 232, 44, 20); c.fillStyle="#9aa3ab"; c.fillRect(114, 238, 3, 8); c.fillStyle=BAT.soc>0.2 ? "#e8eaec" : "#e0483a"; c.fillRect(73, 235, 38*Math.max(0, Math.min(1, BAT.soc)), 14);
  c.fillStyle="#f2f4f5"; c.font="600 17px "+sf; c.textAlign="left"; c.fillText(Math.round(BAT.soc*100)+" %", 126, 248); }
function drawRem(){ var c=remX, M=MODES[mode], d=new Date(), i; c.setTransform(2,0,0,2,0,0); c.clearRect(0,0,240,280); if(!BR.logo){ drawGen(); return; } if(mode<3){ drawArc(); return; }
  c.save(); c.beginPath(); if(c.roundRect) c.roundRect(0,0,240,280,36); else c.rect(0,0,240,280); c.clip(); c.fillStyle="#000"; c.fillRect(0,0,240,280);
  c.fillStyle=M.c; c.beginPath(); c.moveTo(0,0); c.lineTo(240,0); c.lineTo(240,52); c.lineTo(134,52); c.lineTo(114,34); c.lineTo(0,34); c.closePath(); c.fill();
  rtxt(M.n, 36, 28, 27, "#06080a"); rtxt((d.getHours()<10?"0":"")+d.getHours()+":"+(d.getMinutes()<10?"0":"")+d.getMinutes(), 226, 45, 26, "#06080a", "right");
  rtxt(String(Math.round(S.v*3.6)), 122, 158, 118, "#fff", "center"); c.font="800 11px system-ui,sans-serif"; c.fillStyle=M.c; c.textAlign="right"; c.fillText("km/h", 226, 160);
  var nb=Math.round(S.thr*M.b); for(i=0;i<10;i++){ var x=24+i*20.2, on=i<nb; c.fillStyle=on ? ((mode===3 && i>=8) ? "#ff2d3d" : M.c) : (i>=M.b ? "#16181c" : "#10141a"); c.beginPath(); c.moveTo(x+6,170); c.lineTo(x+22,170); c.lineTo(x+16,192); c.lineTo(x,192); c.closePath(); c.fill(); }
  rtxt(Math.round(BAT.w/10)*10+" W", 26, 224, 25, "#fff");
  c.strokeStyle="#fff"; c.lineWidth=1.2; c.strokeRect(160,209,17,9); c.fillStyle="#fff"; c.fillRect(178,212,1.6,3); c.fillStyle="#35e04a"; c.fillRect(161.5,210.5,12,6); c.font="700 11px system-ui,sans-serif"; c.fillStyle="#9fb2c8"; c.textAlign="left"; c.fillText("86%", 185, 218);
  c.fillStyle="#1d222a"; c.fillRect(24,234,192,1.2);
  var soc=Math.round(BAT.soc*100); rtxt(soc+"%", 28, 264, 25, soc>25 ? "#35e04a" : "#ff2d3d"); rtxt(Math.round(46+12.6*BAT.soc-2.2*S.thr)+"V", 122, 264, 25, "#fff", "center"); rtxt(Math.round(BAT.temp)+"C", 212, 264, 25, "#fff", "right"); c.restore(); }
var VW=1, VH=1;
function resize(){ var w=innerWidth, h=innerHeight, pr=Math.min(window.devicePixelRatio||1, QL<-1 ? 1 : QL<0 ? 1.15 : (QLT && QL===0) ? 1.5 : PR[QL]); sun.castShadow=QL>0 || !QLT; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect=w/h; VW=Math.max(2, Math.round(w*pr)); VH=Math.max(2, Math.round(h*pr));
  var rs=QL<=0 ? 0.33 : 0.5; reflRT.setSize(Math.max(2, Math.round(VW*rs)), Math.max(2, Math.round(VH*rs)));
  if(POST){ if(mainRT){ mainRT.dispose(); b1.dispose(); b2.dispose(); } mainRT=new T.WebGLRenderTarget(VW, VH, { type:FT, samples:QL<=0 ? 0 : 4 }); var bw=Math.max(2, VW>>2), bh=Math.max(2, VH>>2); b1=new T.WebGLRenderTarget(bw, bh, { type:FT, depthBuffer:false }); b2=new T.WebGLRenderTarget(bw, bh, { type:FT, depthBuffer:false }); }
  spray.material.uniforms.uS.value=VH*0.9; }
addEventListener("resize", resize); resize(); addEventListener("orientationchange", function(){ setTimeout(resize, 400); });
var clock=new T.Clock(), time=0;
function frame(){
  requestAnimationFrame(frame);
  var raw=clock.getDelta(), dt=Math.min(0.05, raw), k, i; time+=dt; uT.value=time; if(S.podT>0){ S.podT-=dt; podAnim(); if(S.podT<=0){ S.podT=0.001; podEnd(); } }
  if(raw<0.12 && time>4){ if(raw>(QLT ? 0.021 : 0.024)){ slow+=raw; fast=0; if(slow>(QLT ? 1.2 : 2.5) && QL>(QLT ? -2 : 0)){ QL--; slow=0; resize(); if(QLT){ try{ localStorage.setItem("lf.jeu.ql3", QL); }catch(e){} } } } else { fast+=raw; if(fast>1) slow=0; } }
  if(((S.bcN=(S.bcN||0)+1)&7)===0){ var CU=window.__lfCull; if(CU && QLT){ var cd=QL<-1 ? 360 : QL<0 ? 520 : 1e9; for(k=0;k<CU.length;k++) CU[k][0].visible=Math.hypot(CU[k][1]-cam.position.x, CU[k][2]-cam.position.z)-CU[k][3]<cd; } for(k=0;k<gates.length;k++){ var Gb=gates[k]; if(!Gb.m || (k>0 && Gb.m===gates[0].m)) continue; for(i=0;i<Gb.m.length;i++){ var bm=Gb.m[i], bn=Math.abs(k-S.gi)<=1 || Math.hypot(bm.position.x-cam.position.x, bm.position.z-cam.position.z)<(QLT ? 260 : 420); if(bm.userData.nr!==bn){ bm.userData.nr=bn; for(var bc=0;bc<bm.children.length;bc++) bm.children[bc].visible=bn; } } } }
  var im=S.st==="menu"; if(S.im!==im){ S.im=im; document.body.classList.toggle("inmenu", im); }
  if(S.st==="count"){ var gp=(tThr>0.3 || keys.ArrowUp || keys.KeyW || keys.Space) ? 1 : 0; if(gp && !S.sbP) S.sbAt=S.cd; if(!gp) S.sbAt=9; S.sbP=gp; var c0=Math.ceil(S.cd); S.cd-=dt; var c1=Math.ceil(S.cd); if(c1!==c0 || c0===4){ if(c1>0 && c1<=3){ say(String(c1), false, 0.8); beep(440, 0.12); } } if(S.cd<=0){ S.st="run"; if(S.sbAt<0.5){ S.boost=2.4; say("🚀 "+JT.sb, false, 1.1); ding(1175); } else say(TX.go2, false, 0.9); beep(880, 0.35); } }
  if(S.st==="run" || S.st==="count" || S.st==="end"){ for(k=0;k<2;k++) step(dt/2); if(S.st==="end"){ tThr=0; S.thr*=0.95; } }
  else if(S.st==="replay"){ rpApply(dt); }
  else { S.yaw=Math.PI/2; }
  if(S.msgT>0){ S.msgT-=dt; if(S.msgT<=0) $("msg").style.opacity=0; }
  /* planche */
  var fx=-Math.sin(S.yaw), fz=-Math.cos(S.yaw), wh=waveH(S.x, S.z, time), lift=Math.min(1, S.hgt/0.55), sl=(waveH(S.x+fx*0.8, S.z+fz*0.8, time)-waveH(S.x-fx*0.8, S.z-fz*0.8, time))/1.6;
  var wvh=wvH(S.x, S.z), by=wh*(1-0.8*lift)+0.05+S.hgt+(S.jy||0)+Math.sin(time*5.1)*0.012*lift+wvh; wvDraw();
  S.pitch+=((Math.atan(sl)*(1-lift)+Math.max(-0.05, Math.min(0.16, S.acc*0.035))+(1-lift)*Math.min(0.14, S.v*0.035))-S.pitch)*Math.min(1, dt*5);
  rig.position.set(S.x, by, S.z); rig.rotation.order="YXZ"; rig.rotation.set(S.pitch+(wvh>0.05 ? Math.atan((wvH(S.x+fx*0.8, S.z+fz*0.8)-wvH(S.x-fx*0.8, S.z-fz*0.8))/1.6)*0.85 : 0), S.yaw+(S.spin||0)*(S.sd||1), S.roll+Math.sin(time*2.3)*0.012*lift);
  if(S.st==="menu") S.u=(S.setup && S.tabR) ? 2 : 0; var up=S.u/2;
  if(S.fall>0){ var ft=S.fall; if(ft<0.7){ k=ft/0.7; rider.visible=true; rider.position.set(0, 0.55*Math.sin(k*Math.PI)-0.75*k*k, -(0.6+S.fv*0.16)*k*2.2); rider.rotation.set(-k*2.0, 0, 0); }
    else if(ft<1.7){ rider.visible=false; S.u=0; if(!S.spl){ S.spl=1; var dz=(0.6+S.fv*0.16)*2.2; splash(S.x+fx*dz, wh+0.1, S.z+fz*dz, fx*2, fz*2, 220, 6.5); plouf(true); } }
    else { k=Math.min(1, (ft-1.7)/1.3); k=k*k*(3-2*k); rider.visible=true; rider.position.set((1-k)*0.6, -(1-k)*0.28, (1-k)*0.2); rider.rotation.set(0, 0, (1-k)*0.5); } rider.scale.y=rider.scale.x; }
  else { rider.visible=!S.gar; rider.position.set(0, 0, 0); rider.rotation.z=(-S.roll*0.28+Math.sin(time*1.7)*0.012)*up; rider.rotation.x=(-S.pitch*0.5+Math.sin(time*2.9)*0.008)*up; rider.rotation.y=0; rider.scale.y=rider.scale.x*(1-(0.035*Math.min(1, S.v/13)+0.03*Math.abs(S.roll))*up); }
  S.tk=(S.tk||0)+(((S.thr>0.5 && !S.jy) ? Math.max(0, Math.min(1, (S.v-6.5)/3.2)) : 0)-(S.tk||0))*Math.min(1, dt*3); rider.userData.pose(S.u, S.roll, Math.min(1, S.v/14)*0.55+Math.abs(S.roll)*0.9, time, S.tk); board.userData.prop.rotation.z+=S.thr*70*dt;
  if(TRI.run){ var trn=S.st!=="replay"; board.visible=!trn; if(trn){ triDraw(); by=TRI.GY; lift=1; } }
  sun.target.position.set(S.x, by, S.z); sun.position.copy(sun.target.position).addScaledVector(SUN, 40);
  uShad.value.set(S.x-SUN.x/SUN.y*(S.hgt+0.75), S.z-SUN.z/SUN.y*(S.hgt+0.75), 1.5+S.hgt, 1/(1+S.hgt*0.9));
  /* fantôme */
  botsDraw(); battleDraw();
  if(ghostRec && !nBots() && (S.st==="run") && ghostRec.length>2){ var gi=S.t*10, i0=Math.floor(gi), f=gi-i0; if(i0<ghostRec.length-1){ var a=ghostRec[i0], b=ghostRec[i0+1]; var gx=a[0]+(b[0]-a[0])*f, gz=a[1]+(b[1]-a[1])*f; ghost.position.set(gx, waveH(gx, gz, time)*0.2+0.05+a[4], gz); ghost.rotation.order="YXZ"; ghost.rotation.y=a[2]+(b[2]-a[2])*f; ghost.rotation.z=a[3]; ghost.userData.r.userData.pose(a[4]>0.2 ? 2 : 0); ghost.visible=!freeOn() && Math.hypot(gx-S.x, gz-S.z)>3; } else ghost.visible=false; }
  /* bouées */
  for(i=0;i<gates.length-1;i++){ var G=gates[i]; for(k=0;k<2;k++){ var m=G.m[k], h=waveH(m.position.x, m.position.z, time); m.position.y=h-0.12; m.rotation.x=Math.sin(time*1.3+i)*0.07; m.rotation.z=Math.cos(time*1.1+i*2)*0.07; } }
  bTq.emissiveIntensity=0.4+0.4*Math.sin(time*6);
  var NG=gates[Math.min(S.gi, gates.length-1)]; mark.position.set(NG.x, 5.2+Math.sin(time*3)*0.5, NG.z); mark.rotation.y=time*1.5; var showMark=(S.st==="run"||S.st==="count");
  /* sillage */
  var mz=0.42, wx=S.x-fx*mz, wz=S.z-fz*mz;
  if(!wk.length || Math.hypot(wk[0].x-wx, wk[0].z-wz)>0.5){ wk.unshift({ x:wx, z:wz, w:lift>0.6 ? 0.04 : 0.24, a:Math.min(1, S.v/4)*(lift>0.6 ? 0.22 : 0.6), nx:fz, nz:-fx }); if(wk.length>WK) wk.pop(); }
  for(i=0;i<WK;i++){ var p=wk[Math.min(i, wk.length-1)]; if(!p){ wkA[i*2]=wkA[i*2+1]=0; continue; } if(i<wk.length){ p.w+=dt*(0.35+p.a*0.5); p.a*=(1-dt*0.75); }
    var y=waveH(p.x, p.z, time)+0.035, al=i<wk.length ? p.a*Math.min(1, i/2)*(1-i/WK) : 0;
    wkPos[i*6]=p.x+p.nx*p.w; wkPos[i*6+1]=y; wkPos[i*6+2]=p.z+p.nz*p.w; wkPos[i*6+3]=p.x-p.nx*p.w; wkPos[i*6+4]=y; wkPos[i*6+5]=p.z-p.nz*p.w; wkA[i*2]=wkA[i*2+1]=al; }
  wkGeo.attributes.position.needsUpdate=true; wkGeo.attributes.al.needsUpdate=true;
  if(S.v>1.5 && raw<0.2){ var np=Math.round((lift>0.6 ? 0.4 : 3)*Math.min(1, S.v/6)+Math.abs(S.roll)*2*lift); splash(wx, wh+0.05, wz, -fx*S.v*0.25, -fz*S.v*0.25, np, lift>0.6 ? 1.5 : 2.8); if(lift>0.6 && Math.abs(S.roll)>0.42){ var sd=S.roll>0 ? -1 : 1; splash(S.x+fz*sd*0.4, wh+0.05, S.z-fx*sd*0.4, fz*sd*2.5, -fx*sd*2.5, 1, 2.0); } }
  for(i=0;i<NP;i++){ if(pl[i]>0){ pl[i]-=dt; pv[i*3+1]-=9.81*dt; pp[i*3]+=pv[i*3]*dt; pp[i*3+1]+=pv[i*3+1]*dt; pp[i*3+2]+=pv[i*3+2]*dt; if(pl[i]<=0 || pp[i*3+1]<-0.3) { pl[i]=0; pp[i*3+1]=-50; } } }
  pGeo.attributes.position.needsUpdate=true; pGeo.attributes.life.needsUpdate=true;
  /* caméra */
  var cd=[5.4, 3.4, 9.5, 14, -1.7][S.camM], ch=[1.9, 0.95, 3.6, 12, 1.45][S.camM], fp=S.camM===4;
  if(GAR.g && GAR.g.visible && !(S.st==="menu" && S.gar)){ GAR.g.visible=false; garReal(false); }
  if(S.st==="menu" && S.gar){ garShow(); }
  else if(S.st==="menu"){ var an=time*0.12+2.2; var gr=S.gar ? 2.5 : S.setup ? 4.4 : 5.2; if(S.gar) an=time*0.45; if(S.setup) an=time*0.25+2.2; if(S.rsel){ an=-(S.yaw||0)+(S.rsA||0)+Math.sin(time*0.35)*0.3; gr=4.3; } tmp.set(S.x+Math.cos(an)*gr, (S.gar ? 1.7 : 1.5)+Math.sin(time*0.3)*0.3, S.z+Math.sin(an)*gr); camPos.lerp(tmp, S.gar ? 0.12 : 0.05); camLook.set(S.x, by+0.85-(S.rsel ? 0.15 : S.setup ? 1.35 : S.gar ? 1.25 : 0), S.z); }
  else if(S.podT>0){ var pa=POD.ry+Math.sin(time*0.45)*0.55; tmp.set(POD.x+Math.sin(pa)*6.2, 2.5, POD.z+Math.cos(pa)*6.2); camPos.lerp(tmp, POD.snap ? 1 : Math.min(1, dt*4)); POD.snap=0; camLook.set(POD.x, 1.75, POD.z); }
  else if(S.st==="replay"){ var sh=Math.floor(S.rpT/4), sk=sh%4, st0=S.rpT-sh*4;
    if(sk===0){ tmp.set(S.x+fz*6.5+fx*2.5, by+1.3, S.z-fx*6.5+fz*2.5); camPos.lerp(tmp, 0.25); }
    else if(sk===1){ tmp.set(S.x+fx*8.5-fz*1.5, by+0.55, S.z+fz*8.5+fx*1.5); camPos.lerp(tmp, 0.25); }
    else if(sk===2){ var ra=S.rpT*0.35; tmp.set(S.x+Math.cos(ra)*11, by+7.5, S.z+Math.sin(ra)*11); camPos.lerp(tmp, 0.2); }
    else { if(S.rpSh!==sh){ S.rpSh=sh; S.rpX=S.x+fx*34-fz*5; S.rpZ=S.z+fz*34+fx*5; } camPos.set(S.rpX, 2.2, S.rpZ); }
    if(st0<0.05 && sk!==3 && S.rpSh!==sh){ S.rpSh=sh; camPos.copy(tmp); }
    camLook.set(S.x, by+0.9, S.z); }
  else if(S.rear || keys.KeyV){ /* rétroviseur : tant qu'on appuie, la caméra passe devant et regarde derrière */
    tmp.set(S.x+fx*5.2, Math.max(by+1.7, 0.9), S.z+fz*5.2); camPos.lerp(tmp, Math.min(1, dt*14)); tmp.set(S.x-fx*6, by+0.9, S.z-fz*6); camLook.lerp(tmp, Math.min(1, dt*14)); }
  else if(WV.act && (S.tbK||0)>0.25 && !fp){ var tbx=Math.min(S.x+4.8, WV.lb-0.6), tbz=S.z-0.7; tmp.set(tbx, wvH(tbx, tbz)+1.5, tbz); camPos.lerp(tmp, Math.min(1, dt*5)); tmp.set(S.x-14, by+0.7, S.z-2.6); camLook.lerp(tmp, Math.min(1, dt*6)); }
  else { tmp.set(S.x-fx*cd+fz*S.roll*1.6, Math.max(by+ch, 0.9), S.z-fz*cd-fx*S.roll*1.6); camPos.lerp(tmp, Math.min(1, dt*(fp ? 16 : S.camM===3 ? 2 : 4.2))); tmp.set(S.x+fx*(fp ? 16 : 5), by+(fp ? 1.1 : 0.95), S.z+fz*(fp ? 16 : 5)); camLook.lerp(tmp, Math.min(1, dt*(fp ? 14 : 7))); }
  var cw=waveH(camPos.x, camPos.z, time)+0.45; if(camPos.y<cw) camPos.y=cw; if(WV.act){ var cwv=wvH(camPos.x, camPos.z)+((S.tbK||0)>0.25 ? 1.1 : 2.2); if(camPos.y<cwv) camPos.y=cwv; } /* jamais sous la vague */
  var sk=Math.max(0, S.v-9)*0.0016; cam.position.copy(camPos); cam.position.x+=Math.sin(time*37)*sk; cam.position.y+=Math.sin(time*43+1)*sk;
  var fov=(innerWidth<innerHeight ? 76 : 60)+S.v*0.75; if(Math.abs(cam.fov-fov)>0.05){ cam.fov+=(fov-cam.fov)*Math.min(1, dt*3); cam.updateProjectionMatrix(); }
  if(window.__lfCam){ var dc=window.__lfCam; cam.position.set(S.x+dc[0], dc[1], S.z+dc[2]); camLook.set(S.x, dc[3]||0.3, S.z); } /* vue libre pour les essais */
  cam.lookAt(camLook); cam.rotation.z+=-S.roll*0.20; cam.updateMatrixWorld();
  sky.position.copy(cam.position); uCen.value.set(Math.round(cam.position.x/1.2)*1.2, 0, Math.round(cam.position.z/1.2)*1.2); seaNear.position.copy(uCen.value); seaFar.position.set(uCen.value.x, 0, uCen.value.z);
  /* tableau de bord */
  if(time-lastHud>0.07){ lastHud=time; drawRem(); $("chrono").textContent=fmt(S.t);
    $("gate").textContent=(S.st==="run"||S.st==="count") ? (freeOn() ? CT.b[7].replace(/^.*: /, "").toUpperCase() : S.gi>=gates.length-1 ? TX.fin : TX.gate+" "+S.gi+" / "+(gates.length-2))+(nBots() ? "  ·  P"+myPos()+" / "+(nBots()+1) : "")+(S.shield ? "  🛡" : "") : ""; $("gazB").style.height=Math.round(S.thr*100)+"%";
    var G2=gates[Math.min(S.gi, gates.length-1)], br=Math.atan2(-(G2.x-S.x), -(G2.z-S.z)), rel=br-S.yaw; rel=Math.atan2(Math.sin(rel), Math.cos(rel)); if(window.__lfMarks) window.__lfMarks(!arenaOn() && !waveOn() && !freeOn() && !TRI.run && !TRI.bt, S.gi); var ar=$("arrow"); ar.style.transform="rotate("+(-rel*180/Math.PI).toFixed(0)+"deg)"; ar.style.opacity=(!freeOn() && S.st==="run" && Math.abs(rel)>0.3) ? 0.95 : 0; drawMap(); if(arenaOn() && (S.st==="run" || S.st==="count")){ $("gate").textContent=arenaHud(); ar.style.opacity=0; } if(waveOn() && (S.st==="run" || S.st==="count")){ $("gate").textContent=waveHud(); ar.style.opacity=0; } if(TRI.run && !TRI.bt && S.st==="run"){ $("gate").textContent=triHud(); var tc=TRI.pts[TRI.ci]; if(tc){ var tb=Math.atan2(-(TRI.CX+tc[0]*TRI.P-S.x), -(TRI.CZ+tc[1]*TRI.P-S.z))-S.yaw; tb=Math.atan2(Math.sin(tb), Math.cos(tb)); ar.style.transform="rotate("+(-tb*180/Math.PI).toFixed(0)+"deg)"; ar.style.opacity=Math.abs(tb)>0.2 ? 0.95 : 0.5; } } }
  if(AU && sndOn){ var ct=AU.a.currentTime, run=S.st!=="menu", rpm=S.thr*0.62+Math.min(1, S.v/17)*0.38, fq=55+rpm*250, wet=1-lift, vv=Math.min(1, S.v/16);
    AU.o1.frequency.setTargetAtTime(fq, ct, 0.07); AU.o2.frequency.setTargetAtTime(fq*2.01, ct, 0.07); AU.o3.frequency.setTargetAtTime(fq*6.97, ct, 0.07); /* ronflement + sifflement du variateur */
    AU.mot.f.frequency.setTargetAtTime(350+rpm*1500+lift*900, ct, 0.1); AU.mot.g.gain.setTargetAtTime(run ? (0.006+S.thr*0.05)*(0.75+0.25*lift) : 0, ct, 0.08);
    AU.hull.f.frequency.setTargetAtTime(500+S.v*110, ct, 0.2); AU.hull.g.gain.setTargetAtTime(Math.min(0.16, S.v*0.02)*wet, ct, 0.12); /* la coque tape et frotte tant qu'on ne vole pas */
    AU.foil.g.gain.setTargetAtTime(0.03*vv*lift, ct, 0.15); AU.wind.f.frequency.setTargetAtTime(300+vv*900, ct, 0.2); AU.wind.g.gain.setTargetAtTime(0.5*vv*vv, ct, 0.2); AU.sea.g.gain.setTargetAtTime(0.05*(1-0.6*vv), ct, 0.4);
    if(S.sLift===undefined) S.sLift=lift; if(S.sLift>0.5 && lift<=0.5 && S.v>3 && !S.fall) plouf(false); S.sLift=lift; }
  if(TRI.run || TRI.sn) triSnd();
  
  /* reflets : le décor vu depuis sous la surface, puis l'image, puis le halo et les couleurs */
  S.rfN=(S.rfN||0)+1; if(QL>0 || !QLT || S.rfN%(QL<-1 ? 8 : QL<0 ? 5 : 3)===0){ /* téléphone en qualité réduite : les reflets ne sont recalculés qu'une image sur deux ou sur quatre */
  cam.getWorldDirection(tmp); rc.position.set(cam.position.x, -cam.position.y, cam.position.z); tmp2.set(0,1,0).applyQuaternion(cam.quaternion); tmp2.y=-tmp2.y; rc.up.copy(tmp2);
  tmp.set(cam.position.x+tmp.x, -(cam.position.y+tmp.y), cam.position.z+tmp.z); rc.lookAt(tmp); rc.projectionMatrix.copy(cam.projectionMatrix); rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); rc.updateMatrixWorld();
  uRefM.value.copy(BIAS).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  seaNear.visible=seaFar.visible=wake.visible=spray.visible=mark.visible=false; renderer.clippingPlanes=CLIP; renderer.setRenderTarget(reflRT); renderer.render(scene, rc); renderer.clippingPlanes=NOCLIP; }
  seaNear.visible=seaFar.visible=wake.visible=spray.visible=true; mark.visible=showMark;
  if(POST){ renderer.setRenderTarget(mainRT); renderer.render(scene, cam);
    mBright.uniforms.t.value=mainRT.texture; pass(mBright, b1);
    for(k=0;k<2;k++){ var st=k ? 2.2 : 1; mBlur.uniforms.t.value=b1.texture; mBlur.uniforms.d.value.set(st/b1.width, 0); pass(mBlur, b2); mBlur.uniforms.t.value=b2.texture; mBlur.uniforms.d.value.set(0, st/b1.height); pass(mBlur, b1); }
    mFinal.uniforms.t.value=mainRT.texture; mFinal.uniforms.b.value=b1.texture; pass(mFinal, null); }
  else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
}
document.addEventListener("visibilitychange", function(){ if(document.hidden){ if(jId!=null) joyEnd(); tThr=0; if(AU) AU.mg.gain.value=0; } else if(AU && sndOn) AU.mg.gain.value=0.9; clock.getDelta(); });
/* ---- Multijoueur en direct : une salle à code, jusqu'à six riders, positions échangées six fois par seconde. Seuls le pseudo et la position dans le jeu sont envoyés. ---- */
var FBCFG={ apiKey: "AIzaSyDy4jhamkjtl3_QDZwBNzU-5byGLX4oyho", authDomain: "litefoil-communaute-222fd.firebaseapp.com", databaseURL: "https://litefoil-communaute-222fd-default-rtdb.europe-west1.firebasedatabase.app", projectId: "litefoil-communaute-222fd", storageBucket: "litefoil-communaute-222fd.firebasestorage.app", messagingSenderId: "698343293796", appId: "1:698343293796:web:1224a9819fbcc6cee4f071" };
var MT={ fr:{ nw:"Créer une course", jn:"Rejoindre", cd:"CODE", room:"Salle", wait:"En attente des riders…", go:"Départ !", hostGo:"L'hôte lance le départ", sh:"Inviter un ami", quit:"Quitter la salle", nf:"Salle introuvable", full:"Salle complète", closed:"La salle a été fermée", err:"Connexion impossible pour l'instant", conn:"Connexion…", host:"hôte", you:"toi", inv:"Rejoins ma course Lite Foil : ", cp:"Lien copié" },
  en:{ nw:"Create a race", jn:"Join", cd:"CODE", room:"Room", wait:"Waiting for riders…", go:"Start!", hostGo:"The host starts the race", sh:"Invite a friend", quit:"Leave room", nf:"Room not found", full:"Room is full", closed:"The room was closed", err:"Cannot connect right now", conn:"Connecting…", host:"host", you:"you", inv:"Join my Lite Foil race: ", cp:"Link copied" },
  es:{ nw:"Crear una carrera", jn:"Unirse", cd:"CÓDIGO", room:"Sala", wait:"Esperando riders…", go:"¡Salida!", hostGo:"El anfitrión da la salida", sh:"Invitar a un amigo", quit:"Salir de la sala", nf:"Sala no encontrada", full:"Sala completa", closed:"La sala se ha cerrado", err:"No se puede conectar ahora", conn:"Conectando…", host:"anfitrión", you:"tú", inv:"Únete a mi carrera Lite Foil: ", cp:"Enlace copiado" } }[LG];
function mpMsg(t){ $("mpMsg").textContent=t||""; }
function mpBackend(cb){ if(MP.be){ cb(MP.be); return; } mpMsg(MT.conn);
  if(/[?&]mock=1/.test(location.search) && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)){ /* essai local entre deux onglets, sans serveur */
    var uid; try{ uid=sessionStorage.getItem("lf.mock.uid"); if(!uid){ uid="u"+Math.floor(Math.random()*1e9); sessionStorage.setItem("lf.mock.uid", uid); } }catch(e){ uid="u"+Date.now(); }
    var L={}; function db(){ try{ return JSON.parse(localStorage.getItem("lf.mock.db"))||{}; }catch(e){ return {}; } } function gt(o, p){ p.split("/").forEach(function(k){ o=o && o[k]; }); return o===undefined ? null : o; }
    function fire(){ var o=db(); for(var p in L) L[p](gt(o, p)); } function put(p, v){ var o=db(), a=p.split("/"), c=o; for(var i=0;i<a.length-1;i++){ if(typeof c[a[i]]!=="object" || !c[a[i]]) c[a[i]]={}; c=c[a[i]]; } if(v===null) delete c[a[a.length-1]]; else c[a[a.length-1]]=v; localStorage.setItem("lf.mock.db", JSON.stringify(o)); fire(); }
    addEventListener("storage", function(e){ if(e.key==="lf.mock.db") fire(); });
    MP.be={ uid:uid, now:function(){ return Date.now(); }, set:put, on:function(p, f){ L[p]=f; f(gt(db(), p)); }, off:function(p){ delete L[p]; }, gone:function(){}, get:function(p, f){ f(gt(db(), p)); },
      top:function(p, n, f){ var o=gt(db(), p)||{}; f(Object.keys(o).map(function(k){ return { id:k, n:o[k].n, t:o[k].t }; }).sort(function(a, b){ return a.t-b.t; }).slice(0, n)); } }; mpMsg(""); cb(MP.be); return; }
  var V="https://www.gstatic.com/firebasejs/10.12.5/firebase-";
  Promise.all([import(V+"app.js"), import(V+"auth.js"), import(V+"database.js")]).then(function(m){ var app=m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(FBCFG), auth=m[1].getAuth(app), D=m[2], dbs=D.getDatabase(app), off=0, un={};
    return auth.authStateReady().then(function(){ return auth.currentUser || m[1].signInAnonymously(auth).then(function(c){ return c.user; }); }).then(function(u){ /* on garde la session de l'appli si elle existe ; sinon un compte anonyme */
      D.onValue(D.ref(dbs, ".info/serverTimeOffset"), function(sn){ off=sn.val()||0; });
      MP.be={ uid:u.uid, now:function(){ return Date.now()+off; }, set:function(p, v){ D.set(D.ref(dbs, p), v).catch(function(){ mpMsg(MT.err); }); }, on:function(p, f){ un[p]=D.onValue(D.ref(dbs, p), function(sn){ f(sn.val()); }, function(){ mpMsg(MT.err); f(null); }); }, off:function(p){ if(un[p]){ un[p](); delete un[p]; } },
        gone:function(p){ D.onDisconnect(D.ref(dbs, p)).remove(); }, get:function(p, f){ D.get(D.ref(dbs, p)).then(function(sn){ f(sn.val()); }, function(){ mpMsg(MT.err); f(null, true); }); },
        top:function(p, n, f){ D.get(D.query(D.ref(dbs, p), D.orderByChild("t"), D.limitToFirst(n))).then(function(sn){ var a=[]; sn.forEach(function(c){ var v=c.val()||{}; a.push({ id:c.key, n:v.n, t:v.t }); }); f(a); }, function(){ f(null); }); } }; mpMsg(""); cb(MP.be); }); }).catch(function(){ mpMsg(MT.err); }); }
function mpNick(){ var n=($("mlN").value||"").trim().slice(0, 16)||"Rider"; try{ localStorage.setItem("lf.jeu.name", n); }catch(e){} return n; }
function mpCreate(){ mpBackend(function(be){ var A="ABCDEFGHJKLMNPQRSTUVWXYZ", c=""; for(var i=0;i<4;i++) c+=A[Math.floor(Math.random()*A.length)]; be.set("jeu/rooms/"+c+"/meta", { host:be.uid, spot:SP.id, c:CFG.c, st:"lobby", t0:0 }); mpEnter(c, true); }); }
function mpJoin(code){ code=String(code||"").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4); if(code.length!==4){ mpMsg(MT.nf); return; }
  mpBackend(function(be){ be.get("jeu/rooms/"+code, function(v){ if(!v || !v.meta){ mpMsg(MT.nf); return; } if(v.players && Object.keys(v.players).length>=6 && !v.players[be.uid]){ mpMsg(MT.full); return; }
    if(v.meta.spot!==SP.id || v.meta.c!==CFG.c){ var ok=SPOTS.some(function(p){ return p.id===v.meta.spot; }); if(!ok || !(v.meta.c>=0 && v.meta.c<3)){ mpMsg(MT.nf); return; } try{ localStorage.setItem("lf.jeu.spot", v.meta.spot); sessionStorage.setItem("lf.jeu.room", code); }catch(e){} CFG.c=v.meta.c; saveCfg(); mpNick(); reloadTo("home"); return; }
    mpEnter(code, v.meta.host===be.uid); }); }); }
function mpEnter(code, host){ var be=MP.be, R="jeu/rooms/"+code; MP.on=true; MP.code=code; MP.host=host; MP.uid=be.uid; MP.t0=0; MP.ids=[]; MP.pl={}; be.set(R+"/players/"+be.uid, { n:mpNick(), s:"" }); be.gone(R+"/players/"+be.uid); if(host) be.gone(R+"/meta");
  $("mpA").hidden=true; $("mpB").hidden=false; $("mlGo").hidden=true; $("mlN").hidden=true; $("mpC").textContent=code; $("mpGo").hidden=!host; mpMsg("");
  be.on(R, function(v){ if(!MP.on) return; if(!v || !v.meta){ mpLeave(true); return; } MP.meta=v.meta; MP.pl=v.players||{}; MP.ids=Object.keys(MP.pl).filter(function(k){ return k!==MP.uid; }).sort();
    $("mpL").innerHTML=Object.keys(MP.pl).sort().map(function(k){ var p=MP.pl[k]||{}, nm=String(p.n||"Rider").replace(/[<>&]/g, ""); return '<div><b>'+nm+'</b><i>'+(k===v.meta.host ? MT.host : "")+(k===MP.uid ? (k===v.meta.host ? " · " : "")+MT.you : "")+'</i></div>'; }).join("");
    $("mpW").textContent=MP.host ? (MP.ids.length ? "" : MT.wait) : MT.hostGo;
    if(v.meta.st==="go" && v.meta.t0 && v.meta.t0!==MP.t0 && v.meta.t0>be.now()-3000) mpStart(v.meta.t0); }); }
function mpStart(t0){ MP.t0=t0; $("pMulti").hidden=true; $("pEnd").hidden=true; $("pHome").hidden=true; $("pStart").hidden=true; S.setup=0; audio(); reset(); var all=Object.keys(MP.pl).sort(), k=Math.max(0, all.indexOf(MP.uid)); S.z=231+[0, 3.5, -3.5, 7, -7, 10.5][k%6]; S.pz=S.z; S.cd=Math.max(0.3, (t0-MP.be.now())/1000); S.st="count"; }
function mpSend(dt){ MP.sendT+=dt; if(MP.sendT<0.16 || !MP.be) return; MP.sendT=0; function r(v, k){ return Math.round((v||0)*k)/k; }
  MP.be.set("jeu/rooms/"+MP.code+"/players/"+MP.uid+"/s", [r(S.x, 10), r(S.z, 10), r(S.yaw, 100), r(S.roll, 100), r(S.hgt+(S.jy||0), 100), r(S.u, 10), r(S.fall, 10), S.gi, r(S.v, 10), S.st==="end" ? r(S.t, 100) : 0].join("|")); }
function netBots(dt){ var k=Math.min(1, dt*9); for(var i=0;i<bots.length;i++){ var b=bots[i], id=MP.ids[i], p=id && MP.pl[id]; b.on=!!p; b.g.visible=b.on; if(!p) continue; b.nn=String(p.n||"Rider").slice(0, 16); var a=String(p.s||"").split("|").map(Number);
    if(a.length<10 || isNaN(a[0])){ continue; } if(Math.hypot(a[0]-b.x, a[1]-b.z)>40){ b.x=a[0]; b.z=a[1]; b.yaw=a[2]; } var dy=a[2]-b.yaw; dy=Math.atan2(Math.sin(dy), Math.cos(dy));
    b.x+=(a[0]-b.x)*k; b.z+=(a[1]-b.z)*k; b.yaw+=dy*k; b.roll+=(a[3]-b.roll)*k; b.hgt+=(a[4]-b.hgt)*k; b.u+=(a[5]-b.u)*k; b.fall=a[6]; b.gi=a[7]; b.v=a[8]; b.done=a[9]>0 ? 1 : 0; b.t=a[9]; } }
function mpLobby(){ $("pEnd").hidden=true; document.body.classList.remove("inrp"); S.st="menu"; $("pMulti").hidden=false; if(MP.host && MP.be) MP.be.set("jeu/rooms/"+MP.code+"/meta/st", "lobby"); }
function mpLeave(closed){ var be=MP.be, R="jeu/rooms/"+MP.code; if(be && MP.code){ be.off(R); be.set(R+"/players/"+MP.uid, null); if(MP.host) be.set(R, null); } MP.on=false; MP.code=""; MP.ids=[]; MP.pl={}; bots.forEach(function(b){ b.nn=""; });
  $("mpA").hidden=false; $("mpB").hidden=true; $("mlGo").hidden=false; $("mlN").hidden=false; mpMsg(closed ? MT.closed : ""); if(closed && S.st!=="menu"){ $("pEnd").hidden=true; S.st="menu"; $("pMulti").hidden=false; } botsReset(); }
function mpUi(home){ $("mpNew").textContent=MT.nw; $("mpJoin").textContent=MT.jn; $("mpCode").placeholder=MT.cd; $("mpGo").textContent=MT.go; $("mpShare").textContent=MT.sh; $("mpQuit").textContent=MT.quit; $("mpR").textContent=MT.room;
  $("mpNew").onclick=mpCreate; $("mpJoin").onclick=function(){ mpJoin($("mpCode").value); }; $("mpQuit").onclick=function(){ mpLeave(); };
  $("mpGo").onclick=function(){ if(MP.host && MP.be){ var R="jeu/rooms/"+MP.code+"/meta"; MP.be.set(R, { host:MP.uid, spot:SP.id, c:CFG.c, st:"go", t0:MP.be.now()+4500 }); } };
  $("mpShare").onclick=function(){ var url=location.origin+location.pathname+"#salle-"+MP.code, txt=MT.inv+MP.code; if(navigator.share){ navigator.share({ text:txt, url:url }).catch(function(){}); return; } try{ navigator.clipboard.writeText(txt+" "+url).then(function(){ mpMsg(MT.cp); }); }catch(e){ mpMsg(url); } };
  var rc=""; try{ rc=sessionStorage.getItem("lf.jeu.room")||""; sessionStorage.removeItem("lf.jeu.room"); }catch(e){} var hm=/^#salle-([A-Za-z]{4})$/.exec(location.hash||""); if(hm) rc=hm[1];
  if(rc){ try{ history.replaceState(null, "", location.pathname+location.search); }catch(e){} $("pHome").hidden=true; $("pStart").hidden=true; $("pMulti").hidden=false; $("mpCode").value=rc.toUpperCase(); mpJoin(rc); } }
mpUi(); window.__lfMP=MP;
/* ---------- classement mondial : meilleur temps de chaque rider par spot et circuit (hors battle) ---------- */
var LT={ fr:{ t:"Classement", b:"🏆 Classement", l:"Chargement…", e:"Classement indisponible pour l'instant", v:"Personne encore : fais le premier temps !", nm:"Ton pseudo", ok:"OK", x:"Fermer", you:"toi" },
  en:{ t:"Leaderboard", b:"🏆 Leaderboard", l:"Loading…", e:"Leaderboard unavailable for now", v:"Nobody yet: set the first time!", nm:"Your name", ok:"OK", x:"Close", you:"you" },
  es:{ t:"Clasificación", b:"🏆 Clasificación", l:"Cargando…", e:"Clasificación no disponible por ahora", v:"Nadie todavía: ¡haz el primer tiempo!", nm:"Tu nombre", ok:"OK", x:"Cerrar", you:"tú" } }; LT=LT[LG]||LT.en;
function lbKey(){ return "jeu/top/"+SPK+"_"+CFG.c; }
function lbNick(){ var n=""; try{ n=localStorage.getItem("lf.jeu.name")||""; }catch(e){} return (n.trim().slice(0, 16))||"Rider"; }
function lbEsc(x){ return String(x==null ? "" : x).replace(/[&<>"']/g, function(c){ return "&#"+c.charCodeAt(0)+";"; }); }
function lbSend(t, force){ if(CFG.b || CHAMP || !(t>20) || !(t<3600)) return; t=Math.round(t*100)/100;
  mpBackend(function(be){ var p=lbKey()+"/"+be.uid; be.get(p, function(v, err){ if(err) return; if(!v || !(v.t<=t)) be.set(p, { n:lbNick(), t:t }); else if(force || v.n!==lbNick()) be.set(p, { n:lbNick(), t:v.t }); }); }); }
function lbShow(){ var P=$("pTop"), box=$("tpL"); P.hidden=false; $("tpT").textContent=LT.t+" · "+String($("spN").textContent||SP.id).replace("📍 ", ""); $("tpN").value=lbNick(); box.textContent=LT.l; var done=false;
  var tm=setTimeout(function(){ if(!done) box.textContent=LT.e; }, 7000);
  mpBackend(function(be){ be.top(lbKey(), 20, function(a){ done=true; clearTimeout(tm); if(!a){ box.textContent=LT.e; return; } if(!a.length){ box.textContent=LT.v; return; }
    box.innerHTML=tableHtml(a.map(function(r){ var me=r.id===be.uid; return { n:lbEsc(String(r.n||"Rider").slice(0, 16))+(me ? " · "+LT.you : ""), t:+r.t||0, me:me }; }), function(r){ return fmt(r.t); }); }); }); }
(function(){ $("bTop").textContent=LT.b; $("hmTop").textContent=LT.t; $("tpN").placeholder=LT.nm; $("tpOk").textContent=LT.ok; $("tpX").textContent=LT.x;
  $("bTop").onclick=lbShow; $("hmTopB").onclick=lbShow; $("hmApp").textContent=LG==="fr" ? "‹ Retour à l'appli Lite Foil" : LG==="es" ? "‹ Volver a la app Lite Foil" : "‹ Back to the Lite Foil app"; $("hmApp").onclick=toApp; $("tpX").onclick=function(){ $("pTop").hidden=true; };
  $("tpOk").onclick=function(){ var n=($("tpN").value||"").trim().slice(0, 16); if(!n) return; try{ localStorage.setItem("lf.jeu.name", n); }catch(e){} $("mlN").value=n;
    mpBackend(function(be){ var p=lbKey()+"/"+be.uid; be.get(p, function(v, err){ if(!err && v && v.t) be.set(p, { n:n, t:v.t }); setTimeout(lbShow, 400); }); }); }; })();
window.__lfJeu={ S:S, reset:reset, keys:keys, step:step, gates:gates, post:POST, q:function(){ return QL; }, info:function(){ return renderer.info; }, scene:scene };
frame();
})();
