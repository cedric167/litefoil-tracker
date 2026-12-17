/* Lite Foil — Course 3D (jeu). Création originale Lite Foil : mer, ciel, côte et planche dessinés par programme,
   aucune image ni donnée de tiers. Fichier autonome servi par jeu/index.html, ne touche à rien d'autre dans l'appli.
   Temps et fantôme gardés sur l'appareil (localStorage « lf.jeu.* »). Rien n'est envoyé sur Internet.
   Rendu : reflets réels du décor dans l'eau, lumière du ciel sur les matières, ombres, halo lumineux et étalonnage des couleurs. */
(function(){
"use strict";
var $=function(id){ return document.getElementById(id); };
var LG=(function(){ var l=""; try{ l=localStorage.getItem("lf.lang")||localStorage.getItem("lang")||""; }catch(e){} l=(l||navigator.language||"fr").slice(0,2).toLowerCase(); return (l==="en"||l==="es") ? l : "fr"; })();
var TX={
 fr:{ title:"Course 3D", intro:"Tu pars couché sur la planche. Accélère : tu te lèves vers 10 km/h, puis la planche décolle. Passe les bouées dans l'ordre. Ne coupe jamais les gaz d'un coup : tu passes par-dessus.", go:"Jouer", tiltOn:"Direction : en penchant le téléphone", tiltOff:"Direction : au pouce (à gauche de l'écran)", how:"Téléphone : pouce droit sur la gâchette, penche pour tourner. Ordinateur : flèches du clavier.", best:"Ton meilleur temps : ", noBest:"Pas encore de temps.", gate:"BOUÉE", fin:"Arrivée", end:"Terminé", rec:"Nouveau record !", again:"Rejouer", back:"Retour à l'appli", go2:"PARTEZ", gaz:"GAZ", foil:"EN VOL", hull:"SUR L'EAU", gold:"Or", silver:"Argent", bronze:"Bronze", fall:"Chute ! Relâche les gaz en douceur", vent:"Décrochage !", land:"Échoué", wrong:"Bouée manquée", err:"3D indisponible", errP:"Cet appareil ne permet pas d'afficher la 3D." },
 en:{ title:"3D Race", intro:"You start lying on the board. Accelerate: you get up around 10 km/h, then the board takes off. Pass the buoys in order. Never cut the throttle at once: you go over the front.", go:"Play", tiltOn:"Steering: tilt the phone", tiltOff:"Steering: thumb (left side of the screen)", how:"Phone: right thumb on the trigger, tilt to turn. Computer: arrow keys.", best:"Your best time: ", noBest:"No time yet.", gate:"BUOY", fin:"Finish", end:"Finished", rec:"New record!", again:"Play again", back:"Back to the app", go2:"GO", gaz:"THROTTLE", foil:"FLYING", hull:"ON WATER", gold:"Gold", silver:"Silver", bronze:"Bronze", fall:"Fall! Ease off the throttle gently", vent:"Foil breach!", land:"Aground", wrong:"Missed buoy", err:"3D unavailable", errP:"This device cannot display 3D." },
 es:{ title:"Carrera 3D", intro:"Sales tumbado en la tabla. Acelera: te levantas hacia 10 km/h y la tabla despega. Pasa las boyas en orden. Nunca cortes el gas de golpe: sales por delante.", go:"Jugar", tiltOn:"Dirección: inclinando el teléfono", tiltOff:"Dirección: con el pulgar (izquierda de la pantalla)", how:"Teléfono: pulgar derecho en el gatillo, inclina para girar. Ordenador: flechas del teclado.", best:"Tu mejor tiempo: ", noBest:"Aún sin tiempo.", gate:"BOYA", fin:"Meta", end:"Terminado", rec:"¡Nuevo récord!", again:"Otra vez", back:"Volver a la app", go2:"YA", gaz:"GAS", foil:"EN VUELO", hull:"EN EL AGUA", gold:"Oro", silver:"Plata", bronze:"Bronce", fall:"¡Caída! Suelta el gas con suavidad", vent:"¡Ventilación!", land:"Varado", wrong:"Boya saltada", err:"3D no disponible", errP:"Este dispositivo no puede mostrar 3D." }
}[LG];
function fail(){ $("errT").textContent=TX.err; $("errP").textContent=TX.errP; $("pErr").hidden=false; $("pStart").hidden=true; }
if(!window.THREE){ fail(); return; }
var T=THREE, renderer, UP=new THREE.Vector3(0,1,0);
try{ renderer=new T.WebGLRenderer({ canvas:$("c"), antialias:false, powerPreference:"high-performance" }); }catch(e){ fail(); return; }
var POST=false; try{ POST=renderer.capabilities.isWebGL2 && !!renderer.extensions.get("EXT_color_buffer_float"); }catch(e){}
var QL=(("ontouchstart" in window) || navigator.maxTouchPoints>0) ? 1 : 2, PR=[1, 1.35, 1.75];
if(POST){ renderer.outputEncoding=T.LinearEncoding; renderer.toneMapping=T.NoToneMapping; } else { renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=0.85; }
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
var scene=new T.Scene(), cam=new T.PerspectiveCamera(62, 1, 0.3, 14000);
var HOR=new T.Color(0.62,0.76,0.90); scene.fog=new T.Fog(HOR, 300, 6500);
var SUN=new T.Vector3(-0.50, 0.36, -0.66).normalize();
var sun=new T.DirectionalLight(0xffedd2, 3.1); scene.add(sun, sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(1024, 1024); var sc=sun.shadow.camera; sc.left=-2.6; sc.right=2.6; sc.top=2.6; sc.bottom=-2.6; sc.near=1; sc.far=90; sc.updateProjectionMatrix(); sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.02;
scene.add(new T.HemisphereLight(0xbfdcff, 0x1d3a44, 0.22));

/* ---------- bruit et relief ---------- */
function hash(x, y){ var s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); }
function vnoise(x, y){ var xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi, u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  var a=hash(xi,yi), b=hash(xi+1,yi), c=hash(xi,yi+1), d=hash(xi+1,yi+1); return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
function fbm(x, y){ var s=0, a=0.5; for(var i=0;i<4;i++){ s+=a*vnoise(x,y); x*=2.03; y*=2.03; a*=0.5; } return s; }
var COAST=330, ISL={ x:470, z:40, r:95, h:46 };
function inland(x, z){ return -(z+COAST) + 80*Math.sin(x/300) + 45*Math.sin(x/121+1.3); }
function ground(x, z){
  var d=inland(x, z), h;
  if(d>0){ var n=fbm(x/260+3.1, z/260+7.7), n2=fbm(x/38+1.7, z/38+4.2); h=Math.pow(d, 0.86)*(0.35+1.05*n)+Math.min(1, d/40)*(n2-0.5)*9; h=Math.min(h, 300+60*n); if(d<26) h*=d/26; h=Math.max(h, d*0.03); } else h=d*0.07;
  var r=Math.hypot(x-ISL.x, z-ISL.z), k=r/ISL.r, hi=k<1 ? ISL.h*(1-k*k)*(0.7+0.6*fbm(x/60, z/60)) : -(r-ISL.r)*0.08;
  return Math.max(h, hi);
}

/* ---------- houle (même formule côté image et côté physique) ---------- */
var WAV=[[-0.9,-0.44,55,0.17],[0.82,0.57,34,0.17],[0.45,0.89,21,0.10],[0.98,-0.18,11.5,0.05],[-0.3,0.95,6.4,0.026]].map(function(w){ return new T.Vector4(w[0], w[1], 2*Math.PI/w[2], w[3]); });
var uT={ value:0 }, uCen={ value:new T.Vector3() }, uRefl={ value:null }, uRefM={ value:new T.Matrix4() }, uShad={ value:new T.Vector4(0,0,0,0) };
function waveH(x, z, t){ var h=0; for(var i=0;i<5;i++){ var w=WAV[i]; h+=w.w*Math.sin(w.z*(w.x*x+w.y*z)-Math.sqrt(9.81*w.z)*t); } return h; }

var GL_SKY=[
"uniform vec3 uSun;",
"vec3 skyCol(vec3 d){ float t=max(d.y,0.); vec3 c=mix(vec3(0.62,0.76,0.90), vec3(0.07,0.27,0.66), pow(t,0.40));",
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
   " vec2 q=d.xz/(max(d.y,0.)+0.10)*1.05+vec2(uT*0.004,0.); float n=fb(q)+0.35*fb(q*3.1+4.); float cl=smoothstep(0.66,1.02,n)*smoothstep(0.012,0.2,d.y);",
   " float lit=fb(q+uSun.xz*0.22)+0.35*fb((q+uSun.xz*0.22)*3.1+4.); float sh=clamp((n-lit)*2.2+0.55,0.,1.);",
   " vec3 cc=mix(vec3(1.35,1.28,1.18), vec3(0.50,0.57,0.70), sh); c=mix(c,cc,cl*0.92);",
   " gl_FragColor=vec4(c,1.);", GL_OUT, "}" ].join("\n") });
var skyGeo=new T.SphereGeometry(9000, 32, 16), sky=new T.Mesh(skyGeo, skyMat); sky.frustumCulled=false; scene.add(sky);
(function(){ try{ var pm=new T.PMREMGenerator(renderer), es=new T.Scene(); es.add(new T.Mesh(skyGeo, skyMat)); scene.environment=pm.fromScene(es, 0.03, 1, 20000).texture; pm.dispose(); }catch(e){} })();

/* ---------- mer ---------- */
function seaMat(near){ return new T.ShaderMaterial({ fog:false,
  uniforms:{ uSun:{ value:SUN }, uT:uT, uCen:uCen, uW:{ value:WAV }, uNear:{ value:near }, uIsl:{ value:new T.Vector4(ISL.x, ISL.z, ISL.r, COAST) }, uRefl:uRefl, uRefM:uRefM, uShad:uShad },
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
   " vec3 body=mix(vec3(0.003,0.055,0.115), vec3(0.015,0.36,0.34), sh*sh); body=mix(body, vec3(0.30,0.62,0.52), smoothstep(0.90,1.,sh)*0.55);",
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
function detail(mat, k){ mat.onBeforeCompile=function(s){
  s.vertexShader=s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 lfw=vec4(position,1.);\n#ifdef USE_INSTANCING\nlfw=instanceMatrix*lfw;\n#endif\nvWP=(modelMatrix*lfw).xyz;");
  s.fragmentShader=s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;\n"+GL_NOISE).replace("#include <color_fragment>", "#include <color_fragment>\nfloat lfd=fb(vWP.xz*"+k.toFixed(3)+"); float lfe=fb(vWP.xz*"+(k*7.3).toFixed(3)+"+7.+vWP.y*0.3); diffuseColor.rgb*=0.50+0.72*lfd+0.42*(lfe-0.5);"); }; return mat; }
(function(){
  var c=new T.Color(), A=[0,0,0];
  function colAt(x, z, h){ var n=fbm(x/45, z/45), n2=fbm(x/13+5, z/13+2), s=(Math.abs(ground(x+4, z)-h)+Math.abs(ground(x, z+4)-h))/4, r, g, b;
    if(h<0.2){ r=0.34; g=0.44; b=0.38; } else if(h<1.5){ r=0.86; g=0.78; b=0.60; }
    else if(s>0.62 || h>255){ var w=n2; r=0.60+0.20*w; g=0.54+0.19*w; b=0.46+0.18*w; }
    else { var dry=Math.max(0, Math.min(1, (n2-0.42)*4)); r=0.13+0.30*dry+0.08*n; g=0.22+0.20*dry+0.10*n; b=0.07+0.08*dry; var t=Math.min(1, (h-1.5)/3); r=0.86+(r-0.86)*t; g=0.78+(g-0.78)*t; b=0.60+(b-0.60)*t; }
    A[0]=r; A[1]=g; A[2]=b; }
  function land(x0, z0, W, D, nx, nz, cut){ var geo=new T.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI/2); geo.translate(x0+W/2, 0, z0+D/2); var p=geo.attributes.position, col=new Float32Array(p.count*3);
    for(var i=0;i<p.count;i++){ var x=p.getX(i), z=p.getZ(i), h=ground(x, z); colAt(x, z, h); if(cut && x>cut[0]+45 && x<cut[1]-45 && z>cut[2]+45 && z<cut[3]-45) h-=9; p.setY(i, h); col[i*3]=A[0]; col[i*3+1]=A[1]; col[i*3+2]=A[2]; }
    geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.computeVertexNormals(); var m=new T.Mesh(geo, detail(new T.MeshStandardMaterial({ vertexColors:true, roughness:0.96, metalness:0, envMapIntensity:0.55 }), 0.21)); scene.add(m); return m; }
  var NS=[-1250, 1500, -COAST-640, -COAST+230];
  land(-2500, -COAST-2700, 5300, 3200, 190, 115, NS);
  land(NS[0], NS[2], NS[1]-NS[0], NS[3]-NS[2], 500, 158, null);
  land(ISL.x-210, ISL.z-210, 420, 420, 110, 110, null);
  var m=new T.Matrix4(), q=new T.Quaternion(), s=new T.Vector3(), v=new T.Vector3(), i, x, z, h, k=0, N=4200;
  var cg=new T.IcosahedronGeometry(1, 2), cp=cg.attributes.position; for(i=0;i<cp.count;i++){ var f=0.78+0.44*hash(Math.round(cp.getX(i)*40)+Math.round(cp.getZ(i)*17), Math.round(cp.getY(i)*40)); cp.setXYZ(i, cp.getX(i)*f, cp.getY(i)*f*0.58+1.75, cp.getZ(i)*f); } cg.computeVertexNormals();
  var canopy=new T.InstancedMesh(cg, detail(new T.MeshStandardMaterial({ color:0xffffff, roughness:0.92, envMapIntensity:0.5 }), 0.9), N), trunk=new T.InstancedMesh(new T.CylinderGeometry(0.09, 0.14, 1.5, 6).translate(0, 0.72, 0), new T.MeshStandardMaterial({ color:0x4a3526, roughness:1 }), N);
  for(i=0;i<70000 && k<N;i++){ x=-1900+hash(i,1.3)*3900; z=-COAST-hash(i,7.9)*hash(i,8.8)*1700+130; var isl=hash(i,4.4)<0.05; if(isl){ x=ISL.x+(hash(i,2.2)-0.5)*170; z=ISL.z+(hash(i,5.1)-0.5)*170; }
    h=ground(x, z); if(h<(isl?9:3.5) || h>235 || fbm(x/90, z/90)+0.25*fbm(x/17, z/17)<0.58 || Math.abs(ground(x+4, z)-h)>3.4) continue;
    var sc=2.4+hash(i,9.9)*3.2; q.setFromAxisAngle(UP, hash(i,3)*6.28); s.set(sc*(0.85+hash(i,6)*0.4), sc, sc*(0.85+hash(i,6.5)*0.4)); v.set(x, h-0.3, z); m.compose(v, q, s); canopy.setMatrixAt(k, m); trunk.setMatrixAt(k, m);
    var gg=0.75+hash(i,12)*0.5; canopy.setColorAt(k, c.setRGB(0.10*gg, 0.21*gg, 0.065*gg)); k++; }
  canopy.count=trunk.count=k; scene.add(canopy, trunk);
  var CY=420, ck=0, cyp=new T.InstancedMesh(new T.ConeGeometry(1, 9, 8).translate(0, 4.5, 0), detail(new T.MeshStandardMaterial({ color:0x13260f, roughness:0.95, envMapIntensity:0.4 }), 1.3), CY);
  for(i=0;i<9000 && ck<CY;i++){ x=-520+hash(i,41)*960; z=-COAST-hash(i,43)*260+90; h=ground(x, z); if(h<3 || h>80 || hash(i,47)>0.5) continue; sc=0.8+hash(i,49)*0.7; s.set(sc, sc*(0.9+hash(i,51)*0.6), sc); v.set(x, h-0.3, z); q.identity(); m.compose(v, q, s); cyp.setMatrixAt(ck++, m); }
  cyp.count=ck; scene.add(cyp);
  var H=190, hk=0, houses=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,0.5,0), detail(new T.MeshStandardMaterial({ roughness:0.88, envMapIntensity:0.6 }), 0.8), H), roofs=new T.InstancedMesh(new T.ConeGeometry(0.80, 0.36, 4).rotateY(Math.PI/4).translate(0,1.18,0), new T.MeshStandardMaterial({ color:0xa8502f, roughness:0.85 }), H);
  var pal=[0xf3ead8, 0xf0d9b0, 0xe9c9a0, 0xfaf5ea, 0xe6b98f, 0xe8a98a];
  for(i=0;i<9000 && hk<H;i++){ x=-430+hash(i,11)*780; z=-COAST-hash(i,13)*hash(i,14)*230+95; h=ground(x, z); if(h<2.5 || h>60 || Math.abs(ground(x+5,z)-h)>2.6) continue;
    var w=7+hash(i,17)*6, hh=5+hash(i,19)*8; q.setFromAxisAngle(UP, hash(i,23)*0.7); s.set(w, hh, w*(0.8+hash(i,29)*0.5)); v.set(x, h-0.8, z); m.compose(v, q, s);
    houses.setMatrixAt(hk, m); houses.setColorAt(hk, c.setHex(pal[Math.floor(hash(i,31)*pal.length)])); roofs.setMatrixAt(hk, m); hk++; }
  houses.count=roofs.count=hk; scene.add(houses, roofs);
})();

/* ---------- planche Lite Foil et rider ---------- */
var carbon=new T.MeshPhysicalMaterial({ color:0x08090b, roughness:0.38, metalness:0.2, clearcoat:1, clearcoatRoughness:0.12 });
var turq=new T.MeshPhysicalMaterial({ color:0x10b9c0, roughness:0.35, metalness:0, clearcoat:1, clearcoatRoughness:0.06 });
function limb(a, b, r, mat, r2){ var va=new T.Vector3(a[0],a[1],a[2]), vb=new T.Vector3(b[0],b[1],b[2]), d=vb.clone().sub(va), L=d.length(), geo;
  if(r2){ geo=new T.CylinderGeometry(r2, r, L, 14, 1); var g=new T.Group(), c=new T.Mesh(geo, mat), s1=new T.Mesh(new T.SphereGeometry(r, 14, 10), mat), s2=new T.Mesh(new T.SphereGeometry(r2, 14, 10), mat); s1.position.y=-L/2; s2.position.y=L/2; g.add(c, s1, s2); g.position.copy(va).addScaledVector(d, 0.5); g.quaternion.setFromUnitVectors(UP, d.normalize()); return g; }
  var me=new T.Mesh(new T.CapsuleGeometry(r, L, 8, 16), mat); me.position.copy(va).addScaledVector(d, 0.5); me.quaternion.setFromUnitVectors(UP, d.normalize()); return me; }
function makeBoard(){
  var g=new T.Group(), sh=new T.Shape(), n=64, i, a;
  for(i=0;i<=n;i++){ a=i/n*Math.PI*2; var cs=Math.cos(a), sn=Math.sin(a), y=0.76*sn, w=0.31*Math.sign(cs)*Math.pow(Math.abs(cs), 0.62)*(sn>0 ? 1-0.42*Math.pow(sn, 2.4) : 1-0.12*sn*sn); if(i===0) sh.moveTo(w, y); else sh.lineTo(w, y); }
  var hull=new T.Mesh(new T.ExtrudeGeometry(sh, { depth:0.07, bevelEnabled:true, bevelThickness:0.032, bevelSize:0.034, bevelSegments:6, curveSegments:10 }), turq);
  hull.rotation.x=-Math.PI/2; hull.position.y=-0.105; g.add(hull);
  var ps=new T.Shape(); for(i=0;i<=n;i++){ a=i/n*Math.PI*2; var px=0.235*Math.cos(a), py=-0.12+0.52*Math.sin(a); if(i===0) ps.moveTo(px, py); else ps.lineTo(px, py); }
  var pcv=document.createElement("canvas"); pcv.width=pcv.height=128; var px2=pcv.getContext("2d"); px2.fillStyle="#1a1d21"; px2.fillRect(0,0,128,128); px2.strokeStyle="#0b0d0f"; px2.lineWidth=3; for(i=-128;i<256;i+=16){ px2.beginPath(); px2.moveTo(i,0); px2.lineTo(i+128,128); px2.stroke(); px2.beginPath(); px2.moveTo(i+128,0); px2.lineTo(i,128); px2.stroke(); }
  var ptx=new T.CanvasTexture(pcv); ptx.wrapS=ptx.wrapT=T.RepeatWrapping; ptx.repeat.set(9, 9); ptx.encoding=T.sRGBEncoding;
  var pad=new T.Mesh(new T.ShapeGeometry(ps), new T.MeshStandardMaterial({ map:ptx, roughness:0.97, envMapIntensity:0.3 })); pad.rotation.x=-Math.PI/2; pad.position.y=0.0015; g.add(pad);
  new T.TextureLoader().load("../onb-logo.png", function(tx){ tx.encoding=T.sRGBEncoding; var r=tx.image.height/tx.image.width, lg=new T.Mesh(new T.PlaneGeometry(0.34, 0.34*r), new T.MeshBasicMaterial({ map:tx, transparent:true, toneMapped:false, color:0xd9f3f3 }));
    lg.rotation.x=-Math.PI/2; lg.rotation.z=Math.PI; lg.position.set(0, 0.004, -0.5); g.add(lg); });
  var mast=new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.78, 24), carbon); mast.scale.set(0.016, 1, 0.12); mast.position.set(0, -0.5, 0.42); g.add(mast);
  g.add(limb([0,-0.9,0.02],[0,-0.9,0.78], 0.022, carbon), limb([0,-0.9,0.36],[0,-0.9,0.60], 0.045, carbon));
  function wing(span, chord, z){ var s=new T.Shape(); for(var i=0;i<=48;i++){ var a=i/48*Math.PI*2, x=span/2*Math.cos(a), y=chord/2*Math.sin(a)*(1-0.25*Math.abs(Math.cos(a)))-0.05*Math.cos(a)*Math.cos(a)*span*0.5; if(i===0) s.moveTo(x, y); else s.lineTo(x, y); }
    var w=new T.Mesh(new T.ExtrudeGeometry(s, { depth:0.006, bevelEnabled:true, bevelThickness:0.007, bevelSize:0.008, bevelSegments:3, curveSegments:8 }), carbon); w.rotation.x=-Math.PI/2; w.position.set(0, -0.91, z); return w; }
  g.add(wing(0.86, 0.20, 0.06), wing(0.38, 0.09, 0.80));
  var prop=new T.Group(); for(i=0;i<3;i++){ var bl=new T.Mesh(new T.BoxGeometry(0.012, 0.075, 0.03), carbon); bl.position.y=0.045; var hb=new T.Group(); hb.add(bl); hb.rotation.z=i*2.094; bl.rotation.y=0.5; prop.add(hb); }
  prop.position.set(0, -0.9, 0.67); g.add(prop); g.userData.prop=prop;
  return g;
}
/* Rider articulé : trois poses (couché, à genoux, debout) et tout ce qu'il y a entre les deux. */
function makeRider(){
  var g=new T.Group(), suit=new T.MeshPhysicalMaterial({ color:0x0c0e11, roughness:0.55, clearcoat:0.35, clearcoatRoughness:0.5 }), suit2=new T.MeshPhysicalMaterial({ color:0x0c7f86, roughness:0.55, clearcoat:0.3, clearcoatRoughness:0.5 }), skin=new T.MeshStandardMaterial({ color:0xc18f6c, roughness:0.62 }), vest=new T.MeshStandardMaterial({ color:0x12b4bb, roughness:0.72 }), white=new T.MeshPhysicalMaterial({ color:0xf4f5f6, roughness:0.22, clearcoat:1 }), dark=new T.MeshPhysicalMaterial({ color:0x050608, roughness:0.08, metalness:0.6, clearcoat:1 });
  var POSE=[
   { P:[0,0.115,0.25], N:[0,0.175,-0.25], H:[0,0.27,-0.40], SF:[-0.19,0.155,-0.22], SB:[0.19,0.155,-0.22], EF:[-0.275,0.10,-0.39], EB:[0.275,0.10,-0.39], HF:[-0.245,0.065,-0.57], HB:[0.245,0.065,-0.57], KF:[-0.09,0.085,0.63], KB:[0.09,0.085,0.63], AF:[-0.09,0.085,1.0], AB:[0.09,0.085,1.0], TF:[-0.09,0.05,1.13], TB:[0.09,0.05,1.13], U:[0,0.5,-0.87] },
   { P:[0,0.43,0.22], N:[0,0.87,0.03], H:[0,1.03,-0.02], SF:[-0.19,0.84,0.04], SB:[0.19,0.84,0.04], EF:[-0.255,0.59,-0.11], EB:[0.255,0.59,-0.11], HF:[-0.235,0.37,-0.30], HB:[0.235,0.37,-0.30], KF:[-0.10,0.085,-0.05], KB:[0.10,0.085,-0.05], AF:[-0.10,0.075,0.42], AB:[0.10,0.075,0.42], TF:[-0.10,0.045,0.56], TB:[0.10,0.045,0.56], U:[0,1,-0.12] },
   { P:[0.035,0.92,0.06], N:[0.07,1.42,-0.02], H:[0.082,1.60,-0.05], SF:[0.065,1.385,-0.185], SB:[0.065,1.385,0.185], EF:[0.165,1.175,-0.39], EB:[0.155,1.165,0.39], HF:[0.27,1.10,-0.565], HB:[0.30,1.05,0.495], KF:[0.075,0.51,-0.19], KB:[0.085,0.51,0.30], AF:[0.01,0.10,-0.27], AB:[0.02,0.10,0.38], TF:[0.14,0.05,-0.29], TB:[0.15,0.05,0.40], U:[0,1,0] } ];
  var J={}, k, segs=[], ST=POSE[2]; for(k in ST) J[k]=new T.Vector3();
  function seg(a, b, r, mat, r2, sx, sz, torso){ var va=new T.Vector3().fromArray(ST[a]), L=va.distanceTo(new T.Vector3().fromArray(ST[b])), m=limb([0,-L/2,0],[0,L/2,0], r, mat, r2); g.add(m); segs.push({ m:m, a:a, b:b, L:L, sx:sx||1, sz:sz||1, t:!!torso }); }
  seg("AF","KF",0.043,suit,0.058); seg("KF","P",0.06,suit,0.082); seg("AB","KB",0.043,suit,0.058); seg("KB","P",0.06,suit,0.082);
  seg("AF","TF",0.045,suit); seg("AB","TB",0.045,suit); seg("P","N",0.118,suit,0.125,0.86,1.12,true);
  seg("SF","EF",0.050,suit2,0.040); seg("EF","HF",0.040,suit,0.031); seg("SB","EB",0.050,suit2,0.040); seg("EB","HB",0.040,suit,0.031); seg("N","H",0.047,skin);
  var pel=new T.Mesh(new T.SphereGeometry(0.135, 18, 14), suit); pel.scale.set(0.95,0.82,1.12); var ch=new T.Mesh(new T.SphereGeometry(0.165, 20, 16), vest); ch.scale.set(0.80,0.95,1.16);
  var belt=new T.Group(), st1=new T.Mesh(new T.TorusGeometry(0.143, 0.012, 8, 28), dark); st1.rotation.x=Math.PI/2; st1.scale.set(0.82,1.14,1); belt.add(st1);
  var j1=new T.Mesh(new T.SphereGeometry(0.062, 14, 10), suit2), j2=j1.clone(), h1=new T.Mesh(new T.SphereGeometry(0.042, 12, 10), skin), h2=h1.clone(), rem=new T.Mesh(new T.CapsuleGeometry(0.022, 0.07, 4, 10), turq);
  var hd=new T.Group(), head=new T.Mesh(new T.SphereGeometry(0.1, 22, 18), skin); head.scale.set(0.90,1.10,1.0); var helm=new T.Mesh(new T.SphereGeometry(0.117, 24, 16, 0, Math.PI*2, 0, Math.PI*0.55), white); helm.position.set(0,0.018,0.005); helm.rotation.x=0.10;
  var vis=new T.Mesh(new T.BoxGeometry(0.105, 0.034, 0.022), dark); vis.position.set(0.003,0.012,-0.098); hd.add(head, helm, vis);
  [0.062,-0.062].forEach(function(o){ var e=new T.Mesh(new T.SphereGeometry(0.03, 10, 8), white); e.position.set(o*1.55,0,0); e.scale.set(0.5,1.2,1.1); hd.add(e); });
  g.add(pel, ch, belt, j1, j2, h1, h2, rem, hd);
  var vx=new T.Vector3(), vy=new T.Vector3(), vz=new T.Vector3(), d=new T.Vector3(), mt=new T.Matrix4(), qT=new T.Quaternion(), a=new T.Vector3(), b=new T.Vector3();
  function basis(y, zr, q){ vy.copy(y).normalize(); vx.crossVectors(vy, zr).normalize(); vz.crossVectors(vx, vy).normalize(); mt.makeBasis(vx, vy, vz); q.setFromRotationMatrix(mt); }
  g.userData.pose=function(u){ u=Math.max(0, Math.min(1.9999, u)); var i=Math.floor(u), f=u-i, A=POSE[i], B=POSE[i+1], s; f=f*f*(3-2*f);
    for(k in J){ a.fromArray(A[k]); b.fromArray(B[k]); J[k].lerpVectors(a, b, f); }
    d.subVectors(J.N, J.P); a.subVectors(J.SB, J.SF).normalize(); basis(d, a, qT);
    for(i=0;i<segs.length;i++){ s=segs[i]; d.subVectors(J[s.b], J[s.a]); var L=d.length(); s.m.position.copy(J[s.a]).addScaledVector(d, 0.5); if(s.t) s.m.quaternion.copy(qT); else s.m.quaternion.setFromUnitVectors(UP, d.normalize()); s.m.scale.set(s.sx, L/s.L, s.sz); }
    pel.position.copy(J.P); pel.quaternion.copy(qT); ch.position.lerpVectors(J.P, J.N, 0.72); ch.quaternion.copy(qT); belt.position.lerpVectors(J.P, J.N, 0.5); belt.quaternion.copy(qT);
    j1.position.copy(J.SF); j2.position.copy(J.SB); h1.position.copy(J.HF); h2.position.copy(J.HB); rem.position.copy(J.HB); rem.position.y+=0.02;
    hd.position.copy(J.H); a.set(0,0,1); basis(J.U, a, hd.quaternion); };
  g.userData.pose(2); return g;
}
function shadows(o){ o.traverse(function(m){ if(m.isMesh){ m.castShadow=true; m.receiveShadow=true; } }); return o; }
var rig=new T.Group(), board=shadows(makeBoard()), rider=shadows(makeRider()); rig.add(board, rider); scene.add(rig);
var ghost=new T.Group(), gMat=new T.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.26, depthWrite:false });
(function(){ var b=makeBoard(), r=makeRider(); ghost.userData.r=r; ghost.add(b, r); ghost.traverse(function(o){ if(o.isMesh) o.material=gMat; }); ghost.visible=false; scene.add(ghost); })();

