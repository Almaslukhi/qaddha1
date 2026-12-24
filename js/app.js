(()=>{'use strict';
const NAME='قدّها',E=QE,PTS=E.LEVELS;
const COLORS=[['بنفسجي','#6b2cff','#ffffff'],['أصفر','#ffcb05','#1a0b45'],['وردي','#ff5fae','#1a0b45'],['فيروزي','#12d0c0','#1a0b45'],['أخضر','#0b7a3b','#ffffff'],['برتقالي','#ff8a1f','#1a0b45']];
const HELP={two:'جوابين',call:'اتصال',pit:'الحفرة'};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const txt=c=>(COLORS.find(x=>x[1]===c)||COLORS[0])[2];
const ico={undo:'M9 4L3 9.500 9 15v-3.600h5.500a3.800 3.800 0 0 1 0 7.600H8v2.400h6.500a6.200 6.200 0 0 0 0-12.400H9z',edit:'M4 16.500V20h3.500L18 9.500 14.500 6zM20.700 6.800a1 1 0 0 0 0-1.400l-2.100-2.100a1 1 0 0 0-1.400 0L15.600 4.900l3.500 3.500z',on:'M3 9v6h4l5 5V4L7 9zM14.500 8v8a4.500 4.500 0 0 0 0-8zM14.500 3.500v2.200a6.500 6.500 0 0 1 0 12.600v2.200a8.700 8.700 0 0 0 0-17z',off:'M3 9v6h4l5 5V4L7 9zM21.500 9.400L20 8l-2.300 2.300L15.400 8 14 9.400l2.300 2.300L14 14l1.400 1.400 2.300-2.300L20 15.400l1.500-1.400-2.300-2.300z',full:'M4 4h6v2.400H6.400V10H4zM14 4h6v6h-2.400V6.400H14zM4 14h2.400v3.600H10V20H4zM17.600 14H20v6h-6v-2.400h3.600z',menu:'M3 5h18v2.600H3zM3 10.700h18v2.600H3zM3 16.400h18V19H3z',pause:'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z',play:'M7 3.500v17l13-8.500z'};
const svg=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ico[n]}"/></svg>`;
const K='qaddha.';
const store={get(k){try{return JSON.parse(localStorage.getItem(K+k))}catch(e){return null}},set(k,v){try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){toastOnce('الحفظ التلقائي ما يشتغل على هالمتصفح')}},del(k){try{localStorage.removeItem(K+k)}catch(e){}}};

let S=null,undo=[],H=E.cleanHist(store.get('hist')),screen='home',notice='',busy=false,pop=-1,picks=[[],[]],flt={s:'',t:''},media={},timer=0,lastT=0,drawT=0,drawing=false;
const prefs=Object.assign({mute:false,teams:[{name:'',color:COLORS[0][1]},{name:'',color:COLORS[1][1]}]},store.get('prefs'));
if(!Array.isArray(prefs.teams)||prefs.teams.length!==2||!prefs.teams.every(t=>t&&COLORS.some(c=>c[1]===t.color)))prefs.teams=[{name:'',color:COLORS[0][1]},{name:'',color:COLORS[1][1]}];
Sound.muted=!!prefs.mute;
const teamName=i=>(prefs.teams[i].name||'').trim()||['الفريق الأول','الفريق الثاني'][i];
const cat=i=>QB.bank[S.cats[i]],curQ=()=>S.cur&&E.find(QB.bank,S.cats[S.cur.c],S.cur.p,S.cur.q);

/* ---------- حفظ ---------- */
function save(){if(S)store.set('save',{...S,undo});store.set('hist',H)}
function saveTime(){if(S&&S.cur)store.set('time',{id:S.id,q:S.cur.q,ans:S.cur.ans,left:S.cur.left})}
function savedGame(){let raw=null;try{raw=localStorage.getItem(K+'save')}catch(e){}if(!raw)return null;let o=null;try{o=JSON.parse(raw)}catch(e){}
 const g=E.restore(o);if(!g){store.del('save');store.del('time');notice='كان فيه لعبة محفوظة من نسخة قديمة وما تنفع مع اللوحة الجديدة. ابدؤوا لعبة جديدة.';return null}
 return g.phase==='win'?null:g}

