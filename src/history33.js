// 3.3 synchronous, per-prompt history acceleration. No persistent cache or
// serialized index; never retain a snapshot across an await or another scan.
const history33Performance={enabled:true};
const history33Counters={built:0,hits:0,cold:0,disabled:0,stale:0,malformed:0,board:0,boardFallback:0,boardNaturalFallback:0,emptyArchive:0};
function history33Stats(){return {...history33Counters}}
function history33Begin(c){
 if(!history33Performance.enabled||!Array.isArray(c?.msgs)){history33Counters.disabled++;return null}
 return {active:true,chat:c,source:c.msgs,length:c.msgs.length,epoch:c.epoch,topic:c.topicName||'',lookups:0,index:null}
}
function history33End(ctx){
 if(!ctx)return;ctx.active=false;ctx.index=null;ctx.chat=null;ctx.source=null
}
function history33FindOrigin(c,p,ctx){
 // null = use legacy Array.find; undefined = indexed result genuinely missing.
 if(!history33Performance.enabled){history33Counters.disabled++;return null}
 if(!ctx?.active||ctx.chat!==c||ctx.source!==c.msgs||ctx.length!==c.msgs.length||ctx.epoch!==c.epoch||ctx.topic!==(c.topicName||'')){
   history33Counters.stale++;return null
 }
 if(!ctx.index){
   // Small scans are faster without allocating a Map. Count only actual lookup
   // requests, not all history candidates; build once on the fifth large lookup.
   if(ctx.length<256||++ctx.lookups<5){history33Counters.cold++;return null}
   const map=new Map();
   for(const m of ctx.source){
     if(!m||typeof m!=='object'){history33Counters.malformed++;ctx.active=false;return null}
     const epoch=m.epoch??ctx.epoch;
     // JavaScript Map uses SameValueZero, while the legacy find uses ===.
     if(Number.isNaN(m.id)||Number.isNaN(epoch))continue;
     let epochs=map.get(m.id);if(!epochs){epochs=new Map();map.set(m.id,epochs)}
     // Preserve the first exact hit even when old data contains duplicates.
     if(!epochs.has(epoch))epochs.set(epoch,m)
   }
   ctx.index=map;history33Counters.built++
 }
 const epoch=p.epoch??ctx.epoch;
 history33Counters.hits++;
 return ctx.index.get(p.batch)?.get(epoch)
}
// Task board only consumes the first 50 sorted rows. Keep a bounded heap with
// the exact legacy order: active first, latest timestamp, traversal order for ties.
// Return null for the unchanged old scan/sort on small or nonconforming input.
// V8's stable sort exploits natural runs. On ordinary chronological chats a
// heap can lose that benefit. Inspect a bounded prefix only to choose the path;
// sorting correctness is unchanged, and no sampled data is cached.
function history33NaturalOrder(chats){
 let visited=0,eligible=0,comparisons=0,up=0,down=0;
 sample:for(const c of chats){
   let prev;
   for(const p of c.msgs){
     if(++visited>512)break sample;
     if(!p||typeof p!=='object')return true;
     if(p.author!=='me'||!p.targets?.length||p.epoch!==c.epoch)continue;
     if(typeof p.at!=='number'||!Number.isFinite(p.at))return true;
     if(prev!==undefined){comparisons++;if(p.at>=prev)up++;if(p.at<=prev)down++}
     prev=p.at;if(++eligible>=64)break sample
   }
 }
 return comparisons<24||Math.max(up,down)*10>=comparisons*9
}
function history33TopTasks(chats,jobMap,limit=50){
 const fallback=()=>{history33Counters.boardFallback++;return null};
 if(!history33Performance.enabled||!Array.isArray(chats)||!Number.isInteger(limit)||limit<1||limit>100)return fallback();
 let size=0;for(const c of chats){if(!Array.isArray(c?.msgs))return fallback();size+=c.msgs.length}
 if(size<512)return fallback();
 if(history33NaturalOrder(chats)){history33Counters.boardNaturalFallback++;return fallback()}
 const heap=[];let seq=0;
 const cmp=(a,b)=>Number(!!b.j)-Number(!!a.j)||b.p.at-a.p.at||a.seq-b.seq;
 const swap=(a,b)=>{const v=heap[a];heap[a]=heap[b];heap[b]=v};
 const up=i=>{while(i){const p=(i-1)>>1;if(cmp(heap[p],heap[i])>=0)break;swap(i,p);i=p}};
 const down=i=>{while(true){let k=i,l=i*2+1,r=l+1;if(l<heap.length&&cmp(heap[l],heap[k])>0)k=l;if(r<heap.length&&cmp(heap[r],heap[k])>0)k=r;if(k===i)break;swap(i,k);i=k}};
 for(const c of chats){
   const active=jobMap.get(c.id);
   for(const p of c.msgs){
     if(!p||typeof p!=='object')return fallback();
     if(p.author!=='me'||!p.targets?.length||p.epoch!==c.epoch)continue;
     if(typeof p.at!=='number'||!Number.isFinite(p.at))return fallback();
     const row={c,p,j:active?.origin===p?active:null,seq:seq++};
     if(heap.length<limit){heap.push(row);up(heap.length-1)}
     else if(cmp(row,heap[0])<0){heap[0]=row;down(0)}
   }
 }
 history33Counters.board++;
 return heap.sort(cmp).map(({c,p,j})=>({c,p,j}))
}
// Empty search always matched the old lowercased concatenation, but building
// every archived transcript just to establish that fact is unnecessary.
function history33ArchiveEmpty(record,query){
 if(!history33Performance.enabled||query!==''||!Array.isArray(record?.posts)||!record.posts.every(p=>p!=null))return false;
 history33Counters.emptyArchive++;return true
}
