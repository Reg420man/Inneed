import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './lib/AuthContext';
import { NotificationProvider } from './lib/NotificationContext';
import InNeedApp from './index_improved';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NotificationProvider>
          <InNeedApp />
        </NotificationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
