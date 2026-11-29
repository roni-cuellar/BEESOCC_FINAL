# BEESOCC FINAL — Auditoría y base de documentación

Auditoría del 29 de noviembre de 2026. Alcance: aplicación web y API en la copia local de `develop`, con HEAD `0d1f089` y los Cambios 11–17 presentes en el árbol de trabajo. Las pruebas y lecturas se hicieron contra esa copia. Este documento registra el comportamiento observado y los pendientes de validación.

## 1. Descripción y arquitectura

BEESOCC gestiona campeonatos de fútbol, desde el registro de equipos y jugadores hasta el calendario, el acta arbitral, los resultados oficiales y la publicación. La aplicación ofrece flujos diferenciados para administración, arbitraje y consulta pública.

- **Cliente web.** SPA en React 19 y React Router 7, construida con Vite 8. Zustand 5 mantiene estado del cliente, Axios consume la API y Tailwind CSS 4 complementa los estilos locales. `frontend/src/routes/AppRoutes.jsx` define las rutas, los layouts y las entradas por rol. Las páginas y componentes reutilizan servicios de `frontend/src/services`.
- **API.** Laravel 12 sobre PHP 8.2 o superior. `backend/routes/api.php` expone las operaciones. Los controladores validan solicitudes y coordinan modelos Eloquent y servicios de dominio. Laravel Sanctum gestiona la autenticación de la SPA, con sesión y protección CSRF. Las decisiones de autorización se verifican en el backend.
- **Persistencia.** MariaDB 10.4.32, tablas InnoDB y migraciones Laravel. Los resultados, plantillas, fases y asignaciones se relacionan mediante claves foráneas. SQLite en memoria se usa para pruebas. Las diferencias de concurrencia y DDL entre motores quedan fuera de esa equivalencia.
- **Imágenes.** Cloudinary mediante el SDK PHP. MariaDB conserva las URLs y, para fotos y escudos nuevos, sus identificadores internos de activo.
- **Herramientas.** Composer, npm, Git, XAMPP, PHPUnit, Vitest, Node Test Runner, ESLint, Oxlint y Pint. Las dependencias declaradas se consultan en `backend/composer.json` y `frontend/package.json`. Android quedó fuera del alcance.

## 2. Roles, historias y requisitos funcionales

| ID | Historia de usuario y criterio verificable | Estado y evidencia |
| --- | --- | --- |
| RF01 | Como usuario, quiero registrarme, iniciar sesión y elegir un flujo de trabajo. La cuenta autenticada puede entrar a sus áreas y cerrar sesión. | Implementado. Auth, Sanctum y rutas React. |
| RF02 | Como administrador, quiero gestionar mis campeonatos, formato, configuración, equipos, jugadores, inscripciones y plantillas. La propiedad limita las operaciones privadas. | Implementado. Controladores de campeonato y catálogo, pruebas de propiedad y autorización. |
| RF03 | Como administrador propietario, quiero buscar una cuenta por correo exacto, asignar, reemplazar o revocar a un árbitro y consultar el historial. El activo no se puede reemplazar por sí mismo. | Implementado. `ArbitrosPage.jsx`, controlador de asignaciones y pruebas de UI y API. |
| RF04 | Como árbitro vigente, quiero ver los campeonatos asignados, equipos y plantillas elegibles y vigentes, y abrir los partidos de esos campeonatos. La revocación retira el acceso. | Implementado. `EquiposArbitrajePage.jsx`, `ArbitrajeController.php` y pruebas de control arbitral. |
| RF05 | Como árbitro vigente, quiero preparar el acta y elegir titulares, operar el reloj, registrar eventos y finalizar el partido. Quiero certificar penales si la llave los requiere y cumplo las condiciones. | Implementado. Panel arbitral, endpoints de eventos y penales, pruebas de panel, eliminación y permisos deportivos. |
| RF06 | Como administrador, quiero generar calendario o fases, consultar el resultado oficial y cerrar la competición cuando se cumplan sus requisitos. | Implementado para los tres formatos. Servicios de fases, resultados y ciclo, pruebas de flujo completo. |
| RF07 | Como espectador, quiero explorar campeonatos publicados, encontrar cualquiera por código y consultar equipos, perfiles, calendario, clasificación y estadísticas incluso sin sesión. | Implementado. Rutas públicas, buscador independiente del muestreo y pruebas de publicación y códigos. El backend limita el acceso a publicados. |
| RF08 | Como administrador propietario, quiero eliminar definitivamente un jugador o equipo cuando no tenga historial incompatible, con limpieza segura de su imagen gestionada. | Implementado y probado con proveedor simulado. La API comunica si queda pendiente la limpieza remota. |

### Navegación y límites de acceso

- **Administrador.** `/mis-ligas` y `/ligas/:ligaId/*`. Panel, árbitros, equipos, jugadores, partidos, calendario, tabla, grupos, cuadro y estadísticas según el formato. El servidor verifica propiedad para administrar campeonatos y catálogos. La publicidad de una liga habilita su consulta por las rutas públicas.
- **Árbitro.** `/mis-arbitrajes`, `/mis-arbitrajes/:ligaId/equipos` y `/mis-arbitrajes/:ligaId/partidos/:partidoId`, con vistas deportivas correspondientes. El backend verifica asignación vigente y pertenencia del partido o recurso al campeonato. El catálogo arbitral es de consulta. Las operaciones de acta, reloj, eventos y certificación usan rutas privadas y condiciones deportivas.
- **Espectador.** `/campeonatos`, `/campeonatos/:ligaId` y sus vistas de clasificación, estadísticas, equipos y jugadores. El catálogo ofrece entrada a sesión para visitantes y opciones de sesión para cuentas autenticadas. La consulta de una liga privada tampoco se habilita mediante su código.

