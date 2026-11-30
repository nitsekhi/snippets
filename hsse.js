(()=>{
const NK=['name','title','label','text','filename','fileName','displayName','n','path'];
const LK=['url','href','link','webUrl','fullPath','location'];
const isObj=x=>x&&typeof x=='object';
function walk(o,path,rows,d){
  if(d>60)return;
  if(Array.isArray(o)){o.forEach(x=>{if(typeof x=='string'){const p=[...path,x];rows.push([p.length,p.join(' / '),x,'File',''])}else walk(x,path,rows,d+1)});return}
  if(!isObj(o))return;
  const nk=NK.find(k=>typeof o[k]=='string'&&o[k].trim());
  const kids=Object.keys(o).filter(k=>Array.isArray(o[k])&&o[k].length&&o[k].some(x=>isObj(x)||typeof x=='string'));
  if(nk){
    const name=o[nk].trim(),p=[...path,name];
    const t=String(o.type||o.kind||o.nodeType||'');
    const folder=kids.length>0||/folder|dir/i.test(t)||o.isFolder===true||o.folder===true;
    const lk=LK.find(k=>typeof o[k]=='string');
    rows.push([p.length,p.join(' / '),name,folder?'Folder':'File',lk?o[lk]:'']);
    kids.forEach(k=>walk(o[k],p,rows,d+1));
  }else if(kids.length){kids.forEach(k=>walk(o[k],path,rows,d+1))}
  else{Object.keys(o).forEach(k=>{const v=o[k],p=[...path,k];
    if(isObj(v)){rows.push([p.length,p.join(' / '),k,'Folder','']);walk(v,p,rows,d+1)}
    else rows.push([p.length,p.join(' / '),k,'File',typeof v=='string'?v:''])})}
}
function grab(s,i){const op=s[i],cl=op=='['?']':'}';let dep=0,q=null,esc=false;
  for(let j=i;j<s.length;j++){const c=s[j];
    if(q){if(esc)esc=false;else if(c=='\\')esc=true;else if(c==q)q=null;continue}
    if(c=='"'||c=="'"||c=='`'){q=c;continue}
    if(c==op)dep++;else if(c==cl){dep--;if(!dep)return s.slice(i,j+1)}}
  return null}
function parse(t){try{return JSON.parse(t)}catch(e){}try{return Function('return ('+t+')')()}catch(e){}return null}
const cands=[];
document.querySelectorAll('script').forEach(sc=>{const s=sc.textContent;if(!s)return;
  const whole=parse(s.trim());if(isObj(whole))cands.push(whole);
  const re=/(?:=|:|\()\s*([\[{])/g;let m;
  while((m=re.exec(s))){const i=m.index+m[0].length-1,b=grab(s,i);
    if(b&&b.length>50){const v=parse(b);if(isObj(v))cands.push(v);re.lastIndex=i+b.length}}});
const fr=document.createElement('iframe');fr.style.display='none';document.body.appendChild(fr);
const base=new Set(Object.keys(fr.contentWindow));fr.remove();
Object.keys(window).filter(k=>!base.has(k)).forEach(k=>{try{const v=window[k];if(isObj(v)&&!(v instanceof Node)&&v!==window)cands.push(v)}catch(e){}});
let best=[];
cands.forEach(c=>{const r=[];try{walk(c,[],r,0)}catch(e){}if(r.length>best.length)best=r});
let src='data';
if(best.length<5){
  const own=el=>[...el.childNodes].filter(n=>!(n.nodeType==1&&/^(UL|OL|DETAILS|DIV)$/.test(n.tagName))).map(n=>n.textContent).join(' ').replace(/\s+/g,' ').trim();
  const r=[];
  document.querySelectorAll('summary, details a, details li, li').forEach(el=>{
    if(el.tagName=='A'&&el.closest('summary'))return;
    const path=[];let p=el;
    while(p){if(p.tagName=='LI')path.unshift(own(p));else if(p.tagName=='DETAILS'&&p!==el.closest('summary')?.parentElement){const s=p.querySelector(':scope > summary');if(s)path.unshift(s.textContent.replace(/\s+/g,' ').trim())}p=p.parentElement}
    const name=el.tagName=='SUMMARY'?el.textContent.replace(/\s+/g,' ').trim():el.tagName=='LI'?own(el):el.textContent.trim();
    if(el.tagName=='SUMMARY')path.push(name);else if(el.tagName=='A')path.push(name);
    const a=el.tagName=='A'?el:el.querySelector(':scope > a');
    r.push([path.length,path.join(' / '),name,el.tagName=='SUMMARY'?'Folder':'',a?a.href:''])});
  if(r.length>best.length){best=r;src='page'}
}
if(best.length<5){
  const tags={};document.querySelectorAll('*').forEach(e=>tags[e.tagName]=(tags[e.tagName]||0)+1);
  console.log('NOT FOUND. Please take a photo of this:');
  console.log(JSON.stringify(tags));
  document.querySelectorAll('script').forEach((s,i)=>console.log('script '+i+' len='+s.textContent.length+': '+s.textContent.slice(0,300)));
  console.log('globals: '+Object.keys(window).filter(k=>!base.has(k)).join(', '));
  console.log('text: '+(document.body.innerText||document.body.textContent).slice(0,300));
  return}
const seen=new Set(),out=['Level\tPath\tName\tType\tLink'];
best.forEach(r=>{const key=r[1]+'|'+r[3];if(seen.has(key))return;seen.add(key);out.push(r.map(x=>String(x).replace(/[\t\r\n]+/g,' ')).join('\t'))});
copy(out.join('\n'));console.log('Done ('+src+'), rows copied: '+(out.length-1));
})();
