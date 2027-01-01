// ODC ကျေးဇူးတင်လွှာ: Sheet တွင် "ဂုဏ်ပြုလွှာ ပို့ပြီး" အမှန်ခြစ်ပြီးမှ လှူရှင်က အမှတ်စဉ် + ဖုန်းနံပါတ်ဖြင့် ယူနိုင်သည်
{
const e=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),W=1600,H=1130;
let got=null,url='',busy=false;
const say=m=>$('#kmsg').textContent=m?t(m):'';
const pick=s=>{const i=new Image();i.src=s;return i.decode().then(()=>i,()=>null)};
const paint=async me=>{
  const pvc=me.purpose==='PVC',fm=getComputedStyle(document.body).fontFamily;
  const title=t('ကျေးဇူးတင်လွှာ'),body=t(pvc?'People’s Victory Challenge (PVC) သို့ လှူဒါန်းပေးခဲ့သည့်အတွက် အထူး ကျေးဇူးတင်ရှိပါသည်။':'One Day Challenge (ODC) သို့ လှူဒါန်းပေးခဲ့သည့်အတွက် အထူး ကျေးဇူးတင်ရှိပါသည်။'),end=t('သင်၏ ပါဝင်ကူညီမှုသည် မြန်မာပြည်သူများအတွက် ခွန်အားဖြစ်ပါသည်။'),dl=t('ရက်စွဲ'),rl=t('အမှတ်စဉ်');
  try{await Promise.race([Promise.all([400,600,700,800].map(k=>document.fonts.load(`${k} 40px ${fm}`,[title,body,end,dl,rl,me.name,me.date,me.ref,'ODC Korea odckorea.org'].join(' ')))),new Promise(r=>setTimeout(r,4000))])}catch{}
  const[logo,seal]=await Promise.all([pick(pvc?'img/pvc-logo.png':'img/logo.png'),pick('img/emblem-w.png')]);
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  const font=(w,p)=>g.font=`${w} ${p}px ${fm}`;
  // စာကြောင်းရှည်လျှင် ခွဲပြီး၊ နာမည်ရှည်လျှင် စာလုံးသေးသည်
  const text=(s,y,w,p,col,max=1,wide=1240)=>{g.fillStyle=col;font(w,p);while(max===1&&p>34&&g.measureText(s).width>wide)font(w,p-=4);
    const L=[''],parts=window.Intl&&Intl.Segmenter?[...new Intl.Segmenter(lang,{granularity:'word'}).segment(s)].map(z=>z.segment):s.split(/(?= )/);
    for(const z of parts){const l=L[L.length-1];if(l&&L.length<max&&g.measureText(l+z).width>wide)L.push(z.trim());else L[L.length-1]=l+z}
    L.forEach((l,i)=>g.fillText(l,W/2,y+i*p*1.65,wide));return y+L.length*p*1.65};
  g.fillStyle='#0a2c44';g.fillRect(0,0,W,H);g.fillStyle='#fffdf4';g.fillRect(26,26,W-52,H-52);g.strokeStyle='#f2c230';g.lineWidth=6;g.strokeRect(50,50,W-100,H-100);
  for(const[x,y,a,b]of[[26,26,1,1],[W-26,26,-1,1],[26,H-26,1,-1],[W-26,H-26,-1,-1]]){g.fillStyle='#b00020';g.beginPath();g.moveTo(x,y);g.lineTo(x+a*120,y);g.lineTo(x,y+b*120);g.fill()}
  if(logo){const h=pvc?190:130,w=h*logo.naturalWidth/logo.naturalHeight;g.drawImage(logo,(W-w)/2,pvc?84:106,w,h)}
  text(title,344,800,76,'#b00020');text(me.name,490,800,84,'#0a2c44');
  g.fillStyle='#f2c230';g.fillRect(W/2-330,566,660,5);
  const y=text(body,656,600,38,'#0a2c44');text(end,y+14,600,34,'#0a2c44');
  if(seal){g.fillStyle='#b00020';g.beginPath();g.arc(W/2,930,92,0,7);g.fill();g.drawImage(seal,W/2-84,846,168,168)}
  text('ODC Korea · odckorea.org',1052,700,26,'#0a2c44');
  const side=(a,b,x)=>{g.fillStyle='#4a6070';font(600,25);g.fillText(a,x,912);g.fillStyle='#0a2c44';font(700,32);g.fillText(b,x,962)};side(dl,me.date,390);side(rl,me.ref,W-390);
  return c.toDataURL('image/png')};