/* ---------- تحميل الفئات والصور ---------- */
const loads={};
function loadCat(id){if(QB.bank[id])return Promise.resolve();const m=QB.index.find(c=>c.id===id);if(!m)return Promise.reject(Error('cat '+id));
 return loads[id]||(loads[id]=new Promise((ok,no)=>{const s=document.createElement('script');s.src='data/cat/'+m.file;s.onload=()=>QB.bank[id]?ok():no(Error(id));s.onerror=()=>{delete loads[id];s.remove();no(Error(id))};document.head.append(s)}))}
function preload(q){const u=q&&(q.img||q.video||q.audio);if(!u)return Promise.resolve(true);if(media[u])return media[u].p;const m=media[u]={url:u};
 if(q.img){m.el=new Image();m.p=new Promise(r=>{m.el.onload=()=>r(true);m.el.onerror=()=>{delete media[u];r(false)};m.el.src=u})}
 else if(location.protocol==='file:')m.p=Promise.resolve(true);
 else m.p=fetch(u).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{m.url=URL.createObjectURL(b);return true}).catch(()=>{delete media[u];return false});
 return m.p}
const preloadGame=()=>Promise.all(S.cells.filter(x=>!x.done).map(x=>preload(E.find(QB.bank,S.cats[x.c],x.p,x.q))));

/* ---------- أدوات عامة ---------- */
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('in');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('in'),3200)}
const said=new Set();function toastOnce(m){if(!said.has(m)){said.add(m);toast(m)}}
function vars(tc){const t=S?S.teams:prefs.teams,[a,b]=t.map(x=>x.color),d=S?S.teams[0].score-S.teams[1].score:0,pos=50+Math.max(-20,Math.min(20,d/120));
 return `--pos:${pos.toFixed(2)};--c1:${a};--c1t:${txt(a)};--c2:${b};--c2t:${txt(b)};--turn:var(--c${tc+1});--turnt:var(--c${tc+1}t);--left:${S&&S.cur?Math.min(1,S.cur.left/S.cur.max):1}`}
const icon=n=>`<svg aria-hidden="true"><use href="#${esc(n)}"/></svg>`;
const tool=(act,i,label,extra='')=>`<button class="tool" data-act="${act}" title="${label}" aria-label="${label}" ${extra}>${svg(i)}<span>${label}</span></button>`;
const tools=game=>`<div class="tools a">${game?tool('undo','undo','تراجع',undo.length?'':'disabled')+tool('edit','edit','تعديل النقاط'):''}</div><div class="tools b">${tool('mute',Sound.muted?'off':'on','الصوت',`aria-pressed="${!Sound.muted}"`)}${tool('full','full','شاشة كاملة')}${tool('menu','menu','القائمة')}</div>`;
const bar=game=>`<div class="bg"><i></i></div><header class="brand"><b>${NAME}</b></header>${tools(game)}`;

/* ---------- الشاشات ---------- */
function home(){const g=savedGame();S=null;
 const side=i=>`<section class="team t${i+1} setup"><label for="n${i}">اسم ${i?'الفريق الثاني':'الفريق الأول'}</label><input id="n${i}" data-name="${i}" maxlength="16" autocomplete="off" value="${esc(prefs.teams[i].name)}" placeholder="${['الفريق الأول','الفريق الثاني'][i]}"><div class="cols" role="group" aria-label="لون الفريق">${COLORS.map(c=>`<button data-color="${c[1]}" data-t="${i}" style="background:${c[1]}" aria-label="${c[0]}" aria-pressed="${prefs.teams[i].color===c[1]}" ${prefs.teams[1-i].color===c[1]?'disabled':''}></button>`).join('')}</div></section>`;
 return `<div class="stage v-home" style="${vars(0)}">${bar(false)}${side(0)}${side(1)}<div class="start">${notice?`<p class="notice">${esc(notice)}</p>`:''}${g?`<button class="big" data-act="resume">كمّلوا لعبتكم</button><p class="mini">${esc(g.teams[0].name)} ${g.teams[0].score}، ${esc(g.teams[1].name)} ${g.teams[1].score}. باقي ${g.cells.filter(x=>!x.done).length} سؤال</p>`:''}<button class="big ${g?'alt':''}" data-act="pick">${g?'لعبة جديدة':'اختاروا الفئات'}</button></div></div>`}
