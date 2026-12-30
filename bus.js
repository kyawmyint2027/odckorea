// ခရီးသွား လက်မှတ်: ခုံရွေး → စလစ်ပို့ → လက်ခံ → QR → ဖုန်းဖြင့် စစ်
// config.js ၏ SHEET_URL ဗလာဖြစ်နေလျှင် "စမ်းသပ်" စနစ် (ဤ browser ထဲတွင်သာ သိမ်းသည်)
{
const TEST=!SHEET_URL,e=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const mem={},load=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch{return mem[k]??d}},save=(k,v)=>{mem[k]=v;try{localStorage[k]=JSON.stringify(v)}catch{}};
const rnd=(n,abc='abcdefghijkmnpqrstuvwxyz23456789')=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>abc[b%32]).join('');
const hmac=async(text,key)=>{const u=s=>new TextEncoder().encode(s),k=await crypto.subtle.importKey('raw',u(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',k,u(text))))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const time=ms=>new Date(ms).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'});
$$('[data-test]').forEach(x=>x.hidden=!TEST);

// ---- စမ်းသပ်စနစ် (Google Sheets မချိတ်မီ) ----
const DEMO={id:'T0',title:'နမူနာ ခရီးစဉ်',when:'2027-02-14 07:00',place:'안산역 (Ansan)',price:50000,seats:45,buses:5,auto:true,on:[true,true,false,false,false],plates:['경기70바1234','','','',''],acc:'',holder:'',max:20,open:true};
const demo=async(type,d)=>{const L=load('odcDemo',[]),live=L.filter(b=>b.st!=='x'),taken={103:'s',104:'s',111:'s',118:'p',126:'s',127:'s',141:'s'};
  live.forEach(b=>b.seats.forEach(n=>taken[n]=b.st));const f=L.find(b=>b.id===d.id),dk=(id,n)=>hmac('T0|'+id+'|'+n,'demo'),put=()=>save('odcDemo',L);
  await new Promise(r=>setTimeout(r,250));
  if(type==='seats')return{ok:true,trip:DEMO,taken,now:Date.now()};
  if(type==='book'){const gone=d.seats.filter(n=>taken[n]);if(gone.length)return{ok:false,error:'taken',gone,taken};L.push({id:d.id,key:d.key,seats:d.seats,name:d.name,phone:d.phone,img:d.small,st:'p',used:{},at:Date.now()});put();return{ok:true}}
  if(type==='ticket'){if(!f||f.key!==d.key)return{ok:false,error:'none'};return{ok:true,now:Date.now(),name:f.name,status:f.st,trip:{...DEMO,plate:DEMO.plates[Math.floor(f.seats[0]/100)-1]},seats:await Promise.all(f.seats.map(async n=>({n,used:f.used[n]||0,k:f.st==='s'?await dk(f.id,n):''})))}}
  if(type==='enroll')return d.code.trim()==='1234'&&d.name?{ok:true,token:'demo',who:d.name,full:true}:{ok:false,error:'code'};
  if(d.token!=='demo')return{ok:false,error:'phone'};
  if(type==='list')return{ok:true,full:true,total:45,list:live.map(b=>({...b,status:b.st,won:b.seats.length*DEMO.price,seats:b.seats.map(n=>({n,used:b.used[n]||0}))}))};
  if(type==='approve'){f.st=d.yes?'s':'x';put();return{ok:true}}
  if(type==='slip')return{ok:true,image:f.img.split(',')[1]};
  if(type==='board'){f.used[d.seat]=Date.now();put();return{ok:true}}
  if(type==='check'){const m=d.text.match(/^ODC0\.([a-z0-9]{10,24})\.(\d{3})\.([\w-]{16})$/);
    if(!m||(await hmac(`ticket.${m[1]}.${m[2]}`,await dk(m[1],m[2]))).slice(0,16)!==m[3])return{ok:true,result:'fake'};
    const b=L.find(x=>x.id===m[1]),S=load('odcSeen',{}),k=m[1]+m[2],out={ok:true,seat:+m[2],name:b?b.name:''},at=b?b.used[m[2]]:S[k];
    if(at)return{...out,result:'used',at,by:load('odcStaff',{}).who||''};
    if(b){b.used[m[2]]=Date.now();put()}else{S[k]=Date.now();save('odcSeen',S)}return{...out,result:'ok'}}};
const api=async(type,d={})=>{if(TEST)return demo(type,d);const c=new AbortController(),tm=setTimeout(()=>c.abort(),60000);
  try{const{small,...body}=d;return await(await fetch(SHEET_URL,{method:'POST',signal:c.signal,body:JSON.stringify({type,...body})})).json()}finally{clearTimeout(tm)}};
const err=k=>`<div class="st x"><p>${t(k)}</p></div>`,NET='မချိတ်ဆက်နိုင်ပါ။ အင်တာနက်ကို စစ်ပြီး ထပ်ကြိုးစားပါ။';

// ---- ခုံရွေးခြင်း ----
let trip=null,taken={},pick=[],pic='',job=null,bid='',bkey='';
const busOf=n=>Math.floor(n/100)||1,noOf=n=>n%100;
const list=a=>`${t('ကား')} ${num(busOf(a[0]))} · ${t('ခုံ')} ${a.map(n=>num(noOf(n))).join(', ')}`,one=n=>`${t('ကား')} ${busOf(n)} · ${t('ခုံ')} ${noOf(n)}`;
let bus=0,chose=false;const plate=b=>trip.plates&&trip.plates[b-1]||'';
const free=b=>{let n=0;for(let s=1;s<=trip.seats;s++)if(!taken[b*100+s])n++;return n};
// Google Sheet တွင် အမှန်ခြစ်ထားသော ကားများသာ ပွင့်သည်
const busOpen=b=>!trip.on||!!trip.on[b-1];
const busSvg='<svg viewBox="0 0 64 44" width="58" height="40" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><path class="bd" d="M5 6h47q6 0 7 7l2 12v11H3V10q0-4 2-4z"/><path d="M8 12h10v9H8zM22 12h10v9H22zM36 12h10v9H36zM50 12h4l2 9h-6z" fill="#fff"/><circle cx="16" cy="36" r="5" fill="#fff"/><circle cx="48" cy="36" r="5" fill="#fff"/></svg>';
// Google Sheet တွင် "ရောင်းမည်" ဖွင့်ထားမှ ဆက်သွယ်ရန် စာမျက်နှာရှိ ခလုတ် ပေါ်သည်
const sale=on=>{$('#tgo').hidden=!on;save('odcSale',on)};
// Google Sheet တွင် ဖျက်လိုက်သော လက်မှတ်ကို ဤဖုန်းထဲမှပါ ဖယ်ရှားသည်။ ရှိကြောင်း သေချာမှ ပြသည် (အင်တာနက် မရလျှင် ဖယ်မပစ်ပါ)
const seen=new Set();let checked=0;
const forget=id=>{seen.delete(id);save('odcTickets',load('odcTickets',[]).filter(b=>b.id!==id))};
const checkMine=async()=>{checked=Date.now();await Promise.all(load('odcTickets',[]).slice(-8).map(async b=>{let gone=false;try{gone=(await api('ticket',{id:b.id,key:b.key})).error==='none'}catch{}gone?forget(b.id):seen.add(b.id)}));if(cur==='trip')drawTrip()};
const drawTrip=()=>{
  $('#mine').innerHTML=load('odcTickets',[]).filter(b=>seen.has(b.id)).slice(-5).reverse().map(b=>`<a href="#ticket-${e(b.id)}-${e(b.key)}"><span>${t('သင့်လက်မှတ်')} – ${list(b.seats)}</span><span aria-hidden="true">→</span></a>`).join('');
  if(!trip)return;
  $('#tfacts').innerHTML=[t(trip.title),e(trip.when),e(trip.place)].filter(Boolean).map((v,i)=>`<span>${i?v:'<strong>'+(TEST?v:e(trip.title))+'</strong>'}</span>`).join('')+(trip.price?`<span>${t('ခုံတစ်ခု')} <b>${won(trip.price)}</b></span>`:'');
  $('#coachbox').hidden=$('#coachwrap').hidden=!trip.open;$('#tfacts').hidden=!trip.open;
  if(!chose&&!pick.length||!bus||bus>trip.buses||!busOpen(bus)){const op=Array.from({length:trip.buses},(_,i)=>i+1).filter(busOpen);bus=op.find(free)||op[0]||1;if(pick.length&&busOf(pick[0])!==bus)pick=[]}
  $('#buses').hidden=trip.buses<2;$('#buses').innerHTML=Array.from({length:trip.buses},(_,i)=>{const b=i+1,op=busOpen(b),f=free(b);return`<button type="button" data-b="${b}" aria-pressed="${b===bus}" class="${!op?'lock':f?'':'full'}"${op?'':' disabled'}>${busSvg}<b>${t('ကား')} ${num(b)}</b><span>${op?f?num(f)+' '+t('ခုံလွတ်'):t('ပြည့်ပြီ'):t(!f?'ပြည့်ပြီ':f<trip.seats?'ပိတ်ထားသည်':'မဖွင့်သေး')}</span>${plate(b)?`<small>${e(plate(b))}</small>`:''}</button>`}).join('');
  $('#busnote').hidden=!trip.auto||!trip.on||trip.on.every(x=>x);
  let n=1,h='';const seat=()=>{const id=bus*100+n,s=taken[id],on=pick.includes(id),l=t(s==='s'?'ရောင်းပြီး':s?'ငွေစစ်ဆေးဆဲ':on?'သင်ရွေးထားသည်':'လွတ်');return`<button type="button" class="seat ${s||''}" data-n="${id}" aria-pressed="${on}" aria-label="${t('ခုံ')} ${num(n)} – ${l}"${s||!trip.open?' disabled':''}>${n++}</button>`};
  while(n<=trip.seats){const left=trip.seats-n+1;h+=left===5?`<div class="sr last">${seat()+seat()+seat()+seat()+seat()}</div>`:`<div class="sr">${[0,1,2,3].map(i=>(i===2?'<span></span>':'')+(n<=trip.seats?seat():'<span></span>')).join('')}</div>`}
  $('#seats').innerHTML=h;
  $('#picked').innerHTML=!trip.open?`<p>${t('လက်မှတ် မရောင်းသေးပါ။ မကြာမီ ကြေညာပါမည်။')}</p>`:pick.length?`<p>${t('သင်ရွေးထားသော ခုံ')}</p><b>${list(pick)}</b>${plate(bus)?`<p>${t('ကားနံပါတ်')} ${e(plate(bus))}</p>`:''}<p>${t('ပေးရန် စုစုပေါင်း')}</p><b>${won(pick.length*trip.price)}</b>`:`<p>${t('ဘတ်စ်ကားပုံထဲမှ လွတ်သောခုံကို နှိပ်ပါ။ တစ်ကြိမ်လျှင် ၂၀ ခုံအထိ ရွေးနိုင်ပါသည်။')}</p>`;
  $('#bform').hidden=!pick.length;
  $('#bank').innerHTML=`<p>${t('ဤအကောင့်သို့ ငွေလွှဲပြီး စလစ်ကို ပို့ပါ')}</p>`+(TEST?`<p><strong>${t('စမ်းသပ်ဆဲဖြစ်၍ အကောင့်နံပါတ် မပြသေးပါ။ မည်သည့်ပုံကိုမဆို စလစ်အဖြစ် ထည့်စမ်းနိုင်ပါသည်။')}</strong></p>`:trip.acc?`<b>${e(trip.acc)}</b><p>${e(trip.holder)}</p>`:`<p><strong>${t('ငွေလွှဲရန် အကောင့်ကို 010-7553-6807 သို့ ဆက်သွယ် မေးမြန်းပါ။')}</strong></p>`)};
$('#buses').onclick=ev=>{const b=ev.target.closest('[data-b]');if(!b||b.disabled||+b.dataset.b===bus)return;bus=+b.dataset.b;chose=true;pick=[];bid='';drawTrip();$(`#buses [data-b="${bus}"]`).focus({preventScroll:true})};
$('#seats').onclick=ev=>{const b=ev.target.closest('.seat');if(!b)return;const n=+b.dataset.n;
  if(pick.includes(n))pick=pick.filter(x=>x!==n);else if(pick.length>=trip.max){toast(t('တစ်ကြိမ်လျှင် ၂၀ ခုံအထိသာ ရွေးနိုင်ပါသည်။'));return}else pick=[...pick,n].sort((a,b)=>a-b);
  bid='';drawTrip();$(`.seat[data-n="${n}"]`).focus({preventScroll:true})};
const getSeats=async()=>{try{const a=await api('seats');if(!a.ok)throw 0;trip=a.trip;taken=a.taken;sale(trip.open);pick=pick.filter(n=>!taken[n]);drawTrip()}catch{if(!trip)$('#seats').innerHTML=err(NET)}};
const say=k=>$('#bmsg').textContent=k?t(k):'';
const noPic=()=>{pic='';$('#bimg').hidden=true;$('#bimg').removeAttribute('src');$('#blab').hidden=false};
$('#bfile').onchange=ev=>{const f=ev.target.files[0];if(!f)return;say('');const p=job=shrinkPic(f).then(d=>{if(job!==p)return;pic=d;$('#bimg').src=d;$('#bimg').hidden=false;$('#blab').hidden=true},()=>{if(job===p){noPic();ev.target.value='';say('ဤပုံကို ဖွင့်၍မရပါ။ အခြားပုံ (JPG, PNG) ရွေးပါ။')}})};
$('#bcancel').onclick=()=>{pick=[];bid='';noPic();$('#bfile').value='';say('');drawTrip();$('#coachbox').scrollIntoView({block:'start'})};
$('#bform').addEventListener('input',ev=>ev.target.removeAttribute('aria-invalid'));
$('#bform').addEventListener('submit',async ev=>{ev.preventDefault();const btn=$('#bsend');if(btn.disabled)return;btn.disabled=true;await job;const v=i=>$(i).value.trim();
  const bad=[['#bfile',!pic,'ငွေလွှဲ စလစ် ရွေးပါ။'],['#bname',!v('#bname'),'အမည် ဖြည့်ပါ။'],['#bphone',v('#bphone').replace(/\D/g,'').length<7,'ဖုန်းနံပါတ် မှန်အောင် ဖြည့်ပါ။'],['#bmail',v('#bmail')&&!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v('#bmail')),'Email မှန်အောင် ဖြည့်ပါ။'],['#bok',!$('#bok').checked,'သဘောတူကြောင်း အမှန်ခြစ်ပါ။']].find(x=>x[1]);
  if(bad){btn.disabled=false;say(bad[2]);$(bad[0]).setAttribute('aria-invalid','true');$(bad[0]).focus();return}
  say('');btn.textContent=t('ပို့နေသည်…');bid=bid||rnd(14);bkey=bkey||rnd(26);const seats=[...pick];
  try{const small=TEST?await tiny(pic):'';const a=await api('book',{id:bid,key:bkey,seats,name:v('#bname'),phone:v('#bphone'),email:v('#bmail'),website:$('#bweb').value,image:pic.split(',')[1],small});
    if(a.ok){save('odcTickets',[...load('odcTickets',[]).filter(b=>b.id!==bid),{id:bid,key:bkey,seats}]);const go=`#ticket-${bid}-${bkey}`;pick=[];bid=bkey='';ev.target.reset();noPic();location.hash=go}
    else if(a.error==='taken'){taken=a.taken;pick=pick.filter(n=>!a.gone.includes(n));bid='';drawTrip();say('ရွေးထားသော ခုံကို အခြားသူ ယူသွားပါပြီ။ အခြားခုံ ရွေးပါ။');toast(t('ရွေးထားသော ခုံကို အခြားသူ ယူသွားပါပြီ။ အခြားခုံ ရွေးပါ။'))}
    else if(a.error==='bus'){taken=a.taken;pick=[];bid='';chose=false;drawTrip();toast(t('ဤကားကို ပိတ်ထားပါသည်။ အခြားကား ရွေးပါ။'))}
    else if(a.error==='closed'){await getSeats()}else throw 0}
  catch{say('မပို့နိုင်ပါ။ အင်တာနက်ကို စစ်ပြီး ထပ်ပို့ပါ။ ဖြည့်ထားသည်များ မပျောက်ပါ။')}
  finally{btn.disabled=false;btn.textContent=t('လက်မှတ် ဝယ်ယူမည်')}});
