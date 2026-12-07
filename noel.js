/* Habillage de Noël de l'accueil : flocons, guirlande, neige posée, bonnet, houx.
   S'allume tout seul du 1er décembre au 2 janvier inclus, puis disparaît sans rien toucher d'autre.
   Essai hors saison : ajouter ?noel=1 à l'adresse. Coupure : localStorage "lf-noel" = "0". */
(function(){
  var d=new Date(), m=d.getMonth(), j=d.getDate(), force=/[?&]noel=1/.test(location.search);
  var saison=(m===11) || (m===0 && j<=2);
  try{ if(localStorage.getItem("lf-noel")==="0" && !force) return; }catch(e){}
  if(!saison && !force) return;

  var css=
  ".nl-snow{position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden}"+
  "body:has(#tab-dash[hidden]) .nl-snow{display:none}"+
  ".nl-snow i{position:absolute;top:-12px;border-radius:50%;background:#fff;box-shadow:0 0 4px rgba(120,190,200,.9);opacity:.9;animation:nlFall linear infinite;will-change:transform}"+
  "@keyframes nlFall{to{transform:translate3d(18px,105vh,0)}}"+
  ".nl-gar{position:absolute;left:0;right:0;top:0;height:48px;z-index:3;pointer-events:none}"+
  ".nl-gar svg{width:100%;height:100%;display:block;overflow:visible}"+
  ".nl-gar circle{animation:nlTw 2.4s ease-in-out infinite}"+
  ".nl-gar circle:nth-of-type(2n){animation-delay:1.2s}"+
  "@keyframes nlTw{50%{opacity:.45}}"+
  ".nl-badge{position:absolute;left:12px;top:50px;z-index:3;display:flex;align-items:center;gap:6px;padding:6px 11px 6px 8px;border-radius:999px;background:rgba(6,24,29,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#fff;font-size:12px;font-weight:800;letter-spacing:.02em;pointer-events:none}"+
  ".nl-cap{position:relative;height:0;z-index:2;pointer-events:none}"+
  ".nl-cap:has(+ [hidden]){display:none}"+
  ".nl-cap svg{position:absolute;left:-3px;top:-8px;width:calc(100% + 6px);height:26px;filter:drop-shadow(0 2px 2px rgba(6,40,46,.18))}"+
  ".nl-cap.nl-m svg{top:4px}"+
  ".nl-hat{position:absolute;left:50%;top:-9px;width:50px;margin-left:-30px;transform:rotate(-14deg);z-index:3;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))}"+
  ".nl-holly{width:26px;height:22px;margin-left:6px;flex:none;vertical-align:-5px}"+
  "@media (prefers-reduced-motion:reduce){.nl-snow{display:none}.nl-gar circle{animation:none}}";

  function calme(){ try{ var n=navigator.connection; return !!(n && n.saveData); }catch(e){ return false; } }
  function voeux(){ var l="fr"; try{ l=localStorage.getItem("lf-lang") || (navigator.language||"fr").slice(0,2); }catch(e){}
    return l==="en" ? "Happy holidays" : l==="es" ? "Felices fiestas" : "Joyeuses fêtes"; }

  function neige(el){ if(!el || (el.previousElementSibling && el.previousElementSibling.classList.contains("nl-cap"))) return;
    var w=343, p="M6 12 C4 4 14 2 26 4", x=26, hs=[1,3,0,2,1,3,0,2,1,2], i, nx;
    for(i=0;i<10;i++){ nx=x+(w-52)/10; p+=" S "+(x+nx)/2+" "+hs[i]+" "+nx+" "+(3+hs[(i+3)%10]/2); x=nx; }
    p+=" C "+(w-10)+" 2 "+w+" 6 "+(w-5)+" 12";
    var dr=[9,14,8,20,10,13,24,9,16,11,8,18,10], st=(w-11)/dr.length, x2; x=w-5;
    for(i=0;i<dr.length;i++){ x2=x-st; p+=" C "+(x-st*.15)+" "+(dr[i]+4)+" "+(x2+st*.15)+" "+(dr[i]+4)+" "+x2+" 12"; x=x2; }
    var c=document.createElement("div"); c.className="nl-cap"; c.setAttribute("aria-hidden","true");
    if(parseFloat(getComputedStyle(el).marginTop)>6) c.className+=" nl-m";
    c.innerHTML='<svg viewBox="0 0 343 26" preserveAspectRatio="none"><path d="'+p+'Z" fill="#fff"/></svg>';
    el.parentNode.insertBefore(c,el); }

  function poser(){
    if(document.querySelector(".nl-snow, .nl-gar")) return;
    var st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);

    if(!calme()){ var sn=document.createElement("div"); sn.className="nl-snow"; sn.setAttribute("aria-hidden","true");
      for(var i=0;i<30;i++){ var f=document.createElement("i"), s=2+((i*7)%5);
        f.style.cssText="left:"+((i*37)%100)+"%;width:"+s+"px;height:"+s+"px;animation-duration:"+(9+(i%7)*2)+"s;animation-delay:-"+((i*1.7)%16)+"s"; sn.appendChild(f); }
      document.body.appendChild(sn); }

    var hero=document.getElementById("hero");
    if(hero){ var g=document.createElement("div"); g.className="nl-gar"; g.setAttribute("aria-hidden","true");
      g.innerHTML='<svg viewBox="0 0 343 48" preserveAspectRatio="none"><path d="M-4 4 Q 40 34 86 12 Q 130 36 172 12 Q 214 36 258 12 Q 302 34 347 4" fill="none" stroke="rgba(8,30,34,.75)" stroke-width="1.6"/></svg>';
      hero.appendChild(g);
      try{ var svg=g.querySelector("svg"), w=g.querySelector("path"), L=w.getTotalLength(), cols=["#ff5a5f","#ffd166","#7fe6dc","#ffffff","#ff5a5f","#58d68d"];
        for(var k=1;k<16;k++){ var pt=w.getPointAtLength(L*k/16), c=document.createElementNS("http://www.w3.org/2000/svg","circle"), col=cols[k%cols.length];
          c.setAttribute("cx",pt.x); c.setAttribute("cy",pt.y+4.5); c.setAttribute("r",4.2); c.setAttribute("fill",col); c.style.filter="drop-shadow(0 0 5px "+col+")"; svg.appendChild(c); } }catch(e){}
      var b=document.createElement("div"); b.className="nl-badge";
      b.innerHTML='<svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1l4 5H9.8l3.7 4.5H10.6L14.5 15H9.2v2.5H6.8V15H1.5l3.9-4.5H2.5L6.2 6H4z" fill="#58d68d"/><circle cx="8" cy="1.6" r="1.4" fill="#ffd166"/></svg><span></span>';
      b.lastChild.textContent=voeux(); hero.appendChild(b); }

    neige(document.getElementById("homeCond"));
    neige(document.getElementById("homeUlm"));

    var big=document.querySelector("#bnav .bn-comm, .bnav .bn-comm");
    if(big){ var h=document.createElementNS("http://www.w3.org/2000/svg","svg"); h.setAttribute("viewBox","0 0 50 40"); h.setAttribute("class","nl-hat"); h.setAttribute("aria-hidden","true");
      h.innerHTML='<path d="M7 30 C9 13 22 3 35 6 C43 8 46 16 45 23 C41 15 35 14 31 18 C35 22 37 27 37 31 Z" fill="#e5484d"/><path d="M12 22 C16 12 24 7 33 8" fill="none" stroke="#ff8a8e" stroke-width="2" stroke-linecap="round" opacity=".7"/><rect x="3" y="27" width="38" height="10" rx="5" fill="#fff"/><circle cx="45" cy="24" r="5" fill="#fff"/>';
      big.appendChild(h); }

    var t=document.querySelector("#tab-dash .qk-head b");
    if(t) t.insertAdjacentHTML("afterend",'<svg class="nl-holly" viewBox="0 0 26 22" aria-hidden="true"><path d="M12 12C7 13 4 11 1 7c2 0 3-1 3-3 2 2 4 1 5-1 1 3 3 5 3 9z" fill="#1f9d63"/><path d="M13 12c1-5 4-8 9-9-1 2 0 3 2 4-2 1-3 3-2 5-3-1-6 0-9 0z" fill="#27b574"/><circle cx="11" cy="15" r="3" fill="#e5484d"/><circle cx="16" cy="16" r="3" fill="#e5484d"/><circle cx="13.5" cy="12" r="2.6" fill="#ff5a5f"/></svg>');
  }

  function go(){ try{ poser(); }catch(e){} }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",go); else go();
})();
