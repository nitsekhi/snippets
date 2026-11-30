(()=>{const own=li=>[...li.childNodes].filter(n=>!(n.nodeType==1&&/^(UL|OL)$/.test(n.tagName))).map(n=>n.textContent).join(' ').replace(/\s+/g,' ').trim();
const rows=['Level\tPath\tName\tLink'];
document.querySelectorAll('li').forEach(li=>{const path=[];let p=li;while(p){if(p.tagName=='LI')path.unshift(own(p));p=p.parentElement;}
const a=li.querySelector(':scope > a, :scope > span > a');rows.push(path.length+'\t'+path.join(' / ')+'\t'+own(li)+'\t'+(a?a.href:''));});
copy(rows.join('\n'));console.log('Done, rows copied: '+(rows.length-1));})();
