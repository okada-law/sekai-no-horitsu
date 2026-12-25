(async()=>{
const T0=Date.now(),B='https://raw.githubusercontent.com/okada-law/sekai-no-horitsu/link-check/';
const h=s=>s.split('/')[2].replace(/^www\./,'').toLowerCase();
const Q=(await(await fetch(B+'q.json')).json()).filter(l=>h(l[2])==h(location.href));
const n=Q.length,bad=[],sn=[];let ok=0;
const N=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/[إأآ]/g,'ا');
const J=(o,T)=>{const t=N(T),s=t.replace(/\s+/g,''),w=N(o).match(/[\p{L}\d]{3,}/gu)||[N(o)];return w.filter(x=>t.includes(x)||s.includes(x)).length/w.length>.7};
const D=s=>{try{return decodeURI(s).replace(/^https?:\/\/(www\.)?/,'').replace(/[#\/]+.*$/,m=>m[0]=='#'?'':m).replace(/\/$/,'')}catch(e){return s}};
const b=(i,c,s)=>{bad.push(i+'='+c);s&&sn.push(i+': '+s.trim().replace(/\s+/g,' ').slice(0,90))};
let L;const lib=()=>L||=(async()=>{for(const x of['pdf.worker.min.js','pdf.min.js']){const m={exports:{}};new Function('module','exports',await(await fetch(B+x)).text())(m,m.exports);x=='pdf.min.js'?globalThis.__P=m.exports:globalThis.pdfjsWorker=m.exports}return __P})();
const pdf=async(id,o,r)=>{try{if(+r.headers.get('content-length')>2e7){r.body?.cancel();return b(id,'P','large')}
 const a=await r.arrayBuffer(),P=await lib(),d=await P.getDocument({data:a,isEvalSupported:false,disableFontFace:true}).promise;let t='';
 for(let i=1;i<=Math.min(4,d.numPages);i++)t+=(await(await d.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+' ';
 d.destroy();t.trim().length<40?b(id,'P','scan'):J(o,t)?ok++:b(id,'P',t)}catch(e){b(id,'P',e.message)}};
await new Promise(r=>setTimeout(r,1200));
const f=async()=>{for(let l;l=Q.shift();){const[id,o,u]=l;if(Date.now()-T0>38e3){b(id,'T');continue}try{
 if(D(u)==D(location.href)&&/html/.test(document.contentType)){const S=performance.getEntriesByType('navigation')[0]?.responseStatus;if(S>=400){b(id,S);continue}
  J(o,document.title+' '+document.body.innerText+' '+document.body.textContent)?ok++:b(id,'?',document.title+'|'+document.body.innerText);continue}
 const r=await fetch(u.replace(/^https?:\/\/[^\/]+/,location.origin),{signal:AbortSignal.timeout(14000)}),c=r.headers.get('content-type')||'';
 if(!r.ok){b(id,r.status);r.body?.cancel();continue}
 const x=r.redirected&&D(r.url)!=D(u)?' >'+D(r.url).slice(0,80):'';
 if(!/html/.test(c)){if(/pdf|octet/.test(c))await pdf(id,o,r);else{r.body?.cancel();b(id,'P',c.slice(0,25)+x)}continue}
 const d=new DOMParser().parseFromString(await r.text(),'text/html');
 J(o,d.title+' '+d.body.textContent)?(ok++,x&&sn.push(id+' ok'+x)):b(id,'?',d.title.slice(0,45)+x)
 }catch(e){b(id,e.name=='TimeoutError'?'T':'E')}}};
await Promise.race([Promise.all([f(),f(),f()]),new Promise(r=>setTimeout(r,45e3))]);
return location.host+' *'+(n?'':'NONE')+' '+ok+'/'+n+' '+bad.join(' ')+(sn.length?' // '+sn.join('; '):'')})()