function pick(){const all=QB.index,secs=[...new Set(all.map(c=>c.section))],n=picks[0].length+picks[1].length,nx=picks[0].length<=picks[1].length?0:1;
 const list=all.filter(c=>(!flt.s||c.section===flt.s)&&(!flt.t||c.name.includes(flt.t.trim()))&&(QB.trial||E.usable(c.n,false)));
 const card=c=>{const t=picks[0].includes(c.id)?1:picks[1].includes(c.id)?2:0,ok=E.usable(c.n,QB.trial),tot=c.n.reduce((a,b)=>a+b,0),pl=H.games[c.id]||0;
  return `<button class="card ${t?'p'+t:''}" data-cat="${esc(c.id)}" aria-pressed="${!!t}" ${ok?'':'disabled'}>${icon(c.icon)}<b>${esc(c.name)}</b><small>${!ok?`ناقصها ${E.shortage(c.n).toPlay.reduce((a,b)=>a+b,0)} سؤال`:pl?`لعبتوها ${pl===1?'مرة':pl===2?'مرتين':pl+' مرات'}`:'جديدة عليكم'}</small>${tot<150?`<em>${tot} من 150</em>`:''}</button>`};
 return `<div class="stage v-pick" style="${vars(0)}">${bar(false)}<main class="picker"><div class="ptop"><div class="slot s1"><b>${esc(teamName(0))}</b><span>${picks[0].length} من 3</span></div><p>${n<6?`الدور على ${esc(teamName(nx))} يختار فئة`:'الفئات الست جاهزة'}</p><div class="slot s2"><b>${esc(teamName(1))}</b><span>${picks[1].length} من 3</span></div></div>
 <div class="filters"><input id="find" type="search" placeholder="ابحث عن فئة" aria-label="ابحث عن فئة" value="${esc(flt.t)}"><button class="chip" data-sec="" aria-pressed="${!flt.s}">الكل</button>${secs.map(s=>`<button class="chip" data-sec="${esc(s)}" aria-pressed="${flt.s===s}">${esc(s)}</button>`).join('')}</div>
 <div class="cards">${list.map(card).join('')||'<p class="none">ما لقينا فئة بهالاسم. جرّب كلمة ثانية أو اضغط «الكل».</p>'}</div>
 <div class="pbot"><button class="big alt" data-act="home">رجوع</button><button class="big alt" data-act="random">اختر لنا عشوائي</button><button class="big" data-act="start" ${n===6&&!busy?'':'disabled'}>${busy?'نجهّز الأسئلة...':'ابدؤوا اللعب'}</button></div></main></div>`}
function team(i){const t=S.teams[i],c=S.cur,on=S.phase==='board'?S.turn===i:c?!c.tie&&c.ans===i:S.winner===i;
 const hb=k=>{const u=t.help[k],can=k==='pit'?S.phase==='board'&&S.turn===i&&u<2:S.phase==='q'&&!c.tie&&!c.shown&&!c.stolen&&c.owner===i&&!u;
  return `<li><button data-help="${k}" data-t="${i}" class="${u===2?'used':u===1?'armed':''} ${can?'can':''}" ${can?'':'disabled'} aria-label="${HELP[k]}${u===2?'، انستخدمت':u===1?'، مفعّلة':''}">${HELP[k]}</button></li>`};
 return `<section class="team t${i+1} ${on?'on':''} ${pop===i?'pop':''}"><b class="nm">${esc(t.name)}</b><span class="sc ${String(t.score).length>4?'big5':''}" dir="ltr">${t.score}</span><ul class="ll">${Object.keys(HELP).map(hb).join('')}</ul></section>`}