## 3. Formatos y reglas deportivas

| Formato | Flujo implementado | Cobertura |
| --- | --- | --- |
| Todos contra todos | Calendario de liga, resultados oficiales, tabla de posiciones y cierre. Los partidos aportan a la clasificación según su validez y la configuración del campeonato. | Flujo completo, calendario, resultados y ciclo. |
| Eliminación directa | Previsualización y generación de llaves, plazas y rondas, pases libres cuando corresponden, avance de ganadores y cierre. En series, el global usa los resultados oficiales respetando localía. Si corresponde desempatar por penales, la llave requiere certificación. | Eliminación directa, resultados, permisos y vistas del cuadro. |
| Grupos + eliminación | Configuración y confirmación de grupos, calendario, clasificación por grupo, resolución de empates relevantes, confirmación de clasificados y generación de llaves a partir de esas plazas. La vista distingue candidatos provisionales y clasificados confirmados. | Grupos, grupos con eliminación, ciclo y vistas públicas de formatos. |

La oficialización de resultados, las resoluciones administrativas y el cierre se aplican en Laravel. Los marcadores y las estadísticas dependen del campeonato y sus eventos o resultados según la consulta. Los perfiles y el Salón de la Fama usan identidades de jugadores del campeonato. El nombre visible puede coincidir entre jugadores.

## 4. Cambios 11–17

| Cambio | Comportamiento comprobado en código y pruebas |
| --- | --- |
| 11 | Tarjeta de árbitro vigente, búsqueda exacta con selección visual, descarte de selección al editar el correo, historial simplificado y acciones con confirmación para reemplazo o revocación. |
| 12 | Equipos del árbitro en tarjetas con escudo, ciudad y estado. Plantilla del equipo seleccionado con foto o iniciales, dorsal y posición. Consulta privada de solo lectura, incluso para campeonatos no publicados. |
| 13 | Encabezado blanco propio del catálogo, entrada con sesión o anónima, selección de hasta cinco campeonatos sin duplicados por carga y actualización explícita. El buscador por código consulta el catálogo publicado completo. |
| 14 | Presentación compartida de tarjetas de partido, con acciones por contexto y consulta pública del detalle disponible. |
| 15 | Salón de la Fama con cuatro vistas de rankings navegables sin avance automático e identidad por jugador para vincular sus fichas. |
| 16 | Clasificación y grupos responsivos, distinción entre puestos provisionales y confirmados, y navegación por rondas en el camino al título. |
| 17 | Carga y guardado de URL y `asset_id`, actualización coordinada, campos internos y limpieza remota tras confirmar el borrado del registro. |

### Cloudinary y eliminación definitiva

`ImagenCatalogoService.php` recibe `secure_url` y `asset_id` del proveedor. Las cargas de fotos y escudos validan JPG, PNG o WEBP y un máximo de 5 MB. Los controladores manejan la pareja URL e identificador al subir, reemplazar o retirar una imagen. Laravel rechaza identificadores enviados por el cliente y los modelos los excluyen de la serialización. El reemplazo y la retirada dejan la imagen anterior fuera del flujo de borrado remoto.

Tras verificar propiedad y restricciones de historial o inscripción, el borrado definitivo comprueba que el activo sea exclusivo del registro. La limpieza se ejecuta tras confirmar la eliminación en BD. El servicio valida el recurso contra la cuenta configurada, su tipo, carpeta y URL registrada, y usa la Admin API del SDK para eliminar por identificador con invalidación de caché. Los identificadores nulos omiten la limpieza y nunca se infieren de URLs. Los fallos remotos se registran sin credenciales, se comunican como limpieza pendiente y carecen de reintento automático. `ImagenCatalogoTest.php` cubre estos flujos con Cloudinary simulado.

## 5. Endpoints principales

Las rutas de la tabla son relativas a `/api`, salvo `/sanctum/csrf-cookie`. Los parámetros identifican recursos sujetos a su contexto y autorización.

| Área | Operaciones principales |
| --- | --- |
| Autenticación | `GET /sanctum/csrf-cookie`, `POST /registro`, `POST /login`, `POST /logout` |
| Campeonatos | `GET/POST /campeonatos`, `GET/PATCH/DELETE /campeonatos/{campeonato}`, `PATCH /campeonatos/{campeonato}/publicacion`, `POST /campeonatos/{campeonato}/finalizar` |
| Catálogos | `GET/POST /equipos` y `/jugadores`, `DELETE /equipos/{equipo}` y `/jugadores/{jugador}`, `GET/POST /campeonatos/{campeonato}/inscripciones-equipos`, `GET/POST /inscripciones-equipos/{campeonatoEquipo}/plantillas` |
| Gestión arbitral | `GET/POST/PATCH/DELETE /campeonatos/{campeonato}/arbitro`, `GET …/arbitro/historial`, `POST …/arbitro/buscar-usuario` |
| Acta arbitral | `GET /mis-arbitrajes`, `GET /mis-arbitrajes/{campeonato}/equipos` y `…/partidos`, `GET/PUT /partidos/{partido}/panel-arbitral`, `PATCH …/panel-arbitral/reloj`, `GET/POST …/eventos`, `POST …/finalizar` |
| Competición | `POST /campeonatos/{campeonato}/generar-calendario`, `GET /campeonatos/{campeonato}/tabla-posiciones`, `GET/POST /campeonatos/{campeonato}/fases`, `POST /fases/{fase}/generar-llaves`, `…/confirmar-grupos`, `…/generar-calendario-grupos`, `…/clasificar-grupos`, `…/generar-eliminacion`, `POST /grupos/{grupo}/generar-desempate`, `POST /llaves/{llave}/penales` |
| Consulta pública | `GET /publico/campeonatos`, `GET …/por-codigo` y `…/{campeonato}`, con recursos `equipos`, `equipos/{inscripcion}/plantilla`, `jugadores/{jugador}`, `partidos`, `tabla`, `deporte`, `identidades-deportivas` y `estadisticas/{tipo}` bajo el campeonato |

