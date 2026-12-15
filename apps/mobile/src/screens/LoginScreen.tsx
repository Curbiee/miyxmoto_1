import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { useMobileToast } from '../components/MobileToast';

export function LoginScreen({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [email, setEmail] = useState('admin@miyxmoto.shop');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useMobileToast();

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
      const message = err instanceof Error ? err.message : 'Sign-in failed';
      setError(message);
      toast.error(message);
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
        <View style={styles.accentBar} />
        <View style={styles.logoWrap}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} />
        </View>
        <Text style={styles.brand}>MIYXMOTO SHOP</Text>
        <Text style={styles.title}>Admin Mobile App</Text>
        <Text style={styles.subtitle}>
          Sign in with your administrator credentials to manage orders, catalog, and reviews.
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
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    shadowColor: BRAND_COLORS.deepMaroon,
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F1DADF',
    overflow: 'hidden',
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: BRAND_COLORS.primaryMaroon,
  },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: BRAND_COLORS.primaryMaroon,
    overflow: 'hidden',
    backgroundColor: BRAND_COLORS.white,
    marginBottom: 10,
  },
  logo: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  brand: {
    fontSize: 12,
    fontWeight: '800',
    color: BRAND_COLORS.primaryMaroon,
    letterSpacing: 1.2,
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
    borderColor: '#D4D4D8',
    borderRadius: 14,
    backgroundColor: '#FAFAFA',
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    marginBottom: 14,
  },
  button: {
    backgroundColor: BRAND_COLORS.primaryMaroon,
    borderRadius: 14,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: BRAND_COLORS.primaryMaroon,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  buttonText: {
    color: BRAND_COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
});
