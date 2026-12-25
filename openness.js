// 公開状況の比較表の絞り込みと並べ替え。条件はアドレスに残る。
{const F=document.getElementById('of'),B=document.querySelector('#ot tbody'),R=[...B.rows],N=document.getElementById('on'),K=[...F.elements].map(x=>x.name),O='21xnpe';
const run=push=>{const q=Object.fromEntries(K.map(k=>[k,F.elements[k].value]));let n=0;
 for(const r of R){const v=r.dataset.v,ok=(!q.r||r.dataset.r===q.r)&&[0,1,2,3,4,5,6].every(i=>!q['c'+i]||q['c'+i].includes(v[i]));r.hidden=!ok;n+=ok}
 const a=[...R];if(q.o==='a'){const c=new Intl.Collator('ja'),t=r=>norm(r.cells[0].querySelector('a').textContent);a.sort((x,y)=>c.compare(t(x),t(y)))}else if(q.o!=='')a.sort((x,y)=>O.indexOf(x.dataset.v[q.o])-O.indexOf(y.dataset.v[q.o]));B.append(...a);
 N.textContent=n?`${n}の国・地域と法域を表示中。`:'該当なし。条件をゆるめてほしい。';if(push){const u=new URLSearchParams(K.filter(k=>q[k]).map(k=>[k,q[k]])).toString();history.replaceState(null,'',u?'?'+u:location.pathname)}};
const u=new URLSearchParams(location.search);for(const k of K){F.elements[k].value=u.get(k)||'';if(F.elements[k].selectedIndex===-1)F.elements[k].value=''}
F.addEventListener('change',()=>run(1));run()}
