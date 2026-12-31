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

<p align="center">
  <a href="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml"><img src="https://github.com/lexmount/artifact-site/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="#licencia"><img src="https://img.shields.io/badge/license-Apache--2.0%20OR%20MIT-blue.svg" alt="Licencia: Apache-2.0 OR MIT"></a>
  <a href="../.nvmrc"><img src="https://img.shields.io/badge/node-%E2%89%A5%2024-brightgreen.svg" alt="Node 24"></a>
  <a href="../ROADMAP.md"><img src="https://img.shields.io/badge/roadmap-what's%20next-8a5a2b.svg" alt="Hoja de ruta"></a>
  <a href="https://www.npmjs.com/package/@artifact-site/cli"><img src="https://img.shields.io/npm/v/@artifact-site/cli" alt="npm"></a>
  <a href="https://github.com/lexmount/artifact-site/releases/latest"><img src="https://img.shields.io/github/v/release/lexmount/artifact-site" alt="GitHub Release"></a>
</p>

# Un solo enlace del borrador a la versión final

Con **artifact-site** compartes en tu servidor páginas y documentos creados por ti o por tus agentes de IA. Si detectas un error en un gráfico, selecciona la cifra y coméntala. Un agente puede leer la conversación en su contexto y publicar la corrección en la misma dirección.

