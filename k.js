(async()=>{
const B='https://raw.githubusercontent.com/okada-law/sekai-no-horitsu/link-check/';
const h=s=>s.split('/')[2].replace(/^www\./,'').toLowerCase();
const Q=(await(await fetch(B+'q.json')).json()).filter(l=>h(l[2])==h(location.href));
const n=Q.length,bad=[];let ok=0,pdf=0;
const N=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/[إأآ]/g,'ا');
const J=(o,T)=>{const t=N(T),w=N(o).match(/[\p{L}\d]{3,}/gu)||[N(o)];return w.filter(x=>t.includes(x)).length/w.length>.7};
const D=s=>{try{return decodeURI(s).replace(/^https?:\/\/(www\.)?/,'').replace(/[#\/]+.*$/,m=>m[0]=='#'?'':m).replace(/\/$/,'')}catch(e){return s}};
await new Promise(r=>setTimeout(r,1200));
const f=async()=>{for(let l;l=Q.shift();){const[id,o,u]=l;try{
 if(D(u)==D(location.href)&&/html/.test(document.contentType)){
  J(o,document.title+' '+document.body.innerText+' '+document.body.textContent)?ok++:bad.push(id+' ?'+document.title.trim().slice(0,45)+'|'+(document.body.innerText.trim().replace(/\s+/g,' ').slice(0,60)));continue}
 const r=await fetch(u.replace(/^https?:\/\/[^\/]+/,location.origin),{signal:AbortSignal.timeout(9000)}),c=r.headers.get('content-type')||'';
 if(!r.ok){bad.push(id+' '+r.status);r.body?.cancel();continue}
 const x=r.redirected&&D(r.url)!=D(u)?' >'+D(r.url).slice(0,80):'';
 if(!/html/.test(c)){r.body?.cancel();if(/pdf|octet|word/.test(c))pdf++;else bad.push(id+' '+c.slice(0,25)+x);continue}
 const d=new DOMParser().parseFromString(await r.text(),'text/html');
 J(o,d.title+' '+d.body.textContent)?(ok++,x&&bad.push(id+' ok'+x)):bad.push(id+' ?'+d.title.trim().slice(0,45)+x)
 }catch(e){bad.push(id+' E'+(e.name=='TimeoutError'?'t':''))}}};
await Promise.all([f(),f(),f()]);
return n+': ok'+ok+' pdf'+pdf+' '+bad.join('; ')})()
