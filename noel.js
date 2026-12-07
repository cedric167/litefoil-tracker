/* Habillage de Noël de l'accueil : flocons, guirlande de sapin illuminée, neige posée, bonnet, houx.
   S'allume tout seul du 1er décembre au 2 janvier inclus, puis disparaît sans rien toucher d'autre.
   Essai hors saison : ajouter ?noel=1 à l'adresse. Coupure : localStorage "lf-noel" = "0". */
(function(){
  var d=new Date(), m=d.getMonth(), j=d.getDate(), force=/[?&]noel=1/.test(location.search);
  var saison=(m===11) || (m===0 && j<=2);
  try{ if(localStorage.getItem("lf-noel")==="0" && !force) return; }catch(e){}
  if(!saison && !force) return;

  var NS="http://www.w3.org/2000/svg";
  var FLOCON="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='1.5' stroke-linecap='round'%3E%3Cpath d='M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 5.5L9.8 3.6M12 5.5l2.2-1.9M12 18.5l-2.2 1.9M12 18.5l2.2 1.9M6.4 8.8L3.6 9.3M6.4 8.8L5.9 6M17.6 15.2l2.8-.5M17.6 15.2l.5 2.8M6.4 15.2l-2.8-.5M6.4 15.2L5.9 18M17.6 8.8l2.8.5M17.6 8.8l.5-2.8'/%3E%3C/svg%3E\")";

  var css=
  ".nl-snow{position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden}"+
  "body:has(#tab-dash[hidden]) .nl-snow{display:none}"+
  ".nl-snow i{position:absolute;top:-24px;animation:nlFall linear infinite;will-change:transform}"+
  ".nl-snow b{display:block;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff 0%,#fff 45%,rgba(214,240,248,.75) 100%);box-shadow:0 0 6px rgba(140,205,220,.75);animation:nlSway ease-in-out infinite alternate}"+
  ".nl-snow b.nl-f{border-radius:0;background:"+FLOCON+" center/contain no-repeat;box-shadow:none;filter:drop-shadow(0 0 3px rgba(120,200,220,.9));animation-name:nlSpin}"+
  "@keyframes nlFall{to{transform:translate3d(0,112vh,0)}}"+
  "@keyframes nlSway{from{transform:translateX(-11px)}to{transform:translateX(11px)}}"+
  "@keyframes nlSpin{from{transform:translateX(-12px) rotate(0)}to{transform:translateX(12px) rotate(150deg)}}"+
  ".nl-gar{position:absolute;left:0;right:0;top:0;height:64px;z-index:2;pointer-events:none}"+
  ".nl-gar svg{display:block;overflow:visible;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}"+
  ".nl-gar .nl-bulb{animation:nlTw 2.6s ease-in-out infinite}"+
  ".nl-gar .nl-bulb:nth-of-type(3n){animation-delay:.9s}.nl-gar .nl-bulb:nth-of-type(3n+1){animation-delay:1.7s}"+
  "@keyframes nlTw{0%,100%{opacity:1}50%{opacity:.5}}"+
  ".nl-badge{position:absolute;left:12px;top:64px;z-index:3;display:flex;align-items:center;gap:7px;padding:6px 13px 6px 9px;border-radius:999px;background:linear-gradient(135deg,rgba(8,34,40,.72),rgba(8,34,40,.48));-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(255,214,120,.55);box-shadow:0 4px 14px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.18);color:#fff;font-size:12.5px;font-weight:800;letter-spacing:.03em;pointer-events:none}"+
  ".nl-badge span{background:linear-gradient(90deg,#fff 0%,#ffe9b0 50%,#fff 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}"+
  ".nl-cap{position:relative;height:0;z-index:2;pointer-events:none}"+
  ".nl-cap:has(+ [hidden]){display:none}"+
  ".nl-cap svg{position:absolute;left:0;top:-11px;display:block;overflow:visible;filter:drop-shadow(0 3px 3px rgba(6,40,60,.22))}"+
  ".bnav .bn-comm svg.nl-hat{position:absolute;left:50%;top:-40px;width:78px;height:auto;margin-left:-47px;stroke:none;transform:rotate(-18deg);z-index:3;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.28))}"+
  ".nl-holly{width:30px;height:26px;margin-left:6px;flex:none;vertical-align:-6px;filter:drop-shadow(0 1px 2px rgba(0,40,20,.25))}"+
  ".nl-sled{position:absolute;left:50%;top:76px;width:0;height:0;z-index:2;pointer-events:none;will-change:transform}"+
  ".nl-sled svg{position:absolute;left:-84px;top:-40px;width:168px;height:75px;overflow:visible;filter:drop-shadow(0 2px 4px rgba(0,0,0,.55))}"+
  ".nl-sled .nl-tr{animation:nlTw 1.1s ease-in-out infinite}.nl-sled .nl-tr:nth-of-type(2n){animation-delay:.5s}"+
  "@media (prefers-reduced-motion:reduce){.nl-snow{display:none}.nl-gar .nl-bulb{animation:none}}";

  function calme(){ try{ var n=navigator.connection; return !!(n && n.saveData); }catch(e){ return false; } }
  function voeux(){ var l="fr"; try{ l=localStorage.getItem("lf-lang") || (navigator.language||"fr").slice(0,2); }catch(e){}
    return l==="en" ? "Happy holidays" : l==="es" ? "Felices fiestas" : "Joyeuses fêtes"; }
  var graine=7; function alea(){ graine=(graine*16807)%2147483647; return graine/2147483647; }
  function el(n,a,p){ var e=document.createElementNS(NS,n); for(var k in a) e.setAttribute(k,a[k]); if(p) p.appendChild(e); return e; }

  /* ---- guirlande de sapin avec ampoules, dessinée à la largeur réelle de la photo ---- */
  function guirlande(hero){ var old=hero.querySelector(".nl-gar"); if(old) old.remove();
    var W=hero.clientWidth||343, H=64, n=Math.max(3,Math.round(W/92)), pas=(W+16)/n, i, x0, p="M-8 3";
    for(i=0;i<n;i++){ x0=-8+pas*i; p+=" Q "+(x0+pas/2)+" 44 "+(x0+pas)+" 3"; }
    var g=document.createElement("div"); g.className="nl-gar"; g.setAttribute("aria-hidden","true");
    var svg=el("svg",{width:W,height:H,viewBox:"0 0 "+W+" "+H}); g.appendChild(svg); hero.appendChild(g);
    var defs=el("defs",{},svg), cols=["#ff4d5a","#ffc94d","#3ddc97","#7fe6dc","#ffffff","#ff8a3d"];
    cols.forEach(function(c,k){ var r=el("radialGradient",{id:"nlG"+k},defs); el("stop",{offset:"0","stop-color":c,"stop-opacity":".75"},r); el("stop",{offset:"1","stop-color":c,"stop-opacity":"0"},r); });
    var fil=el("path",{d:p,fill:"none",stroke:"#0a3d2a","stroke-width":"5","stroke-linecap":"round"},svg), L=fil.getTotalLength();
    var verts=["#0b5237","#0f6b46","#168a57","#1fa56a","#2dbd7c"], t, pt, q, ang, a2, lg, s;
    graine=7;
    for(t=0;t<L;t+=2.6){ pt=fil.getPointAtLength(t); q=fil.getPointAtLength(Math.min(L,t+1)); ang=Math.atan2(q.y-pt.y,q.x-pt.x);
      for(s=-1;s<=1;s+=2){ a2=ang+s*(0.75+alea()*0.95); lg=6+alea()*6.5;
        el("line",{x1:pt.x,y1:pt.y,x2:(pt.x+Math.cos(a2)*lg).toFixed(1),y2:(pt.y+Math.sin(a2)*lg).toFixed(1),stroke:verts[(alea()*verts.length)|0],"stroke-width":"1.5","stroke-linecap":"round"},svg); } }
    // un peu de givre sur le dessus des branches
    for(t=6;t<L;t+=11+alea()*9){ pt=fil.getPointAtLength(t); el("circle",{cx:(pt.x+alea()*6-3).toFixed(1),cy:(pt.y-3-alea()*3).toFixed(1),r:(0.9+alea()*0.9).toFixed(1),fill:"#fff",opacity:".85"},svg); }
    // ampoules
    var nb=Math.round(L/27), k, c, x, y, b;
    for(k=1;k<nb;k++){ pt=fil.getPointAtLength(L*k/nb); x=pt.x; y=pt.y+3; c=k%cols.length;
      b=el("g",{"class":"nl-bulb"},svg);
      el("circle",{cx:x,cy:y+10,r:13,fill:"url(#nlG"+c+")"},b);
      el("rect",{x:x-2.3,y:y,width:4.6,height:4.4,rx:1,fill:"#c9a24a"},b);
      el("path",{d:"M"+x+" "+(y+4)+" C"+(x+5.2)+" "+(y+7)+" "+(x+5.6)+" "+(y+14)+" "+x+" "+(y+16.5)+" C"+(x-5.6)+" "+(y+14)+" "+(x-5.2)+" "+(y+7)+" "+x+" "+(y+4)+"Z",fill:cols[c]},b);
      el("ellipse",{cx:x-1.7,cy:y+8.6,rx:1.1,ry:2.3,fill:"#fff",opacity:".7"},b); }
    // nœuds rouges aux points d'accroche
    for(i=1;i<n;i++){ x=-8+pas*i; b=el("g",{transform:"translate("+x+" 5)"},svg);
      el("path",{d:"M0 0 C-5 -7 -13 -7 -12 0 C-13 7 -5 7 0 0 C5 -7 13 -7 12 0 C13 7 5 7 0 0Z",fill:"#e5333f"},b);
      el("path",{d:"M-2 2 L-6 13 L-2.5 11 L-1 14 Z M2 2 L6 13 L2.5 11 L1 14 Z",fill:"#c42632"},b);
      el("circle",{r:"2.8",fill:"#ff6b74"},b); }
    return g; }

  /* ---- neige posée sur le haut d'une carte, à sa largeur réelle ---- */
  function neige(cible){ if(!cible) return; var prev=cible.previousElementSibling; if(prev && prev.classList.contains("nl-cap")) prev.remove();
    var W=cible.offsetWidth; if(!W) return;
    var mt=parseFloat(getComputedStyle(cible).marginTop)||0, H=40, n=Math.max(8,Math.round(W/26)), pas=(W-10)/n, i, x;
    var hauts=[6,3,5,2,4,2,5,3,6,2,4,3,5,2,4,6], bas=[17,21,16,30,18,17,36,19,16,26,17,33,18,16,23,17];
    var pts=[], p;
    for(i=0;i<=n;i++) pts.push([5+pas*i, hauts[i%hauts.length]]);
    p="M5 14 Q5 "+pts[0][1]+" "+((pts[0][0]+pts[1][0])/2)+" "+((pts[0][1]+pts[1][1])/2);
    for(i=1;i<n;i++) p+=" Q "+pts[i][0]+" "+pts[i][1]+" "+((pts[i][0]+pts[i+1][0])/2)+" "+((pts[i][1]+pts[i+1][1])/2);
    p+=" Q "+(W-5)+" "+pts[n][1]+" "+(W-5)+" 14";
    var bp=[]; for(i=0;i<=n;i++) bp.push([W-5-pas*i, bas[i%bas.length]]);
    p+=" Q "+(W-5)+" "+bp[0][1]+" "+((bp[0][0]+bp[1][0])/2)+" "+((bp[0][1]+bp[1][1])/2);
    for(i=1;i<n;i++) p+=" Q "+bp[i][0]+" "+bp[i][1]+" "+((bp[i][0]+bp[i+1][0])/2)+" "+((bp[i][1]+bp[i+1][1])/2);
    p+=" Q 5 "+bp[n][1]+" 5 14Z";
    var c=document.createElement("div"); c.className="nl-cap"; c.setAttribute("aria-hidden","true");
    var id="nlN"+(neige.n=(neige.n||0)+1), svg=el("svg",{width:W,height:H,viewBox:"0 0 "+W+" "+H}), defs=el("defs",{},svg), lg=el("linearGradient",{id:id,x1:0,y1:0,x2:0,y2:1},defs);
    el("stop",{offset:"0","stop-color":"#ffffff"},lg); el("stop",{offset:".55","stop-color":"#f6fbfe"},lg); el("stop",{offset:"1","stop-color":"#d5ebf5"},lg);
    el("path",{d:p,fill:"url(#"+id+")"},svg);
    svg.style.top=(mt-14)+"px"; c.appendChild(svg); cible.parentNode.insertBefore(c,cible); }

  function flocons(){ var sn=document.createElement("div"); sn.className="nl-snow"; sn.setAttribute("aria-hidden","true");
    for(var i=0;i<30;i++){ var f=document.createElement("i"), b=document.createElement("b"), etoile=(i%4===0), s=etoile ? 11+((i*5)%8) : 3+((i*7)%5), dur=10+(i%7)*2.2;
      f.style.cssText="left:"+((i*37+11)%100)+"%;animation-duration:"+dur+"s;animation-delay:-"+((i*1.9)%18)+"s;opacity:"+(etoile ? .9 : (.55+((i*3)%5)/11));
      if(etoile) b.className="nl-f";
      b.style.cssText="width:"+s+"px;height:"+s+"px;animation-duration:"+(2.6+(i%5)*.7)+"s";
      f.appendChild(b); sn.appendChild(f); }
    document.body.appendChild(sn); }

  function bonnet(big){ var h=el("svg",{viewBox:"0 0 62 50","class":"nl-hat","aria-hidden":"true"});
    h.innerHTML='<defs><linearGradient id="nlH" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6a70"/><stop offset=".55" stop-color="#e5333f"/><stop offset="1" stop-color="#b01d2a"/></linearGradient>'+
      '<radialGradient id="nlP" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d9e9f1"/></radialGradient></defs>'+
      '<path d="M9 37 C10 17 26 4 41 7 C52 9 57 20 55 31 C51 23 45 19 39 22 C44 27 46 33 46 39 Z" fill="url(#nlH)"/>'+
      '<path d="M39 22 C44 20 50 23 55 31 C53 19 47 12 40 11 C44 15 43 19 39 22Z" fill="#9c1522" opacity=".55"/>'+
      '<path d="M14 26 C18 15 27 9 36 9" fill="none" stroke="#ffb0b4" stroke-width="2.2" stroke-linecap="round" opacity=".65"/>'+
      '<rect x="3" y="33" width="46" height="13" rx="6.5" fill="url(#nlP)"/>'+
      '<g fill="#fff"><circle cx="9" cy="35" r="4.6"/><circle cx="17" cy="33.5" r="4.8"/><circle cx="26" cy="33" r="5"/><circle cx="35" cy="33.5" r="4.8"/><circle cx="43" cy="35" r="4.6"/></g>'+
      '<circle cx="55" cy="33" r="6.6" fill="url(#nlP)"/><circle cx="53.4" cy="31" r="2.4" fill="#fff"/>';
    big.appendChild(h); }

  /* ---- traîneau du Père Noël qui tourne autour de la Terre des univers ---- */
  var TRAINEAU='<svg viewBox="0 0 234 104" aria-hidden="true"><defs><linearGradient id="nlS1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a66"/><stop offset=".55" stop-color="#dc2f3c"/><stop offset="1" stop-color="#9f1623"/></linearGradient><linearGradient id="nlS2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98a4b"/><stop offset="1" stop-color="#7f4c20"/></linearGradient><linearGradient id="nlS3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe59a"/><stop offset="1" stop-color="#e0a52e"/></linearGradient><linearGradient id="nlS4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8703a"/><stop offset="1" stop-color="#6b4320"/></linearGradient><g id="nlR"><g fill="none" stroke="#6f431d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M31 26 L42 31 L48 28"/><path d="M13 26 L3 32 L-3 30"/></g><g fill="none" stroke="#8a5527" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M28 27 L36 35 L42 35"/><path d="M16 27 L8 36 L2 36"/></g><g fill="#2b1a0c"><circle cx="48.5" cy="27.8" r="1.9"/><circle cx="42.5" cy="35" r="1.9"/><circle cx="-3.5" cy="29.8" r="1.9"/><circle cx="1.5" cy="36" r="1.9"/></g><path d="M8 19 l-6 -4 l2 7z" fill="#f1dcc0"/><path d="M29 18 C33 12 37 7 41 3 L48 9 C45 15 41 21 36 27 Z" fill="url(#nlS2)"/><ellipse cx="22" cy="22" rx="15.5" ry="8.2" fill="url(#nlS2)"/><ellipse cx="22" cy="26.5" rx="11" ry="3.4" fill="#e9c08e" opacity=".55"/><path d="M22 14 v16" stroke="#dc2f3c" stroke-width="2.6" stroke-linecap="round"/><path d="M32 13 L40 21" stroke="#dc2f3c" stroke-width="3" stroke-linecap="round"/><circle cx="37.5" cy="20.5" r="2" fill="url(#nlS3)"/><path d="M41 2 l-5 -3 l1.5 5.500z" fill="#8a5527"/><ellipse cx="46" cy="5.5" rx="6.2" ry="4.5" transform="rotate(-14 46 5.5)" fill="url(#nlS2)"/><ellipse cx="51.3" cy="7.3" rx="3.6" ry="2.8" fill="#e2b88a"/><circle cx="46.8" cy="4.2" r="1" fill="#1a1208"/><circle cx="47.1" cy="3.9" r=".35" fill="#fff"/><g fill="none" stroke="#f0d9a8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M43 1 C41.5 -4 42.5 -9 46 -12"/><path d="M42.6 -4 L38.5 -6.5"/><path d="M43.8 -8.5 L47.8 -8"/><path d="M46.5 1 C47.5 -3 50 -6.5 54 -7.5"/><path d="M48.5 -3.5 L52 -2"/></g></g></defs><g fill="url(#nlS3)"><path class="nl-tr" d="M6 60l1.6 3.6 3.6 1.6-3.6 1.6-1.6 3.6-1.6-3.6-3.6-1.6 3.6-1.600z"/><path class="nl-tr" d="M17 48l1.2 2.7 2.7 1.2-2.7 1.2-1.2 2.7-1.2-2.7-2.7-1.2 2.7-1.200z"/><path class="nl-tr" d="M21 70l1.4 3.1 3.1 1.4-3.1 1.4-1.4 3.1-1.4-3.1-3.1-1.4 3.1-1.400z"/><circle class="nl-tr" cx="11" cy="78" r="1.5"/><circle class="nl-tr" cx="27" cy="58" r="1.2"/><circle class="nl-tr" cx="3" cy="49" r="1.1"/></g><path d="M90 60 C112 53 132 55 150 52 C170 49 188 46 204 41" fill="none" stroke="#e0a52e" stroke-width="1.3" stroke-linecap="round"/><use href="#nlR" x="114" y="36"/><g transform="translate(168 25)"><use href="#nlR"/><circle cx="54.8" cy="6.8" r="2.3" fill="#ff2d3d"/><circle cx="54.8" cy="6.8" r="4.6" fill="#ff2d3d" opacity=".28"/></g><circle cx="168.8" cy="43.6" r="2.1" fill="#2b1a0c"/><g transform="translate(30 42)"><path d="M4 47 C-3 47 -4 39 3 38 M4 47 H57 C65 47 70 42 68 34 C67 30 62 30 62 34.5" fill="none" stroke="url(#nlS3)" stroke-width="2.8" stroke-linecap="round"/><path d="M17 47 V40 M45 47 V40" stroke="#e0a52e" stroke-width="2.2"/><rect x="10" y="-11" width="8" height="8" rx="1" fill="#27b574"/><path d="M14 -11 v8 M10 -7 h8" stroke="#ffe59a" stroke-width="1.3"/><rect x="17" y="-14" width="7" height="9" rx="1" fill="#3d8bff"/><path d="M20.5 -14 v9 M17 -9.5 h7" stroke="#fff" stroke-width="1.2"/><path d="M12 -11 c-2 -3 1 -4 2 -1 c1 -3 4 -2 2 1z" fill="#ffe59a"/><path d="M8 18 C3 7 6 -5 16 -6 C26 -5 29 7 25 18 Z" fill="url(#nlS4)"/><path d="M11 -4 C13 -8 19 -8 21 -4" fill="none" stroke="#e0a52e" stroke-width="1.6" stroke-linecap="round"/><path d="M11 2 C9 7 9 12 11 16" fill="none" stroke="#c98a4b" stroke-width="1.2" stroke-linecap="round" opacity=".7"/><path d="M28 27 C28 14 32 8 39.5 8 C47 8 51 14 51 27 Z" fill="url(#nlS1)"/><rect x="38" y="10" width="3.2" height="17" fill="#fff"/><rect x="28.5" y="20" width="22.5" height="3.6" fill="#22262b"/><rect x="37.3" y="19.3" width="4.6" height="5" rx=".8" fill="none" stroke="#ffd166" stroke-width="1.3"/><path d="M6 22 C6 34 10 41 20 41 H50 C58 41 62 35 62 27 C62 22 66 20 68.5 23 C69.5 16 63 12 58 15 C54 17.5 52 22 50 27 H34 C28 27 26 22 26 14 C26 9 20 6 14 8 C9 10 6 15 6 22 Z" fill="url(#nlS1)"/><path d="M6 22 C6 15 9 10 14 8 C20 6 26 9 26 14 C26 22 28 27 34 27 H50 C52 22 54 17.5 58 15 C63 12 69.5 16 68.5 23" fill="none" stroke="url(#nlS3)" stroke-width="1.8" stroke-linecap="round"/><path d="M13 33 C17 29 22 37 27 33 S37 37 42 33 S50 35 53 32" fill="none" stroke="#ffd166" stroke-width="1.3" stroke-linecap="round"/><circle cx="13" cy="17" r="1.3" fill="#ffd166"/><circle cx="19" cy="22" r="1.1" fill="#ffd166"/><path d="M44 14 C50 13 55 15 58 19" fill="none" stroke="#dc2f3c" stroke-width="5.4" stroke-linecap="round"/><circle cx="58" cy="19" r="3" fill="#fff"/><circle cx="60.8" cy="19.8" r="2.5" fill="#1f9d63"/><circle cx="40" cy="3" r="5.4" fill="#f6c9a8"/><path d="M34.4 2.5 C33.6 11 37 16 40.5 16 C44 16 47 11 46.2 2.5 C44 6 37 6 34.4 2.500Z" fill="#fff"/><circle cx="43.8" cy="3.8" r="1.2" fill="#f08a8a" opacity=".7"/><circle cx="42.9" cy="1.7" r=".75" fill="#1a1208"/><circle cx="41" cy="4" r="1.1" fill="#e89a84"/><path d="M36.5 5.6 C38.3 4 40.2 4.4 40.8 5.5 C41.4 4.4 43.3 4 45 5.6 C43.3 7.3 41.5 6.9 40.8 6.2 C40.1 6.9 38.3 7.3 36.5 5.600Z" fill="#f2f6f9"/><path d="M34.5 .5 C33.5 -7 38.5 -10.5 44 -8.5 C48 -7 50.5 -3.5 52.5 1 C48.5 -1.5 46.5 -1 45.5 .5 Z" fill="url(#nlS1)"/><rect x="33.6" y="-1.4" width="12.6" height="3.4" rx="1.7" fill="#fff"/><circle cx="53" cy="1.8" r="2.5" fill="#fff"/></g></svg>';
  function traineau(){ var fixe=window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches, sl=null, t0=performance.now(), raf=0;
    function place(a){ var z=Math.cos(a), x=Math.sin(a)*100, y=-22 - z*20 - x*0.10, sc=(0.5+0.5*(z+1)/2);
      sl.style.zIndex=z>=0?4:1; sl.style.opacity=z>=0?1:.8;
      sl.style.transform="translate3d("+x.toFixed(1)+"px,"+y.toFixed(1)+"px,0) scale("+(z>=0?sc:-sc).toFixed(3)+","+sc.toFixed(3)+") rotate("+(z>=0?-6:6)+"deg)"; }
    function tour(now){ raf=0; if(!sl || !sl.isConnected || !sl.offsetParent) return; place(((now-t0)/11000)*2*Math.PI+0.6); raf=requestAnimationFrame(tour); }
    function veille(){ var orb=document.querySelector("#uhHero .uh-orb"); if(!orb || !orb.offsetParent) return;
      if(!sl || !sl.isConnected || sl.parentNode!==orb){ sl=document.createElement("div"); sl.className="nl-sled"; sl.setAttribute("aria-hidden","true"); sl.innerHTML=TRAINEAU; orb.appendChild(sl); place(0.9); }
      if(!fixe && !raf && !document.hidden) raf=requestAnimationFrame(tour); }
    veille(); setInterval(veille,1200); }

  function poser(){
    if(document.querySelector(".nl-snow, .nl-gar")) return;
    var st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);
    if(!calme()) flocons();

    var hero=document.getElementById("hero");
    if(hero){ try{ guirlande(hero); }catch(e){}
      var b=document.createElement("div"); b.className="nl-badge";
      b.innerHTML='<svg width="17" height="20" viewBox="0 0 17 20" aria-hidden="true"><path d="M8.5 2.6l4 5H10.4l3.8 4.6H11.3l4.2 4.8H9.7V20H7.3v-3H1.5l4.2-4.8H2.8l3.8-4.6H4.5z" fill="#3ddc97"/><circle cx="6.3" cy="10.6" r="1" fill="#ff4d5a"/><circle cx="10.6" cy="14.6" r="1" fill="#ffc94d"/><circle cx="9.6" cy="7.2" r=".9" fill="#7fe6dc"/><path d="M8.5 0l.8 1.7 1.8.2-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8L5.9 1.9l1.8-.2z" fill="#ffd166"/></svg><span></span>';
      b.lastChild.textContent=voeux(); hero.appendChild(b); }

    var cartes=[document.getElementById("homeCond"), document.getElementById("homeUlm")];
    cartes.forEach(function(c){ try{ neige(c); }catch(e){} });

    var big=document.querySelector(".bnav .bn-comm"); if(big) bonnet(big);
    try{ traineau(); }catch(e){}

    var t=document.querySelector("#tab-dash .qk-head b");
    if(t) t.insertAdjacentHTML("afterend",'<svg class="nl-holly" viewBox="0 0 30 26" aria-hidden="true"><path d="M14 14C8 15.500 4.500 13 1 8.500c2.300.2 3.600-1 3.500-3.500 2.300 2.300 4.600 1.300 5.800-1.200 1.200 3.500 3.500 5.800 3.700 10.200z" fill="#178a55"/><path d="M15 14c1.200-5.800 4.600-9.300 10.400-10.400-1.100 2.300 0 3.500 2.400 4.600-2.400 1.200-3.500 3.500-2.400 5.800-3.400-1.100-6.900 0-10.400 0z" fill="#22a96b"/><path d="M13.500 13.500C10 12 6.500 10 3.500 8M15.500 13.500c2.500-3 5.500-5.500 9-7.500" fill="none" stroke="#0d6b40" stroke-width=".9" stroke-linecap="round"/><circle cx="12.500" cy="17.500" r="3.500" fill="#e5333f"/><circle cx="18.500" cy="18.500" r="3.500" fill="#d42835"/><circle cx="15.500" cy="14" r="3.100" fill="#ff5562"/><circle cx="11.400" cy="16.300" r="1" fill="#fff" opacity=".75"/><circle cx="14.500" cy="12.900" r=".9" fill="#fff" opacity=".75"/><circle cx="17.500" cy="17.300" r="1" fill="#fff" opacity=".7"/></svg>');

    // la guirlande et la neige suivent la largeur de l'écran (rotation, tablette)
    var tm=null, larg=window.innerWidth;
    window.addEventListener("resize",function(){ if(window.innerWidth===larg) return; larg=window.innerWidth; clearTimeout(tm);
      tm=setTimeout(function(){ try{ if(hero) guirlande(hero); cartes.forEach(neige); }catch(e){} },250); });
    // une carte cachée au départ (Espace ULM) reçoit sa neige dès qu'elle apparaît
    setTimeout(function(){ cartes.forEach(function(c){ if(c && c.offsetWidth && !(c.previousElementSibling && c.previousElementSibling.classList.contains("nl-cap"))) neige(c); }); },3000);
  }

  function go(){ try{ poser(); }catch(e){} }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",go); else go();
})();