[Probar la versión en la nube](https://yours.lexmount.com/artifact-site) · [Ejecutar en local](#ejecutar-en-local) · [Conectar un agente](#conectar-un-agente) · [Desplegar para un equipo](#desplegar-para-un-equipo) · [Hoja de ruta](#novedades-y-próximos-pasos)

<p align="center"><img src="assets/review.gif" alt="Una persona comenta la cifra 42. Un agente la corrige a 43 y el menú conserva ambas versiones." width="900"></p>

<p align="center"><em>Al club de senderismo le faltaba una inscripción. El total pasa de 42 a 43 y el comentario permanece en la primera versión.</em></p>

## ¿Qué forma de compartir te conviene?

| Medio | Uso ideal | Si cambia una cifra |
| --- | --- | --- |
| **artifact-site** | Revisión en equipo | Marca la cifra, coméntala y corrige el informe en la misma URL. Un enlace fijo conserva el original. |
| PDF o ZIP | Envío de una copia | Cita la cifra en la respuesta, guarda el archivo original y envía una copia corregida. |
| Sitio estático | Publicar un sitio | Envía la URL y una captura, y vuelve a desplegar el sitio. Guarda la versión anterior para comparar. |

## Ejecutar en local

Necesitas Git, Make, Bash, Docker 24 o posterior y Docker Compose 2.24 o posterior. En Windows, ejecuta los comandos en WSL2 con la integración de Docker Desktop. Estos pasos clonan el repositorio, crean una imagen que incluye Node e inician una base de datos PostgreSQL local.

```bash
git clone https://github.com/lexmount/artifact-site.git
cd artifact-site
cp .env.example .env
make build up
```

Abre **[http://127.0.0.1:4300](http://127.0.0.1:4300)**. Arrastra el [informe del club de senderismo](examples/trail-club.html) desde el repositorio clonado y confirma la subida. Es un único archivo HTML con datos ficticios.

Como en la demo, selecciona **42** y deja un comentario. En el HTML, cambia de 18 a 19 el número y el valor de la barra de septiembre, y de 42 a 43 el total. Sube una versión nueva al mismo sitio. Vuelve a abrir el enlace original y busca la v1 en el menú de versiones.

<p align="center"><img src="assets/demo.gif" alt="Subida privada, selección de Anyone y copia del enlace sin incluir el sitio en el catálogo público" width="820"></p>

Con la configuración de ejemplo solo se puede acceder desde este equipo. Cualquiera que tenga acceso al servicio puede publicar y los sitios nuevos son privados de forma predeterminada. Configura los permisos antes de invitar a otras personas. `make down` detiene los servicios y conserva los datos. [Navegadores compatibles](../CONTRIBUTING.md#browser-support) · Chrome 133+ / Safari 17.4+

Las subidas anónimas a la nube caducan al cabo de unos días. Inicia sesión antes de subir el contenido para conservarlo.

## Qué puedes publicar

| Contenido | Qué se abre |
| --- | --- |
| Un archivo HTML | Una página en un entorno aislado. Edita el texto directamente en la página o modifica el código fuente y guarda una nueva versión. |
| Una carpeta como `dist/` o un archivo ZIP, RAR, 7z, TAR, TAR.GZ o TGZ | Se abre automáticamente `index.html` o `index.htm` en la raíz, incluso cuando una única carpeta contiene todo el paquete. Si no hay página de inicio, se muestra la lista de archivos. Desde la página de inicio puedes volver a la lista mediante **View files**. |
| PDF | Un lector con navegación por páginas y modo de presentación. La búsqueda y la extracción requieren una capa de texto. No se aplica OCR automáticamente a los documentos escaneados. |
| Word o PowerPoint | Puedes descargar el original. Activa Gotenberg para obtener una vista previa integrada en PDF. |

Genera los archivos estáticos de tus proyectos web antes de subirlos. El servidor no compila proyectos ni ejecuta el backend de las aplicaciones. Las vistas previas se abren en un iframe aislado de la sesión de la plataforma. Las API externas deben figurar en una lista de destinos permitidos. Consulta los [límites de ejecución](../src/content/publish-skill.md).

Las carpetas y los archivos comprimidos se reemplazan en su totalidad. El [límite predeterminado](../SELFHOST.md#file-packages-and-the-archive-reader) es de 100 MiB después de la compresión. Para descargar el archivo original del paquete o exportar las fuentes en ZIP necesitas permiso de exportación.

## Revisar una versión y publicar la siguiente

Si las cifras de un informe trimestral aún cambian, elige el enlace en función de la versión que deba ver cada persona.

| Objetivo | Qué hacer |
| --- | --- |
| Abrir siempre la versión más reciente | Comparte el enlace principal `/s/SLUG`. En **Sharing**, elige **Anyone** para permitir el acceso mediante enlace (`unlisted`). Activa **List in Discover** para añadir el sitio al catálogo público (`public`). |
| Revisar exactamente el borrador enviado | Crea un enlace independiente de comentarios fijado a esa versión. Cada enlace independiente tiene su propia conversación. Revócalo por separado, incluso si vuelves a hacer privado el enlace principal. |
| Consultar la versión aprobada mientras continúa el trabajo | Marca la [versión oficial](OFFICIAL-VERSIONS.md). Se mantienen la versión más reciente, los enlaces fijos y los permisos. |
| Deshacer una actualización | Restaura una versión desde el historial. El contenido anterior pasa a ser la nueva versión actual. |

Quienes tengan permiso para comentar pueden seleccionar texto, señalar un punto de una imagen o marcar una zona de una página PDF. Las respuestas, las menciones y las notificaciones en la bandeja de entrada permiten seguir la conversación. Los [comentarios](COMMENTS.md) conservan su versión y su ubicación originales.

Organiza tu trabajo en carpetas y recupéralo con la búsqueda de texto completo. Los resultados respetan los permisos de acceso. Un enlace para comentar por sí solo no concede acceso a las fuentes ni permiso para editar.

## Conectar un agente

Usa una dirección de servidor a la que el agente pueda acceder. Un agente remoto no puede llegar a tu equipo mediante `127.0.0.1`.

- **Guía o habilidad** — Abre `/for-agents` en tu servidor para ver las instrucciones. El agente puede leer `/for-agents.md` directamente o instalar la [habilidad para agentes](AGENT-SKILLS.md).
- **MCP** — Sustituye el nombre del servidor en `https://reports.example.org/mcp`. Los clientes remotos pueden usar OAuth o un token personal. Los clientes compatibles muestran [vistas previas integradas](MCP.md#inline-previews) si se activa la opción. La CLI ofrece también un [puente local mediante stdio](MCP.md#local-mcp-stdio).
- **CLI** — El ejemplo requiere Node 24 o posterior y la dirección de un servidor con inicio de sesión por OIDC.

Una vez conectado, envía al agente el enlace de tu ejemplo junto con este mensaje.

> Lee el comentario sobre las inscripciones de septiembre en este informe. Comprueba la cifra, corrige la barra y el total y publica en el mismo enlace. Si alguien ha subido una versión nueva mientras tanto, detente y muéstrame qué ha cambiado.

El ejemplo usa la carpeta `dist/` de un proyecto ya compilado. Para una sola página, indica la ruta del archivo HTML.

```bash
npm install -g @artifact-site/cli
artifact-site login --base https://reports.example.org
artifact-site publish dist/ --title "Trail Club · Q3"
```

La CLI y MCP publican en privado por defecto. Para que cualquier persona con el enlace principal pueda ver el sitio, usa `artifact-site visibility SLUG unlisted` o establece la visibilidad en `unlisted` con `artifact_site_set_visibility`.

<p align="center"><img src="assets/agent.gif" alt="La CLI publica una carpeta en privado y después habilita el acceso con el enlace principal." width="800"></p>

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

Si alguien publicó mientras trabajabas, recupera la versión más reciente y combina los cambios. Abre el enlace principal para verificar el resultado. [Referencia de la CLI](../cli/README.md) · [Herramientas MCP](MCP.md)

## Desplegar para un equipo

1. Define `ARTIFACT_PUBLIC_URL` y la política de publicación en [`.env`](../.env.example) y configura HTTPS. Elige `login` con OIDC para las cuentas o `token` para la automatización. Comprueba la configuración con `make doctor`.
2. Empieza con [un solo servidor](../SELFHOST.md), PostgreSQL y archivos locales. Configura `ARTIFACT_WITH_GOTENBERG=on` para las vistas previas de Office. Establece cuotas y verifica las copias de seguridad antes de abrir el servicio.
3. Para [varias réplicas](../DEPLOY.md), usa PostgreSQL externo y almacenamiento compartido compatible con S3. En AWS, consulta la [guía de S3 y RDS con IAM](../SELFHOST.md#run-on-aws-with-iam-identities).

[Control de acceso](RBAC.md) · [Arquitectura](../ARCHITECTURE.md) · [Seguridad y comunicación de problemas](../SECURITY.md)

## Novedades y próximos pasos

Esta guía sigue la rama `main`. Compara las versiones del servidor y de la CLI que tienes instaladas con el [registro de cambios](../CHANGELOG.md). Las novedades incluyen la apertura automática de la página de inicio de una carpeta, vistas previas opcionales en MCP Apps y compatibilidad con AWS IAM. También se han mejorado la lectura de PDF en WebViews antiguas, las subidas en pantallas estrechas y la ubicación de los comentarios al volver a una pestaña.

La [hoja de ruta](../ROADMAP.md) recoge propuestas para subir archivos grandes y revisar varias versiones, incluida la comparación en paralelo. Estas propuestas aún no tienen fecha de publicación.

## Contribuir

Empieza por la [guía de desarrollo y pruebas](../CONTRIBUTING.md). Puedes [informar de un error](https://github.com/lexmount/artifact-site/issues) o [comentar un caso de uso](https://github.com/lexmount/artifact-site/discussions).

## Licencia

Con licencia, a tu elección,

- Apache License, versión 2.0 ([LICENSE-APACHE](../LICENSE-APACHE))
- Licencia MIT ([LICENSE-MIT](../LICENSE-MIT))

Salvo que indiques expresamente lo contrario, cualquier contribución que envíes intencionadamente para su inclusión en este proyecto quedará bajo esta doble licencia, sin términos ni condiciones adicionales.

© 2025–2026 LexMount. Los componentes de terceros se enumeran en [NOTICE](../NOTICE).
