// 過去のある日の終わりの時点のデータを再現する。基準のデータに、その日までの変更記録を当てる。
// 使い方: node tools/at.mjs 2027-01-28 出力先フォルダ
import fs from 'node:fs';import{load,events,finder,applyEvent,BASELINE}from'./lib.mjs';
const[day,out]=process.argv.slice(2);if(!/^\d{4}-\d\d-\d\d$/.test(day||'')||!out)throw Error('日付と出力先を指定する');
const D=load(BASELINE,'.gz'),F=finder(D);let n=0;for(const v of events())if(v.date<=day){applyEvent(D,F,v);n++}
fs.mkdirSync(out,{recursive:true});for(const[k,f]of[['S','sources'],['E','entries'],['O','openness']])fs.writeFileSync(`${out}/${f}.jsonl`,D[k].map(x=>JSON.stringify(x)+'\n').join(''));fs.writeFileSync(out+'/jurisdictions.json',JSON.stringify(D.J,null,1));console.log(`${day}の時点を再現。変更記録${n}件を反映`);