const tiny=src=>new Promise(ok=>{const i=new Image();i.onload=()=>{const k=Math.min(1,500/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.6))};i.src=src});

// ---- လက်မှတ်: ဖုန်းထဲ သိမ်းထားနိုင်သော ပုံ (QR တစ်ခု တစ်ကြိမ်သာ) ----
let tk=null,tid='',next=0,busy=false,pics={};
const drawTicket=()=>{const box=$('#tbox');if(!tk){box.innerHTML='';return}if(tk.error){box.innerHTML=err(tk.error==='none'?'ဤလက်မှတ်ကို မတွေ့ပါ။ Link ကို ပြန်စစ်ပါ။':NET);return}
  const s=tk.status,m={p:['ငွေစစ်ဆေးနေပါသည်','ငွေလက်ခံပြီးသည်နှင့် လက်မှတ်သည် ဤနေရာတွင် အလိုအလျောက် ပေါ်လာပါမည်။ ဤစာမျက်နှာ၏ link ကို သိမ်းထားပါ။'],s:['ငွေလက်ခံပြီးပါပြီ။ ကျေးဇူးတင်ပါသည်။','လက်မှတ်ပုံကို ဖုန်းထဲ သိမ်းထားပြီး ကားပေါ်တက်ချိန်တွင် ပြပါ။ QR တစ်ခုကို တစ်ကြိမ်သာ အသုံးပြုနိုင်ပါသည်။ ပုံကို အခြားသူအား မပေးပါနှင့်။'],x:['ငွေလွှဲကို အတည်မပြုနိုင်ပါ','မေးမြန်းလိုပါက 010-7553-6807 သို့ ဆက်သွယ်ပါ။']}[s];
  box.innerHTML=`<div class="st ${s}"><h2>${t(m[0])}</h2><p>${list(tk.seats.map(x=>x.n))} · ${e(tk.name)}</p>${tk.trip.plate?`<p>${t('ကားနံပါတ်')} <strong>${e(tk.trip.plate)}</strong></p>`:''}<p>${t(m[1])}</p>${s!=='x'?`<div class="row" style="margin-top:14px"><button class="b o" type="button" id="tcopy">${t('လက်မှတ် link ကူးယူရန်')}</button></div>`:''}</div>`+
  (s==='s'?(tk.seats.filter(x=>!x.used).length>1?`<div class="row" style="margin-top:20px"><button class="b" type="button" data-save="all">${t('လက်မှတ်ပုံ အားလုံး သိမ်းရန်')} (${num(tk.seats.filter(x=>!x.used).length)})</button></div>`:'')+`<div class="tks">${tk.seats.map(x=>x.used?`<article class="tk"><header>${one(x.n)} · ${e(tk.name)}</header><p class="done">${t('ကားပေါ်တက်ပြီး')} ${time(x.used)}</p></article>`:`<div class="tkp"><img data-q="${x.n}" alt="${t('သင့်လက်မှတ်')} – ${one(x.n)}" width="900" height="1450"><button class="b" type="button" data-save="${x.n}">${t('လက်မှတ်ပုံ ဖုန်းထဲ သိမ်းရန်')}</button><small>${t('ခလုတ် မရပါက ပုံကို ဖိထားပြီး သိမ်းပါ။')}</small></div>`).join('')}</div>`:'');
  if(s==='s')paint()};
