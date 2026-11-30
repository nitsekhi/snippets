(async()=>{
const cp=typeof copy=='function'?copy:null;
const isObj=x=>x&&typeof x=='object';
const process=async(html,src)=>{
let data=null,size=0;const tried=[];
let m=html.match(/[A-Za-z0-9+\/_-]{400,}={0,2}/g)||[];
if(!m.length)m=html.replace(/[\r\n]+\s*/g,'').match(/[A-Za-z0-9+\/_-]{400,}={0,2}/g)||[];
const cands=m.sort((x,y)=>y.length-x.length).slice(0,6);
for(const c of cands){
  let bin;try{bin=Uint8Array.from(atob(c.replace(/-/g,'+').replace(/_/g,'/')),ch=>ch.charCodeAt(0))}catch(e){tried.push('b64 fail len='+c.length);continue}
  for(const fmt of ['gzip','deflate','deflate-raw']){
    try{const txt=await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream(fmt))).text();
      const v=JSON.parse(txt);if(isObj(v)&&txt.length>size){size=txt.length;data=v;tried.push('OK '+fmt+' b64='+c.length+' json='+txt.length)}break}
    catch(e){tried.push(fmt+' fail b64='+c.length+' head='+[...bin.slice(0,3)].join(','))}}
  if(!data){try{const v=JSON.parse(new TextDecoder().decode(bin));if(isObj(v)){data=v;size=bin.length;tried.push('OK plain b64='+c.length)}}catch(e){}}
}
if(!data&&src=='page')return false;
if(!data){console.log('NO DATA FOUND IN FILE. size='+html.length+' candidates='+cands.length+'\n'+tried.join('\n'));return true}
window.__raw=data;
const L=['INDEX size: '+size+' | '+tried.filter(t=>t.startsWith('OK')).join('; ')];
const desc=(v)=>Array.isArray(v)?'array['+v.length+']'+(v.length?' of '+(Array.isArray(v[0])?'array['+v[0].length+']':typeof v[0]):''):isObj(v)?'object{'+Object.keys(v).slice(0,8).join(',')+'}':typeof v+':'+String(v).slice(0,40);
if(Array.isArray(data))L.push('TOP: '+desc(data));else Object.keys(data).slice(0,25).forEach(k=>L.push('KEY '+k+': '+desc(data[k])));
// find tables: arrays of arrays / objects
const tables=[];(function find(o,name,d){if(d>4||!isObj(o))return;
  if(Array.isArray(o)){if(o.length>1&&isObj(o[0]))tables.push([name,o]);return}
  Object.keys(o).forEach(k=>find(o[k],name?name+'.'+k:k,d+1))})(data,'',0);
tables.sort((a,b)=>b[1].length-a[1].length);
tables.slice(0,5).forEach(t=>L.push('TABLE '+(t[0]||'(top)')+' rows='+t[1].length+' sample='+JSON.stringify(t[1][0]).slice(0,160)+' || '+JSON.stringify(t[1][Math.min(t[1].length-1,7)]).slice(0,160)));
// string dictionaries
const dicts=[];(function find(o,name,d){if(d>4||!isObj(o))return;
  if(Array.isArray(o)){if(o.length>1&&typeof o[0]=='string')dicts.push([name,o]);return}
  Object.keys(o).forEach(k=>find(o[k],name?name+'.'+k:k,d+1))})(data,'',0);
dicts.slice(0,5).forEach(t=>L.push('STRINGS '+t[0]+' n='+t[1].length+' sample='+JSON.stringify(t[1].slice(0,4)).slice(0,160)));
let out=[];
if(tables.length){
  let rows=tables[0][1],cols;
  if(!Array.isArray(rows[0])){cols=[...new Set(rows.slice(0,200).flatMap(r=>Object.keys(r)))].filter(k=>!isObj(rows[0][k]));rows=rows.map(r=>cols.map(k=>r[k]))}
  const n=rows.length,w=Math.max(...rows.slice(0,500).map(r=>r.length));
  if(!cols)cols=[...Array(w)].map((_,i)=>'c'+i);
  const isInt=v=>Number.isInteger(v);
  let nameCol=-1,best=0;
  for(let c=0;c<w;c++){let s=0,len=0;for(let i=0;i<n;i+=Math.ceil(n/2000)){if(typeof rows[i][c]=='string'&&rows[i][c]){s++;len+=rows[i][c].length}}if(s>best){best=s;nameCol=c}}
  let idCol=-1;
  for(let c=0;c<w&&idCol<0;c++){const seen=new Set();let ok=true;for(let i=0;i<n;i++){const v=rows[i][c];if(!isInt(v)||seen.has(v)){ok=false;break}seen.add(v)}if(ok)idCol=c}
  const idOf=i=>idCol<0?i:rows[i][idCol];const pos=new Map();for(let i=0;i<n;i++)pos.set(idOf(i),i);
  let parCol=-1,ps=0.9;
  for(let c=0;c<w;c++){if(c==idCol||c==nameCol)continue;let ok=0,tot=0,roots=0,bad=0;
    for(let i=0;i<n;i++){const v=rows[i][c];if(v==null||v===-1||v===''){roots++;continue}tot++;if(!isInt(v)||!pos.has(v)||v===idOf(i)){bad++;continue}if(pos.get(v)<i)ok++}
    if(tot&&roots&&roots<n/2&&bad/tot<0.01){const sc=ok/tot;if(sc>ps){ps=sc;parCol=c}}}
  L.push('GUESS rows='+n+' name='+cols[nameCol]+' id='+(idCol<0?'index':cols[idCol])+' parent='+(parCol<0?'NONE':cols[parCol]));
  const memo=new Map();
  const path=i=>{if(memo.has(i))return memo.get(i);const chain=[];let j=i,g=0;
    while(j!=null&&g++<200){chain.unshift(String(rows[j][nameCol]??''));const p=parCol<0?null:rows[j][parCol];j=(p==null||p===-1||p==='')?null:pos.get(p)}
    memo.set(i,chain);return chain};
  out.push(['Level','Path','Name',...cols].join('\t'));
  for(let i=0;i<n;i++){const ch=nameCol<0?[]:path(i);
    out.push([ch.length,ch.join(' / '),nameCol<0?'':rows[i][nameCol],...rows[i].map(v=>isObj(v)?JSON.stringify(v).slice(0,200):v??'')].map(x=>String(x).replace(/[\t\r\n]+/g,' ')).join('\t'))}
}
window.__hsse=out.join('\n');
let copied=false;try{if(cp&&out.length){cp(window.__hsse);copied=true}}catch(e){}
L.push('RESULT rows: '+Math.max(0,out.length-1)+(copied?' - COPIED, paste into Excel':' - NOT copied: type  copy(__hsse)  and press Enter, then paste into Excel'));
console.log(L.join('\n'));
return true};
window.__hsseProcess=process;
if(await process(document.documentElement.outerHTML,'page'))return;
const bar=document.createElement('div');
bar.style.cssText='position:fixed;top:0;left:0;right:0;z-index:999999;background:#ffe14d;color:#000;padding:18px;font:bold 18px sans-serif;text-align:center;border-bottom:3px solid #000';
bar.innerHTML='STEP 2: click the button and choose your HSSE Explorer.html file &rarr; ';
const inp=document.createElement('input');inp.type='file';inp.accept='.html,.htm';inp.style.fontSize='16px';bar.appendChild(inp);
inp.onchange=async()=>{const f=inp.files[0];if(!f)return;bar.firstChild.textContent='Reading '+f.name+' ('+f.size+' bytes)... wait ';
  const txt=await f.text();console.log('FILE '+f.name+' size='+f.size);await process(txt,'file');
  bar.firstChild.textContent='Finished - look at the Console. ';inp.remove();setTimeout(()=>bar.remove(),8000)};
document.body.appendChild(bar);
console.log('Index is not in the page any more. A YELLOW BAR appeared at the top of the page: click the button there and choose your HSSE Explorer.html file.');
})();
