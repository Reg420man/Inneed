import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';

export interface CompleteHelpModalProps {
  visible: boolean;
  onClose: () => void;
  request: any;
  helper: any;
  onSuccess: () => void;
}

export default function CompleteHelpModal({ visible, onClose, request, helper, onSuccess }: CompleteHelpModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Complete Help</Text>
          <Text style={styles.body}>
            Confirm completion of {request?.title || 'this request'} with {helper?.full_name || 'helper'}.
          </Text>
          <TouchableOpacity style={styles.button} onPress={onSuccess}>
            <Text style={styles.buttonText}>Mark Completed</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.4)' },
  sheet: { backgroundColor: COLORS.card, padding: 24, borderTopLeftRadius: 16, borderTopRightRadius: 16, gap: 10 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  body: { fontSize: 14, color: COLORS.textSecondary },
  button: { paddingVertical: 12, borderRadius: 8, backgroundColor: COLORS.primary, alignItems: 'center' },
  buttonText: { color: COLORS.white, fontWeight: '600' },
  cancel: { paddingVertical: 10, alignItems: 'center' },
  cancelText: { color: COLORS.textSecondary, fontWeight: '600' },
});
