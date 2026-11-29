function addTypeStepper(input, label){
 const m=document.createElement('span');m.className='type-stepper';m.id='stepper-'+input.id;input.before(m);
 input.setAttribute('aria-label',label);input.classList.add('stepper-value');
 const delta=Number(input.max)<=2?.05:.25;
 const button=(direction,symbol)=>{
  const b=document.createElement('button');b.type='button';b.textContent=symbol;
  b.setAttribute('aria-label',(direction<0?'Decrease ':'Increase ')+label);
  b.addEventListener('click',()=>{
   const value=input.valueAsNumber;
   const next=+(Math.min(+input.max,Math.max(+input.min,(Number.isFinite(value)?value:+input.defaultValue)+delta*direction))).toFixed(2);
   input.value=String(next);input.dispatchEvent(new Event('change',{bubbles:true}));
  });return b;
 };
 m.append(button(-1,'−'),input,button(1,'+'));return m;
}
const dafFontFamilies={serif:'Noto',sans:'DafSans',rashi:'DafRashi'};
let fontLoadSequence=0;
async function showDafFont(){
 const seq=++fontLoadSequence;
 const fonts=[['font','font-sample','--daf-hebrew'],['commentaryFont','commentary-font-sample','--daf-commentary']].map(([id,sample,prop])=>({
  family:dafFontFamilies[document.getElementById(id).value]||'Noto',
  text:document.getElementById(sample).textContent,prop
 }));
 const loads=await Promise.all(fonts.flatMap(({family,text})=>[400,575,800].map(weight=>document.fonts.load(weight+' 24px '+family,text))));
 if(loads.some(list=>!list.length))throw Error('Selected font is unavailable.');
 if(seq!==fontLoadSequence)return false;
 for(const {family,prop} of fonts)document.documentElement.style.setProperty(prop,family);
 return true;
}
