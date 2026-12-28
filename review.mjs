// El ámbito de cada tarea se decide antes de enviar texto a Gemini.
import {divideBody} from './apa.mjs?v=12';
const flat=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ').trim();
export const topics={general:'Revisión rigurosa',citas:'Citas y referencias',extractos:'Citas textuales',ortografia:'Ortografía',estilo:'Redacción y estilo',puntuacion:'Puntuación',gramatica:'Gramática',custom:'Tu instrucción'};
export const topicName=t=>t.split('+').map(k=>topics[k]||'Tu instrucción').join(' y ');
export function detectGoal(text){
 const s=flat(text);
 if(!s||/\b(?:agendar|programar|cita medica)\b/.test(s))return '';
 const reviewOnly=/sin (?:modificar|cambiar|reescribir|hacer)|solo (?:revisa|sugiere|recomienda)/.test(s);
 if((/\b(?:genera|redacta|crea|prepara|escribe|hazme|haz|elabora|resume|necesito|quiero|dame|devuelve)\s+(?:(?:una?|la|el|mi|este|esta)\s+)?(?:carta|ensayo|resumen|articulo|informe|documento|tabla|cuadro|acta|tutela|derecho|demanda|memorial|contrato|texto|ficha)\b/.test(s)||/^(quita|elimina|borra|retira)\b/.test(s)))return '';
 if(/^(?:(?:por favor|quiero que|necesito que) )?(?:resume|resumeme|sintetiza|traduce|convierte|reescribe|parafrasea)\b/.test(s))return '';
 const target=s.replace(/\b(?:sin|no|excepto|ignora|omite)\s+(?:(?:modificar|cambiar|cambies|hacer|agregar|usar|tocar|revisar|revises|corregir|tocando|la|las|el|los)\s+){0,3}(?:ortografia|redaccion|estilo|puntuacion|citas?|referencias?|gramatica)\b/g,'');
 const asks=target.split(/\b(?:solo|solamente|exclusivamente|unicamente)\b/).pop()||target;
 const picked=[];
 if(/\b(?:extrae|saca|obten|selecciona|extraeme|sacame|dame|busca)\b.*\b(?:fragmentos?|pasajes?|citas? (?:textual(?:es)?|directas?|literal(?:es)?))\b/.test(target)&&!/\b(?:faltan?|revisa|verifica)\b/.test(target))return 'extractos';
 if(/\b(?:citas?|citacion|citar|citame|referencias?|bibliografia|fuentes?)\b/.test(asks)){
  const extracts=/\b(?:extrae|extraer|saca|selecciona|seleccionar|obten|dame|necesito|quiero|busca|identifica|sacame|extraeme|encuentra)\b.*\b(?:citas? (?:textual(?:es)?|directas?|literal(?:es)?)|fragmentos?|pasajes?|citas? (?:de|del|sobre|acerca|relacionadas|para ilustrar))\b/.test(asks)&&!/\b(?:faltan?|falta|revisa|verifica)\b/.test(asks);
  picked.push(extracts?'extractos':'citas')
 }
 if(/\b(?:ortografia|ortografic[ao]s?|tildes?|acentuacion)\b/.test(asks))picked.push('ortografia');
 if(/\b(?:estilo|redaccion|coherencia|claridad|cohesion)\b/.test(asks))picked.push('estilo');
 if(/\b(?:comas?|puntuacion)\b/.test(asks))picked.push('puntuacion');
 if(/\b(?:concordancia|gramatica|gramaticales?|sintaxis)\b/.test(asks))picked.push('gramatica');
 if(picked.length)return picked.join('+');
 if(/\b(?:contradicciones|inconsistencias|razonamiento|argumentacion|falacias)\b/.test(s))return 'custom';
 if(reviewOnly||/revis[aer]|revision|sugier|sugerencias|recomiend|correccion|corrige/.test(s))return 'general';
 return ''
}
export const reviewRule=`Actúa como revisor riguroso de textos jurídicos y académicos de Colombia. Entrega SOLO lo que pidió el usuario. No apliques cambios. Hasta 24 hallazgos pertinentes en orden de lectura. Devuelve {"suggestions":[{"original":"fragmento literal mínimo del primer texto","context":"oración exacta que lo contiene una vez","topic":"ortografia|puntuacion|estilo|gramatica|citas|custom","category":"fenómeno concreto","type":"regla|estilo|verificar","suggestion":"alternativa mínima o dato por cotejar","rule":"criterio específico y condición","reason":"por qué se cumple en ese fragmento y qué efecto produce","check":"prueba concreta, excepción o fuente primaria necesaria"}]}.
No uses justificaciones vagas como «por regla general» ni «suena mejor». Para la tilde explica sílaba tónica, clase, terminación y posible excepción. Para la coma identifica su función y la estructura sintáctica. En concordancia identifica núcleo, número y persona. Para estilo explica la ambigüedad concreta y reconoce que es opcional. En datos verificables enuncia qué falta comprobar. Nunca afirmes que consultaste un documento externo. Separa errores ortográficos de cambios de identidad institucional. Un nombre propio requiere cotejo, no afirmes la grafía registral ni deduzcas su pronunciación. Conserva citas textuales, fechas, negaciones, números y alcance jurídico. No agregues URL, fuentes, normas, autores, DOI ni hechos. Si no hay hallazgos responde {"suggestions":[]}.`;
export const citationRule=`Atiende EXCLUSIVAMENTE las citas que pide el investigador. Devuelve {"suggestions":[{"original":"pasaje literal continuo del primer archivo","context":"oración literal que contiene el pasaje una sola vez","issue":"apoyo|localizador|bibliografia|extracto","reason":"por qué este pasaje concreto requiere respaldo o cómo responde al pedido","evidence":"solo texto literal del segundo archivo o cadena vacía"}]}. Hasta 24 resultados, sin reescribir el trabajo. Si se piden pasajes textuales del documento devuelve extractos literales pertinentes, no opiniones generales ni paráfrasis. Si se piden citas de respaldo, el primer archivo es el trabajo y el segundo, si existe, es la fuente. Selecciona una afirmación del trabajo y un fragmento de soporte literal del segundo archivo de 12 a 320 caracteres. Si falta respaldo deja evidence vacío. Distingue palabras ajenas, datos empíricos, citas sin localizador y problemas de correspondencia autor-año. Nunca inventes atribuciones, páginas, DOI, títulos ni fechas. No propongas cambios de redacción, puntuación ni ortografía. Respeta los espacios y la caja. No agregues URLs. Si no hay evidencia pertinente devuelve {"suggestions":[]}.`;
export const guides={
 accent:['RAE · Acentuación','https://www.rae.es/libro-estilo-lengua-espa%C3%B1ola/acentuaci%C3%B3n'],
 name:['RAE · Nombres propios','https://www.rae.es/buen-uso-espa%C3%B1ol/acentuaci%C3%B3n-gr%C3%A1fica-de-los-nombres-propios'],
 unit:['Unidad para las Víctimas · Reseña oficial','https://www.unidadvictimas.gov.co/resena-de-la-unidad/'],
 comma:['RAE · Coma','https://www.rae.es/dpd/coma'],
 grammar:['RAE · Concordancia','https://www.rae.es/libro-estilo-lengua-espa%C3%B1ola/concordancia-de-sujeto-y-verbo'],
 apa:['APA Style · Autor y fecha','https://apastyle.apa.org/style-grammar-guidelines/citations/basic-principles/author-date']
};
const mask=s=>s.replace(/“[^”]*”|«[^»]*»|"[^"]*"|^> .+$/gm,m=>'\u0000'.repeat(m.length));
const aguda='Si la sílaba tónica es la última y la palabra termina en vocal o en n o s precedidas de vocal, lleva tilde. La mayúscula no elimina esa tilde.';
const accented='víc-ti-mas víc-ti-ma in-ves-ti-ga-ción a-ná-li-sis hi-pó-te-sis ju-rí-di-co ju-rí-di-ca cien-tí-fi-co cien-tí-fi-ca or-to-gra-fí-a me-to-do-lo-gí-a de-fi-ni-ción re-co-men-da-ción in-for-ma-ción con-clu-sión tam-bién a-de-más in-te-rés'.split(' ');
function accent(original,index){
 const split=accented.find(t=>flat(t.replaceAll('-',''))===original.toLowerCase());
 if(!split)return null;
 const parts=split.split('-'),stress=parts.findIndex(x=>/[áéíóú]/.test(x)),word=parts.join(''),kind=parts.length-stress;
 const rule=kind===1?aguda:kind===3?'Las esdrújulas llevan siempre tilde, también cuando se escriben en mayúsculas.':'La vocal cerrada tónica junto a una abierta átona forma hiato y debe tildarse.';
 const reason='En «'+split+'» el acento recae en «'+parts[stress]+'». '+(kind===1?'Es aguda y termina en «'+word.at(-1)+'» precedida de vocal.':kind===3?'La sílaba tónica es la antepenúltima. Por eso es esdrújula.':'La í y la a se pronuncian en sílabas distintas.');
 const suggestion=original===original.toUpperCase()?word.toUpperCase():original[0]===original[0].toUpperCase()?word[0].toUpperCase()+word.slice(1):word;
 return {type:'regla',topic:'ortografia',category:'Acentuación',index,original,suggestion,rule,reason,check:'Si es una transcripción, contrasta la grafía con la fuente antes de intervenir.',guide:'accent',basis:'Análisis lingüístico'}
}
function unitNotes(text,scope){
 const items=[];
 if(scope!=='general'&&!scope.includes('ortografia'))return items;
 for(const match of mask(text).matchAll(/\bunidad\s+(?:de\s+(?:las\s+)?|para\s+las\s+)v[ií]ctimas\b/giu)){
  const original=match[0],index=match.index,token=original.split(/\s+/).at(-1);
  if(!token.toLowerCase().includes('í'))items.push(accent(token,index+original.length-token.length));
  if(scope==='general'&&/\bde\b/i.test(original))items.push({original,index,type:'verificar',topic:'custom',category:'Identificación institucional',suggestion:'Confirmar cuál es la entidad antes de sustituir su nombre.',rule:'La denominación depende del organismo concreto y de la fecha del documento.',
   reason:'Sustituir «de» por «para las» cambia la denominación. Si se trata de la entidad nacional colombiana, su nombre completo es Unidad para la Atención y Reparación Integral a las Víctimas. La entidad también utiliza Unidad para las Víctimas.',
   check:'Coteja el membrete y el acto con la reseña oficial. Si es una dependencia territorial o una transcripción, conserva la denominación de su fuente.',guide:'unit',basis:'Cotejo de fuentes'});
  if(items.length>=60)break
 }
 return items
}
function protect(x){
 const {original:o,suggestion:s}=x;
 const nums=v=>v.match(/\d+(?:[./-]\d+)*/g)?.join('|')||'';
 const modal=v=>flat(v).match(/\b(?:no|sin|nunca|excepto|salvo|podra|puede|debe|debera|prohibe|obliga)\b/g)?.join('|')||'';
 if(nums(o)!==nums(s)||modal(o)!==modal(s)||/\b(?:ley|decreto|expediente|radicado|sentencia|artículo|doi|cédula)\b/i.test(o))return {...x,type:'verificar',topic:'custom',category:'Dato o alcance jurídico',suggestion:'Mantener el pasaje hasta cotejar la fuente.',rule:'Una cifra, referencia normativa, negación o verbo modal puede delimitar el alcance de la afirmación.',reason:'La propuesta afecta un dato identificador o una condición que puede alterar el sentido del texto.',check:'Compara la cifra, la referencia y la obligación o excepción con el documento original.'};
 if(/\b(?:unidad|ministerio|tribunal|secretar[ií]a|corte|instituto|universidad|entidad|instituci[oó]n|denominaci[oó]n)\b/iu.test(o+' '+x.category))return {...x,type:'verificar',topic:'custom',category:'Nombre institucional',suggestion:'Verificar la denominación en el documento oficial.',rule:'El nombre formal de una entidad depende de la institución y el periodo citado.',reason:'Ampliar o sustituir el nombre podría identificar otro organismo o alterar una transcripción.',check:'Contrasta el encabezado del acto y la denominación publicada por la institución. No extrapoles el nombre vigente a otras fechas.'};
 if(/apellido|antrop[oó]nimo|nombre propio|nombre de persona|identidad/i.test(x.category+' '+x.reason)||/^(?:\p{Lu}\p{L}{1,30}\s+){1,4}\p{Lu}\p{L}{1,30}$/u.test(o)||(/^\p{Lu}\p{L}+$/u.test(o)&&flat(o)===flat(s)&&!accent(o,x.index))){
  const end=s.trim().match(/[áéíóú]([ns])$/iu);
  return {...x,type:'verificar',topic:'ortografia',category:'Posible nombre propio',suggestion:'Conservar la grafía hasta contrastarla con el soporte de identidad.',rule:end?aguda:'En los nombres hispánicos la acentuación depende de cómo se pronuncien. La ortografía no prueba la identidad.',
   reason:end?'La terminación en «'+end[1].toLowerCase()+'» justificaría esa tilde solo si el acento recae en la última sílaba. El texto no acredita por sí solo la pronunciación ni la grafía registrada.':'El parecido con otro nombre conocido no demuestra cómo se escribe el de esta persona. Una diferencia de grafía puede crear inconsistencias en el expediente.',
   check:'Contrasta con el documento de identidad o la fuente primaria. Si es una transcripción literal, respeta la grafía de la fuente.',guide:'name',basis:'Cotejo documental'}
 }
 return x
}


