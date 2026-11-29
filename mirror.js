const E=__ENGLISH__, englishName={akiva:'Gilyon HaShas',rif:'Rif',rashi:'Rashi',tos:'Tosafos'}, enFolio={'ב.':'2a','ב ע״ב':'2b','ג ע״א':'3a','ג ע״ב':'3b'};
function mirror(sheets){
 const hits=new Map();
 sheets.forEach((sheet,index)=>{
  for(const p of sheet.querySelectorAll('.band .copy > p')){
   const unit=p.dataset.unit;
   if(!unit)throw Error('Missing Hebrew passage identifier');
   const band=p.closest('.band');
   const d={index,from:+p.dataset.from,len:+p.dataset.len,x:parseFloat(band.style.left),w:parseFloat(band.style.width)};
   if(!hits.has(unit))hits.set(unit,[]);
   hits.get(unit).push(d);
  }
 });
 const allot=sheets.map(()=>[]);
 for(const [unit,where] of hits){
  if(!E.bank[unit])throw Error('Missing translation '+unit);
  if(E.bank[unit].length===0)continue;
  const indices=[...new Set(where.map(r=>r.index))];
  if(indices.length>1&&unit.startsWith('tos:')){
   const first=indices[0],follow=indices[1],rows=E.bank[unit];
   allot[first].push({unit,rows:rows.map(r=>({heading:r.heading,text:''})),where:where.find(x=>x.index===first)});
   const rest=where.filter(x=>x.index!==first).sort((a,b)=>b.len-a.len)[0]??where.find(x=>x.index===follow);
   allot[rest.index].push({unit,rows:rows.map(r=>({heading:'Continued: '+r.heading,text:r.text})),where:rest});
   continue;
  }
  if(indices.length>1){
   const split=E.splits[unit]?.[where.find(x=>x.index===indices[1]).from];
   if(split && indices.length===2){
    indices.forEach((i,j)=>allot[i].push({unit,rows:Array.isArray(split[j])?split[j]:[split[j]],where:where.find(x=>x.index===i)}));continue;
   }
  }
  // A paragraph that has no reliable clause boundary is translated intact on the
  // spread with the greatest share of its source, never duplicated or split by line.
  const count=i=>where.filter(x=>x.index===i).reduce((n,x)=>n+x.len,0);
  const best=indices.reduce((a,b)=>count(a)>=count(b)?a:b);
  allot[best].push({unit,rows:E.bank[unit],where:where.find(x=>x.index===best)});
 }
 const audit=[];
 for(const [index,he] of sheets.entries()){
  const s=mk('article','sheet english-sheet');s.lang='en';s.dataset.sourcePage=index;
  margins(s,+he.dataset.marginRight,+he.dataset.marginLeft);
  const title=mk('div','mast');title.append(mk('span','chapter-frame','From What Time? · Chapter One · Berakhot'));
  title.append(mk('span','folio',enFolio[he.dataset.originalDaf]||'2a'));
  if(index)title.append(mk('span','kicker','Continued '+(index+1)));
  if(q('heading').checked)s.append(title);
  if(!index)s.append(mk('div','opening','From What Time?'));
  const flows=[mk('aside','en-note-left'),mk('aside','en-note-right')];
  const commentaryOnly=he.dataset.contentLayout==='commentary-only';
  const flow=mk('div','en-flow'+(index?'':' en-first')+(commentaryOnly?' en-commentary-only':''));
  if(commentaryOnly)s.dataset.contentLayout='commentary-only';
  const noteBlock=(title,cl='')=>{const e=mk('div','en-note '+cl);e.append(mk('h2','label',title));return e;};
  const sideBlocks=new Map(), main=[];
  for(const item of allot[index]){
   const k=item.unit.split(':')[0];
   if(k==='main'){main.push(item);continue;}
   const wasRight=commentaryOnly||item.where.x+item.where.w/2>(paperOptions().width+ +he.dataset.marginLeft- +he.dataset.marginRight)/2;
   if(k==='anchor'){
    const holder=flows[wasRight?0:1], continuation=item.where.from?' · Continued':'';
    const meta=D.anchors.find(a=>a.parts.some(p=>p.unit===item.unit)&&(!a.extra||a.extra===q('extra').value));
    const groupKey='anchor:'+wasRight;
    if(sideBlocks.has(groupKey)){sideBlocks.get(groupKey).append(...enParas(item));continue;}
    const target=noteBlock(meta.englishLabel+continuation,'en-inline-note');
    sideBlocks.set(groupKey,target);
    const link=mk('a','',meta.englishLabel+continuation);link.href=meta.url;
    target.querySelector('h2').replaceChildren(link);
    target.append(...enParas(item));holder.append(target);continue;
   }
   const holder=flows[wasRight?0:1], id=k+':'+wasRight;
   if(!sideBlocks.has(id)){
    const n=noteBlock((englishName[k]||D[k].enName)+(item.where.from?' · Continued':''));
    if(dashboardMode){
     n.style.setProperty('--note-type',sourceType(k)+'pt');
     const h=n.querySelector('h2'),a=mk('a','',h.textContent);a.href=D[k].url;h.replaceChildren(a);
    }
    holder.append(n);sideBlocks.set(id,n);
   }
   const target=sideBlocks.get(id);target.append(...enParas(item));
  }
  if(!index&&flows[0].childElementCount&&!flows[1].childElementCount)flow.classList.add("en-one-side");
  for(const f of flows)if(f.childElementCount)flow.append(f);
  function enParas(item){
   return item.rows.map(({heading,text,href},idx)=>{
    const p=mk('p');p.dataset.unit=item.unit;
    if((idx>0||!item.where.from)&&!heading?.startsWith('Continued:'))p.dataset.paragraphStart='1';
    const [work,part]=item.unit.split(':');
    const src=work==='anchor'?D.anchors.flatMap(a=>a.parts).find(x=>x.unit===item.unit):D[work]?.parts?.[Number(part)];
    if(text&&(idx<item.rows.length-1||item.where.from+item.where.len>=(src?.text.split(/\s+/gu).length??1)))p.dataset.paragraphEnd='1';
    if(heading){const title=mk('strong','',heading);if(href){const a=mk('a','',heading);a.href=href;title.replaceChildren(a);}p.append(title,document.createTextNode(' '));}
    if(item.unit==='main:0'&&heading==='Mishnah'&&(!dashboardMode||q('ck-ein')?.checked)){
     const cut=text.indexOf('?')+1;p.append(document.createTextNode(text.slice(0,cut)));
     const x=mk('sup');const a=mk('a','','א');a.href='#en-ein-mishpat';x.append(a);p.append(x,document.createTextNode(text.slice(cut)));
    }else p.append(document.createTextNode(text));
    return p;
   });
  }
  let daf=index?enFolio[he.dataset.originalDaf]||'2a':'2a';
  const sourceDaf=n=>n<3?'2a':n<22?'2b':n<37?'3a':'3b';
  for(const item of main.sort((a,b)=>+a.unit.slice(5)-+b.unit.slice(5))){
   const num=+item.unit.slice(5), ref=sourceDaf(num);
   if(ref!==daf){flow.append(mk('div','dafbreak',ref));daf=ref;}
   flow.append(...enParas(item));
  }
  if(!flow.childElementCount&&commentaryOnly)flow.append(mk('p','availability','No prepared English for the commentary on the facing sheet.'));
  s.append(flow);
  const foot=mk('footer','provenance');
  if(!index&&(!dashboardMode||q('ck-ein')?.checked)){
   const note=mk('div','','א. Ein Mishpat: Rambam, Laws of Reciting Shema 1:9; Semag, Positive 18; Tur and Shulchan Arukh, Orach Chayim 235:1.');
   note.id='en-ein-mishpat';note.style.marginBottom='3pt';foot.append(note);
  }
  foot.append('Original English sample; not a complete translation.');
  s.append(foot);
  q('scaled').insertBefore(s,he);
  let fit=1;
  while(flow.scrollHeight>flow.clientHeight+1 && fit>.62){
   fit-=.02;s.style.setProperty('--en-scale',String(fit));
  }
  const errors=flow.scrollHeight>flow.clientHeight+1;
  audit.push({page:index+1,fit:Number(fit.toFixed(2)),overflow:errors,h:flow.clientHeight,scroll:flow.scrollHeight,units:allot[index].map(a=>a.unit)});
 }
 return audit;
}
