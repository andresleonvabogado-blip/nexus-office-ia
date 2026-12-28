import {detectTask,executeTask} from './tasks.mjs?v=13';
import {citation,prepareAPA,divideBody,addReference} from './apa.mjs?v=12';
import {quickReview,detectGoal,topicName,guides} from './review.mjs?v=13';
import {readFile,excelBytes,wordBytes} from './files.mjs?v=12';
import {discover,autoModels,resilientGenerate,requestBody,applyPlan,validateOutput} from './engine.mjs?v=13';
const $=id=>document.getElementById(id),all=s=>document.querySelectorAll(s);
const icon={help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01',key:'M14 13a6 6 0 1 0-3-3L2 19v3h4l2-2v-3h3l3-4M17 7h.01',new:'M4 12h16M12 4v16',clip:'M21 11 12 20a6 6 0 0 1-8-9l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 1 1-3-3l8-8',eye:'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',shield:'m12 2 8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',download:'M12 3v12M7 11l5 5 5-5M4 16v5h16v-5'};
all('[data-i]').forEach(e=>e.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon[e.dataset.i]}"/></svg>`);
const create=(tag,text)=>{let el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el};
const demo=[
 ['Acta de reunión','Acuerdos y responsables','#e3edff','#386bca','word','Organiza las notas de una reunión en un acta con acuerdos y tareas.'],
 ['Control de cobros','Totales en pesos colombianos','#dbf3ea','#218664','excel','Agrupa por cliente, suma los honorarios y genera un gráfico de cobros en COP.'],
 ['Carta formal','Solicitud de documentos','#f0e7ff','#8653c1','word','Redacta una carta formal para solicitar copia de un expediente, dejando en blanco los datos que faltan.'],
 ['Matriz probatoria','Hechos, pruebas y pendientes','#def2f6','#168399','excel','Crea una matriz probatoria con el hecho, el documento, su ubicación, estado y tarea pendiente.']
];
let key='',kind='word',sources=[],out=null,pending=null,controller=null;
const chosen=()=>sources.map(s=>s.options[s.index]);
const message=(s='',error=false)=>{$('notice').textContent=s;$('notice').className=error?'error':'';$('notice').hidden=!s};
const handle=e=>{message(e.message||'No se pudo completar la tarea.',true);$('notice').scrollIntoView({block:'nearest'})};
let connecting=null,selection='auto',catalog=[],models=[];
const modeLabel=()=>selection==='auto'?'Automático · '+(models[0]||'se consultará con tu clave'):'Manual · '+models[0];
function choices(){
 const sel=$('model');
 sel.replaceChildren(new Option('Automático · según tu clave','auto'));
 for(const name of [...new Set([...catalog,...models,'gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-flash-latest'])])sel.add(new Option(name,name));
 sel.add(new Option('Escribir identificador…','custom'));
 sel.value=selection;$('customModel').value='';modelInfo()
}
function modelInfo(){
 const m=$('model').value;
 $('customBox').hidden=m!=='custom';
 $('modelStatus').textContent=m==='auto'?(key&&selection==='auto'?'En uso · '+models[0]+'. ':'')+'Al conectar, Google recibe la clave para consultar los modelos, sin archivos. Se prioriza Flash-Lite estable. Si el catálogo responde 503 se vuelve a consultar una vez. La cuota se verifica al generar.':'Modo manual. Se comprobará el modelo al enviar la primera solicitud. Puede tener una tarifa diferente.'
}
$('model').onchange=modelInfo;
function forget(){
 connecting?.abort();key='';selection='auto';catalog=[];models=[];$('token').value='';$('conn').textContent='Conectar Gemini';$('connect').classList.remove('ready');$('connect').removeAttribute('title');choices()
}
window.addEventListener('pagehide',()=>{forget();controller?.abort()});
function config(){
 $('token').value='';$('token').placeholder=key?'En uso. Deja vacío para conservarla':'Pega tu nueva clave aquí';
 choices();$('keywarn').textContent='';$('config').showModal()
}
$('connect').onclick=config;$('help').onclick=()=>$('guide').showModal();
all('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('config').onclose=()=>{connecting?.abort();$('token').value=''};
$('forget').onclick=()=>{forget();$('config').close();message('Se retiró la clave de esta pestaña.')};
$('use').onclick=async()=>{
 if(connecting)return;
 let k=$('token').value.trim()||key,m=$('model').value;
 if(!/^[a-zA-Z0-9_.-]{20,240}$/.test(k))return $('keywarn').textContent='Pega una clave nueva de Google AI Studio, sin comillas ni espacios.';
 if(m==='custom')m=$('customModel').value.trim().replace(/^models\//,'');
 if(m!=='auto'&&!/^gemini-[a-z0-9.-]{2,65}$/.test(m))return $('keywarn').textContent='El identificador de modelo debe empezar por gemini-.';
 const ac=new AbortController();connecting=ac;
 const timer=setTimeout(()=>ac.abort(),18000);
 const lock=b=>{for(const id of ['model','customModel','token','use'])$(id).disabled=b;$('use').textContent=b?'Consultando…':'Conectar'};
 lock(true);$('keywarn').textContent='';
 try{
  let available=k===key?catalog:[];
  if(m==='auto'){
   available=await discover(k,ac.signal);
   if(ac.signal.aborted||!$('config').open)return;
   catalog=available
  }
  const next=m==='auto'?autoModels(available):[m];
  if(ac.signal.aborted||!$('config').open)return;
  key=k;selection=m;models=next;catalog=available;$('token').value='';
  $('conn').textContent='Clave en sesión';$('connect').title=modeLabel();$('connect').classList.add('ready');$('config').close();
  message(modeLabel()+'. '+(selection==='auto'?'Catálogo consultado. ':'')+'La generación se comprueba al enviar una tarea.');updateTask()
 }catch(e){
  if($('config').open)$('keywarn').textContent=(e.status===503?'Google no pudo mostrar el catálogo (503). Vuelve a conectar en unos minutos o selecciona un modelo manual.':e.status||e.message?.startsWith('Google no devolvió')||e.message?.startsWith('No se pudo consultar')?e.message:'No se pudo obtener el catálogo. Prueba otra vez o selecciona un modelo manual.')+(key?' Se conserva la conexión anterior.':'')
 }finally{clearTimeout(timer);connecting=null;lock(false)}
};
const switchType=k=>{
 kind=k;$('research').hidden=$('proof').hidden=kind!=='word';all('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind));
 $('prompt').placeholder=k==='word'?'Redacta un acta de reunión con los acuerdos, responsables y fechas que aparecen en mis notas…':'Agrupa por cliente, suma los honorarios en COP y agrega un gráfico de barras…'
};
all('[data-kind]').forEach(b=>b.onclick=()=>{clearReport();$('pickTask').value='';switchType(b.dataset.kind);updateTask()});
function list(){
 clearReport();refreshQuick();
 $('sources').replaceChildren();$('rows').checked=false;$('include').hidden=!chosen().some(s=>s.cols);
 sources.forEach((s,i)=>{
  const d=s.options[s.index],div=create('div');div.className='source';
  div.append(create('b',s.name));
  if(s.options.length>1){
   const sel=create('select');sel.setAttribute('aria-label','Selecciona la hoja de '+s.name);
   s.options.forEach((x,j)=>sel.add(new Option(x.label,j,j===s.index,j===s.index)));sel.onchange=()=>{s.index=Number(sel.value);list()};div.append(sel)
  }
  div.append(create('span',d.cols?d.rows.length+(d.rows.length===1?' fila · ':' filas · ')+d.cols.length+' columnas':d.text.length+' caracteres'));
  const del=create('button','Quitar');del.onclick=()=>{sources.splice(i,1);list()};div.append(del);
  if(d.cols)div.append(create('small',d.cols.join('  ·  ').slice(0,460)));
  if(d.note)div.append(create('small',d.note));$('sources').append(div)
 })
}
let loading=false;
async function attach(files){
 if(loading||controller)return;
 try{
  if(sources.length+files.length>2)throw Error('Puedes añadir hasta dos archivos. Retira uno antes de continuar.');
  loading=true;$('review').disabled=true;message();
  for(const file of files){
   if(file.size>12582912)throw Error('El archivo supera los 12 MB. Selecciona una copia más pequeña.');
   const options=readFile(new Uint8Array(await file.arrayBuffer()),file.name.split('.').at(-1).toLowerCase());
   if(options[0].cols)$('pickTask').value='';if(!sources.length)switchType(options[0].cols?'excel':'word');sources.push({name:file.name,index:0,options});list()
  }
 }catch(e){handle(e)}finally{loading=false;$('review').disabled=false}
}
$('upload').onclick=()=>$('file').click();
$('file').onchange=()=>{attach([...$('file').files]);$('file').value=''};
const box=document.querySelector('.composer');
box.ondragover=e=>{e.preventDefault();box.classList.add('drop')};box.ondragleave=()=>box.classList.remove('drop');box.ondrop=e=>{e.preventDefault();box.classList.remove('drop');attach([...e.dataTransfer.files])};
const formatter=new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:2,minimumFractionDigits:0});
const money=v=>formatter.format(v);
function drawTable(d){
 const t=create('table'),head=t.createTHead().insertRow();for(const name of d.cols)head.append(create('th',name));
 const tbody=t.createTBody(),tfoot=t.createTFoot();
 const totals=()=>{tfoot.replaceChildren();if(!d.totals.length||!d.rows.length)return;const r=tfoot.insertRow();
 d.cols.forEach((_,i)=>{let s=i?'':'Total';if(d.totals.includes(i)){let amount=d.rows.reduce((a,b)=>a+Number(b[i]||0),0);s=d.money.includes(i)?money(amount):Number(amount.toFixed(8)).toLocaleString('es-CO')}r.insertCell().textContent=s})};
 d.rows.forEach((r,j)=>{
  const row=tbody.insertRow();
  d.cols.forEach((_,i)=>{
   const c=row.insertCell(),fmt=()=>{c.textContent=d.money.includes(i)&&r[i]!==''?money(r[i]):r[i]};fmt();
   c.contentEditable='plaintext-only';c.setAttribute('aria-label',d.cols[i]+', fila '+(j+1));
   c.onfocus=()=>c.textContent=r[i];c.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();c.blur()}};
   c.onblur=()=>{
    let val=c.textContent.trim(),prev=r[i];
    if(typeof prev==='number'&&/^-?\d+(\.\d+)?$/.test(val)&&!(d.money.includes(i)&&/^-?\d{1,3}\.\d{3}$/.test(val)))val=Number(val);
    if(val===String(prev)){fmt();return}
    r[i]=val;try{validateOutput(d);totals();message()}catch(e){r[i]=prev;handle(e)}fmt()
   }
  })
 });totals();$('table').replaceChildren(t)
}
function show(d,mode,origin){
 clearReport();out={d,mode,input:chosen()[0]};$('practice').hidden=true;showAudit(d);
 $('paper').hidden=mode!=='word';$('apaMode').checked=!!d.apa;$('front').checked=false;$('table').replaceChildren();
 $('origin').textContent=origin;$('title').value=d.title;$('output').hidden=false;
 $('body').hidden=mode!=='word';$('table').hidden=mode!=='excel';$('body').value=d.body||'';$('summary').textContent=(d.notes||[]).join(' · ');recalcPaper();
 $('download').querySelector('span').textContent=mode==='word'?'Descargar Word':'Descargar Excel';
 $('hint').textContent=mode==='word'?'Edita el texto antes de descargar. Usa ## para títulos.':'Haz clic en una celda para editar su valor.';
 if(mode==='excel'){
  $('summary').textContent=[d.rows.length+(d.rows.length===1?' fila':' filas'),...d.notes,...(d.chart.length?['Gráfico incluido en la descarga']:[])].join(' · ');
  drawTable(d)
 }
 message();$('output').scrollIntoView({behavior:'smooth',block:'start'})
}
function values(){
 const {mode,d}=out;d.title=$('title').value.trim()||'Documento';
 if(mode==='word'){d.body=$('body').value;if(!d.body.trim())throw Error('El documento está vacío.')}else validateOutput(d);
 return d
}
$('download').onclick=()=>{
 try{
  const d=values(),word=out.mode==='word';const data=word?wordBytes(d.title,d.body,paperOptions()):excelBytes(d.title,d);
  const link=create('a');link.href=URL.createObjectURL(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.'+(word?'wordprocessingml.document':'spreadsheetml.sheet')}));
  link.download='Nexus - '+d.title.replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').slice(0,75)+(word?'.docx':'.xlsx');
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }catch(e){handle(e)}
};
$('reuse').onclick=()=>{
 try{const d=values();if(sources.length&&!confirm('¿Sustituir los adjuntos de trabajo por este resultado? Los archivos originales se conservan.'))return;
 sources=[{name:'Resultado anterior',index:0,options:[out.mode==='word'?{text:d.title+'\n'+d.body}:{cols:[...d.cols],rows:structuredClone(d.rows)}]}];
 $('pickTask').value='';$('prompt').value='';list();switchType(out.mode);$('prompt').focus();window.scrollTo(0,0)
 }catch(e){handle(e)}
};
function reset(){
 $('pickTask').value='';
 sources=[];out=null;$('prompt').value='';list();message();$('clearBib').click();all('#cover input').forEach(x=>x.value='');showAudit({});$('body').value='';$('title').value='';$('prompt').value='';$('table').replaceChildren();$('output').hidden=true;
}
$('reset').onclick=()=>{if((out||sources.length||$('prompt').value)&&!confirm('¿Limpiar la tarea y el resultado de esta pestaña? Descarga primero lo que quieras conservar.'))return;reset();$('prompt').focus()};
function academicIntent(){
 if(override())return override()==='bib'?'cite':'';
 const t=$('prompt').value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').replace(/^(?:por favor[ ,]*)?/,'').replace(/[!?., ]+$/,'');
 if(chosen().some(s=>s.cols)||sources.length>1)return '';
 if(/^(?:(?:ayudame|ayudeme|ayuda) (?:con |a )?)?(?:hacer |agregar |insertar |preparar |crear )?(?:las? |una? |mis )?(?:citas?|referencias?)(?: y (?:las )?referencias)?(?: (?:bibliograficas|en apa|apa)(?: 7)?)?$/.test(t))return 'cite';
 if(/^(?:(?:pon|poner|ponlo|ponga|dejalo|deja|deje|dejelo|dejar|aplica|aplicar|pasa|pasar|pasalo|ajusta|ajustar|formatea|dale|darle|dar|convierte|convertir|organiza|organizar|coloca|colocar|adapta|adaptar)(?: (?:este|mi|el|todo el) (?:documento|trabajo|archivo|texto|articulo|word))? )?(?:(?:a|en|con|segun|bajo) )?(?:las? )?(?:formato |estilo |normas? )?apa(?:(?: ?7(?:ma|a)?| septima)(?: edicion)?)?(?: (?:a |al |de )?(?:este |mi |el )?(?:documento|trabajo|archivo|texto|articulo|word))?$/.test(t))return 'apa';
 return ''
}
const override=()=>chosen().some(s=>s.cols)?'':$('pickTask').value;
const goal=()=>chosen().some(s=>s.cols)||['bib','draft'].includes(override())?'':override()||detectGoal($('prompt').value);
$('pickTask').onchange=()=>{clearReport();message();updateTask()};
const wantsProof=()=>!!goal();
const newCitation=()=>override()==='bib'||(!override()&&goal()==='citas'&&!sources.length&&!(out?.mode==='word'&&$('body').value.trim()));
function recalcPaper(){
 const enabled=$('apaMode').checked;
 $('apaOptions').hidden=!enabled;$('body').classList.toggle('academic',enabled);
 $('cover').hidden=!$('front').checked;
 if(!enabled)return;
 const {main,refs}=divideBody($('body').value);
 const warnings=[];
 if(!refs.length)warnings.push('Todavía no hay referencias.');
 const years=new Set(refs.flatMap(r=>r.match(/\b[12]\d{3}[a-z]?\b/g)||[]));
 const unmatched=[...new Set([...main.matchAll(/\([^()\n]{0,100}?\b([12]\d{3}[a-z]?)\b[^()\n]{0,65}\)/g)].map(m=>m[1]).filter(y=>!years.has(y)))];
 if(unmatched.length)warnings.push('Revisa las citas con años ausentes de la lista ('+unmatched.slice(0,10).join(', ')+').');
 if(refs.length)warnings.push('Referencias detectadas por línea · '+refs.length+'. Verifica los autores y datos manualmente.');
 $('paperCheck').textContent=warnings.join(' ')
}
$('apaMode').onchange=recalcPaper;$('front').onchange=recalcPaper;
$('body').oninput=()=>{recalcPaper();clearReport()};
function paperOptions(){
 if(!$('apaMode').checked)return null;
 if(!$('front').checked)return {};
 const cover=[...all('#cover input')].map(x=>x.value.trim());
 if(!cover.every(Boolean))throw Error('Completa los cinco campos de la portada o desmarca la opción.');
 return {cover}
}
let caret=0;
const fields=['type','format','authors','year','source','volume','issue','pages','locator','quote','url'];
function citationData(){
 const values=Object.fromEntries(fields.map(id=>[id,$(id).value]));
 values.title=$('workTitle').value;
 return citation(values)
}
function citationPreview(){
 const type=$('type').value;$('sourceLabel').textContent={article:'Revista',book:'Editorial',web:'Sitio web'}[type];
 all('.journal').forEach(el=>el.hidden=type!=='article');
 try{
  const r=citationData();
  $('citationPreview').textContent=[r.text,r.ref,...r.warnings].join('\n\n');
  $('insert').disabled=false
 }catch(e){$('insert').disabled=true;$('citationPreview').textContent=e.message}
}
$('bib').oninput=citationPreview;
$('clearBib').onclick=()=>{all('#bib input').forEach(i=>i.value='');citationPreview()};
function openCitation(){
 caret=$('body').selectionEnd??0;
 const main=divideBody($('body').value).main;
 if(caret>main.length)caret=main.length;
 citationPreview();$('bib').showModal()
}
$('cite').onclick=openCitation;
$('insert').onclick=()=>{
 try{
  const r=citationData(),text=$('body').value;
  const before=text.slice(0,caret),after=text.slice(caret),insert=(before&&!/\s$/.test(before)?' ':'')+r.text+(after&&!/^[\s.,;:!?)\]]/.test(after)?' ':'');
  const body=addReference(before+insert+after,r.ref);
  if(body.length>150000)throw Error('El texto supera el límite. Divide el trabajo.');
  $('body').value=body;$('apaMode').checked=true;recalcPaper();clearReport();
  $('bib').close();$('body').focus();$('body').setSelectionRange(caret+insert.length,caret+insert.length);
  $('hint').textContent='Cita insertada. Revisa la sección Referencias al final antes de descargar.'
 }catch(e){$('citationPreview').textContent=e.message}
};
function openResearch(wantCitation=false){
 try{
  if(out?.mode==='word'&&$('body').value.trim()&&!sources.length){
   $('apaMode').checked=true;recalcPaper();$('output').scrollIntoView({block:'start'})
  }else{
   const src=chosen();
   if(src.length>1||src.some(x=>x.cols))throw Error('Para el formato APA adjunta un solo DOCX o TXT, o inicia una tarea en blanco.');
   if(out?.mode==='word'&&src.length&&out.input===src[0]){
    $('apaMode').checked=true;recalcPaper();$('output').scrollIntoView({block:'start'})
   }else{
    if(out&&!confirm('¿Abrir el editor APA en lugar del resultado anterior? Descarga primero lo que quieras conservar.'))return;
    const data=prepareAPA(src[0]?.text||'');switchType('word');show(data,'word','Investigación · Sin uso de API');
    $('body').setSelectionRange(data.body.length,data.body.length)
   }
  }
  if(wantCitation)openCitation()
 }catch(e){handle(e)}
}
$('research').onclick=()=>openResearch(false);
let reportSource='',reportText='',scope='general',order='',support='';
function clearReport(){
 reportSource='';reportText='';scope='general';order='';support='';
 $('report').hidden=true;$('ideas').replaceChildren();$('filters').replaceChildren();$('askLabel').textContent=''
}
$('closeReport').onclick=clearReport;
function report(d,source,label){
 reportSource=source;
 const notes=[],cards=[],basic=label.startsWith('Revisión básica');
 const kinds={regla:'Regla lingüística',verificar:'Cotejar con la fuente',estilo:'Estilo opcional'};
 $('reviewTitle').textContent=topicName(scope);$('askLabel').textContent=order?'Tu instrucción · '+order:'';
 $('ideas').replaceChildren();$('excluded').hidden=!d.omitted;$('excluded').open=false;$('excludeList').replaceChildren();
 for(const [why,n] of Object.entries(d.stats||{}))$('excludeList').append(create('li',why+' · '+n));
 $('excludeTitle').textContent='Propuestas no mostradas ('+d.omitted+')';
 $('deepReview').textContent=scope==='extractos'?'Buscar pasajes con Gemini':scope==='citas'?'Revisar citas con Gemini':'Revisar con Gemini';
 $('citeFromReport').hidden=!!support||!['citas','extractos'].includes(scope);
 for(const x of d.items){
  const row=create('article'),{index,original,suggestion,category,rule,reason,check,type,guide}=x;
  const pos='Línea '+source.slice(0,index).split('\n').length+' · '+category;
  const top=create('div'),badge=kinds[type];row.dataset.type=type;
  top.className='findingHeader';top.append(create('strong',pos),create('span',badge));row.append(top);
  const pair=create('div');pair.className='compare';
  const advice=type==='verificar'?'Para comprobar':'Sugerencia';
  for(const [k,v] of [['Original',original],[advice,suggestion]]){
   const part=create('div');part.append(create('span',k),create('p',v));pair.append(part)
  }
  row.append(pair);
  const fields=[[type==='regla'?'Regla':'Criterio',rule],['Por qué aquí',reason],['Cómo comprobarlo',check]];
  for(const [title,value] of fields){const section=create('div');section.className='detailRow';section.append(create('strong',title),create('div',value));row.append(section)}
  const foot=create('div');foot.className='findingLinks';
  foot.append(create('span',x.basis||(basic?'Revisión básica':'Análisis de Gemini')));
  const ref=Object.hasOwn(guides,guide)?guides[guide]:null;
  if(ref){const a=create('a',ref[0]+' ↗');a.href=ref[1];a.target='_blank';a.rel='noopener noreferrer';foot.append(a)}
  row.append(foot);
  const prev=source.slice(Math.max(0,index-140),index).split('\n').at(-1),after=source.slice(index+original.length,index+original.length+140).split('\n')[0];
  const context=create('details'),phrase=create('div');
  phrase.append(document.createTextNode(prev),create('mark',original),document.createTextNode(after));context.append(create('summary','Ver en contexto'),phrase);
  row.append(context);$('ideas').append(row);cards.push({row,type});
  notes.push([pos+' · '+badge,'Original — '+original,advice+' — '+suggestion,...fields.map(([k,v])=>k+' — '+v),'Contexto — '+prev+original+after,ref?'Consulta — '+ref.join(' · '):''].filter(Boolean).join('\n'))
 }
 const explanation=scope==='extractos'?'Usa Gemini para seleccionar pasajes según el tema. Solo se admiten fragmentos localizables literalmente.':scope==='citas'?'Se comprueban los patrones de autor, año y localizador. Con Gemini puedes identificar afirmaciones que requieren fuente y cotejar un segundo archivo.':scope==='custom'?'Tu instrucción específica requiere Gemini.':'El análisis básico solo detecta patrones frecuentes. Para una revisión más amplia, usa Gemini.';
 const intro=label+' · '+d.items.length+(d.items.length===1?' observación. ':' observaciones. ')+(basic?explanation:'Se comprobó la presencia de los fragmentos en tu texto. Verifica su interpretación y las fuentes.')+' El original sigue intacto.';
 $('reportIntro').textContent=intro;reportText=[topicName(scope),order,intro,...notes].filter(Boolean).join('\n\n');
 const bar=$('filters');bar.replaceChildren();bar.hidden=!cards.length;
 for(const [type,caption] of Object.entries({all:'Todas',...kinds})){
  const n=cards.filter(c=>type==='all'||type===c.type).length;if(!n)continue;
  const b=create('button',caption+' · '+n);b.setAttribute('aria-pressed',String(type==='all'));
  b.onclick=()=>{for(const btn of bar.children)btn.setAttribute('aria-pressed',String(btn===b));for(const card of cards)card.row.hidden=type!=='all'&&card.type!==type;$('ideas').scrollTop=0};
  bar.append(b)
 }
 $('ideas').scrollTop=0;$('exportReview').disabled=!notes.length;$('report').hidden=false;$('report').scrollIntoView({block:'start'})
}
function startProof(draft=false,explicit=false){
 try{
  const target=goal()||'general',input=chosen();
  const source=draft?$('body').value:(input.length===1||input.length===2&&target==='citas')&&input[0].text?input[0].text:!input.length&&out?.mode==='word'?$('body').value:'';
  if(target==='extractos'&&input.length>1&&!draft)throw Error('Para extraer citas textuales deja solo la obra de origen. Con dos adjuntos elige Revisar citas y fuentes.');
  if(!source.trim())throw Error('Adjunta un Word o TXT. Para cotejar una fuente adicional, escribe «Revisa las citas» y adjúntala en segundo lugar.');
  if(source.length>200000)throw Error('Divide el texto en secciones de hasta 200.000 caracteres para revisar.');
  scope=target;order=goal()?$('prompt').value.trim():'';
  support=target==='citas'&&input.length===2&&!draft?input[1].text||'':'';
  message();report(quickReview(source,scope),source,'Revisión básica sin IA');
  if(key&&explicit)review(true)
 }catch(e){handle(e)}
}
$('citeFromReport').onclick=()=>openResearch(true);
$('proof').onclick=()=>startProof();$('draftProof').onclick=()=>startProof(true);
$('deepReview').onclick=()=>{if(reportSource)review(true)};
$('exportReview').onclick=()=>{
 const url=URL.createObjectURL(new Blob(['\uFEFF',reportText],{type:'text/plain;charset=utf-8'})),link=create('a');
 link.href=url;link.download='Nexus - Recomendaciones.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
};
const direct=()=>override()?null:detectTask($('prompt').value,chosen());
function updateTask(){
 const intent=academicIntent(),proof=wantsProof(),action=proof||intent?{kind:'word'}:direct(),one=sources.length===1?chosen()[0]:null,sheet=!!one?.cols;
 $('quick').hidden=!one;
 const dedup=action?.plan?.actions.find(x=>x.op==='dedup');
 if(dedup)$('match').value=dedup.a||'';
 $('practice').hidden=sources.length>0||Boolean(out);
 $('trimSpace').hidden=$('sorted').hidden=$('scope').hidden=!sheet;
 $('paragraphs').hidden=sheet;
 $('include').hidden=!!action||!chosen().some(s=>s.cols);
 if(action)$('rows').checked=false;
 $('doLabel').textContent=newCitation()?'Crear cita':proof&&key?'Revisar envío':goal()==='citas'?'Revisar citas':goal()==='extractos'?'Buscar pasajes':proof?'Revisar sin modificar':intent==='cite'?'Abrir citas':intent==='apa'?'Aplicar APA 7':action?'Aplicar sin IA':'Revisar envío';
 $('review').classList.toggle('local',!!action);
 $('localHint').textContent=dedup?.a?'Se comparará la columna '+dedup.a+'. Se conserva el primer registro por valor, aunque las demás columnas difieran. Las claves vacías se mantienen.':sheet?'Elige cómo comparar y pulsa «Quitar filas repetidas» para preparar la orden. Los registros con clave vacía se conservan.':'En Word se revisa cada tabla por separado. Para el texto utiliza «Quitar párrafos repetidos».';
 const wordChoice=!chosen().some(s=>s.cols)&&(kind==='word'||!!proof||!!intent)&&!sheet;
 $('taskFocus').hidden=!wordChoice||(!proof&&!override()&&!$('prompt').value.trim());
 $('focusLabel').textContent=override()==='bib'?'Crear cita APA 7 con los datos que registres.':!proof?intent==='apa'?'Formato APA 7':action?'Operación en el navegador':'Generar un borrador de Word con tu instrucción.':'Alcance · '+topicName(goal())+(goal()==='citas'?(sources.length===2?' · Trabajo primero, fuente después.':newCitation()?' · Registra la obra que consultaste.':' · Puedes adjuntar una fuente en segundo lugar.'):' · El original se conserva.');
 $('policy').textContent=proof&&key&&!newCitation()?'Podrás revisar los datos antes de autorizar el envío a Google.':action?'Se procesará en este navegador. No usa clave ni envía datos a Google.':'Decides qué compartir antes de cada envío a Google.';
 $('policy').parentElement.dataset.local=String(!!action);
 if(action&&action.kind!==kind)switchType(action.kind)
}
function refreshQuick(){
 const s=chosen()[0];$('match').replaceChildren(new Option('Fila completa',''));
 for(const c of s?.cols||[])$('match').add(new Option('Columna · '+c,c));
 updateTask()
}
function fillOrder(text){
 clearReport();$('pickTask').value='';
 $('prompt').value=text;message();updateTask();$('prompt').focus()
}
$('prompt').oninput=()=>{if(!$('prompt').value.trim())$('pickTask').value='';if(reportSource&&order!==$('prompt').value.trim())clearReport();updateTask()};
const useDuplicate=()=>fillOrder('Quita filas repetidas'+($('match').value?' por '+$('match').value:''));
$('duplicates').onclick=useDuplicate;
$('match').onchange=useDuplicate;
$('trimSpace').onclick=()=>fillOrder('Limpia espacios sobrantes');
$('sorted').onclick=()=>fillOrder('Ordena por '+($('match').value||chosen()[0]?.cols?.[0]||'')+' de A a Z');
$('paragraphs').onclick=()=>fillOrder('Quita párrafos repetidos');
$('tryDuplicates').onclick=()=>{
 if((out||sources.length||$('prompt').value)&&!confirm('¿Abrir una tabla de práctica y reemplazar la tarea actual?'))return;
 reset();switchType('excel');
 sources=[{name:'Ejemplo de duplicados',index:0,options:[{cols:['Radicado','Cliente','Valor'],rows:[['001','Cliente A',120000],['002','Cliente B',85000],['001','Cliente A',120000],['003','Cliente C',240000],['002','Cliente B',85000],['004','Cliente A',50000]]}]}];
 list();fillOrder('Quita filas repetidas')
};
function showAudit(d){
 const records=d.removed||[];
 $('audit').hidden=!records.length;$('audit').open=false;$('auditList').replaceChildren();
 if(!records.length)return;
 $('auditTitle').textContent='Revisar registros excluidos ('+records.length+')';
 for(const rec of records.slice(0,150))$('auditList').append(create('p','Registro '+rec.position+' · Se conservó el '+rec.first+' · '+rec.data.join('  |  ').slice(0,620)));
 if(records.length>150)$('auditList').append(create('p','Vista de los primeros 150 registros excluidos. El resultado principal incluye todas las filas conservadas.'))
}

