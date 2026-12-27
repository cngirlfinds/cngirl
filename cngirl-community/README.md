# CNgirl · Comunidad y solicitudes
Preparado para Cloudflare Workers + D1 (plan Free). No necesita Nitro, un PC encendido ni un servidor tradicional. Esta versión no está desplegada: hace falta crear el servidor de Discord, registrar una aplicación y configurar las credenciales directamente en el servicio de alojamiento.

## Experiencia
- Enlace «Solicita un producto ♡» en la web actual (GitHub Pages), que llevará al formulario alojado en el Worker.
- Inicio de sesión en Discord con OAuth2 usando únicamente el permiso identify. El bot comprueba pertenencia y que el miembro haya completado el acceso al servidor tanto al abrir el formulario como al enviarlo. Si falta, muestra una invitación. El usuario real se obtiene de Discord, sin escribir manualmente su nombre.
- Foto exigida (JPG, PNG o WebP, hasta 8 MB), descripción/enlace opcional, consentimiento de publicación exigido. Tres solicitudes por día como protección básica contra spam. No hay presupuesto ni correo.
- En #productos-solicitados, el bot adjunta la foto y publica un código de solicitud, el usuario y el texto. No activa menciones de usuarios ni roles al publicar texto proporcionado por un usuario.
- La propietaria añade el producto a su web y spreadsheet. Después usa /encontrado solicitud:CODIGO producto:Nombre enlace:https://... (los últimos dos campos son opcionales). Solo administrador o gestor del servidor puede hacerlo. El bot publica en #productos-encontrados y menciona al usuario identificado. No añade los productos al catálogo por sí solo.
- Ambos canales son de solo lectura para @everyone: se crean con permisos específicos para publicar solo el bot y los administradores. Si se añaden roles con permisos personalizados, hay que preservarlos. Los seguidores deben pertenecer a la comunidad; no necesitan registrar otra cuenta adicional.
- Más adelante: /solicitar desde Discord, catálogo de outfits, historial de peticiones. No forman parte de esta primera versión.

## Instalación, acompañada por Vicenta
1. Crear un servidor nuevo «CNgirl ♡» desde Discord. Al principio no publicar la invitación.
2. En https://discord.com/developers/applications crear una aplicación CNgirl Bot. Anotar ID de aplicación y clave pública (no son secretos). Crear bot y guardar su token únicamente en el gestor de secretos de Cloudflare. No publicar el token ni compartirlo por chat.
3. Activar instalación en servidor (scopes bot y applications.commands). Invitar al bot **solo** al servidor CNgirl. Permisos necesarios: View Channels, Send Messages, Embed Links, Attach Files, Read Message History; adicionalmente Manage Channels para la configuración inicial. No necesita Administrator, Message Content Intent ni Presence Intent. Para eliminar el permiso Manage Channels después del setup, editar el rol del bot; verificar canales antes de hacerlo.
4. Crear cuenta gratuita en Cloudflare, crear Worker y D1. No habilitar el plan de pago. Configurar el binding D1 con nombre DB (el setup prepara las tablas automáticamente). Para despliegue desde CLI/Git: rellenar wrangler.toml con ID de D1 y las variables públicas; instalar wrangler con npm install y desplegar con npm run deploy. Alternativamente, usar el panel de Cloudflare: pegar el contenido de src/index.mjs como Worker module, crear binding D1, ejecutar schema.sql en la consola D1, guardar variables y secretos, y desplegar. No se requiere CLI en el portátil de Laia.
5. Variables públicas: DISCORD_CLIENT_ID, DISCORD_PUBLIC_KEY, DISCORD_GUILD_ID y DISCORD_INVITE_URL (invitación al servidor). Secretos: DISCORD_BOT_TOKEN, DISCORD_CLIENT_SECRET (OAuth2), SESSION_SECRET (32 bytes aleatorios o más), SETUP_KEY (aleatoria y fuerte, temporal). Configurar estos secretos en el servicio, no en código, Git, ni conversación. 
6. En el portal de Discord, OAuth2: registrar la URL exacta https://TU-WORKER.workers.dev/callback. En General Information, Interactions Endpoint URL: https://TU-WORKER.workers.dev/interactions. El Worker debe estar desplegado; Discord comprobará la firma de un PING.
7. Abrir https://TU-WORKER.workers.dev/setup y escribir la clave temporal. Crea los canales y registra /encontrado. No crea ni reemplaza canales existentes con el mismo nombre: detiene el proceso para no cambiar permisos de otros canales. Una vez verificados los dos canales, eliminar SETUP_KEY del Worker. Si se reintenta después de un éxito parcial, los canales ya guardados se conservan.
8. Probar con dos cuentas: miembro autorizado (foto válida, descripción vacía, publicación), no miembro (rechazo), usuario normal (no puede publicar en canales ni usar /encontrado), administrador (notificación solo al solicitante), archivos inválidos, repetición. Verificar los mensajes y que la mención avise de verdad. Solo entonces enlazar el formulario desde el index.html de GitHub Pages. Mantener el formulario Tally actual sin enlazar; con verificación estricta no se usa Tally como entrada directa.

## Sugerencia de estructura del servidor
- BIENVENIDA: #bienvenida, #normas, #anuncios (solo lectura).
- SOLICITUDES: #productos-solicitados, #productos-encontrados (solo lectura).
- COMUNIDAD: #general, #qcs, #hauls, #hallazgos, #dudas (miembros pueden escribir).
- INTERNO: #moderacion (solo propietaria/moderadores).
El setup crea las categorías de bienvenida, solicitudes y comunidad; conserva el canal general existente. Moderación queda para una fase posterior.

## Operación y seguridad
El token de acceso OAuth de cada usuario se usa para consultar su identidad y no se conserva; sesión HTTP-only firmada que caduca en una hora. El bot verifica pertenencia al servidor en cada solicitud. La base guarda la identificación de Discord, código, descripción, estado y referencias a los mensajes; la imagen se publica como adjunto de Discord y no se conserva separadamente en D1. Antes de abrirlo al público, incluir un aviso de privacidad y un procedimiento de eliminación de una solicitud y su mensaje. Revisar periódicamente las peticiones y moderar contenido inadecuado. No permitir que las solicitudes contengan datos personales ajenos.
Si Discord responde con un error incierto, el estado se marca needs_review y no se reenvía automáticamente para evitar duplicados. Revisar manualmente el canal y el registro en D1. No usar la funcionalidad hasta verificarla de extremo a extremo.
El plan gratuito tiene límites de CPU, peticiones y almacenamiento. No hay garantía de que el plan gratuito sea suficiente para cualquier volumen; si se alcanza un límite, detener y revisar antes de aprobar cualquier coste.
Pruebas locales: npm test (Node 20+; no necesita instalar dependencias). Simulan Discord y D1, no sustituyen las pruebas reales. 

## Despliegue conectado a GitHub
Rama de producción: `cngirl-community-bot`. Directorio raíz: `/cngirl-community`. Comando de despliegue: `npx wrangler deploy`. Mantener las compilaciones de otras ramas desactivadas. Configurar los secretos de ejecución en el Worker después del primer despliegue, no como variables de compilación.
