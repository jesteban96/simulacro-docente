-- =====================================================================
-- Datos base: empleos, módulos, ejes, checklist y ajustes
-- Ejecutar después de 001_esquema.sql
-- =====================================================================

-- Empleos (tomados de la estructura de la convocatoria; editables)
insert into public.empleos (slug, nombre, tipo, grupo, minimo_aprobatorio, orden) values
 ('docente-preescolar','Docente de preescolar','docente','Docente de aula',60,1),
 ('docente-primaria','Docente de básica primaria','docente','Docente de aula',60,2),
 ('docente-matematicas','Docente de aula de matemáticas','docente','Docente de aula',60,3),
 ('docente-lengua-castellana','Docente de aula de humanidades y lengua castellana','docente','Docente de aula',60,4),
 ('docente-ingles','Docente de aula de idioma extranjero inglés','docente','Docente de aula',60,5),
 ('docente-ciencias-naturales-biologia','Docente de aula de ciencias naturales y educación ambiental (biología)','docente','Docente de aula',60,6),
 ('docente-ciencias-naturales-fisica','Docente de aula de ciencias naturales (física)','docente','Docente de aula',60,7),
 ('docente-ciencias-naturales-quimica','Docente de aula de ciencias naturales (química)','docente','Docente de aula',60,8),
 ('docente-ciencias-sociales','Docente de aula de ciencias sociales, historia, geografía, constitución política y democracia','docente','Docente de aula',60,9),
 ('docente-economia-politica','Docente de aula de ciencias económicas y políticas','docente','Docente de aula',60,10),
 ('docente-filosofia','Docente de aula de filosofía','docente','Docente de aula',60,11),
 ('docente-tecnologia','Docente de aula de tecnología e informática','docente','Docente de aula',60,12),
 ('docente-educacion-fisica','Docente de aula de educación física, recreación y deportes','docente','Docente de aula',60,13),
 ('docente-artes-plasticas','Docente de aula de educación artística (artes plásticas)','docente','Docente de aula',60,14),
 ('docente-musica','Docente de aula de educación artística (música)','docente','Docente de aula',60,15),
 ('docente-danzas','Docente de aula de educación artística (danzas)','docente','Docente de aula',60,16),
 ('docente-teatro','Docente de aula de educación artística (teatro)','docente','Docente de aula',60,17),
 ('docente-etica','Docente de aula de educación ética y en valores humanos','docente','Docente de aula',60,18),
 ('docente-religion','Docente de aula de educación religiosa','docente','Docente de aula',60,19),
 ('orientador','Docente orientador','orientador','Docente orientador',60,20),
 ('rector','Rector','directivo','Directivo docente',70,21),
 ('coordinador','Coordinador','directivo','Directivo docente',70,22),
 ('director-rural','Director rural','directivo','Directivo docente',70,23);

-- Módulos (los pesos y cantidades son supuestos propios y se ajustan cuando el operador publique su guía)
insert into public.modules (slug, nombre, descripcion, orden, preguntas_simulacro, peso) values
 ('lectura_critica','Lectura crítica','Comprensión literal, inferencial y crítica de textos pedagógicos y normativos.',1,10,1),
 ('razonamiento_cuantitativo','Razonamiento cuantitativo','Tablas, gráficas, porcentajes, proporciones y estadística aplicados a situaciones escolares.',2,10,1),
 ('competencias_blandas','Competencias blandas','Comunicación, trabajo en equipo, manejo de conflictos, ética y liderazgo en situaciones de la institución.',3,8,1),
 ('pedagogia','Competencias pedagógicas','Planeación, didáctica, evaluación formativa, inclusión y convivencia en el aula.',4,8,1.2),
 ('normatividad','Normatividad educativa','Leyes y decretos del sector aplicados a casos de la institución.',5,8,1),
 ('disciplinar','Conocimientos del empleo','Saberes del área o del cargo y su didáctica. Cambia según el empleo elegido.',6,12,1.5);

