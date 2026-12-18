import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';

export interface OfferHelpModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (message: string, price: string) => void;
  request: any;
}

export default function OfferHelpModal({ visible, onClose, onSubmit, request }: OfferHelpModalProps) {
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Offer Help</Text>
          <Text style={styles.body}>{request?.title || 'Send your offer'}</Text>
          <TextInput style={styles.input} placeholder="Price (USD)" keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
          <TextInput style={[styles.input, styles.multiline]} placeholder="Message" multiline value={message} onChangeText={setMessage} />
          <TouchableOpacity style={styles.button} onPress={() => onSubmit(message, price)}>
            <Text style={styles.buttonText}>Submit Offer</Text>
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
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 10, color: COLORS.text },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  button: { paddingVertical: 12, borderRadius: 8, backgroundColor: COLORS.primary, alignItems: 'center' },
  buttonText: { color: COLORS.white, fontWeight: '600' },
  cancel: { paddingVertical: 10, alignItems: 'center' },
  cancelText: { color: COLORS.textSecondary, fontWeight: '600' },
});
