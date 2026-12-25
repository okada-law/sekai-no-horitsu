(async()=>{const Q=(await(await fetch('https://raw.githubusercontent.com/okada-law/sekai-no-horitsu/link-check/q3.json?'+Date.now())).json());
const H=[...new Set(Q.map(l=>l[2].split('/').slice(0,3).join('/')))],bad=[],n=H.length;
const f=async()=>{for(let u;u=H.shift();){try{await fetch(u+'/',{mode:'no-cors',signal:AbortSignal.timeout(12000)})}catch(e){bad.push(u.slice(8)+(e.name=='TimeoutError'?':T':''))}}};
await Promise.race([Promise.all(Array.from({length:16},f)),new Promise(r=>setTimeout(r,43e3))]);return n+' left'+H.length+' bad: '+bad.join(' ')})()