const paint=async()=>{const me=tk,id=tid.split('-')[0];pics={};try{const w=[me.trip.title,me.trip.when,me.trip.place,me.trip.plate||'',t('ကားနံပါတ်'),me.name,t('ကား')+t('ခုံ')+'0123456789'+id,t('ဒီခုံလေးတစ်ခုံက တော်လှန်ရေးအတွက် ခွန်အားတစ်ခုပါ။'),t('ပြည်သူတွေ မမေ့ပါဘူး။'),t('တော်လှန်ရေးခရီးမှာ အတူရှိနေပေးတဲ့အတွက် ကျေးဇူးတင်ပါတယ်။')].join(' '),fm=getComputedStyle(document.body).fontFamily;await Promise.race([Promise.all([600,700,800].map(k=>document.fonts.load(`${k} 38px ${fm}`,w))),new Promise(r=>setTimeout(r,4000))])}catch{}const logo=new Image();logo.src='img/logo-w.png';try{await logo.decode()}catch{}
  for(const x of me.seats){if(x.used)continue;const code=`ODC${TEST?0:2}.${id}.${x.n}.${(await hmac(`ticket.${id}.${x.n}`,x.k)).slice(0,16)}`,q=new Image();
    q.src='data:image/svg+xml,'+encodeURIComponent(qrSvg(code).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="620" height="620" '));await q.decode();
    const c=document.createElement('canvas');c.width=900;c.height=1450;const g=c.getContext('2d'),font=(w,p)=>g.font=`${w} ${p}px ${getComputedStyle(document.body).fontFamily}`;
    const text=(s,y,w,p,max,col)=>{g.fillStyle=col;font(w,p);let L=[''];const parts=window.Intl&&Intl.Segmenter?[...new Intl.Segmenter('my',{granularity:'word'}).segment(s)].map(z=>z.segment):s.split(/(?= )/);
      for(const z of parts){const l=L[L.length-1];if(l&&g.measureText(l+z).width>800&&L.length<max)L.push(z.trim());else L[L.length-1]=l+z}L.forEach((l,k)=>g.fillText(l,450,y+k*p*1.55,820));return y+L.length*p*1.55};
    g.fillStyle='#fff';g.fillRect(0,0,900,1450);g.fillStyle='#0a2c44';g.fillRect(0,0,900,400);g.fillStyle='#ffe06b';g.fillRect(0,400,900,10);g.textAlign='center';g.textBaseline='middle';
    if(logo.naturalWidth)g.drawImage(logo,450-140,34,280,280*logo.naturalHeight/logo.naturalWidth);
    let y=text(me.trip.title||'',172,700,38,2,'#fff');y=text(me.trip.when||'',y+10,600,34,1,'#ffe06b');text(me.trip.place||'',y+4,600,34,1,'#fff');
    const pl=me.trip.plate;text(one(x.n),pl?484:505,800,pl?84:92,1,'#b00020');if(pl)text(`${t('ကားနံပါတ်')} ${pl}`,574,700,34,1,'#0a2c44');text(me.name,632,700,38,1,'#0a2c44');g.drawImage(q,140,640,620,620);
    text(t('ဒီခုံလေးတစ်ခုံက တော်လှန်ရေးအတွက် ခွန်အားတစ်ခုပါ။'),1264,800,31,1,'#b00020');text(t('ပြည်သူတွေ မမေ့ပါဘူး။'),1318,700,29,1,'#0a2c44');text(t('တော်လှန်ရေးခရီးမှာ အတူရှိနေပေးတဲ့အတွက် ကျေးဇူးတင်ပါတယ်။'),1366,700,29,1,'#0a2c44');text(id,1414,400,20,1,'#5b7081');
    if(tk!==me)return;const url=c.toDataURL('image/png');c.width=c.height=0;pics[x.n]=url;const im=$(`#tbox [data-q="${x.n}"]`);if(im)im.src=url}};
const picFile=n=>new File([Uint8Array.from(atob(pics[n].split(',')[1]),c=>c.charCodeAt(0))],`ODC-ticket-bus${busOf(n)}-seat${noOf(n)}.png`,{type:'image/png'});
const savePic=async which=>{const need=which==='all'?tk.seats.filter(x=>!x.used).map(x=>x.n):[which];if(!need.every(n=>pics[n])){toast(t('လက်မှတ်ပုံများ ပြင်ဆင်နေပါသည်။ ခဏစောင့်ပါ။'));return}const files=need.map(picFile);
  const ios=/iPhone|iPad/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1; // iPhone: "Save Image" နှိပ်၍ Photos ထဲ သိမ်းသည်
  if(ios&&navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files})}catch{}return}
  toast(t('လက်မှတ်ပုံကို သိမ်းနေပါသည်'));for(const f of files){const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);if(files.length>1)await new Promise(r=>setTimeout(r,350))}};
