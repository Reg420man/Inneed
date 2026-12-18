import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';

export interface NotificationPreferencesScreenProps {
  onBack: () => void;
}

export default function NotificationPreferencesScreen({ onBack }: NotificationPreferencesScreenProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={onBack}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Notification Preferences</Text>
      <Text style={styles.subtitle}>Manage message, offer, and boost alerts here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20, gap: 12 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 6 },
  backText: { color: COLORS.primary, fontSize: 16, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary },
});
