import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BrandLogo } from '../components/BrandLogo';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { SandboxGoogleModal } from '../components/SandboxGoogleModal';
import { StatusBanner } from '../components/StatusBanner';
import { theme } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import type { SandboxAccountInput } from '../types/auth';

const SECURITY_PILLARS = [
  {
    icon: 'shield-checkmark-outline' as const,
    title: 'Strict Domain Policy',
    desc: 'Exclusive access for verified corporate workspace emails.',
  },
  {
    icon: 'lock-closed-outline' as const,
    title: 'OAuth 2.0 + PKCE',
    desc: 'Encrypted native SecureStore on mobile and session-guarded web routes.',
  },
  {
    icon: 'people-outline' as const,
    title: 'Role-Based Access',
    desc: 'Admin and Member permission tiers synced with PostgreSQL.',
  },
];

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 860;

  const {
    allowedDomain,
    error,
    clearError,
    isAuthenticating,
    mode,
    signInWithGoogle,
    signInWithSandbox,
  } = useAuth();

  const [sandboxOpen, setSandboxOpen] = useState(false);

  const handleLoginPress = async () => {
    clearError();
    if (mode === 'supabase') {
      await signInWithGoogle();
      return;
    }
    setSandboxOpen(true);
  };

  const handleSandboxSelect = async (account: SandboxAccountInput) => {
    const ok = await signInWithSandbox(account);
    if (ok) {
      setSandboxOpen(false);
    } else {
      setSandboxOpen(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isWide && styles.scrollContentWide,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.shell, isWide && styles.shellWide]}>
          {/* Left / Top Brand & Policy Panel */}
          <View style={[styles.infoPanel, isWide && styles.infoPanelWide]}>
            <View style={styles.topTag}>
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={theme.colors.brand}
              />
              <Text style={styles.topTagText}>
                @{allowedDomain} Domain Enforced
              </Text>
            </View>

            <BrandLogo size="lg" showTagline />

            <Text style={styles.heroHeadline}>
              Secure team workspace for HB+ members.
            </Text>
            <Text style={styles.heroSubtext}>
              Sign in with your corporate Google account. External and personal
              domains are automatically rejected before dashboard access is granted.
            </Text>

            <View style={styles.pillars}>
              {SECURITY_PILLARS.map((item) => (
                <View key={item.title} style={styles.pillarRow}>
                  <View style={styles.pillarIcon}>
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={theme.colors.brand}
                    />
                  </View>
                  <View style={styles.pillarTextWrap}>
                    <Text style={styles.pillarTitle}>{item.title}</Text>
                    <Text style={styles.pillarDesc}>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Right / Bottom Auth Card */}
          <View style={[styles.authCard, isWide && styles.authCardWide]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Sign in to continue</Text>
              <Text style={styles.cardSubtitle}>
                Use your official <Text style={styles.domainHighlight}>@{allowedDomain}</Text>{' '}
                Google Workspace email.
              </Text>
            </View>

            {mode === 'sandbox' ? (
              <StatusBanner
                variant="info"
                title="Local Sandbox Mode Active"
                message={`Supabase environment keys are not set yet. Clicking "Login with Google" opens an interactive account chooser to test @${allowedDomain} vs @gmail.com validation.`}
              />
            ) : null}

            {error ? (
              <StatusBanner
                variant="error"
                title="Access Denied"
                message={error}
                onDismiss={clearError}
              />
            ) : null}

            <GoogleSignInButton
              loading={isAuthenticating}
              onPress={handleLoginPress}
              label="Login with Google"
            />

            <View style={styles.policyBox}>
              <View style={styles.policyRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={theme.colors.brand}
                />
                <Text style={styles.policyText}>
                  Allowed: <Text style={styles.policyMono}>*@{allowedDomain}</Text>
                </Text>
              </View>
              <View style={styles.policyRow}>
                <Ionicons
                  name="close-circle"
                  size={16}
                  color={theme.colors.dangerText}
                />
                <Text style={styles.policyText}>
                  Blocked: <Text style={styles.policyMono}>@gmail.com</Text> & external domains
                </Text>
              </View>
            </View>

            <Text style={styles.footerNote}>
              Running on {Platform.OS === 'web' ? 'React Native for Web' : `React Native (${Platform.OS})`} • Protected by domain validation & route guards
            </Text>
          </View>
        </View>
      </ScrollView>

      <SandboxGoogleModal
        visible={sandboxOpen}
        allowedDomain={allowedDomain}
        loading={isAuthenticating}
        onClose={() => setSandboxOpen(false)}
        onSelectAccount={handleSandboxSelect}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingVertical: 24,
    justifyContent: 'center',
  },
  scrollContentWide: {
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  shell: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: 20,
  },
  shellWide: {
    maxWidth: 980,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 28,
  },
  infoPanel: {
    gap: 16,
    padding: 8,
  },
  infoPanelWide: {
    flex: 1.05,
    justifyContent: 'center',
    paddingVertical: 16,
    paddingRight: 12,
  },
  topTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.brandSoft,
    borderColor: theme.colors.brandBorder,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  topTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
  },
  heroHeadline: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: -0.6,
    marginTop: 4,
  },
  heroSubtext: {
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.inkSecondary,
  },
  pillars: {
    gap: 12,
    marginTop: 6,
  },
  pillarRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  pillarIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarTextWrap: {
    flex: 1,
    gap: 2,
  },
  pillarTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  pillarDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.inkMuted,
  },
  authCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 24,
    gap: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 4,
  },
  authCardWide: {
    flex: 0.95,
    justifyContent: 'center',
    padding: 32,
  },
  cardHeader: {
    gap: 6,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: -0.4,
  },
  cardSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.inkSecondary,
  },
  domainHighlight: {
    fontWeight: '700',
    color: theme.colors.ink,
  },
  policyBox: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 8,
  },
  policyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  policyText: {
    fontSize: 13,
    color: theme.colors.inkSecondary,
    fontWeight: '500',
  },
  policyMono: {
    fontWeight: '700',
    color: theme.colors.ink,
  },
  footerNote: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
});