## 6. Requisitos no funcionales y alcance de la evidencia

| ID | Requisito | Evidencia y límite |
| --- | --- | --- |
| RNF01 | Seguridad y separación de permisos. | Sanctum, autorizaciones de propiedad y vigencia, filtro de publicación y pruebas de acceso. Sin auditoría de seguridad externa. |
| RNF02 | Integridad y trazabilidad deportiva. | InnoDB, claves, historial de asignaciones, resultados oficiales y auditoría de cambios. Flujos funcionales comprobados con SQLite. |
| RNF03 | Diseño responsive y coherencia visual. | Reutilización de componentes, estilos adaptables y pruebas de UI con DOM simulado. Validación manual móvil y de accesibilidad pendiente en esta pasada. |
| RNF04 | Reproducibilidad. | Comandos de prueba y dependencias declarados, SQLite aislado y proveedor simulado. Pint global reporta incidencias de formato. |
| RNF05 | Privacidad y gestión de imágenes. | Identificadores de activos internos, datos públicos filtrados y borrado remoto condicionado. Verificación real del proveedor pendiente. |
| RNF06 | Rendimiento. | Compilación de producción exitosa. Vite advierte sobre un fragmento de JavaScript mayor de 500 kB. Sin mediciones de carga, latencia ni disponibilidad en esta auditoría. |

## 7. Resultados y pendientes

| Comprobación | Resultado |
| --- | --- |
| Laravel, `php vendor/bin/phpunit` | **Aprobada.** 236 pruebas y 7.636 aserciones. Prevalidación de SQLite `:memory:`, sin URL de conexión ni caché de configuración. El arnés de pruebas prepara su propio esquema efímero. |
| Servicios, `npm test` | **Aprobada.** 47 pruebas. |
| React, `npm run test:unit` | **Aprobada.** 25 archivos y 309 pruebas en Vitest. |
| `npm run lint` | **Aprobada.** ESLint y Oxlint. |
| `npm run build` | **Aprobada con advertencia.** 209 módulos. Fragmento principal de 557,08 kB y 164,94 kB comprimido con gzip. |
| Pint global en modo comprobación | **Fallida.** Detectó formato en `backend/config/sanctum.php`, `backend/config/services.php` y 14 scripts locales de `backend/tests/Integral`. |
| Git | `git diff --check` detectó espacio final en `backend/config/sanctum.php:25`. El árbol ya tenía modificaciones de los cambios auditados y configuraciones locales. El archivo de migración del Cambio 17 está presente localmente y aún sin seguimiento en Git. |

En esta pasada quedan pendientes la navegación manual con los tres roles en navegador y dispositivo móvil reales, la accesibilidad manual, las pruebas de concurrencia sobre MariaDB aislada y un ciclo real de Cloudinary con activos de ensayo. El entorno operativo solo se consultó en modo lectura. No se ejecutaron comandos de migración ni scripts integrales locales. La auditoría no cambió funcionalidades, Android ni datos, y no creó respaldos, commits ni publicaciones.

## 8. Esquema real de MariaDB y diccionario de datos

La conexión efectiva de Laravel apuntó al servidor local de XAMPP, MariaDB 10.4.32. El servidor devolvió el nombre `beesocc` para la base operativa BEESOCC. En una transacción de solo lectura se abrió cada tabla con una consulta y se recopilaron columnas, índices, claves foráneas y migraciones. Las 29 tablas InnoDB abrieron sin error 1932. Se observaron 237 columnas, 88 índices y 44 claves foráneas.

| Usuarios | Campeonatos | Equipos | Jugadores | Partidos |
| ---: | ---: | ---: | ---: | ---: |
| 3 | 3 | 10 | 88 | 14 |

`jugadores.foto_asset_id` y `equipos.escudo_asset_id` existen y admiten NULL. El recuento de identificadores no nulos era cero en ambas tablas. El inventario contiene metadatos y agregados.

### Relaciones para el MER

- `users` participa como propietario y como árbitro o autorizador. `asignaciones_arbitro` vincula esos usuarios con un campeonato y conserva el historial.
- `campeonato_equipos` vincula campeonatos y equipos. `plantillas` vincula inscripciones y jugadores. `equipo_partido` asocia participantes inscritos con un partido.
- `fases`, `grupos`, `fase_equipos`, `grupo_desempates`, `rondas`, `llaves` y `llave_plazas` modelan las etapas y el avance deportivo. `partidos` y `eventos_estadisticos` guardan la actividad de juego.
- `autorizaciones_correccion` y `auditoria_cambios` registran operaciones controladas. Las tablas de sesiones, tokens, caché, colas y migraciones son infraestructura Laravel. Las asociaciones polimórficas se describen mediante columnas de tipo e identificador cuando el catálogo carece de una FK física.

