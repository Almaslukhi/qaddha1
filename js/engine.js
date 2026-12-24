/* محرّك اللعبة: القواعد والاختيار العشوائي بدون أي واجهة، عشان ينفحص لحاله. */
(function(g){'use strict';
const LEVELS=[200,400,600],SAVE_V=2,FULL=50,MIN=4,T1=60000,T2=30000,CALL=30000;
const shuffle=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const ids=(bank,c,p)=>((bank[c]&&bank[c].q[p])||[]).map(q=>q.id);
const find=(bank,c,p,id)=>((bank[c]&&bank[c].q[p])||[]).find(q=>q.id===id)||null;

/* سجل الأسئلة اللي انلعبت على هالجهاز */
const newHist=()=>({v:1,played:{},last:[],now:[],games:{}});
const cleanHist=h=>h&&h.v===1&&h.played&&Array.isArray(h.last)&&Array.isArray(h.now)&&h.games?h:newHist();
function level(h,c,p){const a=h.played[c]||(h.played[c]={});return a[p]||(a[p]=[])}
/* n أسئلة عشوائية: اللي ما انلعبت أول، وإذا خلصت يبدأ من جديد بدون الممنوعة */
function draw(bank,h,c,p,n,ban,r){
 const ok=ids(bank,c,p).filter(id=>!ban.has(id));if(ok.length<n)return null;
 const seen=new Set(level(h,c,p));const out=shuffle(ok.filter(id=>!seen.has(id)),r).slice(0,n);
 if(out.length<n){h.played[c][p]=[];out.push(...shuffle(ok.filter(id=>!out.includes(id)),r).slice(0,n-out.length))}
 return out}
/* النواقص: كم سؤال ينقص الفئة عشان تشتغل (4 لكل مستوى) وعشان تكتمل (50 لكل مستوى) */
const shortage=n=>({toPlay:n.map(x=>Math.max(0,MIN-x)),toFull:n.map(x=>Math.max(0,FULL-x))});
const usable=(n,trial)=>n.every(x=>x>=(trial?MIN:FULL));

function newGame(bank,h,{teams,cats,starter},r=Math.random){
 if(cats.length!==6||new Set(cats).size!==6)throw Error('لازم 6 فئات مختلفة');
 if(h.now.length)h.last=h.now;h.now=[];const ban=new Set(h.last),cells=[];
 cats.forEach((c,ci)=>LEVELS.forEach(p=>{const two=draw(bank,h,c,p,2,ban,r);if(!two){const e=Error('ناقص أسئلة');e.cat=c;e.p=p;throw e}
  cells.push({c:ci,t:0,p,q:two[0],done:false,by:null},{c:ci,t:1,p,q:two[1],done:false,by:null})}));
 cats.forEach(c=>h.games[c]=(h.games[c]||0)+1);
 const turn=starter===0||starter===1?starter:(r()<.5?0:1);
 return{v:SAVE_V,id:Date.now().toString(36)+Math.floor(r()*1e6).toString(36),cats:cats.slice(),cells,used:cells.map(x=>x.q),turn,phase:'board',cur:null,winner:null,
  teams:teams.map(t=>({name:t.name,color:t.color,score:0,help:{two:0,call:0,pit:0}}))}}

function mark(h,c,p,id){const l=level(h,c,p);if(!l.includes(id))l.push(id);if(!h.now.includes(id))h.now.push(id)}
const canOpen=(s,i)=>{const x=s.cells[i];return s.phase==='board'&&!!x&&!x.done&&x.t===s.turn};
function open(s,h,i){if(!canOpen(s,i))return false;const x=s.cells[i],me=s.teams[s.turn],pit=me.help.pit===1;if(pit)me.help.pit=2;
 s.cur={i,c:x.c,p:x.p,q:x.q,owner:s.turn,ans:s.turn,left:T1,max:T1,stolen:false,pit,two:false,shown:false,paused:false,tie:false};s.phase='q';mark(h,s.cats[x.c],x.p,x.q);return true}
function pass(s){const c=s.cur;if(s.phase!=='q'||c.tie||c.stolen||c.shown)return false;c.stolen=true;c.ans=1-c.owner;c.left=c.max=T2;c.paused=false;return true}
function reveal(s){if(s.phase!=='q'||s.cur.shown)return false;s.cur.shown=true;return true}
function award(s,w){const c=s.cur;if(s.phase!=='q'||!c.shown||![0,1,-1].includes(w))return false;
 if(c.tie){if(w<0)s.phase='tie';else{s.winner=w;s.phase='win'}s.cur=null;return true}
 if(w>=0){s.teams[w].score+=c.p;if(c.pit&&w===c.owner)s.teams[1-w].score-=c.p}
 const x=s.cells[c.i];x.done=true;x.by=w;s.cur=null;s.turn=1-c.owner;s.phase='board';
 if(s.cells.every(k=>k.done)){const[a,b]=s.teams;if(a.score===b.score)s.phase='tie';else{s.phase='win';s.winner=a.score>b.score?0:1}}
 return true}
/* وسائل المساعدة: لصاحب الدور بس */
function help(s,t,k){const h=s.teams[t].help;
 if(k==='pit'){if(s.phase!=='board'||s.turn!==t||h.pit===2)return false;h.pit=h.pit?0:1;return true}
 const c=s.cur;if(s.phase!=='q'||c.tie||c.shown||c.stolen||c.owner!==t||h[k])return false;
 h[k]=2;if(k==='two')c.two=true;else{c.left+=CALL;c.max=Math.max(c.max,c.left)}return true}
function setScores(s,a,b){if(![a,b].every(Number.isFinite))return false;s.teams[0].score=Math.round(a);s.teams[1].score=Math.round(b);
 if(s.phase==='win'&&s.cells.every(k=>k.done)){if(a===b){s.phase='tie';s.winner=null}else s.winner=a>b?0:1}
 else if(s.phase==='tie'&&a!==b){s.phase='win';s.winner=a>b?0:1}return true}
/* سؤال إضافي (تبديل أو فاصل): ما ينعاد من هاللعبة ولا اللي قبلها، ويترك سؤالين للعبة الجاية */
function extra(s,h,bank,ci,p,r){const c=s.cats[ci],all=ids(bank,c,p),used=new Set(s.used);if(all.length-all.filter(id=>used.has(id)).length-1<2)return null;
 const d=draw(bank,h,c,p,1,new Set([...h.last,...h.now,...s.used]),r);return d&&d[0]}
function swap(s,h,bank,r=Math.random){const c=s.cur;if(s.phase!=='q')return false;const id=extra(s,h,bank,c.c,c.p,r);if(!id)return false;
 s.used.push(id);c.q=id;if(!c.tie){s.cells[c.i].q=id;c.ans=c.owner;c.stolen=false}c.left=c.max=T1;c.shown=false;c.paused=false;mark(h,s.cats[c.c],c.p,id);return true}
function tieQuestion(s,h,bank,r=Math.random){if(s.phase!=='tie')return false;
 for(const p of[600,400,200])for(const ci of shuffle([0,1,2,3,4,5],r)){const id=extra(s,h,bank,ci,p,r);if(!id)continue;s.used.push(id);mark(h,s.cats[ci],p,id);
  s.cur={i:-1,c:ci,p,q:id,owner:-1,ans:-1,left:T1,max:T1,stolen:false,pit:false,two:false,shown:false,paused:false,tie:true};s.phase='q';return true}
 return false}
/* لعبة محفوظة: نسخة قديمة أو خربانة ترجع null وما تلمس شي */
function restore(s){try{
 if(!s||s.v!==SAVE_V||!Array.isArray(s.cells)||s.cells.length!==36||s.cats.length!==6||new Set(s.cats).size!==6||s.teams.length!==2||!['board','q','tie','win'].includes(s.phase)||![0,1].includes(s.turn)||!Array.isArray(s.used))return null;
 for(let c=0;c<6;c++)for(let t=0;t<2;t++)for(const p of LEVELS)if(s.cells.filter(x=>x.c===c&&x.t===t&&x.p===p&&typeof x.q==='string').length!==1)return null;
 if(new Set(s.cells.map(x=>x.q)).size!==36)return null;
 if(!s.teams.every(t=>typeof t.name==='string'&&Number.isFinite(t.score)&&t.help&&/^#[0-9a-f]{6}$/i.test(t.color)))return null;
 if(s.phase==='q'&&!(s.cur&&s.cur.q&&LEVELS.includes(s.cur.p)&&s.cur.left>=0&&s.cur.max>0&&s.cats[s.cur.c]))return null;
 if(s.phase==='win'&&![0,1,null].includes(s.winner))return null;
 return s}catch(e){return null}}
/* لو انحذف سؤال من ملف الفئة بعد الحفظ، نبدّله بغيره */
function repair(s,h,bank,r=Math.random){for(const x of s.cells)if(!x.done&&!find(bank,s.cats[x.c],x.p,x.q)){const d=draw(bank,h,s.cats[x.c],x.p,1,new Set([...h.last,...h.now,...s.used]),r);if(!d)return false;s.used.push(d[0]);if(s.cur&&s.cells[s.cur.i]===x)s.cur.q=d[0];x.q=d[0]}
 return!s.cur||!!find(bank,s.cats[s.cur.c],s.cur.p,s.cur.q)}
g.QE={LEVELS,FULL,MIN,SAVE_V,shuffle,find,newHist,cleanHist,shortage,usable,newGame,canOpen,open,pass,reveal,award,help,setScores,swap,tieQuestion,restore,repair};
})(typeof globalThis!=='undefined'?globalThis:window);
