import React, { useState } from 'react';
import { View, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import MapView, { Polygon, Marker } from 'react-native-maps';
import { Text, ActivityIndicator } from 'react-native-paper';
import axios from 'axios';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import C from '../constants/colors';

const BACKEND_URL = 'https://equation-private-gradually.ngrok-free.dev';
const { width } = Dimensions.get('window');

export default function FarmScreen() {
  const [points, setPoints]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState(null);
  const [mapType, setMapType] = useState('hybrid');

  const calculateCentroid = () => {
    const lat = points.reduce((s, p) => s + p.latitude,  0) / points.length;
    const lon = points.reduce((s, p) => s + p.longitude, 0) / points.length;
    return { lat, lon };
  };

  const handleAnalyze = async () => {
    if (points.length < 3) return;
    setLoading(true);
    setResult(null);
    const { lat, lon } = calculateCentroid();
    try {
      const res = await axios.get(`${BACKEND_URL}/api/v1/land-analysis`, {
        params: { lat, lon },
        timeout: 20000,
        headers: { 'ngrok-skip-browser-warning': 'true' },
      });
      setResult(res.data);
    } catch (e) {
      alert('Analysis failed. Check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const statusLabel = () => {
    if (points.length === 0) return 'Tap the map to mark your field corners';
    if (points.length < 3)   return `${points.length} point${points.length > 1 ? 's' : ''} — need at least 3`;
    return `${points.length} points — field polygon drawn ✓`;
  };

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        style={StyleSheet.absoluteFill}
        mapType={mapType}
        initialRegion={{
          latitude: 30.3753, longitude: 69.3451,
          latitudeDelta: 5, longitudeDelta: 5,
        }}
        onPress={(e) => {
          if (loading) return;
          const coord = e.nativeEvent.coordinate;
          setPoints(prev => [...prev, coord]);
        }}
      >
        {/* Drawn polygon */}
        {points.length >= 3 && (
          <Polygon
            coordinates={points}
            fillColor="rgba(46,125,50,0.25)"
            strokeColor={C.primary}
            strokeWidth={2.5}
          />
        )}
        {/* Corner markers */}
        {points.map((p, i) => (
          <Marker
            key={i}
            coordinate={p}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.markerDot}>
              <Text style={styles.markerNum}>{i + 1}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      {/* Map type toggle */}
      <TouchableOpacity
        style={styles.mapTypeBtn}
        onPress={() => setMapType(t => t === 'hybrid' ? 'standard' : 'hybrid')}
      >
        <MaterialCommunityIcons
          name={mapType === 'hybrid' ? 'layers' : 'layers-outline'}
          size={20} color="#fff"
        />
      </TouchableOpacity>

      {/* Control panel */}
      <View style={styles.panel}>
        {/* Status bar */}
        <View style={styles.statusRow}>
          <MaterialCommunityIcons
            name={points.length >= 3 ? 'check-circle' : 'gesture-tap'}
            size={16}
            color={points.length >= 3 ? C.success : C.secondary}
          />
          <Text style={[styles.statusText, { color: points.length >= 3 ? C.success : '#555' }]}>
            {' '}{statusLabel()}
          </Text>
        </View>

        {/* Buttons */}
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.clearBtn, points.length === 0 && { opacity: 0.4 }]}
            onPress={() => { setPoints([]); setResult(null); }}
            disabled={points.length === 0}
          >
            <MaterialCommunityIcons name="close-circle-outline" size={18} color={C.warning} />
            <Text style={[styles.clearBtnText]}> Clear</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.analyzeBtn, (points.length < 3 || loading) && { opacity: 0.5 }]}
            onPress={handleAnalyze}
            disabled={points.length < 3 || loading}
          >
            {loading
              ? <ActivityIndicator animating color="#fff" size="small" />
              : <>
                  <MaterialCommunityIcons name="satellite-variant" size={18} color="#fff" />
                  <Text style={styles.analyzeBtnText}> Analyze Land</Text>
                </>
            }
          </TouchableOpacity>
        </View>

        {/* Result card */}
        {result && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <MaterialCommunityIcons name="sprout" size={22} color={C.primary} />
              <Text style={styles.cropTitle}> Best Crop: {result.crop}</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statBadge}>
                <MaterialCommunityIcons name="water" size={14} color="#1565C0" />
                <Text style={styles.statLabel}> {result.stats?.rainfall} mm/yr</Text>
              </View>
              <View style={styles.statBadge}>
                <MaterialCommunityIcons name="thermometer" size={14} color={C.warning} />
                <Text style={styles.statLabel}> {result.stats?.temp}°C avg</Text>
              </View>
              <View style={styles.statBadge}>
                <MaterialCommunityIcons name="water-percent" size={14} color={C.success} />
                <Text style={styles.statLabel}> {result.stats?.humidity}% RH</Text>
              </View>
            </View>
            <Text style={styles.resultNote}>
              ✳ Based on 3-year climate history + real-time satellite soil data
            </Text>
          </View>
        )}
      </View>

      {/* Full-screen loading overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <MaterialCommunityIcons name="satellite-variant" size={36} color={C.primary} />
            <Text style={styles.loadingTitle}>Analyzing Your Land</Text>
            <Text style={styles.loadingSub}>Fetching 3-year climate history...</Text>
            <ActivityIndicator animating color={C.primary} style={{ marginTop: 12 }} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  mapTypeBtn: {
    position: 'absolute', top: 16, right: 16,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 24, padding: 10,
  },

  markerDot: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: C.primary,
    borderWidth: 2, borderColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
  },
  markerNum: { color: '#fff', fontSize: 11, fontWeight: 'bold' },

  panel: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28,
    elevation: 20, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16,
  },

  statusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  statusText: { fontSize: 13, fontWeight: '600' },

  btnRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },

  clearBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 13, borderRadius: 14,
    borderWidth: 1.5, borderColor: C.warning,
  },
  clearBtnText: { color: C.warning, fontWeight: '700', fontSize: 14 },

  analyzeBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.primary, padding: 13, borderRadius: 14,
    elevation: 4, shadowColor: C.primary, shadowOpacity: 0.35, shadowRadius: 8,
  },
  analyzeBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  resultCard: {
    backgroundColor: '#F1F8E9', borderRadius: 16,
    padding: 14, marginTop: 12,
    borderLeftWidth: 4, borderLeftColor: C.primary,
  },
  resultHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  cropTitle:    { fontSize: 18, fontWeight: 'bold', color: C.dark },
  statsRow:     { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 10 },
  statBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, elevation: 1,
  },
  statLabel:   { fontSize: 12, color: '#333', fontWeight: '600' },
  resultNote:  { fontSize: 11, color: '#888', fontStyle: 'italic' },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: '#fff', borderRadius: 20,
    padding: 28, alignItems: 'center', width: width * 0.78,
  },
  loadingTitle: { fontSize: 17, fontWeight: 'bold', color: '#222', marginTop: 12 },
  loadingSub:   { color: '#888', fontSize: 13, marginTop: 6, textAlign: 'center' },
});
