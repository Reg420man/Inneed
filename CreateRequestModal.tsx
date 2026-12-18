import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';

export interface CreateRequestModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (requestId: string) => void;
}

export default function CreateRequestModal({ visible, onClose }: CreateRequestModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Create Request</Text>
          <Text style={styles.body}>Wire this form to insert into `help_requests`.</Text>
          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.4)' },
  sheet: { backgroundColor: COLORS.card, padding: 24, borderTopLeftRadius: 16, borderTopRightRadius: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  body: { fontSize: 14, color: COLORS.textSecondary },
  button: { paddingVertical: 12, borderRadius: 8, backgroundColor: COLORS.primary, alignItems: 'center' },
  buttonText: { color: COLORS.white, fontWeight: '600' },
});
