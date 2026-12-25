// 月末の作業。(1)データの控えを取る (2)月次統計に一行足す (3)月刊報告の下書きを作る
// 使い方: node tools/monthly.mjs 2027-01   同じ月に二度動かすと、統計は書き直し、報告は既にあれば触らない（--報告 で作り直す）
import fs from 'node:fs';import zlib from 'node:zlib';import{load,live,events,site,p,read,today,WORLD,WORK,STATUS,OPEN}from'./lib.mjs';
const M=process.argv[2]||today().slice(0,7),D=load(),G=site(),L=live(D),V=events().filter(v=>v.date.startsWith(M)),S=D.S.filter(x=>!x.end),day=today();
const dir=`snapshots/${M}/`;fs.mkdirSync(p(dir),{recursive:true});for(const f of['sources.jsonl','entries.jsonl','openness.jsonl','jurisdictions.json'])fs.writeFileSync(p(dir+f+'.gz'),zlib.gzipSync(read('data/'+f),{level:9}));
const srcOf=new Set(V.filter(v=>v.target[0]==='S').map(v=>v.target)),added=new Set(V.filter(v=>v.op==='add'&&v.target[0]==='S').map(v=>v.target)),ended=new Set(V.filter(v=>v.op==='end'&&v.target[0]==='S').map(v=>v.target));
// 同じ情報源と掲載に同時に付く記録を、二重に数えない
const E=new Map(D.E.map(e=>[e.id,e])),tid=v=>v.target[0]==='E'?E.get(v.target)?.src:v.target,cls=c=>new Set(V.filter(v=>v.class===c).map(tid)).size;
const cd=fs.existsSync(p('checks'))?fs.readdirSync(p('checks')).filter(d=>d.startsWith(M)&&fs.existsSync(p(`checks/${d}/集計.json`))).sort().at(-1):null,cf=`checks/${cd}/集計.json`,C=fs.existsSync(p(cf))?JSON.parse(read(cf)):null;
const main=[['年月',M],['集計日',day],['国と地域',Object.keys(D.J).filter(k=>!k.includes('-')).length],['法域',Object.keys(D.J).length],['情報源（重複を除く）',S.length],['掲載',L.length],['新規収録',added.size],['変更',[...srcOf].filter(x=>!added.has(x)&&!ended.has(x)&&V.some(v=>v.target===x&&v.class!=='確認')).length],['掲載終了',ended.size],...STATUS.map(s=>[s,S.filter(x=>x.status===s).length]),...[...WORLD,...WORK].map(c=>['分類：'+c,cls(c)]),...['成功','転送','表紙へ転送','見つからない','閲覧拒否','サイト障害','証明書','接続不可','未実施'].map(k=>['接続：'+k,C?C.results[k]||0:''])];
const csv=(f,head,rows,key)=>{const q=x=>/[",\n]/.test(x=String(x))?`"${x.replace(/"/g,'""')}"`:x;let old=[];if(fs.existsSync(p(f))){const l=read(f).replace(/^\ufeff/,'').trim().split(/\r?\n/);if(l[0]!==head.join(','))throw Error(f+' の見出しが変わった。古い表を別名で残してから作り直す');old=l.slice(1).filter(x=>!x.startsWith(key+','))}fs.mkdirSync(p('stats'),{recursive:true});fs.writeFileSync(p(f),'\ufeff'+[head.join(','),...old,...rows.map(r=>r.map(q).join(','))].sort((a,b)=>a===head.join(',')?-1:b===head.join(',')?1:0).join('\r\n')+'\r\n')};
csv('stats/月次統計.csv',main.map(x=>x[0]),[main.map(x=>x[1])],M);
const det=[...G.fields.map(f=>['分野別の情報源',f,new Set(L.filter(l=>l.field===f).map(l=>l.src)).size]),...Object.entries(G.sections).map(([k,n])=>['区分別の情報源',n,new Set(L.filter(l=>l.sec===k).map(l=>l.src)).size]),...G.cols.flatMap(c=>Object.entries(OPEN).map(([v,n])=>['公開状況',c+'：'+n,D.O.filter(o=>o.item===c&&o.v===v).length]))].map(r=>[M,...r]);
csv('stats/月次統計（内訳）.csv',['年月','種類','項目','値'],det,M);
// 前月と前年同月
const T=read('stats/月次統計.csv').replace(/^\ufeff/,'').trim().split(/\r?\n/).map(x=>x.split(',')),row=m=>T.slice(1).find(r=>r[0]===m),mv=(m,n)=>{let[y,k]=m.split('-').map(Number);k-=n;while(k<1){k+=12;y--}return`${y}-${String(k).padStart(2,'0')}`},a=row(mv(M,1)),b=row(mv(M,12)),dif=(r,i)=>r&&r[i]!==''&&main[i][1]!==''?(d=>d>0?'+'+d:String(d))(main[i][1]-r[i]):'―';
const [y,m]=M.split('-').map(Number),f=`reports/${M}_世界の法情報.md`;
if(fs.existsSync(p(f))&&!process.argv.includes('--報告')){console.log('控えと統計を更新した。報告は既にあるので触らない');process.exit(0)}
const J=D.J,nm=v=>{const e=v.target[0]==='E'?E.get(v.target):D.E.find(e=>e.src===v.target);return e?`${J[e.j].ja}「${e.ja}」`:v.target},ls=(cs,none)=>{const s=new Set(),x=V.filter(v=>cs.includes(v.class)&&!s.has(tid(v))&&s.add(tid(v)));const one=v=>`- ${v.class}：${nm(v)}。${v.reason}（確認日 ${v.date}${v.evidence?`、[根拠](${v.evidence})`:''}、記録 ${v.ev}）`,out=[];
 // 分類と理由が同じものが5件以上あれば、理由を一度だけ書き、国・地域ごとにまとめる
 for(const g of Object.values(Object.groupBy(x,v=>v.class+'|'+v.reason))){if(g.length<5){out.push(g.map(one).join('\n'));continue}
  const by=Object.entries(Object.groupBy(g,v=>nm(v).split('「')[0]));out.push(`${g[0].class}：国・地域と州で${by.length}、${g.length}件。${g[0].reason}。確認日は${[...new Set(g.map(v=>v.date))].join('、')}。\n\n${by.map(([j,l])=>`- ${j}：${l.slice(0,3).map(v=>`${nm(v).slice(j.length)}（${v.evidence?`[根拠](${v.evidence})、`:''}${v.ev}）`).join('、')}${l.length>3?`、ほか${l.length-3}件`:''}`).join('\n')}\n`)}
 return out.length?out.join('\n').trim():none};
// 主な変化は5件まで。残りは件数だけを書き、変更記録へ案内する
const dd=x=>x.split('-').map(Number).reduce((a,x,i)=>a+x+'年月日'[i],''),seen=new Set(),W=V.filter(v=>WORLD.includes(v.class)&&!seen.has(tid(v))&&seen.add(tid(v))).sort((a,b)=>rank(a)-rank(b));
function rank(v){return['廃止','縮小','新設','拡充','移転'].indexOf(v.class)}
const n=x=>Number(x).toLocaleString('en-US'),sum=ks=>ks.reduce((a,k)=>a+(C.results[k]||0),0),val=k=>{const i=main.findIndex(x=>x[0]===k);return`| ${k} | ${n(main[i][1])} | ${dif(a,i)} |`};
fs.writeFileSync(p(f),`# 『世界の法情報』${y}年${m}月号

集計日は${dd(day)}。観測の方法と用語の意味は[判定と分類の基準](method.html)にある。

## 1 今月の概況

（二、三文で書く。変化がなければ、そう書く）

## 2 点検の件数

| 項目 | 今月 | 前月との差 |
|---|---|---|
${['情報源（重複を除く）','新規収録','変更','掲載終了','接続確認済み','題名照合済み','要手動確認'].map(val).join('\n')}

${C?`${dd(C.date)}に全情報源へ接続した。取得できたもの${n(sum(['成功','転送']))}件、見つからないか表紙へ送られたもの${n(sum(['見つからない','表紙へ転送']))}件、変化の有無を確認できなかったもの${n(C.unable)}件であった。`:'今月の接続の点検は行っていない。'}

## 3 主な変化

${W.length?W.slice(0,5).map(v=>`- ${v.class}：${nm(v)}。${v.reason}（[根拠](${v.evidence})、記録 ${v.ev}）`).join('\n')+(W.length>5?`\n\nほかに${W.length-5}件ある。すべての変化は[変更の記録](https://github.com/okada-law/sekai-no-horitsu/tree/main/history/events)にある。`:''):'確認したものはない。'}

## 4 確認できなかったもの

${ls(['未確定','一時的障害'],'未確定として記録したものはない。')}
`);console.log(main.map(x=>x.join('=')).join(' '),'\n下書き',f);
