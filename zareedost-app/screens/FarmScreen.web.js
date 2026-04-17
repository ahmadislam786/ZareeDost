import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Title, Paragraph } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// Web stub — react-native-maps is mobile only.
// Open the app in Expo Go on your phone to use the full map feature.
export default function FarmScreen() {
  return (
    <View style={styles.container}>
      <MaterialCommunityIcons name="cellphone" size={64} color="#2E7D32" />
      <Title style={styles.title}>Open on Mobile</Title>
      <Paragraph style={styles.subtitle}>
        The Farm Map feature uses Google Maps and is only available in the Expo Go app on your phone.
      </Paragraph>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, backgroundColor: '#f0f2f0' },
  title: { marginTop: 20, color: '#2E7D32', fontSize: 22 },
  subtitle: { textAlign: 'center', marginTop: 10, color: '#666', lineHeight: 24 },
});
