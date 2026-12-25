// 国名の候補表示、確認日と番号の表示、「基本」だけの表示
{const $=i=>document.getElementById(i),e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jq=$('jq');if(jq){let D,hit=[],cur=-1;const jl=$('jl'),jn=$('jn');
 const load=()=>D||=fetch('jurisdictions.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>Object.entries(d.jur).map(([k,j])=>({k,j,n:[j.ja,j.o,j.en,...j.alias].flatMap(x=>[x,...x.split(' / ')]).map(norm)}))).catch(()=>{D=null;jn.textContent='候補を読み込めなかった。下の一覧から選んでほしい。';return[]});
 const mark=i=>{cur=i;[...jl.children].forEach((x,n)=>x.setAttribute('aria-selected',n===i));i<0?jq.removeAttribute('aria-activedescendant'):(jq.setAttribute('aria-activedescendant','jo'+i),jl.children[i].scrollIntoView({block:'nearest'}))};
 const show=async()=>{const w=norm(jq.value.trim());if(!w){hit=[];jl.hidden=true;jq.setAttribute('aria-expanded',false);jn.textContent='';return}
  const a=await load();if(norm(jq.value.trim())!==w)return;const sc=x=>x.n.includes(w)?0:x.n.some(y=>y.startsWith(w))?1:w.length>1&&x.n.some(y=>y.includes(w))?2:9;
  hit=a.map(x=>[sc(x),x,Math.min(...x.n.filter(y=>y.includes(w)).map(y=>y.length))]).filter(x=>x[0]<9).sort((x,y)=>x[0]-y[0]||x[2]-y[2]).slice(0,10).map(x=>x[1]);
  jl.innerHTML=hit.map((x,i)=>`<li role="option" id="jo${i}" aria-selected="false">${e(x.j.ja)}<small>${e(x.j.o)}</small></li>`).join('');jl.hidden=!hit.length;jq.setAttribute('aria-expanded',!!hit.length);cur=-1;jn.textContent=hit.length?`候補 ${hit.length}件。Enterで一番上の候補を開く。`:'該当なし。別の表記か、下の一覧から探してほしい。'};
 const open=i=>{if(hit[i])location.href=hit[i].k+'.html'};
 jq.addEventListener('focus',load);jq.addEventListener('input',show);jq.addEventListener('keydown',v=>{if(v.isComposing)return;if(v.key==='ArrowDown'||v.key==='ArrowUp'){if(!hit.length)return;v.preventDefault();jl.hidden=false;mark((cur+(v.key==='ArrowDown'?1:-1)+hit.length)%hit.length)}else if(v.key==='Enter'){v.preventDefault();open(Math.max(cur,0))}else if(v.key==='Escape'){jl.hidden=true;jq.setAttribute('aria-expanded',false)}});
 jl.addEventListener('mousedown',v=>{const l=v.target.closest('li');if(l){v.preventDefault();open([...jl.children].indexOf(l))}});jq.addEventListener('blur',()=>setTimeout(()=>{jl.hidden=true;jq.setAttribute('aria-expanded',false)},150));if(jq.value)show()}
// 7つの升に説明を付ける
const T=['現行法令','官報・公布','最上級審の判例','下級審の判例','議会資料','司法統計','公式の英訳'],G={s2:'公開',s1:'一部',sn:'未調査',sx:'要手動確認',sp:'法域ごと',se:'原文が英語'};
addEventListener('pointerover',v=>{const i=v.target;if(i.tagName==='I'&&i.parentNode.classList?.contains('sp0')&&!i.title){const n=[...i.parentNode.children].indexOf(i);i.title=T[n]+(G[i.className]?'：'+G[i.className]:'')}});
const kd=$('kd');if(kd){kd.hidden=false;let done=0;const f=d=>d.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1年$2月$3日');
 const set=on=>{kd.setAttribute('aria-pressed',on);kd.textContent=on?'確認日と番号を隠す':'確認日と番号を表示';if(on&&!done){done=1;for(const l of document.querySelectorAll('li[data-s]')){const s=document.createElement('span'),{s:id,d,k}=l.dataset,a=document.createElement('a');s.className='md2';s.append(`${id}　最終確認 ${f(d)}${k?k===d?'':`　最終接続成功 ${f(k)}`:'　接続成功の記録なし'}　`);a.href=`https://github.com/okada-law/sekai-no-horitsu/issues/new?template=report.yml&page=${encodeURIComponent(location.origin+location.pathname)}&source=${encodeURIComponent(id+' '+l.querySelector('a').textContent)}`;a.target='_blank';a.rel='noopener';a.textContent='誤りを知らせる';s.append(a);l.append(s)}}document.querySelectorAll('.md2').forEach(x=>x.hidden=!on);try{localStorage.kd=on?1:''}catch{}};
 kd.addEventListener('click',()=>set(kd.getAttribute('aria-pressed')!=='true'));try{if(localStorage.kd)set(true)}catch{}}
const bo=$('bo');if(bo){const f=()=>$('m').classList.toggle('only',bo.checked);bo.addEventListener('change',f);f()}}