/* ---------- parcours ---------- */
var PTS=[[0,231],[-119,217],[-231,154],[-280,42],[-224,-84],[-105,-161],[28,-189],[161,-147],[238,-49],[301,63],[266,168],[140,231],[0,231]], GW=13, gates=[];
var bOr=new T.MeshPhysicalMaterial({ color:0xf2560c, roughness:0.42, clearcoat:0.6, clearcoatRoughness:0.3 }), bTq=new T.MeshPhysicalMaterial({ color:0x10b9c0, roughness:0.42, clearcoat:0.6, emissive:0x0a5e60, emissiveIntensity:0 }), bWh=new T.MeshPhysicalMaterial({ color:0xf4f4f2, roughness:0.42, clearcoat:0.6 });
function buoy(big){ var g=new T.Group(), s=big?1.6:1, pts=[], i; for(i=0;i<=14;i++){ var t=i/14; pts.push(new T.Vector2((0.50-0.09*t+0.035*Math.sin(t*Math.PI))*s*(i===0?0.86:1), (t*1.3-0.15)*s)); }
  var body=new T.Mesh(new T.LatheGeometry(pts, 24), big?bWh:bOr), band=new T.Mesh(new T.CylinderGeometry(0.452*s, 0.482*s, 0.30*s, 24, 1, true), bTq); band.position.y=0.60*s;
  var top=new T.Mesh(new T.SphereGeometry(0.41*s, 24, 12, 0, Math.PI*2, 0, Math.PI/2), big?bTq:bOr); top.position.y=1.15*s; top.scale.y=1.25; g.add(body, band, top); return g; }
