// 共通の部品。データの読み書き、日付、分類の一覧。外部の部品は使わない。
import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import {fileURLToPath} from 'node:url';
export const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..')+'/';
export const p=f=>path.join(ROOT,f);
export const read=f=>f.endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(p(f))).toString('utf8'):fs.readFileSync(p(f),'utf8');
export const jsonl=f=>read(f).split('\n').filter(Boolean).map(x=>JSON.parse(x));
export const writeJsonl=(f,a)=>{const s=a.map(x=>JSON.stringify(x)+'\n').join('');fs.mkdirSync(path.dirname(p(f)),{recursive:true});fs.writeFileSync(p(f),f.endsWith('.gz')?zlib.gzipSync(s,{level:9}):s)};
export const today=()=>new Date().toLocaleDateString('sv',{timeZone:'Asia/Tokyo'});
export const BASELINE='snapshots/2026-12-25_第3版の基準/';
// 変更の分類。世界の側の変化（WORLD）と、こちらの作業（WORK）を分ける。定義は methodology/判定と分類の基準.md
export const WORLD=['新設','移転','拡充','縮小','廃止'],WORK=['新規発見','訂正','確認','一時的障害','未確定'];
export const STATUS=['接続確認済み','題名照合済み','要手動確認'],ROLE=['','基本','関連','規則','参考'],OPEN={2:'公開',1:'一部',n:'未調査',x:'要手動確認',p:'法域ごと',e:'原文が英語'};
export const load=(d='data/',gz='')=>({S:jsonl(d+'sources.jsonl'+gz),E:jsonl(d+'entries.jsonl'+gz),O:jsonl(d+'openness.jsonl'+gz),J:JSON.parse(read(d+'jurisdictions.json'+gz))});
export const save=D=>{writeJsonl('data/sources.jsonl',D.S);writeJsonl('data/entries.jsonl',D.E);writeJsonl('data/openness.jsonl',D.O);
 fs.writeFileSync(p('data/jurisdictions.json'),'{\n'+Object.entries(D.J).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n')};
export const site=()=>JSON.parse(read('data/site.json'));
export const events=()=>(fs.existsSync(p('history/events'))?fs.readdirSync(p('history/events')):[]).filter(f=>f.endsWith('.jsonl')).sort().flatMap(f=>jsonl('history/events/'+f));
// 対象の記号から、データの中の実物を取り出す。 S00001=情報源、E00001=掲載、J:tr=法域、O:tr:司法統計=公開状況
export const finder=D=>{const s=new Map(D.S.map(x=>[x.id,x])),e=new Map(D.E.map(x=>[x.id,x])),o=new Map(D.O.map(x=>[`O:${x.j}:${x.item}`,x]));
 return{s,e,o,get:t=>t[0]==='S'?s.get(t):t[0]==='E'?e.get(t):t[0]==='O'?o.get(t):t[0]==='J'?D.J[t.slice(2)]:undefined}};
// 変更記録を一つ当てる。基準のデータに順に当てると、今のデータになる。
export const applyEvent=(D,F,v)=>{if(v.op==='add'){const x=structuredClone(v.after);if(v.target[0]==='S'){D.S.push(x);F.s.set(x.id,x)}else if(v.target[0]==='E'){D.E.push(x);F.e.set(x.id,x)}else if(v.target[0]==='O'){D.O.push(x);F.o.set(v.target,x)}else D.J[v.target.slice(2)]=x;return}
 const x=F.get(v.target);if(!x)throw Error('対象がない: '+v.target);for(const[k,a]of Object.entries(v.after))x[k]=structuredClone(a);for(const k in v.before)if(!(k in v.after))delete x[k]};
export const live=D=>{const s=new Map(D.S.map(x=>[x.id,x]));return D.E.filter(e=>!e.end).map(e=>{const x=s.get(e.src);return{...e,url:x.url,status:x.status,checked:x.checked,ok:x.ok}})};
export const nature=l=>l.off==='公式'?'公式':l.off==='国際機関'?'国際機関':/公的機関$/.test(l.off)?'他国の公的機関':l.off==='未確認'?'未確認':'非公式';
