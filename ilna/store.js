// 저장소 연결: Supabase (키는 공개용이라 페이지에 넣어도 됩니다)
{
const CF=window.ILNA||{},API=CF.url,H={apikey:CF.key},C={weeks:{},photos:{}},L={weeks:[],photos:[]};let loaded=false,wr=0,seq=0;
const isO=v=>v&&typeof v==='object'&&!Array.isArray(v),mix=(a,b)=>{const o={...(isO(a)?a:{})};for(const k in b)o[k]=isO(b[k])?mix(o[k],b[k]):b[k];return o};
const put=(p,d)=>{const[c,id]=p.split('/');if(!C[c])return;if(d)C[c][id]=d;else delete C[c][id]};
const emit=c=>{const s={docs:Object.entries(C[c]).map(([id,d])=>({id,exists:true,data:()=>d})),metadata:{fromCache:!loaded,hasPendingWrites:false}};L[c].forEach(f=>f(s))};
const keep=()=>{try{localStorage.setItem('ilna-cache',JSON.stringify(C))}catch{}};
const req=async(path,o={},again=1)=>{try{const r=await fetch(API+path,{...o,headers:{...H,...o.headers}});if(!r.ok)throw Object.assign(new Error('HTTP '+r.status),{code:r.status>=500?'unavailable':r.status===413?'quota_exceeded':'refused'});return r}catch(e){if(again&&e.code!=='refused'&&e.code!=='quota_exceeded'){await new Promise(z=>setTimeout(z,1200));return req(path,o,again-1)}throw Object.assign(e,{code:e.code||'unavailable'})}};
const all=async()=>{const o={};for(let at=0;;at+=1000){const a=await(await req('/rest/v1/docs?select=path,data&order=path&limit=1000&offset='+at,{cache:'no-store'},0)).json();a.forEach(x=>o[x.path]=x.data);if(a.length<1000)return o}};
const write=async ops=>{wr++;seq++;try{const body=JSON.stringify({ops}),docs=await(await req('/rest/v1/rpc/ilna_write',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:body.length<50000})).json();for(const p in docs)put(p,docs[p]);keep();for(const c of new Set(ops.map(o=>o.path.split('/')[0])))emit(c)}finally{wr--;seq++}};
const load=async()=>{if(!API||wr)return;const at=seq;try{const docs=await all();if(at!==seq||wr)return;const N={weeks:{},photos:{}};for(const p in docs){const[c,id]=p.split('/');if(N[c])N[c][id]=docs[p]}const same=loaded&&JSON.stringify(N)===JSON.stringify(C);C.weeks=N.weeks;C.photos=N.photos;loaded=true;keep();if(!same){emit('photos');emit('weeks')}}catch{if(!loaded)setTimeout(load,4000)}};
try{const j=JSON.parse(localStorage.getItem('ilna-cache'));if(j?.weeks&&j?.photos)Object.assign(C,j)}catch{}
const doc=p=>({get:async()=>{const[c,id]=p.split('/');return{exists:!!C[c][id],data:()=>C[c][id]}},set:d=>write([{op:'set',path:p,data:d}]),update:d=>write([{op:'update',path:p,data:d}]),delete:()=>write([{op:'delete',path:p}])});
const db={doc,collection:c=>({limit:()=>({onSnapshot:f=>{L[c].push(f);if(loaded||Object.keys(C[c]).length)emit(c)}}),add:d=>doc(c+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)).set(d)}),
  batch:async N=>{const ops=Object.entries(N).map(([k,b])=>b?{op:'set',path:'weeks/'+k,data:b}:{op:'delete',path:'weeks/'+k});for(let i=0;i<ops.length;i+=60)await write(ops.slice(i,i+60))}};
const assets={upload:async b=>{const id=Date.now().toString(36)+[...crypto.getRandomValues(new Uint8Array(12))].map(x=>(x%36).toString(36)).join('');await req('/storage/v1/object/photos/'+id+'.jpg',{method:'POST',headers:{'Content-Type':'image/jpeg','cache-control':'max-age=31536000'},body:b},0);return{id}},delete:id=>req('/storage/v1/object/photos/'+id+'.jpg',{method:'DELETE'},0)};
const user={canEdit:async()=>true,can:async()=>true};
window.claude={use:async n=>API?({db,assets,user})[n]||null:null};
load();setInterval(()=>document.hidden||load(),20000);document.addEventListener('visibilitychange',()=>document.hidden||load());
}
