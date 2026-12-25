// 地球儀の枠、右の窓、国名の検索、色分けの切り替え。
// 使い方: import {mount} from './globe/globe-ui.js'; mount(要素,{data:'jurisdictions.json',map:'globe/',site:''})
import {Globe,COLORS} from './globe.js';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EU=['at','be','bg','cy','cz','de','dk','ee','es','fi','fr','gr','hr','hu','ie','it','lt','lu','lv','mt','nl','pl','pt','ro','se','si','sk'];
const STATE={'2':'公式サイトで公開','1':'一部を公開',n:'未調査',x:'要手動確認',e:'原文が英語',p:'法域ごと'};
const get=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()};
const norm=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s・=\-]/g,'');

// layers: 追加の表示モード。[{id,label,note,cats:{記号:{label,color}},v:{法域:記号}}] を渡すと、公開状況の後ろに並ぶ
export async function mount(root,{data,map,site='',layers=[]}){
  const S=await get(data),J=S.jur,kids={};for(const j in J)if(J[j].p)(kids[J[j].p]||=[]).push(j);
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches,$=q=>root.querySelector(q);
  const link=(j,h='')=>E(site+j+'.html'+h),name=j=>J[j]?.ja.replace(/（.*?）/g,'')||j,date=s=>{const[y,m,d]=s.split('-');return`${y}年${+m}月${+d}日`};
  const modes=[{id:'base',label:'基本'},...S.cols.map((c,i)=>({id:'open'+i,label:c,i})),...layers];
  root.innerHTML=`<div class="g-modes" role="radiogroup" aria-label="地球儀の色分け">${modes.map((m,i)=>`<button type="button" role="radio" data-m="${i}" aria-checked="${!i}" tabindex="${i?-1:0}">${E(m.label)}</button>`).join('')}</div>
<div class="g-main"><div class="g-stage"><canvas tabindex="0" role="application" aria-label="地球儀。矢印キーで回転、プラスとマイナスで拡大と縮小、0で最初の位置に戻る。国を選ぶには国名の検索欄も使える"> </canvas><canvas class="g-top" aria-hidden="true"></canvas><div class="g-tip" hidden></div><p class="g-hint" hidden>地球儀を一度押すと、ホイールで拡大できる</p>
<div class="g-now" hidden><b></b><button type="button" data-a="card">概要を見る</button></div>
<div class="g-tools"><button type="button" data-a="in" aria-label="拡大">＋</button><button type="button" data-a="out" aria-label="縮小">－</button><button type="button" data-a="spin">自転させる</button><button type="button" data-a="flat" aria-pressed="false">平面図</button><button type="button" data-a="home">最初の位置</button></div></div>
<div class="g-side"><div class="g-find"><label for="g-q">国・地域を探す</label><input id="g-q" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="g-l" aria-autocomplete="list" placeholder="例：ツバル、Tuvalu、tv"><ul id="g-l" role="listbox" hidden></ul></div><div class="g-card" aria-live="polite"></div></div></div>
<div class="g-key"></div>`;
  const tip=$('.g-tip'),card=$('.g-card'),input=$('#g-q'),list=$('#g-l');let mode=0,cur=null,hintT;
  const code=(j,i)=>J[j]?.open?.[i]??'',usState=j=>/^us-/.test(j);
  const catLabel=(m,j)=>m.v?m.cats[m.v[j]]?.label||'':STATE[code(j,m.i)]||'';
  const G=new Globe($('canvas'),{top:$('.g-top'),still,name,family:j=>!!j&&(j==='us'||j==='gb'||usState(j)||/^gb-/.test(j)||j==='tz-znz'),
    onpick:g=>pick(g),onspin:b=>$('[data-a=spin]').textContent=b?'自転を止める':'自転させる',
    onhint(){const h=$('.g-hint');h.hidden=false;clearTimeout(hintT);hintT=setTimeout(()=>h.hidden=true,1800)},
    onhover(g,q){if(!g){tip.hidden=true;return}const m=modes[mode],l=mode&&g.t==='j'?catLabel(m,g.j):'';
      tip.innerHTML=`<b>${E(g.t==='j'?J[g.j]?.ja:g.n)}</b>${g.t==='d'?'<span>帰属に争いのある地域</span>':g.t==='u'?'<span>未収録</span>':l?`<span>${E(l)}</span>`:mode?'':`<span>${J[g.j]?.n??0}件</span>`}`;
      tip.hidden=false;const w=tip.offsetWidth;tip.style.left=Math.max(4,Math.min(G.w-w-4,q[0]-w/2))+'px';tip.style.top=(q[1]>70?q[1]-tip.offsetHeight-12:q[1]+18)+'px'}});
  root.globe=G;

  const chips=(t,a)=>a.length?`<div class="g-rel"><h3>${t}</h3><div>${a.map(j=>`<button type="button" data-j="${E(j)}">${E(name(j))}</button>`).join('')}</div></div>`:'';
  const start=()=>{const n=Object.keys(J).filter(j=>!usState(j)&&!J[j].p).length;
    card.innerHTML=`<h2>国・地域を選ぶと、ここに概要が出る</h2><p>回すには地球儀を動かす。小さな国と島は点で示した。拡大すると、アメリカの州とイギリスの法域も選べる。</p><button type="button" class="g-go" data-a="any">どこかの国へ行く</button>`};
  const show=j=>{const d=J[j],s=d.secs||{},st=d.open?.length;
    const btn=(sec,t)=>s[sec]?`<a href="${link(j,'#sec-'+sec)}">${t}<small>${s[sec]}件</small></a>`:`<span class="off">${t}<small>収録なし</small></span>`;
    card.innerHTML=`<h2>${E(d.ja)}</h2>${d.o&&d.o!==d.ja?`<p class="o">${E(d.o)}</p>`:''}
<dl><div><dt>収録資料</dt><dd>${d.n}件</dd></div>${d.sys?`<div><dt>法体系</dt><dd>${E(d.sys)}</dd></div>`:''}${d.lang?`<div><dt>使用言語</dt><dd>${E(d.lang)}</dd></div>`:''}${d.checked?`<div><dt>最終確認日</dt><dd>${date(d.checked)}</dd></div>`:''}</dl>
${st?`<ul class="g-open">${S.cols.map((c,i)=>`<li class="${modes[mode].i===i?'now':''}"><i class="k k-${E(code(j,i))}"></i><span>${E(c)}</span><b>${E(STATE[code(j,i)]||'')}</b></li>`).join('')}</ul>`:'<p class="o">公開状況の7項目は、この法域では評価していない。</p>'}
<a class="g-go" href="${link(j)}">この国・地域の法律情報を見る</a><div class="g-two">${btn('case','判例情報を見る')}${btn('stat','司法統計を見る')}</div>
${d.p&&J[d.p]?chips('関係のある法域',[d.p]):''}${chips(j==='us'?'州など':'関連する法域',kids[j]||[])}${j==='eu'?chips('加盟27か国',EU):usState(j)?'':chips('周辺の国・地域',G.near(j,8))}`;
    card.scrollTop=0};
  const other=g=>{card.innerHTML=`<h2>${E(g.n)}</h2>${g.t==='d'?'<p>帰属に争いがあるため、地図の上では特定の国・地域に割り当てていない。</p>':'<p>まだ収録していない。</p>'}${chips('関係する国・地域',g.rel.filter(j=>J[j]))}`};
  function choose(j,{fly=true,hash=true}={}){if(!J[j])return;cur=j;G.select(j,j==='eu'?EU:[]);show(j);now(J[j].ja);if(fly)G.fly(j);
    if(usState(j)||j==='us'||/^gb/.test(j)||/^tz/.test(j))sub();
    if(hash)try{history.replaceState(null,'','#'+j)}catch{}root.dispatchEvent(new CustomEvent('globe:select',{detail:j}))}
  function pick(g){if(!g){return}if(g.t==='j')choose(g.j);else{cur=null;G.select('');other(g);now(g.n)}}
  function now(t){const n=$('.g-now');n.hidden=!t;n.firstChild.textContent=t||''}

  // 色分け
  const setMode=i=>{mode=i;const m=modes[i];root.querySelectorAll('.g-modes button').forEach((b,k)=>{b.setAttribute('aria-checked',k===i);b.tabIndex=k===i?0:-1});
    if(m.cats)for(const k in m.cats)COLORS['L'+k]=m.cats[k].color;
    G.setValue(!i?null:m.v?j=>m.v[j]?'L'+m.v[j]:'':j=>code(j,m.i));if(cur)show(cur);
    const top=Object.keys(J).filter(j=>J[j].open?.length&&!usState(j)),cnt={};if(m.i!=null)for(const j of top){const c=code(j,m.i);cnt[c]=(cnt[c]||0)+1}
    $('.g-key').innerHTML=!i?`<ul><li><i class="k k-on"></i>収録している国・地域</li><li><i class="k k-off"></i>未収録、または帰属に争いのある地域</li><li><i class="k k-pt"></i>小さな国・島</li></ul>`
      :m.cats?`<ul>${Object.entries(m.cats).map(([k,c])=>`<li><i class="k" style="background:${E(c.color)}"></i>${E(c.label)}</li>`).join('')}<li><i class="k k-off"></i>該当なし</li></ul>${m.note?`<p>${E(m.note)}</p>`:''}`
      :`<ul>${['2','1','n','x','e','p'].filter(k=>cnt[k]).map(k=>`<li><i class="k k-${k}"></i>${STATE[k]}<b>${cnt[k]}</b></li>`).join('')}<li><i class="k k-off"></i>評価の対象外</li></ul><p>色は、このサイトの調査で確かめられた範囲を示す。<b>未調査は「公開していない」という意味ではない。</b>国の順位や透明性の評価でもない。数は${top.length}の国・地域と法域の内訳。</p>`};
  $('.g-modes').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setMode(+b.dataset.m)});
  $('.g-modes').addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();setMode((mode+d+modes.length)%modes.length);root.querySelectorAll('.g-modes button')[mode].focus()}});

  // 国名の検索
  const keys=Object.keys(J).map(j=>({j,k:[J[j].ja,J[j].o,J[j].en,...(J[j].alias||[])].map(norm).filter(Boolean)}));let found=[],at=-1;
  const find=()=>{const q=norm(input.value);at=-1;found=!q?[]:keys.map(x=>[x.j,x.j===input.value.trim().toLowerCase()?-1:Math.min(...x.k.map(k=>k===q?0:k.startsWith(q)?1:k.includes(q)?2:9))]).filter(x=>x[1]<9).sort((a,b)=>a[1]-b[1]).slice(0,8).map(x=>x[0]);
    list.innerHTML=found.map((j,i)=>`<li role="option" id="g-o${i}" data-j="${E(j)}">${E(J[j].ja)}<small>${E(J[j].o)}</small></li>`).join('')||(q?'<li class="none">該当する国・地域がない</li>':'');list.hidden=!q;input.setAttribute('aria-expanded',!!q)};
  const take=j=>{input.value='';find();choose(j)};
  input.addEventListener('input',find);input.addEventListener('blur',()=>setTimeout(()=>list.hidden=true,150));input.addEventListener('focus',find);
  input.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Enter'&&found.length){e.preventDefault();take(found[Math.max(0,at)])}
    else if(e.key==='Escape'){input.value='';find()}
    else if(/^Arrow(Up|Down)$/.test(e.key)&&found.length){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+found.length)%found.length;[...list.children].forEach((l,i)=>l.setAttribute('aria-selected',i===at));input.setAttribute('aria-activedescendant','g-o'+at)}});
  list.addEventListener('pointerdown',e=>{const l=e.target.closest('[data-j]');if(l){e.preventDefault();take(l.dataset.j)}});
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
    if(b.dataset.j)choose(b.dataset.j);else if(a==='in')G.zoom(1.5);else if(a==='out')G.zoom(1/1.5);else if(a==='home'){cur=null;G.select('');start();now('');G.home()}
    else if(a==='spin')G.setSpin(!G.spin);else if(a==='flat'){G.setSpin(false);G.setFlat(!G.flat);b.setAttribute('aria-pressed',G.flat)}
    else if(a==='card')card.scrollIntoView({behavior:still?'auto':'smooth',block:'start'});
    else if(a==='any'){const l=G.dots.filter(j=>j!==cur);choose(l[Math.random()*l.length|0])}});

  start();setMode(0);
  let subP;const sub=()=>subP||=get(map+'globe-map-sub.json').then(t=>{G.setMap('sub',t);if(cur&&!G.at?.[cur]&&G.subAt[cur])G.fly(cur)}).catch(()=>{subP=null});
  G.o.ondraw=g=>{if(g.v.k>2)sub()};
  G.setMap('coarse',await get(map+'globe-map-coarse.json'));
  const byHash=()=>{const h=location.hash.slice(1);if(J[h]&&h!==cur){choose(h,{hash:false});return true}};
  // 開いたときから自転させる。動きを減らす設定の端末では、半分の速さにする（globe.js の tick）
  if(!byHash())G.setSpin(true);addEventListener('hashchange',byHash);
  // 細かい地図は、最初の表示のあとで読む
  setTimeout(()=>get(map+'globe-map-fine.json').then(t=>G.setMap('fine',t)).catch(()=>{}),400);
  return{choose,setMode,globe:G};
}
