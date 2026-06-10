import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  ScrollView, StatusBar, Platform,
} from 'react-native';
import { Divider } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { supabase } from '../lib/supabase';
import C from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';

// ── Helpers ───────────────────────────────────────────────────────────────────
function getInitials(str) {
  if (!str) return 'F';
  const parts = str.split(/[@.\s]+/).filter(Boolean);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function maskEmail(email) {
  if (!email) return 'farmer@zareedost.pk';
  if (email.length <= 28) return email;
  const [user, domain] = email.split('@');
  return `${user.slice(0, 10)}…@${domain}`;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const { t, isRTL, lang, setLang } = useLanguage();
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) setUser(session.user);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = () => {
    Alert.alert(
      t('logoutConfTitle'),
      t('logoutConfMsg'),
      [
        { text: t('logoutCancel'), style: 'cancel' },
        { text: t('logoutConfirm'), style: 'destructive', onPress: () => supabase.auth.signOut() },
      ]
    );
  };

  const handleToggleLang = () => {
    setLang(lang === 'en' ? 'ur' : 'en');
  };

  const email    = user?.email ?? '';
  const initials = getInitials(email || 'Farmer');
  const joined   = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-PK', { month: 'long', year: 'numeric' })
    : null;

  const MENU_SECTIONS = [
    {
      title: t('preferences'),
      items: [
        {
          icon: 'translate', label: t('language'), sub: 'English / اردو',
          iconBg: '#E3F2FD', iconColor: '#1565C0', onPress: handleToggleLang,
        },
        {
          icon: 'bell-ring-outline', label: t('notifications'), sub: t('notifDesc'),
          iconBg: '#FFF3E0', iconColor: '#E65100',
        },
      ],
    },
    {
      title: t('accountSection'),
      items: [
        {
          icon: 'shield-check-outline', label: t('dataPrivacy'), sub: t('dataPrivacyDesc'),
          iconBg: '#E8F5E9', iconColor: '#2E7D32',
        },
        {
          icon: 'cloud-sync-outline', label: t('syncBackup'), sub: t('syncBackupDesc'),
          iconBg: '#F3E5F5', iconColor: '#6A1B9A',
        },
      ],
    },
    {
      title: t('support'),
      items: [
        {
          icon: 'help-circle-outline', label: t('helpSupport'), sub: t('helpSupportDesc'),
          iconBg: '#E1F5FE', iconColor: '#0277BD',
        },
        {
          icon: 'information-outline', label: t('aboutApp'), sub: t('aboutAppDesc'),
          iconBg: '#FCE4EC', iconColor: '#AD1457',
        },
      ],
    },
  ];

  const STATS = [
    { icon: 'camera-outline',     label: t('scans'),     value: '—' },
    { icon: 'map-marker-outline', label: t('farmPins'), value: '—' },
    { icon: 'forum-outline',      label: t('posts'),     value: '—' },
  ];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.dark} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        
        {/* ── Hero Header ── */}
        <View style={styles.hero}>
          <View style={styles.heroBubble1} />
          <View style={styles.heroBubble2} />
          <View style={styles.avatarRing}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
            <View style={styles.verifiedBadge}>
              <MaterialCommunityIcons name="check-decagram" size={18} color="#4CAF50" />
            </View>
          </View>
          <Text style={styles.heroName}>{email ? maskEmail(email) : t('farmer')}</Text>
          <View style={[styles.heroTagRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <MaterialCommunityIcons name="sprout" size={13} color="rgba(255,255,255,0.8)" />
            <Text style={[styles.heroTag, isRTL ? { marginRight: 6 } : { marginLeft: 6 }]}>{t('verifiedUser')}</Text>
          </View>
          {joined && (
            <View style={[styles.joinedPill, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialCommunityIcons name="calendar-check-outline" size={13} color={C.primary} />
              <Text style={[styles.joinedText, isRTL ? { marginRight: 6 } : { marginLeft: 6 }]}>{t('joinedLabel')} {joined}</Text>
            </View>
          )}
        </View>

        {/* ── Stats Strip ── */}
        <View style={[styles.statsCard, isRTL && { flexDirection: 'row-reverse' }]}>
          {STATS.map((s, i) => (
            <React.Fragment key={i}>
              {i > 0 && <View style={styles.statDivider} />}
              <View style={styles.statItem}>
                <View style={styles.statIconWrap}>
                  <MaterialCommunityIcons name={s.icon} size={20} color={C.primary} />
                </View>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            </React.Fragment>
          ))}
        </View>

        {/* ── Menu Sections ── */}
        {MENU_SECTIONS.map((section, si) => (
          <View key={si} style={styles.section}>
            <Text style={[styles.sectionTitle, isRTL && { textAlign: 'right', marginRight: 4, fontFamily: undefined }]}>
              {section.title.toUpperCase()}
            </Text>
            <View style={styles.menuCard}>
              {section.items.map((item, ii) => (
                <React.Fragment key={ii}>
                  {ii > 0 && <Divider style={[styles.menuDivider, isRTL ? { marginRight: 64, marginLeft: 0 } : { marginLeft: 64 }]} />}
                  <TouchableOpacity style={[styles.menuRow, isRTL && { flexDirection: 'row-reverse' }]} activeOpacity={0.65} onPress={item.onPress}>
                    <View style={[styles.menuIconPill, { backgroundColor: item.iconBg }, isRTL ? { marginLeft: 14, marginRight: 0 } : { marginRight: 14 }]}>
                      <MaterialCommunityIcons name={item.icon} size={20} color={item.iconColor} />
                    </View>
                    <View style={styles.menuText}>
                      <Text style={[styles.menuLabel, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{item.label}</Text>
                      <Text style={[styles.menuSub, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{item.sub}</Text>
                    </View>
                    <MaterialCommunityIcons name={isRTL ? "chevron-left" : "chevron-right"} size={20} color="#C8C8C8" />
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>
          </View>
        ))}

        {/* ── Logout Button ── */}
        <TouchableOpacity style={[styles.logoutBtn, isRTL && { flexDirection: 'row-reverse' }]} onPress={handleLogout} activeOpacity={0.75}>
          <View style={[styles.logoutIconWrap, isRTL ? { marginLeft: 14, marginRight: 0 } : { marginRight: 14 }]}>
            <MaterialCommunityIcons name={isRTL ? "logout-variant" : "logout-variant"} size={20} color="#C62828" style={isRTL ? { transform: [{ scaleX: -1 }] } : {}} />
          </View>
          <Text style={[styles.logoutText, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{t('logout')}</Text>
        </TouchableOpacity>

        {/* ── Footer ── */}
        <View style={styles.footer}>
          <MaterialCommunityIcons name="sprout" size={14} color="#B0BEC5" />
          <Text style={styles.footerText}>  ZareeDost v2.0</Text>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F0F4F8' },
  scroll: { paddingBottom: 40 },

  hero: {
    backgroundColor: C.dark, alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 28 : 36, paddingBottom: 40, overflow: 'hidden',
  },
  heroBubble1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.04)', top: -60, right: -60 },
  heroBubble2: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -40, left: -30 },

  avatarRing: { position: 'relative', width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  avatar: { width: 86, height: 86, borderRadius: 43, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff', letterSpacing: 1 },
  verifiedBadge: { position: 'absolute', bottom: -2, right: -2, backgroundColor: '#fff', borderRadius: 14, padding: 3, elevation: 3 },

  heroName: { fontSize: 18, fontWeight: '700', color: '#fff', letterSpacing: 0.3, marginBottom: 4 },
  heroTagRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  heroTag:    { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  joinedPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  joinedText: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },

  statsCard: {
    flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 16, marginTop: -22,
    borderRadius: 18, paddingVertical: 18, elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 10,
  },
  statItem:    { flex: 1, alignItems: 'center' },
  statIconWrap: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  statValue:   { fontSize: 18, fontWeight: '700', color: C.primary },
  statLabel:   { fontSize: 11, color: '#9E9E9E', marginTop: 2 },
  statDivider: { width: 1, backgroundColor: '#F0F0F0', marginVertical: 8 },

  section: { marginTop: 24, marginHorizontal: 16 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: '#9E9E9E', letterSpacing: 1.2, marginBottom: 8, marginLeft: 4 },
  menuCard: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6 },
  menuDivider: { backgroundColor: '#F5F5F5' },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  menuIconPill: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  menuText:  { flex: 1 },
  menuLabel: { fontSize: 14, fontWeight: '600', color: '#212121' },
  menuSub:   { fontSize: 12, color: '#9E9E9E', marginTop: 2 },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 28,
    backgroundColor: '#FFF5F5', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 20, borderWidth: 1.5, borderColor: '#FFCDD2', elevation: 1,
  },
  logoutIconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#FFEBEE', justifyContent: 'center', alignItems: 'center' },
  logoutText: { flex: 1, fontSize: 15, fontWeight: '700', color: '#C62828' },

  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 32 },
  footerText: { fontSize: 11, color: '#B0BEC5' },
});
