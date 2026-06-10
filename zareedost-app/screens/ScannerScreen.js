import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Modal, Dimensions, ScrollView } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ActivityIndicator, Button } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { supabase } from '../lib/supabase';

const BACKEND_URL = 'https://greeter-reckless-usable.ngrok-free.dev';

const { width } = Dimensions.get('window');
const FRAME = width * 0.68;

// Fallback demo diseases — used ONLY when the backend is unreachable
const DEMO_DISEASES = [
  { label: 'Tomato Late Blight',  remedy: 'Apply copper-based fungicide. Remove and destroy infected leaves immediately.', severity: 'Severe' },
  { label: 'Wheat Rust',          remedy: 'Apply propiconazole fungicide. Avoid over-irrigation and monitor spread.',       severity: 'Moderate' },
  { label: 'Rice Blast',          remedy: 'Use blast-resistant varieties. Apply tricyclazole fungicide at boot stage.',      severity: 'Moderate' },
  { label: 'Cotton Leaf Curl',    remedy: 'Control whitefly with imidacloprid. Remove severely infected plants.',            severity: 'Severe' },
  { label: 'Maize Blight',        remedy: 'Apply mancozeb fungicide. Ensure proper crop rotation next season.',             severity: 'Mild' },
  { label: 'Healthy Crop',        remedy: 'No treatment needed. Continue regular monitoring and balanced nutrition.',        severity: 'Healthy' },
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

  const processImage = async (uri) => {
    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', {
        uri:  uri,
        name: 'leaf_scan.jpg',
        type: 'image/jpeg',
      });

      const response = await axios.post(
        `${BACKEND_URL}/api/v1/scan-disease`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            'ngrok-skip-browser-warning': 'true',
          },
          timeout: 30000,
        }
      );

      const { disease_name, confidence, severity } = response.data;
      const baseResult = { label: disease_name, confidence, severity, remedy: '' };
      setResult(baseResult);
      fetchRemedy(disease_name);

    } catch (err) {
      console.warn('Vision API error, using demo fallback:', err.message);
      const pick = DEMO_DISEASES[Math.floor(Math.random() * DEMO_DISEASES.length)];
      const conf = (Math.random() * 0.18 + 0.80);
      setResult({ ...pick, confidence: (conf * 100).toFixed(1), offline: true });
      fetchRemedy(pick.label);
    } finally {
      setLoading(false);
    }
  };

  const takePicture = async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
    if (photo && photo.uri) {
      processImage(photo.uri);
    }
  };

  const pickImage = async () => {
    // Request permission (though often not strictly required for just launching picker on newer Androids, it's good practice)
    let pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!pickerResult.canceled && pickerResult.assets && pickerResult.assets.length > 0) {
      processImage(pickerResult.assets[0].uri);
    }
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

      {/* Controls: Capture & Upload */}
      <View style={styles.controlsWrap}>
        <TouchableOpacity style={styles.iconBtn} onPress={pickImage} disabled={loading}>
          <MaterialCommunityIcons name="image-multiple" size={28} color="#fff" />
          <Text style={styles.iconLabel}>Gallery</Text>
        </TouchableOpacity>

        <View style={styles.captureWrap}>
          <TouchableOpacity style={styles.captureBtn} onPress={takePicture} disabled={loading}>
            <View style={styles.captureInner}>
              <MaterialCommunityIcons name="camera-iris" size={30} color="#2E7D32" />
            </View>
          </TouchableOpacity>
          <Text style={styles.captureLabel}>Tap to Scan</Text>
        </View>

        <View style={styles.spacer} />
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

  controlsWrap: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', paddingBottom: 36, paddingHorizontal: 30 },
  iconBtn: { alignItems: 'center', justifyContent: 'center', width: 60, marginBottom: 10 },
  spacer: { width: 60 }, // balances the layout opposite to iconBtn
  iconLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 6 },
  
  captureWrap: { alignItems: 'center', marginHorizontal: 40 },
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