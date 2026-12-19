/* Cape Island Transport — front-end app. Settings come from config.js (window.CIT_CONFIG); safe defaults below. */
const DEF={SQUARE_LINKS:{pack3:'',pack5:'',pack10:'',payRide:''},SITE_URL:'https://platinum00001.github.io/cape-island-taxi/',EMAIL:'falmouthmataxi@gmail.com',PHONE:'(774) 247-5263',WEEKLY_DISCOUNT_PCT:10};
const U=window.CIT_CONFIG||{};
const C=Object.assign({},DEF,U,{SQUARE_LINKS:Object.assign({},DEF.SQUARE_LINKS,U.SQUARE_LINKS||{})});
const okLink=k=>{const v=String(C.SQUARE_LINKS[k]||'').trim();return /^https:\/\/[^\s]+$/i.test(v)?v:''};
const LBL={pack3:'3-ride weekly pack',pack5:'5-ride weekly pack',pack10:'10-ride weekly pack',payRide:'Pay for a ride'};
const SOON='Online payment coming soon. Pay your driver by card or cash.';
const $=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={miKind:null,est:null,estText:'',mode:'now',conf:'Text',ride:'std',flags:new Set(),pc:null,dc:null,stops:[],wkN:5};
document.querySelectorAll('.pct').forEach(e=>e.textContent=C.WEEKLY_DISCOUNT_PCT);
$('yr').textContent=new Date().getFullYear();
const telHref=p=>{const d=String(p).replace(/[^\d]/g,'');return 'tel:'+(d.length==10?'+1'+d:'+'+d)};
if(C.PHONE)document.querySelectorAll('.phoneTxt').forEach(e=>e.innerHTML='<a href="tel:'+esc(telHref(C.PHONE).slice(4))+'">'+esc(C.PHONE)+'</a>');

/* ---------- map ---------- */
const map=L.map('map',{zoomControl:false,scrollWheelZoom:false}).setView([41.5515,-70.6148],12);
L.control.zoom({position:'bottomright'}).addTo(map);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
let mP,mD,line,mS=[];
function drawMap(){[mP,mD,line,...mS].forEach(m=>m&&map.removeLayer(m));mP=mD=line=null;mS=[];
 S.stops.forEach((st,i)=>{if(st.c)mS.push(L.marker(st.c,{icon:L.divIcon({className:'',html:'<div class="num">'+(i+1)+'</div>',iconSize:[22,22],iconAnchor:[11,11]})}).addTo(map).bindTooltip('Stop '+(i+1)))});
 if(S.pc)mP=L.circleMarker(S.pc,{radius:9,color:'#fff',weight:3,fillColor:'#0b2545',fillOpacity:1}).addTo(map).bindTooltip('Pickup');
 if(S.dc)mD=L.circleMarker(S.dc,{radius:9,color:'#fff',weight:3,fillColor:'#0d9488',fillOpacity:1}).addTo(map).bindTooltip('Destination');
 if(S.pc&&S.dc){line=L.polyline(route(),{color:'#0d9488',weight:4,opacity:.85,dashArray:'8 6'}).addTo(map);map.fitBounds(line.getBounds(),{padding:[40,40]})}
 else if(S.pc||S.dc)map.setView(S.pc||S.dc,14)}
setTimeout(()=>map.invalidateSize(),300);