const getTicket=async()=>{if(busy)return;busy=true;const me=tid,[id,key]=me.split('-');next=Date.now()+(tk&&tk.status==='s'?30000:TEST?3000:15000);
  try{const a=await api('ticket',{id,key});if(me===tid){const same=JSON.stringify([a.status,a.seats,a.error,a.trip])===JSON.stringify(tk&&[tk.status,tk.seats,tk.error,tk.trip]);tk=a.ok||a.error==='none'?a:tk||{error:'net'};if(a.error==='none'){pics={};if(load('odcTickets',[]).some(b=>b.id===id)){forget(id);toast(t('ဤလက်မှတ် မရှိတော့ပါ။'));busy=false;tk=null;tid='';drawTicket();location.replace('#trip');return}}if(!same)drawTicket()}}catch{if(!tk&&me===tid){tk={error:'net'};drawTicket()}}
  busy=false;if(me!==tid)getTicket()};
$('#tbox').onclick=async ev=>{const sv=ev.target.closest('[data-save]');if(sv){savePic(sv.dataset.save);return}if(ev.target.id!=='tcopy')return;try{await navigator.clipboard.writeText(location.href);toast(t('ကူးယူပြီးပါပြီ'))}catch{toast(t('ကူးမရပါ။ စာကို ဖိနှိပ်၍ ကူးပါ'))}};
setInterval(()=>{if(document.hidden)return;if(cur==='ticket'&&tid&&Date.now()>next&&!(tk&&(tk.error==='none'||tk.status==='x')))getTicket()},500);

