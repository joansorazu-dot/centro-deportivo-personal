# Sincronización cifrada entre dispositivos

La app guarda sus datos localmente cifrados con AES-GCM. Al activar sincronización, solo sube el paquete cifrado. La contraseña local de cifrado no se envía a Firebase. Para abrir la copia en otro dispositivo se necesita la misma contraseña de la app.

## Coste

Usa Firebase Authentication y Cloud Firestore en el plan Spark. No añadas un método de pago ni cambies a Blaze. La cuota gratuita actual de Firestore es suficiente para una cuenta personal; si se rebasa, el acceso se detiene hasta el siguiente ciclo, sin facturación automática. Firebase Auth puede conservar la sesión en cada dispositivo.

## Configuración única

1. En Firebase Console, crea un proyecto nuevo y registra una aplicación web. No hace falta activar Analytics.
2. En **Authentication → Sign-in method**, activa **Correo electrónico/contraseña**.
3. En **Authentication → Settings → Authorized domains**, añade `joansorazu-dot.github.io`.
4. En **Firestore Database**, crea una base de datos en modo producción. Para España, elige una región europea disponible como `europe-west1`.
5. En **Firestore → Rules**, pega el contenido de `firestore.rules` y publícalo.
6. En **Project settings → General → Your apps → Web app**, copia `apiKey`, `authDomain`, `projectId` y `appId` a `firebase-config.js` en la rama `main` del repositorio. Estos valores son configuración pública de Firebase; no pongas contraseñas ni claves privadas en ese archivo.
7. Guarda el cambio y espera a que GitHub Pages actualice la app. En **Perfil → Sincronización**, crea una cuenta con correo y contraseña de Firebase. El inicio de sesión se recuerda en el dispositivo.

## Primer dispositivo y dispositivos nuevos

Al crear una cuenta, si aún no existe copia remota, la app subirá la copia cifrada de ese dispositivo. En el siguiente dispositivo, desbloquea la app con la misma contraseña de cifrado y conéctate a la misma cuenta. Si detecta una copia local distinta y una copia de nube, te deja elegir cuál conservar; no sobrescribe cambios silenciosamente.

Los cambios se sincronizan automáticamente mientras haya conexión. Si no hay red, se guardan localmente y la app vuelve a intentar después. La copia de seguridad cifrada existente sigue disponible como respaldo independiente.

## Importante

- Si olvidas la contraseña local de cifrado, Firebase no puede recuperar ni descifrar la copia.
- Mantén exportada una copia cifrada independiente.
- No publiques nunca la contraseña de Firebase, una clave privada ni credenciales de administrador.
