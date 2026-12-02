import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.praderaserena.game',
  appName: 'Pradera Serena',
  webDir: 'dist',
  android: {
    backgroundColor: '#1e2d24',
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
