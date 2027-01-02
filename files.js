// ဂုဏ်ပြုလွှာများ (#honors) နှင့် ငွေစာရင်း ရှင်းတမ်းများ (#accounts, #s<id>)။ စာရင်းများကို records.js တွင် ထားသည်
{
const mo=m=>lang==='my'?M[m-1]:lang==='ko'?m+'월':ME[m-1];
const ym=s=>{const[y,m]=s.split('-').map(Number);return lang==='ko'?`${y}년 ${m}월`:lang==='my'?my(y)+' '+M[m-1]:ME[m-1]+' '+y};
const day=d=>{const[,m,n]=d.split('-').map(Number);return lang==='my'?M[m-1]+' '+my(n):lang==='ko'?`${m}월 ${n}일`:n+' '+ME[m-1].slice(0,3)};
const chip=(on,a,v,l,n)=>`<button type="button" ${a}="${v}" aria-pressed="${on}">${l}${n===undefined?'':` <small>${num(n)}</small>`}</button>`;
const by=(L,f)=>{const o=new Map();for(const x of L){const k=f(x);o.has(k)?o.get(k).push(x):o.set(k,[x])}return o};
// ဂုဏ်ပြုလွှာများ
const G=['NUG နှင့် ဝန်ကြီးဌာနများ','CRPH – CDM Supporting Team','အခြား အဖွဲ့အစည်းများ'];
let hy=HONORS[0][0].slice(0,4),hg='all',hl=[];
const honors=()=>{const f=HONORS.filter(h=>hg==='all'||h[2]==hg),ys=[...new Set(HONORS.map(h=>h[0].slice(0,4)))];
  hl=f.filter(h=>h[0].startsWith(hy)).map(h=>({src:`img/h/${h[1]}.webp`,alt:t(G[h[2]])+' – '+date(h[0]),cap:`<time datetime="${h[0]}">${date(h[0])}</time><b>${t(G[h[2]])}</b>`,h}));
  $('#hy').innerHTML=ys.map(y=>chip(y===hy,'data-hy',y,num(y),f.filter(h=>h[0].startsWith(y)).length)).join('');
  $('#hg').innerHTML=chip(hg==='all','data-hg','all',t('အားလုံး'))+G.map((g,i)=>chip(hg==i,'data-hg',i,t(g))).join('');
  let i=0;$('#hl').innerHTML=hl.length?[...by(hl,p=>+p.h[0].slice(5,7))].map(([m,L])=>`<section class="mo"><h3>${mo(m)}</h3><div class="th hc">${L.map(p=>`<button type="button" data-h="${i++}"><img src="img/h/${p.h[1]}t.webp" alt="${p.alt}" loading="lazy">${day(p.h[0])}</button>`).join('')}</div></section>`).join(''):`<p style="padding-top:26px">${t('ဤနှစ်တွင် မရှိပါ။')}</p>`};
$('#honors').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.h)view(hl,+d.h);else if(d.hy||d.hg){if(d.hy)hy=d.hy;else hg=d.hg;honors();$(d.hy?`[data-hy="${hy}"]`:`[data-hg="${hg}"]`).focus({preventScroll:true})}});
// ငွေစာရင်းများ
const K={odc:'ODC လစဉ် ထည့်ဝင်ငွေ',don:'အလှူရှင် စာရင်း',giv:'ပေးပို့လှူဒါန်းငွေ',bud:'ရငွေ သုံးငွေ ရှင်းတမ်း',evt:'ပွဲနှင့် PVC ရှင်းတမ်း',let:'ပေးပို့ကြောင်း ထုတ်ပြန်ချက်'};
const N={cdm1:'CDM ဝန်ထမ်းများအတွက် ပထမဆုံး ဂုဏ်ပြုငွေ ထုတ်ပြန်ချက်',inf21:'၂၀၂၁ ဖေဖော်ဝါရီမှ ဇူလိုင်အထိ ရရှိငွေနှင့် ပေးပို့ငွေ',org21:'၂၀၂၁ ဇွန်မှ အောက်တိုဘာအထိ အဖွဲ့အစည်းများသို့ လှူဒါန်းငွေ',cdm:'CDM ဝန်ထမ်းများအတွက် ဂုဏ်ပြုငွေ (၂၀၂၁ ဖေဖော်ဝါရီ – ၂၀၂၂ မေ)',pdf:'NUG ၏ ထောက်ပံ့ငွေ ပေးပို့သော အဖွဲ့များ (၂၀၂၁ ဒီဇင်ဘာ – ၂၀၂၂ ဇွန်)',y2021:'၂၀၂၁ နှစ်ချုပ် ရငွေနှင့် ပေးပို့ငွေ',odc21:'၂၀၂၁ ODC နှစ်ချုပ် ရှင်းတမ်း',y2223:'၂၀၂၂ နှင့် ၂၀၂၃ နှစ်ချုပ် ရှင်းတမ်း',m2023:'၂၀၂၃ လစဉ် ရှင်းတမ်း (၁၂ လ)',th24:'မြန်မာသင်္ကြန် ၂၀၂၄ ရှင်းတမ်း',th25:'စာနာသင်္ကြန် ၂၀၂၅ ရှင်းတမ်း',th26:'မြန်မာသင်္ကြန် ၂၀၂၆ ရှင်းတမ်း',sn25:'နှင်းတောင် ရန်ပုံငွေခရီး ၂၀၂၅ ရှင်းတမ်း',sn26:'နှင်းတောင် ရန်ပုံငွေခရီး ၂၀၂၆ ရှင်းတမ်း',sokcho:'နွေရာသီ ရန်ပုံငွေခရီး ၂၀၂၅ ရှင်းတမ်း',mar25:'ဒေါ်အောင်ဆန်းစုကြည် ၈၀ ပြည့် မွေးနေ့ပွဲ ကုန်ကျငွေ',pvc1:'PVC ပထမပရောဂျက် ရှင်းတမ်း',pvc2:'PVC ဒုတိယပရောဂျက် ရှင်းတမ်း',let:'ODC ထောက်ပံ့ငွေ ပေးပို့ကြောင်း ထုတ်ပြန်ချက်'};
const isM=a=>/^\d{4}-\d\d$/.test(a.t),per=a=>isM(a)?a.t:a.d.slice(0,7),name=a=>isM(a)?ym(a.t)+' – '+t(K[a.k]):t(N[a.t]);
const won=n=>'₩'+(lang==='my'?my(n.toLocaleString('en-US')):n.toLocaleString('en-US'));
const AS=[...REPORTS].sort((a,b)=>per(b).localeCompare(per(a))||Object.keys(K).indexOf(a.k)-Object.keys(K).indexOf(b.k)||b.d.localeCompare(a.d));
let ay2=per(AS[0]).slice(0,4),ak='all',open=null;
const pages=n=>lang==='en'?`${n} ${n>1?'pages':'page'}`:lang==='ko'?n+'쪽':'စာမျက်နှာ '+my(n);
const accounts=()=>{const f=AS.filter(a=>ak==='all'||a.k===ak),ys=[...new Set(AS.map(a=>per(a).slice(0,4)))],L=f.filter(a=>per(a).startsWith(ay2));
  $('#ay').innerHTML=ys.map(y=>chip(y===ay2,'data-y',y,num(y),f.filter(a=>per(a).startsWith(y)).length)).join('');
  $('#ak').innerHTML=chip(ak==='all','data-k','all',t('အားလုံး'))+Object.keys(K).map(k=>chip(ak===k,'data-k',k,t(K[k]))).join('');
  $('#al').innerHTML=L.length?[...by(L,a=>+per(a).slice(5))].map(([m,X])=>`<section class="mo"><h3>${mo(m)}</h3><div class="ac">${X.map(a=>`<a href="#s${a.id}"><b>${name(a)}</b><span>${a.a?`<i>${won(a.a)}</i>`:''}${pages(a.n)} · ${day(a.d)}</span></a>`).join('')}</div></section>`).join(''):`<p style="padding-top:26px">${t('ဤနှစ်တွင် မရှိပါ။')}</p>`};