function locate(text,key,context){
 const i=text.indexOf(key);
 if(i<0||text.lastIndexOf(key)===i)return i;
 if(typeof context!=='string'||!context.includes(key)||context.indexOf(key)!==context.lastIndexOf(key))return -2;
 const c=text.indexOf(context);
 return c<0||text.lastIndexOf(context)!==c?-2:c+context.indexOf(key)
}
const citeTypes={
 apoyo:['Afirmación por respaldar','Un dato empírico o atribuido a terceros necesita una fuente pertinente.','Coteja la tesis con el pasaje completo antes de atribuirlo. Registra solamente la autoría, la fecha y la ubicación comprobadas.'],
 localizador:['Cita textual','El lector debe poder localizar las palabras reproducidas en la obra.','Contrasta la transcripción y comprueba el número de página o el párrafo real.'],
 bibliografia:['Cita y referencia','Una cita autor-fecha debe permitir identificar la obra utilizada.','Compara primer autor, año, título y edición con la obra consultada. Verifica excepciones como las comunicaciones personales.'],
 extracto:['Pasaje literal','Una cita textual conserva las palabras de la obra y se interpreta dentro de su contexto.','Busca la autoría, la edición y la página real. La línea del texto importado no equivale a la página de la obra.']
};
function citeItem(o,index,issue,reason,evidence='',second=''){
 const [category,rule,check]=citeTypes[issue],at=typeof evidence==='string'&&evidence.length>=12&&evidence.length<=320?second.indexOf(evidence):-1;
 const ok=at>=0&&at===second.lastIndexOf(evidence);
 const suggestion=issue==='extracto'?'Pasaje localizado literalmente. Comprueba su contexto antes de citarlo.':ok?'Posible respaldo · Segundo archivo, línea '+second.slice(0,at).split('\n').length+'\n«'+evidence+'»':'[FUENTE PENDIENTE] Verifica la referencia y el pasaje en la obra consultada.';
 return {original:o,index,category,rule,check,reason:reason+(ok?' La coincidencia textual no garantiza que el pasaje apoye la afirmación.':evidence?' Se descartó la evidencia porque no se localizó de forma inequívoca.':''),type:'verificar',topic:issue==='extracto'?'extractos':'citas',suggestion,guide:'apa'}
}
export function validateSuggestions(obj,source,scope='general',second='',instruction=''){
 if(!Array.isArray(obj?.suggestions))throw Error('No se recibió una lista de observaciones válida. No se modificó tu texto.');
 const cite=['citas','extractos'].includes(scope),text=cite?source:mask(source),items=unitNotes(source,scope),stats={};
 const drop=why=>stats[why]=(stats[why]||0)+1;
 for(const item of obj.suggestions.slice(0,50)){
  const o=item?.original||'',reason=item?.reason;
  if(typeof o!=='string'||!o.trim()||o.length>1000||typeof reason!=='string'||reason.trim().length<18){drop('Falta el fragmento o una explicación concreta');continue}
  const index=locate(text,o,item.context);
  if(index<0||source.slice(index,index+o.length)!==o){drop(index===-2?'Coincidencia ambigua':source.includes(o)?'Cita protegida':'Fragmento sin coincidencia literal');continue}
  if([item.rule,reason,item.check,item.suggestion].some(f=>typeof f==='string'&&/(https?:\/\/|www\.|doi\.org|10\.\d{4,9}\/)/i.test(f))){drop('Enlace o identificador no verificado');continue}
  if(items.some(x=>x.guide==='unit'&&index<x.index+x.original.length&&index+o.length>x.index)){drop('Denominación y tilde evaluadas por separado');continue}
  let x;
  if(cite){
   if(!Object.hasOwn(citeTypes,item.issue)||(item.issue==='extracto')!==(scope==='extractos')){drop('Fuera de la instrucción');continue}
   if(scope==='extractos'&&(o.length<12||o.length>320)){drop('Extensión del extracto no admitida');continue}
   x=citeItem(o,index,item.issue,reason.slice(0,600),item.evidence,second)
  }else{
   if(typeof item.suggestion!=='string'||!item.suggestion.trim()||item.suggestion===o){drop('Sin propuesta diferenciada');continue}
   const cut=s=>typeof s==='string'?s.trim().slice(0,650):'';
   const alt=accent(o,index),category=cut(item.category).slice(0,72)||'Revisión';
   const guide=/tilde|acentuac/i.test(category+reason)?'accent':/coma\b/i.test(category+reason)?'comma':/concordan/i.test(category)?'grammar':undefined;
   x=alt&&alt.suggestion===item.suggestion&&!/apellido|nombre propio/i.test(reason)?alt:protect({original:o,index,category,type:['regla','estilo'].includes(item.type)?item.type:'verificar',topic:cut(item.topic),rule:cut(item.rule),reason:cut(reason),check:cut(item.check),suggestion:cut(item.suggestion),guide});
   if(scope!=='general'&&!scope.split('+').includes(x.topic)){drop('Fuera de tu instrucción');continue}
   if(x.rule.length<12||x.check.length<10||x.reason===x.rule||/^(?:por regla general|mejora la claridad|es más claro|se escribe así|suena mejor)[. ]*$/i.test(x.reason)){drop('Regla o justificación insuficiente');continue}
  }
  if(items.some(r=>r.index===index&&r.original===o&&r.suggestion===x.suggestion)){drop('Propuesta repetida');continue}
  items.push(x)
 }
 if(scope==='extractos'){
  const counts={una:1,un:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10};
  const match=flat(instruction).match(/\b([1-9]\d?|una?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+(?:citas?|pasajes?|fragmentos?)\b/);
  const limit=Math.min(24,match?(counts[match[1]]||Number(match[1])):24);
  if(items.length>limit)stats['Superan la cantidad solicitada o el máximo de 24']=items.splice(limit).length
 }
 if(obj.suggestions.length>50)stats['Fuera del límite']=obj.suggestions.length-50;
 return {items:items.sort((a,b)=>a.index-b.index),stats,omitted:Object.values(stats).reduce((a,b)=>a+b,0)}
}
function citeCheck(text){
 const {main,refs}=divideBody(text),items=[];
 const re=/\(([^()\n;]{1,80}?),\s*((?:19|20)\d\d[a-z]?|s\.\s*f\.)(?:,\s*[^()]{1,50})?\)|([\p{Lu}][\p{L}'’-]+(?: et al\.)?)\s+\(((?:19|20)\d\d[a-z]?)\)/gu;
 for(const m of main.matchAll(re)){
  const name=flat(m[1]||m[3]).split(/,| & | y | et al\./)[0],year=flat(m[2]||m[4]);
  const same=refs.filter(r=>flat(r).startsWith(name)&&flat(r).includes(year));
  if(same.length!==1)items.push(citeItem(m[0],m.index,'bibliografia',same.length?'Hay varias entradas que comparten el primer autor y el año.':'No se halló una entrada inequívoca con ese primer autor y año en la lista final. Revisa si hay un apellido compuesto o una fecha abreviada.'));
  if(items.length>=50)break
 }
 for(const m of main.matchAll(/“([^”]+)”|«([^»]+)»|"([^"\n]+)"/gu)){
  const nearby=main.slice(Math.max(0,m.index-90),m.index+m[0].length+90);
  if(!/\b(pp?\.|párr\.|pág\.|sección|cap\.)\s*\w/iu.test(nearby))items.push(citeItem(m[0],m.index,'localizador','No se encontró página o localizador habitual cerca del fragmento. Confirma si las comillas reproducen palabras ajenas o solo destacan un término.'));
  if(items.length>=65)break
 }
 return items
}
function localExplanation(m){
 const a=accent(m.original,m.index);if(a)return a;
 const copy={...m,type:'verificar',topic:'ortografia',rule:'La grafía debe corresponder al significado y a la forma gramatical empleada.',check:'Comprueba el sentido y la función de la palabra dentro de la oración.'};
 if(m.category==='Repetición')return {...copy,type:'estilo',topic:'estilo',rule:'Dos palabras consecutivas iguales pueden ser énfasis o una duplicación accidental.',reason:'«'+m.suggestion+'» aparece dos veces seguidas. Si ambas cumplen la misma función, basta con una para expresar la idea.',check:'Conserva la repetición si tiene valor expresivo o forma parte de una declaración literal.'};
 if(['Espaciado','Puntuación'].includes(m.category))return {...copy,type:'regla',topic:'puntuacion',guide:m.original.includes(',')?'comma':undefined,rule:'En prosa, los signos de cierre se unen a lo que precede y se separan de la palabra posterior. Entre palabras suele bastar un espacio.',check:'Descarta que sea una columna alineada, una cifra o un código.'};
 const reasons={haiga:'Si es el subjuntivo de haber, corresponde «haya». «Haiga» puede ser un sustantivo.',atravez:'La locución «a través» se escribe en dos palabras, con s y tilde por ser aguda terminada en s.',atraves:'Para expresar medio o recorrido se separa la preposición a de «través», aguda acabada en s.',haci:'Para expresar «de esta manera» se usa el adverbio así, agudo terminado en vocal.',hize:'El pretérito de hacer en primera persona se escribe con c ante la e.',desicion:'La familia de «decidir» conserva c. «Decisión» tiene s en la última sílaba y tilde por ser aguda terminada en n.',exepcion:'En «excepción» se mantiene el grupo xc y se marca la última sílaba por ser aguda acabada en n.',conosco:'El presente en primera persona de conocer presenta el grupo zc, igual que reconozco.',demasido:'Para indicar exceso de cantidad o grado falta una a en la terminación de «demasiado».',jurisprudensia:'«Jurisprudencia» se escribe con c en el sufijo -encia.','iva a realizar':'Para expresar una acción prevista se emplea el imperfecto «iba» de ir. Descarta primero que IVA sea un impuesto.','en base a':'«Con base en» presenta el fundamento del argumento. Es una elección de estilo que depende de la convención editorial.'};
 if(m.original.toLowerCase()==='en base a'){copy.type='estilo';copy.topic='estilo'}
 copy.reason=reasons[m.original.toLowerCase()]||m.reason;
 return copy
}

export function quickReview(source,scope="general"){
 const visible=mask(source),items=unitNotes(source,scope);
 if(scope.includes('citas'))items.push(...citeCheck(source));
 const rules=[
  [/\b(haiga|atravez|atraves|haci|hize|definicion|interes|jurisprudensia|cientifico|cientifica|investigacion|analisis|hipotesis|metodologia|conclusion|informacion|tambien|ademas|ortografia|juridico|juridica|desicion|exepcion|recomendacion|demasido|conosco|iva a realizar|en base a)\b/giu,'Ortografía y uso',s=>({
   haiga:'haya',atravez:'a través',atraves:'a través',haci:'así',hize:'hice',definicion:'definición',interes:'interés',jurisprudensia:'jurisprudencia',cientifico:'científico',cientifica:'científica',investigacion:'investigación',analisis:'análisis',hipotesis:'hipótesis',metodologia:'metodología',conclusion:'conclusión',informacion:'información',tambien:'también',ademas:'además',ortografia:'ortografía',juridico:'jurídico',juridica:'jurídica',desicion:'decisión',exepcion:'excepción',recomendacion:'recomendación',demasido:'demasiado',conosco:'conozco','iva a realizar':'iba a realizar','en base a':'con base en'
  })[s.toLowerCase()],'Revisa la grafía o la expresión según el contexto.'],
  [/(?<!\p{L})(\p{L}{2,})[ \t]+\1(?!\p{L})/giu,'Repetición',(_,m)=>m[1],'La misma palabra aparece dos veces seguidas.'],
  [/[\p{L}\d][ \t]+[.,;:!?]/gu,'Puntuación',s=>s.replace(/[ \t]+/g,''),'El signo suele ir unido a la palabra anterior.'],
  [/\p{L}[,;]\p{L}/gu,'Espaciado',s=>s[0]+s[1]+' '+s[2],'Comprueba si falta un espacio después del signo.'],
  [/\p{L}[ \t]{2,}\p{L}/gu,'Espaciado',s=>s.replace(/[ \t]+/g,' '),'Hay varios espacios entre palabras.']
 ];
 for(const [re,category,suggest,reason] of rules){
  for(const m of visible.matchAll(re)){
   if(items.length>=100)break;
   if(m[0]!==source.slice(m.index,m.index+m[0].length))continue;
   let suggestion=suggest(m[0],m);
   if(!suggestion)continue;
   if(m[0]===m[0].toUpperCase())suggestion=suggestion.toUpperCase();
   else if(m[0][0]===m[0][0].toUpperCase())suggestion=suggestion[0].toUpperCase()+suggestion.slice(1);
   const x=localExplanation({original:m[0],index:m.index,category,suggestion,reason});
   if(scope==='general'||scope.split('+').includes(x.topic))items.push(x)
  }
 }
 return {items:items.sort((a,b)=>a.index-b.index),omitted:0}
}
