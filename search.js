// 全件検索。条件はアドレスに残る。
fetch('search.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(D=>{const $=i=>document.getElementById(i),F=$('sf'),N=$('q-n'),R=$('q-r'),M=$('q-m'),U=$('q-u'),KEY=['q','j','f','s','o','b','c'],STEP=100,e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),J=D.jur,S=Object.keys(D.sections);
// 分野と種類の言い換え。登録名にない語でも、その分野を探せるようにする。
const FX={'執行・倒産':'強制執行 民事執行 破産 民事再生 会社更生','民事訴訟':'民訴 仲裁 証拠','刑事訴訟':'刑訴','行政法・行政訴訟':'行政裁判 情報公開','民法・家族・相続':'物権 財産法 離婚 親子','商法・会社':'商事 株式','国際私法':'抵触法 準拠法 国際裁判管轄','外国人法':'入管 移民 国籍 難民','個人データ':'個人情報 プライバシー データ保護 GDPR','知的財産':'著作権 特許 商標 知財','競争':'独占禁止 独禁法 反トラスト','裁判所・法曹':'弁護士 裁判官 検察 司法制度','労働':'雇用'},SX={case:'判例 判決 裁判例',leg:'官報 議会 立法 法案',org:'裁判所 検察 司法機関',stat:'司法統計 統計',eng:'英語 英訳',term:'用語集 辞書',law:'法令 法令集 データベース'};
const name=new Map();for(const[k,j]of Object.entries(J))for(const x of[j[0],j[1],j[2],...j[3],...j[1].split(' / ')]){const n=norm(x);if(n)name.has(n)?name.get(n).add(k):name.set(n,new Set([k]))}
for(const s of name.values())for(const[k,j]of Object.entries(J))if(s.has(j[4])&&k.includes('-'))s.add(k);
const H=D.links.map(l=>{const f=D.fields[l[3]]||'';return norm([l[5],l[6],l[8],f,FX[f]||'',D.sections[S[l[2]]],SX[S[l[2]]]||'',J[l[1]][0],J[l[1]][5],l[9],l[15]].join(' '))+' '+l[7].toLowerCase()});
let n=STEP,res=[];
const li=l=>{const at=D.lite.includes(l[1])&&S[l[2]]!=='acts'?'law':S[l[2]],f=D.fields[l[3]],off=l[9]==='公式'?'':`<span class="t g">${l[10]==='未確認'?'運営主体 未確認':e(l[10])}</span>`,s=D.status[l[12]];return `<li><small class="meta"><a href="${l[1]}.html#sec-${at}">${e(J[l[1]][0])}</a>・${e(D.sections[S[l[2]]])}${f?`・<a href="field-${D.file[f]}.html">${e(f)}</a>`:''}</small><a href="${e(l[7])}" target="_blank" rel="noopener">${e(l[5])}</a>${l[6]?`<span class="o" dir="auto">${e(l[6])}</span>`:''}${l[4]&&l[4]!=='関連'?`<span class="t r">${l[4]}</span>`:''}${off}${l[11]!=='無料'?`<span class="t g">${l[11]==='未確認'?'料金 未確認':e(l[11])}</span>`:''}${l[12]===0?'<span class="c1" role="img" aria-label="接続確認済み">✓</span>':`<span class="t c${l[12]+1}">${s==='題名照合済み'?'題名照合':s}</span>`}${l[8]?`<div class="n">${e(l[8])}</div>`:''}<span class="md2">${l[0]}　最終確認 ${l[13].replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1年$2月$3日')}</span></li>`};
const draw=()=>{R.innerHTML=res.slice(0,n).map(li).join('');M.hidden=res.length<=n;M.textContent=`続きを表示（残り${(res.length-n).toLocaleString()}件）`};
const find=push=>{const q=Object.fromEntries(KEY.map(k=>[k,F.elements[k].value.trim()])),any=KEY.some(k=>q[k]);U.hidden=!any;
 const u=new URLSearchParams(KEY.filter(k=>q[k]).map(k=>[k,q[k]])).toString();if(push)history.replaceState(null,'',u?'?'+u:location.pathname);
 if(!any){N.textContent=`語句を入れるか、条件を選ぶと、結果が表示される。対象は${new Set(D.links.map(l=>l[0])).size.toLocaleString()}件。`;R.innerHTML='';M.hidden=true;return}
 const w=q.q.split(/[\s　]+/).filter(Boolean),js=[],ws=[];for(const x of w){const y=norm(x);if(!y)continue;name.has(y)?js.push([x,name.get(y)]):ws.push(y)}
 const T=ws.map(y=>/^[a-z]{1,3}$/.test(y)?(r=>s=>r.test(s))(new RegExp('(^|[^a-z])'+y+'([^a-z]|$)')):s=>s.includes(y));
 res=[];D.links.forEach((l,i)=>{if((!q.j||l[1]===q.j)&&(!q.f||D.fields[l[3]]===q.f)&&(!q.s||S[l[2]]===q.s)&&(!q.b||l[4]===q.b)&&(!q.c||D.status[l[12]]===q.c)&&(!q.o||(q.o==='英1'?l[14]&&l[9]!=='非公式':q.o==='英0'?l[14]&&l[9]==='非公式':l[9]===q.o))&&js.every(x=>x[1].has(l[1]))&&T.every(t=>t(H[i])))res.push(l)});
 if(ws.length){const sc=l=>{const a=norm(l[5]+l[6]);return ws.every(y=>a.includes(y))?0:1};res=res.map((l,i)=>[sc(l),i,l]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2])}
 const src=new Set(res.map(l=>l[0])).size;N.textContent=res.length?`${res.length.toLocaleString()}件${src<res.length?`（同じ資料を複数の分野に載せたものを含む。重複を除くと${src.toLocaleString()}件）`:''}。${js.length?js.map(x=>`「${x[0]}」`).join('')+'は国・地域の名として絞り込んだ。':''}`:'該当なし。語句を短くするか、条件を「すべて」に戻す。未収録という意味で、その国に法律や資料がないという意味ではない。';n=STEP;draw()};
const set=()=>{const u=new URLSearchParams(location.search);for(const k of KEY){F.elements[k].value=u.get(k)||'';if(F.elements[k].selectedIndex===-1)F.elements[k].value=''}find()};
let t;F.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>find(1),120)});F.addEventListener('submit',v=>{v.preventDefault();find(1)});
M.addEventListener('click',()=>{n+=STEP;draw()});$('q-x').addEventListener('click',()=>{for(const k of KEY)F.elements[k].value='';find(1);F.elements.q.focus()});
$('q-l').addEventListener('click',async v=>{try{await navigator.clipboard.writeText(location.href);v.target.textContent='写した'}catch{v.target.textContent='画面上のアドレスを写してほしい'}setTimeout(()=>v.target.textContent='この検索結果のアドレスを写す',2500)});
addEventListener('popstate',set);set();
}).catch(x=>{console.error(x);document.getElementById('q-n').textContent='一覧を読み込めなかった。ページを再読み込みするか、国と地域のページから探す。'});