(function(){
  for(var i=0;i<PTS.length;i++){ var p=PTS[i], a=PTS[Math.max(0,i-1)], b=PTS[Math.min(PTS.length-1,i+1)]; if(i===0){ a=[20,231]; b=PTS[1]; } if(i===PTS.length-1){ a=PTS[i-1]; b=[-20,231]; }
    var dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx, dz), nx=-dz/L, nz=dx/L, fin=(i===0||i===PTS.length-1);
    var G={ x:p[0], z:p[1], ax:p[0]+nx*GW, az:p[1]+nz*GW, bx:p[0]-nx*GW, bz:p[1]-nz*GW, dx:dx/L, dz:dz/L, fin:fin, m:[] };
    if(i<PTS.length-1){ G.m.push(buoy(fin), buoy(fin)); G.m[0].position.set(G.ax, 0, G.az); G.m[1].position.set(G.bx, 0, G.bz); scene.add(G.m[0], G.m[1]); } else G.m=gates[0].m;
    gates.push(G); }
  var cv=document.createElement("canvas"); cv.width=1024; cv.height=128; var x=cv.getContext("2d"); x.fillStyle="#0b2530"; x.fillRect(0,0,1024,128); x.fillStyle="#18c5c9"; x.fillRect(0,0,1024,10); x.fillRect(0,118,1024,10);
  var tx=new T.CanvasTexture(cv); tx.encoding=T.sRGBEncoding; var im=new Image(); im.onload=function(){ var h=100, w=h*im.width/im.height; for(var k=0;k<3;k++) x.drawImage(im, 512+(k-1)*340-w/2, 14, w, h); tx.needsUpdate=true; }; im.src="../onb-logo.png";
  var G0=gates[0], ban=new T.Mesh(new T.PlaneGeometry(GW*2, 1.5), new T.MeshStandardMaterial({ map:tx, side:T.DoubleSide, roughness:0.8 }));
  ban.position.set(G0.x, 6.2, G0.z); ban.rotation.y=Math.atan2(G0.dx, G0.dz)+Math.PI; scene.add(ban);
  [0,1].forEach(function(k){ var po=new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 6.4, 10), bWh); po.position.set(k?G0.bx:G0.ax, 3.8, k?G0.bz:G0.az); scene.add(po); });
})();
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
function audio(){ if(AU || !sndOn) return; try{ var C=window.AudioContext||window.webkitAudioContext, a=new C(), o=a.createOscillator(), og=a.createGain(), lp=a.createBiquadFilter(); o.type="sawtooth"; lp.type="lowpass"; lp.frequency.value=900; og.gain.value=0; o.connect(lp); lp.connect(og); og.connect(a.destination); o.start();
  var buf=a.createBuffer(1, a.sampleRate*2, a.sampleRate), d=buf.getChannelData(0); for(var i=0;i<d.length;i++) d[i]=Math.random()*2-1; var ns=a.createBufferSource(); ns.buffer=buf; ns.loop=true; var bp=a.createBiquadFilter(); bp.type="bandpass"; bp.frequency.value=1200; bp.Q.value=0.5; var ng=a.createGain(); ng.gain.value=0; ns.connect(bp); bp.connect(ng); ng.connect(a.destination); ns.start();
  AU={ a:a, o:o, og:og, ng:ng, bp:bp }; }catch(e){ AU=null; } }
