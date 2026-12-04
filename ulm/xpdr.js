// Transpondeur : aide-mémoire du code affiché par le pilote (espace ULM / Avion).
// N'émet rien : le seul transpondeur valable est l'équipement certifié posé à bord (note DGAC 02/ULM).
// Code et équipement gardés sur le téléphone (localStorage). Événement « lfxpdr » à chaque changement.
(function(){
var TR={"Transpondeur":["Transponder","Transpondedor"],
"Aide-mémoire · n'émet rien":["Memo only · transmits nothing","Solo recordatorio · no emite nada"],
"Code affiché":["Squawk set","Código seleccionado"],
"Tape le code donné par le contrôle":["Type the code given by ATC","Escribe el código dado por el control"],
"Effacer":["Clear","Borrar"],
"VFR":["VFR","VFR"],
"Codes d'urgence":["Emergency codes","Códigos de emergencia"],
"Détresse":["Emergency","Emergencia"],
"Panne radio":["Radio failure","Fallo de radio"],
"Intervention illicite":["Unlawful interference","Interferencia ilícita"],
"Touche encore pour confirmer":["Tap again to confirm","Toca otra vez para confirmar"],
"Derniers codes":["Recent codes","Últimos códigos"],
"Mon transpondeur à bord":["My onboard transponder","Mi transpondedor a bordo"],
"Aucun":["None","Ninguno"],
"Mode S + ADS-B":["Mode S + ADS-B","Modo S + ADS-B"],
"Rappels":["Reminders","Recordatorios"],
"r1":["7000 in VFR when ATC has not given you a code.","7000 en VFR cuando el control no te ha dado código."],
"r2":["When changing code, avoid passing through 7500, 7600 and 7700.","Al cambiar de código, evita pasar por 7500, 7600 y 7700."],
"r3":["IDENT only when the controller asks for it.","IDENT solo cuando el controlador lo pide."],
"r4":["Transponder Mode S mandatory in a TMZ: without one, go around or get ATC clearance.","Transpondedor modo S obligatorio en una TMZ: sin él, rodéala o pide autorización al control."],
"r5":["After leaving the controller's frequency, set 7000 again unless instructed otherwise.","Al dejar la frecuencia del control, vuelve a 7000 salvo instrucción contraria."],
"r6":["Follow the manual of your transponder for the STBY / ON / ALT modes.","Sigue el manual de tu transpondedor para los modos STBY / ON / ALT."],
"nb":["This app is not a transponder and transmits nothing. Only a certified transponder installed on board (EASA ETSO, 24-bit address from the DGAC, installation signed by an approved radio workshop) is seen by radar. Always set the code on your onboard transponder.","Esta aplicación no es un transpondedor y no emite nada. Solo un transpondedor certificado instalado a bordo (ETSO de EASA, dirección de 24 bits, instalación firmada por un taller de radio autorizado) es visto por el radar. Selecciona siempre el código en tu transpondedor de a bordo."],
"Sans transpondeur à bord : TMZ interdite sans accord du contrôle":["No transponder on board: TMZ forbidden without ATC clearance","Sin transpondedor a bordo: TMZ prohibida sin autorización del control"],
"Règle ton transpondeur":["Set your transponder","Ajusta tu transpondedor"],
"Code mis en mémoire":["Code saved","Código guardado"],
"Fermer":["Close","Cerrar"],
"Affiche aussi ce code sur ton transpondeur":["Also set this code on your transponder","Pon también este código en tu transpondedor"],
"PAS DE TRANSPONDEUR À BORD":["NO TRANSPONDER ON BOARD","SIN TRANSPONDEDOR A BORDO"],
"Détresse : à faire":["Emergency: what to do","Emergencia: qué hacer"],
"Panne radio : à faire":["Radio failure: what to do","Fallo de radio: qué hacer"],
"Intervention illicite : à faire":["Unlawful interference: what to do","Interferencia ilícita: qué hacer"],
"e1":["Fly the aircraft first.","Primero, pilota el avión."],
"e2":["Onboard transponder: 7700, ALT mode.","Transpondedor de a bordo: 7700, modo ALT."],
"e3":["Call on the frequency in use, otherwise 121.500 MHz:","Llama en la frecuencia en uso; si no, 121.500 MHz:"],
"e4":["MAYDAY, MAYDAY, MAYDAY · station called · your callsign · nature of the emergency · your intentions · position, altitude, heading · persons on board","MAYDAY, MAYDAY, MAYDAY · estación llamada · tu indicativo · naturaleza de la emergencia · tus intenciones · posición, altitud, rumbo · personas a bordo"],
"Ta position":["Your position","Tu posición"],
"GPS du téléphone":["phone GPS","GPS del teléfono"],
"Position GPS en attente…":["Waiting for GPS position…","Esperando posición GPS…"],
"p1":["Onboard transponder: 7600, ALT mode.","Transpondedor de a bordo: 7600, modo ALT."],
"p2":["Check: volume, frequency, headset plugs, other radio, push-to-talk.","Comprueba: volumen, frecuencia, cascos, otra radio, pulsador."],
"p3":["Keep transmitting your position and intentions, starting with “transmitting blind”.","Sigue transmitiendo posición e intenciones, empezando por «transmitiendo a ciegas»."],
"p4":["Stay in visual conditions and land at the nearest suitable aerodrome.","Mantén condiciones visuales y aterriza en el aeródromo adecuado más cercano."],
"p5":["Do not enter controlled airspace without a clearance already received.","No entres en espacio controlado sin una autorización ya recibida."],
"p6":["Once on the ground, phone air traffic control without delay.","Una vez en tierra, llama al control por teléfono sin demora."],
"Signaux lumineux de la tour, en vol":["Tower light signals, in flight","Señales luminosas de la torre, en vuelo"],
"s1":["Steady green: cleared to land","Verde fija: autorizado a aterrizar"],
"s2":["Steady red: give way and keep circling","Roja fija: cede el paso y sigue en circuito"],
"s3":["Green flashes: return for landing","Destellos verdes: regresa para aterrizar"],
"s4":["Red flashes: aerodrome unsafe, do not land","Destellos rojos: aeródromo peligroso, no aterrices"],
"s5":["White flashes: land here and proceed to the apron","Destellos blancos: aterriza aquí y dirígete a la plataforma"],
"s6":["Red flare: do not land for the time being","Bengala roja: no aterrices por ahora"],
"h1":["Onboard transponder: 7500, ALT mode.","Transpondedor de a bordo: 7500, modo ALT."],
"h2":["ATC may ask you to confirm the code: answer only if you can.","El control puede pedirte confirmar el código: responde solo si puedes."],
"em0":["Your flight manual and the instructions of ATC come first.","Tu manual de vuelo y las instrucciones del control tienen prioridad."],
"Voir":["Show","Ver"],"Masquer":["Hide","Ocultar"]};
var R1="7000 en VFR quand le contrôle ne t'a pas donné de code.",
    R2="En changeant de code, évite de passer par 7500, 7600 et 7700.",
    R3="IDENT seulement quand le contrôleur le demande.",
    R4="Transpondeur Mode S obligatoire dans une TMZ : sans transpondeur, contourne-la ou demande l'accord du contrôle.",
    R5="En quittant la fréquence du contrôle, repasse 7000 sauf instruction contraire.",
    R6="Suis le manuel de ton transpondeur pour les modes STBY / ON / ALT.",
    NB="Cette appli n'est pas un transpondeur et n'émet rien. Seul un transpondeur certifié posé à bord (ETSO de l'EASA, adresse 24 bits délivrée par la DGAC, installation signée par un atelier radio agréé) est vu par le radar. Affiche toujours le code sur ton transpondeur de bord.";
function lang(){ var l=""; try{ l=localStorage.getItem("lf-lang")||""; }catch(e){} if(!l) l=(navigator.language||"fr").slice(0,2); l=l.toLowerCase(); return l==="en"?1:l==="es"?2:0; }
function T(s, k){ var i=lang(), t=TR[k||s]; return i && t ? t[i-1] : s; }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g, function(c){ return "&#"+c.charCodeAt(0)+";"; }); }
function lget(k, d){ try{ var v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }
function lset(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
var E1="Pilote l'avion d'abord.", E2="Transpondeur de bord : 7700, mode ALT.", E3="Appelle sur la fréquence en cours, sinon 121.500 MHz :",
    E4="MAYDAY, MAYDAY, MAYDAY · station appelée · ton indicatif · nature de la détresse · tes intentions · position, altitude, cap · personnes à bord",
    P1="Transpondeur de bord : 7600, mode ALT.", P2="Vérifie : volume, fréquence, prises du casque, autre poste, alternat.",
    P3="Continue d'annoncer position et intentions, en commençant par « je transmets sans recevoir ».",
    P4="Reste en conditions de vol à vue et pose-toi sur l'aérodrome approprié le plus proche.",
    P5="N'entre pas dans un espace contrôlé sans clairance déjà reçue.", P6="Une fois posé, préviens le contrôle par téléphone sans attendre.",
    SG=[["#27c466",0,"Vert continu : autorisé à atterrir","s1"],["#e23b4e",0,"Rouge continu : cède le passage et continue le tour de piste","s2"],["#27c466",1,"Éclats verts : reviens pour atterrir","s3"],["#e23b4e",1,"Éclats rouges : aérodrome dangereux, n'atterris pas","s4"],["#fff",1,"Éclats blancs : atterris ici et gagne l'aire de trafic","s5"],["#e23b4e",2,"Fusée rouge : n'atterris pas pour le moment","s6"]],
    H1="Transpondeur de bord : 7500, mode ALT.", H2="Le contrôle peut te demander de confirmer le code : réponds seulement si tu le peux.",
    EM0="Ton manuel de vol et les instructions du contrôle passent avant tout.";
var EM={ "7700":["Détresse","#d1343f"], "7600":["Panne radio","#e07a1f"], "7500":["Intervention illicite","#8b3fd1"] };
var EQ=[["none","Aucun"],["c","Mode C"],["s","Mode S"],["adsb","Mode S + ADS-B"]];
function code(){ var c=lget("lf.ulm.sqk","7000"); return /^[0-7]{4}$/.test(c)?c:"7000"; }
function eq(){ var e=lget("lf.ulm.xpeq",""); return /^(none|c|s|adsb)$/.test(e)?e:""; }
function hist(){ try{ var a=JSON.parse(lget("lf.ulm.sqkh","[]")); return Array.isArray(a)?a.filter(function(c){ return /^[0-7]{4}$/.test(c); }).slice(0,4):[]; }catch(e){ return []; } }
function setCode(c){ if(!/^[0-7]{4}$/.test(c)) return; var old=code(); lset("lf.ulm.sqk", c); if(old!==c){ var h=hist().filter(function(x){ return x!==old && x!==c; }); if(old!=="7000" && !EM[old]) h.unshift(old); lset("lf.ulm.sqkh", JSON.stringify(h.slice(0,4))); }
  try{ window.dispatchEvent(new CustomEvent("lfxpdr", { detail:{ code:c } })); }catch(e){} }
function emName(c){ return EM[c] ? T(EM[c][0]) : ""; }
var CSS=".xp-o{position:fixed;inset:0;z-index:100000;background:rgba(5,9,14,.62);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}"
+".xp{background:#121922;color:#e8eef5;width:100%;max-width:520px;max-height:100%;overflow-y:auto;border-radius:20px 20px 0 0;padding:14px max(16px,env(safe-area-inset-right,0px)) calc(18px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px));box-sizing:border-box;display:flex;flex-direction:column;gap:12px}"
+".xp-h{display:flex;align-items:center;gap:10px}.xp-h b{font-size:18px;flex:1}.xp-h small{display:block;font-size:12px;color:#93a3b5;font-weight:500}.xp-x{background:#1f2a36;border:0;color:#e8eef5;width:38px;height:38px;border-radius:50%;font-size:17px}"
+".xp-lcd{background:#0a0f0b;border:2px solid #2b3a2e;border-radius:14px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px}"
+".xp-lcd span{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#7fa186}.xp-dg{font:700 56px/1 ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;letter-spacing:.12em;color:#ffb627;text-shadow:0 0 14px rgba(255,182,39,.35)}"
+".xp-dg i{color:#4d3a12;font-style:normal}.xp-lcd em{font-style:normal;font-weight:800;font-size:13px;padding:4px 8px;border-radius:8px;background:#1d2a20;color:#9fe0ad}.xp-lcd em.u{color:#fff}"
+".xp-pad{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.xp-pad button{height:54px;border-radius:12px;border:1px solid #2a3644;background:#1b2430;color:#e8eef5;font:700 22px/1 inherit}.xp-pad button:active{background:#2a3644}.xp-pad .k2{font-size:15px}"
+".xp-q{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.xp-q button{border-radius:12px;border:0;color:#fff;padding:9px 4px;font-weight:800;font-size:18px;display:flex;flex-direction:column;align-items:center;gap:2px}.xp-q button small{font-size:11px;font-weight:600;opacity:.92}.xp-q button.ask{outline:3px solid #fff;outline-offset:-3px}"
+".xp-vfr{border:0;border-radius:12px;background:#1f6fe0;color:#fff;font-weight:800;font-size:17px;padding:12px}"
+".xp-t{font-size:12px;font-weight:700;color:#93a3b5;text-transform:uppercase;letter-spacing:.06em}"
+".xp-rc{display:flex;gap:8px;flex-wrap:wrap}.xp-rc button{border:1px solid #2a3644;background:#1b2430;color:#ffb627;border-radius:999px;padding:6px 12px;font:700 15px ui-monospace,Menlo,Consolas,monospace}"
+".xp-eq{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.xp-eq button{border:1px solid #2a3644;background:#1b2430;color:#cfd9e3;border-radius:10px;padding:8px 2px;font-weight:700;font-size:12px}.xp-eq button.on{background:#e8eef5;color:#121922;border-color:#e8eef5}"
+".xp ul{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;font-size:13.5px;color:#cfd9e3;line-height:1.4}"
+".xp-nb{font-size:12px;line-height:1.45;color:#ffd9a0;background:#2a1f0e;border:1px solid #5a4116;border-radius:12px;padding:10px 12px}"
+".xp-msg{font-size:13.5px;font-weight:700;color:#9fe0ad;text-align:center;background:#12261a;border:1px solid #23492f;border-radius:12px;padding:9px 10px}.xp-msg:empty{display:none}"
+".xp-an{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.xp-an b{font-size:10.5px;font-weight:800;letter-spacing:.08em;padding:3px 7px;border-radius:6px;background:#1d2a20;color:#9fe0ad}.xp-an b.w{background:#3a2a0c;color:#ffcf7a}"
+"@keyframes xpP{50%{box-shadow:0 0 0 5px rgba(255,255,255,.14)}}.xp-lcd.em{animation:xpP 1.5s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.xp-lcd.em{animation:none}}"
+".xp-em{border:1.5px solid;border-radius:16px;padding:13px 14px;background:#161d27;display:flex;flex-direction:column;gap:10px}.xp-em>b{font-size:16px}"
+".xp-em ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:7px;font-size:14.5px;line-height:1.4;color:#e8eef5}.xp-em ol li::marker{font-weight:800}"
+".xp-say{background:#0a0f0b;border-radius:12px;padding:11px 12px;font-size:14.5px;font-weight:700;line-height:1.55;color:#fff}"
+".xp-pos{display:flex;flex-direction:column;gap:2px;background:#0a0f0b;border-radius:12px;padding:10px 12px}.xp-pos span{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#7fa186}.xp-pos b{font:700 19px/1.3 ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;color:#ffb627;user-select:text;-webkit-user-select:text}.xp-pos small{font-size:12px;color:#93a3b5}"
+".xp-sig{display:grid;grid-template-columns:22px 1fr;gap:8px 8px;align-items:center;font-size:13.5px;line-height:1.35;color:#e8eef5}.xp-sig i{width:16px;height:16px;border-radius:50%;justify-self:center}.xp-sig i.f{width:10px;height:10px;box-shadow:0 0 0 3px rgba(255,255,255,.18)}.xp-sig i.r{width:10px;height:16px;border-radius:5px 5px 2px 2px}"
+".xp-em small.n{font-size:12px;color:#93a3b5;line-height:1.4}"
+".xp-rem{display:flex;align-items:center;justify-content:space-between;border:0;background:none;padding:2px 0;color:#93a3b5;font:700 12px/1 inherit;text-transform:uppercase;letter-spacing:.06em;width:100%}.xp-rem em{font-style:normal;color:#8fb2ff;text-transform:none;letter-spacing:0;font-size:13px}";
var typed="", ask="", el=null, rem=false, pos=null, posT=0, locating=false, last="";
function tap(){ try{ if(navigator.vibrate) navigator.vibrate(8); }catch(e){} }
function dm(v, a, b, w){ var x=Math.abs(v), d=Math.floor(x), m=((x-d)*60).toFixed(2); if(m==="60.00"){ d++; m="0.00"; } return (v>=0?a:b)+" "+("00"+d).slice(-w)+"° "+(m.length<5?"0":"")+m+"'"; }
function locate(){ if(locating || (pos && Date.now()-posT<30000) || !navigator.geolocation) return; locating=true;
  try{ navigator.geolocation.getCurrentPosition(function(p){ locating=false; pos=p.coords; posT=Date.now(); if(el) paint(last); }, function(){ locating=false; }, { enableHighAccuracy:true, maximumAge:30000, timeout:10000 }); }catch(e){ locating=false; } }
function posHtml(){ var h='<div class="xp-pos"><span>'+esc(T("Ta position"))+'</span>';
  if(pos){ var d=new Date(posT), u=("0"+d.getUTCHours()).slice(-2)+":"+("0"+d.getUTCMinutes()).slice(-2); h+='<b>'+esc(dm(pos.latitude,"N","S",2))+'<br>'+esc(dm(pos.longitude,"E","W",3))+'</b><small>'+esc(T("GPS du téléphone"))+" · "+u+' UTC</small>'; }
  else h+='<small>'+esc(T("Position GPS en attente…"))+'</small>';
  return h+'</div>'; }
function li(a){ return a.map(function(x){ return '<li>'+esc(T(x[0],x[1]))+'</li>'; }).join(""); }
function emHtml(c){ var col=EM[c][1], h='<div class="xp-em" style="border-color:'+col+'"><b>'+esc(T(EM[c][0]+" : à faire"))+'</b>';
  if(c==="7700"){ locate(); h+='<ol>'+li([[E1,"e1"],[E2,"e2"],[E3,"e3"]])+'</ol><div class="xp-say">'+esc(T(E4,"e4"))+'</div>'+posHtml(); }
  else if(c==="7600"){ h+='<ol>'+li([[P1,"p1"],[P2,"p2"],[P3,"p3"],[P4,"p4"],[P5,"p5"],[P6,"p6"]])+'</ol><div class="xp-t">'+esc(T("Signaux lumineux de la tour, en vol"))+'</div><div class="xp-sig">'+SG.map(function(g){ return '<i class="'+(g[1]===1?"f":g[1]===2?"r":"")+'" style="background:'+g[0]+'"></i><div>'+esc(T(g[2],g[3]))+'</div>'; }).join("")+'</div>'; }
  else h+='<ol>'+li([[H1,"h1"],[H2,"h2"]])+'</ol>';
  return h+'<small class="n">'+esc(T(EM0,"em0"))+'</small></div>'; }
function annun(e){ if(!e) return ""; var a=e==="none"?[["PAS DE TRANSPONDEUR À BORD",1]]:e==="c"?[["MODE C"],["ALT"]]:e==="s"?[["MODE S"],["ALT"]]:[["MODE S"],["ADS-B"],["ALT"]];
  return '<div class="xp-an">'+a.map(function(x){ return '<b class="'+(x[1]?"w":"")+'">'+esc(x[1]?T(x[0]):x[0])+'</b>'; }).join("")+'</div>'; }
function digits(){ var c=typed||code(), h=""; for(var i=0;i<4;i++){ h+= typed ? (i<typed.length?typed[i]:"<i>–</i>") : c[i]; } return h; }
function paint(msg){ if(!el) return; last=msg||""; var c=code(), em=EM[c], e=eq(), h="";
  h+='<div class="xp-h"><div style="flex:1"><b>📟 '+esc(T("Transpondeur"))+'</b><small>'+esc(T("Aide-mémoire · n'émet rien"))+'</small></div><button class="xp-x" data-x="close" aria-label="'+esc(T("Fermer"))+'">✕</button></div>';
  h+='<div class="xp-lcd'+(em&&!typed?" em":"")+'" style="'+(em&&!typed?"border-color:"+em[1]:"")+'"><div><span>'+esc(typed?T("Tape le code donné par le contrôle"):T("Code affiché"))+'</span><div class="xp-dg">'+digits()+'</div>'+annun(e)+'</div><em class="'+(em&&!typed?"u":"")+'" style="'+(em&&!typed?"background:"+em[1]:"")+'">'+esc(typed?"…":em?emName(c):c==="7000"?T("VFR"):"ATC")+'</em></div>';
  h+='<div class="xp-msg">'+esc(msg||"")+'</div>';
  if(em && !typed) h+=emHtml(c);
  h+='<div class="xp-pad">'; ["1","2","3","4","5","6","7","0"].forEach(function(d){ h+='<button data-d="'+d+'">'+d+'</button>'; }); h+='</div>';
  h+='<div class="xp-pad" style="grid-template-columns:1fr 2fr"><button class="k2" data-x="del">⌫ '+esc(T("Effacer"))+'</button><button class="xp-vfr" data-c="7000">7000 · '+esc(T("VFR"))+'</button></div>';
  var hs=hist(); if(hs.length){ h+='<div class="xp-t">'+esc(T("Derniers codes"))+'</div><div class="xp-rc">'+hs.map(function(x){ return '<button data-c="'+x+'">'+x+'</button>'; }).join("")+'</div>'; }
  h+='<div class="xp-t">'+esc(T("Codes d'urgence"))+'</div><div class="xp-q">'+["7700","7600","7500"].map(function(x){ return '<button data-c="'+x+'" class="'+(ask===x?"ask":"")+'" style="background:'+EM[x][1]+'">'+x+'<small>'+esc(ask===x?T("Touche encore pour confirmer"):emName(x))+'</small></button>'; }).join("")+'</div>';
  h+='<div class="xp-t">'+esc(T("Mon transpondeur à bord"))+'</div><div class="xp-eq">'+EQ.map(function(q){ return '<button data-eq="'+q[0]+'" class="'+(e===q[0]?"on":"")+'">'+esc(T(q[1]))+'</button>'; }).join("")+'</div>';
  h+='<button class="xp-rem" data-x="rem"><span>'+esc(T("Rappels"))+'</span><em>'+esc(T(rem?"Masquer":"Voir"))+' '+(rem?"▴":"▾")+'</em></button>';
  if(rem) h+='<ul><li>'+esc(T(R1,"r1"))+'</li><li>'+esc(T(R2,"r2"))+'</li><li>'+esc(T(R3,"r3"))+'</li><li>'+esc(T(R4,"r4"))+'</li><li>'+esc(T(R5,"r5"))+'</li><li>'+esc(T(R6,"r6"))+'</li></ul>';
  h+='<div class="xp-nb">⚠️ '+esc(T(NB,"nb"))+'</div>';
  el.querySelector(".xp").innerHTML=h; }
function done(c){ typed=""; ask=""; setCode(c); paint(T("Code mis en mémoire")+" : "+c+" · "+T("Affiche aussi ce code sur ton transpondeur")); }
function onClick(e){ if(e.target===el) return close(); var b=e.target.closest("button"); if(!b) return; var d=b.dataset;
  tap(); if(d.x==="close") return close();
  if(d.x==="rem"){ rem=!rem; return paint(last); }
  if(d.x==="del"){ typed=typed.slice(0,-1); ask=""; return paint(); }
  if(d.d){ ask=""; typed=(typed.length>=4?"":typed)+d.d; if(typed.length===4){ var t=typed; if(EM[t]){ typed=""; ask=t; return paint(); } return done(t); } return paint(); }
  if(d.c){ typed=""; if(EM[d.c] && ask!==d.c){ ask=d.c; return paint(); } return done(d.c); }
  if(d.eq){ lset("lf.ulm.xpeq", d.eq); try{ window.dispatchEvent(new CustomEvent("lfxpdr", { detail:{ code:code() } })); }catch(x){} return paint(); } }
function close(){ if(el){ el.remove(); el=null; } typed=""; ask=""; rem=false; }
function open(){ if(!document.getElementById("xpCss")){ var st=document.createElement("style"); st.id="xpCss"; st.textContent=CSS; document.head.appendChild(st); }
  close(); el=document.createElement("div"); el.className="xp-o"; el.id="lfXp"; el.setAttribute("data-no-i18n",""); el.innerHTML='<div class="xp" role="dialog" aria-modal="true"></div>'; el.addEventListener("click", onClick); document.body.appendChild(el); paint(); }
// texte ajouté à l'alerte d'une zone TMZ pendant la navigation
function tmz(){ var e=eq(); return e==="none" ? T("Sans transpondeur à bord : TMZ interdite sans accord du contrôle") : T("Règle ton transpondeur")+" : "+code()+" ALT"; }
window.LFXpdr={ open:open, close:close, code:code, eq:eq, tmz:tmz, emName:emName, isEm:function(c){ return !!EM[c||code()]; } };
})();