function board(){const side=(ci,t)=>{const l=S.cells.map((x,i)=>({...x,i})).filter(x=>x.c===ci&&x.t===t).sort((a,b)=>t?b.p-a.p:a.p-b.p);
  return `<div class="side ${S.turn===t&&S.phase==='board'?'':'off'}">${l.map(x=>`<button class="cell c${t+1} ${x.done?'done':''}" data-cell="${x.i}" ${x.done?'disabled':''} aria-label="${esc(cat(ci).name)}، ${x.p}، ${esc(S.teams[t].name)}${x.done?'، انلعب':''}">${x.p}</button>`).join('')}</div>`};
 return `<main class="board">${S.cats.map((_,i)=>`<div class="row">${side(i,0)}<div class="cat-h">${icon(cat(i).icon)}<span>${esc(cat(i).name)}</span></div>${side(i,1)}</div>`).join('')}</main>`}
function mediaHtml(q){const u=q.img||q.video||q.audio;if(!u)return'';const src=esc(media[u]?media[u].url:u);
 const m=q.img?`<img src="${src}" alt="صورة السؤال">`:q.video?`<video src="${src}" playsinline autoplay loop controls></video>`:`<audio src="${src}" controls autoplay></audio>`;
 return `<figure class="media">${m}${S.cur.shown&&q.by?`<figcaption dir="auto">${esc(q.by)}، ${esc(q.lic)}</figcaption>`:''}</figure>`}
function question(){const c=S.cur,q=curQ(),n=i=>esc(S.teams[i].name);
 const flags=[c.pit?'<span class="flag">الحفرة شغّالة</span>':'',c.two?'<span class="flag">لهم جوابين</span>':''].join('');
 const turn=c.tie?'سؤال فاصل، أول فريق يجاوب صح يفوز':c.stolen?`انتقل السؤال إلى ${n(c.ans)}`:`الدور على ${n(c.ans)}`;
 const len=q.q.length>75?'long':'';
 return `<main class="q ${q.img||q.video||q.audio?'has-media':''} ${c.shown?'shown':''} ${c.paused?'paused':''}">
 <div class="clock"><span class="t-num" role="timer">${Math.ceil(c.left/1000)}</span>${c.shown?'':`<button class="pz" data-act="pause" aria-label="${c.paused?'كمّل المؤقت':'أوقف المؤقت'}">${svg(c.paused?'play':'pause')}</button>`}</div>
 <div class="q-top"><span>${esc(cat(c.c).name)}</span><span class="q-pts">${c.p}</span><span>${turn}</span>${flags}</div>
 ${mediaHtml(q)}<p class="q-text ${len}">${esc(q.q)}</p>
 <div class="ans">${c.shown?`<b>${esc(q.a)}</b>${q.note?`<span>${esc(q.note)}</span>`:''}`:''}</div>
 <div class="acts">${c.shown?`<button class="w1" data-win="0">جاوب ${n(0)}</button><button class="w2" data-win="1">جاوب ${n(1)}</button><button data-win="-1">ولا أحد</button>`:`<button data-act="reveal">أظهر الإجابة</button>${c.tie||c.stolen?'':`<button class="alt" data-act="pass">ما عرفوا، انقله إلى ${n(1-c.owner)}</button>`}`}</div>
 <div class="foot"><button data-act="swap">بدّل السؤال</button><button data-act="report">السؤال فيه غلط</button></div></main>`}
const tie=()=>`<main class="win"><p class="w-line">${S.teams[0].score} مقابل ${S.teams[1].score}</p><p class="w-name">تعادل!</p><div class="acts"><button data-act="tie">افتحوا السؤال الفاصل</button></div></main>`;
function win(){const w=S.winner,conf=w===null?'':`<div class="conf" aria-hidden="true">${Array.from({length:36},(_,i)=>`<i style="left:${(i*37)%100}%;background:${['#fff',S.teams[1-w].color,'#1a0b45'][i%3]};animation-delay:${(i*83)%1400}ms;animation-duration:${2400+(i*131)%1500}ms"></i>`).join('')}</div>`;
 return `${conf}<main class="win"><p class="w-line">${w===null?'خلصت الأسئلة وأنتم':'الفائز'}</p><p class="w-name">${w===null?'متعادلين':esc(S.teams[w].name)}</p><p class="w-line">${w===1?`${S.teams[1].score} مقابل ${S.teams[0].score}`:`${S.teams[0].score} مقابل ${S.teams[1].score}`}</p><div class="acts"><button data-act="again">نلعب مرة ثانية</button></div></main>`}
