import * as React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider as PaperProvider, MD3LightTheme } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { View, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import C from './constants/colors';
import { supabase } from './lib/supabase';

import HomeScreen      from './screens/HomeScreen';
import ScannerScreen   from './screens/ScannerScreen';
import FarmScreen      from './screens/FarmScreen';
import CommunityScreen from './screens/CommunityScreen';
import ChatScreen      from './screens/ChatScreen';
import ProfileScreen   from './screens/ProfileScreen';
import AuthScreen      from './screens/AuthScreen';

const Tab = createBottomTabNavigator();

const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary:    C.primary,
    secondary:  C.secondary,
    background: C.bg,
    surface:    C.surface,
    onPrimary:  C.onPrimary,
    error:      C.warning,
  },
};

const TAB_ICONS = {
  Home:      { focused: 'home',          outline: 'home-outline' },
  Scanner:   { focused: 'camera',        outline: 'camera-outline' },
  'My Farm': { focused: 'map-marker',    outline: 'map-marker-outline' },
  Community: { focused: 'account-group', outline: 'account-group-outline' },
  Expert:    { focused: 'robot-excited', outline: 'robot-outline' },
  Profile:   { focused: 'account',       outline: 'account-outline' },
};

export default function App() {
  const [session, setSession]   = React.useState(undefined); // undefined = loading
  const [loading, setLoading]   = React.useState(true);

  React.useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });
    // Listen for auth changes (login / logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={styles.splash}>
        <MaterialCommunityIcons name="sprout" size={64} color={C.primary} />
        <ActivityIndicator color={C.primary} style={{ marginTop: 20 }} size="large" />
      </View>
    );
  }

  return (
    <PaperProvider theme={paperTheme}>
      <NavigationContainer>
        {!session ? (
          // ── Not logged in → show Auth screen ──
          <AuthScreen />
        ) : (
          // ── Logged in → show main app ──
          <Tab.Navigator
            screenOptions={({ route, navigation }) => ({
              headerShown: true,
              headerStyle: { backgroundColor: C.dark, elevation: 0, shadowOpacity: 0 },
              headerTintColor: C.onPrimary,
              headerTitleStyle: { fontWeight: 'bold', fontSize: 17, letterSpacing: 0.3 },

              // ── Back button on every screen except Home ──
              headerLeft: route.name !== 'Home'
                ? () => (
                    <TouchableOpacity
                      onPress={() => navigation.navigate('Home')}
                      style={styles.backBtn}
                    >
                      <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
                    </TouchableOpacity>
                  )
                : undefined,

              // ── Compact tab bar (icon-only, no overlap) ──
              tabBarStyle:          styles.tabBar,
              tabBarActiveTintColor:   C.primary,
              tabBarInactiveTintColor: '#B0B0B0',
              tabBarShowLabel:      false,           // hide labels to prevent overlap
              tabBarIcon: ({ color, focused }) => {
                const icons = {
                  Home:      { on: 'home',          off: 'home-outline' },
                  Scanner:   { on: 'camera',        off: 'camera-outline' },
                  'My Farm': { on: 'map-marker',    off: 'map-marker-outline' },
                  Community: { on: 'account-group', off: 'account-group-outline' },
                  Expert:    { on: 'robot-excited', off: 'robot-outline' },
                  Profile:   { on: 'account-circle',off: 'account-circle-outline' },
                };
                const ic = icons[route.name];
                return (
                  <View style={[styles.iconPill, focused && styles.iconPillActive]}>
                    <MaterialCommunityIcons
                      name={focused ? ic.on : ic.off}
                      color={color}
                      size={24}
                    />
                    {focused && <View style={styles.activeDot} />}
                  </View>
                );
              },
            })}
          >
            <Tab.Screen name="Home"      component={HomeScreen}      options={{ title: '🌾  ZareeDost Home' }} />
            <Tab.Screen name="Scanner"   component={ScannerScreen}   options={{ title: '🔬  Disease Scanner', headerStyle: { backgroundColor: '#111', elevation: 0, shadowOpacity: 0 } }} />
            <Tab.Screen name="My Farm"   component={FarmScreen}      options={{ title: '🗺️  My Farm' }} />
            <Tab.Screen name="Community" component={CommunityScreen} options={{ title: '👥  Community' }} />
            <Tab.Screen name="Expert"    component={ChatScreen}      options={{ title: '🤖  ZareeExpert AI' }} />
            <Tab.Screen name="Profile"   component={ProfileScreen}   options={{ title: '👤  My Profile' }} />
          </Tab.Navigator>

        )}
      </NavigationContainer>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },

  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 0,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    height: 60,
    paddingBottom: 4,
    paddingTop: 4,
  },

  // Icon-only pill (no text label — prevents overlap on 6 tabs)
  iconPill: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 36,
    borderRadius: 18,
  },
  iconPillActive: {
    backgroundColor: '#E8F5E9',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.primary,
    marginTop: 3,
  },

  // Back arrow in header
  backBtn: {
    marginLeft: 12,
    padding: 6,
    borderRadius: 20,
  },
});

