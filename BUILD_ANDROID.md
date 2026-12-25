# BUILD_ANDROID — ERRO MUSIC (ERROSTUDIOS)

Criador: **Gabriel Vianna de Assis (ERROHARKER)**  
Pacote Android: **`com.errostudios.erotiles`**  
Nome exibido: **`ERRO MUSIC`**

> **Importante:** Este ambiente web não possui Android SDK/Gradle instalado para compilar o arquivo `.apk` ou `.aab` diretamente aqui. O projeto já está **100% preparado com Capacitor** e inclui um workflow automático do **GitHub Actions** (`.github/workflows/android-build.yml`) para gerar seu **APK** e **AAB** na nuvem sem precisar instalar o Android Studio.

---

## Opção 1 (Mais rápida): Gerar APK e AAB na nuvem via GitHub

1. Exporte este projeto para um repositório no seu **GitHub**.
2. No GitHub, abra a aba **Actions**.
3. O workflow **`Build Android APK & AAB (ERRO MUSIC)`** será executado automaticamente (ou clique em **Run workflow**).
4. Ao terminar, baixe os artefatos prontos:
   - **`ERRO-MUSIC-debug-apk`** (`app-debug.apk` — para instalar e testar direto no celular Android)
   - **`ERRO-MUSIC-release-aab`** (`app-release.aab` — formato exigido pela **Google Play Store**)

### Para gerar o AAB já assinado para a Google Play Store:
No repositório GitHub, vá em **Settings > Secrets and variables > Actions** e adicione:
- `KEYSTORE_BASE64`: sua keystore `.jks` convertida em base64 (`base64 -w 0 erromusic-release.jks`)
- `KEYSTORE_PASSWORD`: senha da keystore
- `KEY_ALIAS`: alias da chave
- `KEY_PASSWORD`: senha da chave

Com esses 4 secrets configurados, o workflow assina automaticamente o `.aab` pronto para upload no **Google Play Console**.

---

## Opção 2: Gerar localmente com Android Studio

### Pré-requisitos
- Node.js 20+
- Android Studio (Ladybug ou mais recente) + Android SDK 35
- JDK 21 (Capacitor 7)

### Passo a passo
```bash
npm install --legacy-peer-deps
npm run build

npm install --no-save --legacy-peer-deps \
  @capacitor/core@^7.0.0 @capacitor/cli@^7.0.0 @capacitor/android@^7.0.0 \
  @capacitor/app@^7.0.0 @capacitor/haptics@^7.0.0 \
  @capacitor/screen-orientation@^7.0.0 @capacitor/status-bar@^7.0.0 \
  @capacitor/splash-screen@^7.0.0 @capacitor-community/keep-awake

# Preserve os arquivos nativos customizados antes de rodar cap add android
mkdir -p /tmp/erromusic-backup
cp android/app/src/main/AndroidManifest.xml /tmp/erromusic-backup/
cp android/app/src/main/java/com/errostudios/erotiles/MainActivity.java /tmp/erromusic-backup/

rm -rf android
npx cap add android

cp /tmp/erromusic-backup/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
mkdir -p android/app/src/main/java/com/errostudios/erotiles
cp /tmp/erromusic-backup/MainActivity.java android/app/src/main/java/com/errostudios/erotiles/MainActivity.java

npx cap sync android
npx cap open android
```

No Android Studio:
- **APK de teste:** **Build > Build Bundle(s) / APK(s) > Build APK(s)**
- **AAB assinado (Play Store):** **Build > Generate Signed Bundle / APK > Android App Bundle**

---

## Conteúdo incluído no pacote
- **11 faixas reais** em `public/assets/aistudio/` (~29 MB total, bem abaixo do limite de 150 MB da Google Play Store):
  - 10 faixas MP3 (`Falling Petals`, `Shadow Dance`, `Follow The Signs`, `How Much`, `Adagio Strings`, `Clear My Mind`, `Machine Revolution`, `Flawless Facade`, `Neon Awake`, `Breaking Free`)
  - 1 faixa M4A Brasil (`Acabou (Speed Up)` — Forró Boys)
- **Ícones oficiais** em `public/assets/aistudio/`:
  - `launcher_192_2be43c5e.png`
  - `adaptive_background_ded13a38.png`
  - `adaptive_foreground_7542bc95.png`
- **Configuração nativa já incluída:**
  - `capacitor.config.ts` (`com.errostudios.erotiles`, `ERRO MUSIC`, HTTPS local)
  - `android/app/src/main/AndroidManifest.xml` (`screenOrientation="fullUser"`, aceleração de hardware e `configChanges` sem reiniciar)
  - `android/app/src/main/java/com/errostudios/erotiles/MainActivity.java` (edge-to-edge imersivo)

## Google Play Billing (Compras reais na Play Store)
O projeto possui **`STRICT_GOOGLE_PLAY_BILLING = true`** em `src/services/billingService.ts`.
Nenhuma compra de `ER Premium` ou `Passe Premium` é liberada sem recibo oficial `PURCHASED`.
- Integre um plugin nativo de Google Play Billing v6/v7 (`GooglePlayBilling`) expondo `purchase({ sku })` e `restore()`.
- Valide sempre `purchaseToken` e `orderId` no backend (`Google Play Developer API`) antes de creditar no servidor.
- SKUs oficiais cadastrados:
  - `com.errostudios.erotiles.pass_premium`
  - `com.errostudios.erotiles.erp_100`
  - `com.errostudios.erotiles.erp_250`
  - `com.errostudios.erotiles.erp_500`
  - `com.errostudios.erotiles.erp_1000`