function play(){const c=S.cur,v=S.phase,tc=v==='win'?(S.winner??0):c&&!c.tie?c.ans:S.turn;
 return `<div class="stage v-${v} ${c&&c.tie||v==='win'&&S.winner===null?'split':''} ${drawing?'drawing':''}" style="${vars(tc)}">${bar(true)}${team(0)}${team(1)}${v==='board'?board():v==='q'?question():v==='tie'?tie():win()}${drawing?`<button class="draw" data-act="drawn"><small>القرعة طلعت على</small><b>${esc(S.teams[S.turn].name)}</b><small>يبدأ أول</small></button>`:''}</div>`}
/* السؤال الطويل يصغر شوي عشان يبقى كله مع الأزرار داخل الشاشة */
function fit(){const q=$('.q');if(!q)return;q.style.removeProperty('--u');for(let k=.95;k>.55&&q.scrollHeight>q.clientHeight+1;k-=.05)q.style.setProperty('--u',`calc(var(--u0)*${k.toFixed(2)})`)}
let fitT;window.addEventListener('resize',()=>{clearTimeout(fitT);fitT=setTimeout(fit,60)});
function render(focus){const old=$('#app .stage'),clip=$('.media video,.media audio'),live=clip&&!clip.paused,oldPos=old&&old.style.getPropertyValue('--pos');
 $('#app').innerHTML=screen==='home'?home():screen==='pick'?pick():play();
 if(S&&oldPos&&screen==='play'){const st=$('#app .stage'),np=st.style.getPropertyValue('--pos');if(np!==oldPos){st.style.setProperty('--pos',oldPos);st.offsetWidth;st.style.setProperty('--pos',np)}}
 let av=$('.media video,.media audio');if(av){if(clip&&clip.getAttribute('src')===av.getAttribute('src')){av.replaceWith(clip);av=clip;if(live)av.play().catch(()=>{})}av.muted=Sound.muted;av.onerror=()=>av.replaceWith(Object.assign(document.createElement('p'),{className:'none',textContent:'المقطع ما انفتح. اضغطوا «بدّل السؤال».'}))}
 fit();const im=$('.media img');if(im)im.onerror=()=>{im.replaceWith(Object.assign(document.createElement('p'),{className:'none',textContent:'الصورة ما انفتحت. اضغطوا «بدّل السؤال».'}))};
 if(focus){const f=$(focus);if(f)f.focus({preventScroll:true})}pop=-1;clock()}

/* ---------- المؤقت ---------- */
function clock(){clearInterval(timer);timer=0;const c=S&&S.cur;if(screen!=='play'||!c||c.shown||c.paused||c.left<=0||$('#dlg').open)return;lastT=performance.now();timer=setInterval(tick,200)}
function tick(){const c=S.cur,now=performance.now(),b=Math.ceil(c.left/1000);c.left=Math.max(0,c.left-(now-lastT));lastT=now;const a=Math.ceil(c.left/1000);
 if(a!==b){$('.t-num').textContent=a;$('.stage').style.setProperty('--left',Math.min(1,c.left/c.max));if(a<=5&&a>0)Sound.play('tick');$('.t-num').classList.toggle('hot',a<=5);saveTime()}
 if(c.left<=0){clearInterval(timer);if(!c.tie&&!c.stolen){act(()=>E.pass(S),'pass');toast(`انتهى الوقت، السؤال الحين عند ${S.teams[S.cur.ans].name}`)}else{Sound.play('up');save();toast('انتهى الوقت')}}}

