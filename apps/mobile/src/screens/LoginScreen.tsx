import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BRAND_COLORS } from '@miyxmoto/shared';
import { mobileFetch, saveTokens } from '../lib/api';

export function LoginScreen({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [email, setEmail] = useState('admin@miyxmoto.shop');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await mobileFetch<{
        accessToken: string;
        refreshToken: string;
      }>('/api/auth/login', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({
          email,
          password,
          deviceName: `MiyxMoto Admin (${Platform.OS})`,
        }),
      });
      await saveTokens(res.accessToken, res.refreshToken);
      onLoggedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.brand}>MIYXMOTO SHOP</Text>
        <Text style={styles.title}>Admin Mobile App</Text>
        <Text style={styles.subtitle}>
          Sign in with your administrator credentials.
        </Text>

        {error && <Text style={styles.error}>{error}</Text>}

        <Text style={styles.label}>Admin Email</Text>
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholder="admin@miyxmoto.shop"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholder="Enter password"
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Sign In</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BRAND_COLORS.deepMaroon,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: BRAND_COLORS.white,
    borderRadius: 24,
    padding: 24,
  },
  brand: {
    fontSize: 12,
    fontWeight: '800',
    color: BRAND_COLORS.primaryMaroon,
    letterSpacing: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: BRAND_COLORS.nearBlack,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
    marginBottom: 18,
  },
  error: {
    backgroundColor: '#FEE2E2',
    color: BRAND_COLORS.accentRed,
    padding: 10,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#444',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D4D4D4',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 14,
  },
  button: {
    backgroundColor: BRAND_COLORS.primaryMaroon,
    borderRadius: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  buttonText: {
    color: BRAND_COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
});
