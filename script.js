(function(){
'use strict';
var NS='http://www.w3.org/2000/svg', CX=150, CY=200, R=115;
var dial=document.getElementById('dial');
var items=[];

function el(name,attrs,parent){
  var e=document.createElementNS(NS,name);
  for(var a in attrs) e.setAttribute(a,attrs[a]);
  parent.appendChild(e); return e;
}
// Dial: ring on the LEFT of the pill, pill at ring's right edge. Seconds increase upward.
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
var hourEl=$('hour'),minEl=$('min'),ampmEl=$('ampm'),secEl=$('sec'),dateEl=$('date'),dayEl=$('day');
var MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
var DAY=['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
var last={};
function set(node,key,val){ if(last[key]!==val){ last[key]=val; node.textContent=val; } }
function pad(n){return n<10?'0'+n:''+n}

function frame(){
  var d=new Date(), s=d.getSeconds(), sf=s+d.getMilliseconds()/1000;
  dial.setAttribute('transform','rotate('+(6*sf)+' '+CX+' '+CY+')');
  for(var k=0;k<60;k++){
    var dist=Math.abs(((k-sf+90)%60)-30)*6;
    var o=Math.max(0,1-dist/125); o=o*o*(3-2*o);
    var it=items[k].els;
    for(var i=0;i<it.length;i++) it[i].style.opacity=o.toFixed(2);
  }
  set(secEl,'sec',pad(s));
  var h=d.getHours();
  set(hourEl,'h',String(h%12||12));
  set(minEl,'m',pad(d.getMinutes()));
  set(ampmEl,'ap',h<12?'AM':'PM');
  set(dateEl,'d',pad(d.getDate())+' '+MON[d.getMonth()]+' '+d.getFullYear());
  set(dayEl,'wd',DAY[d.getDay()]);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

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