/* ---------- أفعال اللعب ---------- */
function act(fn,sound,focus){const snap=JSON.stringify(S);if(fn()===false)return false;undo.push(snap);if(undo.length>40)undo.shift();save();saveTime();if(sound)Sound.play(sound);render(focus);return true}
function doUndo(){if(!undo.length)return;S=JSON.parse(undo.pop());if(S.cur&&!S.cur.shown)S.cur.paused=true;drawing=false;save();saveTime();Sound.play('tap');render()}
async function startGame(){if(busy)return;busy=true;render();const cats=[0,1,2].flatMap(i=>[picks[0][i],picks[1][i]]);
 try{await Promise.all(cats.map(loadCat));const h=JSON.parse(JSON.stringify(H));const g=E.newGame(QB.bank,h,{cats,teams:prefs.teams.map((t,i)=>({name:teamName(i),color:t.color}))});H=h;S=g;undo=[];media={};
  const all=preloadGame();await Promise.race([all,new Promise(r=>setTimeout(r,8000))]);
  notice='';screen='play';drawing=true;save();busy=false;Sound.play('open');render();clearTimeout(drawT);drawT=setTimeout(endDraw,2200)}
 catch(e){busy=false;S=null;screen='pick';render();toast(e.cat?`فئة ${QB.bank[e.cat].name} ناقصها أسئلة ${e.p}، اختاروا غيرها`:'ما قدرنا نحمّل الأسئلة. تأكدوا من النت وجربوا مرة ثانية.')}}
function endDraw(){if(drawing){drawing=false;clearTimeout(drawT);render()}}
async function resume(){const g=savedGame();if(!g){render();return}const u=Array.isArray(g.undo)?g.undo:[];delete g.undo;
 try{await Promise.all(g.cats.map(loadCat))}catch(e){toast('ما قدرنا نحمّل الأسئلة. تأكدوا من النت وجربوا مرة ثانية.');return}
 if(!E.repair(g,H,QB.bank)){store.del('save');notice='الأسئلة تغيّرت من آخر لعبة، ابدؤوا لعبة جديدة.';render();return}
 const t=store.get('time');if(g.cur&&t&&t.id===g.id&&t.q===g.cur.q&&t.ans===g.cur.ans&&t.left>=0)g.cur.left=Math.min(g.cur.left,t.left);
 if(g.cur&&!g.cur.shown)g.cur.paused=true;S=g;undo=u;screen='play';media={};preloadGame();if(g.cur)await preload(curQ());save();render()}
async function swap(){const ok=act(()=>E.swap(S,H,QB.bank),'open');if(!ok){toast('ما فيه سؤال بديل بهالفئة والنقاط حاليًا');return}const q=curQ();if(q.img||q.video||q.audio){S.cur.paused=true;clock();if(await preload(q)&&S.cur&&S.cur.q===q.id){S.cur.paused=false;save();render()}}}

/* ---------- النوافذ ---------- */
const dlg=$('#dlg');dlg.addEventListener('close',()=>clock());
function dialog(html){clearInterval(timer);dlg.innerHTML=`<form method="dialog">${html}</form>`;if(!dlg.open)dlg.showModal()}
const reports=()=>{const r=store.get('reports');return Array.isArray(r)?r:[]};
const repText=()=>reports().map((r,i)=>`${i+1}. [${r.id}] ${r.cat} ${r.p}: ${r.q} | الجواب: ${r.a}${r.why?' | الغلط: '+r.why:''}`).join('\n');
function editDlg(){dialog(`<h2>تعديل النقاط</h2>${[0,1].map(i=>`<div class="edit"><label for="e${i}">${esc(S.teams[i].name)}</label><button type="button" data-step="-100" data-t="${i}" aria-label="نقّص 100">−100</button><input id="e${i}" type="number" step="50" dir="ltr" value="${S.teams[i].score}"><button type="button" data-step="100" data-t="${i}" aria-label="زد 100">+100</button></div>`).join('')}<menu><button data-dlg="edit">احفظ النقاط</button><button class="alt" value="x">إلغاء</button></menu>`)}
function reportDlg(){dialog(`<h2>السؤال فيه غلط</h2><p>ينحفظ في قائمة على هالجهاز، وتقدرون تنسخونها من القائمة.</p><label for="why">وش الغلط؟ (اختياري)</label><textarea id="why" rows="3" maxlength="300"></textarea><menu><button data-dlg="report">احفظ في القائمة</button><button class="alt" value="x">إلغاء</button></menu>`)}
function menuDlg(){const n=reports().length;dialog(`<h2>القائمة</h2><div class="list"><button type="button" data-dlg="list">الأسئلة اللي فيها غلط (${n})</button>${screen==='play'?'<button type="button" data-dlg="quit">اطلعوا للبداية، واللعبة محفوظة</button>':''}<button class="alt" value="x">إغلاق</button></div>`)}
function listDlg(){const t=repText();dialog(`<h2>الأسئلة اللي فيها غلط</h2>${t?`<textarea id="rep" rows="8" readonly>${esc(t)}</textarea><menu><button type="button" data-dlg="copy">انسخ القائمة</button><button type="button" class="alt" data-dlg="clear">امسح القائمة</button><button class="alt" value="x">إغلاق</button></menu>`:'<p>القائمة فاضية. إذا مر عليكم سؤال غلط، اضغطوا «السؤال فيه غلط» تحت السؤال.</p><menu><button value="x">إغلاق</button></menu>'}`)}
async function copyRep(){const t=repText();try{await navigator.clipboard.writeText(t);toast('انتسخت القائمة')}catch(e){const a=$('#rep');a.focus();a.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}toast(ok?'انتسخت القائمة':'النص محدد، انسخه بيدك')}}

