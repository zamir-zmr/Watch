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
    tilt=mix(-13,0,p); hide=smooth((p-0.6)/0.4); }
  else if(d<1){ hide=1; tilt=0;
    if(d<0.4){ p=Math.sin(Math.PI*d/0.4); sx*=1+0.22*p; sy*=1-0.28*p; y+=5*p; }   // landing in the box
    if(d>0.82){ p=(d-0.82)/0.18; sx*=1+0.2*p; sy*=1-0.25*p; y+=5*p; } }           // crouch
  else if(d<2.6){ p=(d-1)/1.6; var to=ringAt(d);                              // jump out, keep clear of the box, land on own place
    var q=p<0.45?p/0.45:(p-0.45)/0.55;
    var P=p<0.45?[[233,200],[233,142],[210,150],[187,176]]:[[187,176],[176,204],[196,240],[to.x,to.y]];
    var c=[Math.pow(1-q,3),3*q*(1-q)*(1-q),3*q*q*(1-q),q*q*q];
    x=c[0]*P[0][0]+c[1]*P[1][0]+c[2]*P[2][0]+c[3]*P[3][0];
    y=c[0]*P[0][1]+c[1]*P[1][1]+c[2]*P[2][1]+c[3]*P[3][1];
    air=Math.sin(Math.PI*clamp(p/0.45));
    var size=p<0.45?mix(1.55,1.1,smooth(q)):mix(1.1,1,q);
    sx=size*(1-0.1*air); sy=size*(1+0.12*air);
    tilt=th*smooth(p)-16*Math.sin(Math.PI*p); hide=1-smooth((p-0.12)/0.25); }
  else{ var at=ringAt(d); x=at.x; y=at.y;                                      // small bounce on landing
    p=clamp((d-2.6)/0.35); var hit=Math.sin(Math.PI*p); sx=1+0.3*hit; sy=1-0.3*hit;
    w=1-smooth((d-2.8)/0.5); }
  var col=d<1?[56,189,248]:[251,191,36];
  var rest=ringAt(d), px=mix(rest.x,x,d<-1?w:1), py=mix(rest.y,y,d<-1?w:1);
  if(d<-1) tilt=mix(th,tilt,w);
  node.setAttribute('transform','rotate('+(-th)+' '+CX+' '+CY+') translate('+px+' '+py+') rotate('+tilt+') scale('+(d<-1?mix(1,sx,w):sx)+' '+(d<-1?mix(1,sy,w):sy)+') translate('+(-(CX+R))+' '+(-CY)+')');
  node.style.fill='rgb('+col.map(function(c,i){return Math.round(mix([236,238,242][i],c,w))}).join(',')+')';
  node.style.opacity=Math.max(+node.style.opacity,w).toFixed(2);
  // the box outline opens where the number passes through, so they never touch
  if(d>-0.5&&d<1.6&&y>160&&x>195){ var h=$('hole');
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
