import {divideBody} from './apa.mjs?v=12';
// Lectura acotada y generación de copias nuevas. Ningún objeto, enlace, macro o fórmula de entrada se propaga.
const SS='http://schemas.openxmlformats.org/spreadsheetml/2006/main', MS='http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK='http://schemas.openxmlformats.org/package/2006/relationships', W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const check=(x,m)=>{if(!x)throw Error(m)};
const xml=s=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
const esc=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function col(i){let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s}
const ct=(a)=>xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+a.map(([f,t])=>`<Override PartName="/${f}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`).join('')+'</Types>');
const rel=arr=>xml(`<Relationships xmlns="${PK}">${arr.map(([t,f],i)=>`<Relationship Id="rId${i+1}" Type="${MS}/${t}" Target="${f}"/>`).join('')}</Relationships>`);
const compress=obj=>fflate.zipSync(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,fflate.strToU8(v)])),{level:5});
function readParts(b,word){
 let total=0,files=0;
 return fflate.unzipSync(b,{filter:f=>{
  check(++files<=2000,'Demasiados componentes en el documento.');
  if(!(word?/^word\/document\.xml$/:/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|styles\.xml|sharedStrings\.xml|worksheets\/sheet[0-9]+\.xml)$/).test(f.name))return false;
  total+=f.originalSize;check(total<=18*1024*1024&&f.originalSize>0,'Documento muy grande. Extrae solo las páginas o filas de interés.');return true
 }})
}
function part(files,k){
 check(Object.hasOwn(files,k),'No se encontró la sección necesaria. Guarda el documento como DOCX o XLSX sin contraseña.');
 let s=fflate.strFromU8(files[k]);check(!/<!DOCTYPE|<!ENTITY/i.test(s),'XML no permitido.');
 const d=new DOMParser().parseFromString(s,'application/xml');check(!d.querySelector('parsererror'),'El formato del archivo no es válido.');return d
}
const tags=(d,n)=>[...d.getElementsByTagNameNS('*',n)],v=(d,n)=>d.getElementsByTagNameNS('*',n)[0]?.textContent??'',textRun=d=>tags(d,'t').map(e=>e.textContent).join('');
function table(rows,label,note=''){
 rows=rows.filter(r=>r.some(z=>String(z??'').trim()));check(rows.length,'No hay registros visibles.');
 const n=Math.max(...rows.map(r=>r.length));
 check(rows.length<=5001&&n<=40&&n*rows.length<=85000,'Máximo de 5.000 filas, 40 columnas y 85.000 celdas.');
 const first=rows.shift(),used=new Set(),cols=Array.from({length:n},(_,i)=>{
  let name=String(first[i]??'').trim()||'Columna '+col(i),base=name,j=2;while(used.has(name.toLowerCase()))name=base+' '+j++;used.add(name.toLowerCase());return name
 });return {label,cols,rows:rows.map(r=>cols.map((_,i)=>r[i]??'')),note}
}
function csv(s){
 const first=s.split(/\r?\n/)[0],sep=[';','\t',','].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
 let q=false,field='',row=[],rows=[];
 for(let i=0;i<s.length;i++){
  const c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){field+='"';i++}else q=!q}
  else if(!q&&(c===sep||c==='\n'||c==='\r')){row.push(field);field='';if(c!==sep){rows.push(row);row=[];if(c==='\r'&&s[i+1]==='\n')i++}}
  else field+=c;
  check(rows.length<=5001&&row.length<=40,'El CSV supera el límite permitido.')
 }
 check(!q,'Hay comillas sin cerrar en el CSV.');row.push(field);rows.push(row);return table(rows,'Tabla CSV')
}
export function readFile(bytes,ext){
 check(bytes.length&&bytes.length<=12*1024*1024,'Elige un archivo de hasta 12 MB.');
 if(ext==='txt'||ext==='csv'){
  let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{s=new TextDecoder('windows-1252').decode(bytes)}
  return [ext==='csv'?csv(s):{label:'Texto',text:s}];
 }
 check(['docx','xlsx'].includes(ext),'Admite DOCX, XLSX, TXT y CSV.');
 const f=readParts(bytes,ext==='docx');
 if(ext==='docx'){
  const body=tags(part(f,'word/document.xml'),'body')[0];check(body,'Word no contiene texto.');
  const t=[...body.children].map(e=>e.localName==='tbl'?tags(e,'tr').map(tr=>'| '+tags(tr,'tc').map(textRun).join(' | ')+' |').join('\n'):e.localName==='p'?textRun(e):'').filter(Boolean).join('\n\n');
  check(t.trim().length,'El Word no tiene texto legible.');return [{label:'Texto de Word',text:t,note:'Solo texto principal y tablas. Revisa el contenido antes de enviarlo.'}]
 }
 const book=part(f,'xl/workbook.xml'),paths=new Map(tags(part(f,'xl/_rels/workbook.xml.rels'),'Relationship').map(e=>[e.getAttribute('Id'),e.getAttribute('Target')]));
 const strs=f['xl/sharedStrings.xml']?tags(part(f,'xl/sharedStrings.xml'),'si').map(textRun):[];
 const styles=f['xl/styles.xml']?part(f,'xl/styles.xml'):null;
 const xfs=styles?tags(styles,'cellXfs')[0]?.children:[],formats=styles?new Map(tags(styles,'numFmt').map(n=>[+n.getAttribute('numFmtId'),n.getAttribute('formatCode')])):new Map;
 const epoch=/^(1|true)$/.test(tags(book,'workbookPr')[0]?.getAttribute('date1904'))?24107:25569;
 const list=[];
 for(const sheet of tags(book,'sheet')){
  if(['hidden','veryHidden'].includes(sheet.getAttribute('state')))continue;
  const k=paths.get(sheet.getAttribute('r:id')||sheet.getAttributeNS(MS,'id'))||'';
  if(!/^\/?(xl\/)?worksheets\/sheet\d+\.xml$/.test(k))continue;
  const doc=part(f,'xl/'+k.replace(/^\/?(xl\/)?/,'')),rows=[],hidden=new Set();
  for(const e of tags(doc,'col'))if(['1','true'].includes(e.getAttribute('hidden')))for(let i=Math.max(1,+e.getAttribute('min'));i<=Math.min(256,+e.getAttribute('max'));i++)hidden.add(i-1);
  let formulas=0,errors=0;
  for(const r of tags(doc,'row')){
   if(['1','true'].includes(r.getAttribute('hidden')))continue;
   let row=[],last=-1;
   for(const c of tags(r,'c')){
    const ref=(c.getAttribute('r')||'').match(/^[A-Z]+/)?.[0];
    let ci=ref?[...ref].reduce((a,b)=>26*a+b.charCodeAt(0)-64,0)-1:last+1;last=ci;
    if(hidden.has(ci))continue;
    let val=v(c,'v'),t=c.getAttribute('t');
    if(tags(c,'f').length)formulas++;
    if(t==='inlineStr')val=textRun(c);else if(t==='s')val=strs[+val]??'';
    else if(t==='e'){errors++;val=val||'#ERROR'}
    else if(t==='b')val=val==='1'?'Sí':'No';
    else if((!t||t==='n')&&val!==''&&Number.isFinite(+val)){
     let n=+val,fmt=Number(xfs?.[+c.getAttribute('s')]?.getAttribute('numFmtId')||0);
     const pat=formats.get(fmt)||'';
     if(((fmt>=14&&fmt<=17)||fmt===22||/[dy]/i.test(pat.replace(/"[^"]*"|\[[^\]]*\]|\\./g,'')))&&n>0&&n<2958466)val=new Date(Math.round((n-epoch)*86400000)).toISOString().slice(0,10);
     else if(/^0{2,}$/.test(pat))val=val.padStart(Math.min(pat.length,100),'0');else val=n;
    }
    if(val==='')continue;
    check(Number.isInteger(ci)&&ci>=0&&ci<40,'Hay datos después de la columna AN. Selecciona menos columnas.');row[ci]=val
   }
   if(row.length){rows.push(Array.from({length:row.length},(_,i)=>row[i]??'').filter((_,i)=>!hidden.has(i)))}
   check(rows.length<=5001,'Selecciona hasta 5.000 filas.')
  }
  if(rows.length)list.push(table(rows,sheet.getAttribute('name'),[formulas?`${formulas} ${formulas===1?'fórmula':'fórmulas'}. Solo se importan valores guardados. Si faltan resultados, recalcula y guarda el original.`:'',errors?errors+' celdas con error.':''].join(' ').trim()))
 }
 check(list.length>0,'No hay una tabla visible. Revisa que la primera fila tenga encabezados.');return list
}
export function wordBytes(title,body,apa=null){
 if(apa)return academicDoc(title,body,apa);
 const files={};
 const run=(s,strong=false,color='26354D',size=23)=>`<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${strong?'<w:b/>':''}<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:lang w:val="es-CO"/></w:rPr><w:t xml:space="preserve">${esc(s)}</w:t></w:r>`;
 const paragraph=(s,kind='')=>`<w:p><w:pPr>${kind?'<w:pStyle w:val="'+kind+'"/><w:keepNext/>':''}<w:spacing w:after="140" w:before="${kind?180:0}" w:line="296"/></w:pPr>${s.split('**').map((p,i)=>run(p,!!kind||i%2,kind==='Heading1'?'1257A5':'1A304B',kind==='Title'?40:kind?29:23)).join('')}</w:p>`;
 let blocks=[paragraph(title,'Title')],lines=body.split('\n');
 for(let i=0;i<lines.length;i++){
  let s=lines[i].trim();if(!s)continue;
  if(s.startsWith('|')&&s.endsWith('|')){
   const a=[];
   while(i<lines.length&&/^\|.*\|$/.test(lines[i].trim())){
    const cells=lines[i++].trim().slice(1,-1).split('|').map(t=>t.trim());
    if(!cells.every(t=>/^:?-{2,}:?$/.test(t)))a.push(cells)
   }i--;
   if(!a.length)continue;
   let n=Math.max(...a.map(z=>z.length)),w=Math.floor(9200/n);
   const grid='<w:tblGrid>'+('<w:gridCol w:w="'+w+'"/>').repeat(n)+'</w:tblGrid>';
   blocks.push('<w:tbl><w:tblPr><w:tblW w:w="9200" w:type="dxa"/><w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>'+grid+a.map((r,j)=>'<w:tr>'+(j?'':'<w:trPr><w:tblHeader/></w:trPr>')+Array.from({length:n},(_,c)=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:shd w:fill="${!j?'15375C':j%2?'EFF5FB':'F9FAFC'}"/></w:tcPr><w:p>${run((r[c]||'').replaceAll('**',''),!j,j?'142942':'FFFFFF',20)}</w:p></w:tc>`).join('')+'</w:tr>').join('')+'</w:tbl><w:p/>');continue
  }
  blocks.push(paragraph(s.replace(/^#{1,4}\s+/,'').replace(/^[-*] /,'•  '),/^#{1,4}\s+/.test(s)?'Heading1':''))
 }
 files['word/document.xml']=xml(`<w:document xmlns:w="${W}" xmlns:r="${MS}"><w:body>${blocks.join('')}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1360" w:bottom="1360" w:left="1440" w:right="1440" w:header="620" w:footer="620"/></w:sectPr></w:body></w:document>`);
 files['word/styles.xml']=xml(`<w:styles xmlns:w="${W}"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>`);
 files['word/footer1.xml']=xml(`<w:ftr xmlns:w="${W}"><w:p><w:pPr><w:jc w:val="right"/></w:pPr>${run('Página ',false,'606D80',19)}<w:fldSimple w:instr="PAGE"/></w:p></w:ftr>`);
 files['_rels/.rels']=rel([['officeDocument','word/document.xml']]);files['word/_rels/document.xml.rels']=rel([['styles','styles.xml'],['footer','footer1.xml']]);
 files['[Content_Types].xml']=ct([['word/document.xml','wordprocessingml.document.main'],['word/styles.xml','wordprocessingml.styles'],['word/footer1.xml','wordprocessingml.footer']]);
 return compress(files)
}
export function excelBytes(title,d){
 const {cols,rows}=d;check(cols.length&&cols.length<=40&&rows.length<=5000,'El resultado excede los límites.');const last=col(cols.length-1),sums=d.totals||[],money=d.money||[];
 const f={},cell=(i,r,v,st,formula='')=>{
  const loc=col(i)+r;let pre=`<c r="${loc}" s="${st}"`;
  if(typeof v==='number'&&isFinite(v))return pre+'>'+(formula?'<f>'+formula+'</f>':'')+`<v>${v}</v></c>`;
  return pre+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'
 };
 let body='<row r="1" ht="32" customHeight="1">'+cols.map((s,i)=>cell(i,1,s,1)).join('')+'</row>';
 rows.forEach((row,j)=>{
  const r=j+2;
  body+=`<row r="${r}" ht="${row.some(v=>String(v).length>36)?48:23}" customHeight="1">`+cols.map((_,i)=>cell(i,r,row[i],(money.includes(i)?4:2)+j%2)).join('')+'</row>'
 });
 if(sums.length&&rows.length){
  const r=rows.length+2;
  body+=`<row r="${r}" ht="26" customHeight="1">`+cols.map((_,i)=>{
   if(!sums.includes(i))return cell(i,r,i===0?'Total':'',6);
   const val=rows.reduce((a,b)=>a+(Number(b[i])||0),0);
   return cell(i,r,val,money.includes(i)?7:6,`SUM(${col(i)}2:${col(i)}${r-1})`)
  }).join('')+'</row>'
 }
 const widths=cols.map((s,i)=>{const w=Math.max(money.includes(i)?21:15,Math.min(48,Math.max(s.length+7,...rows.slice(0,200).map(r=>String(r[i]??'').length+3))));return `<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`}).join('');
 const graph=d.chart&&d.chart.length===2&&rows.length>0&&rows.length<=80;
 f['xl/worksheets/sheet1.xml']=xml(`<worksheet xmlns="${SS}" xmlns:r="${MS}"><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData>${body}</sheetData><autoFilter ref="A1:${last}${rows.length+1}"/><pageSetup orientation="landscape" fitToWidth="1"/>${graph?'<drawing r:id="rId1"/>':''}</worksheet>`);
 f['xl/workbook.xml']=xml(`<workbook xmlns="${SS}" xmlns:r="${MS}"><sheets><sheet name="Datos" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
 f['_rels/.rels']=rel([['officeDocument','xl/workbook.xml']]);f['xl/_rels/workbook.xml.rels']=rel([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]);
 const types=[['xl/workbook.xml','spreadsheetml.sheet.main'],['xl/worksheets/sheet1.xml','spreadsheetml.worksheet'],['xl/styles.xml','spreadsheetml.styles']];
 const xfs=[[0,0,0],[1,2,0],[0,0,0],[0,3,0],[0,0,164],[0,3,164],[1,4,0],[1,4,164]].map(([font,fill,num])=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`).join('');
 f['xl/styles.xml']=xml(`<styleSheet xmlns="${SS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;COP &quot;#,##0.00;[Red](&quot;COP &quot;#,##0.00);&quot;–&quot;"/></numFmts><fonts count="2"><font><sz val="11"/><color rgb="FF233952"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${['17355B','F0F6FB','116655'].map(c=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>').join('')}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${xfs}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
 if(graph){
  const [a,b]=d.chart;
  const range=i=>'Datos!$'+col(i)+'$2:$'+col(i)+'$'+(rows.length+1);
  const cache=(i,kind)=>`<c:${kind}Ref><c:f>${range(i)}</c:f><c:${kind}Cache>${kind==='num'?'<c:formatCode>General</c:formatCode>':''}<c:ptCount val="${rows.length}"/>${rows.map((r,j)=>`<c:pt idx="${j}"><c:v>${esc(r[i])}</c:v></c:pt>`).join('')}</c:${kind}Cache></c:${kind}Ref>`;
  f['xl/charts/chart1.xml']=xml(`<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>${esc(title)}</a:t></a:r></a:p></c:rich></c:tx></c:title><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:v>${esc(cols[b])}</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="2358C8"/></a:solidFill></c:spPr><c:cat>${cache(a,'str')}</c:cat><c:val>${cache(b,'num')}</c:val></c:ser><c:axId val="100"/><c:axId val="200"/></c:barChart><c:catAx><c:axId val="100"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="b"/><c:crossAx val="200"/></c:catAx><c:valAx><c:axId val="200"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="l"/><c:majorGridlines/><c:crossAx val="100"/></c:valAx></c:plotArea></c:chart></c:chartSpace>`);
  const pos=(i,n)=>`<xdr:col>${i}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${n}</xdr:row><xdr:rowOff>0</xdr:rowOff>`;
  f['xl/drawings/drawing1.xml']=xml(`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${MS}"><xdr:twoCellAnchor><xdr:from>${pos(cols.length+1,1)}</xdr:from><xdr:to>${pos(cols.length+10,17)}</xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="3" name="Resumen"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`);
  f['xl/worksheets/_rels/sheet1.xml.rels']=rel([['drawing','../drawings/drawing1.xml']]);f['xl/drawings/_rels/drawing1.xml.rels']=rel([['chart','../charts/chart1.xml']]);
  types.push(['xl/charts/chart1.xml','drawingml.chart'],['xl/drawings/drawing1.xml','drawing'])
 }
 f['[Content_Types].xml']=ct(types);return compress(f)
}

// Perfil estudiantil APA 7 en tamaño carta. Medidas en veinteavos de punto.
function academicDoc(title,body,opts){
 const font='<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
 const run=(text,bold=false,italic=false)=>`<w:r><w:rPr>${font}${bold?'<w:b/>':''}${italic?'<w:i/>':''}<w:sz w:val="24"/><w:lang w:val="es-CO"/></w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
 const p=(s,k='text',page=false)=>{
  const head=['title','h1','h2','h3'].includes(k),center=['title','h1','center'].includes(k);
  const ind=k==='ref'?'<w:ind w:left="720" w:hanging="720"/>':k==='text'?'<w:ind w:firstLine="720"/>':k==='quote'?'<w:ind w:left="720"/>':'';
  const content=s.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/).map((t,i)=>i%2?run(t.slice(t.startsWith('**')?2:1,t.startsWith('**')?-2:-1),head||t.startsWith('**'),k==='h3'||!t.startsWith('**')):run(t,head,k==='h3')).join('');
  return `<w:p><w:pPr>${head?'<w:keepNext/>':''}${page?'<w:pageBreakBefore/>':''}<w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/>${ind}<w:jc w:val="${center?'center':'left'}"/></w:pPr>${content}</w:p>`
 };
 const files={},blocks=[];
 if(opts.cover){
  for(let i=0;i<3;i++)blocks.push(p('','center'));
  blocks.push(p(title,'title'),p('','center'));
  for(const line of opts.cover)blocks.push(p(line,'center'))
 }
 blocks.push(p(title,'title',!!opts.cover));
 const {main,refs}=divideBody(body),lines=main.split('\n');
 for(let i=0;i<lines.length;i++){
  let s=lines[i].trim();if(!s)continue;
  if(/^\|.*\|$/.test(s)){
   const rows=[];
   while(i<lines.length&&/^\|.*\|$/.test(lines[i].trim())){
    const cells=lines[i++].trim().slice(1,-1).split('|').map(t=>t.trim());
    if(!cells.every(c=>/^:?-{2,}:?$/.test(c)))rows.push(cells)
   }
   i--;if(!rows.length)continue;
   const count=Math.max(...rows.map(r=>r.length));check(count<=40,'La tabla supera las 40 columnas.');
   const width=Math.floor(9360/count);
   const rule='<w:top w:val="single" w:sz="6"/><w:bottom w:val="single" w:sz="6"/>';
   const grid=`<w:tblGrid>${('<w:gridCol w:w="'+width+'"/>').repeat(count)}</w:tblGrid>`;
   blocks.push('<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders>'+rule+'</w:tblBorders></w:tblPr>'+grid+rows.map((r,j)=>'<w:tr>'+(j?'':'<w:trPr><w:tblHeader/></w:trPr>')+Array.from({length:count},(_,c)=>`<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${j?'':'<w:tcBorders><w:bottom w:val="single" w:sz="4"/></w:tcBorders>'}</w:tcPr>${p(r[c]||'',j?'cell':'center')}</w:tc>`).join('')+'</w:tr>').join('')+'</w:tbl>');
   continue
  }
  const h=s.match(/^(#{1,4})\s+(.+)$/);
  if(h)blocks.push(p(h[2],h[1].length<=2?'h1':h[1].length===3?'h2':'h3'));
  else if(s.startsWith('> '))blocks.push(p(s.slice(2),'quote'));
  else blocks.push(p(s))
 }
 if(refs.length){
  blocks.push(p('Referencias','title',true));
  for(const r of refs.sort((a,b)=>a.localeCompare(b,'es',{sensitivity:'base',ignorePunctuation:true})))blocks.push(p(r,'ref'))
 }
 files['word/document.xml']=xml(`<w:document xmlns:w="${W}" xmlns:r="${MS}"><w:body>${blocks.join('')}<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:bottom="1440" w:left="1440" w:right="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`);
 files['word/styles.xml']=xml(`<w:styles xmlns:w="${W}"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="480" w:lineRule="auto"/></w:pPr><w:rPr>${font}<w:sz w:val="24"/></w:rPr></w:style></w:styles>`);
 files['word/header1.xml']=xml(`<w:hdr xmlns:w="${W}"><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:fldSimple w:instr="PAGE">${run('1')}</w:fldSimple></w:p></w:hdr>`);
 files['_rels/.rels']=rel([['officeDocument','word/document.xml']]);
 files['word/_rels/document.xml.rels']=rel([['styles','styles.xml'],['header','header1.xml']]);
 files['[Content_Types].xml']=ct([['word/document.xml','wordprocessingml.document.main'],['word/styles.xml','wordprocessingml.styles'],['word/header1.xml','wordprocessingml.header']]);
 return compress(files)
}