/* ---------- estimate (dollar figure only; no breakdown shown) ---------- */
const money=n=>'$'+n.toFixed(2);
const F=[300,375]; // Town metered tariff (cents). Only the dollar result is shown on screen.
const fareCents=mi=>Math.round(F[0]+F[1]*mi);               // mi is rounded to 0.1 before use
const off=(c,p)=>Math.round(c*(100-p)/100);
const usd=c=>'$'+(c/100).toFixed(2);
function calc(){S.est=null;S.estText='';$('estOut').innerHTML='';$('estNote').textContent=''}
function staleMi(){if(S.miKind!='manual'){S.miKind=null;$('mi').value=''}calc()}
function miInput(){S.miKind='manual';calc()}
function renderEst(){const e=S.est;if(!e)return;
 const ti=$('tiDisc').checked,wk=S.mode=='week',n=S.wkN,pre=wk&&$('wkPaid').checked,W=C.WEEKLY_DISCOUNT_PCT;
 let cur=e.base;if(ti)cur=off(cur,25);if(pre)cur=off(cur,W);
 const disc=cur!=e.base;let h='<div><span class="estv">'+(disc?'<s class="old">'+usd(e.base)+'</s> ':'')+usd(cur)+'</span><small class="per">'+(wk?' per ride':'')+'</small></div>';
 if(ti)h+='<div class="estl">Transportation insecurity discount (25% off) applied</div>';
 if(pre)h+='<div class="estl">Prepaid weekly discount ('+W+'% off) applied</div>';
 if(wk)h+='<div class="estl"><b>'+n+' rides × '+usd(cur)+' = '+usd(cur*n)+'</b>'+(pre?'':' · prepay your pack for '+W+'% off')+'</div>';
 $('estOut').innerHTML=h;S.estText=usd(cur)+(wk?' per ride, '+n+' rides = '+usd(cur*n):'');
 $('estNote').textContent='Estimate only; final fare by meter. '+(e.kind=='road'?'Based on about '+e.mi.toFixed(1)+' road miles.':e.kind=='approx'?'Based on approximate miles (road routing was unavailable).':'Based on the '+e.mi.toFixed(1)+' miles you entered.')}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function osrmMiles(pts){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8000);
 try{const r=await fetch('https://router.project-osrm.org/route/v1/driving/'+pts.map(p=>p[1]+','+p[0]).join(';')+'?overview=false',{signal:ctl.signal});const j=await r.json();
  if(j.code=='Ok'&&j.routes&&j.routes[0]&&j.routes[0].distance>0)return j.routes[0].distance/1609.344}catch(e){}finally{clearTimeout(t)}return null}
function havMiles(pts){let d=0;for(let i=1;i<pts.length;i++)d+=hav(pts[i-1],pts[i])*1.25;return d}
async function resolveRoute(){ // geocode anything not yet located (Nominatim, ~1 request/second), then road miles via OSRM, else haversine x1.25
 let looked=0;const need=async(txt,set)=>{if(looked++)await sleep(1100);const c=await look(txt);if(!c)throw new Error(txt);set(c)};
 if(!S.pc)await need($('pick').value.trim(),c=>S.pc=c);
 for(const st of S.stops){if(st.v.trim()&&!st.c)await need(st.v.trim(),c=>st.c=c)}
 if(!S.dc)await need($('drop').value.trim(),c=>S.dc=c);
 const pts=route();let m=await osrmMiles(pts),kind='road';if(m==null){m=havMiles(pts);kind='approx'}
 return {mi:Math.round(m*10)/10,kind}}
let estBusy=false;
async function getEst(){if(estBusy)return;const btn=$('estBtn'),fail=m=>{S.est=null;$('estOut').innerHTML='';$('estNote').textContent=m};
 let mi,kind;
 if(S.miKind=='manual'&&parseFloat($('mi').value)>0){mi=Math.round(parseFloat($('mi').value)*10)/10;kind='manual'}
 else{
  if(!$('pick').value.trim()||!$('drop').value.trim())return fail('Enter a pickup and a destination, or type your trip miles in the Trip miles box.');
  estBusy=true;btn.disabled=true;btn.textContent='Calculating…';
  try{const r=await resolveRoute();mi=r.mi;kind=r.kind;S.miKind=kind;$('mi').value=mi.toFixed(1);drawMap()}
  catch(e){return fail('We couldn’t find “'+e.message+'”. Check the address, or type your trip miles in the Trip miles box and tap Get estimate again.')}
  finally{estBusy=false;btn.disabled=false;btn.textContent='Get estimate'}
  if(!(mi>0))return fail('Those addresses look the same. Check them, or type your trip miles.')}
 S.est={mi,kind,base:fareCents(mi)};renderEst()}
