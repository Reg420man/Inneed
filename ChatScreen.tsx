import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';
import { MessageThread } from '../lib/database';

export interface ChatScreenProps {
  conversation: MessageThread;
  onBack: () => void;
}

export default function ChatScreen({ conversation, onBack }: ChatScreenProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={onBack}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
      <Text style={styles.title}>{conversation.help_requests?.title || 'Chat'}</Text>
      <Text style={styles.subtitle}>Thread ID: {conversation.id}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20, gap: 12 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 6 },
  backText: { color: COLORS.primary, fontSize: 16, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textSecondary },
});