### Diccionario por tabla

Los tipos se transcriben del catálogo. «—» indica que MariaDB devolvió un valor de metadatos ausente. `NULL` representa el literal de catálogo. Los índices se etiquetan como PK, UQ (único) o IX (no único). En las claves foráneas se indica la regla al borrar y al actualizar, en ese orden.

#### `asignaciones_arbitro`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `campeonato_id` | `bigint(20) unsigned` | No | — | — |
| `usuario_id` | `bigint(20) unsigned` | No | — | — |
| `autorizado_por` | `bigint(20) unsigned` | No | — | — |
| `fecha_inicio` | `datetime` | No | — | — |
| `fecha_fin` | `datetime` | Sí | `NULL` | — |
| `motivo_revocacion` | `text` | Sí | `NULL` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |
| `campeonato_activo_id` | `bigint(20) unsigned` | Sí | `NULL` | `STORED GENERATED` |

- UQ `asignaciones_arbitro_activa_unique` (`campeonato_activo_id`)
- IX `asignaciones_arbitro_autorizado_por_foreign` (`autorizado_por`)
- IX `asignaciones_arbitro_campeonato_id_fecha_fin_index` (`campeonato_id`, `fecha_fin`)
- IX `asignaciones_arbitro_usuario_id_foreign` (`usuario_id`)
- PK `PRIMARY` (`id`)
- FK `asignaciones_arbitro_autorizado_por_foreign` (`autorizado_por`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `asignaciones_arbitro_campeonato_id_foreign` (`campeonato_id`) → `campeonatos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `asignaciones_arbitro_usuario_id_foreign` (`usuario_id`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `auditoria_cambios`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `campeonato_id` | `bigint(20) unsigned` | No | — | — |
| `usuario_id` | `bigint(20) unsigned` | No | — | — |
| `entidad_tipo` | `varchar(40)` | No | — | — |
| `entidad_id` | `bigint(20) unsigned` | No | — | — |
| `accion` | `varchar(40)` | No | — | — |
| `motivo` | `text` | No | — | — |
| `anterior_json` | `longtext` | Sí | `NULL` | — |
| `posterior_json` | `longtext` | Sí | `NULL` | — |
| `fecha` | `datetime` | No | — | — |

- IX `auditoria_cambios_campeonato_id_entidad_tipo_entidad_id_index` (`campeonato_id`, `entidad_tipo`, `entidad_id`)
- IX `auditoria_cambios_usuario_id_foreign` (`usuario_id`)
- PK `PRIMARY` (`id`)
- FK `auditoria_cambios_campeonato_id_foreign` (`campeonato_id`) → `campeonatos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `auditoria_cambios_usuario_id_foreign` (`usuario_id`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `autorizaciones_correccion`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `partido_id` | `bigint(20) unsigned` | No | — | — |
| `solicitado_por_id` | `bigint(20) unsigned` | No | — | — |
| `autorizado_por_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `motivo` | `text` | No | — | — |
| `estado` | `enum('solicitada','aprobada','rechazada','consumida')` | No | — | — |
| `alcance` | `enum('eventos','resultado')` | No | — | — |
| `fecha_resolucion` | `datetime` | Sí | `NULL` | — |
| `fecha_consumo` | `datetime` | Sí | `NULL` | — |

- IX `autorizaciones_correccion_autorizado_por_id_foreign` (`autorizado_por_id`)
- IX `autorizaciones_correccion_partido_id_foreign` (`partido_id`)
- IX `autorizaciones_correccion_solicitado_por_id_foreign` (`solicitado_por_id`)
- PK `PRIMARY` (`id`)
- FK `autorizaciones_correccion_autorizado_por_id_foreign` (`autorizado_por_id`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `autorizaciones_correccion_partido_id_foreign` (`partido_id`) → `partidos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `autorizaciones_correccion_solicitado_por_id_foreign` (`solicitado_por_id`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `cache`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `key` | `varchar(255)` | No | — | — |
| `value` | `mediumtext` | No | — | — |
| `expiration` | `int(11)` | No | — | — |

- IX `cache_expiration_index` (`expiration`)
- PK `PRIMARY` (`key`)

#### `cache_locks`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `key` | `varchar(255)` | No | — | — |
| `owner` | `varchar(255)` | No | — | — |
| `expiration` | `int(11)` | No | — | — |

- IX `cache_locks_expiration_index` (`expiration`)
- PK `PRIMARY` (`key`)

#### `campeonatos`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `nombre` | `varchar(150)` | No | — | — |
| `descripcion` | `text` | Sí | `NULL` | — |
| `temporada` | `varchar(50)` | No | — | — |
| `formato` | `varchar(30)` | No | — | — |
| `estado` | `varchar(20)` | No | `'planificacion'` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |
| `administrador_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `publicado` | `tinyint(1)` | No | `0` | — |
| `iniciado_at` | `timestamp` | Sí | `NULL` | — |
| `finalizado_at` | `timestamp` | Sí | `NULL` | — |
| `codigo_liga` | `varchar(10)` | No | — | — |
| `logo` | `varchar(255)` | Sí | `NULL` | — |

- IX `campeonatos_administrador_id_foreign` (`administrador_id`)
- UQ `campeonatos_codigo_liga_unique` (`codigo_liga`)
- PK `PRIMARY` (`id`)
- FK `campeonatos_administrador_id_foreign` (`administrador_id`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `campeonato_equipos`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `campeonato_id` | `bigint(20) unsigned` | No | — | — |
| `equipo_id` | `bigint(20) unsigned` | No | — | — |
| `estado` | `varchar(20)` | No | `'activo'` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |
| `motivo_inactividad` | `text` | Sí | `NULL` | — |
| `inactivado_at` | `datetime` | Sí | `NULL` | — |

- UQ `campeonato_equipos_campeonato_id_equipo_id_unique` (`campeonato_id`, `equipo_id`)
- IX `campeonato_equipos_equipo_id_foreign` (`equipo_id`)
- PK `PRIMARY` (`id`)
- FK `campeonato_equipos_campeonato_id_foreign` (`campeonato_id`) → `campeonatos` (`id`). Borrado `CASCADE`, actualización `RESTRICT`.
- FK `campeonato_equipos_equipo_id_foreign` (`equipo_id`) → `equipos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `configuracion_campeonato`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `campeonato_id` | `bigint(20) unsigned` | No | — | — |
| `numero_vueltas` | `tinyint(3) unsigned` | No | `1` | — |
| `orden_desempate` | `varchar(100)` | No | `'puntos,diferencia_goles,goles_favor'` | — |
| `inicio_inscripciones` | `date` | Sí | `NULL` | — |
| `fin_inscripciones` | `date` | Sí | `NULL` | — |
| `inicio_transferencias` | `date` | Sí | `NULL` | — |
| `fin_transferencias` | `date` | Sí | `NULL` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |
| `modalidad` | `varchar(50)` | Sí | `NULL` | — |
| `minimo_jugadores` | `tinyint(3) unsigned` | Sí | `NULL` | — |

- UQ `configuracion_campeonato_campeonato_id_unique` (`campeonato_id`)
- PK `PRIMARY` (`id`)
- FK `configuracion_campeonato_campeonato_id_foreign` (`campeonato_id`) → `campeonatos` (`id`). Borrado `CASCADE`, actualización `RESTRICT`.

#### `equipos`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `nombre` | `varchar(150)` | No | — | — |
| `ciudad` | `varchar(100)` | No | — | — |
| `escudo` | `varchar(255)` | Sí | `NULL` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |
| `administrador_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `escudo_asset_id` | `varchar(128)` | Sí | `NULL` | — |

- IX `equipos_administrador_id_foreign` (`administrador_id`)
- IX `equipos_escudo_asset_id_index` (`escudo_asset_id`)
- PK `PRIMARY` (`id`)
- FK `equipos_administrador_id_foreign` (`administrador_id`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `equipo_partido`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `partido_id` | `bigint(20) unsigned` | No | — | — |
| `campeonato_equipo_id` | `bigint(20) unsigned` | No | — | — |
| `rol` | `varchar(20)` | No | — | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |

- IX `equipo_partido_campeonato_equipo_id_foreign` (`campeonato_equipo_id`)
- UQ `equipo_partido_partido_id_campeonato_equipo_id_unique` (`partido_id`, `campeonato_equipo_id`)
- UQ `equipo_partido_partido_id_rol_unique` (`partido_id`, `rol`)
- PK `PRIMARY` (`id`)
- FK `equipo_partido_campeonato_equipo_id_foreign` (`campeonato_equipo_id`) → `campeonato_equipos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `equipo_partido_partido_id_foreign` (`partido_id`) → `partidos` (`id`). Borrado `CASCADE`, actualización `RESTRICT`.

#### `eventos_estadisticos`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `equipo_partido_id` | `bigint(20) unsigned` | No | — | — |
| `plantilla_id` | `bigint(20) unsigned` | No | — | — |
| `tipo` | `varchar(30)` | No | — | — |
| `minuto` | `smallint(5) unsigned` | No | — | — |
| `gol_relacionado_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |

- IX `eventos_estadisticos_equipo_partido_id_foreign` (`equipo_partido_id`)
- IX `eventos_estadisticos_gol_relacionado_id_foreign` (`gol_relacionado_id`)
- IX `eventos_estadisticos_plantilla_id_foreign` (`plantilla_id`)
- PK `PRIMARY` (`id`)
- FK `eventos_estadisticos_equipo_partido_id_foreign` (`equipo_partido_id`) → `equipo_partido` (`id`). Borrado `CASCADE`, actualización `RESTRICT`.
- FK `eventos_estadisticos_gol_relacionado_id_foreign` (`gol_relacionado_id`) → `eventos_estadisticos` (`id`). Borrado `SET NULL`, actualización `RESTRICT`.
- FK `eventos_estadisticos_plantilla_id_foreign` (`plantilla_id`) → `plantillas` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `failed_jobs`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `uuid` | `varchar(255)` | No | — | — |
| `connection` | `text` | No | — | — |
| `queue` | `text` | No | — | — |
| `payload` | `longtext` | No | — | — |
| `exception` | `longtext` | No | — | — |
| `failed_at` | `timestamp` | No | `current_timestamp()` | — |

- UQ `failed_jobs_uuid_unique` (`uuid`)
- PK `PRIMARY` (`id`)

#### `fases`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `campeonato_id` | `bigint(20) unsigned` | No | — | — |
| `orden` | `smallint(5) unsigned` | No | — | — |
| `nombre` | `varchar(80)` | No | — | — |
| `tipo` | `varchar(20)` | No | — | — |
| `estado` | `varchar(20)` | No | `'planificacion'` | — |
| `clasificados_por_grupo` | `tinyint(3) unsigned` | Sí | `NULL` | — |
| `fase_origen_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `clasificacion_huella` | `varchar(64)` | Sí | `NULL` | — |

- UQ `fases_campeonato_id_orden_unique` (`campeonato_id`, `orden`)
- UQ `fases_fase_origen_id_unique` (`fase_origen_id`)
- PK `PRIMARY` (`id`)
- FK `fases_campeonato_id_foreign` (`campeonato_id`) → `campeonatos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `fases_fase_origen_id_foreign` (`fase_origen_id`) → `fases` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `fase_equipos`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `fase_id` | `bigint(20) unsigned` | No | — | — |
| `campeonato_equipo_id` | `bigint(20) unsigned` | No | — | — |
| `grupo_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `siembra` | `smallint(5) unsigned` | Sí | `NULL` | — |
| `estado` | `varchar(20)` | No | `'activo'` | — |

- IX `fase_equipos_campeonato_equipo_id_foreign` (`campeonato_equipo_id`)
- UQ `fase_equipos_fase_id_campeonato_equipo_id_unique` (`fase_id`, `campeonato_equipo_id`)
- IX `fase_equipos_grupo_id_foreign` (`grupo_id`)
- PK `PRIMARY` (`id`)
- FK `fase_equipos_campeonato_equipo_id_foreign` (`campeonato_equipo_id`) → `campeonato_equipos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `fase_equipos_fase_id_foreign` (`fase_id`) → `fases` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `fase_equipos_grupo_id_foreign` (`grupo_id`) → `grupos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `grupos`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `fase_id` | `bigint(20) unsigned` | No | — | — |
| `codigo` | `varchar(12)` | No | — | — |
| `orden` | `smallint(5) unsigned` | No | — | — |

- UQ `grupos_fase_id_codigo_unique` (`fase_id`, `codigo`)
- PK `PRIMARY` (`id`)
- FK `grupos_fase_id_foreign` (`fase_id`) → `fases` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `grupo_desempates`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `grupo_id` | `bigint(20) unsigned` | No | — | — |
| `clave` | `varchar(64)` | No | — | — |
| `inscripciones` | `longtext` | No | — | — |
| `posicion_inicio` | `smallint(5) unsigned` | No | — | — |
| `llave_id` | `bigint(20) unsigned` | Sí | `NULL` | — |

- UQ `grupo_desempates_grupo_id_clave_unique` (`grupo_id`, `clave`)
- UQ `grupo_desempates_llave_id_unique` (`llave_id`)
- PK `PRIMARY` (`id`)
- FK `grupo_desempates_grupo_id_foreign` (`grupo_id`) → `grupos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `grupo_desempates_llave_id_foreign` (`llave_id`) → `llaves` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `jobs`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `queue` | `varchar(255)` | No | — | — |
| `payload` | `longtext` | No | — | — |
| `attempts` | `tinyint(3) unsigned` | No | — | — |
| `reserved_at` | `int(10) unsigned` | Sí | `NULL` | — |
| `available_at` | `int(10) unsigned` | No | — | — |
| `created_at` | `int(10) unsigned` | No | — | — |

- IX `jobs_queue_index` (`queue`)
- PK `PRIMARY` (`id`)

#### `job_batches`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `varchar(255)` | No | — | — |
| `name` | `varchar(255)` | No | — | — |
| `total_jobs` | `int(11)` | No | — | — |
| `pending_jobs` | `int(11)` | No | — | — |
| `failed_jobs` | `int(11)` | No | — | — |
| `failed_job_ids` | `longtext` | No | — | — |
| `options` | `mediumtext` | Sí | `NULL` | — |
| `cancelled_at` | `int(11)` | Sí | `NULL` | — |
| `created_at` | `int(11)` | No | — | — |
| `finished_at` | `int(11)` | Sí | `NULL` | — |

- PK `PRIMARY` (`id`)

#### `jugadores`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `nombre` | `varchar(100)` | No | — | — |
| `apellido` | `varchar(100)` | No | — | — |
| `fecha_nacimiento` | `date` | No | — | — |
| `foto` | `varchar(255)` | Sí | `NULL` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |
| `administrador_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `foto_asset_id` | `varchar(128)` | Sí | `NULL` | — |

- IX `jugadores_administrador_id_foreign` (`administrador_id`)
- IX `jugadores_foto_asset_id_index` (`foto_asset_id`)
- PK `PRIMARY` (`id`)
- FK `jugadores_administrador_id_foreign` (`administrador_id`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `llaves`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `ronda_id` | `bigint(20) unsigned` | No | — | — |
| `numero` | `smallint(5) unsigned` | No | — | — |
| `estado` | `varchar(20)` | No | `'pendiente'` | — |
| `ganador_fase_equipo_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `metodo_resolucion` | `varchar(25)` | Sí | `NULL` | — |
| `penales_plaza_1` | `tinyint(3) unsigned` | Sí | `NULL` | — |
| `penales_plaza_2` | `tinyint(3) unsigned` | Sí | `NULL` | — |

- IX `llaves_ganador_fase_equipo_id_foreign` (`ganador_fase_equipo_id`)
- UQ `llaves_ronda_id_numero_unique` (`ronda_id`, `numero`)
- PK `PRIMARY` (`id`)
- FK `llaves_ganador_fase_equipo_id_foreign` (`ganador_fase_equipo_id`) → `fase_equipos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `llaves_ronda_id_foreign` (`ronda_id`) → `rondas` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `llave_plazas`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `llave_id` | `bigint(20) unsigned` | No | — | — |
| `posicion` | `tinyint(3) unsigned` | No | — | — |
| `fase_equipo_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `origen_tipo` | `enum('directo','grupo_puesto','ganador_llave','bye')` | No | — | — |
| `origen_grupo_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `origen_puesto` | `tinyint(3) unsigned` | Sí | `NULL` | — |
| `origen_llave_id` | `bigint(20) unsigned` | Sí | `NULL` | — |

- IX `llave_plazas_fase_equipo_id_foreign` (`fase_equipo_id`)
- UQ `llave_plazas_llave_id_posicion_unique` (`llave_id`, `posicion`)
- IX `llave_plazas_origen_grupo_id_foreign` (`origen_grupo_id`)
- IX `llave_plazas_origen_llave_id_foreign` (`origen_llave_id`)
- PK `PRIMARY` (`id`)
- FK `llave_plazas_fase_equipo_id_foreign` (`fase_equipo_id`) → `fase_equipos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `llave_plazas_llave_id_foreign` (`llave_id`) → `llaves` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `llave_plazas_origen_grupo_id_foreign` (`origen_grupo_id`) → `grupos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `llave_plazas_origen_llave_id_foreign` (`origen_llave_id`) → `llaves` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `migrations`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `int(10) unsigned` | No | — | `auto_increment` |
| `migration` | `varchar(255)` | No | — | — |
| `batch` | `int(11)` | No | — | — |

- PK `PRIMARY` (`id`)

#### `partidos`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `campeonato_id` | `bigint(20) unsigned` | No | — | — |
| `fecha_hora` | `datetime` | Sí | `NULL` | — |
| `jornada` | `int(10) unsigned` | No | — | — |
| `lugar` | `varchar(150)` | Sí | `NULL` | — |
| `estado` | `varchar(20)` | No | `'programado'` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |
| `tipo_resultado` | `enum('deportivo','administrativo')` | No | `'deportivo'` | — |
| `oficializado_at` | `datetime` | Sí | `NULL` | — |
| `fase_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `grupo_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `llave_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `numero_serie` | `tinyint(3) unsigned` | Sí | `NULL` | — |
| `tipo_partido` | `varchar(20)` | No | `'regular'` | — |
| `grupo_desempate_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `administrativo_beneficiado_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `administrativo_sancionado_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `administrativo_por_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `motivo_administrativo` | `text` | Sí | `NULL` | — |
| `duracion_minutos` | `smallint(5) unsigned` | Sí | `NULL` | — |
| `reloj_segundos` | `int(10) unsigned` | No | `0` | — |
| `reloj_desde` | `datetime` | Sí | `NULL` | — |
| `titulares` | `longtext` | Sí | `NULL` | — |
| `version_panel` | `int(10) unsigned` | No | `0` | — |

- IX `partidos_administrativo_beneficiado_id_foreign` (`administrativo_beneficiado_id`)
- IX `partidos_administrativo_por_id_foreign` (`administrativo_por_id`)
- IX `partidos_administrativo_sancionado_id_foreign` (`administrativo_sancionado_id`)
- IX `partidos_campeonato_id_foreign` (`campeonato_id`)
- IX `partidos_fase_id_foreign` (`fase_id`)
- IX `partidos_grupo_desempate_id_foreign` (`grupo_desempate_id`)
- IX `partidos_grupo_id_foreign` (`grupo_id`)
- UQ `partidos_llave_id_numero_serie_unique` (`llave_id`, `numero_serie`)
- PK `PRIMARY` (`id`)
- FK `partidos_administrativo_beneficiado_id_foreign` (`administrativo_beneficiado_id`) → `campeonato_equipos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `partidos_administrativo_por_id_foreign` (`administrativo_por_id`) → `users` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `partidos_administrativo_sancionado_id_foreign` (`administrativo_sancionado_id`) → `campeonato_equipos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `partidos_campeonato_id_foreign` (`campeonato_id`) → `campeonatos` (`id`). Borrado `CASCADE`, actualización `RESTRICT`.
- FK `partidos_fase_id_foreign` (`fase_id`) → `fases` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `partidos_grupo_desempate_id_foreign` (`grupo_desempate_id`) → `grupo_desempates` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `partidos_grupo_id_foreign` (`grupo_id`) → `grupos` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.
- FK `partidos_llave_id_foreign` (`llave_id`) → `llaves` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `password_reset_tokens`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `email` | `varchar(255)` | No | — | — |
| `token` | `varchar(255)` | No | — | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |

- PK `PRIMARY` (`email`)

#### `personal_access_tokens`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `tokenable_type` | `varchar(255)` | No | — | — |
| `tokenable_id` | `bigint(20) unsigned` | No | — | — |
| `name` | `text` | No | — | — |
| `token` | `varchar(64)` | No | — | — |
| `abilities` | `text` | Sí | `NULL` | — |
| `last_used_at` | `timestamp` | Sí | `NULL` | — |
| `expires_at` | `timestamp` | Sí | `NULL` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |

- IX `personal_access_tokens_expires_at_index` (`expires_at`)
- IX `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`, `tokenable_id`)
- UQ `personal_access_tokens_token_unique` (`token`)
- PK `PRIMARY` (`id`)

#### `plantillas`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `campeonato_equipo_id` | `bigint(20) unsigned` | No | — | — |
| `jugador_id` | `bigint(20) unsigned` | No | — | — |
| `dorsal` | `tinyint(3) unsigned` | No | — | — |
| `posicion` | `varchar(50)` | No | — | — |
| `fecha_ingreso` | `date` | No | — | — |
| `fecha_salida` | `date` | Sí | `NULL` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |
| `dorsal_vigente` | `tinyint(3) unsigned` | Sí | `NULL` | `VIRTUAL GENERATED` |

- UQ `plantillas_dorsal_vigente_unique` (`campeonato_equipo_id`, `dorsal_vigente`)
- IX `plantillas_jugador_id_foreign` (`jugador_id`)
- PK `PRIMARY` (`id`)
- FK `plantillas_campeonato_equipo_id_foreign` (`campeonato_equipo_id`) → `campeonato_equipos` (`id`). Borrado `CASCADE`, actualización `RESTRICT`.
- FK `plantillas_jugador_id_foreign` (`jugador_id`) → `jugadores` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `rondas`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `fase_id` | `bigint(20) unsigned` | No | — | — |
| `numero` | `smallint(5) unsigned` | No | — | — |
| `nombre` | `varchar(60)` | No | — | — |
| `modalidad` | `enum('unico','ida_vuelta')` | No | — | — |
| `desempate` | `enum('penales','prorroga_penales')` | No | — | — |
| `estado` | `varchar(20)` | No | `'planificacion'` | — |

- PK `PRIMARY` (`id`)
- UQ `rondas_fase_id_numero_unique` (`fase_id`, `numero`)
- FK `rondas_fase_id_foreign` (`fase_id`) → `fases` (`id`). Borrado `RESTRICT`, actualización `RESTRICT`.

#### `sessions`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `varchar(255)` | No | — | — |
| `user_id` | `bigint(20) unsigned` | Sí | `NULL` | — |
| `ip_address` | `varchar(45)` | Sí | `NULL` | — |
| `user_agent` | `text` | Sí | `NULL` | — |
| `payload` | `longtext` | No | — | — |
| `last_activity` | `int(11)` | No | — | — |

- PK `PRIMARY` (`id`)
- IX `sessions_last_activity_index` (`last_activity`)
- IX `sessions_user_id_index` (`user_id`)

#### `users`

| Columna | Tipo SQL | Admite NULL | Predeterminado | Extra |
| --- | --- | --- | --- | --- |
| `id` | `bigint(20) unsigned` | No | — | `auto_increment` |
| `name` | `varchar(255)` | No | — | — |
| `email` | `varchar(255)` | No | — | — |
| `email_verified_at` | `timestamp` | Sí | `NULL` | — |
| `password` | `varchar(255)` | No | — | — |
| `remember_token` | `varchar(100)` | Sí | `NULL` | — |
| `created_at` | `timestamp` | Sí | `NULL` | — |
| `updated_at` | `timestamp` | Sí | `NULL` | — |

- PK `PRIMARY` (`id`)
- UQ `users_email_unique` (`email`)

### Migraciones registradas

| Lote | Migración |
| ---: | --- |
| 1 | `0001_01_01_000000_create_users_table` |
| 1 | `0001_01_01_000001_create_cache_table` |
| 1 | `0001_01_01_000002_create_jobs_table` |
| 1 | `2026_10_25_000000_create_campeonatos_table` |
| 1 | `2026_10_25_000001_create_equipos_table` |
| 1 | `2026_10_25_000002_create_jugadores_table` |
| 1 | `2026_10_25_000003_create_configuracion_campeonato_table` |
| 1 | `2026_10_25_000004_create_campeonato_equipos_table` |
| 1 | `2026_10_25_000005_create_plantillas_table` |
| 1 | `2026_10_25_000006_create_partidos_table` |
| 1 | `2026_10_25_000007_create_equipo_partido_table` |
| 1 | `2026_10_25_000008_create_eventos_estadisticos_table` |
| 1 | `2026_11_12_224943_create_personal_access_tokens_table` |
| 1 | `2026_11_12_235000_add_administrador_id_to_campeonatos_table` |
| 1 | `2026_11_12_235100_add_administrador_id_to_equipos_and_jugadores` |
| 1 | `2026_11_12_235200_add_publicado_to_campeonatos_table` |
| 1 | `2026_11_12_235300_create_asignaciones_arbitro_table` |
| 1 | `2026_11_14_235900_add_oficializacion_and_auditoria` |
| 1 | `2026_11_15_000100_create_estructura_eliminacion` |
| 1 | `2026_11_15_000200_create_desempates_grupos` |
| 1 | `2026_11_15_000300_add_ciclo_y_minimos_campeonato` |
| 1 | `2026_11_16_000400_add_resoluciones_administrativas` |
| 2 | `2026_11_22_000000_add_codigo_liga_to_campeonatos` |
| 3 | `2026_11_22_000100_add_logo_to_campeonatos` |
| 4 | `2026_11_22_000200_add_panel_arbitral_to_partidos` |
| 5 | `2026_11_28_000000_add_cloudinary_asset_ids_to_catalogo` |
