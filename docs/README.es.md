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

# Crea en equipo con el agente de IA que prefieras

Cada persona puede elegir Codex, Claude Code, Google Antigravity o cualquier otro agente. Reúne las páginas web, los informes y los documentos de tu equipo en **un mismo espacio de trabajo en tu servidor**.

Si una compañera señala una cifra incorrecta en un gráfico, puedes pedirle a otro agente que la corrija. **El enlace sigue siendo el mismo y se conservan los comentarios y el historial de versiones.**

Sube los archivos directamente o autoriza a un agente a publicarlos mediante la CLI o MCP.

**[Probar en línea](https://yours.page)** · [Ejecutar en local](#ejecutar-en-local) · [Revisión](#revisar-una-versión-y-publicar-la-siguiente) · [Conectar un agente](#conectar-un-agente) · [Formatos](#qué-puedes-publicar) · [Desplegar para un equipo](#desplegar-para-un-equipo) · [Hoja de ruta](#novedades-y-próximos-pasos)

## ¿Por qué elegir artifact-site?

| Tus preguntas | artifact-site | [Claude Artifacts](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) | [ChatGPT Sites](https://learn.chatgpt.com/docs/sites) | PDF / ZIP | Alojamiento estático |
| --- | --- | --- | --- | --- | --- |
| ¿Qué agente puedo usar? | **Cualquier agente** mediante archivos, CLI o MCP | Claude o Claude Code | ChatGPT o Codex | Herramientas con exportación | Generadores de sitios estáticos |
| ¿Quién puede continuar? | **Cualquier agente que autorices** puede corregir en la misma URL | Otra [sesión de Claude Code](https://code.claude.com/docs/en/artifacts) | [Editor invitado](https://learn.chatgpt.com/docs/sites/publishing-and-sharing) | Quien tenga una copia | Quien pueda desplegar |
| ¿Cómo lo reviso? | **Marco texto, imágenes o zonas del PDF** | [Comento la creación](https://support.claude.com/en/articles/9547008-share-artifacts) | Pruebo una vista previa privada | Anoto una copia | Envío la URL y mis notas |
| ¿Qué versión se abre? | **La última o una fija** según el enlace | Última publicación de Claude Code | [Versión desplegada](https://learn.chatgpt.com/docs/sites/managing-a-site) | Copia recibida | Versión en línea |
| ¿Quién lo aloja? | **Tú**, en local o en almacenamiento compatible con S3 | Anthropic | OpenAI | Cada destinatario | Tu proveedor |

<p align="center"><img src="assets/review.gif" alt="Mia selecciona 42 y escribe en el panel lateral. El mismo enlace abre la v2 con 43 inscripciones. El hilo original de la v1 indica qué versión corrigió el total." width="880"></p>

<p align="center"><em>De 42 a 43 inscripciones. El mismo enlace abre la corrección. <a href="assets/review-thread.png">Ver el comentario de la v1</a>.</em></p>

Para probarlo sin Docker, descarga el [informe de ejemplo](examples/trail-club.html) con datos ficticios y súbelo a [yours.page](https://yours.page).

## Ejecutar en local

Necesitas Git, Make, Bash, Docker 24+ y Docker Compose 2.24+. En Windows, usa WSL2 con la integración de Docker Desktop. Docker ejecuta la aplicación y PostgreSQL.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

1. **Publica sin iniciar sesión.** Abre [**http://127.0.0.1:4300**](http://127.0.0.1:4300), sube [`docs/examples/trail-club.html`](examples/trail-club.html) desde el repositorio clonado y guarda el enlace al informe.
2. **Corrige la cifra.** En una copia del HTML, cambia el 18 por 19 tanto en la barra de septiembre (`--n: 18`) como en su etiqueta (`<span>18</span>`). Cambia el total junto a `id="count"` de 42 a 43.
3. **Comprueba ambas versiones.** En el mismo navegador, abre el informe y sube la copia desde **⋯ → Upload new version**. Recarga el enlace original para ver **43**. Elige **v1** en el menú de versiones para volver a ver **42**.

La configuración de ejemplo solo escucha en tu equipo. Quien pueda acceder al servicio puede subir archivos. El contenido nuevo es privado por defecto. `make down` detiene los servicios y conserva los datos. [Navegadores](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

## Revisar una versión y publicar la siguiente

**Para comentar, [configura el inicio de sesión](../SELFHOST.md#sign-in).** Inicia sesión, sube el informe original y concede permiso para comentar a otra persona. Pídele que inicie sesión, seleccione **42**, pulse **Add comment** y escriba «En septiembre hubo 19 inscripciones. ¿Actualizamos el total a 43?». Deja la v1 para que la revise el agente.

Los [comentarios](COMMENTS.md) conservan su posición en el texto, la imagen o la región del PDF de la versión original. Un enlace de comentarios por sí solo no permite editar ni exportar el código fuente.

**Comparte sin aparecer en el listado público.** Si cualquiera con el enlace puede leer el informe, elige **Sharing → Anyone** y deja **List in Discover** desactivado. Un enlace reenviado también funciona. Mantén privados los informes confidenciales.

<p align="center"><img src="assets/demo.gif" alt="El lector no puede abrir el informe privado. El autor permite el acceso por enlace y deja desactivada la aparición en el directorio público." width="880"></p>

| Objetivo | Qué hacer |
| --- | --- |
| Abrir siempre la última versión | Envía el enlace principal `/s/SLUG` a quien tenga acceso. |
| Revisar exactamente el borrador enviado | Crea un enlace independiente de comentarios fijado a esa versión. Cada enlace independiente tiene su propia conversación. Revócalo por separado, incluso si vuelves a hacer privado el enlace principal. |
| Consultar la versión aprobada mientras continúa el trabajo | Marca la [versión oficial](OFFICIAL-VERSIONS.md). Se mantienen la versión más reciente, los enlaces fijos y los permisos. |
| Deshacer una actualización | Restaura una versión desde el historial. El contenido anterior pasa a ser la nueva versión actual. |

## Conectar un agente

Puedes subir archivos sin configurar un agente. Para que el agente publique y actualice el informe, elige MCP o la CLI. Usa una dirección accesible desde el agente. Un agente remoto no puede acceder a tu equipo en `127.0.0.1`.

Elige **Copy prompt for agent** en la [página de inicio](assets/home.png). Consulta `/for-agents` para la configuración. Tu agente puede leer `/for-agents.md` o utilizar la [habilidad para agentes](AGENT-SKILLS.md).

### Corregir un informe por MCP

Sustituye el dominio de `https://reports.example.org/mcp` por el tuyo y conecta con OAuth o un token personal. [Vistas previas integradas](MCP.md#inline-previews) · [Conexión local por stdio](MCP.md#local-mcp-stdio)

Permite al agente leer la conversación y el código fuente, y editar el informe. Envíale el enlace principal y esta petición.

> Lee el comentario de septiembre. Si alguien ha actualizado el informe desde la revisión, detente y muéstrame los cambios. En caso contrario, corrige el gráfico y el total, publica en la misma URL y vincula la nueva versión al comentario. Deja el hilo abierto para que lo revisen.

La herramienta MCP `artifact_site_comment_result` vincula la v2 al hilo de la v1 sin responder ni cerrar la conversación.

### Publicar desde la CLI

Necesitas Node 24+ y un servidor con inicio de sesión OIDC. Sustituye la dirección del servidor y ejecuta los comandos desde la raíz del repositorio. Omite `publish` si ya subiste el informe.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish docs/examples/trail-club.html
```

La CLI y MCP publican en privado por defecto. Comprueba **Sharing** antes de enviar el enlace.

<details>
<summary>Aplicar los comentarios desde la CLI sin sobrescribir una versión más reciente</summary>

Cuando recibas un comentario, ejecuta los comandos uno a uno. Sustituye `SLUG` por el identificador de `/s/SLUG` y `THREAD` por un `threadId` de la lista de hilos abiertos de la versión actual. Si administras el informe, añade `--aggregate --all-versions` antes de `--` para incluir enlaces fijos y versiones anteriores.

```bash
artifact-site --json comments list --status open -- SLUG
artifact-site --json comments context -- SLUG THREAD
artifact-site --json export --out source.zip -- SLUG
unzip source.zip -d revised
```

Compara el valor `scope.versionId` del hilo con el valor `versionId` de la exportación. Si coinciden, edita `revised/index.html` y sustituye `BASELINE` por ese identificador.

```bash
artifact-site update --expected-version BASELINE -- SLUG revised/index.html
```

Si alguien publicó otra versión mientras trabajabas, vuelve a exportar y combina los cambios. Comprueba el resultado en el enlace original.

</details>

<p align="center"><img src="assets/agent.gif" alt="Ejemplo de CLI con identificadores ficticios y salida abreviada. Lee el comentario, exporta el código, comprueba la versión al actualizar y vincula la revisión al hilo mediante MCP." width="820"></p>

[Referencia de la CLI](../cli/README.md) · [Herramientas MCP](MCP.md)

## Qué puedes publicar

Genera los archivos estáticos antes de subir el proyecto web. El servidor no compila el proyecto ni ejecuta su backend. La vista previa usa un iframe aislado sin acceso a tu sesión. Las API externas requieren una lista de permitidos. [Límites de ejecución](../src/content/publish-skill.md)

| Contenido | Qué se abre |
| --- | --- |
| Un archivo HTML | Una página en un entorno aislado. Edita el texto directamente en la página o modifica el código fuente y guarda una nueva versión. |
| Una carpeta como `dist/` o un archivo ZIP, RAR, 7z, TAR, TAR.GZ o TGZ | Si hay un `index.html` o `index.htm` en la raíz, se abre como página de inicio. Si no, aparece el directorio, también disponible en **View files**. |
| PDF | Un lector con navegación por páginas y modo de presentación. La búsqueda y la extracción requieren una capa de texto. No se aplica OCR automáticamente a los documentos escaneados. |
| Word o PowerPoint | Puedes descargar el original. Activa Gotenberg para obtener una vista previa integrada en PDF. |

Las carpetas y los archivos comprimidos se reemplazan en su totalidad. El [límite predeterminado](../SELFHOST.md#file-packages-and-the-archive-reader) es de 100 MiB después de la compresión. Para descargar el archivo original del paquete o exportar las fuentes en ZIP necesitas permiso de exportación.

<p align="center"><img src="assets/pdf-review.png" alt="Una persona marca la barra de mayo en el PDF y pregunta si el nuevo servicio exprés empezó ese mes." width="880"></p>

**Tu biblioteca y Explore.** Solo tres de los cinco ejemplos aparecen en el listado público. El PDF privado y el informe accesible por enlace se quedan en la biblioteca.

<p align="center"><img src="assets/library.gif" alt="Filtra el PDF privado, cambia de lista a cuadrícula y abre Explore para ver las tres páginas del catálogo." width="880"></p>

Busca por título en ambas vistas. En tu biblioteca puedes organizar el contenido en carpetas y cambiar permisos en bloque. Usa la API, la CLI o MCP para buscar texto indexado al que tengas acceso.

## Desplegar para un equipo

1. Configura HTTPS y define `ARTIFACT_PUBLIC_URL` en [`.env`](../.env.example). Antes de abrir el acceso, usa `ARTIFACT_CREATE_POLICY=login` con OIDC para cuentas personales o `token` para automatizaciones. Comprueba la configuración con `make doctor`.
2. Empieza con [un solo servidor](../SELFHOST.md), PostgreSQL y archivos locales. Configura `ARTIFACT_WITH_GOTENBERG=on` para las vistas previas de Office. Establece cuotas y verifica las copias de seguridad antes de abrir el servicio.
3. Para [varias réplicas](../DEPLOY.md), usa PostgreSQL externo y almacenamiento compartido compatible con S3. En AWS, consulta la [guía de S3 y RDS con IAM](../SELFHOST.md#run-on-aws-with-iam-identities).

[Control de acceso](RBAC.md) · [Arquitectura](../ARCHITECTURE.md) · [Seguridad y comunicación de problemas](../SECURITY.md)

## Novedades y próximos pasos

Esta guía sigue `main`. Ya puedes buscar versiones por número y responder desde la tarjeta de la conversación. Consulta el [registro de cambios](../CHANGELOG.md) de tu versión.

La comparación de versiones en paralelo y la búsqueda en el texto de varios informes desde el navegador son propuestas de la [hoja de ruta](../ROADMAP.md).

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#licencia"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="Licencia: Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Hoja de ruta"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

## Contribuir

Empieza por la [guía de desarrollo y pruebas](../CONTRIBUTING.md). Puedes [informar de un error](https://github.com/lexmount/artifact-site/issues) o [comentar un caso de uso](https://github.com/lexmount/artifact-site/discussions).

## Licencia

Con licencia, a tu elección,

- Apache License, versión 2.0 ([LICENSE-APACHE](../LICENSE-APACHE))
- Licencia MIT ([LICENSE-MIT](../LICENSE-MIT))

Salvo que indiques expresamente lo contrario, cualquier contribución que envíes intencionadamente para su inclusión en este proyecto quedará bajo esta doble licencia, sin términos ni condiciones adicionales.

© 2025–2026 LexMount. Los componentes de terceros se enumeran en [NOTICE](../NOTICE).
