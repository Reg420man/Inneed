import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';

export interface SignupScreenProps {
  onNavigateToLogin: () => void;
  onClose: () => void;
}

export default function SignupScreen({ onNavigateToLogin, onClose }: SignupScreenProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>Connect this form to `useAuth().signUp(email, password, fullName)`.</Text>
      <TouchableOpacity style={styles.button} onPress={onNavigateToLogin}>
        <Text style={styles.link}>Already have an account? Sign in</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.close} onPress={onClose}>
        <Text style={styles.closeText}>Close</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 24, justifyContent: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 8 },
  button: { paddingVertical: 10 },
  link: { color: COLORS.primary, fontWeight: '600' },
  close: { marginTop: 12, paddingVertical: 12, borderRadius: 8, backgroundColor: COLORS.card, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  closeText: { color: COLORS.text, fontWeight: '600' },
});
