import React, { useState, useEffect } from 'react';
import {
  StyleSheet, View, ScrollView, RefreshControl, TouchableOpacity
} from 'react-native';
import { Text } from 'react-native-paper';
import axios from 'axios';
import * as Location from 'expo-location';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import C from '../constants/colors';
import { useLanguage } from '../context/LanguageContext';

const BACKEND_URL = 'https://greeter-reckless-usable.ngrok-free.dev';

export default function HomeScreen() {
  const { t, isRTL } = useLanguage();
  const [loading, setLoading]       = useState(true);
  const [weatherData, setWeatherData] = useState(null);
  const [mandiRates, setMandiRates] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return t('goodMorning');
    if (h < 17) return t('goodAfternoon');
    return t('goodEvening');
  };

  const OFFLINE_DATA = {
    weather: {
      message: 'Heavy rainfall expected in the next 48 hours. Avoid irrigation and delay fertiliser application for Wheat crops.',
      alert_level: 'High', temp: 28, humidity: 82,
      forecast_summary: { rust_risk_days: 0, heat_stress_days: 0, high_rain_days: 2, safe_days: 13 },
      spray_schedule: [
        { day: 'Mon, 19 May', action: 'skip', reason: 'Heavy rain (12mm) — spray ineffective', color: 'blue' },
        { day: 'Tue, 20 May', action: 'safe', reason: 'Conditions stable — monitor regularly', color: 'green' }
      ]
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
      setOfflineMode(false);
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
      <View style={[styles.banner, isRTL && { flexDirection: 'row-reverse' }]}>
        <View style={isRTL && { alignItems: 'flex-end' }}>
          <Text style={[styles.greeting, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{getGreeting()}, {t('farmer')} 👨‍🌾</Text>
          <Text style={[styles.bannerSub, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{t('smartAssistant')}</Text>
        </View>
        <MaterialCommunityIcons name="weather-partly-cloudy" size={44} color="rgba(255,255,255,0.85)" />
      </View>

      {/* ── Weather / Advisory Card ── */}
      {loading ? (
        <View style={styles.skeleton} />
      ) : (
        <View style={[styles.weatherCard, { backgroundColor: alertBg }, isRTL ? { borderRightWidth: 5, borderRightColor: alertColor } : { borderLeftWidth: 5, borderLeftColor: alertColor }]}>
          <View style={[styles.row, isRTL && { flexDirection: 'row-reverse' }]}>
            <MaterialCommunityIcons name={isHigh ? 'alert-octagon' : 'check-circle'} size={28} color={alertColor} />
            <Text style={[styles.alertTitle, { color: alertColor }, isRTL ? { marginRight: 8 } : { marginLeft: 8 }]}>
              {isHigh ? `⚠️ ${t('highRiskAlert')}` : `✅ ${t('conditionsStable')}`}
            </Text>
          </View>
          <Text style={[styles.alertText, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{weatherData?.message}</Text>
          <View style={[styles.weatherPills, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.pill, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialCommunityIcons name="thermometer" size={14} color="#555" />
              <Text style={styles.pillText}> {weatherData?.temp}°C</Text>
            </View>
            <View style={[styles.pill, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialCommunityIcons name="water-percent" size={14} color="#555" />
              <Text style={styles.pillText}> {weatherData?.humidity}%</Text>
            </View>
            {offlineMode && (
              <View style={[styles.pill, { backgroundColor: '#EFEBE9' }, isRTL && { flexDirection: 'row-reverse' }]}>
                <MaterialCommunityIcons name="wifi-off" size={14} color={C.secondary} />
                <Text style={[styles.pillText, { color: C.secondary }]}> {t('offlineMode')}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* ── 15-Day Spray Schedule ── */}
      {!loading && weatherData?.spray_schedule && (
        <>
          <View style={[styles.sectionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <MaterialCommunityIcons name="calendar-clock" size={18} color={C.primary} />
            <Text style={[styles.sectionTitle, isRTL ? { marginRight: 8, textAlign: 'right' } : { marginLeft: 8 }]}>{t('spraySchedule')}</Text>
          </View>
          
          {/* Summary Row */}
          <View style={[styles.summaryRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: C.warning }]}>{weatherData.forecast_summary?.rust_risk_days}</Text>
              <Text style={styles.summaryLabel}>{t('rustRiskDays')}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: '#1565C0' }]}>{weatherData.forecast_summary?.high_rain_days}</Text>
              <Text style={styles.summaryLabel}>{t('highRainDays')}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryVal, { color: C.success }]}>{weatherData.forecast_summary?.safe_days}</Text>
              <Text style={styles.summaryLabel}>{t('safeSprayDays')}</Text>
            </View>
          </View>

          {/* Schedule List */}
          <View style={styles.scheduleList}>
            {weatherData.spray_schedule.map((day, i) => {
              const bg = day.color === 'red' ? '#FFEBEE' : day.color === 'yellow' ? '#FFF8E1' : day.color === 'blue' ? '#E3F2FD' : day.color === 'orange' ? '#FFF3E0' : '#E8F5E9';
              const border = day.color === 'red' ? '#FFCDD2' : day.color === 'yellow' ? '#FFECB3' : day.color === 'blue' ? '#BBDEFB' : day.color === 'orange' ? '#FFE0B2' : '#C8E6C9';
              const icon = day.action === 'spray' ? 'spray' : day.action === 'skip' ? 'water-off' : day.action === 'heat' ? 'white-balance-sunny' : day.action === 'monitor' ? 'eye-outline' : 'check-all';
              
              const actionText = day.action === 'spray' ? t('actionSpray') : day.action === 'skip' ? t('actionSkip') : day.action === 'heat' ? t('actionHeat') : day.action === 'monitor' ? t('actionMonitor') : t('actionSafe');

              return (
                <View key={i} style={[styles.scheduleCard, { backgroundColor: bg, borderColor: border }]}>
                  <View style={[styles.scheduleHeader, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.scheduleDay}>{day.day}</Text>
                    <View style={[styles.actionBadge, isRTL && { flexDirection: 'row-reverse' }]}>
                      <MaterialCommunityIcons name={icon} size={14} color="#333" />
                      <Text style={[styles.actionText, isRTL ? { marginRight: 4 } : { marginLeft: 4 }]}>{actionText}</Text>
                    </View>
                  </View>
                  <Text style={[styles.scheduleReason, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{day.reason}</Text>
                  {day.product && (
                    <Text style={[styles.scheduleProduct, isRTL && { textAlign: 'right', fontFamily: undefined }]}>💊 {day.product}</Text>
                  )}
                </View>
              );
            })}
          </View>
        </>
      )}

      {/* ── Mandi Rates ── */}
      <View style={[styles.sectionHeader, isRTL && { flexDirection: 'row-reverse' }]}>
        <MaterialCommunityIcons name="store" size={18} color={C.primary} />
        <Text style={[styles.sectionTitle, isRTL ? { marginRight: 8, textAlign: 'right' } : { marginLeft: 8 }]}>{t('liveMandiRates')}</Text>
        <Text style={styles.sectionUnit}>{t('perUnit')}</Text>
      </View>

      <View style={[styles.grid, isRTL && { flexDirection: 'row-reverse' }]}>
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
                <Text style={[styles.trend, { color: item.trend?.startsWith('+') ? C.success : C.warning }, isRTL && { textAlign: 'right' }]}>
                  {item.trend?.startsWith('+') ? '▲' : '▼'} {item.trend}
                </Text>
              )}
            </View>
          )
        ))}
      </View>

      {/* ── Offline Toggle ── */}
      <TouchableOpacity
        style={[styles.offlineBtn, { backgroundColor: offlineMode ? '#E8F5E9' : '#EFEBE9' }, isRTL && { flexDirection: 'row-reverse' }]}
        onPress={offlineMode ? () => { setOfflineMode(false); fetchData(); } : loadOfflineData}
      >
        <MaterialCommunityIcons name={offlineMode ? 'wifi' : 'wifi-off'} size={18} color={offlineMode ? C.primary : C.secondary} />
        <Text style={[styles.offlineBtnText, { color: offlineMode ? C.primary : C.secondary }, isRTL ? { marginRight: 8 } : { marginLeft: 8 }]}>
          {offlineMode ? t('switchToLive') : t('offlineMode')}
        </Text>
      </TouchableOpacity>

      <Text style={styles.footer}>{t('pullToRefresh')}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F8E9' },
  content:   { paddingBottom: 30 },

  banner: {
    backgroundColor: '#1B5E20',
    padding: 22, paddingTop: 28,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  greeting:   { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  bannerSub:  { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  weatherCard: {
    margin: 16, borderRadius: 16, padding: 16,
    elevation: 3, shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 8,
  },
  row:        { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  alertTitle: { fontSize: 16, fontWeight: 'bold' },
  alertText:  { fontSize: 14, color: '#333', lineHeight: 21 },
  weatherPills: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  pill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, elevation: 1,
  },
  pillText: { fontSize: 12, color: '#555', fontWeight: '600' },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 12, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: C.primary, flex: 1 },
  sectionUnit:  { fontSize: 11, color: '#888' },

  summaryRow: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12, backgroundColor: '#fff', borderRadius: 12, padding: 12, elevation: 1 },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryVal: { fontSize: 18, fontWeight: 'bold' },
  summaryLabel: { fontSize: 10, color: '#888', marginTop: 2, textAlign: 'center' },

  scheduleList: { paddingHorizontal: 16, gap: 10, marginBottom: 10 },
  scheduleCard: { padding: 12, borderRadius: 12, borderWidth: 1 },
  scheduleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  scheduleDay: { fontSize: 13, fontWeight: 'bold', color: '#333' },
  actionBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.6)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  actionText: { fontSize: 11, fontWeight: '700', color: '#333' },
  scheduleReason: { fontSize: 13, color: '#444', lineHeight: 18 },
  scheduleProduct: { fontSize: 12, fontWeight: '600', color: '#D32F2F', marginTop: 4 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 10 },
  mandiCard: {
    width: '46%', backgroundColor: '#fff', borderRadius: 16, padding: 14,
    elevation: 3, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, marginHorizontal: '2%',
  },
  mandiIconWrap: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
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