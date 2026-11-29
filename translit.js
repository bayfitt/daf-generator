const wordMap=__WORD_MAP__;
function reflectTransliteration(sheets,includeEnglish){
 const audits=[];
 for(const [i,he] of sheets.entries()){
  const lat=mk('article','sheet latin-sheet');lat.lang='en';lat.dataset.sourcePage=i;
  margins(lat,+he.dataset.marginRight,+he.dataset.marginLeft);
  const header=mk('div','mast'), title=mk('span','chapter-frame','Berakhot · Line-by-line transliteration');
  header.append(title);header.append(mk('span','folio',enFolio[he.dataset.originalDaf]||'2a'));if(q('heading').checked)lat.append(header);
  // The opening word is outside the Hebrew body; keep that according to the
  // deterministic engine's contextual output rather than rebreaking the line text.
  const opener=he.querySelector('.opening');
  if(opener){const box=mk('div','opening','Me’eimatai');box.title='Opening word';lat.append(box);}
  const page=he.getBoundingClientRect();
  const sources=[];
  let held=0,available=0;
  for(const band of he.querySelectorAll('.band')){
   const br=band.getBoundingClientRect();
   const lines=new Map();
   for(const p of band.querySelectorAll('.copy > p')){
    const m=wordMap[p.dataset.unit];let firstWord=true;
    for(const w of p.querySelectorAll('[data-word]')){
     const loc=w.getClientRects()[0];if(!loc||loc.width<.05)continue;
     const y=loc.top-page.top;
     const key=Math.round(y);
     let r=lines.get(key);
     if(!r){r={y,words:[],size:parseFloat(getComputedStyle(w).fontSize)*.75};lines.set(key,r);}
     const base=m?.[+w.dataset.word];
     const source=D.available.includes(p.dataset.unit.split(':')[0])||p.dataset.unit.startsWith('main:')||p.dataset.unit.startsWith('anchor:');
     if(!source)throw Error('Unbound transliteration input');
     const v=base??(w.textContent.trim()==='—'?'—':'[…]');
     if(v==='[…]')held++;else available++;
     if(firstWord&&band.classList.contains('center')&&p.hasAttribute('data-paragraph-start'))r.indent=true;
     firstWord=false;r.words.push([v,w.classList.contains('lead')]);
    }
   }
   for(const l of lines.values()){
    const e=mk('div','roman-line'+(l.indent?' has-indent':''),null);
    e.dataset.line=String(i+1);e.dataset.role=band.classList.contains('center')?'gemara':'commentary';
    Object.assign(e.style,{left:((page.right-br.right)*.75)+'pt',top:(l.y*.75)+'pt',width:(br.width*.75)+'pt',fontSize:l.size+'pt'});
    const content=mk('span');
    for(const [j,[word,bold]] of l.words.entries()){
     if(j)content.append(document.createTextNode(' '));
     content.append(mk(bold?'strong':'span','',word));
    }
    e.append(content);lat.append(e);sources.push(e);
   }
  }
  const foot=mk('footer','provenance','Illustrative transliteration. […] = source word not cleared for transliteration. Lines follow the Hebrew on the facing page.');
  lat.append(foot);
  const at=includeEnglish?he.previousElementSibling:he;
  q('scaled').insertBefore(lat,at);
  if(includeEnglish){
   const copy=he.cloneNode(true);copy.dataset.latinTwin=i;
   for(const e of copy.querySelectorAll('[id]')) e.id='roman-'+i+'-'+e.id;
   for(const a of copy.querySelectorAll('a[href^="#"]'))a.setAttribute('href','#roman-'+i+'-'+a.getAttribute('href').slice(1));
   q('scaled').insertBefore(copy,at);
  }
  for(const line of sources){
   const inner=line.firstElementChild;
   const width=inner.getBoundingClientRect().width;
   const room=line.clientWidth-parseFloat(getComputedStyle(line).paddingInlineStart);
   if(room>0&&width>room)inner.style.transform='scaleX('+String((room-.5)/width)+')';
  }
  audits.push({page:i+1,lines:sources.length,available,held});
 }
 return audits;
}
