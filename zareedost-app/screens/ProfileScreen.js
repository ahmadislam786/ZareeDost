import React from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Text, List, Avatar, Divider } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import C from '../constants/colors';

const MENU_ITEMS = [
  { icon: 'translate',         title: 'Language',              desc: 'English / اردو' },
  { icon: 'bell-outline',      title: 'Notifications',         desc: 'Disease alerts & price updates' },
  { icon: 'shield-check',      title: 'Data & Privacy',        desc: 'Secured by Supabase' },
  { icon: 'help-circle-outline', title: 'Help & Support',      desc: 'FAQs and contact' },
  { icon: 'information-outline', title: 'About ZareeDost',     desc: 'Version 2.0 — FYP 2026' },
];

export default function ProfileScreen() {
  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: () => supabase.auth.signOut() },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.avatarWrap}>
          <Avatar.Text size={80} label="F" style={{ backgroundColor: C.primary }} />
          <View style={styles.badge}>
            <MaterialCommunityIcons name="check-decagram" size={20} color={C.success} />
          </View>
        </View>
        <Text style={styles.name}>Farmer Account</Text>
        <View style={styles.tagRow}>
          <MaterialCommunityIcons name="sprout" size={14} color={C.primary} />
          <Text style={styles.tag}> Verified ZareeDost User</Text>
        </View>
      </View>

      {/* Stats Strip */}
      <View style={styles.statsStrip}>
        {[
          { icon: 'camera-outline', label: 'Scans Done', value: '—' },
          { icon: 'map-marker-outline', label: 'Farm Pins', value: '—' },
          { icon: 'forum-outline', label: 'Posts', value: '—' },
        ].map((s, i) => (
          <View key={i} style={styles.stat}>
            <MaterialCommunityIcons name={s.icon} size={20} color={C.primary} />
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Menu */}
      <View style={styles.menuCard}>
        {MENU_ITEMS.map((item, i) => (
          <React.Fragment key={i}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconWrap}>
                <MaterialCommunityIcons name={item.icon} size={20} color={C.primary} />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuDesc}>{item.desc}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#ccc" />
            </TouchableOpacity>
            {i < MENU_ITEMS.length - 1 && <Divider style={{ marginLeft: 56 }} />}
          </React.Fragment>
        ))}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <MaterialCommunityIcons name="logout" size={18} color={C.warning} />
        <Text style={styles.logoutText}> Logout</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>ZareeDost v2.0 · Built for Pakistani Farmers 🇵🇰</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },

  header: { backgroundColor: C.dark, alignItems: 'center', paddingTop: 30, paddingBottom: 28 },
  avatarWrap: { position: 'relative', marginBottom: 12 },
  badge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: '#fff', borderRadius: 12, padding: 2,
  },
  name:   { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  tagRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  tag:    { color: 'rgba(255,255,255,0.7)', fontSize: 13 },

  statsStrip: {
    flexDirection: 'row', backgroundColor: '#fff',
    marginHorizontal: 16, marginTop: -20,
    borderRadius: 16, padding: 16, elevation: 4,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8,
    justifyContent: 'space-around',
  },
  stat:      { alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: 'bold', color: C.primary, marginTop: 4 },
  statLabel: { fontSize: 11, color: '#888', marginTop: 2 },

  menuCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: 20,
    borderRadius: 16, overflow: 'hidden', elevation: 2,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  menuIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  menuText:  { flex: 1 },
  menuTitle: { fontSize: 14, fontWeight: '600', color: '#222' },
  menuDesc:  { fontSize: 12, color: '#888', marginTop: 2 },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginHorizontal: 16, marginTop: 20, padding: 16,
    backgroundColor: '#fff', borderRadius: 16,
    borderWidth: 1.5, borderColor: C.warning,
    elevation: 1,
  },
  logoutText: { color: C.warning, fontWeight: 'bold', fontSize: 15 },

  footer: { textAlign: 'center', color: '#aaa', fontSize: 11, marginTop: 20 },
});
