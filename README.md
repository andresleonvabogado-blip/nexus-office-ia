# Nexus Office IA

Aplicación web en español para crear copias editables de Word y Excel a partir de instrucciones. No requiere instalar Office para redactar o generar los archivos.

## Cómo pedir una tarea en la versión 1.3

En Word, adjunta un DOCX o TXT, luego escribe tu instrucción. Lee el alcance detectado y usa **Cambiar tarea** si quieres precisarlo. La opción **Automática** interpreta el pedido escrito.

- «Solo revisa las citas y dime dónde falta respaldo». La revisión básica compara patrones de autor y año e indica posibles localizadores ausentes. Con Gemini puedes buscar afirmaciones que necesiten respaldo. Si aportas dos archivos, adjunta primero el trabajo y luego la fuente. Cuando el pasaje de apoyo no se ubica de forma inequívoca, queda pendiente de comprobación.
- «Extrae tres citas textuales sobre el debido proceso y explica su relevancia». Adjunta solo la obra consultada. Con Gemini se filtran los pasajes que no coinciden literalmente o cuya ubicación es ambigua. Se admiten hasta 24 fragmentos de 12 a 320 caracteres. La línea indicada corresponde al texto extraído. Verifica la página en la obra, su contexto y la pertinencia de cada interpretación.
- «Revisa únicamente la ortografía y explica por qué». Abre **Ver en contexto** y revisa la regla, la explicación y cómo comprobarla. El informe se descarga aparte. Los nombres y las denominaciones pueden requerir cotejo documental.
- **Crear cita APA 7** abre un formulario con los datos que tú proporcionas. Para redactar otro texto, elige **Generar borrador de Word**. Para recibir observaciones sobre un tema propio usa **Revisión personalizada**.

Las instrucciones que necesitan Gemini requieren autorización antes del envío a Google. La aplicación no busca bibliografía en internet y las coincidencias de texto no comprueban por sí solas una tesis. Usa solo material que puedas compartir. La revisión básica es limitada y puede omitir casos o señalar falsos positivos.

## Novedades de la versión 1.2

- **Excel sin clave.** Adjunta una sola tabla XLSX o CSV. Prueba «Quita filas repetidas», «Elimina duplicados por Cédula y ordena por Nombre», «Ordena por Valor de mayor a menor» o «Suma Valor en COP». Pulsa **Aplicar sin IA**. Se conservan las primeras apariciones en el orden procesado. Se ignoran mayúsculas y espacios exteriores, manteniendo los registros sin identificador al deduplicar por columna. Puedes revisar hasta 150 exclusiones antes de descargar. Para encadenar tareas elige **Usar como base**. Una fila de totales importada desde otro Excel se trata como un registro.
- **Word para investigación.** Adjunta el DOCX o TXT y pide «Deje en normas APA». También puedes abrir **APA 7 y citas** sin documento. Admite formato estudiantil, portada opcional, numeración, interlineado doble y referencias con sangría francesa. Usa **Insertar cita** en el editor para registrar artículos, libros o páginas web. Se usa la información que ingresas. Comprueba los metadatos, la página y el DOI en la fuente. Esta ayuda no certifica el cumplimiento de APA ni valida documentos jurídicos. Revisa manualmente el título, el texto extraído, la atribución y el formato de tablas.
- **Revisión sin cambios.** Elige **Ortografía** con un DOCX o TXT, o **Revisar sin modificar** en el editor. La revisión básica utiliza reglas limitadas de español. La revisión ampliada requiere confirmar el envío a Gemini. Las propuestas se muestran aparte y se pueden exportar en TXT. No se aplican al documento.
- **Gemini en Automático.** Al conectar se consulta el catálogo de modelos de Google con la clave, sin adjuntos. Se prioriza Flash-Lite estable y después Flash. El catálogo no garantiza acceso a la generación, disponibilidad ni cuota. Si la consulta falla, prueba la selección manual. Antes de enviar puedes desactivar los reintentos. En caso de error 503 se permiten dos reintentos espaciados como máximo. En Automático, el último puede usar otro modelo indicado en la revisión. No hay reintentos ante claves inválidas, falta de permisos o error 429.

