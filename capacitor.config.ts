import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'top.shiaupa.konla',
  appName: 'Konla',
  webDir: 'dist',
  backgroundColor: '#F8F7F2',
  android: {
    adjustMarginsForEdgeToEdge: 'auto',
    backgroundColor: '#F8F7F2',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 600,
      backgroundColor: '#F8F7F2',
      showSpinner: false,
    },
    CapacitorSQLite: {
      androidIsEncryption: false,
      androidBiometric: {
        biometricAuth: false,
      },
    },
  },
};

export default config;