const review=(proof=false)=>{
 try{
  let input=chosen(),mode=kind,instruction=$('prompt').value;
  if(!proof){
   if(newCitation()){openResearch(true);return}
   if(wantsProof()){startProof(false,true);return}
   const apa=academicIntent();
   if(apa){openResearch(apa==='cite');return}
   const task=direct();
   if(task){
    if(out&&!confirm('¿Actualizar la vista del resultado con esta operación? El archivo original se mantiene.'))return;
    const d=executeTask(task,input);
    show(d,task.kind,'Procesado sin IA · Sin uso de API');return
   }
  }else{
   mode=['citas','extractos'].includes(scope)?scope:'check-'+scope;
   input=[{text:reportSource}];if(support)input.push({text:support});
   instruction=(order||'Revisa rigurosamente este texto y explica cada observación.')+'\nAlcance elegido (tiene prioridad) — '+topicName(scope)+'. Limítate a mi pedido, sin aplicar cambios ni añadir otras revisiones.'
  }
  if(input.some(s=>s.cols)&&mode==='word'&&!$('rows').checked)throw Error('Para redactar a partir de una tabla, autoriza incluir filas o retira el archivo.');
  if(mode==='excel'&&input.every(s=>!s.cols)&&!input.length&&/repetid|duplicad/i.test(instruction))throw Error('Adjunta una tabla para poder quitar duplicados.');
  const req=requestBody(mode,instruction,input,$('rows').checked);
  if(!key){config();return}
  if(req.contents[0].parts[0].text.includes(key))throw Error('Retira la clave del contenido antes de continuar.');
  pending={input,req,kind:mode,models:[...models],apa:mode==='word'&&/\bapa\b/i.test(instruction)};
  $('to').textContent='Google Gemini · '+modeLabel()+' · '+(proof?topicName(scope):mode==='word'?'Word':'Excel');
  $('content').textContent=JSON.stringify(JSON.parse(req.contents[0].parts[0].text),null,2);$('system').textContent=req.systemInstruction.parts[0].text;
  $('retryinfo').textContent='Si hay un 503, permitir hasta dos reintentos con espera.'+(models[1]?' Último intento con '+models[1]+'.':'')+' Cada intento podría generar consumo.';
  $('consent').checked=false;$('send').disabled=true;$('confirm').showModal()
 }catch(e){handle(e)}
};
$('review').onclick=()=>review();$('consent').onchange=()=>$('send').disabled=!$('consent').checked;
$('confirm').onclose=()=>{pending=null;$('content').textContent='';$('system').textContent=''};
$('cancel').onclick=()=>controller?.abort();
$('send').onclick=async()=>{
 if(controller||!pending||!$('consent').checked)return;
 const p=pending;$('confirm').close();controller=new AbortController();const timer=setTimeout(()=>controller?.abort(),120000);
 const locked=[box,$('templates'),$('output'),$('connect'),$('report'),$('practice')];
 $('waiting').hidden=false;message();for(const n of locked)n.inert=true;
 $('waiting').scrollIntoView({block:'nearest'});
 try{
  const {d,model}=await resilientGenerate({...p,key,signal:controller.signal,retry:$('retry').checked,progress:t=>$('progress').textContent=t});
  if(!['word','excel'].includes(p.kind))report(d,p.input[0].text,'Gemini · '+model);
  else {if(p.apa)d.apa=true;show(d,p.kind,'Propuesta de Gemini · '+model)}
 }catch(e){
  handle(e);
  if(e.status===503||e.status===404||e.status===403){
   const change=create('button','Cambiar modelo');change.onclick=config;$('notice').append(change);
   if(e.status===503){const re=create('button','Volver a revisar el envío');re.onclick=()=>review(!['word','excel'].includes(p.kind)&&!!reportSource);$('notice').append(re)}
  }
 }finally{
  clearTimeout(timer);controller=null;$('waiting').hidden=true;for(const n of locked)n.inert=false
 }
};

