import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../constants/theme';
import type { UserRole } from '../types/auth';

interface RoleBadgeProps {
  role: UserRole;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  const isAdmin = role === 'admin';

  return (
    <View
      style={[
        styles.pill,
        isAdmin ? styles.adminPill : styles.userPill,
      ]}
    >
      <Ionicons
        name={isAdmin ? 'key-outline' : 'person-outline'}
        size={13}
        color={isAdmin ? theme.colors.adminText : theme.colors.brand}
      />
      <Text
        style={[
          styles.label,
          { color: isAdmin ? theme.colors.adminText : '#047857' },
        ]}
      >
        {isAdmin ? 'Admin' : 'Member'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
  },
  adminPill: {
    backgroundColor: theme.colors.adminBg,
    borderColor: theme.colors.adminBorder,
  },
  userPill: {
    backgroundColor: theme.colors.brandSoft,
    borderColor: theme.colors.brandBorder,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
