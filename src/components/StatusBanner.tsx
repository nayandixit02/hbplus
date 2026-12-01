import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../constants/theme';

interface StatusBannerProps {
  variant: 'error' | 'warning' | 'info' | 'success';
  title?: string;
  message: string;
  onDismiss?: () => void;
}

const VARIANT_STYLES = {
  error: {
    bg: theme.colors.dangerBg,
    border: theme.colors.dangerBorder,
    text: theme.colors.dangerText,
    icon: 'shield-outline' as const,
  },
  warning: {
    bg: theme.colors.warningBg,
    border: theme.colors.warningBorder,
    text: theme.colors.warningText,
    icon: 'alert-circle-outline' as const,
  },
  info: {
    bg: theme.colors.accentSoft,
    border: '#BFDBFE',
    text: '#1D4ED8',
    icon: 'information-circle-outline' as const,
  },
  success: {
    bg: theme.colors.brandSoft,
    border: theme.colors.brandBorder,
    text: '#047857',
    icon: 'checkmark-circle-outline' as const,
  },
};

export function StatusBanner({
  variant,
  title,
  message,
  onDismiss,
}: StatusBannerProps) {
  const palette = VARIANT_STYLES[variant];

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Ionicons
        name={palette.icon}
        size={20}
        color={palette.text}
        style={styles.icon}
      />
      <View style={styles.content}>
        {title ? (
          <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
        ) : null}
        <Text style={[styles.message, { color: palette.text }]}>{message}</Text>
      </View>
      {onDismiss ? (
        <Pressable
          accessibilityLabel="Dismiss message"
          hitSlop={8}
          onPress={onDismiss}
          style={styles.dismissBtn}
        >
          <Ionicons name="close" size={18} color={palette.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  icon: {
    marginTop: 1,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  dismissBtn: {
    padding: 2,
  },
});
