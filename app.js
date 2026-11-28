const KEY='financePro.v1';
const WALLETS={cash:['নগদ','#14663f'],bkash:['bKash','#b8285f'],nagad:['Nagad','#b85312'],bank:['ব্যাংক','#2a5489']};
const wk=k=>Object.hasOwn(WALLETS,k)?k:'cash';
const defaultQuick=()=>[['☕','চা',20,'অন্যান্য'],['🛺','রিকশা',50,'অন্যান্য'],['🛒','বাজার',500,'বাজার']].map(([icon,name,amount,cat])=>({id:uid(),icon,name,amount,cat,wallet:'cash'}));
const blank=()=>({name:'Mehedi Hasan',wopen:{cash:0,bkash:0,nagad:0,bank:0},transfers:[],quick:defaultQuick(),catBudgets:{},pin:null,tx:[],bills:[],loans:[],opening:0,budget:0,goal:0,saved:0,dark:false,hide:false,lastBackup:'',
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
 d.tx=o.tx.filter(t=>t&&isDate(t.date)&&num(t.amount)>0).map(t=>({id:uid(),type:t.type=='in'?'in':'out',amount:num(t.amount),cat:str(t.cat,30),date:t.date,note:str(t.note),wallet:wk(t.wallet)}));
 d.bills=(o.bills||[]).filter(b=>b&&isDate(b.date)&&num(b.amount)>0).map(b=>({id:uid(),name:str(b.name,40),amount:num(b.amount),date:b.date,day:Number(b.day)||+b.date.slice(8),monthly:!!b.monthly,wallet:wk(b.wallet)}));
 d.loans=(o.loans||[]).filter(l=>l&&num(l.amount)>0).map(l=>({id:uid(),name:str(l.name,40),amount:num(l.amount),dir:l.dir=='get'?'get':'owe'}));
 for(const k of ['budget','goal','saved'])d[k]=num(o[k]);
 // version 1 had one opening balance: it becomes cash
 for(const k in WALLETS)d.wopen[k]=num(o.wopen?o.wopen[k]:k=='cash'?o.opening:0);
 d.transfers=(o.transfers||[]).filter(t=>t&&isDate(t.date)&&num(t.amount)>0&&wk(t.from)!=wk(t.to)).map(t=>({id:uid(),from:wk(t.from),to:wk(t.to),amount:num(t.amount),date:t.date}));
 if(Array.isArray(o.quick))d.quick=o.quick.filter(x=>x&&num(x.amount)>0).map(x=>({id:uid(),icon:str(x.icon,8),name:str(x.name,20),amount:num(x.amount),cat:str(x.cat,30),wallet:wk(x.wallet)}));
 d.catBudgets=Object.fromEntries(Object.entries(o.catBudgets||{}).map(([k,v])=>[str(k,30),num(v)]).filter(e=>e[1]>0));
 if(typeof o.name=='string'&&o.name.trim())d.name=str(o.name.trim(),30);
 if(o.pin&&typeof o.pin.hash=='string'&&typeof o.pin.salt=='string')d.pin={hash:o.pin.hash,salt:o.pin.salt};
 for(const k of ['exp','inc'])if(Array.isArray(o[k])&&o[k].length)d[k]=[...new Set(o[k].map(c=>str(c,30)).filter(Boolean))];
 d.dark=!!o.dark;d.hide=!!o.hide;d.lastBackup=str(o.lastBackup,10);return d;
}
let D=blank(),broken=false;
try{const raw=localStorage.getItem(KEY);if(raw){const o=JSON.parse(raw);D=clean(o);if(!o.wopen&&!localStorage.getItem(KEY+'.before-v2'))try{localStorage.setItem(KEY+'.before-v2',raw)}catch(e){}}}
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
const opening=()=>num(Object.values(D.wopen).reduce((a,b)=>a+b,0));
const balance=(upto='9999')=>num(opening()+D.tx.filter(t=>t.date.slice(0,7)<=upto).reduce((s,t)=>s+(t.type=='in'?t.amount:-t.amount),0));
const walletBal=k=>num(D.wopen[k]+D.tx.filter(t=>t.wallet==k).reduce((s,t)=>s+(t.type=='in'?t.amount:-t.amount),0)+D.transfers.reduce((s,t)=>s+(t.to==k?t.amount:0)-(t.from==k?t.amount:0),0));
const walletSelect=(name,label,sel)=>`<label>${label}<select class="f" name="${name}">${Object.entries(WALLETS).map(([k,[n]])=>`<option value="${k}" ${k==sel?'selected':''}>${n}</option>`).join('')}</select></label>`;
const catSpent=c=>sum(stats(month).l.filter(t=>t.type=='out'&&t.cat==c));

const head=(t,back)=>`<header>${back?'<button class="round" data-go="home" aria-label="Back">←</button>':''}<span>${t}</span></header>`;
const monthBar=()=>`<div class="month"><button class="round" data-month="-1" aria-label="আগের মাস">‹</button>${mName(month)}<button class="round" data-month="1" aria-label="পরের মাস">›</button></div>`;
const empty=s=>`<div class="empty">${s}</div>`;
const sorted=l=>[...l].sort((a,b)=>b.date.localeCompare(a.date));
const row=t=>`<button class="tx" data-edit="${t.id}"><span>${esc(t.note||t.cat)}<small>${t.date==today()?'আজ':day(t.date)} • ${WALLETS[t.wallet][0]}${t.note?' • '+esc(t.cat):''}</small></span><b class="${t.type}">${t.type=='in'?'+':'−'}${money(t.amount)}</b></button>`;
const field=(l,name,attrs)=>`<label>${l}<input class="f" name="${name}" ${attrs}></label>`;
const amountAttr='type="number" inputmode="decimal" min="0.01" step="0.01" required';

function budgetCard(){
 const more='<button class="link" data-go="catbudget" style="width:100%;margin-top:8px">খাতভিত্তিক বাজেট →</button>';
 if(!D.budget)return `<div class="card bud"><h3>মাসিক বাজেট <button class="link" data-set="budget">সেট করুন</button></h3><small>বাজেট দিলে এখানে খরচের হিসাব দেখাবে।</small>${more}</div>`;
 const e=stats(month).exp,p=e/D.budget*100,left=num(D.budget-e),now=new Date();
 const days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate()+1;
 return `<div class="card bud"><h3>মাসিক বাজেট <span><span class="tag ${p>=80?'warn':''}">${p>100?'⚠ বাজেট পার':p>=80?'⚠ সীমার কাছে':'✓ ঠিক আছে'}</span> <button class="link" data-set="budget">বদলান</button></span></h3>
 <div class="bm"><svg viewBox="0 0 100 100"><defs><linearGradient id="gr"><stop stop-color="#e9cb7c"/><stop offset="1" stop-color="#e08a3c"/></linearGradient></defs><circle cx="50" cy="50" r="41" fill="none" stroke="var(--soft)" stroke-width="11"/>${p>0?`<circle cx="50" cy="50" r="41" fill="none" stroke="${p>100?'var(--out)':'url(#gr)'}" stroke-width="11" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.min(p,100)} 100" transform="rotate(-90 50 50)"/>`:''}<text x="50" y="53" text-anchor="middle" style="font-size:21px;font-weight:800;fill:var(--text)">${Math.round(p)}%</text><text x="50" y="67" text-anchor="middle" style="font-size:9px">খরচ হয়েছে</text></svg>
 <div class="bi"><small>${left>=0?'বাকি আছে':'বেশি খরচ'}</small><big>${money(Math.abs(left))}</big><div class="two"><span><small>বাজেট</small>${money(D.budget)}</span><span><small>খরচ</small>${money(e)}</span></div></div></div>
 ${left>0&&month==today().slice(0,7)?`<div class="daily"><span>💡 দিনে খরচ করতে পারেন</span><b>${money(Math.floor(left/days))}</b></div>`:''}${more}</div>`;
}
const billRow=b=>`<div class="tx"><span>${esc(b.name)}<small class="${b.date<today()?'out':''}">${day(b.date)}${b.monthly?' • প্রতি মাসে':''}${b.date<today()?' • সময় পার':''}</small></span><b>${money(b.amount)}</b><button class="chip" data-pay="${b.id}">Paid</button><button class="link out" data-del="bills:${b.id}" aria-label="মুছুন">✕</button></div>`;
const bills=()=>[...D.bills].sort((a,b)=>a.date.localeCompare(b.date));
function tips(){
 const now=today().slice(0,7),cur=stats(now),prev=stats(shift(now,-1)),out=[];
 const by=l=>l.filter(t=>t.type=='out').reduce((g,t)=>g.set(t.cat,num((g.get(t.cat)||0)+t.amount)),new Map());
 const a=by(cur.l),b=by(prev.l),add=(level,icon,title,sub)=>out.push({level,icon,title,sub});
 if(D.budget&&cur.exp>=D.budget*.8)add(2,'⚠️',cur.exp>D.budget?'মাসের বাজেট পার হয়েছে':'মাসের বাজেট প্রায় শেষ',`খরচ ${money(cur.exp)} / ${money(D.budget)}`);
 for(const [c,limit] of Object.entries(D.catBudgets)){const v=a.get(c)||0;if(v>=limit*.9)add(2,'⚠️',`${esc(c)}: ${v>limit?'সীমা পার':'সীমার কাছে'}`,`খরচ ${money(v)} / ${money(limit)}`)}
 const soon=iso(new Date(Date.now()+5*864e5));
 bills().filter(x=>x.date<=soon).forEach(x=>add(2,'🧾',`${esc(x.name)}: ${x.date<today()?'সময় পার':day(x.date)}`,money(x.amount)));
 for(const [c,v] of a){const old=b.get(c);if(old&&v>old*1.1)add(1,'📈',`${esc(c)}: খরচ ${Math.round((v/old-1)*100)}% বেশি`,`গত পুরো মাস ${money(old)}, এ মাসে ${money(v)}`)}
 if(prev.exp&&cur.exp<prev.exp)add(0,'🎉','এ পর্যন্ত গত মাসের চেয়ে কম খরচ',`গত পুরো মাস ${money(prev.exp)}, এ মাসে ${money(cur.exp)}`);
 if(D.goal)add(0,'🎯',`সঞ্চয়ের লক্ষ্য ${Math.round(D.saved/D.goal*100)}%`,`আর ${money(Math.max(0,num(D.goal-D.saved)))} বাকি`);
 return out.sort((x,y)=>y.level-x.level);
}
function clockText(){
 const n=new Date(),h=n.getHours();
 return {time:String(h%12||12)+':'+String(n.getMinutes()).padStart(2,'0'),ap:h<12?'AM':'PM',date:n.toLocaleDateString('bn-BD',{weekday:'short',day:'numeric'}),
 hello:h>=5&&h<12?'শুভ সকাল':h>=12&&h<16?'শুভ দুপুর':h>=16&&h<18?'শুভ বিকাল':h>=18&&h<20?'শুভ সন্ধ্যা':'শুভ রাত্রি',hr:(h%12)*30+n.getMinutes()/2,min:n.getMinutes()*6};
}
function tick(){
 const c=clockText();
 for(const k of ['time','ap','date','hello']){const el=document.getElementById('c-'+k);if(el&&el.textContent!=c[k])el.textContent=c[k]}
 document.getElementById('c-hr')?.setAttribute('transform',`rotate(${c.hr} 20 20)`);
 document.getElementById('c-min')?.setAttribute('transform',`rotate(${c.min} 20 20)`);
}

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
 const s=stats(month),c=clockText(),warn=tips().filter(t=>t.level==2).length;
 const due=D.lastBackup?(Date.now()-new Date(D.lastBackup))/864e5>7:D.tx.length>0;
 const initials=D.name.split(/\s+/).map(w=>[...w][0]).slice(0,2).join('');
 return `<div class="top"><div class="who"><i class="av">${esc(initials)}</i><span><small id="c-hello">${c.hello}</small>${esc(D.name)}</span><button class="rb" data-go="tips" aria-label="পরামর্শ">🔔${warn?`<em>${warn}</em>`:''}</button><button class="rb" data-act="dark" aria-label="Dark mode">${D.dark?'☀️':'🌙'}</button></div>
 <div class="when"><div class="mo"><button data-month="-1" aria-label="আগের মাস">‹</button><span>${mName(month,{month:'short'})} <em>${month.slice(0,4)}</em></span><button data-month="1" aria-label="পরের মাস">›</button></div>
 <div class="clk"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="none" stroke="#e6c577" stroke-width="2"/>${Array.from({length:12},(_,k)=>`<path d="M20 4.5v3" stroke="#e6c577" stroke-width="1.5" transform="rotate(${k*30} 20 20)"/>`).join('')}<path id="c-hr" d="M20 20V12" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" transform="rotate(${c.hr} 20 20)"/><path id="c-min" d="M20 20V7.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" transform="rotate(${c.min} 20 20)"/><circle cx="20" cy="20" r="2" fill="#e6c577"/></svg>
 <div><b id="c-time">${c.time}</b> <em id="c-ap">${c.ap}</em><small id="c-date">${c.date}</small></div></div></div>
 <div class="hero"><button class="eye" data-act="hide">${D.hide?'Show':'Hide'}</button><small>হাতে মোট টাকা</small><strong>${money(balance())}</strong><small>এই মাসের বেতন ${money(sum(s.l.filter(t=>t.type=='in'&&t.cat=='Salary')))}</small>
 <div class="io"><div><u class="up">↑</u><span><small>আয়</small><b>${money(s.inc)}</b></span></div><div><u class="dn">↓</u><span><small>খরচ</small><b>${money(s.exp)}</b></span></div></div></div></div>
 ${broken?'<div class="card out">পুরোনো ডাটা পড়া যায়নি। নতুন কিছু সেভ হবে না। Settings থেকে Backup ফিরিয়ে আনুন।</div>':''}
 ${!D.tx.length&&!opening()?'<div class="card"><h3>শুরু করুন</h3><button class="main" data-go="wallets">কোথায় কত টাকা আছে, বসান</button></div>':''}
 ${due?'<div class="card"><h3>Backup নেওয়ার সময় হয়েছে <button class="link" data-act="backup">Backup নিন</button></h3></div>':''}
 <div class="todayx"><span>📆 আজকের খরচ</span><b>${money(sum(D.tx.filter(t=>t.type=='out'&&t.date==today())))}</b></div>
 <div class="sh">⚡ এক চাপে খরচ</div><div class="quad">${D.quick.slice(0,3).map(x=>`<button data-quick="${x.id}"><i>${esc(x.icon)}</i><small>${esc(x.name)}</small><b>${tk(x.amount)}</b></button>`).join('')}<button data-go="quick"><i>＋</i><small>অন্য</small><b>নিজে</b></button></div>
 <div class="act">${[['loans','🤝','ধার-দেনা'],['bills','🧾','বিল'],['goals','🎯','লক্ষ্য'],['last','📅','গত মাস']].map(([g,i,l])=>`<button data-go="${g}"><i>${i}</i>${l}</button>`).join('')}</div>
 ${budgetCard()}
 <div class="sh">👛 ওয়ালেট <button class="link" data-go="wallets">বিস্তারিত</button></div><div class="quad">${Object.entries(WALLETS).map(([k,[n,col]])=>`<button class="wal" style="background:${col}" data-go="wallets"><small>${n}</small><b>${money(walletBal(k))}</b></button>`).join('')}</div>
 <div class="sh">🕘 সাম্প্রতিক <button class="link" data-go="history">সব দেখুন</button></div><div class="card">${sorted(s.l).slice(0,5).map(row).join('')||empty('+ চেপে প্রথম লেনদেন যোগ করুন')}</div>`;
},
quick(){
 return `${head('এক চাপে খরচ',true)}<div class="card">${D.quick.map(x=>`<div class="tx"><span>${esc(x.icon)} ${esc(x.name)}<small>${tk(x.amount)} • ${esc(x.cat)} • ${WALLETS[x.wallet][0]}</small></span><button class="chip on" data-quick="${x.id}">যোগ</button><button class="link out" data-del="quick:${x.id}" aria-label="মুছুন">✕</button></div>`).join('')||empty('কোনো বোতাম নেই')}</div>
 <form class="card" data-form="quick"><h3>নিজের বোতাম বানান</h3><small style="margin-bottom:10px">প্রথম ৩টা বোতাম ড্যাশবোর্ডে দেখায়।</small>${field('ইমোজি','icon','maxlength="4" placeholder="🍌"')}${field('নাম','name','required maxlength="20"')}${field('টাকা','amount',amountAttr)}<label>খাত<select class="f" name="cat">${D.exp.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>${walletSelect('wallet','কোন ওয়ালেট থেকে','cash')}<button class="main">বোতাম যোগ করুন</button></form>`;
},
wallets(){
 return `${head('ওয়ালেট',true)}<div class="card"><h3>মোট <span>${money(balance())}</span></h3>${Object.entries(WALLETS).map(([k,[n,col]])=>`<div class="tx"><span><span style="color:${col}">●</span> ${n}<small>শুরুতে ছিল ${money(D.wopen[k])}</small></span><b class="${walletBal(k)<0?'out':''}">${money(walletBal(k))}</b><button class="chip" data-wopen="${k}">শুরুর টাকা</button></div>`).join('')}</div>
 <form class="card" data-form="transfer"><h3>⇄ টাকা সরান</h3>${walletSelect('from','কোথা থেকে','bank')}${walletSelect('to','কোথায়','cash')}${field('টাকা','amount',amountAttr)}<button class="main">সরান</button><small>টাকা সরালে আয় বা খরচ ধরা হয় না। চার্জ লাগলে আলাদা খরচ লিখুন।</small></form>
 ${D.transfers.length?`<div class="card"><h3>সরানোর হিসাব</h3>${sorted(D.transfers).slice(0,20).map(t=>`<div class="tx"><span>${WALLETS[t.from][0]} → ${WALLETS[t.to][0]}<small>${day(t.date)}</small></span><b>${money(t.amount)}</b><button class="link out" data-del="transfers:${t.id}" aria-label="মুছুন">✕</button></div>`).join('')}</div>`:''}`;
},
tips(){
 const l=tips(),col=['#c9a24c','#e08a3c','#d6493d'];
 return `${head('স্মার্ট পরামর্শ',true)}${l.map(t=>`<div class="card" style="border-left:5px solid ${col[t.level]}"><b>${t.icon} ${t.title}</b><small>${t.sub}</small></div>`).join('')||`<div class="card">${empty('কিছু দিন হিসাব লিখলে এখানে পরামর্শ আসবে')}</div>`}`;
},
catbudget(){
 const cats=[...new Set([...D.exp,...Object.keys(D.catBudgets)])];
 return `${head('খাতভিত্তিক বাজেট',true)}${monthBar()}${cats.map((c,i)=>{const v=catSpent(c),limit=D.catBudgets[c],p=limit?v/limit*100:0;return `<div class="card"><h3>${esc(c)}<button class="link" data-limit="${i}">${limit?'সীমা বদলান':'সীমা দিন'}</button></h3>${limit?`<div class="t"><i style="width:${Math.min(p,100)}%;background:${p>=90?'var(--out)':p>=75?'#c9a24c':'var(--in)'}"></i></div><div class="two"><span>খরচ ${money(v)} (${Math.round(p)}%)</span><span>সীমা ${money(limit)}</span></div>`:`<small>খরচ ${money(v)}</small>`}</div>`}).join('')}<small>সীমা তুলে দিতে 0 লিখুন।</small>`;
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
 ${walletSelect('wallet',form.type=='in'?'কোথায় এলো':'কোথা থেকে দিলেন',v.wallet||'cash')}${field('নোট (ঐচ্ছিক)','note',`maxlength="60" value="${esc(v.note||'')}"`)}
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
 <form class="card" data-form="bill"><h3>নতুন বিল</h3>${field('নাম','name','required maxlength="40"')}${field('টাকা','amount',amountAttr)}${field('দেওয়ার তারিখ','date',`type="date" required value="${today()}"`)}${walletSelect('wallet','কোন ওয়ালেট থেকে দেবেন','cash')}<label><input type="checkbox" name="monthly" checked> প্রতি মাসে আসে</label><button class="main">বিল যোগ করুন</button></form>`;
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
 <button class="line" data-act="name"><span>আপনার নাম</span><span>${esc(D.name)}</span></button>
 <button class="line" data-go="wallets"><span>ওয়ালেট ও শুরুর ব্যালেন্স</span><span>${money(opening())}</span></button>
 <button class="line" data-act="pin"><span>PIN লক</span><span>${D.pin?'চালু':'বন্ধ'}</span></button>
 <button class="line" data-go="quick"><span>এক চাপে খরচের বোতাম</span><span>${D.quick.length}টি</span></button>
 <button class="line" data-go="catbudget"><span>খাতভিত্তিক বাজেট</span><span>›</span></button>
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
 m.innerHTML=locked?'':V[page]();m.className=page;m.scrollTop=keep?y:0;
 document.getElementById('app').style.display=locked?'none':'';drawLock();
 document.getElementById('n').innerHTML=[['home','⌂','হোম'],['history','⇄','লেনদেন'],['add'],['reports','▥','রিপোর্ট'],['settings','⚙','সেটিংস']].map(([k,i,l])=>k=='add'?'<button class="plus" data-go="add" aria-label="যোগ করুন">+</button>':`<button data-go="${k}" class="${k==page?'on':''}"><span>${i}</span>${l}</button>`).join('');
}
// pages live in history so the Android back button works
function go(p){if(p!=page){page=p;history.pushState({p},'')}render()}
history.replaceState({p:'home'},'');
addEventListener('popstate',e=>{page=e.state?.p||'home';if(page=='add')form={type:'out',id:null};render()});
let timer;
function toast(s,undo){
 const t=document.getElementById('toast');t.textContent=s;
 if(undo){const b=document.createElement('button');b.textContent='ফেরত নিন';b.dataset.undo=undo;t.append(b)}
 t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),undo?5000:2800);
}
// PIN lock: hides the screen only, stored data is not encrypted
let locked=!!D.pin,entry='',fails=0,wait=0;
async function digest(pin,salt){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pin));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function drawLock(){
 const el=document.getElementById('lock');el.hidden=!locked;if(!locked)return;
 el.innerHTML=`<div class="lt">🔒 Finance Pro<small>আপনার PIN দিন</small></div><div class="dots">${[0,1,2,3].map(i=>`<i class="${i<entry.length?'on':''}"></i>`).join('')}</div><div class="pad">${['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k=>k?`<button data-key="${k}">${k}</button>`:'<span></span>').join('')}</div><button class="link" data-act="forgot">PIN ভুলে গেছি</button>`;
}
async function press(k){
 if(Date.now()<wait)return toast('একটু অপেক্ষা করে আবার দিন');
 if(k=='⌫')entry=entry.slice(0,-1);else if(entry.length<4)entry+=k;
 drawLock();if(entry.length<4)return;
 const tried=entry;entry='';
 if(await digest(tried,D.pin.salt)==D.pin.hash){locked=false;fails=0;return render()}
 if(++fails>=5){fails=0;wait=Date.now()+30000;toast('৫ বার ভুল। ৩০ সেকেন্ড অপেক্ষা করুন')}else toast('PIN ভুল');
 drawLock();
}
async function setPin(){
 if(D.pin){if(!confirm('PIN লক বন্ধ করবেন?'))return;D.pin=null;save();return render(true)}
 if(!window.crypto?.subtle)return toast('এই ব্রাউজারে PIN চালু করা যাচ্ছে না');
 const a=prompt('৪ সংখ্যার নতুন PIN দিন');if(a===null)return;
 if(!/^\d{4}$/.test(a))return toast('ইংরেজি ৪টা সংখ্যা দিন');
 if(prompt('PIN আবার দিন')!==a)return toast('দুইবারের PIN মেলেনি');
 const salt=uid();D.pin={salt,hash:await digest(a,salt)};if(save())toast('PIN চালু হয়েছে');render(true);
}
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)hiddenAt=Date.now();
 else if(D.pin&&hiddenAt&&Date.now()-hiddenAt>30000){locked=true;entry='';render()}
 else if(!locked&&page=='home')render(true);
});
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
 const copy={...D,pin:null,lastBackup:today()};
 if(await deliver('finance-backup-'+today()+'.json',JSON.stringify(copy),'application/json')){D.lastBackup=today();save();render(true)}
}
function csv(){
 const cell=v=>{let s=String(v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 deliver('transactions.csv','﻿'+[['Date','Type','Category','Amount','Note','Wallet'],...sorted(D.tx).map(t=>[t.date,t.type=='in'?'Income':'Expense',t.cat,t.amount,t.note,WALLETS[t.wallet][0]]),...sorted(D.transfers).map(t=>[t.date,'Transfer','',t.amount,'',WALLETS[t.from][0]+' > '+WALLETS[t.to][0]])].map(r=>r.map(cell).join(',')).join('\n'),'text/csv');
}
function nextMonth(date,d){const x=shift(date.slice(0,7),1),[y,mo]=x.split('-').map(Number);return x+'-'+String(Math.min(d,new Date(y,mo,0).getDate())).padStart(2,'0')}

document.addEventListener('click',e=>{
 const tip=e.target.closest('[data-tip]');if(tip)return toast(tip.dataset.tip);
 const el=e.target.closest('button');if(!el)return;
 const d=el.dataset;
 if(d.key)return press(d.key);
 if(d.act=='forgot'){
  if(confirm('PIN ছাড়া ঢুকতে হলে এই ফোনের সব হিসাব মুছতে হবে। মুছবেন?')&&confirm('Backup ফাইল না থাকলে হিসাব আর ফেরত পাবেন না। নিশ্চিত?')){D=blank();broken=false;locked=false;save();render()}
  return;
 }
 if(locked)return;
 if(d.act=='pin')return setPin();
 if(d.undo){D.tx=D.tx.filter(t=>t.id!=d.undo);save();document.getElementById('toast').classList.remove('show');return render(true)}
 if(d.quick){
  const x=D.quick.find(x=>x.id==d.quick),t={id:uid(),type:'out',amount:x.amount,cat:x.cat,date:today(),note:x.name,wallet:x.wallet};
  D.tx.push(t);if(!save())return render(true);
  month=t.date.slice(0,7);render(true);return toast(`✓ ${x.name} ${money(x.amount)} যোগ হয়েছে`,t.id);
 }
 if(d.go){if(d.go=='add')form={type:'out',id:null};return go(d.go)}
 if(d.edit){const t=D.tx.find(t=>t.id==d.edit);form={type:t.type,id:t.id};return go('add')}
 if(d.type){const f=el.closest('main').querySelector('form');form.draft=Object.fromEntries(new FormData(f));form.type=d.type}
 else if(d.month)month=shift(month,+d.month);
 else if(d.filter)filter=d.filter;
 else if(d.set){
  const label={budget:'মাসিক বাজেট (৳)',goal:'সঞ্চয়ের লক্ষ্য (৳)',saved:'এখন পর্যন্ত কত জমেছে (৳)'}[d.set];
  const v=prompt(label,D[d.set]||'');if(v===null)return;
  const n=Number(v.replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/,/g,'').trim());
  if(!v.trim()||!Number.isFinite(n)||n<0)return toast('সঠিক সংখ্যা দিন');
  D[d.set]=num(n);save();
 }else if(d.wopen||d.limit){
  const c=d.limit?[...new Set([...D.exp,...Object.keys(D.catBudgets)])][+d.limit]:null;
  const v=prompt(c?c+': মাসিক সীমা (৳)':WALLETS[d.wopen][0]+': হিসাব শুরুর সময় কত ছিল?',(c?D.catBudgets[c]:D.wopen[d.wopen])||'');if(v===null)return;
  const n=Number(v.replace(/[০-৯]/g,x=>'০১২৩৪৫৬৭৮৯'.indexOf(x)).replace(/,/g,'').trim());
  if(!v.trim()||!Number.isFinite(n)||(c&&n<0))return toast('সঠিক সংখ্যা দিন');
  if(!c)D.wopen[d.wopen]=num(n);else{const o=new Map(Object.entries(D.catBudgets));n>0?o.set(c,num(n)):o.delete(c);D.catBudgets=Object.fromEntries(o)}
  save();
 }else if(d.act=='name'){
  const v=prompt('আপনার নাম',D.name);if(v===null||!v.trim())return;D.name=str(v.trim(),30);save();
 }else if(d.pay){
  const b=D.bills.find(b=>b.id==d.pay);
  if(!confirm(b.name+' '+tk(b.amount)+' আজকের খরচে যোগ হবে। ঠিক আছে?'))return;
  D.tx.push({id:uid(),type:'out',amount:b.amount,cat:b.name,date:today(),note:'বিল',wallet:b.wallet});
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
  if(k=='exp')delete D.catBudgets[D[k][i]];D[k].splice(i,1);save();
 }else if(d.act=='dark'){D.dark=!D.dark;save()}
 else if(d.act=='hide'){D.hide=!D.hide;save()}
 else if(d.act=='backup')return backup();
 else if(d.act=='csv')return csv();
 else if(d.act=='reset'){
  if(!confirm('সব ডাটা চিরতরে মুছে যাবে। আগে Backup নিয়েছেন?')||!confirm('শেষবার জিজ্ঞেস করছি: মুছবেন?'))return;
  const pin=D.pin;D=blank();D.pin=pin;broken=false;save();
 }else return;
 render(true);
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.target,v=Object.fromEntries(new FormData(f)),kind=f.dataset.form;
 if(kind=='cat'){const k=f.dataset.kind,n=v.name.trim();if(!n||D[k].includes(n))return toast('নতুন একটা নাম দিন');D[k].push(n);save();return render(true)}
 const amount=num(v.amount);if(!(amount>0))return toast('সঠিক পরিমাণ দিন');
 if(kind=='tx'){
  const t={id:form.id||uid(),type:form.type,amount,cat:v.cat,date:v.date,note:v.note.trim(),wallet:wk(v.wallet)};
  const i=D.tx.findIndex(x=>x.id==t.id);if(i<0)D.tx.push(t);else D.tx[i]=t;
  const ok=save();month=t.date.slice(0,7);filter='all';q='';form={type:'out',id:null};
  page='history';history.replaceState({p:page},'');render();if(ok)toast('সেভ হয়েছে ✓');return;
 }
 if(kind=='transfer'){
  if(v.from==v.to)return toast('দুটো আলাদা ওয়ালেট বাছুন');
  D.transfers.push({id:uid(),from:wk(v.from),to:wk(v.to),amount,date:today()});if(save())toast('সরানো হয়েছে ✓');return render(true);
 }
 if(!v.name.trim())return toast('নাম দিন');
 if(kind=='quick')D.quick.push({id:uid(),icon:v.icon.trim()||'💸',name:v.name.trim(),amount,cat:v.cat,wallet:wk(v.wallet)});
 if(kind=='bill')D.bills.push({id:uid(),name:v.name.trim(),amount,date:v.date,day:+v.date.slice(8),monthly:!!v.monthly,wallet:wk(v.wallet)});
 if(kind=='loan')D.loans.push({id:uid(),name:v.name.trim(),amount,dir:v.dir});
 save();render(true);
});
document.addEventListener('input',e=>{if(e.target.id=='q'){q=e.target.value;document.getElementById('list').innerHTML=results()}});
document.addEventListener('change',async e=>{
 if(e.target.id!='restore'||!e.target.files[0])return;
 try{
  const n=clean(JSON.parse(await e.target.files[0].text()));
  if(!confirm(`Backup-এ ${n.tx.length}টি লেনদেন আছে। এখনকার সব ডাটা বদলে যাবে। চালিয়ে যাবেন?`))return;
  n.pin=D.pin;D=n;broken=false;if(save())toast('ফিরিয়ে আনা হয়েছে ✓');
 }catch(err){toast('এটা সঠিক Backup ফাইল নয়')}
 render(true);
});
render();
setInterval(tick,1000);
navigator.storage?.persist?.();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