function hav(a,b){const R=3958.8,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]),h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function route(){return [S.pc,...S.stops.filter(x=>x.c).map(x=>x.c),S.dc]}
function auto(){drawMap();if(S.pc&&S.dc){const r=route();let d=0;for(let i=1;i<r.length;i++)d+=hav(r[i-1],r[i])*1.25;if(S.miKind!='manual'){$('mi').value=d.toFixed(1);S.miKind='approx'}calc()}}

/* ---------- stops, GPS, lookup ---------- */
function renderStops(){$('stops').innerHTML=S.stops.map((st,i)=>'<div class="field"><span class="num">'+(i+1)+'</span><input aria-label="Stop '+(i+1)+'" placeholder="Stop '+(i+1)+'" value="'+esc(st.v||'')+'" oninput="S.stops['+i+'].v=this.value;S.stops['+i+'].c=null;staleMi()"><button class="sm" type="button" onclick="findStop('+i+')">Find</button><button class="sm" type="button" aria-label="Use my location for stop '+(i+1)+'" onclick="gpsStop('+i+')">📍</button><button class="stoprm" type="button" aria-label="Remove stop '+(i+1)+'" onclick="rmStop('+i+')">✕</button></div>').join('');$('addStop').classList.toggle('hide',S.stops.length>=3)}
function addStop(){if(S.stops.length>=3)return toast('Up to 3 stops');S.stops.push({v:'',c:null});renderStops();staleMi()}
function rmStop(i){S.stops.splice(i,1);renderStops();if(S.miKind!='manual'){S.miKind=null;$('mi').value=''}calc();auto()}
async function findStop(i){const q=(S.stops[i].v||'').trim();if(!q)return toast('Type the stop address');try{const c=await look(q);if(!c)return toast('Not found — enter miles manually');S.stops[i].c=c;auto();toast('Stop '+(i+1)+' found')}catch(e){toast('Lookup failed — enter miles')}}
function gpsStop(i){geo(async c=>{S.stops[i].c=c;S.stops[i].v=await rev(c);renderStops();auto()})}
async function rev(c){try{const r=await fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat='+c[0]+'&lon='+c[1]);const j=await r.json();return j.display_name.split(',').slice(0,3).join(',')}catch(e){return c.map(x=>x.toFixed(5)).join(', ')}}
function geo(cb){if(!navigator.geolocation)return toast('Location not available');toast('Getting your location…');navigator.geolocation.getCurrentPosition(p=>cb([p.coords.latitude,p.coords.longitude]),()=>toast('Location blocked — type the address'),{enableHighAccuracy:true,timeout:10000})}
function gpsPick(){geo(async c=>{S.pc=c;$('pick').value=await rev(c);auto()})}
function gpsDrop(){geo(async c=>{S.dc=c;$('drop').value=await rev(c);auto()})}
async function look(q){const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&viewbox=-70.75,41.65,-70.45,41.50&q='+encodeURIComponent(q+', Falmouth MA'));const j=await r.json();return j[0]?[+j[0].lat,+j[0].lon]:null}
async function findDrop(){const q=$('drop').value.trim();if(!q)return toast('Type a destination');try{const c=await look(q);if(!c)return toast('Not found — enter miles manually');S.dc=c;
 if(!S.pc&&$('pick').value.trim()){S.pc=await look($('pick').value.trim())}auto();toast('Destination found')}catch(e){toast('Lookup failed — enter miles')}}
$('pick').addEventListener('input',()=>{S.pc=null;staleMi()});$('drop').addEventListener('input',()=>{S.dc=null;staleMi()});

/* ---------- modes / options ---------- */
function setMode(m){S.mode=m;$('mNow').classList.toggle('on',m=='now');$('mLater').classList.toggle('on',m=='later');$('mWeek').classList.toggle('on',m=='week');$('laterBox').classList.toggle('hide',m!='later');$('weekBox').classList.toggle('hide',m!='week');
 $('goTxt').textContent=m=='week'?($('wkPaid').checked?'Book prepaid week':'Book week (pay per ride)'):m=='later'?'Reserve ride':'Request ride';renderEst()}
document.querySelectorAll('#wkN .chip').forEach(b=>b.onclick=()=>{S.wkN=+b.dataset.n;document.querySelectorAll('#wkN .chip').forEach(x=>x.classList.toggle('on',x==b));renderEst()});
$('wkPaid').onchange=()=>setMode('week');
function pickPack(n){S.wkN=n;document.querySelectorAll('#wkN .chip').forEach(x=>x.classList.toggle('on',+x.dataset.n==n));goBook('week');renderEst()}
function goBook(m){if(m)setMode(m);if(!$('vInfo').classList.contains('hide'))hideInfo();setTimeout(()=>$('book').scrollIntoView({behavior:'smooth',block:'start'}),0)}
function setConf(c){S.conf=c;$('cText').classList.toggle('on',c=='Text');$('cCall').classList.toggle('on',c=='Call')}
function flag(k,on){on?S.flags.add(k):S.flags.delete(k);document.querySelectorAll('#disc .chip').forEach(b=>b.classList.toggle('on',S.flags.has(b.dataset.k)))}
document.querySelectorAll('#disc .chip').forEach(b=>b.onclick=()=>{flag(b.dataset.k,!S.flags.has(b.dataset.k));if(b.dataset.k.startsWith('Wheel'))pickRide(S.flags.has(b.dataset.k)?'wav':'std',1)});
function pickRide(r,noflag){S.ride=r;$('rStd').classList.toggle('on',r=='std');$('rWav').classList.toggle('on',r=='wav');if(!noflag)flag('Wheelchair accessible needed',r=='wav')}
document.querySelectorAll('.ride').forEach(e=>e.onkeydown=k=>{if(k.key=='Enter'||k.key==' '){k.preventDefault();e.click()}});
function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(e._t);e._t=setTimeout(()=>e.style.opacity=0,3200)}

/* ---------- Square payment links + QR ---------- */
function prepay(k){const l=okLink(k);if(!l){$('payNote').textContent=SOON;toast(SOON);return}window.open(l,'_blank','noopener')}
function qrSvg(text){const q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true}).replace(/fill="black"/g,'fill="#0b2545"')}
function showQR(k){const l=k=='book'?C.SITE_URL:okLink(k),d=$('qrDlg');
 $('qrTitle').textContent=k=='book'?'Scan to book':'Scan to pay — '+LBL[k];
 $('qrBody').innerHTML=l?'<div class="qrbox">'+qrSvg(l)+'</div>':'<div class="qrbox soon" style="max-width:260px;margin:14px auto;aspect-ratio:auto;min-height:120px">'+SOON+'</div>';
 $('qrNote').textContent=l?(k=='book'?'Open your phone camera and point it at the code.':'Point your phone camera at the code to pay securely with Square.'):'';
 const o=$('qrOpen');if(l){o.href=l;o.classList.remove('hide');o.textContent=k=='book'?'Open booking page':'Open payment link'}else o.classList.add('hide');
 d.showModal?d.showModal():toast(l||SOON)}