/* ---------- الأزرار ---------- */
const A={undo:doUndo,edit:editDlg,menu:menuDlg,resume,start:startGame,report:reportDlg,swap,drawn:endDraw,
 mute(){Sound.muted=!Sound.muted;prefs.mute=Sound.muted;store.set('prefs',prefs);render('[data-act=mute]')},
 full(){const d=document,e=d.documentElement,on=d.fullscreenElement||d.webkitFullscreenElement,f=on?(d.exitFullscreen||d.webkitExitFullscreen):(e.requestFullscreen||e.webkitRequestFullscreen);if(!f)return toast('متصفحك ما يدعم الشاشة الكاملة');const p=f.call(on?d:e);if(p&&p.catch)p.catch(()=>toast('ما قدرنا نفتح الشاشة الكاملة'))},
 home(){screen='home';S=null;render()},pick(){notice='';picks=[[],[]];flt={s:'',t:''};screen='pick';render()},again(){picks=[[],[]];flt={s:'',t:''};S=null;screen='pick';render()},
 random(){const ok=QB.index.filter(c=>E.usable(c.n,QB.trial)).map(c=>c.id),cnt=id=>H.games[id]||0;for(let n=picks[0].length+picks[1].length;n<6;n++){const rest=E.shuffle(ok.filter(id=>!picks.flat().includes(id))).sort((a,b)=>cnt(a)-cnt(b));if(!rest.length)break;picks[picks[0].length<=picks[1].length?0:1].push(rest[0]);loadCat(rest[0]).catch(()=>{})}Sound.play('tap');render('[data-act=start]')},
 pause(){S.cur.paused=!S.cur.paused;save();saveTime();render('[data-act=pause]')},reveal(){act(()=>E.reveal(S),'reveal')},pass(){act(()=>E.pass(S),'pass')},
 tie(){act(()=>E.tieQuestion(S,H,QB.bank),'open')||(S.phase='win',S.winner=null,save(),render())}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if(d.act)A[d.act]&&A[d.act]();
 else if(d.cell!==undefined){const i=+d.cell,x=S.cells[i];if(x.t!==S.turn){toast(`الدور على ${S.teams[S.turn].name}، اختاروا من جهتهم`);b.classList.add('no');setTimeout(()=>b.classList.remove('no'),350);return}act(()=>E.open(S,H,i),S.teams[S.turn].help.pit===1?'pit':'open')}
 else if(d.win!==undefined){const w=+d.win,c=S.cur;pop=w;act(()=>E.award(S,w));Sound.play(S.phase==='win'?'win':w<0?'none':c.pit&&w===c.owner?'pit':'points')}
 else if(d.help){const t=+d.t,k=d.help;if(act(()=>E.help(S,t,k),'tap')&&k==='pit')toast(S.teams[t].help.pit===1?'الحفرة جاهزة. اختاروا السؤال، وإذا جاوبتوا صح تنخصم من الفريق الثاني':'انلغت الحفرة')}
 else if(d.color){prefs.teams[+d.t].color=d.color;store.set('prefs',prefs);render(`[data-color="${d.color}"][data-t="${d.t}"]`)}
 else if(d.cat){const id=d.cat,k=picks.findIndex(p=>p.includes(id));if(k>=0)picks[k]=picks[k].filter(x=>x!==id);else{if(picks[0].length+picks[1].length>=6)return toast('اخترتوا 6 فئات. شيلوا وحدة إذا تبون تبدّلون');picks[picks[0].length<=picks[1].length&&picks[0].length<3?0:1].push(id);loadCat(id).catch(()=>{})}Sound.play('tap');const y=$('.cards').scrollTop;render(`[data-cat="${id}"]`);$('.cards').scrollTop=y}
 else if(d.sec!==undefined){flt.s=d.sec;render(`[data-sec="${d.sec}"]`)}
 else if(d.step){const i=$('#e'+d.t);i.value=(+i.value||0)+ +d.step}
 else if(d.dlg==='edit'){e.preventDefault();const v=[0,1].map(i=>$('#e'+i).value.trim());if(v.some(x=>x===''||!Number.isFinite(+x)))return toast('اكتبوا رقم لكل فريق');dlg.close();act(()=>E.setScores(S,+v[0],+v[1]),'tap')}
 else if(d.dlg==='report'){const q=curQ(),r=reports().filter(x=>x.id!==q.id);r.push({id:q.id,cat:cat(S.cur.c).name,p:S.cur.p,q:q.q,a:q.a,why:$('#why').value.trim()});store.set('reports',r);toast('انحفظ السؤال في القائمة')}
 else if(d.dlg==='list')listDlg();else if(d.dlg==='copy')copyRep();else if(d.dlg==='clear'){store.del('reports');listDlg()}else if(d.dlg==='quit'){dlg.close();if(S.cur&&!S.cur.shown)S.cur.paused=true;save();saveTime();screen='home';render()}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.name!==undefined){prefs.teams[+t.dataset.name].name=t.value;store.set('prefs',prefs)}
 else if(t.id==='find'){flt.t=t.value;const p=t.selectionStart;render('#find');const f=$('#find');f.setSelectionRange(p,p)}});
