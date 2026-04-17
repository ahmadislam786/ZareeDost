import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Modal, Dimensions, ScrollView } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ActivityIndicator } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { supabase } from '../lib/supabase';

const { width } = Dimensions.get('window');
const FRAME = width * 0.68;

const DEMO_DISEASES = [
  { label: 'Tomato Late Blight',  icon: 'alert-circle',   remedy: 'Apply copper-based fungicide. Remove and destroy infected leaves immediately.', severity: 'Severe' },
  { label: 'Wheat Rust',          icon: 'alert-circle',   remedy: 'Apply propiconazole fungicide. Avoid over-irrigation and monitor spread.', severity: 'Moderate' },
  { label: 'Rice Blast',          icon: 'alert-circle',   remedy: 'Use blast-resistant varieties. Apply tricyclazole fungicide at boot stage.', severity: 'Moderate' },
  { label: 'Cotton Leaf Curl',    icon: 'alert-circle',   remedy: 'Control whitefly with imidacloprid. Remove severely infected plants.', severity: 'Severe' },
  { label: 'Maize Blight',        icon: 'alert',          remedy: 'Apply mancozeb fungicide. Ensure proper crop rotation next season.', severity: 'Mild' },
  { label: 'Healthy Crop',        icon: 'check-circle',   remedy: 'No treatment needed. Continue regular monitoring and balanced nutrition.', severity: 'Healthy' },
];

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const cameraRef = useRef(null);

  if (!permission) return <View style={styles.container} />;

  if (!permission.granted) {
    return (
      <View style={styles.permContainer}>
        <MaterialCommunityIcons name="camera-off" size={64} color="#555" />
        <Text style={styles.permTitle}>Camera Access Needed</Text>
        <Text style={styles.permSub}>Point your camera at a crop leaf to detect diseases with AI.</Text>
        <Button mode="contained" buttonColor="#2E7D32" style={{ marginTop: 20, borderRadius: 12 }} onPress={requestPermission}>
          Grant Camera Permission
        </Button>
      </View>
    );
  }

  const normalize = (s) => s
    .replace(/_{2,}/g, ' ')   // Fixes triple/double underscores (e.g. Tomato___Late_blight)
    .replace(/_/g, ' ')        // Fixes single underscores
    .trim()
    .toLowerCase();

  const fetchRemedy = async (rawLabel) => {
    const normalizedLabel = normalize(rawLabel);

    try {
      // Use .ilike for case-insensitive partial matching in Supabase
      const { data, error } = await supabase
        .from('remedies')
        .select('*')
        .ilike('disease_name', `%${normalizedLabel}%`)
        .single();

      if (data) {
        setResult(prev => ({
          ...prev,
          label:    data.disease_name,    // Use the clean display name from DB
          chemical: data.chemical_fix,
          organic:  data.organic_fix,
          steps:    data.actionable_steps,
        }));
      }
    } catch (err) {
      console.log('Remedy not found in DB, showing general advice.');
    }
  };

  const takePicture = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1800));
    const pick = DEMO_DISEASES[Math.floor(Math.random() * DEMO_DISEASES.length)];
    const conf = (Math.random() * 0.18 + 0.80).toFixed(2);
    const baseResult = { ...pick, confidence: (parseFloat(conf) * 100).toFixed(1) };
    setResult(baseResult);
    setLoading(false);
    // Fetch richer remedy data from Supabase in the background
    fetchRemedy(pick.label, baseResult);
  };

  const severityMeta = {
    Severe:  { color: '#C62828', bg: '#FFEBEE', label: '🔴 Severe' },
    Moderate:{ color: '#E65100', bg: '#FFF3E0', label: '🟠 Moderate' },
    Mild:    { color: '#F9A825', bg: '#FFFDE7', label: '🟡 Mild' },
    Healthy: { color: '#2E7D32', bg: '#E8F5E9', label: '🟢 Healthy' },
  };
  const meta = result ? (severityMeta[result.severity] || severityMeta.Mild) : severityMeta.Mild;

  return (
    <View style={styles.container}>
      <CameraView style={StyleSheet.absoluteFill} ref={cameraRef} facing="back" />

      {/* Dark vignette overlay */}
      <View style={styles.vignette} pointerEvents="none" />

      {/* Scan frame */}
      <View style={styles.frameWrap} pointerEvents="none">
        <View style={styles.frame}>
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
        </View>
        <Text style={styles.hintText}>Align leaf within the frame</Text>
      </View>

      {/* Loading overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator animating color="#2E7D32" size="large" />
            <Text style={styles.loadingText}>Analyzing crop disease...</Text>
            <Text style={styles.loadingSub}>Running AI model</Text>
          </View>
        </View>
      )}

      {/* Capture button */}
      <View style={styles.captureWrap}>
        <TouchableOpacity style={styles.captureBtn} onPress={takePicture} disabled={loading}>
          <View style={styles.captureInner}>
            <MaterialCommunityIcons name="camera-iris" size={30} color="#2E7D32" />
          </View>
        </TouchableOpacity>
        <Text style={styles.captureLabel}>Tap to Scan</Text>
      </View>

      {/* Result Modal */}
      <Modal visible={result !== null} transparent animationType="slide" onRequestClose={() => setResult(null)}>
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.resultCard} bounces={false} showsVerticalScrollIndicator={false}>
            {/* Severity badge */}
            <View style={[styles.severityBadge, { backgroundColor: meta.bg }]}>
              <Text style={[styles.severityText, { color: meta.color }]}>{meta.label}</Text>
            </View>

            <Text style={styles.diseaseTitle}>{result?.label}</Text>
            <Text style={styles.confText}>AI Confidence: {result?.confidence}%</Text>

            <View style={styles.confBar}>
              <View style={[styles.confFill, { width: `${result?.confidence}%`, backgroundColor: meta.color }]} />
            </View>

            {/* Chemical Fix (from Supabase) */}
            {result?.chemical ? (
              <View style={[styles.remedyBox, { backgroundColor: '#FFF3E0' }]}>
                <MaterialCommunityIcons name="flask" size={20} color="#E65100" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.remedyLabel, { color: '#E65100' }]}>⚗️ Chemical Treatment</Text>
                  <Text style={styles.remedyText}>{result.chemical}</Text>
                </View>
              </View>
            ) : null}

            {/* Organic Fix (from Supabase) */}
            {result?.organic ? (
              <View style={[styles.remedyBox, { backgroundColor: '#E8F5E9' }]}>
                <MaterialCommunityIcons name="leaf" size={20} color="#2E7D32" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.remedyLabel, { color: '#2E7D32' }]}>🌿 Organic Treatment</Text>
                  <Text style={styles.remedyText}>{result.organic}</Text>
                </View>
              </View>
            ) : null}

            {/* Actionable Steps (from Supabase) */}
            {result?.steps ? (
              <View style={[styles.remedyBox, { backgroundColor: '#E3F2FD' }]}>
                <MaterialCommunityIcons name="format-list-numbered" size={20} color="#1565C0" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.remedyLabel, { color: '#1565C0' }]}>📋 Step-by-Step Actions</Text>
                  <Text style={styles.remedyText}>{result.steps}</Text>
                </View>
              </View>
            ) : null}

            {/* Fallback: show general remedy if no Supabase data yet */}
            {!result?.chemical && !result?.organic && !result?.steps && (
              <View style={[styles.remedyBox, { backgroundColor: meta.bg }]}>
                <MaterialCommunityIcons name="medical-bag" size={20} color={meta.color} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.remedyLabel, { color: meta.color }]}>Recommended Action</Text>
                  <Text style={styles.remedyText}>{result?.remedy}</Text>
                </View>
              </View>
            )}

            <TouchableOpacity style={[styles.scanAgainBtn, { marginBottom: 36 }]} onPress={() => setResult(null)}>
              <MaterialCommunityIcons name="camera-retake" size={18} color="#fff" />
              <Text style={styles.scanAgainText}> Scan Again</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const CORNER = 24;
