'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const source=path.join(__dirname,'Berakhot 2a - Generated Daf Demo.html');
const paperNames=Object.freeze({legal:'US Legal',letter:'US Letter',a4:'A4',b5:'B5 (ISO)',tabloid:'US Tabloid'});
const known=Object.freeze({
 first:['','akiva','rif','rashi','tos'],second:['','akiva','rif','rashi','tos'],
 extra:['','nissim','rambam','rambam-full','meiri'],side:['auto','right-first','first','second'],
 language:['facing','hebrew'],paper:Object.keys(paperNames),font:['serif','sans','rashi'],commentaryFont:['serif','sans','rashi'],
});
const sources=JSON.parse(fs.readFileSync(path.join(__dirname,'assets','sample.json'),'utf8')).available;
const controls=['selected','individual','sizes','punctuation','marks','transliteration','book','heading'];
const bounds={mt:[.25,1.25,.47],mb:[.25,1.25,.28],mi:[.25,1.25,.42],mo:[.25,1.25,.42],tg:[8,18,11.85],tc:[7,14,9.23]};
function validate(src){
 if(!src||typeof src!=='object'||Array.isArray(src)||Object.keys(src).some(k=>!Object.hasOwn(known,k)&&!Object.hasOwn(bounds,k)&&!controls.includes(k)))return null;
 const out=Object.create(null);
 for(const [k,values] of Object.entries(known)){const v=src[k]===undefined?(k==='font'?'serif':k==='commentaryFont'?out.font:undefined):src[k];if(!values.includes(v))return null;out[k]=v;}
 for(const [k,[min,max,d]] of Object.entries(bounds)){
  if(typeof src[k]!=='string'&&typeof src[k]!=='number')return null;
  const n=typeof src[k]==='string'&&src[k].trim()===''?d:Number(src[k]);
  if(!Number.isFinite(n)||n<min||n>max)return null;
  out[k]=String(n);
 }
 if(!Array.isArray(src.selected)||src.selected.length>sources.length||new Set(src.selected).size!==src.selected.length||src.selected.some(k=>!sources.includes(k))||typeof src.individual!=='boolean'||typeof src.punctuation!=='boolean'||typeof src.transliteration!=='boolean'||(src.book!==undefined&&typeof src.book!=='boolean')||(src.heading!==undefined&&typeof src.heading!=='boolean'))return null;
 if(!src.sizes||typeof src.sizes!=='object'||Array.isArray(src.sizes)||Object.keys(src.sizes).some(k=>!src.selected.includes(k)))return null;
 if(!src.marks||typeof src.marks!=='object'||Array.isArray(src.marks)||Object.keys(src.marks).some(k=>!['main',...sources].includes(k)||typeof src.marks[k]!=='boolean'))return null;
 for(const k of src.selected){const t=src.sizes[k];if((typeof t!=='string'&&typeof t!=='number')||!Number.isFinite(Number(t))||Number(t)<7||Number(t)>14)return null;}
 out.selected=src.selected;out.individual=src.individual;out.sizes=src.sizes;out.punctuation=src.punctuation;out.marks=src.marks;out.transliteration=src.transliteration;out.book=src.book!==false;out.heading=src.heading!==false;
 return out;
}
function respond(r,status,body,contentType='text/plain; charset=utf-8',extra={}){
 const data=Buffer.isBuffer(body)?body:Buffer.from(body);
 if(!r.destroyed){r.writeHead(status,{'Content-Type':contentType,'Content-Length':data.length,'Cache-Control':'private, no-store',...extra});r.end(data);}
}
function facingPdf(buffer,rtl){
 const src=buffer.toString('latin1'),trailer=src.slice(src.lastIndexOf('trailer'));
 const root=trailer.match(/\/Root\s+(\d+) (\d+) R/),sz=trailer.match(/\/Size\s+(\d+)/),prev=trailer.match(/startxref\s+(\d+)/),info=trailer.match(/\/Info\s+(\d+ \d+ R)/);
 if(!root||!sz||!prev)return buffer;
 const pat=new RegExp('(?:^|\\n)'+root[1]+' '+root[2]+' obj\\r?\\n([\\s\\S]*?)\\r?\\nendobj');
 const original=src.match(pat)?.[1]?.trim();
 if(!original?.startsWith('<</Type /Catalog')||!original.endsWith('>>'))return buffer;
 const position=buffer.length+1;
 const adjusted=!rtl?original:original.includes('/ViewerPreferences <<')?original.replace('/ViewerPreferences <<','/ViewerPreferences << /Direction /R2L '):original.slice(0,-2)+' /ViewerPreferences << /Direction /R2L >> >>';
 const newObj=root[1]+' '+root[2]+' obj\n'+adjusted.slice(0,-2)+(adjusted.includes('/Version /')?'':' /Version /1.5')+' /PageLayout /TwoPageLeft >>\nendobj\n';
 const tail='xref\n'+root[1]+' 1\n'+String(position).padStart(10,'0')+' '+root[2].padStart(5,'0')+' n \ntrailer\n<< /Size '+sz[1]+' /Root '+root[1]+' '+root[2]+' R /Prev '+prev[1]+(info?' /Info '+info[1]:'')+' >>\nstartxref\n'+(position+Buffer.byteLength(newObj,'latin1'))+'\n%%EOF\n';
 return Buffer.concat([buffer,Buffer.from('\n'+newObj+tail,'latin1')]);
}
let active=false;
const server=http.createServer({requestTimeout:10000,headersTimeout:10000,maxHeaderSize:8192},async(req,res)=>{
 if(req.method==='GET'&&req.url==='/daf-generator/') {respond(res,200,fs.readFileSync(source),'text/html; charset=utf-8');return;}
 if(req.method==='GET'&&req.url==='/'){res.writeHead(302,{Location:'/daf-generator/'});res.end();return;}
 if(req.method!=='POST'||req.url!=='/daf-generator/pdf'){respond(res,404,'Not found');return;}
 if(req.headers['content-type']!=='application/json'){respond(res,415,'Use JSON settings.');return;}
 const count=Number(req.headers['content-length']);
 if(!Number.isInteger(count)||count<1||count>4096){respond(res,413,'Invalid settings length.');return;}
 let payload;
 try{const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>4096)throw Error('length');chunks.push(chunk);}payload=validate(JSON.parse(Buffer.concat(chunks).toString('utf8')));}catch{}
 if(!payload){respond(res,400,'Invalid settings. Check your paper size, type sizes, and margins.');return;}
 if(active){respond(res,429,'A PDF is already being generated. Please retry in a moment.');return;}
 active=true;
 let browser, kill, stage='start';
 try{
  const job=async()=>{
   browser=await chromium.launch({chromiumSandbox:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),timeout:10000,args:['--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2']});
   stage='browser context';const context=await browser.newContext({viewport:{width:1120,height:1450},serviceWorkers:'block',acceptDownloads:false});
   await context.route(/^https?:\/\//i,r=>r.abort());
   stage='new page';const page=await context.newPage();
   page.on('pageerror',e=>console.error('Dashboard render:',e.message.split('\n')[0]));
   stage='load HTML';await page.setContent(fs.readFileSync(source,'utf8'),{waitUntil:'load',timeout:8000});
   stage='fonts and first render';await page.waitForFunction(()=>window.receipt||document.getElementById('generate')?.disabled,null,{timeout:10000});
   stage='reflow';const fit=await page.evaluate(async settings=>{
    const {selected,individual,sizes,punctuation,marks,transliteration,book,heading,...fields}=settings;
    for(const [k,v] of Object.entries(fields))document.getElementById(k).value=v;
    dashboardMode=true;
    document.getElementById('shared').checked=!individual;
    document.getElementById('punctuation').checked=punctuation;document.getElementById('translit').checked=transliteration;document.getElementById('book').checked=book;document.getElementById('heading').checked=heading;
    for(const k of D.available){
     document.getElementById('ck-'+k).checked=selected.includes(k);
     if(Object.hasOwn(sizes,k))document.getElementById('sz-'+k).value=String(sizes[k]);
    }
    for(const [k,v] of Object.entries(marks))document.getElementById('v-'+k).checked=v;
    await showDafFont();refresh();return printable()&&window.receipt.pages<=60;
   },payload);
   if(!fit){respond(res,422,'These settings need more space. Try smaller margins, smaller text, or Legal paper.');return;}
   stage='export';let pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,timeout:10000});
   if(payload.language==='facing'||payload.transliteration)pdf=facingPdf(pdf,payload.book);
   respond(res,200,pdf,'application/pdf',{'Content-Disposition':'attachment; filename="Berakhot - '+paperNames[payload.paper]+'.pdf"'});
  };
  await Promise.race([job(),new Promise((_,rej)=>{kill=setTimeout(()=>rej(Error('Timeout')),30000);})]);
 }catch(e){console.error('PDF render failed at '+stage+':',e.message.split('\n')[0]);respond(res,503,'PDF could not be generated. Please try again.');}
 finally{clearTimeout(kill);await browser?.close().catch(()=>{});active=false;}
});
const port=Number(process.env.PORT||8080);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
server.listen(port,'127.0.0.1',()=>console.log('Daf Generator: http://127.0.0.1:'+port+'/daf-generator/'));