-- Ejes comunes
insert into public.topics (module_slug, slug, nombre) values
 ('lectura_critica','lc-literal','Comprensión literal'),
 ('lectura_critica','lc-inferencial','Comprensión inferencial'),
 ('lectura_critica','lc-critica','Lectura crítica y argumentación'),
 ('razonamiento_cuantitativo','rc-datos','Interpretación de tablas y gráficas'),
 ('razonamiento_cuantitativo','rc-proporciones','Proporciones y porcentajes'),
 ('razonamiento_cuantitativo','rc-estadistica','Estadística básica y probabilidad'),
 ('razonamiento_cuantitativo','rc-problemas','Resolución de problemas'),
 ('competencias_blandas','cb-comunicacion','Comunicación asertiva'),
 ('competencias_blandas','cb-equipo','Trabajo en equipo'),
 ('competencias_blandas','cb-conflictos','Manejo de conflictos'),
 ('competencias_blandas','cb-etica','Ética y ciudadanía'),
 ('competencias_blandas','cb-liderazgo','Liderazgo'),
 ('pedagogia','pe-planeacion','Planeación y currículo'),
 ('pedagogia','pe-didactica','Didáctica y estrategias de enseñanza'),
 ('pedagogia','pe-evaluacion','Evaluación formativa'),
 ('pedagogia','pe-inclusion','Inclusión y diversidad'),
 ('pedagogia','pe-convivencia','Convivencia y clima de aula'),
 ('pedagogia','pe-modelos','Modelos y teorías pedagógicas'),
 ('normatividad','no-constitucion','Constitución y principios'),
 ('normatividad','no-ley115','Ley General de Educación (Ley 115)'),
 ('normatividad','no-1290','Evaluación de estudiantes (Decreto 1290)'),
 ('normatividad','no-1620','Convivencia escolar (Ley 1620 y Decreto 1965)'),
 ('normatividad','no-1278','Estatuto de profesionalización docente (Decreto 1278)'),
 ('normatividad','no-infancia','Infancia y adolescencia (Ley 1098)'),
 ('normatividad','no-inclusion','Educación inclusiva (Decreto 1421)'),
 ('normatividad','no-catedras','Cátedras y proyectos obligatorios');

-- Ejes disciplinares con detalle
insert into public.topics (module_slug, slug, nombre, empleos) values
 ('disciplinar','di-mat-numerico','Pensamiento numérico',array['docente-matematicas','docente-primaria']),
 ('disciplinar','di-mat-espacial','Pensamiento espacial y métrico',array['docente-matematicas','docente-primaria']),
 ('disciplinar','di-mat-variacional','Pensamiento variacional y álgebra',array['docente-matematicas']),
 ('disciplinar','di-mat-aleatorio','Pensamiento aleatorio',array['docente-matematicas']),
 ('disciplinar','di-mat-didactica','Didáctica de las matemáticas',array['docente-matematicas','docente-primaria']),
 ('disciplinar','di-tec-naturaleza','Naturaleza y evolución de la tecnología',array['docente-tecnologia']),
 ('disciplinar','di-tec-apropiacion','Apropiación y uso de la tecnología',array['docente-tecnologia']),
 ('disciplinar','di-tec-problemas','Solución de problemas con tecnología',array['docente-tecnologia']),
 ('disciplinar','di-tec-sociedad','Tecnología y sociedad',array['docente-tecnologia']),
 ('disciplinar','di-tec-computacional','Pensamiento computacional e informática',array['docente-tecnologia']),
 ('disciplinar','di-dir-directiva','Gestión directiva',array['rector','coordinador','director-rural']),
 ('disciplinar','di-dir-academica','Gestión académica',array['rector','coordinador','director-rural']),
 ('disciplinar','di-dir-administrativa','Gestión administrativa y financiera',array['rector','coordinador','director-rural']),
 ('disciplinar','di-dir-comunidad','Gestión de la comunidad',array['rector','coordinador','director-rural']),
 ('disciplinar','di-ori-orientacion','Orientación escolar y proyecto de vida',array['orientador']),
 ('disciplinar','di-ori-rutas','Rutas de atención y protección',array['orientador']),
 ('disciplinar','di-ori-familias','Trabajo con familias y comunidad',array['orientador']);

