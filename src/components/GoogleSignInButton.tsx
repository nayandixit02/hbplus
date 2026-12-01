import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../constants/theme';

interface GoogleSignInButtonProps {
  loading: boolean;
  disabled?: boolean;
  onPress: () => void;
  label?: string;
}

export function GoogleSignInButton({
  loading,
  disabled = false,
  onPress,
  label = 'Login with Google',
}: GoogleSignInButtonProps) {
  const isDisabled = loading || disabled;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && !isDisabled && styles.buttonPressed,
        isDisabled && styles.buttonDisabled,
      ]}
    >
      {loading ? (
        <View style={styles.innerRow}>
          <ActivityIndicator size="small" color={theme.colors.ink} />
          <Text style={styles.text}>Verifying Google Account...</Text>
        </View>
      ) : (
        <View style={styles.innerRow}>
          <View style={styles.googleIconWrap}>
            <Ionicons name="logo-google" size={18} color="#EA4335" />
          </View>
          <Text style={styles.text}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  buttonPressed: {
    backgroundColor: theme.colors.surfaceMuted,
    transform: [{ scale: 0.992 }],
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  googleIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.ink,
    letterSpacing: -0.1,
  },
});