// ---- တာဝန်ခံ: ခွင့်ပြုထားသော ဖုန်းသာ ----
let staff=load('odcStaff',null),bk=null,slips={},stream=null,ask='';
const sapi=async(type,d={})=>{const a=await api(type,{token:staff.token,...d});if(a.error==='phone'){stopCam();staff=null;save('odcStaff',null);drawStaff();toast(t('ဤဖုန်းကို ခွင့်မပြုတော့ပါ။'));throw 0}if('full'in a&&a.full!==staff.full){staff.full=a.full;save('odcStaff',staff);if(!a.full)slips={}}return a};
const drawStaff=()=>{$('#enr').hidden=!!staff;$('#desk').hidden=!staff;if(!staff)return;$('#who').textContent=staff.who;$('#role').textContent=t(staff.full?'ငွေလက်ခံ + QR စစ်':'QR စစ်ရန်သာ');if(!bk)return;
  if(!bk.list){const c=bk.counts;$('#cnt').innerHTML=`<span>${t('ရောင်းပြီး')} ${num(c.sold)}</span><span>${t('ကားပေါ်တက်ပြီး')} ${num(c.used)}</span>`;$('#stl').innerHTML='';return}
  const sold=bk.list.filter(b=>b.status==='s').flatMap(b=>b.seats),wait=bk.list.filter(b=>b.status==='p');
  $('#cnt').innerHTML=`<span>${t('ရောင်းပြီး')} ${num(sold.length)}</span><span>${t('ငွေစစ်ဆေးဆဲ')} ${num(wait.flatMap(b=>b.seats).length)}</span><span>${t('ကားပေါ်တက်ပြီး')} ${num(sold.filter(s=>s.used).length)}</span>`;
  $('#stl').innerHTML=[...wait,...bk.list.filter(b=>b.status==='s')].map(b=>`<div class="bk ${b.status}"><h3>${list(b.seats.map(s=>s.n))} · ${e(b.name)}</h3><p><a href="tel:${e(b.phone.replace(/[^\d+]/g,''))}">${e(b.phone)}</a> · ${won(b.won)}</p>`+
    (b.status==='p'?(slips[b.id]?`<img src="data:image/jpeg;base64,${slips[b.id]}" alt="${t('ငွေလွှဲ စလစ်')}">`:'')+`<div class="row">${slips[b.id]?'':`<button class="b o" data-a="slip" data-id="${e(b.id)}">${t('စလစ် ကြည့်ရန်')}</button>`}<button class="b gr" data-a="yes" data-id="${e(b.id)}">${t(ask==='yes'+b.id?'သေချာပါသည်၊ လက်ခံမည်':'ငွေဝင်ပြီး၊ လက်ခံမည်')}</button><button class="b o" data-a="no" data-id="${e(b.id)}">${t(ask==='no'+b.id?'သေချာပါသည်၊ ပယ်ချမည်':'ပယ်ချမည်')}</button></div>`
    :`<div class="row">${b.seats.map(s=>s.used?`<span>${t('ခုံ')} ${num(noOf(s.n))} – ${t('ကားပေါ်တက်ပြီး')} ${time(s.used)}</span>`:`<button class="b o" data-a="board" data-id="${e(b.id)}" data-s="${s.n}">${ask==='board'+b.id+s.n?t('သေချာပါသည်'):`${t('ခုံ')} ${num(noOf(s.n))} ${t('တက်ပြီး မှတ်မည်')}`}</button>`).join('')}</div>`)+'</div>').join('')||`<p>${t('ဝယ်ယူသူ မရှိသေးပါ။')}</p>`};
