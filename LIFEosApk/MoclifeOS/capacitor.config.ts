import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.moclife.financeos',
  appName: 'FinanceOS Foyer',
  webDir: 'out',
  server: {
    androidScheme: 'https'
  }
};

export default config;
