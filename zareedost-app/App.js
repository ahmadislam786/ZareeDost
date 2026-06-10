import * as React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider as PaperProvider, MD3LightTheme } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  View, StyleSheet, ActivityIndicator, TouchableOpacity,
  Modal, Text, I18nManager,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import C from './constants/colors';
import { supabase } from './lib/supabase';
import { LanguageProvider, useLanguage, LANG_SEEN_KEY } from './context/LanguageContext';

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

// ── Language Selection Modal ──────────────────────────────────────────────────
function LanguageModal({ visible, onSelect }) {
  const [selected, setSelected] = React.useState(null);

  const options = [
    { code: 'en', label: 'English', sub: 'Continue in English', flag: '🇬🇧' },
    { code: 'ur', label: 'اردو',    sub: 'اردو میں جاری رکھیں',  flag: '🇵🇰' },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={mStyles.overlay}>
        <View style={mStyles.card}>
          {/* Icon */}
          <View style={mStyles.iconCircle}>
            <MaterialCommunityIcons name="sprout" size={32} color="#fff" />
          </View>

          <Text style={mStyles.title}>Select Language</Text>
          <Text style={mStyles.titleUrdu}>زبان منتخب کریں</Text>
          <Text style={mStyles.sub}>Choose your preferred language for ZareeDost</Text>

          {/* Options */}
          {options.map(opt => (
            <TouchableOpacity
              key={opt.code}
              style={[mStyles.option, selected === opt.code && mStyles.optionSelected]}
              onPress={() => setSelected(opt.code)}
              activeOpacity={0.8}
            >
              <Text style={mStyles.optFlag}>{opt.flag}</Text>
              <View style={mStyles.optText}>
                <Text style={[mStyles.optLabel, selected === opt.code && mStyles.optLabelSelected]}>
                  {opt.label}
                </Text>
                <Text style={[
                  mStyles.optSub,
                  opt.code === 'ur' && { textAlign: 'right', fontFamily: undefined },
                ]}>
                  {opt.sub}
                </Text>
              </View>
              {selected === opt.code && (
                <MaterialCommunityIcons name="check-circle" size={22} color={C.primary} />
              )}
            </TouchableOpacity>
          ))}

          {/* Continue */}
          <TouchableOpacity
            style={[mStyles.continueBtn, !selected && { opacity: 0.4 }]}
            onPress={() => selected && onSelect(selected)}
            disabled={!selected}
          >
            <Text style={mStyles.continueBtnText}>
              {selected === 'ur' ? 'جاری رکھیں' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ── Main App (inner — has access to LanguageContext) ─────────────────────────
function AppInner() {
  const { setLang, langReady } = useLanguage();
  const [session, setSession]         = React.useState(undefined);
  const [loadingAuth, setLoadingAuth] = React.useState(true);
  const [showLangModal, setShowLangModal] = React.useState(false);

  React.useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingAuth(false);
    }).catch(err => {
      console.warn('Supabase auth check failed:', err.message);
      setSession(null);
      setLoadingAuth(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      // Show language modal on first login
      if (session) {
        SecureStore.getItemAsync(LANG_SEEN_KEY)
          .then(seen => { if (!seen) setShowLangModal(true); })
          .catch(() => {});
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLangSelect = async (code) => {
    await setLang(code);
    await SecureStore.setItemAsync(LANG_SEEN_KEY, 'true');
    setShowLangModal(false);
  };

  if (loadingAuth || !langReady) {
    return (
      <View style={styles.splash}>
        <MaterialCommunityIcons name="sprout" size={64} color={C.primary} />
        <ActivityIndicator color={C.primary} style={{ marginTop: 20 }} size="large" />
      </View>
    );
  }

  return (
    <>
      <NavigationContainer>
        {!session ? (
          <AuthScreen />
        ) : (
          <Tab.Navigator
            screenOptions={({ route, navigation }) => ({
              headerShown: true,
              headerStyle: { backgroundColor: C.dark, elevation: 0, shadowOpacity: 0 },
              headerTintColor: C.onPrimary,
              headerTitleStyle: { fontWeight: 'bold', fontSize: 17, letterSpacing: 0.3 },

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

              tabBarStyle:             styles.tabBar,
              tabBarActiveTintColor:   C.primary,
              tabBarInactiveTintColor: '#B0B0B0',
              tabBarShowLabel:         false,
              tabBarIcon: ({ color, focused }) => {
                const icons = {
                  Home:      { on: 'home',           off: 'home-outline' },
                  Scanner:   { on: 'camera',         off: 'camera-outline' },
                  'My Farm': { on: 'map-marker',     off: 'map-marker-outline' },
                  Community: { on: 'account-group',  off: 'account-group-outline' },
                  Expert:    { on: 'robot-excited',  off: 'robot-outline' },
                  Profile:   { on: 'account-circle', off: 'account-circle-outline' },
                };
                const ic = icons[route.name];
                return (
                  <View style={[styles.iconPill, focused && styles.iconPillActive]}>
                    <MaterialCommunityIcons name={focused ? ic.on : ic.off} color={color} size={24} />
                    {focused && <View style={styles.activeDot} />}
                  </View>
                );
              },
            })}
          >
            <Tab.Screen name="Home"      component={HomeScreen}      options={{ title: '🌾  ZareeDost' }} />
            <Tab.Screen name="Scanner"   component={ScannerScreen}   options={{ title: '🔬  Disease Scanner', headerStyle: { backgroundColor: '#111', elevation: 0, shadowOpacity: 0 } }} />
            <Tab.Screen name="My Farm"   component={FarmScreen}      options={{ title: '🗺️  My Farm' }} />
            <Tab.Screen name="Community" component={CommunityScreen} options={{ title: '👥  Community' }} />
            <Tab.Screen name="Expert"    component={ChatScreen}      options={{ title: '🤖  ZareeExpert AI' }} />
            <Tab.Screen name="Profile"   component={ProfileScreen}   options={{ title: '👤  My Profile' }} />
          </Tab.Navigator>
        )}
      </NavigationContainer>

      {/* Language Modal — shown once on first login */}
      <LanguageModal visible={showLangModal} onSelect={handleLangSelect} />
    </>
  );
}

// ── Root Export ───────────────────────────────────────────────────────────────
export default function App() {
  return (
    <PaperProvider theme={paperTheme}>
      <LanguageProvider>
        <AppInner />
      </LanguageProvider>
    </PaperProvider>
  );
}

// ── Language Modal Styles ─────────────────────────────────────────────────────
const mStyles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24,
  },
  card: {
    backgroundColor: '#fff', borderRadius: 24,
    padding: 28, width: '100%', alignItems: 'center',
    elevation: 20, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20,
  },
  iconCircle: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: C.primary,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 18,
    elevation: 6, shadowColor: C.primary, shadowOpacity: 0.4, shadowRadius: 10,
  },
  title:      { fontSize: 22, fontWeight: '800', color: '#111', letterSpacing: 0.3 },
  titleUrdu:  { fontSize: 20, fontWeight: '700', color: '#1B5E20', marginTop: 2, marginBottom: 6 },
  sub:        { fontSize: 13, color: '#888', textAlign: 'center', marginBottom: 24, lineHeight: 19 },

  option: {
    width: '100%', flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#E0E0E0',
    borderRadius: 16, padding: 14, marginBottom: 12,
    backgroundColor: '#FAFAFA',
  },
  optionSelected: { borderColor: C.primary, backgroundColor: '#F1F8E9' },
  optFlag:        { fontSize: 26, marginRight: 14 },
  optText:        { flex: 1 },
  optLabel:       { fontSize: 17, fontWeight: '700', color: '#333' },
  optLabelSelected: { color: C.primary },
  optSub:         { fontSize: 12, color: '#888', marginTop: 2 },

  continueBtn: {
    width: '100%', backgroundColor: C.primary,
    padding: 16, borderRadius: 14, alignItems: 'center', marginTop: 4,
    elevation: 3, shadowColor: C.primary, shadowOpacity: 0.3, shadowRadius: 8,
  },
  continueBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});

// ── App Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  splash: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },

  tabBar: {
    backgroundColor: '#FFFFFF', borderTopWidth: 0,
    elevation: 16, shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.07, shadowRadius: 10,
    height: 60, paddingBottom: 4, paddingTop: 4,
  },
  iconPill: {
    alignItems: 'center', justifyContent: 'center',
    width: 44, height: 36, borderRadius: 18,
  },
  iconPillActive: { backgroundColor: '#E8F5E9' },
  activeDot: {
    width: 4, height: 4, borderRadius: 2,
    backgroundColor: C.primary, marginTop: 3,
  },
  backBtn: { marginLeft: 12, padding: 6, borderRadius: 20 },
});
