(async()=>{const T0=Date.now(),h=s=>s.split('/')[2].replace(/^www\./,'').toLowerCase();
const Q=(await(await fetch('https://raw.githubusercontent.com/okada-law/sekai-no-horitsu/link-check/q3.json?'+Date.now())).json()).filter(l=>h(l[2])==h(location.href));
const S=globalThis.__from||0;Q.splice(0,S);const o=[],n=Q.length;
const N=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
const J=(a,T)=>{const t=N(T),w=N(a).match(/[\p{L}\d]{3,}/gu)||[N(a)];return w.filter(x=>t.includes(x)).length/w.length>.7};
const B='https://raw.githubusercontent.com/okada-law/sekai-no-horitsu/link-check/';let L;const lib=()=>L||=(async()=>{for(const x of['pdf.worker.min.js','pdf.min.js']){const m={exports:{}};new Function('module','exports',await(await fetch(B+x)).text())(m,m.exports);x=='pdf.min.js'?globalThis.__P=m.exports:globalThis.pdfjsWorker=m.exports}return __P})();
const f=async()=>{for(let l;l=Q.shift();){if(Date.now()-T0>36e3){o.push(l[0]+' T');continue}
try{const r=await fetch(l[2].replace(/^https?:\/\/[^\/]+/,location.origin),{signal:AbortSignal.timeout(14000)});if(/pdf|octet/.test(r.headers.get('content-type')||'')){const a=await r.arrayBuffer(),P=await lib(),D=await P.getDocument({data:a,isEvalSupported:false,disableFontFace:true}).promise;let t='';for(let i=1;i<=Math.min(3,D.numPages);i++)t+=(await(await D.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+' ';o.push(l[0]+(J(l[1],t)?'':' PDF '+t.replace(/\s+/g,' ').slice(0,130)));continue}
const t=await r.text();const d=new DOMParser().parseFromString(t,'text/html');
const ok=r.ok&&J(l[1],d.title+' '+(d.body?.textContent||''));o.push(l[0]+(ok?'':' '+r.status+' '+d.title.trim().slice(0,70)+(d.querySelector('h1')?.textContent.trim().replace(/\s+/g,' ').slice(0,60)||'')))}catch(e){o.push(l[0]+' '+e.name)}}};
await Promise.race([Promise.all([f(),f(),f(),f()]),new Promise(r=>setTimeout(r,43e3))]);
return location.host+' '+o.length+'/'+n+' OK:'+o.filter(x=>!x.includes(' ')).join(',')+' || '+o.filter(x=>x.includes(' ')).join('; ')})()