document.querySelectorAll('[data-prepay]').forEach(b=>b.onclick=()=>prepay(b.dataset.prepay));
document.querySelectorAll('[data-qr]').forEach(b=>b.onclick=()=>showQR(b.dataset.qr));
function renderPay(){const keys=['payRide','pack3','pack5','pack10'];let any=false;
 if(!keys.some(k=>okLink(k))){$('payGrid').innerHTML='<div class="qrt"><h3>Pay online</h3><div class="qrbox soon">Online payment coming soon</div><small>Pay your driver by card or cash</small></div><div class="qrt"><h3>Scan to book</h3><div class="qrbox">'+qrSvg(C.SITE_URL)+'</div><small>Share or print this code</small></div>';$('payFine').textContent=SOON;return}
 $('payGrid').innerHTML=keys.map(k=>{const l=okLink(k);if(l)any=true;return '<div class="qrt"><h3>'+LBL[k]+'</h3>'+(l?'<div class="qrbox">'+qrSvg(l)+'</div><a class="btn pri sm" href="'+esc(l)+'" target="_blank" rel="noopener">Pay online</a>':'<div class="qrbox soon">Online payment coming soon</div><small>Pay your driver by card or cash</small>')+'</div>'}).join('')
 +'<div class="qrt"><h3>Scan to book</h3><div class="qrbox">'+qrSvg(C.SITE_URL)+'</div><small>Share or print this code</small></div>';
 $('payFine').textContent=any?'Payments are handled securely by Square. You will see the amount before you pay.':SOON}
