import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { BrandLogo } from '../../components/BrandLogo';
import { theme } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function OAuthCallbackScreen() {
  const { completeOAuthCallback, isAuthenticated } = useAuth();
  const deepLinkUrl = Linking.useURL();
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;

    const currentUrl =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location.href
        : deepLinkUrl;

    if (!currentUrl) {
      if (isAuthenticated) {
        router.replace('/dashboard');
      }
      return;
    }

    processedRef.current = true;

    (async () => {
      const ok = await completeOAuthCallback(currentUrl);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.history.replaceState({}, document.title, '/');
      }
      router.replace(ok ? '/dashboard' : '/login');
    })();
  }, [completeOAuthCallback, deepLinkUrl, isAuthenticated]);

  return (
    <View style={styles.container}>
      <BrandLogo size="lg" />
      <ActivityIndicator size="large" color={theme.colors.brand} />
      <Text style={styles.title}>Completing Google Sign-In</Text>
      <Text style={styles.subtitle}>
        Validating your corporate domain and preparing your workspace...
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.ink,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.inkSecondary,
    textAlign: 'center',
    maxWidth: 340,
    lineHeight: 20,
  },
});
