import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../lib/constants';
import { useAuth } from '../lib/AuthContext';

export interface ProfileScreenProps {
  onPremiumPress: () => void;
  onBack: () => void;
  onLoginPress: () => void;
  onNotificationPreferencesPress: () => void;
  refreshControl?: React.ReactElement;
}

export default function ProfileScreen({
  onPremiumPress,
  onLoginPress,
  onNotificationPreferencesPress,
  refreshControl,
}: ProfileScreenProps) {
  const { user, profile, signOut } = useAuth();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={refreshControl}>
      <Text style={styles.title}>{profile?.full_name || 'Profile'}</Text>
      <Text style={styles.subtitle}>{user ? user.email : 'Sign in to manage your requests and offers.'}</Text>
      <TouchableOpacity style={styles.button} onPress={onNotificationPreferencesPress}>
        <Text style={styles.buttonText}>Notification Preferences</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={onPremiumPress}>
        <Text style={styles.buttonText}>Premium Membership</Text>
      </TouchableOpacity>
      {user ? (
        <TouchableOpacity style={[styles.button, styles.danger]} onPress={signOut}>
          <Text style={styles.dangerText}>Sign Out</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={[styles.button, styles.primary]} onPress={onLoginPress}>
          <Text style={styles.primaryText}>Sign In</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 8 },
  button: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  buttonText: { color: COLORS.text, fontWeight: '600' },
  primary: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  primaryText: { color: COLORS.white, fontWeight: '600' },
  danger: { borderColor: COLORS.error },
  dangerText: { color: COLORS.error, fontWeight: '600' },
});