renderPay();

/* ---------- booking ---------- */
let T=null;
function book(){if(!$('pick').value.trim()||!$('drop').value.trim())return toast('Add a pickup and destination');if(!$('phone').value.trim())return toast('Add your mobile number');
 if(S.mode=='later'&&!$('when').value)return toast('Pick a reservation time');if(S.mode=='week'&&!$('wkStart').value)return toast('Pick the week start & pickup time');
 T={id:'CIT-'+Date.now().toString().slice(-5),pick:$('pick').value,drop:$('drop').value,stops:S.stops.map(x=>x.v.trim()).filter(Boolean),mi:parseFloat($('mi').value)||0,conf:S.conf,sms:$('sms').checked,flags:[...S.flags],ti:$('tiDisc').checked,estText:S.estText||'',when:S.mode=='later'?$('when').value:S.mode=='week'?$('wkStart').value:'ASAP',week:S.mode=='week'?{n:S.wkN,prepaid:$('wkPaid').checked}:null,name:$('name').value,phone:$('phone').value};
 try{localStorage.cit_lastTrip=JSON.stringify(T)}catch(e){}
 $('vBook').classList.add('hide');$('vTrip').classList.remove('hide');renderTrip();$('book').scrollIntoView({behavior:'smooth',block:'start'})}
function renderTrip(){const w=T.when=='ASAP'?'As soon as possible':T.when.replace('T',' ');
 $('confBy').textContent=T.conf.toLowerCase();$('tMsg').textContent='We’ll '+T.conf.toLowerCase()+' you at '+T.phone+' to confirm your ride.';
 $('tSum').innerHTML='<div class="row"><span>Request</span><span>'+esc(T.id)+'</span></div><div class="row"><span>When</span><span>'+esc(w)+'</span></div><div class="row"><span>Pickup</span><span style="text-align:right">'+esc(T.pick)+'</span></div>'+T.stops.map((x,i)=>'<div class="row"><span>Stop '+(i+1)+'</span><span style="text-align:right">'+esc(x)+'</span></div>').join('')+'<div class="row"><span>Destination</span><span style="text-align:right">'+esc(T.drop)+'</span></div><div class="row"><span>Fare</span><b>Town meter</b></div>'+(T.week?'<div class="row"><span>Weekly plan</span><span>'+T.week.n+' rides · '+(T.week.prepaid?'prepaid · '+C.WEEKLY_DISCOUNT_PCT+'% off':'pay per ride · meter')+'</span></div>':'')+'<div class="row"><span>Payment</span><span>Driver · card or cash</span></div>'+(T.ti?'<div class="row"><span>Discount</span><span style="text-align:right">Transportation insecurity (25% off)</span></div>':'')+(T.estText?'<div class="row"><span>Estimate</span><span style="text-align:right">'+esc(T.estText)+'</span></div>':'')+(T.flags.length?'<div class="row"><span>Rider flags</span><span style="text-align:right">'+esc(T.flags.join(', '))+'</span></div><p class="note">Discount eligibility goes to dispatch; show your card to the driver.</p>':'')+'<p class="note">Final fare is by the meter'+(T.stops.length?' and runs through each stop':'')+'.</p>';
 const body=['Cape Island Transport ride request '+T.id,'Name: '+T.name,'Phone: '+T.phone+' (confirm by '+T.conf+')','When: '+w,'Pickup: '+T.pick,...T.stops.map((x,i)=>'Stop '+(i+1)+': '+x),'Destination: '+T.drop,T.week?'Weekly pack: '+T.week.n+' rides, '+(T.week.prepaid?'prepaid':'pay per ride'):'',T.ti?'Transportation insecurity discount (25% off) selected':'',T.estText?'Estimate: '+T.estText+' (final fare by meter)':'',T.flags.length?'Flags: '+T.flags.join(', '):''].filter(Boolean).join('\n');
 $('mailReq').href='mailto:'+C.EMAIL+'?subject='+encodeURIComponent('Ride request '+T.id)+'&body='+encodeURIComponent(body)}