const getList=async()=>{if(!staff)return;try{const a=await sapi('list');if(!a.ok)throw 0;bk=a;drawStaff()}catch{if(!bk&&staff)$('#stl').innerHTML=err(NET)}};
$('#enr').addEventListener('submit',async ev=>{ev.preventDefault();const b=$('#enr button');if(b.disabled)return;b.disabled=true;$('#emsg').textContent='';
  try{const a=await api('enroll',{code:$('#ecode').value,name:$('#ename').value.trim()});if(a.ok){staff={token:a.token,who:a.who,full:a.full};save('odcStaff',staff);ev.target.reset();drawStaff();getList()}else $('#emsg').textContent=t(a.error==='full'?'ဖုန်းအရေအတွက် ပြည့်နေပါပြီ။':'အမည်နှင့် ကုဒ်ကို ပြန်စစ်ပါ။')}catch{$('#emsg').textContent=t(NET)}b.disabled=false});
$('#stl').onclick=async ev=>{const b=ev.target.closest('[data-a]');if(!b||b.disabled)return;const{a,id,s}=b.dataset;
  if(a!=='slip'&&ask!==a+id+(s||'')){ask=a+id+(s||'');drawStaff();return}
  b.disabled=true;ask='';try{const r=await sapi(a==='slip'?'slip':a==='board'?'board':'approve',{id,seat:+s,yes:a==='yes'});if(a==='slip'){if(r.ok)slips[id]=r.image;else toast(t(NET));drawStaff()}else{if(r.ok)toast(t('ပြီးပါပြီ'));await getList()}}catch{toast(t(NET));drawStaff()}};
