import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.expense.tracker',
  appName: '轻松记账',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    CapacitorSQLite: {
      iosDatabaseLocation: 'Library/LocalDatabase',
      androidDatabaseLocation: 'default'
    }
  }
};

export default config;
