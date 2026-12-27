import {readFile,excelBytes,wordBytes} from './files.mjs';
import {generate,requestBody,applyPlan,validateOutput} from './engine.mjs';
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
let key='',model='gemini-3.6-flash',kind='word',sources=[],out=null,pending=null,controller=null;
const chosen=()=>sources.map(s=>s.options[s.index]);
const message=(s='',error=false)=>{$('notice').textContent=s;$('notice').className=error?'error':'';$('notice').hidden=!s};
const handle=e=>{message(e.message||'No se pudo completar la tarea.',true);$('notice').scrollIntoView({block:'nearest'})};
function forget(){
 key='';$('token').value='';$('conn').textContent='Conectar Gemini';$('connect').classList.remove('ready')
}
window.addEventListener('pagehide',()=>{forget();controller?.abort()});
function config(){
 $('token').value='';$('token').placeholder=key?'En uso. Deja vacío para conservarla':'Pega tu nueva clave aquí';
 $('model').value=model;$('keywarn').textContent='';$('config').showModal()
}
$('connect').onclick=config;$('help').onclick=()=>$('guide').showModal();
all('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('config').onclose=()=>{$('token').value=''};
$('forget').onclick=()=>{forget();$('config').close();message('Se retiró la clave de esta pestaña.')};
$('use').onclick=()=>{
 const k=$('token').value.trim()||key,m=$('model').value.trim();
 if(!/^[a-zA-Z0-9_.-]{20,240}$/.test(k))return $('keywarn').textContent='Pega una clave nueva de Google AI Studio, sin comillas ni espacios.';
 if(!/^gemini-[a-z0-9.-]{2,65}$/.test(m))return $('keywarn').textContent='El identificador de modelo debe empezar por gemini-.';
 key=k;model=m;$('token').value='';$('conn').textContent='Clave en sesión';$('connect').classList.add('ready');$('config').close();message('Clave en memoria. Google la comprobará al enviar la primera solicitud.')
};
const switchType=k=>{
 kind=k;all('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind));
 $('prompt').placeholder=k==='word'?'Redacta un acta de reunión con los acuerdos, responsables y fechas que aparecen en mis notas…':'Agrupa por cliente, suma los honorarios en COP y agrega un gráfico de barras…'
};
all('[data-kind]').forEach(b=>b.onclick=()=>switchType(b.dataset.kind));
function list(){
 $('sources').replaceChildren();$('rows').checked=false;$('include').hidden=!chosen().some(s=>s.cols);
 sources.forEach((s,i)=>{
  const d=s.options[s.index],div=create('div');div.className='source';
  div.append(create('b',s.name));
  if(s.options.length>1){
   const sel=create('select');sel.setAttribute('aria-label','Selecciona la hoja de '+s.name);
   s.options.forEach((x,j)=>sel.add(new Option(x.label,j,j===s.index,j===s.index)));sel.onchange=()=>{s.index=Number(sel.value);list()};div.append(sel)
  }
  div.append(create('span',d.cols?d.rows.length+' filas · '+d.cols.length+' columnas':d.text.length+' caracteres'));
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
   sources.push({name:file.name,index:0,options});list()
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
 out={d,mode};$('origin').textContent=origin;$('title').value=d.title;$('output').hidden=false;
 $('body').hidden=mode!=='word';$('table').hidden=mode!=='excel';$('body').value=d.body||'';$('summary').textContent='';
 $('download').querySelector('span').textContent=mode==='word'?'Descargar Word':'Descargar Excel';
 $('hint').textContent=mode==='word'?'Edita el texto antes de descargar. Usa ## para títulos.':'Haz clic en una celda para editar su valor.';
 if(mode==='excel'){
  $('summary').textContent=[d.rows.length+' filas',...d.notes,...(d.chart.length?['Gráfico incluido en la descarga']:[])].join(' · ');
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
  const d=values(),word=out.mode==='word';const data=word?wordBytes(d.title,d.body):excelBytes(d.title,d);
  const link=create('a');link.href=URL.createObjectURL(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.'+(word?'wordprocessingml.document':'spreadsheetml.sheet')}));
  link.download='Nexus - '+d.title.replace(/[\\/:*?"<>|\x00-\x1f]/g,' ').slice(0,75)+(word?'.docx':'.xlsx');
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }catch(e){handle(e)}
};
$('reuse').onclick=()=>{
 try{const d=values();if(sources.length&&!confirm('¿Sustituir los adjuntos de trabajo por este resultado? Los archivos originales se conservan.'))return;
 sources=[{name:'Resultado anterior',index:0,options:[out.mode==='word'?{text:d.title+'\n'+d.body}:{cols:[...d.cols],rows:structuredClone(d.rows)}]}];
 list();switchType(out.mode);$('prompt').value='';$('prompt').focus();window.scrollTo(0,0)
 }catch(e){handle(e)}
};
function reset(){
 sources=[];out=null;list();message();$('body').value='';$('title').value='';$('prompt').value='';$('table').replaceChildren();$('output').hidden=true;
}
$('reset').onclick=()=>{if((out||sources.length||$('prompt').value)&&!confirm('¿Limpiar la tarea y el resultado de esta pestaña? Descarga primero lo que quieras conservar.'))return;reset();$('prompt').focus()};
const review=()=>{
 try{
  const input=chosen();if(input.some(s=>s.cols)&&kind==='word'&&!$('rows').checked)throw Error('Para redactar a partir de una tabla, autoriza incluir filas o retira el archivo.');
  const req=requestBody(kind,$('prompt').value,input,$('rows').checked);
  if(!key){config();return}
  if(req.contents[0].parts[0].text.includes(key))throw Error('Retira la clave del contenido antes de continuar.');
  pending={input,req,kind};$('to').textContent='Google Gemini · '+model+' · '+(kind==='word'?'Word':'Excel');
  $('content').textContent=JSON.stringify(JSON.parse(req.contents[0].parts[0].text),null,2);$('system').textContent=req.systemInstruction.parts[0].text;
  $('consent').checked=false;$('send').disabled=true;$('confirm').showModal()
 }catch(e){handle(e)}
};
$('review').onclick=review;$('consent').onchange=()=>$('send').disabled=!$('consent').checked;
$('confirm').onclose=()=>{pending=null;$('content').textContent='';$('system').textContent=''};
$('cancel').onclick=()=>controller?.abort();
$('send').onclick=async()=>{
 if(controller||!pending||!$('consent').checked)return;
 const p=pending;$('confirm').close();controller=new AbortController();const timer=setTimeout(()=>controller?.abort(),120000);
 $('waiting').hidden=false;message();for(const n of [box,$('templates'),$('output'),$('connect')])n.inert=true;
 try{const d=await generate(p.kind,p.req,p.input,model,key,controller.signal);show(d,p.kind,'Propuesta de Gemini · '+(p.kind==='word'?'Word':'Excel'))}
 catch(e){handle(e)}finally{clearTimeout(timer);controller=null;$('waiting').hidden=true;for(const n of [box,$('templates'),$('output'),$('connect')])n.inert=false}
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
 show(d,mode,'Ejemplo ficticio · Sin uso de API')
}
demo.forEach(([title,detail,tint,color,type],i)=>{
 const b=create('button');b.className='tile';
 const svg=`<svg viewBox="0 0 70 24" class="sign"><path d="M3 19Q36-9 21 13T33 12C26 31 55 7 66 12" stroke="currentColor" stroke-width="2" fill="none"/></svg>`;
 b.innerHTML=`<div class="thumb"><div class="paper"><span></span>${i===3?'<div class="grid"></div>':i===1?'<div class="bars"><b></b><b></b><b></b><b></b><b></b></div><span></span>':'<span></span><span></span><span></span><span></span><span></span>'+(i===2?svg:'<span></span><span></span>')}</div><b class="doc ${type}">${type==='word'?'W':'X'}</b></div><strong>${title}</strong><small>${detail}</small>`;
 b.style.setProperty('--tint',tint);b.style.setProperty('--accent',color);b.onclick=()=>example(i);$('demo').append(b)
});
