<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/artifact-site-banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/artifact-site-banner.png">
    <img src="assets/artifact-site-banner.png" alt="artifact-site — Publicar, revisar y corregir" width="1000">
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <a href="README.zh-CN.md">简体中文</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.de.md">Deutsch</a> |
  <a href="README.fr.md">Français</a> |
  <strong>Español</strong>
</p>

# Publica un informe y revísalo en la propia página

Con **artifact-site** puedes compartir páginas HTML interactivas, sitios estáticos y documentos desde tu propio servidor. Un enlace permite probar la página y comentar un detalle concreto. Publica la corrección en la misma URL por tu cuenta o con tu agente de IA.

[Ejecutar en local](#ejecutar-en-local) · [Informe de ejemplo](examples/trail-club.html) · [Conectar un agente](#conectar-un-agente) · [Desplegar para un equipo](#desplegar-para-un-equipo) · [Hoja de ruta](#novedades-y-próximos-pasos)

<p align="center"><img src="assets/review.gif" alt="Mia selecciona 42 y escribe en el panel lateral. El mismo enlace abre la v2 con 43 inscripciones. El hilo original de la v1 indica qué versión corrigió el total." width="880"></p>

<p align="center"><em><strong>De 42 a 43 inscripciones.</strong> Mia detecta que falta una inscripción de septiembre. El autor publica la v2 con la CLI y la vincula mediante MCP al <a href="assets/review-thread.png">comentario de Mia en la v1</a>. El hilo queda abierto para que ella compruebe el cambio.</em></p>

## ¿Cómo te conviene compartir tu trabajo?

Envía un archivo si necesitas una copia sin conexión. Para mostrar un sitio terminado basta con un alojamiento estático. Elige **artifact-site** para señalar un problema en un lugar concreto y comprobar la corrección.

| Tarea | **artifact-site** | PDF o ZIP adjunto | Alojamiento estático básico |
| --- | --- | --- | --- |
| **Abrir** | Usar la página interactiva o leer el PDF en el navegador | Abrir el PDF o descomprimir el ZIP | Visitar el sitio publicado |
| **Comentar** | Seleccionar texto, señalar una imagen o marcar una zona del PDF | Anotar una copia | Enviar la URL y describir el problema |
| **Fijar un borrador** | Crear un enlace a una versión con su propio hilo | Guardar el archivo original | Conservar la URL del despliegue si existe |
| **Corregir** | Actualizar la misma URL y vincular la revisión al comentario | Enviar otra copia | Volver a desplegar y avisar por separado |
| **Deshacer** | Recuperar el contenido anterior como una nueva versión | Reenviar una copia guardada | Restaurar el despliegue o volver a compilar |
| **Controlar el acceso** | Configurar por separado el acceso y la aparición en el catálogo, y revocar enlaces individuales | Los destinatarios conservan sus copias | Configurar las reglas del proveedor |
| **Usar un agente** | Leer comentarios, exportar el código y comprobar la versión al actualizar mediante CLI o MCP | Proporcionar archivos y comentarios | Conectar las herramientas de despliegue y revisión |

## Ejecutar en local

Necesitas Git, Make, Bash, Docker 24 o posterior y Docker Compose 2.24 o posterior. En Windows, ejecuta los comandos en WSL2 con la integración de Docker Desktop. Estos pasos clonan el repositorio, crean una imagen que incluye Node e inician una base de datos PostgreSQL local.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

Abre **[http://127.0.0.1:4300](http://127.0.0.1:4300)**. Arrastra el [informe del club de senderismo](examples/trail-club.html) desde el repositorio clonado y confirma la subida. Es un único archivo HTML con datos ficticios.

**Prueba una actualización sin iniciar sesión.** En el HTML cambia de 18 a 19 la cifra de septiembre y el valor de la barra, y de 42 a 43 el total. En el mismo navegador, sube una versión nueva del mismo sitio. Abre el enlace original y vuelve a la v1 para ver el 42. Para comentar hay que iniciar sesión, incluso si subiste el archivo.

Con la configuración de ejemplo solo se puede acceder desde este equipo. Cualquiera que tenga acceso al servicio puede publicar y los sitios nuevos son privados de forma predeterminada. Configura los permisos antes de invitar a otras personas. `make down` detiene los servicios y conserva los datos. [Navegadores compatibles](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## Qué puedes publicar

| Contenido | Qué se abre |
| --- | --- |
| Un archivo HTML | Una página en un entorno aislado. Edita el texto directamente en la página o modifica el código fuente y guarda una nueva versión. |
| Una carpeta como `dist/` o un archivo ZIP, RAR, 7z, TAR, TAR.GZ o TGZ | Se abre automáticamente `index.html` o `index.htm` en la raíz, incluso cuando una única carpeta contiene todo el paquete. Si no hay página de inicio, se muestra la lista de archivos. Desde la página de inicio puedes volver a la lista mediante **View files**. |
| PDF | Un lector con navegación por páginas y modo de presentación. La búsqueda y la extracción requieren una capa de texto. No se aplica OCR automáticamente a los documentos escaneados. |
| Word o PowerPoint | Puedes descargar el original. Activa Gotenberg para obtener una vista previa integrada en PDF. |

<p align="center"><img src="assets/pdf-review.png" alt="Una persona marca la barra de mayo en el PDF y pregunta si el nuevo servicio exprés empezó ese mes." width="880"></p>

Genera los archivos estáticos de tus proyectos web antes de subirlos. El servidor no compila proyectos ni ejecuta el backend de las aplicaciones. Las vistas previas se abren en un iframe aislado de la sesión de la plataforma. Las API externas deben figurar en una lista de destinos permitidos. Consulta los [límites de ejecución](../src/content/publish-skill.md).

Las carpetas y los archivos comprimidos se reemplazan en su totalidad. El [límite predeterminado](../SELFHOST.md#file-packages-and-the-archive-reader) es de 100 MiB después de la compresión. Para descargar el archivo original del paquete o exportar las fuentes en ZIP necesitas permiso de exportación.

## Revisar una versión y publicar la siguiente

**Compartir sin aparecer en el catálogo.** En **Sharing**, comprueba quién puede abrir el informe antes de copiar el enlace. En el ejemplo, el lector obtiene acceso y el informe sigue fuera de **Explore**.

<p align="center"><img src="assets/demo.gif" alt="El lector no puede abrir el informe privado. El autor permite el acceso por enlace y deja desactivada la aparición en el directorio público." width="880"></p>

**Prueba la revisión con otra persona.** Inicia sesión en un servidor con autenticación y sube el informe original. Permite que otra persona con sesión iniciada comente. Pídele que seleccione **42**, pulse **Add comment** y escriba en el panel lateral. Lee el comentario antes de publicar la v2.

Si las cifras de un informe trimestral aún cambian, elige el enlace en función de la versión que deba ver cada persona.

| Objetivo | Qué hacer |
| --- | --- |
| Abrir siempre la versión más reciente | Comparte el enlace principal `/s/SLUG`. En **Sharing**, elige **Anyone** para permitir el acceso mediante enlace (`unlisted`). Activa **List in Discover** para añadir el sitio al catálogo público (`public`). |
| Revisar exactamente el borrador enviado | Crea un enlace independiente de comentarios fijado a esa versión. Cada enlace independiente tiene su propia conversación. Revócalo por separado, incluso si vuelves a hacer privado el enlace principal. |
| Consultar la versión aprobada mientras continúa el trabajo | Marca la [versión oficial](OFFICIAL-VERSIONS.md). Se mantienen la versión más reciente, los enlaces fijos y los permisos. |
| Deshacer una actualización | Restaura una versión desde el historial. El contenido anterior pasa a ser la nueva versión actual. |

Quienes tengan permiso para comentar pueden seleccionar texto, señalar un punto de una imagen o marcar una zona de una página PDF. Las respuestas, las menciones y las notificaciones en la bandeja de entrada permiten seguir la conversación. Los [comentarios](COMMENTS.md) conservan su versión y su ubicación originales.

**Cinco elementos en la biblioteca y tres en Explore.** En **My artifacts**, usa **Filter and sort** para localizar el PDF privado. Quita el filtro y pasa a la cuadrícula. Solo las tres páginas incluidas en el catálogo aparecen en **Explore**. El informe compartido solo por enlace también queda fuera.

Ambas vistas permiten buscar por título. En la biblioteca puedes organizar las obras en carpetas y cambiar los permisos de varias a la vez.

<p align="center"><img src="assets/library.gif" alt="Filtra el PDF privado, cambia de lista a cuadrícula y abre Explore para ver las tres páginas del catálogo." width="880"></p>

Con la API, la CLI o MCP puedes buscar en el texto indexado al que tienes acceso. Un enlace para comentar por sí solo no da acceso al código fuente ni permiso para editar.

## Conectar un agente

Usa tu propio agente y dale una dirección de servidor a la que pueda conectarse. Un cliente remoto no puede acceder a tu equipo a través de `127.0.0.1`.

- **Guía o habilidad** — Abre `/for-agents` en tu servidor para ver las instrucciones. El agente puede leer `/for-agents.md` directamente o instalar la [habilidad para agentes](AGENT-SKILLS.md).
- **MCP** — Sustituye el nombre del servidor en `https://reports.example.org/mcp`. Los clientes remotos pueden usar OAuth o un token personal. Los clientes compatibles muestran [vistas previas integradas](MCP.md#inline-previews) si se activa la opción. La CLI ofrece también un [puente local mediante stdio](MCP.md#local-mcp-stdio).
- **CLI** — El ejemplo requiere Node 24 o posterior y la dirección de un servidor con inicio de sesión por OIDC.

En el ejemplo de revisión, envía el enlace principal y esta petición a un agente MCP que pueda leer el hilo y el código fuente y editar el sitio.

> Lee el comentario sobre septiembre y comprueba a qué versión corresponde. Si se ha publicado otra después, detente y muéstrame las diferencias. Si no, corrige el gráfico y el total, publica en la misma URL y vincula la nueva versión al hilo. Déjalo abierto para su revisión.

Tu agente puede leer los comentarios y vincular la corrección con `artifact_site_comment_result`. Esta acción no publica una respuesta ni cierra el hilo. Responde desde la interfaz web.

**¿Prefieres la CLI?** Ejecuta estos comandos desde la raíz del repositorio. Si ya publicaste el informe, omite el comando de publicación. Si acabas de crearlo, compártelo y espera a recibir comentarios antes de consultarlos.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

La CLI y MCP publican en privado por defecto. Para que cualquier persona con el enlace principal pueda ver el sitio, usa `artifact-site visibility SLUG unlisted` o establece la visibilidad en `unlisted` con `artifact_site_set_visibility`.

Para trabajar a partir de los comentarios, sustituye `SLUG` por el identificador del sitio y `THREAD` por el de una conversación de la lista. El primer comando muestra por defecto las conversaciones abiertas en la versión actual. Quien administre el sitio puede añadir `--aggregate --all-versions` al comando de listado para incluir comentarios de enlaces fijos y versiones anteriores.

```bash
artifact-site comments list SLUG --status open --json
artifact-site comments context SLUG THREAD --json
artifact-site export SLUG --out source.zip --json
```

Comprueba qué versión vio la persona que dejó el comentario. Descomprime la última exportación en `revised/`, haz los cambios y usa el campo `versionId` de esa exportación en lugar de `BASELINE`.

```bash
artifact-site update SLUG revised/ --expected-version BASELINE
```

<p align="center"><img src="assets/agent.gif" alt="Ejemplo de CLI con identificadores ficticios y salida abreviada. Lee el comentario, exporta el código, comprueba la versión al actualizar y vincula la revisión al hilo mediante MCP." width="820"></p>

Si alguien publicó mientras trabajabas, recupera la versión más reciente y combina los cambios. Abre el enlace principal para verificar el resultado. [Referencia de la CLI](../cli/README.md) · [Herramientas MCP](MCP.md)

## Desplegar para un equipo

1. Define `ARTIFACT_PUBLIC_URL` y la política de publicación en [`.env`](../.env.example) y configura HTTPS. Elige `login` con OIDC para las cuentas o `token` para la automatización. Comprueba la configuración con `make doctor`.
2. Empieza con [un solo servidor](../SELFHOST.md), PostgreSQL y archivos locales. Configura `ARTIFACT_WITH_GOTENBERG=on` para las vistas previas de Office. Establece cuotas y verifica las copias de seguridad antes de abrir el servicio.
3. Para [varias réplicas](../DEPLOY.md), usa PostgreSQL externo y almacenamiento compartido compatible con S3. En AWS, consulta la [guía de S3 y RDS con IAM](../SELFHOST.md#run-on-aws-with-iam-identities).

[Control de acceso](RBAC.md) · [Arquitectura](../ARCHITECTURE.md) · [Seguridad y comunicación de problemas](../SECURITY.md)

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#licencia"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="Licencia: Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Hoja de ruta"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## Novedades y próximos pasos

Esta guía sigue la rama `main`. En la [página de inicio](assets/home.png), elige **Upload your work** o **Copy prompt for agent**. En el visor, busca una versión por número o responde desde la tarjeta de la conversación. Comprueba tu versión en el [registro de cambios](../CHANGELOG.md).

La [hoja de ruta](../ROADMAP.md) incluye propuestas como comparar versiones en paralelo y buscar en el texto de los informes desde el navegador. Los ejemplos solo utilizan funciones ya disponibles.

## Contribuir

Empieza por la [guía de desarrollo y pruebas](../CONTRIBUTING.md). Puedes [informar de un error](https://github.com/lexmount/artifact-site/issues) o [comentar un caso de uso](https://github.com/lexmount/artifact-site/discussions).

## Licencia

Con licencia, a tu elección,

- Apache License, versión 2.0 ([LICENSE-APACHE](../LICENSE-APACHE))
- Licencia MIT ([LICENSE-MIT](../LICENSE-MIT))

Salvo que indiques expresamente lo contrario, cualquier contribución que envíes intencionadamente para su inclusión en este proyecto quedará bajo esta doble licencia, sin términos ni condiciones adicionales.

© 2025–2026 LexMount. Los componentes de terceros se enumeran en [NOTICE](../NOTICE).
