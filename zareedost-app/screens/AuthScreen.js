import React, { useState } from 'react';
import {
  View, StyleSheet, KeyboardAvoidingView,
  Platform, TouchableOpacity, Image,
} from 'react-native';
import { TextInput, Text, ActivityIndicator } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import C from '../constants/colors';

export default function AuthScreen() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [isLogin, setIsLogin]   = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [message, setMessage]   = useState('');

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      setMessage('Please enter email and password.');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setMessage(error.message);
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) setMessage(error.message);
        else setMessage('✅ Account created! Check your email to confirm.');
      }
    } catch (e) {
      setMessage('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoCircle}>
          <MaterialCommunityIcons name="sprout" size={48} color="#fff" />
        </View>
        <Text style={styles.appName}>ZareeDost</Text>
        <Text style={styles.tagline}>Empowering Pakistani Farmers with AI 🇵🇰</Text>
      </View>

      {/* Card */}
      <View style={styles.card}>
        {/* Toggle */}
        <View style={styles.toggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, isLogin && styles.toggleActive]}
            onPress={() => { setIsLogin(true); setMessage(''); }}
          >
            <Text style={[styles.toggleText, isLogin && styles.toggleTextActive]}>Login</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, !isLogin && styles.toggleActive]}
            onPress={() => { setIsLogin(false); setMessage(''); }}
          >
            <Text style={[styles.toggleText, !isLogin && styles.toggleTextActive]}>Sign Up</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
          outlineColor="#ddd"
          activeOutlineColor={C.primary}
          style={styles.input}
          left={<TextInput.Icon icon="email-outline" color={C.primary} />}
        />
        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          mode="outlined"
          secureTextEntry={!showPass}
          outlineColor="#ddd"
          activeOutlineColor={C.primary}
          style={styles.input}
          left={<TextInput.Icon icon="lock-outline" color={C.primary} />}
          right={
            <TextInput.Icon
              icon={showPass ? 'eye-off' : 'eye'}
              onPress={() => setShowPass(!showPass)}
            />
          }
        />

        {message ? (
          <Text style={[styles.message, { color: message.startsWith('✅') ? C.success : C.warning }]}>
            {message}
          </Text>
        ) : null}

        <TouchableOpacity
          style={[styles.authBtn, loading && { opacity: 0.7 }]}
          onPress={handleAuth}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator animating color="#fff" size="small" />
            : <Text style={styles.authBtnText}>{isLogin ? 'Login' : 'Create Account'}</Text>
          }
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <Text style={styles.toggleLink} onPress={() => { setIsLogin(!isLogin); setMessage(''); }}>
            {isLogin ? 'Sign Up' : 'Login'}
          </Text>
        </Text>
      </View>

      <Text style={styles.bottomNote}>🔒 Your data is secured by Supabase</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.dark, justifyContent: 'center' },
  header: { alignItems: 'center', paddingBottom: 30 },
  logoCircle: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: C.primary,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 14,
    elevation: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10,
  },
  appName: { fontSize: 34, fontWeight: 'bold', color: '#fff', letterSpacing: 1 },
  tagline: { color: 'rgba(255,255,255,0.7)', marginTop: 6, fontSize: 13, textAlign: 'center' },

  card: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 24,
    elevation: 10,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16,
  },
  toggle: {
    flexDirection: 'row', backgroundColor: '#f0f0f0',
    borderRadius: 12, padding: 4, marginBottom: 20,
  },
  toggleBtn:       { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  toggleActive:    { backgroundColor: C.primary },
  toggleText:      { fontWeight: '600', color: '#888' },
  toggleTextActive:{ color: '#fff' },

  input:   { backgroundColor: '#fff', marginBottom: 14 },
  message: { fontSize: 13, marginBottom: 10, textAlign: 'center' },

  authBtn: {
    backgroundColor: C.primary, padding: 15, borderRadius: 14,
    alignItems: 'center', marginTop: 6, elevation: 3,
  },
  authBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  footerNote:  { textAlign: 'center', color: '#888', marginTop: 16, fontSize: 13 },
  toggleLink:  { color: C.primary, fontWeight: 'bold' },
  bottomNote:  { textAlign: 'center', color: 'rgba(255,255,255,0.5)', marginTop: 20, fontSize: 11 },
});
