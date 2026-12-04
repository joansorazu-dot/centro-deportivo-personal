# Sincronización cifrada entre ordenador y móvil

La sincronización ya está configurada en Firebase y conectada con la app de GitHub Pages.

## Estado actual

- Proyecto de Firebase: `centro-deportivo-joan`.
- Autenticación por correo y contraseña habilitada.
- Dominio autorizado: `joansorazu-dot.github.io`.
- Cloud Firestore creado en Madrid (`europe-southwest1`), en modo privado.
- Reglas publicadas: cada cuenta solo puede leer y actualizar su propia copia; no puede borrar copias desde la app.
- La web publicada carga la configuración pública de Firebase desde `firebase-config.js`.
- Gemini, Google Analytics, facturación y copias programadas de pago no se han activado.
- Aún no se ha creado una cuenta de sincronización ni subido una copia. Tus datos locales siguen en el navegador hasta que actives la sincronización.

## Activarla por primera vez

1. Abre [Mi centro deportivo](https://joansorazu-dot.github.io/centro-deportivo-personal/) y desbloquéala con tu contraseña actual.
2. Entra en **Perfil → Sincronización**.
3. Pulsa **Crear cuenta** y registra un correo y una contraseña para Firebase.
4. La app subirá una copia cifrada de sus datos locales. Si Firebase ya tiene una copia, la app te pedirá que elijas cuál conservar antes de resolver el conflicto.

La contraseña de la cuenta Firebase y la contraseña de cifrado de la app son dos cosas distintas. Para sincronizar, inicia sesión con la misma cuenta Firebase en ambos dispositivos y desbloquea la app con la misma contraseña de cifrado.

## En el móvil

Abre la misma dirección desde Safari en iPhone o Chrome en Android. Puedes añadirla a la pantalla de inicio si quieres. Inicia sesión con la cuenta Firebase que creaste y usa la contraseña de cifrado habitual. Los cambios se sincronizan automáticamente cuando hay conexión; sin red, la app conserva los cambios localmente y lo intenta más tarde.

## Privacidad y recuperación

La app cifra el contenido en el dispositivo con AES-GCM antes de enviarlo. Firebase recibe solo ese paquete cifrado, nunca la contraseña de cifrado ni los datos legibles. Las reglas limitan cada copia al usuario autenticado que le corresponde, aceptan únicamente el paquete y su fecha, limitan el tamaño y bloquean el borrado.

Si una copia local y otra remota difieren, la app muestra opciones para resolverlo y conserva una copia local de recuperación antes de aplicar datos remotos. Mantén también una exportación cifrada independiente. Si olvidas la contraseña de cifrado, Firebase no puede recuperar ni descifrar tus datos.

## Coste

El proyecto está en el plan gratuito Spark y no tiene método de pago configurado. No cambies al plan Blaze. Firebase aplica límites gratuitos al uso; la sincronización personal está pensada para mantenerse dentro de ellos.
## Sincronización de las flashcards de inglés

La web de inglés usa el mismo proyecto Firebase, la misma cuenta de correo y contraseña de sincronización, y una colección privada independiente (`flashcardProgressV1`). En la sección **Sincronizar progreso** de la web de inglés, conecta esa cuenta y usa la misma contraseña de cifrado. El progreso se cifra en el navegador antes de guardarse. Si el primer dispositivo tiene una copia distinta de la nube, la página te deja elegir cuál conservar.