function example(i){
 if((out||sources.length||$('prompt').value)&&!confirm('¿Abrir el ejemplo en lugar de tu tarea actual? Descarga primero lo que quieras conservar.'))return;
 reset();const [name,,,color,mode,prompt]=demo[i];switchType(mode);$('prompt').value=prompt;
 let d;
 if(i===0)d={title:'Acta de reunión de seguimiento',body:`## Objetivo
Revisar el avance de los expedientes y definir las próximas entregas.

**Fecha**  [PENDIENTE]
**Asistentes**  [PENDIENTE]

## Acuerdos
| Tarea | Responsable | Fecha límite |
| Verificar anexos | Coordinación | [PENDIENTE] |
| Preparar informe | Asistente | [PENDIENTE] |

## Próxima revisión
Confirmar el cierre de cada tarea antes de la próxima sesión.`};
 if(i===2)d={title:'Solicitud de copia de expediente',body:`[Ciudad], [fecha]

Señores
[Entidad o dependencia]

**Referencia**  [Número de expediente]

Cordial saludo.

Solicito una copia digital de los documentos del expediente de la referencia a los que me corresponda tener acceso. Agradezco indicar si requieren información adicional para tramitar la solicitud.

Quedo atento a su respuesta a través de [medio de contacto].

Atentamente,

[Nombre]
[Calidad en la que actúa]`};
 if(i===1){
  let data={cols:['Cliente','Honorarios'],rows:[['Cliente A',800000],['Cliente B',625000],['Cliente C',950000],['Cliente A',450000],['Cliente D',375000]]};
  sources=[{name:'Cobros ficticios',options:[data],index:0}];list();
  d=applyPlan({title:'Cobros por cliente',actions:[{op:'group_sum',a:'Cliente',b:'Honorarios',name:'Honorarios COP'},{op:'sort',a:'Honorarios COP',value:'desc'}],money:['Honorarios COP'],totals:['Honorarios COP'],chart:['Cliente','Honorarios COP']},[data])
 }
 if(i===3)d=applyPlan({mode:'new',title:name,cols:['Hecho por verificar','Documento','Ubicación','Estado','Acción pendiente'],rows:[['Entrega del documento','Acta de recibo','Anexo 1, pág. 2','Por comprobar','Cotejar con el original'],['Fecha de pago','Comprobante','Anexo 2, pág. 1','En revisión','Verificar fecha y valor'],['Notificación','[PENDIENTE]','','Sin soporte','Solicitar constancia']]},[]);
 updateTask();show(d,mode,'Ejemplo ficticio · Sin uso de API')
}
demo.forEach(([title,detail,tint,color,type],i)=>{
 const b=create('button');b.className='tile';
 const svg=`<svg viewBox="0 0 70 24" class="sign"><path d="M3 19Q36-9 21 13T33 12C26 31 55 7 66 12" stroke="currentColor" stroke-width="2" fill="none"/></svg>`;
 b.innerHTML=`<div class="thumb"><div class="paper"><span></span>${i===3?'<div class="grid"></div>':i===1?'<div class="bars"><b></b><b></b><b></b><b></b><b></b></div><span></span>':'<span></span><span></span><span></span><span></span><span></span>'+(i===2?svg:'<span></span><span></span>')}</div><b class="doc ${type}">${type==='word'?'W':'X'}</b></div><strong>${title}</strong><small>${detail}</small>`;
 b.style.setProperty('--tint',tint);b.style.setProperty('--accent',color);b.onclick=()=>example(i);$('demo').append(b)
});