function beep(f, d){ if(!AU || !sndOn) return; try{ var o=AU.a.createOscillator(), g=AU.a.createGain(); o.frequency.value=f; g.gain.value=0.12; g.gain.exponentialRampToValueAtTime(0.001, AU.a.currentTime+d); o.connect(g); g.connect(AU.a.destination); o.start(); o.stop(AU.a.currentTime+d); }catch(e){} }

/* ---------- état du jeu ---------- */
var K="lf.jeu.", MED=[135, 155, 185];
function lget(k){ try{ return JSON.parse(localStorage.getItem(K+k)); }catch(e){ return null; } }
function lset(k, v){ try{ localStorage.setItem(K+k, JSON.stringify(v)); }catch(e){} }
var best=lget("best1"), ghostRec=lget("ghost1");
if(!(typeof best==="number" && best>20 && best<3600)) best=null; if(!Array.isArray(ghostRec)) ghostRec=null;
var S={ x:14, z:231, yaw:Math.PI/2, v:0, roll:0, hgt:0, pitch:0, thr:0, steer:0, t:0, gi:1, st:"menu", cd:0, vent:0, rec:[], recT:0, px:14, pz:231, camM:0, msgT:0, tiltOk:false, tilt:false, tv:0, acc:0, hd:Math.PI/2, rv:0, u:0, fall:0, cut:0, fv:0, spl:0 };
var MODES=[{ n:"LOW", c:"#35e04a", vr:7.08, w:1150, b:6 }, { n:"MED", c:"#ffd21e", vr:10.17, w:2100, b:8 }, { n:"HIGH", c:"#ff2d3d", vr:13.73, w:3300, b:10 }, { n:"RACE", c:"#2f8fff", vr:16.5, w:4400, b:10 }];
var mode=lget("mode"); if(!(mode===0 || mode===1 || mode===2 || mode===3)) mode=2;
var BAT={ soc:1, w:0, temp:27, avg:900, vavg:7, vmax:0 };
function nextMode(){ mode=(mode+1)%4; BAT.avg=MODES[mode].w*0.6; BAT.vavg=MODES[mode].vr*0.75; lset("mode", mode); beep(520+mode*90, 0.08); }
var keys={}, tThr=0, tSteer=0, thrId=null, stId=null, stX0=0;
var camPos=new T.Vector3(23, 3.2, 232), camLook=new T.Vector3(), tmp=new T.Vector3(), tmp2=new T.Vector3();
function fmt(t){ var m=Math.floor(t/60), s=t-m*60; return m+":"+(s<10?"0":"")+s.toFixed(2); }
function say(txt, small, dur){ var e=$("msg"); e.textContent=txt; e.className="hud"+(small?" s":""); e.style.opacity=1; S.msgT=dur||1; }
function reset(){ S.x=14; S.z=231; S.px=S.x; S.pz=S.z; S.yaw=Math.PI/2; S.hd=S.yaw; S.rv=0; S.u=0; S.fall=0; S.cut=0; S.v=0; S.roll=0; S.hgt=0; S.pitch=0; S.t=0; S.gi=1; S.vent=0; S.rec=[]; S.recT=0; BAT.soc=1; BAT.w=0; BAT.temp=27; BAT.vmax=0; BAT.avg=MODES[mode].w*0.6; BAT.vavg=MODES[mode].vr*0.75; S.st="count"; S.cd=3.2; wk.length=0; $("pEnd").hidden=true; $("pStart").hidden=true; ghost.visible=false; camPos.set(S.x+9, 3.2, S.z+1); }
function finish(){ S.st="end"; var t=S.t, rec=(best==null || t<best); if(rec){ best=t; lset("best1", Math.round(t*100)/100); ghostRec=S.rec; lset("ghost1", S.rec); }
  $("eTitle").textContent=rec ? TX.rec : TX.end; $("eTime").textContent=fmt(t); $("eMed").textContent=t<=MED[0] ? "● "+TX.gold : t<=MED[1] ? "● "+TX.silver : t<=MED[2] ? "● "+TX.bronze : ""; $("eBest").textContent=TX.best+fmt(best); $("pEnd").hidden=false; beep(880, 0.5); }

