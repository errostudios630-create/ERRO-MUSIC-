// Configuração oficial Capacitor para ERRO MUSIC — ERROSTUDIOS
// Rode `npx cap add android && npx cap sync android` conforme BUILD_ANDROID.md
const config = {
  appId: 'com.errostudios.erotiles',
  appName: 'ERRO MUSIC',
  webDir: 'dist',
  backgroundColor: '#071230',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#071230',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#071230',
    },
  },
};

export default config;