/* ريموت التلفزيون والكيبورد: الأسهم تنقل بين الأزرار */
document.addEventListener('keydown',e=>{const k={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!k||/^(INPUT|TEXTAREA|VIDEO|AUDIO)$/.test(e.target.tagName)&&k[0])return;if(e.target.type==='number')return;
 const root=dlg.open?dlg:$('#app'),els=$$('button:not(:disabled),input,textarea',root).filter(x=>x.offsetParent),cur=document.activeElement,mid=x=>{const r=x.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
 if(!els.includes(cur)){(els.find(x=>x.matches('.side:not(.off) .cell,.acts button,.big'))||els[0])?.focus();e.preventDefault();return}
 const[cx,cy]=mid(cur);let best,bd=1e9;for(const x of els){if(x===cur)continue;const[a,b]=mid(x),dx=a-cx,dy=b-cy,f=dx*k[0]+dy*k[1],s=Math.abs(k[0]?dy:dx);if(f<4)continue;const dd=f+s*2.5;if(dd<bd){bd=dd;best=x}}if(best){best.focus();e.preventDefault()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.cur&&!S.cur.shown&&!S.cur.paused){S.cur.paused=true;save();saveTime();render()}});
window.addEventListener('pagehide',()=>{if(S){save();saveTime()}});
/* نتيجة آخر إضافة أسئلة، تطلع لصاحب اللعبة على جهازه مرة وحدة */
if((location.protocol==='file:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname))&&QB.lastImport&&store.get('seenImport')!==QB.lastImport.id){notice=QB.lastImport.lines.join(' ');store.set('seenImport',QB.lastImport.id)}
render();if(document.fonts)document.fonts.ready.then(fit);
if('serviceWorker'in navigator&&/^http/.test(location.protocol))window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
