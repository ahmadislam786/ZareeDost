import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, ScrollView, RefreshControl, TouchableOpacity
} from 'react-native';
import { Text } from 'react-native-paper';
import axios from 'axios';
import * as Location from 'expo-location';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import C from '../constants/colors';

const BACKEND_URL = 'https://equation-private-gradually.ngrok-free.dev';

const OFFLINE_DATA = {
  weather: {
    message: 'Heavy rainfall expected in the next 48 hours. Avoid irrigation and delay fertiliser application for Wheat crops.',
    alert_level: 'High', temp: 28, humidity: 82,
  },
  mandiRates: [
    { crop: 'Wheat',        price: 'PKR 4,200', icon: 'grain',          trend: '+2.3%' },
    { crop: 'Cotton',       price: 'PKR 8,500', icon: 'leaf',           trend: '+0.8%' },
    { crop: 'Maize',        price: 'PKR 3,100', icon: 'corn',           trend: '-1.2%' },
    { crop: 'Basmati Rice', price: 'PKR 6,800', icon: 'rice',           trend: '+3.1%' },
    { crop: 'Sugarcane',    price: 'PKR 2,200', icon: 'grass',          trend: '+0.5%' },
    { crop: 'Sunflower',    price: 'PKR 5,300', icon: 'flower-outline', trend: '-0.7%' },
  ],
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function HomeScreen() {
  const [loading, setLoading]       = useState(true);
  const [weatherData, setWeatherData] = useState(null);
  const [mandiRates, setMandiRates] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { loadOfflineData(); return; }
      const loc = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = loc.coords;
      const reqOpts = { headers: { 'ngrok-skip-browser-warning': 'true' } };
      const [wRes, mRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/v1/proactive-weather`, { params: { lat: latitude, lon: longitude, crop: 'Wheat' }, ...reqOpts }),
        axios.get(`${BACKEND_URL}/api/v1/mandi-rates`, reqOpts),
      ]);
      setWeatherData(wRes.data);
      setMandiRates(mRes.data);
    } catch (e) {
      loadOfflineData();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadOfflineData = () => {
    setWeatherData(OFFLINE_DATA.weather);
    setMandiRates(OFFLINE_DATA.mandiRates);
    setOfflineMode(true);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => { fetchData(); }, []);

  const isHigh     = weatherData?.alert_level === 'High';
  const alertColor  = isHigh ? C.warning  : C.success;
  const alertBg     = isHigh ? '#FFEBEE'  : '#E8F5E9';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={C.primary} />}
    >
      {/* ── Header Banner ── */}
      <View style={styles.banner}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}, Farmer 👨‍🌾</Text>
          <Text style={styles.bannerSub}>Your smart agricultural assistant</Text>
        </View>
        <MaterialCommunityIcons name="weather-partly-cloudy" size={44} color="rgba(255,255,255,0.85)" />
      </View>

      {/* ── Weather / Advisory Card ── */}
      {loading ? (
        <View style={styles.skeleton} />
      ) : (
        <View style={[styles.weatherCard, { backgroundColor: alertBg, borderLeftColor: alertColor }]}>
          <View style={styles.row}>
            <MaterialCommunityIcons name={isHigh ? 'alert-octagon' : 'check-circle'} size={28} color={alertColor} />
            <Text style={[styles.alertTitle, { color: alertColor }]}>
              {isHigh ? '⚠️ High Risk Alert' : '✅ Conditions Stable'}
            </Text>
          </View>
          <Text style={styles.alertText}>{weatherData?.message}</Text>
          <View style={styles.weatherPills}>
            <View style={styles.pill}>
              <MaterialCommunityIcons name="thermometer" size={14} color="#555" />
              <Text style={styles.pillText}> {weatherData?.temp}°C</Text>
            </View>
            <View style={styles.pill}>
              <MaterialCommunityIcons name="water-percent" size={14} color="#555" />
              <Text style={styles.pillText}> {weatherData?.humidity}%</Text>
            </View>
            {offlineMode && (
              <View style={[styles.pill, { backgroundColor: '#EFEBE9' }]}>
                <MaterialCommunityIcons name="wifi-off" size={14} color={C.secondary} />
                <Text style={[styles.pillText, { color: C.secondary }]}> Offline</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* ── Mandi Rates ── */}
      <View style={styles.sectionHeader}>
        <MaterialCommunityIcons name="store" size={18} color={C.primary} />
        <Text style={styles.sectionTitle}> Live Mandi Rates</Text>
        <Text style={styles.sectionUnit}>PKR / 40kg</Text>
      </View>

      <View style={styles.grid}>
        {(loading ? Array(6).fill(null) : mandiRates).map((item, i) => (
          loading ? (
            <View key={i} style={[styles.mandiCard, styles.skeletonCard]} />
          ) : (
            <View key={i} style={styles.mandiCard}>
              <View style={styles.mandiIconWrap}>
                <MaterialCommunityIcons name={item.icon || 'sprout'} size={22} color={C.primary} />
              </View>
              <Text style={styles.cropName}>{item.crop}</Text>
              <Text style={styles.priceText}>{item.price}</Text>
              {item.trend && (
                <Text style={[styles.trend, { color: item.trend?.startsWith('+') ? C.success : C.warning }]}>
                  {item.trend?.startsWith('+') ? '▲' : '▼'} {item.trend}
                </Text>
              )}
            </View>
          )
        ))}
      </View>

      {/* ── Offline Toggle ── */}
      <TouchableOpacity
        style={[styles.offlineBtn, { backgroundColor: offlineMode ? '#E8F5E9' : '#EFEBE9' }]}
        onPress={offlineMode ? () => { setOfflineMode(false); fetchData(); } : loadOfflineData}
      >
        <MaterialCommunityIcons name={offlineMode ? 'wifi' : 'wifi-off'} size={18} color={offlineMode ? C.primary : C.secondary} />
        <Text style={[styles.offlineBtnText, { color: offlineMode ? C.primary : C.secondary }]}>
          {offlineMode ? ' Switch to Live Data' : ' Demo / Offline Mode'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.footer}>Pull down to refresh  •  ZareeDost v1.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  content:   { paddingBottom: 30 },

  banner: {
    backgroundColor: '#1B5E20',
    padding: 22,
    paddingTop: 28,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting:   { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  bannerSub:  { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  weatherCard: {
    margin: 16,
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 5,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  row:        { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  alertTitle: { fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
  alertText:  { fontSize: 14, color: '#333', lineHeight: 21 },
  weatherPills: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  pill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, elevation: 1,
  },
  pillText: { fontSize: 12, color: '#555', fontWeight: '600' },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: C.primary, flex: 1 },
  sectionUnit:  { fontSize: 11, color: '#888' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 10 },
  mandiCard: {
    width: '46%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    marginHorizontal: '2%',
  },
  mandiIconWrap: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
  },
  cropName:  { fontSize: 12, color: C.textSecondary, fontWeight: '600' },
  priceText: { fontSize: 18, color: C.primary, fontWeight: 'bold', marginTop: 2 },
  trend:     { fontSize: 11, marginTop: 3, fontWeight: '600' },

  offlineBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginHorizontal: 16, marginTop: 20, padding: 14,
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)',
  },
  offlineBtnText: { fontSize: 14, fontWeight: '600' },

  skeleton: { height: 130, backgroundColor: '#ddd', margin: 16, borderRadius: 16 },
  skeletonCard: { backgroundColor: '#E0E0E0', height: 120 },
  footer: { textAlign: 'center', color: '#aaa', fontSize: 11, marginTop: 20 },
});