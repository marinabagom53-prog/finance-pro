const KEY='financePro.v1';
const blank=()=>({tx:[],bills:[],loans:[],opening:0,budget:0,goal:0,saved:0,dark:false,hide:false,lastBackup:'',
 exp:['বাজার','বাসা','পরিবার','বাইক','বন্ধু','অন্যান্য'],inc:['Salary','অন্য আয়']});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>Number.isFinite(+v)?Math.round(+v*100)/100:0;
const str=(v,n=60)=>String(v??'').slice(0,n);
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s);
const iso=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today=()=>iso(new Date());
// stored and restored data both pass through here
function clean(o){
 const d=blank();if(!o||!Array.isArray(o.tx))throw Error('bad data');
 d.tx=o.tx.filter(t=>t&&isDate(t.date)&&num(t.amount)>0).map(t=>({id:uid(),type:t.type=='in'?'in':'out',amount:num(t.amount),cat:str(t.cat,30),date:t.date,note:str(t.note)}));
 d.bills=(o.bills||[]).filter(b=>b&&isDate(b.date)&&num(b.amount)>0).map(b=>({id:uid(),name:str(b.name,40),amount:num(b.amount),date:b.date,day:Number(b.day)||+b.date.slice(8),monthly:!!b.monthly}));
 d.loans=(o.loans||[]).filter(l=>l&&num(l.amount)>0).map(l=>({id:uid(),name:str(l.name,40),amount:num(l.amount),dir:l.dir=='get'?'get':'owe'}));
 for(const k of ['opening','budget','goal','saved'])d[k]=num(o[k]);
 for(const k of ['exp','inc'])if(Array.isArray(o[k])&&o[k].length)d[k]=[...new Set(o[k].map(c=>str(c,30)).filter(Boolean))];
 d.dark=!!o.dark;d.hide=!!o.hide;d.lastBackup=str(o.lastBackup,10);return d;
}
let D=blank(),broken=false;
try{const raw=localStorage.getItem(KEY);if(raw)D=clean(JSON.parse(raw))}
catch(e){broken=true}
function save(){
 if(broken){toast('পুরোনো ডাটা পড়া যায়নি, তাই সেভ বন্ধ। Settings থেকে Backup ফিরিয়ে আনুন');return false}
 try{localStorage.setItem(KEY,JSON.stringify(D));return true}catch(e){toast('সেভ হয়নি! এখনই Backup নিন');return false}
}
let page='home',month=today().slice(0,7),filter='all',q='',form={type:'out',id:null};

