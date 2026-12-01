import React from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BrandLogo } from '../../components/BrandLogo';
import { RoleBadge } from '../../components/RoleBadge';
import { StatusBanner } from '../../components/StatusBanner';
import { theme } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DashboardScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 860;
  const { user, isAdmin, isAuthenticating, mode, allowedDomain, signOut } =
    useAuth();

  if (!user) {
    return null;
  }

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Sticky Top Header */}
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <BrandLogo size="sm" />

          <View style={styles.headerActions}>
            {isAdmin ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/admin')}
                style={({ pressed }) => [
                  styles.adminNavBtn,
                  pressed && styles.btnPressed,
                ]}
              >
                <Ionicons
                  name="settings-outline"
                  size={16}
                  color={theme.colors.adminText}
                />
                <Text style={styles.adminNavText}>Admin Console</Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Log out"
              disabled={isAuthenticating}
              onPress={signOut}
              style={({ pressed }) => [
                styles.logoutBtn,
                pressed && styles.btnPressed,
                isAuthenticating && styles.btnDisabled,
              ]}
            >
              {isAuthenticating ? (
                <ActivityIndicator size="small" color={theme.colors.ink} />
              ) : (
                <Ionicons
                  name="log-out-outline"
                  size={16}
                  color={theme.colors.ink}
                />
              )}
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          {/* Welcome Hero Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.identityRow}>
                {user.avatarUrl ? (
                  <Image
                    source={{ uri: user.avatarUrl }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarInitials}>{initials || 'HB'}</Text>
                  </View>
                )}

                <View style={styles.identityMeta}>
                  <View style={styles.nameRow}>
                    <Text style={styles.welcomeTitle}>
                      Welcome, {user.fullName}
                    </Text>
                    <RoleBadge role={user.role} />
                  </View>
                  <Text style={styles.emailText}>{user.email}</Text>
                </View>
              </View>

              <View style={styles.verifiedPill}>
                <Ionicons
                  name="checkmark-circle"
                  size={15}
                  color={theme.colors.brand}
                />
                <Text style={styles.verifiedText}>
                  Verified @{user.domain}
                </Text>
              </View>
            </View>

            {mode === 'sandbox' ? (
              <StatusBanner
                variant="info"
                message="Signed in via Local Auth Sandbox. Connect Supabase environment variables in .env to persist sessions and roles against live Google OAuth 2.0 & PostgreSQL."
              />
            ) : null}
          </View>

          {/* Responsive Metrics / Security Grid */}
          <View style={[styles.grid, isWide && styles.gridWide]}>
            <View style={[styles.card, isWide && styles.gridItem]}>
              <View style={styles.cardTitleRow}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color={theme.colors.brand}
                />
                <Text style={styles.cardTitle}>Domain & Route Security</Text>
              </View>

              <View style={styles.detailList}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Allowed Domain</Text>
                  <Text style={styles.detailValue}>@{allowedDomain}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Auth Provider</Text>
                  <Text style={styles.detailValue}>
                    {user.authProvider === 'google'
                      ? 'Google OAuth 2.0 (PKCE)'
                      : 'Sandbox OAuth Emulator'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Token Storage</Text>
                  <Text style={styles.detailValue}>
                    {Platform.OS === 'web'
                      ? 'Browser Storage + Guarded Routes'
                      : 'Native Encrypted SecureStore'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Last Verified</Text>
                  <Text style={styles.detailValue}>
                    {formatTimestamp(user.lastLoginAt)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.card, isWide && styles.gridItem]}>
              <View style={styles.cardTitleRow}>
                <Ionicons
                  name="layers-outline"
                  size={20}
                  color={theme.colors.accent}
                />
                <Text style={styles.cardTitle}>Role-Based Access Control</Text>
              </View>

              <Text style={styles.cardDesc}>
                Your account carries the{' '}
                <Text style={styles.boldText}>{user.role.toUpperCase()}</Text>{' '}
                role stored in the workspace user directory.
              </Text>

              <View style={styles.permissionList}>
                <View style={styles.permissionRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={theme.colors.brand}
                  />
                  <Text style={styles.permissionText}>
                    Protected Workspace Dashboard (`/dashboard`)
                  </Text>
                </View>
                <View style={styles.permissionRow}>
                  <Ionicons
                    name={isAdmin ? 'checkmark-circle' : 'lock-closed'}
                    size={16}
                    color={
                      isAdmin ? theme.colors.brand : theme.colors.inkMuted
                    }
                  />
                  <Text
                    style={[
                      styles.permissionText,
                      !isAdmin && styles.permissionLocked,
                    ]}
                  >
                    Admin Directory & Role Management (`/admin`)
                  </Text>
                </View>
              </View>

              {isAdmin ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/admin')}
                  style={({ pressed }) => [
                    styles.primaryActionBtn,
                    pressed && styles.btnPressed,
                  ]}
                >
                  <Text style={styles.primaryActionText}>
                    Manage Team Roles
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                </Pressable>
              ) : (
                <View style={styles.memberNote}>
                  <Ionicons
                    name="information-circle-outline"
                    size={16}
                    color={theme.colors.inkMuted}
                  />
                  <Text style={styles.memberNoteText}>
                    Admin routes are strictly hidden & blocked for standard
                    Member accounts.
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Workspace Modules */}
          <View style={styles.card}>
            <View style={styles.cardTitleRow}>
              <Ionicons
                name="fitness-outline"
                size={20}
                color={theme.colors.brand}
              />
              <Text style={styles.cardTitle}>HB+ Internal Operations</Text>
            </View>
            <Text style={styles.cardDesc}>
              Authenticated @{allowedDomain} workspace modules ready for your
              team across Web, Android, and iOS.
            </Text>

            <View style={[styles.moduleGrid, isWide && styles.moduleGridWide]}>
              {[
                {
                  icon: 'analytics-outline' as const,
                  title: 'Member Telemetry',
                  meta: 'Active Session Synced',
                },
                {
                  icon: 'calendar-outline' as const,
                  title: 'Coaching Schedule',
                  meta: 'Domain-Only Access',
                },
                {
                  icon: 'document-lock-outline' as const,
                  title: 'Policy Vault',
                  meta: isAdmin ? 'Admin Read/Write' : 'Member Read-Only',
                },
              ].map((mod) => (
                <View key={mod.title} style={styles.moduleTile}>
                  <View style={styles.moduleIcon}>
                    <Ionicons
                      name={mod.icon}
                      size={18}
                      color={theme.colors.brand}
                    />
                  </View>
                  <Text style={styles.moduleTitle}>{mod.title}</Text>
                  <Text style={styles.moduleMeta}>{mod.meta}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  header: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerInner: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  adminNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.adminBg,
    borderColor: theme.colors.adminBorder,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
  },
  adminNavText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.adminText,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surfaceMuted,
    borderColor: theme.colors.borderStrong,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  btnPressed: {
    opacity: 0.85,
  },
  btnDisabled: {
    opacity: 0.55,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingVertical: 22,
  },
  container: {
    width: '100%',
    maxWidth: 1040,
    alignSelf: 'center',
    gap: 18,
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 22,
    gap: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flexShrink: 1,
  },
  avatarImage: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: theme.colors.brandBorder,
  },
  avatarFallback: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: theme.colors.brandSoft,
    borderWidth: 1.5,
    borderColor: theme.colors.brandBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.brand,
  },
  identityMeta: {
    gap: 4,
    flexShrink: 1,
  },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  welcomeTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: -0.3,
  },
  emailText: {
    fontSize: 14,
    color: theme.colors.inkSecondary,
    fontWeight: '500',
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.brandSoft,
    borderColor: theme.colors.brandBorder,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
  },
  verifiedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
  },
  grid: {
    gap: 18,
  },
  gridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  gridItem: {
    flex: 1,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 22,
    gap: 14,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  cardDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.inkSecondary,
  },
  boldText: {
    fontWeight: '800',
    color: theme.colors.ink,
  },
  detailList: {
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceMuted,
    gap: 12,
  },
  detailLabel: {
    fontSize: 13,
    color: theme.colors.inkMuted,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    color: theme.colors.ink,
    fontWeight: '700',
    textAlign: 'right',
    flexShrink: 1,
  },
  permissionList: {
    gap: 8,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  permissionText: {
    fontSize: 13,
    color: theme.colors.ink,
    fontWeight: '600',
    flexShrink: 1,
  },
  permissionLocked: {
    color: theme.colors.inkMuted,
  },
  primaryActionBtn: {
    marginTop: 4,
    backgroundColor: theme.colors.ink,
    borderRadius: theme.radius.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  memberNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.surfaceMuted,
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  memberNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: theme.colors.inkMuted,
  },
  moduleGrid: {
    gap: 12,
  },
  moduleGridWide: {
    flexDirection: 'row',
  },
  moduleTile: {
    flex: 1,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    gap: 6,
  },
  moduleIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  moduleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  moduleMeta: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    fontWeight: '500',
  },
});
