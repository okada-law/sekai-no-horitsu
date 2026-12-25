// 変更を、データと変更記録の両方に同時に書く。データを直接書き換えてはいけない。
// 使い方: node tools/record.mjs 変更.jsonl [--dry]   書き方は methodology/運用の手引き.md
import fs from 'node:fs';import{load,save,finder,applyEvent,events,today,p,WORLD,WORK,site}from'./lib.mjs';
const [file,...opt]=process.argv.slice(2),D=load(),F=finder(D),day=today(),ev=events(),out=[],G=site();
let ns=Math.max(...D.S.map(x=>+x.id.slice(1))),ne=Math.max(...D.E.map(x=>+x.id.slice(1))),nc=ev.length?Math.max(...ev.map(x=>+x.ev.slice(1))):0;
const bad=(i,m)=>{throw Error(`${i+1}行目: ${m}`)};
const log=(c,op,target,before,after)=>{const v={ev:'C'+String(++nc).padStart(6,'0'),date:c.date||day,occurred:c.occurred||null,class:c.class,op,target,before,after,reason:c.reason,evidence:c.evidence||'',by:c.by||'AI'};applyEvent(D,F,v);out.push(v)};
const url=new Map(D.S.filter(x=>!x.end).map(x=>[x.url,x]));
fs.readFileSync(file,'utf8').split('\n').filter(x=>x.trim()).forEach((r,i)=>{const c=JSON.parse(r);
 if(![...WORLD,...WORK].includes(c.class))bad(i,'分類が一覧にない: '+c.class);if(!c.reason)bad(i,'理由がない');
 if(WORLD.includes(c.class)&&!c.evidence)bad(i,`「${c.class}」には根拠のアドレスが要る。なければ「未確定」とする`);
 if(c.op==='add'){let s=url.get(c.source.url);
  if(!s){s={id:'S'+String(++ns).padStart(5,'0'),url:c.source.url,status:c.source.status,method:c.source.method||'AIがページを開いて照合',checked:c.source.checked||day,ok:c.source.status==='接続確認済み'?(c.source.checked||day):null,first:day,first_ver:'第'+G.version+'版',old:[]};log(c,'add',s.id,{},s);url.set(s.url,F.get(s.id))}
  if(c.entry){const e={id:'E'+String(++ne).padStart(5,'0'),src:s.id,j:'',sec:'',field:'',role:'',ja:'',orig:'',note:'',off:'公式',fee:'無料',lang:'',top:0,...c.entry};log(c,'add',e.id,{},e)}return}
 const x=F.get(c.target)||bad(i,'対象がない: '+c.target);let set=c.op==='end'?{end:c.date||day}:{...c.set};
 if(set.url&&set.url!==x.url){if(url.has(set.url))bad(i,'そのアドレスは別の情報源にある: '+url.get(set.url).id+'。掲載のsrcを付け替える');set.old=[...(x.old||[]),{url:x.url,until:day}];url.delete(x.url);url.set(set.url,x)}
 if(c.target[0]==='S'&&set.status==='接続確認済み'&&!set.ok)set.ok=set.checked=set.checked||day;
 if(c.target[0]==='O'&&'v'in set&&!set.judged)set.judged=day;
 const b={},a={};for(const k in set)if(JSON.stringify(x[k])!==JSON.stringify(set[k])){if(k in x)b[k]=structuredClone(x[k]);a[k]=set[k]}
 if(!Object.keys(a).length)return;
 if(c.op==='end'&&c.target[0]==='S')for(const e of D.E.filter(e=>e.src===x.id&&!e.end))log(c,'end',e.id,{},{end:set.end});
 log(c,c.op||'update',c.target,b,a)});
console.log(`${out.length}件の記録`,Object.entries(Object.groupBy(out,x=>x.class)).map(([k,v])=>k+v.length).join('、'));
if(!opt.includes('--dry')){save(D);for(const[m,a]of Object.entries(Object.groupBy(out,x=>x.date.slice(0,7))))fs.appendFileSync(p(`history/events/${m}.jsonl`),a.map(x=>JSON.stringify(x)+'\n').join(''))}