const tk=n=>(n<0?'−':'')+'৳'+Math.abs(n).toLocaleString('en-IN',{maximumFractionDigits:2});
const money=n=>D.hide?'৳ ••••':tk(n);
const day=s=>new Date(s+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const shift=(m,k)=>{const [y,mo]=m.split('-').map(Number);return iso(new Date(y,mo-1+k,1)).slice(0,7)};
const mName=(m,o={month:'long',year:'numeric'})=>new Date(m+'-01T00:00').toLocaleDateString('en-GB',o);
const sum=a=>Math.round(a.reduce((s,t)=>s+t.amount,0)*100)/100;
const inMonth=m=>D.tx.filter(t=>t.date.startsWith(m));
function stats(m){const l=inMonth(m),inc=sum(l.filter(t=>t.type=='in')),exp=sum(l.filter(t=>t.type=='out'));return {l,inc,exp,net:num(inc-exp)}}
const balance=(upto='9999')=>num(D.opening+D.tx.filter(t=>t.date.slice(0,7)<=upto).reduce((s,t)=>s+(t.type=='in'?t.amount:-t.amount),0));

const head=(t,back)=>`<header>${back?'<button class="round" data-go="home" aria-label="Back">←</button>':''}<span>${t}</span></header>`;
const monthBar=()=>`<div class="month"><button class="round" data-month="-1" aria-label="আগের মাস">‹</button>${mName(month)}<button class="round" data-month="1" aria-label="পরের মাস">›</button></div>`;
const empty=s=>`<div class="empty">${s}</div>`;
const sorted=l=>[...l].sort((a,b)=>b.date.localeCompare(a.date));
const row=t=>`<button class="tx" data-edit="${t.id}"><span>${esc(t.cat)}<small>${day(t.date)}${t.note?' • '+esc(t.note):''}</small></span><b class="${t.type}">${t.type=='in'?'+':'−'}${money(t.amount)}</b></button>`;
const field=(l,name,attrs)=>`<label>${l}<input class="f" name="${name}" ${attrs}></label>`;
const amountAttr='type="number" inputmode="decimal" min="0.01" step="0.01" required';

function budgetCard(){
 if(!D.budget)return `<div class="card"><h3>মাসিক বাজেট <button class="link" data-set="budget">সেট করুন</button></h3><small>বাজেট দিলে এখানে খরচের হিসাব দেখাবে।</small></div>`;
 const e=stats(month).exp,p=e/D.budget*100,left=num(D.budget-e),now=new Date();
 const days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate()+1;
 return `<div class="card"><h3>মাসিক বাজেট <button class="link" data-set="budget">বদলান</button></h3>
 <svg viewBox="0 0 220 122" style="max-width:220px;margin:auto"><path d="M20 108A90 90 0 01200 108" fill="none" stroke="var(--soft)" stroke-width="18" stroke-linecap="round"/>${p>0?`<path d="M20 108A90 90 0 01200 108" fill="none" stroke="${p>100?'var(--out)':'var(--acc)'}" stroke-width="18" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.min(p,100)} 100"/>`:''}<text x="110" y="92" text-anchor="middle" style="font-size:28px;font-weight:800;fill:var(--text)">${Math.round(p)}%</text><text x="110" y="112" text-anchor="middle">${money(D.budget)} এর মধ্যে</text></svg>
 <div class="two"><span>${left>=0?'বাকি '+money(left):'বেশি খরচ '+money(-left)}</span><span>${left>0&&month==today().slice(0,7)?'দিনে '+money(Math.floor(left/days))+' ('+days+' দিন)':''}</span></div></div>`;
}
const billRow=b=>`<div class="tx"><span>${esc(b.name)}<small class="${b.date<today()?'out':''}">${day(b.date)}${b.monthly?' • প্রতি মাসে':''}${b.date<today()?' • সময় পার':''}</small></span><b>${money(b.amount)}</b><button class="chip" data-pay="${b.id}">Paid</button><button class="link out" data-del="bills:${b.id}" aria-label="মুছুন">✕</button></div>`;
const bills=()=>[...D.bills].sort((a,b)=>a.date.localeCompare(b.date));

function months6(){return [5,4,3,2,1,0].map(k=>{const m=shift(month,-k);return {m,...stats(m)}})}
function trend(){
 const d=months6(),max=Math.max(...d.flatMap(x=>[x.inc,x.exp]),1);
 return `<svg viewBox="0 0 340 170">${d.map((x,i)=>{const px=8+i*56;return [[x.inc,0,'var(--in)','আয়'],[x.exp,22,'var(--out)','খরচ']].map(([v,o,c,n])=>`<rect x="${px+o}" y="${145-v/max*130}" width="18" height="${v/max*130}" rx="4" fill="${c}" data-tip="${mName(x.m)} ${n}: ${money(v)}"/>`).join('')+`<text x="${px+20}" y="162" text-anchor="middle">${mName(x.m,{month:'short'})}</text>`}).join('')}</svg><div class="two" style="justify-content:center;gap:18px"><span class="in">● আয়</span><span class="out">● খরচ</span></div>`;
}
const COLORS=['#0b8a49','#52c27d','#d8a93f','#4a86c5','#e0705f','#9a8fc4','#3bb3b0','#b87a4b'];
function donut(){
 const s=stats(month),g={};s.l.filter(t=>t.type=='out').forEach(t=>g[t.cat]=(g[t.cat]||0)+t.amount);
 const l=Object.entries(g).sort((a,b)=>b[1]-a[1]);if(!l.length)return empty('এই মাসে কোনো খরচ নেই');
 let at=0;
 return `<svg viewBox="0 0 160 160" style="max-width:180px;margin:0 auto 10px">${l.map(([n,v],i)=>{const p=v/s.exp*100,c=`<circle cx="80" cy="80" r="62" fill="none" stroke="${COLORS[i%8]}" stroke-width="20" pathLength="100" stroke-dasharray="${p} ${100-p}" stroke-dashoffset="${-at}" transform="rotate(-90 80 80)"/>`;at+=p;return c}).join('')}<text x="80" y="84" text-anchor="middle" style="font-size:15px;font-weight:800;fill:var(--text)">${money(s.exp)}</text></svg>
 ${l.map(([n,v],i)=>`<div class="two"><span><span style="color:${COLORS[i%8]}">●</span> ${esc(n)}</span><span>${money(num(v))} · ${(v/s.exp*100).toFixed(1)}%</span></div>`).join('')}`;
}
function savingsChart(){
 const d=months6(),max=Math.max(...d.map(x=>Math.abs(x.net)),1);
 return d.map(x=>`<div class="two"><span style="width:34px">${mName(x.m,{month:'short'})}</span><div class="t" style="flex:1;align-self:center"><i style="width:${Math.abs(x.net)/max*100}%;${x.net<0?'background:var(--out)':''}"></i></div><span style="min-width:80px;text-align:right" class="${x.net<0?'out':''}">${money(x.net)}</span></div>`).join('');
}
function results(){
 const l=sorted(inMonth(month)).filter(t=>(filter=='all'||t.type==filter)&&(t.cat+' '+t.note).toLowerCase().includes(q.toLowerCase()));
 return l.map(row).join('')||empty('কোনো লেনদেন নেই');
}

const V={
home(){
 const s=stats(month),last=stats(shift(month,-1));
 const due=D.lastBackup?(Date.now()-new Date(D.lastBackup))/864e5>7:D.tx.length>0;
 return `<header><span>Finance Pro</span><button class="round" data-act="dark" aria-label="Dark mode">${D.dark?'☀️':'🌙'}</button></header>
 ${broken?'<div class="card out">পুরোনো ডাটা পড়া যায়নি। নতুন কিছু সেভ হবে না। Settings থেকে Backup ফিরিয়ে আনুন।</div>':''}
 ${monthBar()}<div class="hero"><button class="eye" data-act="hide">${D.hide?'Show':'Hide'}</button><small>হাতে মোট টাকা (সব সময়ের)</small><strong>${money(balance())}</strong><small>এই মাসের বেতন: ${money(sum(s.l.filter(t=>t.type=='in'&&t.cat=='Salary')))}</small>
 <div class="io"><div>↑ আয়<b>${money(s.inc)}</b></div><div>↓ খরচ<b>${money(s.exp)}</b></div></div></div>
 ${!D.tx.length&&!D.opening?'<div class="card"><h3>শুরু করুন</h3><button class="main" data-set="opening">হাতে এখন কত টাকা আছে, বসান</button></div>':''}
 ${due?'<div class="card"><h3>Backup নেওয়ার সময় হয়েছে <button class="link" data-act="backup">Backup নিন</button></h3></div>':''}
 <div class="act">${[['loans','🤝','ধার-দেনা'],['bills','🧾','বিল'],['goals','🎯','লক্ষ্য'],['last','📅','গত মাস']].map(([g,i,l])=>`<button data-go="${g}"><i>${i}</i>${l}</button>`).join('')}</div>
 ${budgetCard()}
 <div class="card"><h3>সামনের বিল <button class="link" data-go="bills">সব দেখুন</button></h3>${bills().slice(0,3).map(billRow).join('')||empty('কোনো বিল যোগ করা নেই')}</div>
 <div class="card"><h3>সাম্প্রতিক <button class="link" data-go="history">সব দেখুন</button></h3>${sorted(s.l).slice(0,5).map(row).join('')||empty('+ চেপে প্রথম লেনদেন যোগ করুন')}</div>`;
},
history(){
 return `${head('লেনদেন')}${monthBar()}<input class="f" id="q" placeholder="খুঁজুন..." aria-label="খুঁজুন" value="${esc(q)}" style="margin:0 0 10px">
 <div class="chips">${[['all','সব'],['in','আয়'],['out','খরচ']].map(([f,l])=>`<button class="chip ${f==filter?'on':''}" data-filter="${f}">${l}</button>`).join('')}</div><div class="card" id="list">${results()}</div><small>এডিট বা মুছতে লেনদেনে চাপ দিন।</small>`;
},
add(){
 const t=D.tx.find(t=>t.id==form.id),cats=[...(form.type=='in'?D.inc:D.exp)];
 if(t&&t.type==form.type&&!cats.includes(t.cat))cats.push(t.cat);
 const v=form.draft||t||{};
 return `${head(t?'লেনদেন এডিট':'নতুন লেনদেন',true)}<div class="chips">${[['out','খরচ'],['in','আয়']].map(([k,l])=>`<button class="chip ${k==form.type?'on':''}" data-type="${k}">${l}</button>`).join('')}</div>
 <form data-form="tx">${field('টাকার পরিমাণ (৳)','amount',amountAttr+` value="${esc(v.amount||'')}"`)}
 <label>খাত<select class="f" name="cat">${cats.map(c=>`<option ${v.cat==c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
 ${field('তারিখ','date',`type="date" required value="${esc(v.date||today())}"`)}
 ${field('নোট (ঐচ্ছিক)','note',`maxlength="60" value="${esc(v.note||'')}"`)}
 <button class="main">সেভ করুন</button></form>${t?`<button class="danger" data-del="tx:${t.id}">এই লেনদেন মুছুন</button>`:''}`;
},
reports(){
 const s=stats(month);
 return `${head('রিপোর্ট')}${monthBar()}<div class="card"><div class="two"><span class="in">আয় ${money(s.inc)}</span><span class="out">খরচ ${money(s.exp)}</span></div><div class="two"><span>এই মাসে বাঁচল</span><span>${money(s.net)}</span></div></div>
 <div class="card"><h3>৬ মাসের আয় ও খরচ</h3>${trend()}</div><div class="card"><h3>খাতভিত্তিক খরচ</h3>${donut()}</div><div class="card"><h3>মাসিক সঞ্চয়</h3>${savingsChart()}</div>`;
},
last(){
 const m=shift(today().slice(0,7),-1),s=stats(m);
 return `${head('গত মাস',true)}<div class="card"><h3>${mName(m)}</h3>${[['আয়',s.inc],['বেতন',sum(s.l.filter(t=>t.type=='in'&&t.cat=='Salary'))],['খরচ',s.exp],['মাসে বাঁচল',s.net],['মাস শেষে ব্যালেন্স',balance(m)]].map(([l,v])=>`<div class="line"><span>${l}</span><span>${money(v)}</span></div>`).join('')}</div>`;
},
goals(){
 const p=D.goal?D.saved/D.goal*100:0;
 return `${head('বাজেট ও লক্ষ্য',true)}${budgetCard()}<div class="card"><h3>🏆 সঞ্চয়ের লক্ষ্য <button class="link" data-set="goal">লক্ষ্য বদলান</button></h3><div class="t"><i style="width:${Math.max(0,Math.min(p,100))}%"></i></div><div class="two"><span>${money(D.saved)} / ${money(D.goal)}</span><span>${Math.round(p)}%</span></div><button class="chip" data-set="saved" style="margin-top:10px">জমানো টাকা বসান</button></div>`;
},
bills(){
 return `${head('বিল',true)}<div class="card">${bills().map(billRow).join('')||empty('কোনো বিল নেই')}</div>
 <form class="card" data-form="bill"><h3>নতুন বিল</h3>${field('নাম','name','required maxlength="40"')}${field('টাকা','amount',amountAttr)}${field('দেওয়ার তারিখ','date',`type="date" required value="${today()}"`)}<label><input type="checkbox" name="monthly" checked> প্রতি মাসে আসে</label><button class="main">বিল যোগ করুন</button></form>`;
},
loans(){
 const part=(dir,title,c)=>{const l=D.loans.filter(x=>x.dir==dir);return `<div class="card"><h3>${title}<span class="${c}">${money(sum(l))}</span></h3>${l.map(x=>`<div class="tx"><span>${esc(x.name)}</span><b class="${c}">${money(x.amount)}</b><button class="chip" data-del="loans:${x.id}">শোধ</button></div>`).join('')||empty('কিছু নেই')}</div>`};
 return `${head('ধার-দেনা',true)}${part('get','আপনি পাবেন','in')}${part('owe','আপনি দেবেন','out')}
 <form class="card" data-form="loan"><h3>নতুন হিসাব</h3>${field('কার সাথে','name','required maxlength="40"')}${field('টাকা','amount',amountAttr)}<label>ধরন<select class="f" name="dir"><option value="get">আমি পাবো</option><option value="owe">আমি দেবো</option></select></label><button class="main">যোগ করুন</button></form>
 <small>ধার-দেনা শুধু হিসাব রাখে, মূল ব্যালেন্স বদলায় না। টাকা লেনদেন হলে আলাদা করে আয় বা খরচ যোগ করুন।</small>`;
},
settings(){
 const cats=(k,t)=>`<form class="card" data-form="cat" data-kind="${k}"><h3>${t}</h3><div class="chips">${D[k].map((c,i)=>`<button type="button" class="chip" data-cat="${k}:${i}">${esc(c)}${k=='inc'&&c=='Salary'?'':' ✕'}</button>`).join('')}</div>${field('নতুন খাত','name','required maxlength="30"')}<button class="main">খাত যোগ করুন</button></form>`;
 return `${head('সেটিংস')}<div class="card">
 <button class="line" data-set="opening"><span>শুরুর ব্যালেন্স</span><span>${money(D.opening)}</span></button>
 <button class="line" data-act="dark"><span>Dark mode</span><span>${D.dark?'চালু':'বন্ধ'}</span></button>
 <button class="line" data-act="backup"><span>Backup নিন</span><span>${D.lastBackup?day(D.lastBackup):'কখনো না'}</span></button>
 <label class="line" style="margin:0;cursor:pointer"><span>Backup ফিরিয়ে আনুন</span><span>⤒</span><input id="restore" type="file" accept=".json,application/json" hidden></label>
 <button class="line" data-act="csv"><span>CSV ফাইল (Excel-এর জন্য)</span><span>⤓</span></button></div>
 ${cats('exp','খরচের খাত')}${cats('inc','আয়ের খাত')}<button class="danger" data-act="reset">সব ডাটা মুছুন</button>`;
}};

const m=document.getElementById('m');
function render(keep){
 const y=m.scrollTop;
 document.body.classList.toggle('dark',D.dark);
 m.innerHTML=V[page]();m.scrollTop=keep?y:0;
 document.getElementById('n').innerHTML=[['home','⌂','হোম'],['history','⇄','লেনদেন'],['add'],['reports','▥','রিপোর্ট'],['settings','⚙','সেটিংস']].map(([k,i,l])=>k=='add'?'<button class="plus" data-go="add" aria-label="যোগ করুন">+</button>':`<button data-go="${k}" class="${k==page?'on':''}"><span>${i}</span>${l}</button>`).join('');
}
// pages live in history so the Android back button works
function go(p){if(p!=page){page=p;history.pushState({p},'')}render()}
history.replaceState({p:'home'},'');
addEventListener('popstate',e=>{page=e.state?.p||'home';if(page=='add')form={type:'out',id:null};render()});
let timer;
function toast(s){const t=document.getElementById('toast');t.textContent=s;t.style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>t.style.opacity=0,2800)}
async function deliver(name,text,type){
 const file=new File([text],name,{type});
 // iPhone home-screen apps save files most reliably through the share sheet
 if(/iPhone|iPad/.test(navigator.userAgent)&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return true}catch(e){return false}
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return true;
}
async function backup(){
 if(broken){return deliver('finance-damaged-'+today()+'.json',localStorage.getItem(KEY)||'','application/json')}
 const copy={...D,lastBackup:today()};
 if(await deliver('finance-backup-'+today()+'.json',JSON.stringify(copy),'application/json')){D.lastBackup=today();save();render(true)}
}
function csv(){
 const cell=v=>{let s=String(v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 deliver('transactions.csv','﻿'+[['Date','Type','Category','Amount','Note'],...sorted(D.tx).map(t=>[t.date,t.type=='in'?'Income':'Expense',t.cat,t.amount,t.note])].map(r=>r.map(cell).join(',')).join('\n'),'text/csv');
}
function nextMonth(date,d){const x=shift(date.slice(0,7),1),[y,mo]=x.split('-').map(Number);return x+'-'+String(Math.min(d,new Date(y,mo,0).getDate())).padStart(2,'0')}

document.addEventListener('click',e=>{
 const tip=e.target.closest('[data-tip]');if(tip)return toast(tip.dataset.tip);
 const el=e.target.closest('button');if(!el)return;
 const d=el.dataset;
 if(d.go){if(d.go=='add')form={type:'out',id:null};return go(d.go)}
 if(d.edit){const t=D.tx.find(t=>t.id==d.edit);form={type:t.type,id:t.id};return go('add')}
 if(d.type){const f=el.closest('main').querySelector('form');form.draft=Object.fromEntries(new FormData(f));form.type=d.type}
 else if(d.month)month=shift(month,+d.month);
 else if(d.filter)filter=d.filter;
 else if(d.set){
  const label={opening:'অ্যাপ শুরু করার সময় হাতে কত টাকা ছিল?',budget:'মাসিক বাজেট (৳)',goal:'সঞ্চয়ের লক্ষ্য (৳)',saved:'এখন পর্যন্ত কত জমেছে (৳)'}[d.set];
  const v=prompt(label,D[d.set]||'');if(v===null)return;
  const n=Number(v.replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/,/g,'').trim());
  if(!v.trim()||!Number.isFinite(n)||(n<0&&d.set!='opening'))return toast('সঠিক সংখ্যা দিন');
  D[d.set]=num(n);save();
 }else if(d.pay){
  const b=D.bills.find(b=>b.id==d.pay);
  if(!confirm(b.name+' '+tk(b.amount)+' আজকের খরচে যোগ হবে। ঠিক আছে?'))return;
  D.tx.push({id:uid(),type:'out',amount:b.amount,cat:b.name,date:today(),note:'বিল'});
  if(b.monthly)b.date=nextMonth(b.date,b.day);else D.bills=D.bills.filter(x=>x!==b);
  save();
 }else if(d.del){
  const [k,id]=d.del.split(':');
  if(!confirm(k=='loans'?'শোধ হয়েছে? তালিকা থেকে সরে যাবে।':'নিশ্চিত মুছবেন?'))return;
  D[k]=D[k].filter(x=>x.id!=id);save();
  if(k=='tx')return history.back();
 }else if(d.cat){
  const [k,i]=d.cat.split(':');
  if(k=='inc'&&D[k][i]=='Salary')return;
  if(D[k].length<2)return toast('অন্তত একটা খাত রাখতে হবে');
  if(!confirm('"'+D[k][i]+'" খাতটি সরাবেন? পুরোনো লেনদেন থাকবে।'))return;
  D[k].splice(i,1);save();
 }else if(d.act=='dark'){D.dark=!D.dark;save()}
 else if(d.act=='hide'){D.hide=!D.hide;save()}
 else if(d.act=='backup')return backup();
 else if(d.act=='csv')return csv();
 else if(d.act=='reset'){
  if(!confirm('সব ডাটা চিরতরে মুছে যাবে। আগে Backup নিয়েছেন?')||!confirm('শেষবার জিজ্ঞেস করছি: মুছবেন?'))return;
  D=blank();broken=false;save();
 }else return;
 render(true);
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.target,v=Object.fromEntries(new FormData(f)),kind=f.dataset.form;
 if(kind=='cat'){const k=f.dataset.kind,n=v.name.trim();if(!n||D[k].includes(n))return toast('নতুন একটা নাম দিন');D[k].push(n);save();return render(true)}
 const amount=num(v.amount);if(!(amount>0))return toast('সঠিক পরিমাণ দিন');
 if(kind=='tx'){
  const t={id:form.id||uid(),type:form.type,amount,cat:v.cat,date:v.date,note:v.note.trim()};
  const i=D.tx.findIndex(x=>x.id==t.id);if(i<0)D.tx.push(t);else D.tx[i]=t;
  const ok=save();month=t.date.slice(0,7);filter='all';q='';form={type:'out',id:null};
  page='history';history.replaceState({p:page},'');render();if(ok)toast('সেভ হয়েছে ✓');return;
 }
 if(!v.name.trim())return toast('নাম দিন');
 if(kind=='bill')D.bills.push({id:uid(),name:v.name.trim(),amount,date:v.date,day:+v.date.slice(8),monthly:!!v.monthly});
 if(kind=='loan')D.loans.push({id:uid(),name:v.name.trim(),amount,dir:v.dir});
 save();render(true);
});
document.addEventListener('input',e=>{if(e.target.id=='q'){q=e.target.value;document.getElementById('list').innerHTML=results()}});
document.addEventListener('change',async e=>{
 if(e.target.id!='restore'||!e.target.files[0])return;
 try{
  const n=clean(JSON.parse(await e.target.files[0].text()));
  if(!confirm(`Backup-এ ${n.tx.length}টি লেনদেন আছে। এখনকার সব ডাটা বদলে যাবে। চালিয়ে যাবেন?`))return;
  D=n;broken=false;if(save())toast('ফিরিয়ে আনা হয়েছে ✓');
 }catch(err){toast('এটা সঠিক Backup ফাইল নয়')}
 render(true);
});
render();
navigator.storage?.persist?.();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
