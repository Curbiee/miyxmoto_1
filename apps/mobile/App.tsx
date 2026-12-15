import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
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
  const [activeTab, setActiveTab] = useState<string>('Overview');
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);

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
        setActiveTab('Orders');
      }
    });
    return () => sub.remove();
  }, [authenticated]);

  if (checking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={BRAND_COLORS.primaryMaroon} />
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
          headerStyle: {
            backgroundColor: BRAND_COLORS.primaryMaroon,
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 3,
            borderBottomColor: BRAND_COLORS.accentRed,
          },
          headerTintColor: BRAND_COLORS.white,
          headerTitleStyle: { fontWeight: '800', fontSize: 17, letterSpacing: 0.2 },
          tabBarActiveTintColor: BRAND_COLORS.primaryMaroon,
          tabBarInactiveTintColor: '#8A8A8F',
          tabBarStyle: {
            height: 68,
            paddingBottom: 10,
            paddingTop: 8,
            borderTopWidth: 2,
            borderTopColor: '#EBC7CF',
            backgroundColor: BRAND_COLORS.white,
          },
          tabBarLabelStyle: { fontWeight: '800', fontSize: 10 },
        }}
      >
        <Tab.Screen
          name="Overview"
          options={{
            tabBarIcon: ({ color }) => (
              <Text style={{ color, fontWeight: '800' }}>◈</Text>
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
            tabBarIcon: ({ color }) => (
              <Text style={{ color, fontWeight: '800' }}>☰</Text>
            ),
          }}
        >
          {() => <OrdersScreen highlightedOrderId={highlightedOrderId} />}
        </Tab.Screen>

        <Tab.Screen
          name="Catalog"
          component={CatalogScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <Text style={{ color, fontWeight: '800' }}>⊞</Text>
            ),
          }}
        />

        <Tab.Screen
          name="Settings"
          options={{
            title: 'Reviews & Settings',
            tabBarIcon: ({ color }) => (
              <Text style={{ color, fontWeight: '800' }}>⚙</Text>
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
