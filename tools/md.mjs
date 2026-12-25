// 報告と基準の文書（Markdown）をHTMLにする小さな変換。見出し、箇条書き、番号付き、表、引用、段落、強調、リンクだけを扱う。
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const inl=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(_,t,u)=>/^(https?:|[\w-]+\.html)/.test(u)?`<a href="${u}"${/^http/.test(u)?' target="_blank" rel="noopener"':''}>${t}</a>`:t);
export const md=t=>{const L=t.replace(/\r/g,'').split('\n'),o=[];let i=0;const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(x=>inl(x.trim()));
 while(i<L.length){const l=L[i];let m;
  if(!l.trim()){i++;continue}
  if(m=/^(#{1,4}) (.*)/.exec(l)){o.push(`<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`);i++;continue}
  if(/^\|/.test(l)){const h=cells(l);i+=2;const r=[];while(i<L.length&&/^\|/.test(L[i]))r.push(cells(L[i++]));o.push(`<div class="scroll" tabindex="0" role="region" aria-label="表"><table class="md"><thead><tr>${h.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map(y=>`<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);continue}
  if(/^(- |\d+\. )/.test(l)){const ol=/^\d/.test(l),re=ol?/^\d+\. /:/^- /,r=[];while(i<L.length&&re.test(L[i]))r.push(inl(L[i++].replace(re,'')));o.push(`<${ol?'ol':'ul'} class="mdl">${r.map(x=>`<li>${x}</li>`).join('')}</${ol?'ol':'ul'}>`);continue}
  if(/^```/.test(l)){const r=[];i++;while(i<L.length&&!/^```/.test(L[i]))r.push(esc(L[i++]));i++;o.push(`<pre tabindex="0">${r.join('\n')}</pre>`);continue}
  if(/^> /.test(l)){const r=[];while(i<L.length&&/^> /.test(L[i]))r.push(inl(L[i++].slice(2)));o.push(`<blockquote>${r.join('<br>')}</blockquote>`);continue}
  const r=[];while(i<L.length&&L[i].trim()&&!/^(#|\||- |\d+\. |> |```)/.test(L[i]))r.push(inl(L[i++]));o.push(`<p>${r.join('')}</p>`)}
 return o.join('\n')};
