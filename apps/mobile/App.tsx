import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { BRAND_COLORS } from '@miyxmoto/shared';
import {
  getAccessToken,
  getBiometricPreference,
  mobileFetch,
} from './src/lib/api';
import { LoginScreen } from './src/screens/LoginScreen';
import { OverviewScreen } from './src/screens/OverviewScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { CatalogScreen } from './src/screens/CatalogScreen';
import { ReviewsSettingsScreen } from './src/screens/ReviewsSettingsScreen';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const Tab = createBottomTabNavigator();

export default function App() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const [pendingBadge, setPendingBadge] = useState<number | undefined>(undefined);

  useEffect(() => {
    (async () => {
      const token = await getAccessToken();
      if (!token) {
        setAuthenticated(false);
        setChecking(false);
        return;
      }

      const bioEnabled = await getBiometricPreference();
      if (bioEnabled) {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        if (hasHardware) {
          const auth = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Unlock MiyxMoto Admin',
          });
          if (!auth.success) {
            setAuthenticated(false);
            setChecking(false);
            return;
          }
        }
      }

      try {
        await mobileFetch('/api/auth/me');
        setAuthenticated(true);
      } catch {
        setAuthenticated(false);
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    mobileFetch<{ counts: { paid: number; pendingPayment: number } }>('/api/admin/overview')
      .then((ov) => {
        const count = (ov.counts?.paid || 0) + (ov.counts?.pendingPayment || 0);
        setPendingBadge(count > 0 ? count : undefined);
      })
      .catch(() => {});

    (async () => {
      try {
        const { status } = await Notifications.requestPermissionsAsync();
        if (status === 'granted') {
          const tokenData = await Notifications.getExpoPushTokenAsync().catch(() => null);
          if (tokenData?.data) {
            await mobileFetch('/api/auth/device-token', {
              method: 'POST',
              body: JSON.stringify({
                token: tokenData.data,
                platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
              }),
            });
          }
        }
      } catch {
        // Push token registration is optional in local dev
      }
    })();

    const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
      const entityId = resp.notification.request.content.data?.entityId;
      if (typeof entityId === 'string') {
        setHighlightedOrderId(entityId);
      }
    });
    return () => sub.remove();
  }, [authenticated]);

  if (checking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#101010' }}>
        <ActivityIndicator size="large" color={BRAND_COLORS.accentRed} />
      </View>
    );
  }

  if (!authenticated) {
    return (
      <>
        <StatusBar style="light" />
        <LoginScreen onLoggedIn={() => setAuthenticated(true)} />
      </>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Tab.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: BRAND_COLORS.primaryMaroon, elevation: 0 },
          headerTintColor: BRAND_COLORS.white,
          headerTitleStyle: { fontWeight: '800', fontSize: 18 },
          tabBarActiveTintColor: BRAND_COLORS.primaryMaroon,
          tabBarInactiveTintColor: '#737373',
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
          tabBarStyle: {
            height: 64,
            paddingBottom: 8,
            paddingTop: 6,
            borderTopColor: '#E5E5E5',
            backgroundColor: '#FFFFFF',
          },
        }}
      >
        <Tab.Screen
          name="Overview"
          options={{
            title: 'MiyxMoto Overview',
            tabBarLabel: 'Overview',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="stats-chart" size={size} color={color} />
            ),
          }}
        >
          {({ navigation }) => (
            <OverviewScreen
              onJumpToOrders={() => navigation.navigate('Orders')}
            />
          )}
        </Tab.Screen>

        <Tab.Screen
          name="Orders"
          options={{
            title: 'Orders & Receipts',
            tabBarBadge: pendingBadge,
            tabBarBadgeStyle: { backgroundColor: BRAND_COLORS.accentRed, fontSize: 10 },
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="receipt" size={size} color={color} />
            ),
          }}
        >
          {() => <OrdersScreen highlightedOrderId={highlightedOrderId} />}
        </Tab.Screen>

        <Tab.Screen
          name="Catalog"
          component={CatalogScreen}
          options={{
            title: 'Catalog & Fields',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="grid" size={size} color={color} />
            ),
          }}
        />

        <Tab.Screen
          name="Settings"
          options={{
            title: 'Reviews & Settings',
            tabBarLabel: 'Settings',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="settings-sharp" size={size} color={color} />
            ),
          }}
        >
          {() => (
            <ReviewsSettingsScreen onLoggedOut={() => setAuthenticated(false)} />
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}