/* ---------- commandes ---------- */
addEventListener("keydown", function(e){ keys[e.code]=1; if(e.code==="KeyR") reset(); if(e.code==="KeyC") S.camM=(S.camM+1)%3; if(e.code==="KeyM" || e.code==="KeyB") nextMode(); if(e.code==="Enter" && S.st!=="run" && S.st!=="count"){ audio(); reset(); } if(e.code.indexOf("Arrow")===0 || e.code==="Space") e.preventDefault(); });
addEventListener("keyup", function(e){ keys[e.code]=0; });
var touch=("ontouchstart" in window) || navigator.maxTouchPoints>0; if(touch) $("gaz").style.display="block";
function gazY(y){ var r=$("gaz").getBoundingClientRect(); return Math.max(0, Math.min(1, (r.bottom-8-y)/(r.height-16))); }
$("c").addEventListener("pointerdown", function(e){ if(e.pointerType==="mouse") return; if(e.clientX>innerWidth*0.55){ thrId=e.pointerId; tThr=Math.max(0.55, gazY(e.clientY)); } else { stId=e.pointerId; stX0=e.clientX; tSteer=0; } });
$("gaz").addEventListener("pointerdown", function(e){ thrId=e.pointerId; tThr=Math.max(0.3, gazY(e.clientY)); e.preventDefault(); });
addEventListener("pointermove", function(e){ if(e.pointerId===thrId) tThr=gazY(e.clientY); else if(e.pointerId===stId) tSteer=Math.max(-1, Math.min(1, (e.clientX-stX0)/70)); });
function up(e){ if(e.pointerId===thrId){ thrId=null; tThr=0; } if(e.pointerId===stId){ stId=null; tSteer=0; } }
addEventListener("pointerup", up); addEventListener("pointercancel", up);
function onTilt(e){ if(e.gamma==null || e.beta==null) return; S.tiltOk=true; var a=(screen.orientation && screen.orientation.angle) || window.orientation || 0, v=a===90 ? e.beta : (a===270 || a===-90) ? -e.beta : e.gamma; var n=Math.max(-1, Math.min(1, v/26)); S.tv=(n<0?-1:1)*Math.pow(Math.abs(n), 1.35); }
function askTilt(){ try{ if(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission){ DeviceOrientationEvent.requestPermission().then(function(r){ if(r==="granted") addEventListener("deviceorientation", onTilt); }).catch(function(){}); } else addEventListener("deviceorientation", onTilt); }catch(e){} }
function tiltLabel(){ $("bTilt").textContent=S.tilt ? TX.tiltOn : TX.tiltOff; }
$("bTilt").onclick=function(){ S.tilt=!S.tilt; lset("tilt", S.tilt); if(S.tilt) askTilt(); tiltLabel(); };
$("bGo").onclick=$("bAgain").onclick=function(){ audio(); if(S.tilt) askTilt(); reset(); };
$("bRe").onclick=function(){ audio(); reset(); }; $("bCam").onclick=function(){ S.camM=(S.camM+1)%3; };
$("bSnd").onclick=function(){ sndOn=!sndOn; this.style.opacity=sndOn?1:0.45; if(AU){ AU.og.gain.value=0; AU.ng.gain.value=0; } };
function quit(){ try{ if(history.length>1 && document.referrer) history.back(); else location.href="../index.html"; }catch(e){ location.href="../index.html"; } }
$("bQuit").onclick=$("bBack").onclick=quit;
$("rem").addEventListener("pointerdown", function(e){ audio(); nextMode(); e.preventDefault(); e.stopPropagation(); });

