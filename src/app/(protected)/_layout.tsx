import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedLayout() {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="dashboard" />
      <Stack.Protected guard={isAdmin} redirectTo="/dashboard">
        <Stack.Screen name="admin" />
      </Stack.Protected>
    </Stack>
  );
}