$('#accounts').addEventListener('click',e=>{const d=(e.target.closest('button')||{dataset:{}}).dataset;
  if(d.y||d.k){if(d.y)ay2=d.y;else ak=d.k;accounts();$(d.y?`#ay [data-y="${ay2}"]`:`#ak [data-k="${ak}"]`).focus({preventScroll:true})}});
const detail=a=>{open=a;const src=i=>`img/s/${a.id}-${i+1}.webp`;
  $('#sp').innerHTML=`<a class="back" href="#accounts">← ${t('ငွေစာရင်းများသို့ ပြန်ထွက်ရန်')}</a><h1>${name(a)}</h1><p class="sm">${a.a?`<b>${won(a.a)}</b>`:''}<span>${t('တင်ခဲ့သည့်ရက်')} – ${date(a.d)}</span><span>${pages(a.n)}</span></p>
<div class="pg">${Array.from({length:a.n},(_,i)=>`<button type="button" data-p="${i}" aria-label="${pages(i+1)}"><img src="${src(i)}" alt="${name(a)} – ${num(i+1)}" loading="lazy"><span>${num(i+1)} / ${num(a.n)}</span></button>`).join('')}</div>
<div class="row" style="margin-top:30px"><a class="b o" href="#accounts">← ${t('ငွေစာရင်းများသို့ ပြန်ထွက်ရန်')}</a></div>`};
$('#sp').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)view(Array.from({length:open.n},(_,i)=>({src:`img/s/${open.id}-${i+1}.webp`,alt:name(open)+' – '+num(i+1),cap:`<b>${name(open)}</b>`})),+b.dataset.p)});
window.filesOpen=id=>{const a=REPORTS.find(x=>'s'+x.id===id);if(a)detail(a);return !!a};
window.filesDraw=()=>{honors();accounts();if(open)detail(open)};
filesDraw();if(/^#s\d{6}/.test(location.hash))show(true);
}