// QR ဖတ်စက် (iPhone / Samsung နှစ်မျိုးလုံး)
const engine=()=>window.jsQR?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='jsqr.js';s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
const read=(src,w,h,max)=>{const k=Math.min(1,max/Math.max(w,h));cv.width=Math.round(w*k);cv.height=Math.round(h*k);cx.drawImage(src,0,0,cv.width,cv.height);const r=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height,{inversionAttempts:'dontInvert'});return r&&r.data};
// ကင်မရာသည် တာဝန်ခံ ပိတ်မှသာ ပိတ်သည်။ ရလဒ်ပြနေစဉ် ဖတ်ခြင်းကို ခဏရပ်ထားသည်
let camRun=0,wait=false,lastText='',lastSeen=0;const stopCam=()=>{camRun++;$('#scan').hidden=false;if(stream)stream.getTracks().forEach(x=>x.stop());stream=null;$('#cam').hidden=true};
let audio;const beep=ok=>{try{navigator.vibrate&&navigator.vibrate(ok?120:[120,80,120,80,240]);const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=ok?1150:240;g.gain.value=.2;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+(ok?.18:.6))}catch{}};
const RES={ok:['အတည်ပြုပြီးပါပြီ','ဤ QR code လက်မှတ် မှန်ကန်ပါသည်။'],used:['အသုံးပြုပြီးသား လက်မှတ်','ဤလက်မှတ်ဖြင့် ကားပေါ်တက်ပြီးသား ဖြစ်ပါသည်။'],unpaid:['ငွေ လက်မခံရသေးပါ','ဤလက်မှတ်ကို အတည်မပြုရသေးပါ။'],trip:['အခြားခရီးစဉ်၏ လက်မှတ်','ဤခရီးစဉ်အတွက် မဟုတ်ပါ။'],fake:['လက်မှတ် မမှန်ကန်ပါ','ဤ QR code သည် ODC မှ ထုတ်ပေးထားခြင်း မဟုတ်ပါ။'],none:['QR မတွေ့ပါ','QR ကို ရှင်းလင်းစွာ ပြန်ရိုက်ပါ။'],net:['မစစ်ရသေးပါ',NET]};
let shownRes=null;
const drawRes=()=>{const r=shownRes,box=$('#res');box.hidden=!r;if(!r)return;const m=RES[r.result]||RES.net;box.className=r.result==='none'||r.result==='net'?'wait':r.result;
  box.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${r.result==='ok'?'M4 13l5 5L20 6':'M6 6l12 12M18 6L6 18'}"/></svg><h2>${t(m[0])}</h2><p>${t(m[1])}</p>${r.seat?`<p class="no">${one(r.seat)}</p>${r.plate?`<p>${t('ကားနံပါတ်')} ${e(r.plate)}</p>`:''}<p>${e(r.name||'')}</p>`:''}${r.at?`<p>${time(r.at)} · ${e(r.by||'')}</p>`:''}<div class="row" style="margin-top:18px"><button class="b y" type="button" id="again">${t('နောက်တစ်စောင် စစ်ရန်')}</button></div>`};
const verify=async text=>{wait=true;lastText=text;shownRes=null;let r;try{r=await sapi('check',{text});if(!r.result)throw 0}catch{if(!staff)return;r={result:'net'};lastText=''}shownRes=r;drawRes();beep(r.result==='ok');$('#res').scrollIntoView({block:'center'});$('#res').focus({preventScroll:true});if(r.result==='ok')getList()};
const startCam=async()=>{shownRes=null;drawRes();stopCam();wait=false;lastText='';const run=camRun;try{audio=audio||new(window.AudioContext||webkitAudioContext)();audio.resume()}catch{}
  try{await engine();const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}});if(cur!=='staff'||!staff||run!==camRun){st.getTracks().forEach(x=>x.stop());return}stream=st;$('#scan').hidden=true;const v=$('#vid');v.srcObject=st;$('#cam').hidden=false;await v.play();$('#cam').scrollIntoView({block:'center'});
    const loop=()=>{if(stream!==st)return;if(wait){setTimeout(loop,200);return}const c=v.readyState>1&&v.videoWidth&&read(v,v.videoWidth,v.videoHeight,800);const now=Date.now();if(c&&c===lastText)lastSeen=now;else if(c)verify(c);else if(now-lastSeen>1500)lastText='';setTimeout(loop,120)};loop()}
  catch{if(run!==camRun)return;stopCam();toast(t('ကင်မရာ မပွင့်ပါ။ Chrome / Safari တွင် ဖွင့်ပြီး ကင်မရာကို ခွင့်ပြုပါ။'))}};
