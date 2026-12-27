// Las observaciones son datos de solo lectura. No devuelven una versión reescrita.
export const reviewRule='Tu tarea exclusiva es revisar ortografía, puntuación, gramática, claridad, precisión y estilo académico en español colombiano, sin hacer cambios al documento ni entregar una versión corregida. Devuelve {"suggestions":[{"original":"fragmento literal continuo del material","suggestion":"propuesta concreta","reason":"justificación breve","category":"Ortografía"}]}. Hasta 45 observaciones, en orden de lectura. No añadas opiniones sin fundamento. No cambies ni corrijas el interior de citas literales, citas en bloque, identificadores, nombres propios o citas bibliográficas. Si dudas, explica que debe verificarse. Si no hay hallazgos, devuelve {"suggestions":[]}.';
const pattern=/“[^”]*”|«[^»]*»|"[^"]*"|^> .+$/gm;
function mask(s){return s.replace(pattern,m=>' '.repeat(m.length))}
export function validateSuggestions(obj,source){
 if(!Array.isArray(obj?.suggestions))throw Error('La respuesta no contiene una revisión válida. Tu texto sigue intacto.');
 const visible=mask(source),seen=new Set(),items=[];
 for(const item of obj.suggestions.slice(0,60)){
  if(!['original','suggestion','reason'].every(k=>typeof item?.[k]==='string'&&item[k].trim()&&item[k].length<=1000))continue;
  const index=visible.indexOf(item.original);
  if(index<0||source.slice(index,index+item.original.length)!==item.original||item.original===item.suggestion)continue;
  const fingerprint=JSON.stringify([item.original,item.suggestion]);
  if(seen.has(fingerprint))continue;
  seen.add(fingerprint);
  items.push({category:typeof item.category==='string'?item.category.slice(0,55):'Revisión',original:item.original,suggestion:item.suggestion,reason:item.reason,index})
 }
 return {items:items.sort((a,b)=>a.index-b.index),omitted:obj.suggestions.length-items.length}
}
export function quickReview(source){
 const visible=mask(source),items=[];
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
   items.push({original:m[0],index:m.index,category,suggestion,reason})
  }
 }
 return {items:items.sort((a,b)=>a.index-b.index),omitted:0}
}
export const isReview=s=>/(?:ortograf[ií]a|ortogr[aá]fic[ao]|recomi[eé]nd\w* (?:los |algunos )?cambios|sugi[eé]r\w* (?:los |algunos )?(?:cambios|mejoras)|(?:revisa|revisar|corrige|corregir|revises).{0,45}(?:redacci[oó]n|gram[aá]tica|estilo|puntuaci[oó]n|errores)|sin (?:modificar|reescribir|cambiar|hacer (?:los )?cambios))/i.test(s)
