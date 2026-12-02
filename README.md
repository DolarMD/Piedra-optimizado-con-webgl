# Pradera Serena

Juego 2D top-down pixel art de supervivencia construido con React, TypeScript, Canvas 2D y Capacitor para Android.

## Compilar APK automáticamente en GitHub Actions

1. Sube este proyecto a un repositorio de GitHub (`main` o `master`):
   ```bash
   git init
   git add .
   git commit -m "Preparar Pradera Serena para APK Android"
   git branch -M main
   git remote add origin https://github.com/<tu-usuario>/<tu-repo>.git
   git push -u origin main
   ```
2. Entra a la pestaña **Actions** en GitHub.
3. El workflow **Build Android APK** se ejecutará automáticamente en cada `push` (o manualmente con **Run workflow**).
4. Al finalizar, descarga el artefacto **`pradera-serena-apk`** con `app-debug.apk` listo para instalar en Android (pantalla horizontal nativa `sensorLandscape` y modo inmersivo).

### Firma opcional de Release APK
Si deseas generar también un APK de release firmado, agrega estos **Repository Secrets** en GitHub (`Settings -> Secrets and variables -> Actions`):
- `KEYSTORE_BASE64`
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

## Comandos locales

- `npm run dev` — Servidor de desarrollo web
- `npm run lint` — Verificación TypeScript
- `npm test` — Pruebas unitarias de simulación
- `npm run build` — Compilación de producción web
- `npm run cap:sync` — Compila la web y sincroniza `android/`
- `npm run android:apk` — Genera el APK debug localmente (requiere Android SDK y Java 21)
