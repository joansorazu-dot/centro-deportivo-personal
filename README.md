# Mi Centro Deportivo

Aplicación personal, estática y adaptable a móvil. No requiere servidor, cuenta de Google ni base de datos. Los datos se guardan cifrados en el almacenamiento local del navegador.

## Publicación gratuita

La carpeta contiene una página `index.html` lista para GitHub Pages. En una cuenta GitHub Free, Pages necesita un repositorio público. La página y el código publicado serán visibles para cualquiera que tenga la dirección. No incluyas copias JSON, contraseñas ni datos personales en este repositorio.

Para habilitar Pages: en el repositorio, abre **Settings → Pages** y selecciona **GitHub Actions** como origen. El flujo de `.github/workflows/pages.yml` publicará el contenido de esta carpeta.

## Datos y privacidad

- La primera vez se crea una contraseña de 8 caracteres o más.
- Los datos del perfil, sesiones, carreras y marcas se cifran en el navegador con AES-GCM y PBKDF2.
- Cada navegador y dispositivo guarda sus propios datos. No hay sincronización automática.
- Usa **Copia de seguridad** para descargar un JSON cifrado; usa **Importar copia** para llevarlo a otro dispositivo. Necesitarás la contraseña para abrirla.
- El archivo de copia contiene tus datos cifrados: guárdalo en un lugar privado y no lo subas al repositorio.

## Uso local

Abre `index.html` en un navegador moderno con conexión segura para usar las funciones de cifrado. Para el móvil, abre la dirección de GitHub Pages.

## Instalar como aplicación en el móvil

La página funciona como PWA en GitHub Pages y puede abrirse sin la barra de dirección desde el icono de inicio.

- **iPhone/iPad:** abre la página en Safari, toca Compartir y elige **Añadir a pantalla de inicio**.
- **Android:** abre la página en Chrome, toca el menú ⋮ y elige **Instalar aplicación** o **Añadir a pantalla de inicio**.
- La primera apertura necesita conexión para descargar la aplicación. Después, el service worker conserva la página y los iconos para poder abrirla sin conexión; las actualizaciones se descargan al volver a conectarse.