$('#scan').onclick=startCam;$('#camoff').onclick=()=>{stopCam();$('#scan').focus()};$('#res').onclick=ev=>{if(ev.target.id!=='again')return;shownRes=null;drawRes();wait=false;lastSeen=Date.now();(stream?$('#cam'):$('#desk')).scrollIntoView({block:'center'})};
$('#shot').onchange=async ev=>{const f=ev.target.files[0];ev.target.value='';if(!f)return;const u=URL.createObjectURL(f),i=new Image();i.src=u;let c='';try{await engine();await i.decode();c=read(i,i.naturalWidth,i.naturalHeight,1400)||read(i,i.naturalWidth,i.naturalHeight,700)}catch{}URL.revokeObjectURL(u);if(c)verify(c);else{wait=true;shownRes={result:'none'};drawRes();$('#res').scrollIntoView({block:'center'})}};

// ---- စာမျက်နှာ ပြောင်းခြင်း / ဘာသာစကား ----
const enter=()=>{if(cur!=='staff')stopCam();if(cur==='trip'){drawTrip();getSeats();checkMine()}if(cur==='contact'){$('#tgo').hidden=!load('odcSale',false);getSeats()}if(cur==='staff'){drawStaff();getList()}
  if(cur==='ticket'){const id=location.hash.slice(8);if(id!==tid){tid=id;tk=null;drawTicket()}getTicket()}};
window.busDraw=()=>{drawTrip();if(cur==='ticket')drawTicket();drawStaff();drawRes();drawEye()};
addEventListener('hashchange',enter);setInterval(()=>{if(document.hidden)return;if(cur==='trip'||cur==='contact')getSeats();if(cur==='trip'&&Date.now()-checked>(TEST?4000:60000))checkMine();if(cur==='staff'&&!ask)getList()},TEST?5000:30000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(cur==='ticket')getTicket();if(stream&&stream.getTracks().some(x=>x.readyState==='ended'))startCam()});
enter();

// ---- ဝင်ကြည့်သူ အရေအတွက် (မျက်လုံးပုံ): အရေအတွက်သာ၊ မည်သူဟု မမှတ်ပါ။ တစ်ယောက်ကို မိနစ် ၃၀ လျှင် တစ်ကြိမ် ရေတွက်သည် ----
const fmt=n=>num(Number(n).toLocaleString('en-US'));
const drawEye=()=>{const v=load('odcEye',null);if(!v)return;$('#eyeall').textContent=fmt(v.total);$('#eyeday').textContent=v.today?`${t('ယနေ့')} ${fmt(v.today)}`:''};
const visit=async()=>{const old=load('odcSeenAt',0),fresh=Date.now()-old>1800000;if(fresh)save('odcSeenAt',Date.now());
  if(TEST){const v=load('odcEye',{total:0,today:0});if(fresh){v.total++;v.today++}save('odcEye',v);drawEye();return}
  try{const a=await api('visit',{fresh});if(!a.ok)throw 0;save('odcEye',{total:a.total,today:a.today});drawEye()}catch{if(fresh)save('odcSeenAt',old)}};
drawEye();visit();
}
