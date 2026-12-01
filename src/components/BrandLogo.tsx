import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../constants/theme';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function BrandLogo({ size = 'md', showTagline = false }: BrandLogoProps) {
  const iconBoxSize = size === 'lg' ? 48 : size === 'sm' ? 32 : 40;
  const iconSize = size === 'lg' ? 26 : size === 'sm' ? 18 : 22;
  const titleSize = size === 'lg' ? 24 : size === 'sm' ? 16 : 20;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.badge,
          {
            width: iconBoxSize,
            height: iconBoxSize,
            borderRadius: size === 'sm' ? 9 : 12,
          },
        ]}
      >
        <Ionicons name="pulse" size={iconSize} color="#FFFFFF" />
      </View>
      <View>
        <View style={styles.wordmarkRow}>
          <Text style={[styles.wordmark, { fontSize: titleSize }]}>HB+</Text>
          <Text style={[styles.workspaceLabel, { fontSize: titleSize - 3 }]}>
            Workspace
          </Text>
        </View>
        {showTagline ? (
          <Text style={styles.tagline}>Corporate Identity & Access Portal</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  badge: {
    backgroundColor: theme.colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.brand,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 3,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  wordmark: {
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: -0.5,
  },
  workspaceLabel: {
    fontWeight: '600',
    color: theme.colors.brand,
    letterSpacing: -0.2,
  },
  tagline: {
    marginTop: 2,
    fontSize: 12,
    color: theme.colors.inkMuted,
    fontWeight: '500',
  },
});
