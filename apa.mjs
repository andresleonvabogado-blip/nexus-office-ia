// Asistente bibliográfico sin conexión a servicios de terceros.
const need=(v,m)=>{if(!v)throw Error(m)};
const trim=s=>String(s||'').replace(/\s+/g,' ').trim();
const withoutDot=s=>s.replace(/\.$/,'');
const end=s=>/[.!?]$/.test(s)?s:s+'.';
const refHead=/^(?:#{1,4}\s*)?(?:\*\*)?(?:referencias(?: bibliogr[aá]ficas)?|bibliograf[ií]a|references)(?:\*\*)?:?$/i;
export function divideBody(body){
 const lines=body.split(/\r?\n/),i=lines.findIndex(x=>refHead.test(x.trim()));
 if(i<0)return {main:body,refs:[]};
 return {main:lines.slice(0,i).join('\n').trimEnd(),refs:lines.slice(i+1).map(x=>x.trim()).filter(Boolean)}
}
export function prepareAPA(text='',title=''){
 const t=text.trim().replace(/\r\n?/g,'\n');
 need(t.length<=150000,'Divide el documento en secciones de hasta 150.000 caracteres.');
 const first=t.split('\n')[0]||'';
 const canTitle=first&&!first.startsWith('|')&&first.length<=100&&t.includes('\n')&&!/[.!?;:]$/.test(first)&&!refHead.test(first);
 const heading=title||(canTitle?first.replace(/^#+\s+/,'').replaceAll('**',''):'[Título del trabajo]');
 return {title:heading,body:!title&&canTitle?t.slice(first.length).trimStart():t,apa:true,notes:['APA 7 · Trabajo estudiantil · Revisa el título y los encabezados antes de descargar.']}
}
export function citation(values){
 const v=Object.fromEntries(Object.entries(values).map(([k,s])=>[k,trim(s)]));
 const authors=v.authors.split(';').map(trim).filter(Boolean).map(a=>{
  const parts=a.split(',').map(trim);
  need(parts.length<=2&&parts.every(Boolean),'Escribe cada autor como Apellido, Nombre. Para una entidad usa el nombre completo.');
  const initials=parts[1]?.split(/\s+|\.(?=\p{L})/u).filter(Boolean).map(w=>w.split('-').map(p=>p[0]?.toUpperCase()+'.').join('-')).join(' ');
  return {surname:parts[0],ref:parts[0]+(initials?', '+initials:'')}
 });
 need(authors.length,'Falta el autor o la entidad. Si la fuente no tiene autor, revisa manualmente la entrada.');
 need(authors.length<=20,'Para más de 20 autores, prepara la referencia manualmente.');
 const names=authors.map(a=>a.ref),year=v.year||'s. f.';
 need(!v.year||/^(?:[12]\d{3}[a-z]?|s\. f\.)$/.test(v.year),'Indica el año con cuatro cifras o deja el campo vacío si la obra no tiene fecha.');
 need(v.title,'Escribe el título tal como aparece en la fuente.');
 need(v.source,'Falta la revista, editorial o sitio.');
 const listed=names.length===1?names[0]:names.slice(0,-1).join(', ')+', & '+names.at(-1);
 const short=authors.length===1?authors[0].surname:authors.length===2?authors[0].surname+' & '+authors[1].surname:authors[0].surname+' et al.';
 const narrative=authors.length===2?authors[0].surname+' y '+authors[1].surname:short;
 const link=v.url.replace(/^doi:\s*/i,'').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'');
 const doi=/^10\.\d{4,9}\/\S+$/i.test(link);
 need(!link||doi||(/^https?:\/\/[^\s/]+(?:\/\S*)?$/i.test(link)&&!/^https?:\/\/(?:dx\.)?doi\.org/i.test(link)),'Revisa el DOI o la URL. No se agregó ningún identificador.');
 need(v.type!=='web'||link,'Incluye la URL de la página web.');
 let ref=end(listed)+' ('+year+'). ';
 const pages=v.pages.replace(/(\d)\s*[-–]\s*(?=\d)/g,'$1–');
 if(v.type==='article'){
  need(!v.issue||v.volume,'Si hay número de revista, completa el volumen para esta plantilla.');
  ref+=end(v.title)+' *'+v.source+(v.volume?', '+v.volume:'')+'*'+(v.issue?'('+v.issue+')':'')+(pages?', '+pages:'')+'.'
 }else{
  ref+='*'+withoutDot(v.title)+'*'+(/[!?]$/.test(v.title)?'':'.');
  if(v.source.toLowerCase()!==listed.toLowerCase())ref+=' '+end(v.source);
 }
 if(link)ref+=' '+(doi?'https://doi.org/'+link:link);
 let page=v.locator.replace(/^pp?\.\s*/i,'').replace(/(\d)\s*[-–]\s*(?=\d)/g,'$1–');
 if(/^\d+(?:–\d+)?$/.test(page))page=(page.includes('–')?'pp. ':'p. ')+page;
 need(!v.quote||page,'Para una cita textual indica la página o un localizador, por ejemplo «párr. 4».');
 need(!v.quote||v.quote.split(/\s+/).length<40,'Desde 40 palabras utiliza una cita en bloque. Añade el texto con > al inicio y usa el localizador de la fuente.');
 const where=page?', '+page:'';
 const par='('+short+', '+year+where+')',nar=narrative+' ('+year+where+')';
 const warnings=[];
 if(!v.year)warnings.push('Se usó s. f. Confirma que la obra no tenga fecha.');
 if(v.type==='article'&&(!v.volume||!v.issue||!v.pages))warnings.push('Comprueba volumen, número y páginas o identificador del artículo.');
 if(v.type==='article'&&!doi)warnings.push('Revisa si la revista asignó un DOI.');
 return {ref,par,nar,text:v.quote?'“'+v.quote+'” '+par:v.format==='narrative'?nar:par,warnings}
}
export function addReference(body,ref){
 const {main,refs}=divideBody(body);
 if(!refs.includes(ref))refs.push(ref);
 refs.sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base',ignorePunctuation:true}));
 return [main,'## Referencias',...refs].filter(Boolean).join('\n\n')
}
