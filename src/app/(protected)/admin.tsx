import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { RoleBadge } from '../../components/RoleBadge';
import { StatusBanner } from '../../components/StatusBanner';
import { theme } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import type { UserProfile, UserRole } from '../../types/auth';

export default function AdminConsoleScreen() {
  const { user, isAdmin, loadTeamDirectory, updateMemberRole } = useAuth();
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(
    async (isInitial = false) => {
      if (!isInitial) {
        setLoading(true);
        setError(null);
      }
      try {
        const list = await loadTeamDirectory();
        setMembers(list);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load team directory.'
        );
      } finally {
        setLoading(false);
      }
    },
    [loadTeamDirectory]
  );

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;

    loadTeamDirectory()
      .then((list) => {
        if (!active) return;
        setMembers(list);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load team directory.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin, loadTeamDirectory]);

  if (!user || !isAdmin) {
    return <Redirect href="/dashboard" />;
  }

  const handleToggleRole = async (member: UserProfile) => {
    const nextRole: UserRole = member.role === 'admin' ? 'user' : 'admin';
    setUpdatingId(member.id);
    setError(null);
    try {
      const updated = await updateMemberRole(member.id, nextRole);
      setMembers(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update member role.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/dashboard')}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={18} color={theme.colors.ink} />
            <Text style={styles.backText}>Back to Dashboard</Text>
          </Pressable>

          <RoleBadge role={user.role} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <View style={styles.card}>
            <View style={styles.titleRow}>
              <View style={styles.titleBlock}>
                <Text style={styles.title}>Admin Role Management</Text>
                <Text style={styles.subtitle}>
                  Only users with the Admin role can view this protected route
                  and update workspace permissions.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => fetchMembers(false)}
                disabled={loading}
                style={({ pressed }) => [
                  styles.refreshBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="refresh"
                  size={16}
                  color={theme.colors.inkSecondary}
                />
              </Pressable>
            </View>

            {error ? (
              <StatusBanner
                variant="error"
                message={error}
                onDismiss={() => setError(null)}
              />
            ) : null}

            {loading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="small" color={theme.colors.brand} />
                <Text style={styles.loadingText}>
                  Loading verified @{user.domain} directory...
                </Text>
              </View>
            ) : (
              <View style={styles.list}>
                {members.map((member) => {
                  const isSelf = member.id === user.id;
                  const isBusy = updatingId === member.id;
                  return (
                    <View key={member.id} style={styles.memberRow}>
                      <View style={styles.memberInfo}>
                        <View style={styles.memberNameRow}>
                          <Text style={styles.memberName}>
                            {member.fullName}
                            {isSelf ? ' (You)' : ''}
                          </Text>
                          <RoleBadge role={member.role} />
                        </View>
                        <Text style={styles.memberEmail}>{member.email}</Text>
                      </View>

                      <Pressable
                        accessibilityRole="button"
                        disabled={isBusy || isSelf}
                        onPress={() => handleToggleRole(member)}
                        style={({ pressed }) => [
                          styles.toggleBtn,
                          (isBusy || isSelf) && styles.disabledBtn,
                          pressed && styles.pressed,
                        ]}
                      >
                        {isBusy ? (
                          <ActivityIndicator
                            size="small"
                            color={theme.colors.ink}
                          />
                        ) : (
                          <Text style={styles.toggleBtnText}>
                            {isSelf
                              ? 'Active Admin'
                              : member.role === 'admin'
                              ? 'Demote to Member'
                              : 'Promote to Admin'}
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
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
    maxWidth: 960,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  pressed: {
    opacity: 0.85,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingVertical: 22,
  },
  container: {
    width: '100%',
    maxWidth: 920,
    alignSelf: 'center',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 22,
    gap: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.inkSecondary,
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceMuted,
  },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 28,
  },
  loadingText: {
    fontSize: 13,
    color: theme.colors.inkSecondary,
  },
  list: {
    gap: 10,
  },
  memberRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 14,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
  },
  memberInfo: {
    gap: 4,
    flex: 1,
    minWidth: 200,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  memberEmail: {
    fontSize: 13,
    color: theme.colors.inkMuted,
  },
  toggleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    minWidth: 140,
    alignItems: 'center',
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  disabledBtn: {
    opacity: 0.55,
  },
});
