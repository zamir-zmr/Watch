(function(){
'use strict';
var NS='http://www.w3.org/2000/svg', CX=118, CY=200, R=115;
var dial=document.getElementById('dial');
var items=[];

function el(name,attrs,parent){
  var e=document.createElementNS(NS,name);
  for(var a in attrs) e.setAttribute(a,attrs[a]);
  parent.appendChild(e); return e;
}
// Dial: ring on the LEFT of the pill. Upcoming numbers sit above and rotate clockwise down.
for(var k=0;k<60;k++){
  var g=el('g',{transform:'rotate('+(-6*k)+' '+CX+' '+CY+')'},dial);
  var major=k%5===0, els=[];
  els.push(el('line',{class:'tick',x1:CX+R+16,x2:CX+R+(major?28:22),y1:CY,y2:CY,'stroke-width':major?1.6:1},g));
  if(major){
    var t=el('text',{class:'dlabel',x:CX+R,y:CY},g);
    t.textContent=(k<10?'0':'')+k;
    els.push(t);
  }
  items.push({els:els});
}

var $=function(i){return document.getElementById(i)};
$('time').parentNode.insertBefore(dial,$('time')); // dial (jumping number) draws above the seconds
var hmEl=$('hm'),ampmEl=$('ampm'),secEl=$('sec'),dateEl=$('date'),dayEl=$('day');
var MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
var DAY=['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
var last={};
function smooth(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
function set(node,key,val){ if(last[key]!==val){ last[key]=val; node.textContent=val; } }
function pad(n){return n<10?'0'+n:''+n}

var totalCycles=0, prevSf=null;

// 00, 05 ... 55: jumps from its place on the ring into the box, then jumps out and lands back on its place
function mix(a,b,p){return a+(b-a)*p}
function clamp(p){return p<0?0:p>1?1:p}
function ringAt(d){ var r=6*d*Math.PI/180; return {x:CX+R*Math.cos(r), y:CY+R*Math.sin(r)}; }
function hookNumber(node,k,a){
  var d=((a-k+30)%60+60)%60-30; // seconds since this number reached the marker
  if(d<=-2.6||d>=3.3){
    if(node.hasAttribute('transform')){ node.removeAttribute('transform'); node.style.fill=''; }
    return 0;
  }
  var w=1, x=233, y=200, sx=1.55, sy=1.55, tilt, hide=0, p, air;
  var th=6*d; tilt=th;
  if(d<-1){ var from=ringAt(-2.6); x=from.x; y=from.y; w=smooth((d+2.6)/0.6); // waits just above the box
    sx=sy=1.2; tilt=-13;
    p=clamp((d+1.25)/0.25); sx*=1+0.2*p; sy*=1-0.25*p; y+=3*p; }               // crouch
  else if(d<0){ p=d+1; var f=ringAt(-2.6); air=Math.sin(Math.PI*p);           // jump up and into the box
    x=mix(f.x,233,p); y=mix(f.y,200,p)-46*4*p*(1-p);
    sx=mix(1.2,1.55,p)*(1-0.12*air); sy=mix(1.2,1.55,p)*(1+0.18*air);
    tilt=mix(-13,0,p); hide=smooth((p-0.78)/0.16); }
  else if(d<0.55){ hide=1; tilt=0;
    if(d<0.4){ p=Math.sin(Math.PI*d/0.4); sx*=1+0.22*p; sy*=1-0.28*p; y+=5*p; }   // landing in the box
    }
  else if(d<0.7){ p=(d-0.55)/0.15; var o=1-(1-p)*(1-p);                        // spring up
    y=mix(200,190,o); air=Math.sin(Math.PI*p);
    sx=1.55*(1-0.1*air); sy=1.55*(1+0.14*air); tilt=0; hide=1; }
  else if(d<1.95){ p=(d-0.7)/1.25; var at2=ringAt(d), e=smooth(p);               // jump out of the box and land on its own place
    x=mix(233,at2.x,e); y=mix(190,at2.y,e)+14*4*p*(1-p); air=Math.sin(Math.PI*p);
    var size=mix(1.55,1,e); sx=size*(1-0.12*air); sy=size*(1+0.2*air);
    tilt=mix(0,th,e); hide=1-smooth((d-1.25)/0.3); }
  else{ var at=ringAt(d); x=at.x; y=at.y; tilt=th; var hit=Math.sin(Math.PI*clamp((d-1.95)/0.4)); // landing squash
    sx=1+0.3*hit; sy=1-0.3*hit; w=1-smooth((d-2.7)/0.5); }
  var col=d<0.55?[56,189,248]:[251,191,36];
  var rest=ringAt(d), px=mix(rest.x,x,d<-1?w:1), py=mix(rest.y,y,d<-1?w:1);
  if(d<-1) tilt=mix(th,tilt,w);
  node.setAttribute('transform','rotate('+(-th)+' '+CX+' '+CY+') translate('+px+' '+py+') rotate('+tilt+') scale('+(d<-1?mix(1,sx,w):sx)+' '+(d<-1?mix(1,sy,w):sy)+') translate('+(-(CX+R))+' '+(-CY)+')');
  node.style.fill='rgb('+col.map(function(c,i){return Math.round(mix([236,238,242][i],c,w))}).join(',')+')';
  node.style.opacity=Math.max(+node.style.opacity,w).toFixed(2);
  // the box outline opens where the number passes through, so they never touch
  if(d>-0.5&&d<2.4&&y>160&&y<227&&x>195){ var h=$('hole');
    h.setAttribute('cx',x); h.setAttribute('cy',y); h.setAttribute('rx',11*sx+3); h.setAttribute('ry',7*sy+3); }
  return hide;
}

function frame(){
  var d=new Date(), s=d.getSeconds(), sf=s+d.getMilliseconds()/1000;
  // Smooth continuous clockwise sweep; tick N sits on the marker exactly at second N
  if(prevSf!==null && sf<prevSf-30) totalCycles++; // 59 -> 00: keep the angle increasing
  prevSf=sf;
  var a=sf;
  dial.setAttribute('transform','rotate('+(6*(totalCycles*60+a))+' '+CX+' '+CY+')');
  var held=0; // how much the 5-second number occupies the box
  $('hole').setAttribute('rx',0);
  for(var k=0;k<60;k++){
    var dist=Math.abs(((k-a+90)%60)-30)*6;
    var o=smooth(Math.max(0,1-dist/120));
    // near the pill: fade smoothly to a soft see-through number behind the seconds
    if(dist<22) o=1;
    var it=items[k].els;
    for(var i=0;i<it.length;i++) it[i].style.opacity=o.toFixed(2);
    if(dist<22 && it[1]) it[1].style.opacity=(0.22+0.78*smooth((dist-4)/18)).toFixed(2);
    if(it[1]) held=Math.max(held,hookNumber(it[1],k,a));
  }
  set(secEl,'sec',pad(s));
  secEl.style.opacity=Math.max(0,1-held*1.6).toFixed(2); // the old second makes way
  secEl.setAttribute('transform','translate(0 '+(s%5===4?held*14:0).toFixed(1)+')');
  var h=d.getHours();
  set(hmEl,'hm',(h%12||12)+':'+pad(d.getMinutes()));
  set(ampmEl,'ap',h<12?'AM':'PM');
  set(dateEl,'d',pad(d.getDate())+' '+MON[d.getMonth()]+' '+d.getFullYear());
  set(dayEl,'wd',DAY[d.getDay()]);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Widen the view if the device font makes the time longer, so AM/PM is never cut
function fit(){
  var r=$('time').getBBox(), w=Math.max(394,Math.ceil(r.x+r.width+8-52));
  $('clock').setAttribute('viewBox','52 45 '+w+' 345');
}
setTimeout(fit,100); setInterval(fit,5000);

// ===== Charging animations engine (52 effects) =====
var curLvl=1;
var E=(function(){
var A=function(k,o){o.k=k;return o};
var C=A('cable',{}), 
 f=function(o){return A('flow',o)}, em=function(o){return A('em',o)}, rg=function(o){return A('ring',o)},
 bu=function(o){return A('burst',o)}, bo=function(o){return A('bolt',o)}, ob=function(o){return A('orb',o)}, wv=function(o){return A('wave',o)};
return [
{n:'Off',L:[]},
{n:'Classic Fire',h:130,L:[C,A('pg',{h:25}),rg({at:'p',h:30,n:2}),em({src:'p',rt:180,vx:[-22,22],vy:[-180,-70],s:[5,13],m:[.5,1.1],h:[8,48],a:.7}),f({p:'bez',h:[28,128]})]},
{n:'Plasma Stream',h:280,L:[f({p:'line',h:[280,190],n:8,tr:18,s:8})]},
{n:'Neon Cable',h:170,L:[C,f({p:'bez',h:[170,170],n:5,tr:10,s:5})]},
{n:'Lightning Bolt',h:200,L:[bo({n:1,h:200,j:26})]},
{n:'Electric Storm',h:260,L:[bo({n:3,h:260,j:44})]},
{n:'Sine Wave',h:130,L:[f({p:'sine',h:[100,160],n:6})]},
{n:'Double Helix',h:190,L:[f({p:'sine',h:[190,190],n:6}),f({p:'sine',ph:3.14,h:[320,320],n:6})]},
{n:'DNA Spiral',h:160,L:[f({p:'spiral',dp:.6,n:10,h:[120,200]}),f({p:'spiral',ph:3.1,dp:.6,n:10,h:[300,340]})]},
{n:'Zigzag Energy',h:50,L:[f({p:'zig',h:[45,60],n:6})]},
{n:'Comet Trails',h:240,L:[f({p:'bez',tr:30,gap:.008,n:3,s:9,h:[200,300]})]},
{n:'Rainbow Ribbon',h:0,L:[f({p:'bez',tr:40,gap:.006,n:3,s:6,h:[0,360]})]},
{n:'Gold Stream',h:45,L:[f({p:'line',h:[40,50],n:10,tr:8,s:5})]},
{n:'Laser Beam',h:0,L:[f({p:'line',n:14,tr:3,s:4,h:[0,10],sp:.9})]},
{n:'Binary Stream',h:120,L:[f({p:'bez',ch:['0','1'],n:12,tr:1,h:[120,120],s:7,sp:.25})]},
{n:'Arrows Up',h:160,L:[f({p:'line',ch:['▲'],n:8,tr:1,h:[160,160],s:6,sp:.3})]},
{n:'Hearts Flow',h:345,L:[f({p:'bez',ch:['♥'],n:7,tr:1,h:[340,352],s:7})]},
{n:'Star Flow',h:48,L:[f({p:'bez',ch:['✦'],n:7,tr:1,h:[45,55],s:7})]},
{n:'Squares Chase',h:220,L:[f({p:'line',ch:['■'],n:10,tr:4,h:[200,280],s:4,gap:.02})]},
{n:'Dot Chain',h:150,L:[f({p:'bez',n:24,tr:1,s:4,h:[150,150],sp:.2})]},
{n:'Rising Bubbles',h:200,L:[em({src:'b',rt:14,vx:[-10,10],vy:[-90,-40],s:[6,16],m:[3,6],h:[190,210],a:.35,io:1})]},
{n:'Fireflies',h:60,L:[em({src:'r',rt:6,vx:[-15,15],vy:[-20,-5],s:[3,6],m:[3,5],h:[55,70],io:1})]},
{n:'Matrix Rain',h:120,L:[em({src:'t',rt:22,vx:[0,0],vy:[120,260],ch:['0','1','$','#'],s:[5,8],m:[3,5],h:[120,120],a:.8})]},
{n:'Snowfall',h:200,L:[em({src:'t',rt:20,vx:[-15,15],vy:[25,70],s:[2,5],m:[6,10],h:[200,200],a:.9})]},
{n:'Light Rain',h:200,L:[em({src:'t',rt:40,vx:[0,0],vy:[300,500],s:[1.5,2.5],m:[1.5,2.5],h:[190,210],a:.7})]},
{n:'Pulse Rings',h:130,L:[rg({at:'b',n:3,h:130,rm:90})]},
{n:'Port Ripple',h:200,L:[rg({at:'p',h:200,n:3})]},
{n:'Double Ripple',h:170,L:[rg({at:'p',h:200,n:2}),rg({at:'b',h:130,n:2,rm:80})]},
{n:'Orbit Dots',h:140,L:[ob({n:6,r:40,h:[140,140]})]},
{n:'Atom',h:190,L:[ob({n:3,r:48,h:[190,190],k:3,e:.35})]},
{n:'Galaxy Swirl',h:290,L:[ob({n:30,r:80,rs:1,sp:1.2,h:[260,320]})]},
{n:'Vortex',h:280,L:[em({src:'e',to:1,rt:40,s:[2,4],m:[1.2,2.2],h:[260,300],io:1})]},
{n:'Gravity Pull',h:140,L:[em({src:'e',to:1,rt:30,s:[2,5],m:[1,2],h:[120,160],io:1})]},
{n:'Energy Burst',h:130,L:[bu({at:'b',ev:.8,n:26,sp:[60,160],m:[.6,1],h:[100,160]})]},
{n:'Fireworks',h:0,L:[bu({at:'r',ev:1,n:40,sp:[60,200],g:120,m:[1,1.6],h:[0,360]})]},
{n:'Sparkle',h:50,L:[bu({at:'b',ev:.5,n:12,sp:[30,90],m:[.7,1.2],ch:['✦'],h:[45,55]})]},
{n:'Confetti',h:0,L:[em({src:'t',rt:18,vx:[-40,40],vy:[60,160],ch:['■'],s:[3,5],m:[4,7],h:[0,360],a:.9})]},
{n:'Fountain',h:200,L:[em({src:'p',rt:90,sw:10,vx:[-50,50],vy:[-420,-300],g:500,s:[2,4],m:[1.2,1.6],h:[190,210]})]},
{n:'Plug Sparks',h:48,L:[em({src:'p',rt:40,sw:10,vx:[-120,120],vy:[-200,-40],g:400,s:[1.5,3],m:[.4,.8],h:[40,55]})]},
{n:'Smoke',h:0,L:[em({src:'p',rt:30,vx:[-15,15],vy:[-70,-30],s:[12,26],m:[2,3.5],h:[0,0],sat:0,a:.2})]},
{n:'Candle',h:35,L:[A('pg',{h:35}),em({src:'p',rt:60,sw:8,vx:[-6,6],vy:[-90,-40],s:[4,9],m:[.4,.8],h:[15,45]})]},
{n:'Rocket Flame',h:25,L:[em({src:'p',rt:250,sw:50,vx:[-30,30],vy:[-300,-120],s:[8,22],m:[.5,1],h:[0,45]})]},
{n:'Lava Blobs',h:15,L:[em({src:'bt',rt:4,vx:[-12,12],vy:[-60,-25],s:[20,40],m:[4,7],h:[5,25],a:.3,io:1})]},
{n:'Aurora',h:150,L:[wv({k2:3,h:150,a:18,hh:.2})]},
{n:'Liquid Level',h:150,L:[wv({k2:2,h:150,lv:1})]},
{n:'Ocean Waves',h:205,L:[wv({k2:4,h:205,a:10,hh:.1})]},
{n:'Equalizer',h:120,L:[A('bars',{n:24,h:120})]},
{n:'Neon Border',h:150,L:[A('bord',{h:150})]},
{n:'Edge Glow',h:140,L:[A('breath',{h:140})]},
{n:'Scanner',h:170,L:[A('scan',{h:170,sp:.35})]},
{n:'Dot Grid Wave',h:160,L:[A('grid',{h:160})]},
{n:'Tesla Coil',h:270,L:[bo({n:4,h:270,j:20,from:'b'})]},
{n:'Thunderstorm',h:220,L:[bo({n:1,h:220,j:50,from:'t',iv:.6})]}
].filter(function(e,i){return !((i>=20&&i<=37)||(i>=42&&i<=52))}).concat((function(){
  var P=[['bez','Curve'],['line','Straight'],['sine','Wave'],['zig','Zigzag'],['spiral','Spiral']],M=[['sweep','Sweep'],['pulse','Pulse'],['bub','Bubbles'],['bars','Bars'],['stripe','Stripes'],['spark','Sparks']],o=[],c=0;
  P.forEach(function(p){M.forEach(function(m){var h=(c*47+90)%360;c++;
    o.push({n:'Cable '+p[1]+' + Battery '+m[1],h:h,L:[C].concat([f({p:p[0],n:8,tr:10,s:5,h:[h,h+40]}),A('bi',{m:m[0],h:h})])})})});
  return o;})());})();
var TAU=6.2832,RND=Math.random;
function rr(a){return a[0]+(a[1]-a[0])*RND()}
function hs(h,l,a,s){return 'hsla('+Math.round(h)+','+(s==null?100:s)+'%,'+l+'%,'+Math.max(0,a).toFixed(3)+')'}
function mkEngine(cv,geom){
  var cx=cv.getContext('2d'),dpr=1,W=0,H=0,on=false,req=false,held=false,fx=E[1],st={},parts=[],tPrev=0,run=false;
  function size(){dpr=Math.min(2,window.devicePixelRatio||1);W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;cv.width=W*dpr;cv.height=H*dpr}
  size();window.addEventListener('resize',size);
  function glow(x,y,r,h,l,a,s){var g=cx.createRadialGradient(x,y,0,x,y,Math.max(.1,r));g.addColorStop(0,hs(h,l,a,s));g.addColorStop(1,hs(h,l,0,s));cx.fillStyle=g;cx.beginPath();cx.arc(x,y,Math.max(.1,r),0,TAU);cx.fill()}
  function txt(c,x,y,s,h,a){cx.font=(s*2)+'px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=hs(h,60,a);cx.fillText(c,x,y)}
  function bez(t,P){var u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;return{x:a*P[0]+b*P[2]+c*P[4]+d*P[6],y:a*P[1]+b*P[3]+c*P[5]+d*P[7]}}
  function nrm(t,G){var t2=Math.min(1,t+.02),t1=t2-.02,p1=bez(t1,G.P),p2=bez(t2,G.P),dx=p2.x-p1.x,dy=p2.y-p1.y,l=Math.hypot(dx,dy)||1;return{x:-dy/l,y:dx/l}}
  function path(k,t,T,G,ph){
    var b=bez(t,G.P);
    if(k==='sine'||k==='zig'||k==='spiral'){var n=nrm(t,G),o,f=Math.min(1,(1-t)*5);
      if(k==='sine')o=Math.sin(t*18+T*3+ph)*16;else if(k==='zig')o=(Math.abs(((t*10+T)%2)-1)-.5)*40;else{o=Math.sin(t*14-T*5+ph)*26;b.z=Math.cos(t*14-T*5+ph)}
      b.x+=n.x*o*f;b.y+=n.y*o*f}
    return b}
  function spawn(L,x,y,vx,vy){
    parts.push({x:x,y:y,vx:vx,vy:vy,l:0,m:rr(L.m||[1,2]),s:rr(L.s||[2,4]),g:L.g||0,h:rr(L.h),ch:L.ch&&L.ch[Math.floor(RND()*L.ch.length)],io:L.io,a:L.a||.8,sat:L.sat})}
  function perim(u,G){var w=W-6,h=H-6,p=(u%1)*2*(w+h);if(p<w)return[3+p,3];p-=w;if(p<h)return[W-3,3+p];p-=h;if(p<w)return[W-3-p,H-3];p-=w;return[3,H-3-p]}
  function layer(L,li,T,dt,G){
    var k=L.k,i,j,n,p,t;
    if(k==='bi'&&G.br){var q=G.br;cx.save();cx.beginPath();cx.rect(q.x,q.y,q.w,q.h);cx.clip();
      if(L.m==='sweep'){var sxp=q.x-12+((T*.9)%1.4)*(q.w+24),g2=cx.createLinearGradient(sxp-10,0,sxp+10,0);g2.addColorStop(0,hs(L.h,80,0));g2.addColorStop(.5,hs(L.h,85,.85));g2.addColorStop(1,hs(L.h,80,0));cx.fillStyle=g2;cx.fillRect(sxp-10,q.y,20,q.h)}
      else if(L.m==='pulse'){cx.fillStyle=hs(L.h,60,.12+.3*(.5+.5*Math.sin(T*4)));cx.fillRect(q.x,q.y,q.w,q.h)}
      else if(L.m==='bub'){for(i=0;i<6;i++){var u2=(T*.6+i*.17)%1;glow(q.x+q.w*((i*.37+.1)%1),q.y+q.h*(1.1-u2*1.2),3,L.h,70,.9*Math.sin(Math.PI*u2))}}
      else if(L.m==='stripe'){cx.fillStyle=hs(L.h,60,.35);for(i=-2;i<q.w/7+2;i++){var xs=q.x+i*7+((T*14)%7);cx.beginPath();cx.moveTo(xs,q.y+q.h);cx.lineTo(xs+3,q.y+q.h);cx.lineTo(xs+3+q.h,q.y);cx.lineTo(xs+q.h,q.y);cx.fill()}}
      else if(L.m==='spark'){var fr=Math.floor(T*9);for(i=0;i<5;i++){var rx=((fr*7919+i*104729)%1000)/1000,ry=((fr*6007+i*7919)%1000)/1000;glow(q.x+q.w*rx,q.y+q.h*ry,4,L.h,75,.9)}}
      else if(L.m==='bars'){var nb=5,fl=Math.floor((T*2.2)%(nb+1)),bw2=q.w/nb;for(i=0;i<fl;i++){cx.fillStyle=hs(L.h,60,.55);cx.fillRect(q.x+i*bw2+1,q.y+1,bw2-2,q.h-2)}}
      cx.restore()}
    else if(k==='cable'){cx.beginPath();cx.moveTo(G.P[0],G.P[1]);cx.bezierCurveTo(G.P[2],G.P[3],G.P[4],G.P[5],G.P[6],G.P[7]);
      cx.strokeStyle='rgba(255,170,60,.12)';cx.lineWidth=5;cx.stroke();cx.setLineDash([3,12]);cx.lineDashOffset=-T*60;cx.strokeStyle='rgba(255,210,90,.55)';cx.lineWidth=1.5;cx.stroke();cx.setLineDash([])}
    else if(k==='pg')glow(G.sx,G.sy,70+8*Math.sin(T*9),L.h,50,.45);
    else if(k==='flow'){n=L.n||6;var tr=L.tr||14;
      for(i=0;i<n;i++){t=(T*(L.sp||.38)+i/n)%1;
        for(j=0;j<tr;j++){var tt=t-j*(L.gap||.011);if(tt<0)break;p=path(L.p,tt,T,G,(L.ph||0)+(L.dp||0)*i);
          var a=(1-j/tr)*(.4+.6*t),s=(L.s||7)*(1-j/tr*.5)*(p.z!=null?.7+.3*p.z:1),h=L.h[0]+(L.h[1]-L.h[0])*tt;
          if(L.ch){if(j===0)txt(L.ch[i%L.ch.length],p.x,p.y,s,h,a)}else glow(p.x,p.y,s,h,60,a)}}}
    else if(k==='em'){st[li]=(st[li]||0)+Math.min(L.rt,L.src==='p'?45:L.rt)*dt;
      while(st[li]>=1){st[li]--;var x,y,vx=rr(L.vx||[0,0]),vy=rr(L.vy||[0,0]);
        if(L.src==='p'){parts.push({road:1,l:0,m:1.4+RND(),lat:(RND()-.5)*(L.sw||20),s:rr(L.s),h:rr(L.h),ch:L.ch&&L.ch[Math.floor(RND()*L.ch.length)],a:L.a||.8,sat:L.sat,ph:RND()*6});continue}else if(L.src==='b'){x=RND()*W;y=H}else if(L.src==='bt'){x=RND()*W;y=H+20}
        else if(L.src==='t'){x=RND()*W;y=-6}else if(L.src==='r'){x=RND()*W;y=RND()*H}
        else{var q=RND()*4;x=q<1?RND()*W:q<2?W:q<3?RND()*W:0;y=q<1?0:q<2?RND()*H:q<3?H:RND()*H}
        if(L.to){var m=rr(L.m);vx=(G.cx-x)/m;vy=(G.cy-y)/m;parts.push({x:x,y:y,vx:vx,vy:vy,l:0,m:m,s:rr(L.s),g:0,h:rr(L.h),io:1,a:.8})}else spawn(L,x,y,vx,vy)}}
    else if(k==='burst'){st[li]=(st[li]||0)-dt;
      if(st[li]<=0){st[li]=L.ev;var bx=L.at==='b'?G.cx:W*(.15+.7*RND()),by=L.at==='b'?G.cy:H*(.1+.4*RND());
        for(i=0;i<L.n;i++){var an=RND()*TAU,sp=rr(L.sp);spawn(L,bx,by,Math.cos(an)*sp,Math.sin(an)*sp)}}}
    else if(k==='ring'){n=L.n||2;var bb=L.at==='b';
      for(i=0;i<n;i++){var ph=(T/1.5+i/n)%1,rd=10+(L.rm||64)*ph;cx.beginPath();
        if(bb)cx.arc(G.cx,G.cy,rd,0,TAU);else cx.ellipse(G.sx,G.sy-6-ph*30,18+rd,7+20*ph,0,Math.PI,TAU);
        cx.strokeStyle=hs(L.h,60,(1-ph)*.5);cx.lineWidth=2;cx.stroke()}}
    else if(k==='bolt'){var s=st[li]=st[li]||{t:-9};
      if(T-s.t>(L.iv||.07)){s.t=T;s.b=[];
        for(i=0;i<L.n;i++){var ax=G.sx,ay=G.sy,zx=G.ex,zy=G.ey;
          if(L.from==='b'){ax=G.cx;ay=G.cy;var an2=RND()*TAU;zx=ax+Math.cos(an2)*130;zy=ay+Math.sin(an2)*130}
          else if(L.from==='t'){ax=RND()*W;ay=0;zx=ax+(RND()-.5)*120;zy=H*(.3+.3*RND())}
          var pts=[[ax,ay]];for(j=1;j<14;j++){var u=j/14;if(!L.from){var bq=bez(u,G.P),nq=nrm(u,G),jj=(RND()-.5)*L.j*Math.min(1,(1-u)*4);pts.push([bq.x+nq.x*jj,bq.y+nq.y*jj])}else pts.push([ax+(zx-ax)*u+(RND()-.5)*L.j,ay+(zy-ay)*u+(RND()-.5)*L.j])}pts.push([zx,zy]);s.b.push(pts)}}
      cx.lineJoin='round';
      s.b.forEach(function(pt){cx.beginPath();pt.forEach(function(q,m){m?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1])});
        cx.strokeStyle=hs(L.h,55,.25);cx.lineWidth=7;cx.stroke();cx.strokeStyle=hs(L.h,90,.95);cx.lineWidth=1.5;cx.stroke()});
      if(L.from==='t'&&((T*1.7)%1)<.08){cx.fillStyle=hs(L.h,80,.12);cx.fillRect(0,0,W,H)}}
    else if(k==='orb'){var kk=L.k||1;
      for(i=0;i<L.n;i++){var a2=T*(L.sp||2)+i*TAU/L.n,r2=L.r*(L.rs?.3+.7*i/L.n:1),ti=(L.k?Math.floor(i%kk)*Math.PI/kk:0),
        ex2=r2*Math.cos(a2),ey2=r2*Math.sin(a2)*(L.e||1);
        var hh=L.h[0]+(L.h[1]-L.h[0])*i/L.n;
        glow(G.cx+ex2*Math.cos(ti)-ey2*Math.sin(ti),G.cy+ex2*Math.sin(ti)+ey2*Math.cos(ti),5,hh,60,.9)}}
    else if(k==='bars'){var bw=W/L.n;for(i=0;i<L.n;i++){var bh=(.5+.5*Math.sin(T*3+i*.7)*Math.sin(T*1.3+i*.3))*H*.2;
      cx.fillStyle=hs(L.h+i*4,55,.5);cx.fillRect(i*bw+2,H-bh,bw-4,bh)}}
    else if(k==='bord'){for(i=0;i<30;i++){var q2=perim((T*.3-i*.004),G);glow(q2[0],q2[1],12-i*.3,L.h,60,1-i/30)}}
    else if(k==='breath'){cx.shadowBlur=30;cx.shadowColor=hs(L.h,60,1);cx.strokeStyle=hs(L.h,60,.35+.3*Math.sin(T*2));cx.lineWidth=6;cx.strokeRect(3,3,W-6,H-6);cx.shadowBlur=0}
    else if(k==='wave'){for(i=0;i<L.k2;i++){var by2=L.lv?H*(1-curLvlG(G)*.85):H-(L.hh||.14)*H;
      cx.beginPath();cx.moveTo(0,H);for(var x3=0;x3<=W;x3+=8)cx.lineTo(x3,by2+Math.sin(x3*.012*(i+1)+T*(1+i*.5))*(L.a||14)+i*8);cx.lineTo(W,H);cx.closePath();
      cx.fillStyle=hs(L.h+i*45,55,.22);cx.fill()}}
    else if(k==='scan'){var y4=H-((T*L.sp)%1)*H,g=cx.createLinearGradient(0,y4-50,0,y4);g.addColorStop(0,hs(L.h,60,0));g.addColorStop(1,hs(L.h,60,.35));cx.fillStyle=g;cx.fillRect(0,y4-50,W,50);cx.fillStyle=hs(L.h,80,.9);cx.fillRect(0,y4,W,2)}
    else if(k==='grid'){for(var gx=14;gx<W;gx+=28)for(var gy=14;gy<H;gy+=28){var d=Math.hypot(gx-G.cx,gy-G.cy);cx.fillStyle=hs(L.h,60,.6);cx.beginPath();cx.arc(gx,gy,1+2.2*(.5+.5*Math.sin(d*.03-T*3)),0,TAU);cx.fill()}}
  }
  function curLvlG(G){return G.lvl}
  function loop(ts){
    if(!run){cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);return}
    var dt=Math.min(.05,(ts-(tPrev||ts))/1000),T=ts/1000;tPrev=ts;
    var G=geom(W,H);if(!G){requestAnimationFrame(loop);return}
    var dy=G.sy-G.ey;G.P=[G.sx,G.sy,G.sx,G.sy-dy*.5,G.ex,G.ey+dy*.4,G.ex,G.ey];
    cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);
    if(G.pv){cx.strokeStyle='#eceef2';cx.lineWidth=1.5;cx.strokeRect(G.cx-18,G.cy-8,36,16);cx.fillStyle='#eceef2';cx.fillRect(G.cx+19,G.cy-3,3,6);cx.fillStyle='#4ade80';cx.fillRect(G.cx-16,G.cy-6,32*G.lvl,12)}
    cx.globalCompositeOperation='lighter';cx.lineCap='round';
    if(fx&&fx.L.length){glow(G.cx,G.cy,46,fx.h||130,55,.1+.06*Math.sin(T*6));
      for(var li=0;li<fx.L.length;li++)layer(fx.L[li],li,T,dt,G);
      for(var n=parts.length-1;n>=0;n--){var s=parts[n];s.l+=dt/s.m;if(s.l>=1){parts.splice(n,1);continue}
        if(s.road){var rb=bez(s.l,G.P),rn=nrm(s.l,G),rl=s.lat*Math.min(1,(1-s.l)*4)*(.6+.4*Math.sin(T*4+s.ph));var ra=Math.sin(Math.PI*s.l)*s.a,rx=rb.x+rn.x*rl,ry=rb.y+rn.y*rl;if(s.ch)txt(s.ch,rx,ry,s.s,s.h,ra);else glow(rx,ry,s.s*1.2,s.h,60,ra,s.sat);continue}
        s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=s.g*dt;var al=(s.io?Math.sin(Math.PI*s.l):1-s.l)*s.a;
        if(s.ch)txt(s.ch,s.x,s.y,s.s,s.h,al);else glow(s.x,s.y,s.s*(1-s.l*.5)*1.3,s.h,60,al,s.sat)}
      if(parts.length>260)parts.splice(0,parts.length-260)}
    cx.globalCompositeOperation='source-over';
    requestAnimationFrame(loop)}
  function upd(){var w=req&&!held;if(w&&!run){run=true;size();tPrev=0;requestAnimationFrame(loop)}else if(!w){run=false;parts=[];st={}}}
  return{set:function(v){req=v;upd()},hold:function(v){held=v;upd()},fx:function(i){fx=E[i]||E[0];parts=[];st={}}};
}
var saved=1;try{var sn=localStorage.getItem('watchAnimName');for(var ei=0;ei<E.length;ei++)if(E[ei].n===sn)saved=ei}catch(e){}
var power=mkEngine($('power'),function(W,H){
  var b=document.querySelector('#batt .bo').getBoundingClientRect();if(!b.width)return null;
  return{sx:W/2,sy:H+4,ex:b.left+b.width/2,ey:b.bottom+4,cx:b.left+b.width/2,cy:b.top+b.height/2,lvl:curLvl,br:{x:b.left+2,y:b.top+2,w:b.width-4,h:b.height-4}}});
power.fx(saved);

// ===== Settings screen =====
var setEl=$('settings'),list=$('alist'),sel=saved,pvOpen=false;
var pv=mkEngine($('pvcv'),function(W,H){var x=W*.2,y=H*.2;return{pv:1,sx:W/2,sy:H+4,ex:x,ey:y+12,cx:x,cy:y,lvl:.56,br:{x:x-16,y:y-6,w:32,h:12}}});
pv.fx(sel);
E.forEach(function(e,i){var b=document.createElement('button');b.className='chip';b.textContent=(i<10?'0':'')+i+'  '+e.n;
  b.onclick=function(){sel=i;pv.fx(i);mark()};list.appendChild(b)});
function mark(){var c=list.children;for(var i=0;i<c.length;i++)c[i].classList.toggle('on',i===sel);$('aname').textContent=E[sel].n}
function openSet(){if(pvOpen)return;pvOpen=true;sel=saved;pv.fx(sel);mark();setEl.hidden=false;power.hold(true);pv.set(true);
  try{history.pushState({watchSettings:1},'')}catch(e){}}
function hideSet(){if(!pvOpen)return;pvOpen=false;setEl.hidden=true;pv.set(false);power.hold(false)}
function closeSet(){if(!pvOpen)return;if(history.state&&history.state.watchSettings)history.back();else hideSet()}
window.addEventListener('popstate',hideSet);
$('gear').onclick=openSet;$('sback').onclick=closeSet;
$('ssave').onclick=function(){saved=sel;try{localStorage.setItem('watchAnimName',E[sel].n)}catch(e){}power.fx(saved);closeSet()};
mark();

// Battery: fill width + color follow level; charging detected live
if(navigator.getBattery){
  navigator.getBattery().then(function(b){
    var box=$('batt'), txt=$('battText'), fill=$('bfill'), bolt=$('bolt'), chg=$('chgText');
    box.style.display='';
    function u(){
      var p=Math.round(b.level*100);
      var col='hsl('+Math.round(p*1.2)+',85%,55%)'; // 0% red -> 50% yellow -> 100% green
      fill.setAttribute('width',Math.max(1.5,32*b.level).toFixed(1));
      fill.style.fill=col; txt.style.fill=col;
      txt.textContent=p+'%';
      bolt.style.display=b.charging?'':'none';
      chg.style.display=b.charging?'':'none';
      box.classList.toggle('charging',b.charging);
      curLvl=b.level; power.set(b.charging);
    }
    u();
    ['levelchange','chargingchange'].forEach(function(ev){b.addEventListener(ev,u)});
  }).catch(function(){});
}

// Keep screen awake
function lock(){ if('wakeLock' in navigator){ navigator.wakeLock.request('screen').catch(function(){}); } }
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') lock(); });
lock();

// Service worker (offline) + auto-reload when a new version takes over
if('serviceWorker' in navigator){
  if(navigator.serviceWorker.controller){
    var reloaded=false;
    navigator.serviceWorker.addEventListener('controllerchange',function(){
      if(reloaded) return; reloaded=true; location.reload();
    });
  }
  window.addEventListener('load',function(){ navigator.serviceWorker.register('./sw.js').catch(function(){}); });
}

// Install popup
var deferred=null, box=$('install'), msg=$('installMsg'), btn=$('installBtn');
var standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
function dismissed(){ try{return localStorage.getItem('watchInstallDismissed')==='1'}catch(e){return false} }
$('installClose').onclick=function(){ box.hidden=true; try{localStorage.setItem('watchInstallDismissed','1')}catch(e){} };
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault(); deferred=e;
  if(!standalone && !dismissed()) box.hidden=false;
});
btn.onclick=function(){
  if(deferred){ deferred.prompt(); deferred.userChoice.then(function(){ deferred=null; box.hidden=true; }); }
  else box.hidden=true;
};
window.addEventListener('appinstalled',function(){ box.hidden=true; });
if(!standalone && !dismissed() && /iphone|ipad|ipod/i.test(navigator.userAgent)){
  msg.textContent='Install: Share → Add to Home Screen'; btn.textContent='OK'; box.hidden=false;
}
})();