-- Ejes genéricos para el resto de empleos de aula (la IA los completa)
insert into public.topics (module_slug, slug, nombre, empleos)
select 'disciplinar', 'di-' || e.slug || '-saberes', 'Saberes del área', array[e.slug]
from public.empleos e
where e.tipo = 'docente' and e.slug not in ('docente-matematicas','docente-tecnologia');

insert into public.topics (module_slug, slug, nombre, empleos)
select 'disciplinar', 'di-' || e.slug || '-didactica', 'Didáctica del área', array[e.slug]
from public.empleos e
where e.tipo = 'docente' and e.slug not in ('docente-matematicas','docente-tecnologia');

-- Checklist (solo se marca; la app no recibe documentos)
insert into public.checklist_items (bloque, texto, ayuda, tipos, opcional, orden) values
 ('documentos','Cédula ampliada por ambas caras','PDF de máximo 2 MB, legible, sin contraseña.',null,false,1),
 ('documentos','Diploma o acta de grado del título que cumple el requisito','Revisa que el título sirva para el empleo elegido.',null,false,2),
 ('documentos','Tarjeta profesional (si tu profesión la exige)',null,null,true,3),
 ('documentos','Títulos adicionales (especialización, maestría, doctorado)','Suman en la valoración de antecedentes.',null,true,4),
 ('documentos','Certificados de formación continua','Más de 100 horas o 4 créditos, de los últimos 5 años, con fechas e intensidad.',null,true,5),
 ('documentos','Certificaciones de experiencia','Con fecha de ingreso y retiro, cargo, funciones y firma.',null,false,6),
 ('documentos','Certificación de experiencia como directivo o docente exigida para el cargo','Los directivos deben acreditar la experiencia mínima que pide el empleo.',array['directivo'],false,7),
 ('documentos','Resultado del Saber Pro','Suma si está en quintil 4 o 5.',null,true,8),
 ('documentos','Certificado de segunda lengua nivel B2',null,null,true,9),
 ('documentos','Certificado de discapacidad (solo para vacantes reservadas)',null,null,true,10),
 ('inscripcion','Verificar que mi profesión sirve para el empleo','Consulta el Manual de Funciones y la OPEC en SIMO.',null,false,1),
 ('inscripcion','Crear o actualizar mi cuenta en SIMO',null,null,false,2),
 ('inscripcion','Elegir un solo empleo (OPEC) y la ciudad de la prueba',null,null,false,3),
 ('inscripcion','Pagar los derechos de participación','No aplica para vacantes reservadas a personas con discapacidad.',null,false,4),
 ('inscripcion','Pulsar «Inscripción» y guardar el comprobante',null,null,false,5),
 ('inscripcion','Revisar las fechas en cnsc.gov.co y en SIMO','Esta app no reemplaza la información oficial.',null,false,6);

-- Ajustes (edítalos desde el panel de administración)
insert into public.settings (key, value) values
 ('nombre_app', '"Simulacro Docente"'),
 ('precio_pase', '0'),
 ('pase_vence', '"2027-12-31"'),
 ('llave_bre_b', '""'),
 ('titular_pagos', '"Juan Esteban Fajardo"'),
 ('qr_url', '""'),
 ('whatsapp_soporte', '""'),
 ('horas_acceso_provisional', '24'),
 ('limite_practica_gratis_diaria', '10'),
 ('limite_simulacros_gratis', '1'),
 ('preguntas_por_practica', '10');
