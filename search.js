fetch('data.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(D=>{const J=D.jur;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tag=l=>(l.status==='要手動確認'?'<span class="t m">要手動確認</span>':l.status==='題名で照合'?'<span class="t g">題名で照合</span>':'')+(l.off!=='公式'?`<span class="t g">${l.off==='未確認'?'運営主体 未確認':e(l.off)}</span>`:'')+(l.fee!=='無料'?`<span class="t g">${l.fee==='未確認'?'料金 未確認':e(l.fee)}</span>`:'');
const A=l=>`<a href="${e(l.url)}" target="_blank" rel="noopener">${e(l.ja)}</a>${l.orig?`<span class="o">${e(l.orig)}</span>`:''}${tag(l)}`;
const LI=(l,j)=>`<li>${j?`<small class="meta">${e(J[l.j].ja)}・${e(D.sections[l.sec])}${l.field?'・'+e(l.field):''}</small>`:''}${A(l)}${l.note?`<div class="n">${e(l.note)}</div>`:''}</li>`;
const Q={t:'',j:'',s:'',c:''};
const find=()=>{if(!Q.t.trim()&&!Q.j&&!Q.s&&!Q.c){document.getElementById('q-n').textContent=`語句を入れるか、条件を選ぶと、結果が表示される。対象は全${new Set(D.links.map(l=>l.url)).size.toLocaleString()}件。`;document.getElementById('q-r').innerHTML='';return}const w=Q.t.toLowerCase().split(/\s+/).filter(Boolean),r=D.links.filter(l=>(!Q.j||l.j===Q.j)&&(!Q.s||l.sec===Q.s)&&(!Q.c||l.status===Q.c)&&w.every(x=>[l.ja,l.orig,l.note,l.field,J[l.j].ja,l.url].join(' ').toLowerCase().includes(x)));
document.getElementById('q-n').textContent=r.length?`${r.length.toLocaleString()}件（一つの法典を複数の分野に載せたものを含む）${r.length>200?'。地域順に200件まで表示中。語句や法域で絞ってほしい。':''}`:'該当なし。語句を短くするか、条件を「すべて」に戻す。';document.getElementById('q-r').innerHTML=r.slice(0,200).map(l=>LI(l,1)).join('')};

for(const k of 'tjsc'){const el=document.getElementById('q-'+k);Q[k]=el.value;el.addEventListener('input',()=>{Q[k]=el.value;find()})}find();
}).catch(()=>{document.getElementById('q-n').textContent='一覧を読み込めなかった。ページを再読み込みするか、国と地域のページから探す。'});
