import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../lib/constants';

export type TabType = 'home' | 'search' | 'messages' | 'profile';

export interface TabBarProps {
  activeTab: TabType;
  onTabPress: (tab: TabType) => void;
  onCreatePress: () => void;
  notificationCount: number;
}

export default function TabBar({ activeTab, onTabPress, onCreatePress, notificationCount }: TabBarProps) {
  return (
    <View style={styles.bar}>
      <TouchableOpacity style={styles.item} onPress={() => onTabPress('home')}>
        <Text style={[styles.label, activeTab === 'home' && styles.active]}>Home</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.item} onPress={() => onTabPress('search')}>
        <Text style={[styles.label, activeTab === 'search' && styles.active]}>Explore</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.create} onPress={onCreatePress}>
        <Text style={styles.createText}>+</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.item} onPress={() => onTabPress('messages')}>
        <Text style={[styles.label, activeTab === 'messages' && styles.active]}>
          Inbox{notificationCount > 0 ? ` (${notificationCount})` : ''}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.item} onPress={() => onTabPress('profile')}>
        <Text style={[styles.label, activeTab === 'profile' && styles.active]}>Profile</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: COLORS.card, borderTopWidth: 1, borderTopColor: COLORS.border, paddingVertical: 10 },
  item: { paddingHorizontal: 8, paddingVertical: 4 },
  label: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  active: { color: COLORS.primary },
  create: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  createText: { color: COLORS.white, fontSize: 22, fontWeight: '700', lineHeight: 24 },
});