/* ---------- textes ---------- */
$("tTitle").textContent=TX.title; $("tIntro").textContent=TX.intro; $("bGo").textContent=TX.go; $("tHow").textContent=TX.how; $("bAgain").textContent=TX.again; $("bBack").textContent=TX.back; $("gazT").textContent=TX.gaz;
$("tMed").innerHTML="<span>● "+TX.gold+" "+fmt(MED[0])+"</span><span>● "+TX.silver+" "+fmt(MED[1])+"</span><span>● "+TX.bronze+" "+fmt(MED[2])+"</span>";
$("tBest").textContent=best!=null ? TX.best+fmt(best) : TX.noBest;
S.tilt=touch && lget("tilt")!==false; if(!touch) $("bTilt").hidden=true; tiltLabel();

/* ---------- physique ---------- */
function step(dt){
  var thr=0, st=0;
  if(S.st==="run"){ thr=Math.max(tThr, (keys.ArrowUp||keys.KeyW||keys.Space) ? 1 : 0); st=(keys.ArrowLeft||keys.KeyA ? 1 : 0)-(keys.ArrowRight||keys.KeyD ? 1 : 0); if(st===0) st=-(stId!=null ? tSteer : (S.tilt && S.tiltOk ? S.tv : 0)); if(keys.ArrowDown||keys.KeyS) thr=0; }
  if(S.fall>0){ thr=0; st=0; }
  var M=MODES[mode]; S.thr+=(thr-S.thr)*Math.min(1, dt*(mode===3 ? 14 : 6)); S.steer+=(st-S.steer)*Math.min(1, dt*9);
  var kmh=S.v*3.6, ut=Math.max(0, Math.min(1, (kmh-10)/6))*2; if(ut<S.u) ut=Math.min(S.u, Math.max(0, Math.min(1, (kmh-4)/5))*2); if(S.fall>0.7) ut=0;
  S.u+=Math.max(-2.2*dt, Math.min(1.25*dt, ut-S.u)); /* couché, puis à genoux, puis debout */
  var lift=Math.max(0, Math.min(1, (S.v-4.4)/1.6)); lift=lift*lift*(3-2*lift)*Math.max(0, Math.min(1, (S.u-1.5)*2.5)); /* on ne vole que debout */
  if(S.st==="run" && !S.fall && thr<0.05 && S.thr<0.12 && S.v>5.5 && lift>0.5){ S.cut+=dt; if(S.cut>0.8){ S.fall=0.001; S.fv=S.v; S.spl=0; say(TX.fall, true, 1.8); beep(140, 0.5); } } else S.cut=0;
  var rt=S.steer*0.66*(0.35+0.65*lift); S.rv+=((rt-S.roll)*26-S.rv*8.2)*dt; S.roll+=S.rv*dt; /* la planche s'incline avec de l'inertie, puis elle tourne */
  var tn=Math.tan(S.roll), yr=lift*9.81*tn/Math.max(S.v, 4)*0.82+(1-lift)*S.steer*0.75*Math.min(1, S.v/2+0.25); yr=Math.max(-1.25, Math.min(1.25, yr)); S.yaw+=yr*dt;
  var acc=S.thr*3.5*(1-S.v/M.vr)-0.0035*S.v*S.v-(1-lift)*(0.16*S.v+0.02*S.v*S.v)-0.75*lift*tn*tn*S.v*0.11-0.05;
  acc-=(1-S.thr)*(1-S.thr)*(0.9+0.40*S.v)*lift+(1-S.thr)*(1-lift)*0.35; /* gaz relâchés : le foil freine fort */
  if(S.fall>0){ S.fall+=dt; acc-=S.v*2.0; if(S.fall>3.1){ S.fall=0; S.u=0; } }
  if(S.vent>0){ S.vent-=dt; acc-=3.2; }
  var pw=M.w*Math.pow(S.thr, 1.4)*(0.45+0.55*Math.min(1, S.v/(M.vr*0.8))); BAT.w+=(pw-BAT.w)*Math.min(1, dt*5); BAT.soc=Math.max(0.05, BAT.soc-pw*dt/3600/1554); BAT.temp+=((27+pw/4400*38)-BAT.temp)*dt*0.03; if(S.v>3){ BAT.avg+=(pw-BAT.avg)*dt*0.12; BAT.vavg+=(S.v-BAT.vavg)*dt*0.12; } if(S.v>BAT.vmax) BAT.vmax=S.v;
  S.v=Math.max(0, S.v+acc*dt); S.acc+=(acc-S.acc)*Math.min(1, dt*4);
  if(lift>0.9 && Math.abs(S.roll)>0.6 && S.v>11.5){ S.tv2=(S.tv2||0)+dt; if(S.tv2>1.6){ S.tv2=0; S.vent=0.7; say(TX.vent, true, 1.2); splash(S.x, 0.3, S.z, 0, 0, 120, 5); beep(160, 0.4); } } else S.tv2=0;
  var dh=S.yaw-S.hd; dh=Math.atan2(Math.sin(dh), Math.cos(dh)); S.hd+=dh*Math.min(1, dt*(3+lift*5)); S.px=S.x; S.pz=S.z; S.x-=Math.sin(S.hd)*S.v*dt; S.z-=Math.cos(S.hd)*S.v*dt;
  S.hgt+=((lift*0.6-0.11*lift*Math.min(1, Math.abs(tn))+(S.vent>0?-0.25:0))-S.hgt)*Math.min(1, dt*2.2); S.hgt=Math.max(0, S.hgt);
  if(ground(S.x, S.z)>-0.35){ S.v=0; var g=gates[Math.max(0, S.gi-1)]; S.x=g.x-g.dx*4; S.z=g.z-g.dz*4; S.yaw=Math.atan2(-g.dx, -g.dz); S.hd=S.yaw; S.rv=0; S.roll=0; S.px=S.x; S.pz=S.z; say(TX.land, true, 1.4); }
  if(S.st==="run"){ S.t+=dt; S.recT+=dt; if(S.recT>=0.1){ S.recT-=0.1; if(S.rec.length<6000) S.rec.push([Math.round(S.x*10)/10, Math.round(S.z*10)/10, Math.round(S.yaw*100)/100, Math.round(S.roll*100)/100, Math.round(S.hgt*100)/100]); }
    var G=gates[S.gi], d0=(S.px-G.x)*G.dx+(S.pz-G.z)*G.dz, d1=(S.x-G.x)*G.dx+(S.z-G.z)*G.dz;
    if(d0<0 && d1>=0){ var lat=Math.abs((S.x-G.x)*(-G.dz)+(S.z-G.z)*G.dx); if(lat<=GW+0.6){ S.gi++; beep(660, 0.15); if(S.gi>=gates.length){ finish(); } } else if(lat<GW*4) say(TX.wrong, true, 1.2); } }
}

