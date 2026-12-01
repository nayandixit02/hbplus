import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../constants/theme';
import type { SandboxAccountInput } from '../types/auth';

interface SandboxGoogleModalProps {
  visible: boolean;
  allowedDomain: string;
  loading: boolean;
  onClose: () => void;
  onSelectAccount: (account: SandboxAccountInput) => Promise<void>;
}

export function SandboxGoogleModal({
  visible,
  allowedDomain,
  loading,
  onClose,
  onSelectAccount,
}: SandboxGoogleModalProps) {
  const [customEmail, setCustomEmail] = useState('');

  const presets: {
    label: string;
    email: string;
    badge: string;
    allowed: boolean;
    input: SandboxAccountInput;
  }[] = [
    {
      label: 'Aarav Mehta',
      email: `admin@${allowedDomain}`,
      badge: 'Admin • Allowed',
      allowed: true,
      input: {
        email: `admin@${allowedDomain}`,
        fullName: 'Aarav Mehta',
        roleOverride: 'admin',
      },
    },
    {
      label: 'Priya Sharma',
      email: `priya.sharma@${allowedDomain}`,
      badge: 'Member • Allowed',
      allowed: true,
      input: {
        email: `priya.sharma@${allowedDomain}`,
        fullName: 'Priya Sharma',
        roleOverride: 'user',
      },
    },
    {
      label: 'Personal Gmail Account',
      email: 'example@gmail.com',
      badge: 'External • Blocked',
      allowed: false,
      input: {
        email: 'example@gmail.com',
        fullName: 'External User',
      },
    },
  ];

  const handleCustomSubmit = async () => {
    if (!customEmail.trim()) return;
    await onSelectAccount({ email: customEmail.trim() });
  };

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <View style={styles.header}>
            <View style={styles.googleHeaderRow}>
              <Ionicons name="logo-google" size={18} color="#EA4335" />
              <Text style={styles.headerTitle}>Choose an account</Text>
            </View>
            <Pressable
              accessibilityLabel="Close account chooser"
              hitSlop={8}
              onPress={onClose}
              disabled={loading}
            >
              <Ionicons name="close" size={20} color={theme.colors.inkMuted} />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>
            Local Auth Sandbox (Supabase env not configured). Select or enter any
            Google email to test real domain validation against @{allowedDomain}.
          </Text>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {presets.map((preset) => (
              <Pressable
                key={preset.email}
                disabled={loading}
                onPress={() => onSelectAccount(preset.input)}
                style={({ pressed }) => [
                  styles.accountRow,
                  pressed && styles.accountRowPressed,
                ]}
              >
                <View
                  style={[
                    styles.avatar,
                    {
                      backgroundColor: preset.allowed
                        ? theme.colors.brandSoft
                        : theme.colors.dangerBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.avatarText,
                      {
                        color: preset.allowed
                          ? theme.colors.brand
                          : theme.colors.dangerText,
                      },
                    ]}
                  >
                    {preset.label.charAt(0)}
                  </Text>
                </View>

                <View style={styles.accountMeta}>
                  <Text style={styles.accountName}>{preset.label}</Text>
                  <Text style={styles.accountEmail}>{preset.email}</Text>
                </View>

                <View
                  style={[
                    styles.statusTag,
                    {
                      backgroundColor: preset.allowed
                        ? theme.colors.brandSoft
                        : theme.colors.dangerBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusTagText,
                      {
                        color: preset.allowed
                          ? '#047857'
                          : theme.colors.dangerText,
                      },
                    ]}
                  >
                    {preset.badge}
                  </Text>
                </View>
              </Pressable>
            ))}

            <View style={styles.divider} />

            <Text style={styles.customLabel}>Test any custom email address</Text>
            <View style={styles.customRow}>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                keyboardType="email-address"
                onChangeText={setCustomEmail}
                onSubmitEditing={handleCustomSubmit}
                placeholder={`you@${allowedDomain}`}
                placeholderTextColor={theme.colors.inkMuted}
                style={styles.input}
                value={customEmail}
              />
              <Pressable
                disabled={loading || !customEmail.trim()}
                onPress={handleCustomSubmit}
                style={({ pressed }) => [
                  styles.submitBtn,
                  (!customEmail.trim() || loading) && styles.submitBtnDisabled,
                  pressed && styles.submitBtnPressed,
                ]}
              >
                <Text style={styles.submitBtnText}>Continue</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 8,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  googleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.inkSecondary,
    marginBottom: 16,
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    gap: 10,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  accountRowPressed: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
  },
  accountMeta: {
    flex: 1,
    gap: 2,
  },
  accountName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  accountEmail: {
    fontSize: 12,
    color: theme.colors.inkMuted,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 6,
  },
  customLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.inkSecondary,
  },
  customRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    paddingHorizontal: 12,
    fontSize: 14,
    color: theme.colors.ink,
    backgroundColor: theme.colors.surfaceMuted,
  },
  submitBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnPressed: {
    opacity: 0.88,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
