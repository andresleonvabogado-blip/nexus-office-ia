// Solo se aplican instrucciones completas reconocidas. Los demás pedidos pasan a revisión.
import {applyPlan} from './engine.mjs?v=121';
const plain=x=>String(x??'').trim().toLocaleLowerCase('es-CO').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const clean=x=>plain(x).replace(/^[¿¡\s]+|[¡!.¿?\s]+$/g,'').replace(/^(?:por favor[, ]+|(?:quiero|necesito) que (?:me )?|(?:puedes|puede|podrias|podria) |me )+/,'').replace(/[, ]+por favor$/,'').replace(/[.!?]+$/,'');
const remove=/^(?:quitar|quita|quite|quites|quitame|quiteme|eliminar|elimina|elimine|elimines|eliminame|elimineme|borrar|borra|borre|borres|borrame|borreme|suprime|suprimir|saca|remueve|remover)\s+(?:todas? (?:las? )?|todos? (?:los? )?|las? |los? )?/;
const duplicate=/^(?:(?:filas?|registros?|datos?|renglones?|lineas?) (?:(?:que (?:estan|esten|sean) )|(?:que se repiten)|(?:que se repitan))?)?(?:(?:repetid|duplicad)[ao]s?)(?: (?:de|del|en) (?:la |el )?(?:documento|excel|hoja|tabla|archivo))?(?: (?:por|segun|usando|en base a|de acuerdo con|con base en) (.+))?$/;
function uniqueColumn(cols,name){
 const n=name.replace(/^(?:(?:la |el )?(?:columna|campo) )?/,'').replace(/^["'«“]|["'»”]$/g,'');
 const found=cols.filter(c=>plain(c)===n);
 return found.length===1?found[0]:null
}
function command(s,cols){
 const bare=s.replace(remove,'').replace(/(filas?|registros?|datos?|renglones?|lineas?) que se repit(?:en|an)/,'$1 repetidas');
 const dupe=duplicate.exec(bare);
 if(dupe){
  if(!dupe[1]||/^(?:fila completa|todas las columnas)$/.test(dupe[1]))return {op:'dedup'};
  const a=uniqueColumn(cols,dupe[1]);
  return a?{op:'dedup',a}:null
 }
 if(/^(?:limpia(?:r)? |recorta(?:r)? |quita(?:r)? |elimina(?:r)? )?(?:los )?espacios (?:sobrantes|extra|extras|externos|al inicio y al final)$/.test(s))return {op:'trim'};
 if(/^filas? (?:en blanco|vacias?)$/.test(bare))return {op:'nonempty'};
 const sort=s.match(/^(?:ordena(?:r)?|ordename|ordenes|ordene|organice|organiza(?:r)?|clasifica(?:r)?)(?: (?:las filas|los datos|la tabla))?(?: (de mayor a menor|de menor a mayor|de a a z|de z a a|ascendente|descendente))? (?:por|segun) (.+?)(?: (?:en (?:orden )?)?(de mayor a menor|de menor a mayor|de a a z|de z a a|ascendente|descendente))?$/);
 if(sort){
  const a=uniqueColumn(cols,sort[2]);
  if(!a||sort[1]&&sort[3])return null;
  return {op:'sort',a,value:/mayor a menor|z a a|descendente/.test(sort[1]||sort[3])?'desc':'asc'}
 }
 const total=s.match(/^(?:suma(?:r)?|totaliza(?:r)?|calcula el total de|agrega un total de) (.+?)( en cop| en pesos)?$/);
 if(total){const a=uniqueColumn(cols,total[1]);return a?{op:'total',a,cop:!!total[2]}:null}
 const count=s.match(/^(?:cuenta|contar|contabiliza) (?:las |los )?(?:filas|registros) por (.+)$/);
 if(count){const a=uniqueColumn(cols,count[1]);return a?{op:'group_count',a,name:'Cantidad'}:null}
 return null
}
const pieces=t=>clean(t).split(/\s*(?:[,;]|\s+y\s+|\s+luego\s+)\s*/).map(x=>x.replace(/^(?:y |despues |luego )+/,'').trim());
export function detectTask(instruction,sources){
 if(sources.length!==1||!instruction.trim()||instruction.length>900)return null;
 const src=sources[0],s=clean(instruction);
 if(!src.cols){
  if(!src.text)return null;
  if(/^(?:parrafos?|lineas?) (?:repetid|duplicad)[ao]s?$/.test(s.replace(remove,'')))return {kind:'word',type:'paragraph'};
  const act=command(s,[]);
  if(act?.op==='dedup')return {kind:'word',type:'table'};
  return null
 }
 const chunks=pieces(instruction);
 if(!chunks.length||chunks.length>12)return null;
 const actions=[],totals=[],money=[];
 for(const chunk of chunks){
  const x=command(chunk,src.cols);
  if(!x)return null;
  if(x.op==='total'){totals.push(x.a);if(x.cop)money.push(x.a)}
  else actions.push(x);
 }
 return {kind:'excel',plan:{title:actions.some(x=>x.op==='dedup')?'Tabla sin duplicados':'Tabla procesada',actions,totals,money}}
}
const canonical=s=>s.toLocaleLowerCase('es-CO').trim();
function cleanDocument(task,text){
 if(text.length>150000)throw Error('Divide el documento en bloques de hasta 150.000 caracteres antes de editar.');
 let deleted=0,seen=new Set(),inTable=false,tables=0;
 const lines=text.split(/\r\n?|\n/).filter(line=>{
  const isRow=/^\|.*\|$/.test(line.trim());
  let key;
  if(task.type==='table'){
   if(!isRow){inTable=false;return true}
   if(!inTable){inTable=true;tables++;seen=new Set();return true}
   key=JSON.stringify(line.trim().slice(1,-1).split('|').map(canonical))
  }else{
   if(isRow||!line.trim())return true;
   key=canonical(line)
  }
  if(seen.has(key)){deleted++;return false}
  seen.add(key);return true
 });
 if(task.type==='table'&&!tables)throw Error('No se encontró una tabla en el texto. Para limpiar el cuerpo, escribe «Quita párrafos repetidos».');
 return {title:'Documento revisado',body:lines.join('\n').replace(/\n{3,}/g,'\n\n'),notes:[deleted+(deleted===1?' duplicado excluido · ':' duplicados excluidos · ')+(task.type==='table'?tables+(tables===1?' tabla revisada':' tablas revisadas'):'Párrafos revisados')+' · Se conserva la primera aparición']}
}
export function executeTask(task,sources){
 if(!task)throw Error('Escribe una instrucción completa.');
 return task.kind==='excel'?applyPlan(task.plan,sources):cleanDocument(task,sources[0].text)
}