/* ---------- affichage ---------- */
var mapX=$("map").getContext("2d"), lastHud=0, slow=0, fast=0;
function drawMap(){ var x=mapX, q, i; x.clearRect(0,0,236,236); function P(a, b){ return [118+a*0.36, 118+(b-20)*0.36]; }
  x.strokeStyle="rgba(255,255,255,.55)"; x.lineWidth=3; x.lineJoin="round"; x.beginPath(); PTS.forEach(function(p, i){ var q=P(p[0], p[1]); if(i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke();
  for(i=1;i<gates.length;i++){ q=P(gates[i].x, gates[i].z); x.fillStyle=i===S.gi ? "#35e0d0" : i<S.gi ? "rgba(255,255,255,.3)" : "#ff8a3d"; x.beginPath(); x.arc(q[0], q[1], i===S.gi?7:4.5, 0, 7); x.fill(); }
  if(ghost.visible){ q=P(ghost.position.x, ghost.position.z); x.fillStyle="rgba(255,255,255,.7)"; x.beginPath(); x.arc(q[0], q[1], 5, 0, 7); x.fill(); }
  q=P(S.x, S.z); x.save(); x.translate(q[0], q[1]); x.rotate(-S.yaw); x.fillStyle="#fff"; x.beginPath(); x.moveTo(0,-10); x.lineTo(7,8); x.lineTo(0,4); x.lineTo(-7,8); x.closePath(); x.fill(); x.restore(); }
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
function drawRem(){ var c=remX, M=MODES[mode], d=new Date(), i; c.setTransform(2,0,0,2,0,0); c.clearRect(0,0,240,280); if(mode<3){ drawArc(); return; }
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
function resize(){ var w=innerWidth, h=innerHeight, pr=Math.min(window.devicePixelRatio||1, PR[QL]); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect=w/h; VW=Math.max(2, Math.round(w*pr)); VH=Math.max(2, Math.round(h*pr));
  var rs=QL===0 ? 0.33 : 0.5; reflRT.setSize(Math.max(2, Math.round(VW*rs)), Math.max(2, Math.round(VH*rs)));
  if(POST){ if(mainRT){ mainRT.dispose(); b1.dispose(); b2.dispose(); } mainRT=new T.WebGLRenderTarget(VW, VH, { type:FT, samples:QL===0 ? 0 : 4 }); var bw=Math.max(2, VW>>2), bh=Math.max(2, VH>>2); b1=new T.WebGLRenderTarget(bw, bh, { type:FT, depthBuffer:false }); b2=new T.WebGLRenderTarget(bw, bh, { type:FT, depthBuffer:false }); }
  spray.material.uniforms.uS.value=VH*0.9; }
addEventListener("resize", resize); resize();
var clock=new T.Clock(), time=0;
function frame(){
  requestAnimationFrame(frame);
  var raw=clock.getDelta(), dt=Math.min(0.05, raw), k, i; time+=dt; uT.value=time;
  if(raw<0.12 && time>4){ if(raw>0.024){ slow+=raw; fast=0; if(slow>2.5 && QL>0){ QL--; slow=0; resize(); } } else { fast+=raw; if(fast>1) slow=0; } }
  if(S.st==="count"){ var c0=Math.ceil(S.cd); S.cd-=dt; var c1=Math.ceil(S.cd); if(c1!==c0 || c0===4){ if(c1>0 && c1<=3){ say(String(c1), false, 0.8); beep(440, 0.12); } } if(S.cd<=0){ S.st="run"; say(TX.go2, false, 0.9); beep(880, 0.35); } }
  if(S.st==="run" || S.st==="count" || S.st==="end"){ for(k=0;k<2;k++) step(dt/2); if(S.st==="end"){ tThr=0; S.thr*=0.95; } }
  else { S.yaw=Math.PI/2; }
  if(S.msgT>0){ S.msgT-=dt; if(S.msgT<=0) $("msg").style.opacity=0; }
  /* planche */
  var fx=-Math.sin(S.yaw), fz=-Math.cos(S.yaw), wh=waveH(S.x, S.z, time), lift=Math.min(1, S.hgt/0.55), sl=(waveH(S.x+fx*0.8, S.z+fz*0.8, time)-waveH(S.x-fx*0.8, S.z-fz*0.8, time))/1.6;
  var by=wh*(1-0.8*lift)+0.05+S.hgt+Math.sin(time*5.1)*0.012*lift;
  S.pitch+=((Math.atan(sl)*(1-lift)+Math.max(-0.05, Math.min(0.16, S.acc*0.035))+(1-lift)*Math.min(0.14, S.v*0.035))-S.pitch)*Math.min(1, dt*5);
  rig.position.set(S.x, by, S.z); rig.rotation.order="YXZ"; rig.rotation.set(S.pitch, S.yaw, S.roll+Math.sin(time*2.3)*0.012*lift);
  if(S.st==="menu") S.u=0; var up=S.u/2;
  if(S.fall>0){ var ft=S.fall; if(ft<0.7){ k=ft/0.7; rider.visible=true; rider.position.set(0, 0.55*Math.sin(k*Math.PI)-0.75*k*k, -(0.6+S.fv*0.16)*k*2.2); rider.rotation.set(-k*2.0, 0, 0); }
    else if(ft<1.7){ rider.visible=false; S.u=0; if(!S.spl){ S.spl=1; var dz=(0.6+S.fv*0.16)*2.2; splash(S.x+fx*dz, wh+0.1, S.z+fz*dz, fx*2, fz*2, 220, 6.5); beep(90, 0.3); } }
    else { k=Math.min(1, (ft-1.7)/1.3); k=k*k*(3-2*k); rider.visible=true; rider.position.set((1-k)*0.6, -(1-k)*0.28, (1-k)*0.2); rider.rotation.set(0, 0, (1-k)*0.5); } rider.scale.y=1; }
  else { rider.visible=true; rider.position.set(0, 0, 0); rider.rotation.z=(-S.roll*0.28+Math.sin(time*1.7)*0.012)*up; rider.rotation.x=(-S.pitch*0.5+Math.sin(time*2.9)*0.008)*up; rider.rotation.y=0; rider.scale.y=1-(0.035*Math.min(1, S.v/13)+0.03*Math.abs(S.roll))*up; }
  rider.userData.pose(S.u); board.userData.prop.rotation.z+=S.thr*70*dt;
  sun.target.position.set(S.x, by, S.z); sun.position.copy(sun.target.position).addScaledVector(SUN, 40);
  uShad.value.set(S.x-SUN.x/SUN.y*(S.hgt+0.75), S.z-SUN.z/SUN.y*(S.hgt+0.75), 1.5+S.hgt, 1/(1+S.hgt*0.9));
  /* fantôme */
  if(ghostRec && (S.st==="run") && ghostRec.length>2){ var gi=S.t*10, i0=Math.floor(gi), f=gi-i0; if(i0<ghostRec.length-1){ var a=ghostRec[i0], b=ghostRec[i0+1]; var gx=a[0]+(b[0]-a[0])*f, gz=a[1]+(b[1]-a[1])*f; ghost.position.set(gx, waveH(gx, gz, time)*0.2+0.05+a[4], gz); ghost.rotation.order="YXZ"; ghost.rotation.y=a[2]+(b[2]-a[2])*f; ghost.rotation.z=a[3]; ghost.userData.r.userData.pose(a[4]>0.2 ? 2 : 0); ghost.visible=Math.hypot(gx-S.x, gz-S.z)>3; } else ghost.visible=false; }
  /* bouées */
  for(i=0;i<gates.length-1;i++){ var G=gates[i]; for(k=0;k<2;k++){ var m=G.m[k], h=waveH(m.position.x, m.position.z, time); m.position.y=h-0.12; m.rotation.x=Math.sin(time*1.3+i)*0.07; m.rotation.z=Math.cos(time*1.1+i*2)*0.07; } }
  bTq.emissiveIntensity=0.4+0.4*Math.sin(time*6);
  var NG=gates[Math.min(S.gi, gates.length-1)]; mark.position.set(NG.x, 5.2+Math.sin(time*3)*0.5, NG.z); mark.rotation.y=time*1.5; var showMark=(S.st==="run"||S.st==="count");
  /* sillage */
  var mz=0.42, wx=S.x-fx*mz, wz=S.z-fz*mz;
  if(!wk.length || Math.hypot(wk[0].x-wx, wk[0].z-wz)>0.5){ wk.unshift({ x:wx, z:wz, w:lift>0.6 ? 0.09 : 0.36, a:Math.min(1, S.v/4)*(lift>0.6 ? 0.8 : 1), nx:fz, nz:-fx }); if(wk.length>WK) wk.pop(); }
  for(i=0;i<WK;i++){ var p=wk[Math.min(i, wk.length-1)]; if(!p){ wkA[i*2]=wkA[i*2+1]=0; continue; } if(i<wk.length){ p.w+=dt*(0.6+p.a*0.6); p.a*=(1-dt*0.36); }
    var y=waveH(p.x, p.z, time)+0.035, al=i<wk.length ? p.a*Math.min(1, i/2)*(1-i/WK) : 0;
    wkPos[i*6]=p.x+p.nx*p.w; wkPos[i*6+1]=y; wkPos[i*6+2]=p.z+p.nz*p.w; wkPos[i*6+3]=p.x-p.nx*p.w; wkPos[i*6+4]=y; wkPos[i*6+5]=p.z-p.nz*p.w; wkA[i*2]=wkA[i*2+1]=al; }
  wkGeo.attributes.position.needsUpdate=true; wkGeo.attributes.al.needsUpdate=true;
  if(S.v>1.5 && raw<0.2){ var np=Math.round((lift>0.6 ? 2 : 7)*Math.min(1, S.v/6)+Math.abs(S.roll)*6*lift); splash(wx, wh+0.05, wz, -fx*S.v*0.25, -fz*S.v*0.25, np, lift>0.6 ? 1.5 : 2.8); if(lift>0.6 && Math.abs(S.roll)>0.42){ var sd=S.roll>0 ? -1 : 1; splash(S.x+fz*sd*0.4, wh+0.05, S.z-fx*sd*0.4, fz*sd*2.5, -fx*sd*2.5, 3, 2.2); } }
  for(i=0;i<NP;i++){ if(pl[i]>0){ pl[i]-=dt; pv[i*3+1]-=9.81*dt; pp[i*3]+=pv[i*3]*dt; pp[i*3+1]+=pv[i*3+1]*dt; pp[i*3+2]+=pv[i*3+2]*dt; if(pl[i]<=0 || pp[i*3+1]<-0.3) { pl[i]=0; pp[i*3+1]=-50; } } }
  pGeo.attributes.position.needsUpdate=true; pGeo.attributes.life.needsUpdate=true;
  /* caméra */
  var cd=[5.4, 3.4, 14][S.camM], ch=[1.9, 0.95, 12][S.camM];
  if(S.st==="menu"){ var an=time*0.12+2.2; tmp.set(S.x+Math.cos(an)*5.2, 1.5+Math.sin(time*0.3)*0.3, S.z+Math.sin(an)*5.2); camPos.lerp(tmp, 0.05); camLook.set(S.x, by+0.85, S.z); }
  else { tmp.set(S.x-fx*cd+fz*S.roll*1.6, Math.max(by+ch, 0.9), S.z-fz*cd-fx*S.roll*1.6); camPos.lerp(tmp, Math.min(1, dt*(S.camM===2?2:4.2))); tmp.set(S.x+fx*5, by+0.95, S.z+fz*5); camLook.lerp(tmp, Math.min(1, dt*7)); }
  var cw=waveH(camPos.x, camPos.z, time)+0.45; if(camPos.y<cw) camPos.y=cw;
  var sk=Math.max(0, S.v-9)*0.0016; cam.position.copy(camPos); cam.position.x+=Math.sin(time*37)*sk; cam.position.y+=Math.sin(time*43+1)*sk;
  var fov=(innerWidth<innerHeight ? 76 : 60)+S.v*0.75; if(Math.abs(cam.fov-fov)>0.05){ cam.fov+=(fov-cam.fov)*Math.min(1, dt*3); cam.updateProjectionMatrix(); }
  cam.lookAt(camLook); cam.rotation.z+=-S.roll*0.20; cam.updateMatrixWorld();
  sky.position.copy(cam.position); uCen.value.set(Math.round(cam.position.x/1.2)*1.2, 0, Math.round(cam.position.z/1.2)*1.2); seaNear.position.copy(uCen.value); seaFar.position.set(uCen.value.x, 0, uCen.value.z);
  /* tableau de bord */
  if(time-lastHud>0.07){ lastHud=time; drawRem(); $("chrono").textContent=fmt(S.t);
    $("gate").textContent=(S.st==="run"||S.st==="count") ? (S.gi>=gates.length-1 ? TX.fin : TX.gate+" "+S.gi+" / "+(gates.length-2)) : ""; $("gazB").style.height=Math.round(S.thr*100)+"%";
    var G2=gates[Math.min(S.gi, gates.length-1)], br=Math.atan2(-(G2.x-S.x), -(G2.z-S.z)), rel=br-S.yaw; rel=Math.atan2(Math.sin(rel), Math.cos(rel)); var ar=$("arrow"); ar.style.transform="rotate("+(-rel*180/Math.PI).toFixed(0)+"deg)"; ar.style.opacity=(S.st==="run" && Math.abs(rel)>0.3) ? 0.95 : 0; drawMap(); }
  if(AU && sndOn){ var ct=AU.a.currentTime; AU.o.frequency.setTargetAtTime(70+S.thr*160+S.v*9, ct, 0.08); AU.og.gain.setTargetAtTime(S.st==="menu" ? 0 : 0.012+S.thr*0.03, ct, 0.1); AU.ng.gain.setTargetAtTime(Math.min(0.11, S.v*0.006*(lift>0.6 ? 0.55 : 1.2)), ct, 0.15); AU.bp.frequency.setTargetAtTime(700+S.v*90, ct, 0.2); }
  /* reflets : le décor vu depuis sous la surface, puis l'image, puis le halo et les couleurs */
  cam.getWorldDirection(tmp); rc.position.set(cam.position.x, -cam.position.y, cam.position.z); tmp2.set(0,1,0).applyQuaternion(cam.quaternion); tmp2.y=-tmp2.y; rc.up.copy(tmp2);
  tmp.set(cam.position.x+tmp.x, -(cam.position.y+tmp.y), cam.position.z+tmp.z); rc.lookAt(tmp); rc.projectionMatrix.copy(cam.projectionMatrix); rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); rc.updateMatrixWorld();
  uRefM.value.copy(BIAS).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  seaNear.visible=seaFar.visible=wake.visible=spray.visible=mark.visible=false; renderer.clippingPlanes=CLIP; renderer.setRenderTarget(reflRT); renderer.render(scene, rc); renderer.clippingPlanes=NOCLIP;
  seaNear.visible=seaFar.visible=wake.visible=spray.visible=true; mark.visible=showMark;
  if(POST){ renderer.setRenderTarget(mainRT); renderer.render(scene, cam);
    mBright.uniforms.t.value=mainRT.texture; pass(mBright, b1);
    for(k=0;k<2;k++){ var st=k ? 2.2 : 1; mBlur.uniforms.t.value=b1.texture; mBlur.uniforms.d.value.set(st/b1.width, 0); pass(mBlur, b2); mBlur.uniforms.t.value=b2.texture; mBlur.uniforms.d.value.set(0, st/b1.height); pass(mBlur, b1); }
    mFinal.uniforms.t.value=mainRT.texture; mFinal.uniforms.b.value=b1.texture; pass(mFinal, null); }
  else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
}
document.addEventListener("visibilitychange", function(){ if(document.hidden){ tThr=0; if(AU){ AU.og.gain.value=0; AU.ng.gain.value=0; } } clock.getDelta(); });
window.__lfJeu={ S:S, reset:reset, keys:keys, step:step, gates:gates, post:POST, q:function(){ return QL; } };
frame();
})();
