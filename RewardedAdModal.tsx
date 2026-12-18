import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';

export interface RewardedAdModalProps {
  visible: boolean;
  onClose: () => void;
  rewardType: 'watchVideoForBoost' | 'watchVideoForPost' | 'watchVideoForPremiumPreview';
  onRewardEarned: (reward: { amount: number; type: string }) => void;
}

export default function RewardedAdModal({ visible, onClose, rewardType, onRewardEarned }: RewardedAdModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Watch Ad for Reward</Text>
          <Text style={styles.body}>Wire this modal to `react-native-google-mobile-ads` ({rewardType}).</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => {
              onRewardEarned({ amount: 1, type: rewardType });
              onClose();
            }}
          >
            <Text style={styles.buttonText}>Simulate Reward</Text>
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