const draw=async()=>{const me=got,box=$('#kbox');if(!me){box.innerHTML='';return}
  if(!me.ready){url='';box.innerHTML=`<div class="st"><h2 style="font-size:26px">${t('စစ်ဆေးနေဆဲ ဖြစ်ပါသည်')}</h2><p>${t('ငွေဝင်ကြောင်း စစ်ဆေးပြီးပါက ဤနေရာတွင် ကျေးဇူးတင်လွှာကို ယူနိုင်ပါမည်။ နောက်မှ ထပ်ကြည့်ပါ။')}</p></div>`;return}
  const l=lang,u=await paint(me);if(got!==me||l!==lang)return;url=u;
  box.innerHTML=`<img src="${u}" width="${W}" height="${H}" alt="${t('ကျေးဇူးတင်လွှာ')} – ${e(me.name)}"><div class="row"><button class="b" type="button" id="ksave">${t('ကျေးဇူးတင်လွှာ ဒေါင်းရန်')}</button></div><small>${t('ခလုတ် မရပါက ပုံကို ဖိထားပြီး သိမ်းပါ။')}</small>`};
$('#kform').addEventListener('submit',async ev=>{ev.preventDefault();if(busy)return;
  const ref=$('#kref').value.trim().replace(/[^\d]/g,'').replace(/^(\d{6})(\d{3,})$/,'$1-$2'),phone=$('#kphone').value.trim();
  if(!/^\d{6}-\d{3,}$/.test(ref)){say('အမှတ်စဉ် မှန်အောင် ဖြည့်ပါ။');$('#kref').focus();return}
  if(phone.replace(/\D/g,'').length<7){say('ဖုန်းနံပါတ် မှန်အောင် ဖြည့်ပါ။');$('#kphone').focus();return}
  say('');busy=true;const b=$('#kgo');b.disabled=true;got=null;draw();
  const c=new AbortController(),tm=setTimeout(()=>c.abort(),60000);
  try{const a=await(await fetch(SHEET_URL,{method:'POST',signal:c.signal,body:JSON.stringify({type:'thanks',ref,phone})})).json();
    if(a.ok){got={...a,ref};await draw();$('#kbox').scrollIntoView({block:'start',behavior:'smooth'})}
    else say(a.error==='none'?'မတွေ့ပါ။ အမှတ်စဉ်နှင့် SS ပို့စဉ်က ဖြည့်ခဲ့သော ဖုန်းနံပါတ်ကို ပြန်စစ်ပါ။':a.error==='many'?'အကြိမ်များစွာ မှားထားပါသည်။ တစ်နာရီခန့် စောင့်ပြီးမှ ထပ်ကြိုးစားပါ။':'မချိတ်ဆက်နိုင်ပါ။ အင်တာနက်ကို စစ်ပြီး ထပ်ကြိုးစားပါ။')}
  catch{say('မချိတ်ဆက်နိုင်ပါ။ အင်တာနက်ကို စစ်ပြီး ထပ်ကြိုးစားပါ။')}
  finally{clearTimeout(tm);busy=false;b.disabled=false}});
$('#kbox').onclick=async ev=>{if(ev.target.id!=='ksave'||!url)return;
  const f=new File([Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))],`ODC-thank-you-${got.ref}.png`,{type:'image/png'});
  const ios=/iPhone|iPad/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  if(ios&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}
  const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast(t('ပုံကို သိမ်းနေပါသည်'))};
// SS ပို့ပြီးချိန် ခလုတ်မှ လာလျှင် အမှတ်စဉ်ကို ဖြည့်ပေးသည်
$('#rthx').onclick=()=>{$('#kref').value=$('#rref').textContent};
window.thanksDraw=()=>{say('');draw()};
}
