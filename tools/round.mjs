// 自動の点検で確かめられなかったページを、少しずつブラウザで開くための順番表と記録。8日と18日の作業で使う。
// 使い方: node tools/round.mjs [件数]            次に開くページを出す。件数を省くと、残りを年末までの回数で割って決める
//         node tools/round.mjs --状況            一巡の進み具合を出す
//         node tools/round.mjs --記録 結果.jsonl 変更.jsonl   開いた結果を記録し、record.mjs に渡す変更を書き出す
// 結果の書き方: {"id":"S00001","res":"開けた","title":"…"}   サイト全体が拒むとき: {"host":"www.example.org","res":"閲覧拒否"}
import fs from 'node:fs';import{load,p,jsonl,today}from'./lib.mjs';
const LOG='checks/ブラウザで開いた記録.jsonl',CYCLE='2027-01-01',LAST='2027-12-18',RES=['開けた','中身が違う','見つからない','閲覧拒否','開けない'],UN=['閲覧拒否','サイト障害','証明書','接続不可','未実施'];
const D=load(),day=today(),S=new Map(D.S.map(x=>[x.id,x])),R=jsonl('checks/最新の結果.jsonl'),log=fs.existsSync(p(LOG))?jsonl(LOG):[],host=u=>new URL(u).host;
const done=new Map(log.filter(x=>x.date>=CYCLE).map(x=>[x.id,x])),un=R.filter(x=>UN.includes(x.res)&&S.get(x.id)&&!S.get(x.id).end);
// robots.txt で自動の閲覧を断っているページは、AIのブラウザでも開かない
const robots=un.filter(x=>x.err==='robots.txt'),rest=un.filter(x=>x.err!=='robots.txt'&&!done.has(x.id));
const jk=Object.keys(D.J),E=new Map();for(const e of D.E)if(!e.end&&!E.has(e.src))E.set(e.src,e);
const list=rest.map(x=>{const e=E.get(x.id);return{id:x.id,j:e?.j,name:e?.ja,orig:e?.orig,url:S.get(x.id).url,res:x.res,n:jk.indexOf(e?.j)}}).sort((a,b)=>a.n-b.n||(host(a.url)<host(b.url)?-1:host(a.url)>host(b.url)?1:a.id<b.id?-1:1));
let left=0;for(let y=+day.slice(0,4),m=+day.slice(5,7);;){for(const d of['08','18']){const t=`${y}-${String(m).padStart(2,'0')}-${d}`;if(t>=day&&t<=LAST&&t>=CYCLE)left++}if(++m>12){m=1;y++}if(`${y}-${String(m).padStart(2,'0')}`>LAST.slice(0,7))break}
const state=()=>console.error(`この一巡で開いたもの ${done.size}件、残り ${list.length}件、残りの回数 ${left}回。robots.txtにより開かないもの ${robots.length}件`);
const a=process.argv.slice(2);
if(a[0]==='--記録'){const add=[],ch=[],q=new Map(list.map(x=>[x.id,x])),put=(id,r,all)=>{if(add.some(x=>x.id===id))return;add.push({id,date:day,res:r.res,...(r.title?{title:r.title}:{}),...(r.note?{note:r.note}:{}),...(all?{all:1}:{})});
  if(r.res==='開けた')ch.push({op:'update',target:id,set:{status:'接続確認済み',method:'AIがページを開いて照合',checked:day,ok:day},class:'確認',reason:'自動の点検で確かめられなかったページを、ブラウザで開いて確かめた'})};
 const rows=fs.readFileSync(a[1],'utf8').split('\n').filter(x=>x.trim()).map(x=>JSON.parse(x));
 for(const r of rows){if(!RES.includes(r.res))throw Error('結果が一覧にない: '+r.res);if(!r.id&&!r.host)throw Error('id か host が要る');if(r.id&&!q.has(r.id))throw Error('順番表にない: '+r.id);if(r.host&&r.res==='開けた')throw Error('サイト全体を「開けた」とは記録できない: '+r.host)}
 for(const r of rows)if(r.id)put(r.id,r);for(const r of rows)if(r.host)for(const x of list)if(host(x.url)===r.host)put(x.id,r,true);
 if(!a[2])throw Error('変更を書き出すファイルを指定する');fs.writeFileSync(a[2],ch.map(x=>JSON.stringify(x)+'\n').join(''));fs.appendFileSync(p(LOG),add.map(x=>JSON.stringify(x)+'\n').join(''));
 console.log(`記録 ${add.length}件（${Object.entries(Object.groupBy(add,x=>x.res)).map(([k,v])=>k+v.length).join('、')}）、変更 ${ch.length}件`)}
else{state();if(a[0]!=='--状況')for(const{n,...x}of list.slice(0,+a[0]||Math.min(100,Math.ceil(list.length/Math.max(left,1)))))console.log(JSON.stringify(x))}