function resetBook(){$('vTrip').classList.add('hide');$('vInfo').classList.add('hide');$('vBook').classList.remove('hide')}

/* ---------- info / FAQ (returns to the trip if opened mid-trip) ---------- */
let infoFrom='vBook';
function showInfo(){if(!$('vInfo').classList.contains('hide')){$('book').scrollIntoView({behavior:'smooth'});return}infoFrom=$('vTrip').classList.contains('hide')?'vBook':'vTrip';$('infoBack').textContent=infoFrom=='vTrip'?'← Back to my request':'Book a ride';['vBook','vTrip'].forEach(v=>$(v).classList.add('hide'));$('vInfo').classList.remove('hide');$('book').scrollIntoView({behavior:'smooth',block:'start'})}
function hideInfo(){$('vInfo').classList.add('hide');$(infoFrom).classList.remove('hide');$('book').scrollIntoView({behavior:'smooth',block:'start'})}
const QA=[['How is the fare calculated?','Fares follow the Town of Falmouth metered tariff. Tap Get estimate on the booking screen for a quick price; the final fare is by the meter.'],
['Can I add a stop?','Yes — tap “＋ Add stop” for up to 3 stops. The meter keeps running through each stop; no separate stop fee.'],
['Senior or disability discount?','Council on Aging senior card, MassRehab, or MCB card holders get the Town 25% discount. Show your card to the driver; the estimate shown is the full meter rate.'],
['Transportation insecurity discount?','Tick “Transportation insecurity discount (25% off)” in the estimator to see your price with 25% off. Estimates are only a guide; the final fare is by the meter.'],
['Cash or card?','Pay your driver by card or cash. Online payment links and QR codes are coming soon.'],
['Woods Hole / ferry?','Yes — we drop off at and pick up from the Woods Hole ferry terminal for Martha’s Vineyard travel, on the meter. Reserve ahead for a specific boat.'],
['Weekly work rides?','Book 3, 5 or 10 rides a week on the same route. Prepaid packs get '+C.WEEKLY_DISCOUNT_PCT+'% off metered fares. Pay-per-ride stays on the meter.'],
['Hours?','Falmouth taxicabs operate 24/7 under Town rules. Reserve ahead for early or late trips.'],
['Out of town?','Regular meter — no flat rates are permitted.']];
$('qa').innerHTML=QA.map((q,i)=>'<button class="chip" type="button" onclick="ask('+i+')">'+q[0]+'</button>').join('');
function ask(i){$('ans').innerHTML='<b>'+QA[i][0]+'</b><br>'+QA[i][1];$('ans').classList.remove('hide');document.querySelectorAll('#qa .chip').forEach((b,j)=>b.classList.toggle('on',j==i))}
renderStops();setMode('now');
