import React, { createContext, useCallback, useContext, useState } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { supabase } from './supabase';

export type NotificationCategory = 'message' | 'offer' | 'status_change' | 'system';

interface NotificationContextValue {
  unreadCount: number;
  requestPermissions: () => Promise<boolean>;
  sendLocalNotification: (
    category: NotificationCategory,
    title: string,
    body: string,
    data?: Record<string, unknown>
  ) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  registerPushToken: (userId: string) => Promise<void>;
  unregisterPushToken: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [unreadCount, setUnreadCount] = useState(0);

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') return false;
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  }, []);

  const sendLocalNotification = useCallback(
    async (
      category: NotificationCategory,
      title: string,
      body: string,
      data: Record<string, unknown> = {}
    ) => {
      if (Platform.OS === 'web') return;
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title,
            body,
            data: { category, ...data },
          },
          trigger: null,
        });
      } catch (error) {
        console.warn('Local notification failed:', error);
      }
    },
    []
  );

  const refreshNotifications = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setUnreadCount(0);
      return;
    }

    const { count } = await supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', auth.user.id)
      .eq('is_read', false);

    setUnreadCount(count ?? 0);
  }, []);

  const registerPushToken = useCallback(async (userId: string) => {
    if (Platform.OS === 'web') return;
    try {
      const tokenResp = await Notifications.getExpoPushTokenAsync();
      if (tokenResp.data) {
        await supabase
          .from('profiles')
          .update({ push_token: tokenResp.data })
          .eq('id', userId);
      }
    } catch (error) {
      console.warn('Push token registration skipped:', error);
    }
  }, []);

  const unregisterPushToken = useCallback(async () => {
    // No-op stub; clear device push token on logout if desired
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        requestPermissions,
        sendLocalNotification,
        refreshNotifications,
        registerPushToken,
        unregisterPushToken,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside a NotificationProvider');
  }
  return ctx;
}
