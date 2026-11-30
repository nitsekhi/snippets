(()=>{console.clear();
const c=s=>String(s).replace(/\s+/g,' ');
const L=[];
L.push('HTML size: '+document.documentElement.outerHTML.length);
const sc=[...document.querySelectorAll('script')];
sc.forEach((s,i)=>L.push('S'+i+' type='+(s.type||'-')+' src='+(s.src||'-')+' len='+s.textContent.length+' | '+c(s.textContent.slice(0,150))));
const big=sc.slice().sort((a,b)=>b.textContent.length-a.textContent.length)[0];
if(big){const t=big.textContent,m=Math.floor(t.length/2);L.push('MID: '+c(t.slice(m,m+250)));L.push('END: '+c(t.slice(-200)));
  const f=t.match(/fetch\([^)]{0,120}\)|XMLHttpRequest|indexedDB|atob\(|DecompressionStream|pako|JSON\.parse\([^)]{0,60}\)/g);L.push('CALLS: '+(f?[...new Set(f)].slice(0,8).join(' ; '):'none'));}
L.push('RES: '+performance.getEntriesByType('resource').map(r=>r.name.split('/').pop()).slice(0,10).join(', '));
const t={};document.querySelectorAll('body *').forEach(e=>t[e.tagName]=(t[e.tagName]||0)+1);L.push('TAGS: '+JSON.stringify(t));
const el=document.querySelector('[onclick],[data-path],[class*=folder],[class*=tree],[class*=node],[class*=row],[class*=item]');
L.push('EL: '+(el?c(el.outerHTML.slice(0,250)):'none'));
console.log(L.join('\n'));})();
