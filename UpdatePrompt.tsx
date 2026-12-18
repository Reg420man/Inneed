import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import * as Updates from 'expo-updates';
import { COLORS } from '../lib/constants';
import { trackEvent } from '../lib/analytics';

interface UpdatePromptProps {
  visible: boolean;
  onClose: () => void;
}

const UpdatePrompt: React.FC<UpdatePromptProps> = ({ visible, onClose }) => {
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [updateError, setUpdateError] = React.useState<string | null>(null);

  const handleUpdate = async () => {
    setIsUpdating(true);
    setUpdateError(null);

    try {
      trackEvent('update_installed');
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch (error: any) {
      console.error('Update failed:', error);
      setUpdateError(error.message || 'Failed to update. Please try again.');
      setIsUpdating(false);
    }
  };

  const handleLater = () => {
    trackEvent('update_postponed');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleLater}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>🚀</Text>
          </View>

          <Text style={styles.title}>Update Available</Text>
          <Text style={styles.message}>
            A new version of InNeed is available with improvements and bug fixes.
          </Text>

          {updateError && (
            <Text style={styles.errorText}>{updateError}</Text>
          )}

          <TouchableOpacity
            style={[styles.updateButton, isUpdating && styles.disabledButton]}
            onPress={handleUpdate}
            disabled={isUpdating}
          >
            <Text style={styles.updateButtonText}>
              {isUpdating ? 'Updating...' : 'Update Now'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.laterButton}
            onPress={handleLater}
            disabled={isUpdating}
          >
            <Text style={styles.laterButtonText}>Later</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  icon: {
    fontSize: 32,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  updateButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  updateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  laterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  laterButtonText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
});

export default UpdatePrompt;