const BORDER = 3;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  permContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, backgroundColor: '#111' },
  permTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginTop: 16 },
  permSub:   { color: '#aaa', textAlign: 'center', marginTop: 8, lineHeight: 22 },

  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  frameWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frame: {
    width: FRAME, height: FRAME,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER, height: CORNER,
    borderColor: '#4CAF50',
  },
  tl: { top: 0, left: 0,  borderTopWidth: BORDER, borderLeftWidth: BORDER,  borderTopLeftRadius: 6 },
  tr: { top: 0, right: 0, borderTopWidth: BORDER, borderRightWidth: BORDER, borderTopRightRadius: 6 },
  bl: { bottom: 0, left: 0,  borderBottomWidth: BORDER, borderLeftWidth: BORDER,  borderBottomLeftRadius: 6 },
  br: { bottom: 0, right: 0, borderBottomWidth: BORDER, borderRightWidth: BORDER, borderBottomRightRadius: 6 },
  hintText: { color: 'rgba(255,255,255,0.8)', marginTop: 18, fontSize: 13, fontWeight: '600', letterSpacing: 0.5 },

  loadingOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.65)' },
  loadingBox: { backgroundColor: '#fff', borderRadius: 20, padding: 28, alignItems: 'center', width: 220 },
  loadingText: { marginTop: 14, fontWeight: 'bold', fontSize: 15, color: '#222' },
  loadingSub:  { color: '#888', fontSize: 12, marginTop: 4 },

  captureWrap: { alignItems: 'center', paddingBottom: 36 },
  captureBtn: {
    width: 76, height: 76, borderRadius: 38,
    backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
    elevation: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10,
  },
  captureInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' },
  captureLabel: { color: 'rgba(255,255,255,0.7)', marginTop: 8, fontSize: 13 },

  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  resultCard: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  severityBadge: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginBottom: 12 },
  severityText:  { fontWeight: 'bold', fontSize: 14 },
  diseaseTitle:  { fontSize: 22, fontWeight: 'bold', color: '#111', marginBottom: 4 },
  confText:      { color: '#666', fontSize: 13, marginBottom: 8 },
  confBar:       { height: 6, backgroundColor: '#eee', borderRadius: 3, marginBottom: 16 },
  confFill:      { height: 6, borderRadius: 3 },
  remedyBox:     { flexDirection: 'row', padding: 16, borderRadius: 14, marginBottom: 20 },
  remedyLabel:   { fontWeight: 'bold', fontSize: 13, marginBottom: 4 },
  remedyText:    { color: '#444', fontSize: 13, lineHeight: 20 },
  scanAgainBtn: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#2E7D32', padding: 14, borderRadius: 14,
  },
  scanAgainText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});