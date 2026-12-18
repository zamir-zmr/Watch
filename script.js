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
  else if(d<1){ p=(d-0.7)/0.3;                                                  // dive out before the next second
    x=mix(233,ringAt(2.6).x,smooth(p)); y=mix(190,236,p*p); air=Math.sin(Math.PI*p);
    var size=mix(1.55,1,smooth(p)); sx=size*(1-0.12*air); sy=size*(1+0.2*air);
    tilt=6*smooth(p); hide=1-smooth((d-0.92)/0.08); }
  else{ var at=ringAt(d); p=smooth((d-1.6)/1);                                  // wait below the box, settle on own place
    x=mix(ringAt(2.6).x,at.x,p); y=mix(236,at.y,p);
    var hit=Math.sin(Math.PI*clamp((d-1)/0.3)); sx=1+0.3*hit; sy=1-0.3*hit;
    tilt=mix(6,th,p); w=1-smooth((d-2.7)/0.5); }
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

// Charging effect: fire at the cable port (bottom centre) and energy flowing up into the battery icon
var power=(function(){
  var cv=$('power'), cx=cv.getContext('2d'), W=0, H=0, dpr=1, on=false, parts=[], last=[], arrive=0, tPrev=0, boEl=null;
  function size(){ dpr=Math.min(2,window.devicePixelRatio||1); W=innerWidth; H=innerHeight; cv.width=W*dpr; cv.height=H*dpr; }
  size(); window.addEventListener('resize',size);
  function bez(t,P){ var u=1-t, a=u*u*u, b=3*u*u*t, c=3*u*t*t, d=t*t*t;
    return {x:a*P[0]+b*P[2]+c*P[4]+d*P[6], y:a*P[1]+b*P[3]+c*P[5]+d*P[7]}; }
  function glow(x,y,r,col,al){ var g=cx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,col.replace('A',al)); g.addColorStop(1,col.replace('A',0));
    cx.fillStyle=g; cx.beginPath(); cx.arc(x,y,r,0,6.2832); cx.fill(); }
  function loop(ts){
    if(!on){ cx.setTransform(1,0,0,1,0,0); cx.clearRect(0,0,cv.width,cv.height); return; }
    var dt=Math.min(0.05,(ts-(tPrev||ts))/1000), T=ts/1000; tPrev=ts;
    cx.setTransform(dpr,0,0,dpr,0,0); cx.clearRect(0,0,W,H);
    boEl=boEl||document.querySelector('#batt .bo'); var r=boEl.getBoundingClientRect();
    if(!r.width){ requestAnimationFrame(loop); return; }
    var sx=W/2, sy=H+4, ex=r.left+r.width/2, ey=r.bottom+4, dy=sy-ey;
    var P=[sx,sy, sx,sy-dy*0.5, ex,ey+dy*0.4, ex,ey];
    cx.globalCompositeOperation='lighter'; cx.lineCap='round';
    // cable line + flowing dashes
    cx.beginPath(); cx.moveTo(P[0],P[1]); cx.bezierCurveTo(P[2],P[3],P[4],P[5],P[6],P[7]);
    cx.strokeStyle='rgba(255,170,60,.12)'; cx.lineWidth=5; cx.stroke();
    cx.setLineDash([3,12]); cx.lineDashOffset=-T*60; cx.strokeStyle='rgba(255,210,90,.55)'; cx.lineWidth=1.5; cx.stroke(); cx.setLineDash([]);
    // port: heat glow, rising ripples
    glow(sx,sy,70+8*Math.sin(T*9),'rgba(255,120,30,A)',0.45);
    for(var q=0;q<2;q++){ var ph=(T/1.5+q*0.5)%1;
      cx.beginPath(); cx.ellipse(sx,sy-6-ph*30,18+64*ph,7+20*ph,0,Math.PI,6.2832);
      cx.strokeStyle='rgba(255,150,50,'+((1-ph)*0.4).toFixed(2)+')'; cx.lineWidth=2; cx.stroke(); }
    // fire at the port
    for(var k=0;k<3;k++) parts.push({x:sx+(Math.random()-.5)*30,y:sy,vx:(Math.random()-.5)*45,vy:-(70+Math.random()*110),l:0,m:0.5+Math.random()*0.6,s:5+Math.random()*8,f:1});
    // energy packets travelling to the battery
    for(var i=0;i<6;i++){
      var t=(T/2.6+i/6)%1; if(t<(last[i]||0)){ arrive=1; for(var b=0;b<9;b++){ var an=Math.random()*6.283, sp=40+Math.random()*90;
        parts.push({x:ex,y:ey-3,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp-20,l:0,m:0.35+Math.random()*0.35,s:2+Math.random()*3,f:0}); } }
      last[i]=t;
      for(var j=0;j<14;j++){ var tt=t-j*0.011; if(tt<0) break; var p=bez(tt,P), a=(1-j/14)*(0.4+0.6*t);
        glow(p.x,p.y,(7-j*0.35)*(0.8+0.5*t),'hsla('+Math.round(28+100*tt)+',100%,60%,A)',a); }
    }
    // sparks / flames
    for(var n=parts.length-1;n>=0;n--){ var s=parts[n]; s.l+=dt/s.m; if(s.l>=1){ parts.splice(n,1); continue; }
      s.x+=s.vx*dt; s.y+=s.vy*dt; if(s.f){ s.vx*=0.98; s.vy*=0.99; }
      var hue=s.f?Math.round(48-40*s.l):Math.round(110-30*s.l);
      glow(s.x,s.y,s.s*(1-s.l*0.6)*(s.f?1.5:1.2),'hsla('+hue+',100%,'+(s.f?58:62)+'%,A)',(1-s.l)*(s.f?0.7:0.9)); }
    if(parts.length>220) parts.splice(0,parts.length-220);
    // battery receives power
    arrive=Math.max(0,arrive-dt*1.6);
    glow(r.left+r.width/2,r.top+r.height/2,46,'rgba(80,255,140,A)',arrive*0.5+0.08*(0.5+0.5*Math.sin(T*6)));
    cx.globalCompositeOperation='source-over';
    requestAnimationFrame(loop);
  }
  return { set:function(v){ if(v&&!on){ on=true; tPrev=0; requestAnimationFrame(loop); } else if(!v){ on=false; parts=[]; } } };
})();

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
      power.set(b.charging);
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
