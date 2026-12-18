import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';

export interface HomeScreenProps {
  onOfferHelp: (request: any) => void;
  onViewRequest: (request: any) => void;
  onNotificationPress: () => void;
  onProfilePress: () => void;
  onPremiumPress: () => void;
  refreshControl?: React.ReactElement;
}

export default function HomeScreen({
  onNotificationPress,
  onProfilePress,
  onPremiumPress,
  refreshControl,
}: HomeScreenProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={refreshControl}>
      <Text style={styles.title}>InNeed Marketplace</Text>
      <Text style={styles.subtitle}>Buyer-first help &amp; wanted requests feed stub.</Text>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.button} onPress={onNotificationPress}>
          <Text style={styles.buttonText}>Notifications</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={onProfilePress}>
          <Text style={styles.buttonText}>Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.primary]} onPress={onPremiumPress}>
          <Text style={styles.primaryText}>Go Premium</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  button: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  buttonText: { color: COLORS.text, fontWeight: '600' },
  primary: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  primaryText: { color: COLORS.white, fontWeight: '600' },
});
