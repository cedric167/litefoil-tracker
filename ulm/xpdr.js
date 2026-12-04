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
"Affiche aussi ce code sur ton transpondeur":["Also set this code on your transponder","Pon también este código en tu transpondedor"]};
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
+".xp-msg{font-size:13px;color:#9fe0ad;min-height:18px;text-align:center}";
var typed="", ask="", el=null;
function digits(){ var c=typed||code(), h=""; for(var i=0;i<4;i++){ h+= typed ? (i<typed.length?typed[i]:"<i>–</i>") : c[i]; } return h; }
function paint(msg){ if(!el) return; var c=code(), em=EM[c], e=eq(), h="";
  h+='<div class="xp-h"><div style="flex:1"><b>📟 '+esc(T("Transpondeur"))+'</b><small>'+esc(T("Aide-mémoire · n'émet rien"))+'</small></div><button class="xp-x" data-x="close" aria-label="'+esc(T("Fermer"))+'">✕</button></div>';
  h+='<div class="xp-lcd" style="'+(em&&!typed?"border-color:"+em[1]:"")+'"><div><span>'+esc(typed?T("Tape le code donné par le contrôle"):T("Code affiché"))+'</span><div class="xp-dg">'+digits()+'</div></div><em class="'+(em&&!typed?"u":"")+'" style="'+(em&&!typed?"background:"+em[1]:"")+'">'+esc(typed?"…":em?emName(c):c==="7000"?T("VFR"):"ATC")+'</em></div>';
  h+='<div class="xp-pad">'; ["1","2","3","4","5","6","7","0"].forEach(function(d){ h+='<button data-d="'+d+'">'+d+'</button>'; }); h+='</div>';
  h+='<div class="xp-pad" style="grid-template-columns:1fr 2fr"><button class="k2" data-x="del">⌫ '+esc(T("Effacer"))+'</button><button class="xp-vfr" data-c="7000">7000 · '+esc(T("VFR"))+'</button></div>';
  var hs=hist(); if(hs.length){ h+='<div class="xp-t">'+esc(T("Derniers codes"))+'</div><div class="xp-rc">'+hs.map(function(x){ return '<button data-c="'+x+'">'+x+'</button>'; }).join("")+'</div>'; }
  h+='<div class="xp-t">'+esc(T("Codes d'urgence"))+'</div><div class="xp-q">'+["7700","7600","7500"].map(function(x){ return '<button data-c="'+x+'" class="'+(ask===x?"ask":"")+'" style="background:'+EM[x][1]+'">'+x+'<small>'+esc(ask===x?T("Touche encore pour confirmer"):emName(x))+'</small></button>'; }).join("")+'</div>';
  h+='<div class="xp-msg">'+esc(msg||"")+'</div>';
  h+='<div class="xp-t">'+esc(T("Mon transpondeur à bord"))+'</div><div class="xp-eq">'+EQ.map(function(q){ return '<button data-eq="'+q[0]+'" class="'+(e===q[0]?"on":"")+'">'+esc(T(q[1]))+'</button>'; }).join("")+'</div>';
  h+='<div class="xp-t">'+esc(T("Rappels"))+'</div><ul><li>'+esc(T(R1,"r1"))+'</li><li>'+esc(T(R2,"r2"))+'</li><li>'+esc(T(R3,"r3"))+'</li><li>'+esc(T(R4,"r4"))+'</li><li>'+esc(T(R5,"r5"))+'</li><li>'+esc(T(R6,"r6"))+'</li></ul>';
  h+='<div class="xp-nb">⚠️ '+esc(T(NB,"nb"))+'</div>';
  el.querySelector(".xp").innerHTML=h; }
function done(c){ typed=""; ask=""; setCode(c); paint(T("Code mis en mémoire")+" : "+c+" · "+T("Affiche aussi ce code sur ton transpondeur")); }
function onClick(e){ if(e.target===el) return close(); var b=e.target.closest("button"); if(!b) return; var d=b.dataset;
  if(d.x==="close") return close();
  if(d.x==="del"){ typed=typed.slice(0,-1); ask=""; return paint(); }
  if(d.d){ ask=""; typed=(typed.length>=4?"":typed)+d.d; if(typed.length===4){ var t=typed; if(EM[t]){ typed=""; ask=t; return paint(); } return done(t); } return paint(); }
  if(d.c){ typed=""; if(EM[d.c] && ask!==d.c){ ask=d.c; return paint(); } return done(d.c); }
  if(d.eq){ lset("lf.ulm.xpeq", d.eq); try{ window.dispatchEvent(new CustomEvent("lfxpdr", { detail:{ code:code() } })); }catch(x){} return paint(); } }
function close(){ if(el){ el.remove(); el=null; } typed=""; ask=""; }
function open(){ if(!document.getElementById("xpCss")){ var st=document.createElement("style"); st.id="xpCss"; st.textContent=CSS; document.head.appendChild(st); }
  close(); el=document.createElement("div"); el.className="xp-o"; el.id="lfXp"; el.setAttribute("data-no-i18n",""); el.innerHTML='<div class="xp" role="dialog" aria-modal="true"></div>'; el.addEventListener("click", onClick); document.body.appendChild(el); paint(); }
// texte ajouté à l'alerte d'une zone TMZ pendant la navigation
function tmz(){ var e=eq(); return e==="none" ? T("Sans transpondeur à bord : TMZ interdite sans accord du contrôle") : T("Règle ton transpondeur")+" : "+code()+" ALT"; }
window.LFXpdr={ open:open, close:close, code:code, eq:eq, tmz:tmz, emName:emName, isEm:function(c){ return !!EM[c||code()]; } };
})();