## Inicio

1. Abre una tarjeta de ejemplo. El acta, la carta, la matriz probatoria y el control de cobros funcionan sin clave, con datos ficticios.
2. Para usar instrucciones libres, selecciona **Conectar Gemini** y escribe una clave personal nueva de [Google AI Studio](https://aistudio.google.com/api-keys) solo en el campo de conexión. Si Google no habilita el modelo propuesto en tu proyecto, cambia su identificador por uno que admita generación de texto y JSON.
3. Elige **Word** o **Excel**, adjunta hasta dos documentos si quieres y escribe tu instrucción. En Excel, usa los nombres exactos de los encabezados.
4. Pulsa **Revisar envío**. Comprueba los datos y el modelo, y autoriza el envío solo si corresponde. Google puede cobrar la solicitud.
5. Corrige el resultado, verifica cifras y fuentes y descarga una copia DOCX o XLSX. **Usar como base** permite una segunda tarea. Guarda tus descargas antes de cerrar la pestaña.

## Ejemplos

- Word — «Convierte estas notas en un acta. Separa asistentes, decisiones y responsables. Marca las fechas faltantes como pendientes».
- Excel — «Agrupa por Cliente, suma Honorarios, ordena de mayor a menor, aplica COP, agrega un total y crea un gráfico».
- Dos tablas — «Cruza los registros por Radicado, conserva todas las filas de la primera tabla y ordena por Estado».

## Datos y seguridad

Cada persona usa su propia clave en una pestaña de confianza. La web la mantiene en memoria hasta olvidarla, recargar o salir. La envía en una cabecera HTTPS a la API de Google, sin guardarla en el repositorio ni en el almacenamiento web. Usar una clave en el navegador implica confiar en el dispositivo, sus extensiones y el código servido. Restringe la clave a la API necesaria y vigila consumo y cuotas. Si se expone una clave, sustitúyela y revócala en Google.

Los archivos se interpretan en el navegador. Al confirmar se envían directamente a Gemini la instrucción, el material mostrado y las reglas de formato. El texto de Word o TXT se incluye al adjuntarlo. En tablas se comparten inicialmente los encabezados y el recuento. El contenido de las filas requiere una selección adicional. No envíes secretos ni documentos de clientes o datos personales. Revisa las [condiciones de Google](https://ai.google.dev/gemini-api/terms). No hay historial de documentos en el servidor de la aplicación.

El modelo propone texto o una lista limitada de operaciones. Los filtros, cruces, sumas, totales y gráficos se construyen en el navegador. No se evalúan comandos, fórmulas ni macros sugeridos por el modelo. La IA puede omitir o inventar datos. Verifica siempre el resultado.

## Compatibilidad y límites

- Entrada DOCX, XLSX, TXT o CSV. Hasta dos archivos de 12 MB cada uno. Límite de 52.000 caracteres de datos por solicitud, incluyendo la instrucción y su estructura.
- Una hoja visible por libro con encabezados en la primera fila. Hasta 5.000 filas, 40 columnas y 85.000 celdas. Gráficos de hasta 80 filas.
- El resultado es una copia reconstruida. En DOCX se usa el texto principal y las tablas. No se conserva toda la maquetación. En XLSX se usan los valores guardados. Las fórmulas sin valor guardado requieren recalcular y guardar antes de importar. La exportación incluye fórmulas de suma cuando se solicitan totales. Las demás operaciones producen valores.
- Esta versión no modifica el archivo de origen ni controla aplicaciones de escritorio. Sin reconocimiento óptico ni lectura de PDF.

## Publicación

Sitio estático sin compilación. Publica el directorio que contiene `index.html` con sus módulos, estilos, icono y carpeta `vendor` en un alojamiento HTTPS como Cloudflare Pages. El servidor debe entregar los archivos `.mjs` como JavaScript. Configura el acceso privado en el proveedor si lo necesitas. No incluyas credenciales, documentos o copias de seguridad en el alojamiento ni en Git.

El código utiliza fflate y las fuentes DM Sans. Sus licencias se incluyen en `vendor`.
