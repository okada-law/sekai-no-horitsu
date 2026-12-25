// 点検。(1)基準のデータに変更記録を順に当てると今のデータになるか (2)識別番号の重複や消失がないか (3)値が決まった一覧の中にあるか
import assert from 'node:assert';import{load,events,finder,applyEvent,BASELINE,STATUS,ROLE,OPEN,WORLD,WORK,site}from'./lib.mjs';
const N=load(),B=load(BASELINE,'.gz'),F=finder(B),V=events(),G=site(),err=[];
let last='';for(const v of V){if(v.ev<=last)err.push('記録の番号が前後している '+v.ev);last=v.ev;if(![...WORLD,...WORK].includes(v.class))err.push('分類 '+v.ev);
 if(v.op!=='add'){const x=F.get(v.target);for(const k in v.before)try{assert.deepStrictEqual(x[k],v.before[k])}catch{err.push(`${v.ev} の変更前の値が合わない ${v.target}.${k}`)}}applyEvent(B,F,v)}
for(const k of['S','E','O','J'])try{assert.deepStrictEqual(B[k],N[k])}catch(e){const a=B[k],b=N[k];const d=Array.isArray(b)?b.filter((x,i)=>JSON.stringify(x)!==JSON.stringify(a[i])).slice(0,3).map(x=>x.id||x.j+x.item):Object.keys(b).filter(x=>JSON.stringify(a[x])!==JSON.stringify(b[x])).slice(0,3);err.push(`記録のない変更がある（${k}）: ${d}`)}
for(const k of['S','E'])if(new Set(N[k].map(x=>x.id)).size!==N[k].length)err.push('番号の重複 '+k);
const s=new Map(N.S.map(x=>[x.id,x])),u=new Set(),used=new Set();
for(const x of N.S){if(!STATUS.includes(x.status))err.push(x.id+' 状況');if(!/^https?:\/\//.test(x.url))err.push(x.id+' URL');if(!x.end){if(u.has(x.url))err.push(x.id+' 同じアドレスの重複');u.add(x.url)}}
for(const e of N.E){const x=s.get(e.src);if(!x)err.push(e.id+' 情報源がない');if(e.end)continue;used.add(e.src);if(x?.end)err.push(e.id+' 終了した情報源を指す');if(!N.J[e.j])err.push(e.id+' 法域');if(!G.sections[e.sec])err.push(e.id+' 区分');if(e.sec==='acts'?!G.fields.includes(e.field):e.field)err.push(e.id+' 分野');if(!ROLE.includes(e.role))err.push(e.id+' 位置づけ')}
for(const x of N.S)if(!x.end&&!used.has(x.id))err.push(x.id+' 掲載がない');
for(const x of N.O)if(!(x.v in OPEN))err.push('公開状況 '+x.j+x.item);
for(const r of G.states)for(const[,i]of r.c)if(!s.get(i)||s.get(i).end)err.push('州の表 '+r.j+' '+i);
if(err.length){console.error(err.slice(0,30).join('\n'),`\n誤り ${err.length}件`);process.exit(1)}
console.log(`点検済み。情報源${N.S.filter(x=>!x.end).length}（終了${N.S.filter(x=>x.end).length}）、掲載${N.E.filter(x=>!x.end).length}、変更記録${V.length}`);
