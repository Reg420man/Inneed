import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../lib/constants';
import { MessageThread } from '../lib/database';

export interface MessagesScreenProps {
  onBack: () => void;
  onOpenChat: (thread: MessageThread) => void;
  refreshControl?: React.ReactElement;
}

export default function MessagesScreen({ onBack, refreshControl }: MessagesScreenProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={refreshControl}>
      <Text style={styles.title}>Messages</Text>
      <Text style={styles.subtitle}>No active threads yet. Wired to the live `messages` table.</Text>
      <TouchableOpacity style={styles.button} onPress={onBack}>
        <Text style={styles.buttonText}>Back</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary },
  button: { alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, backgroundColor: COLORS.primary },
  buttonText: { color: COLORS.white, fontWeight: '600' },
});
