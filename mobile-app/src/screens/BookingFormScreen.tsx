import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState, useEffect, useRef } from 'react';
import { Alert, Animated, StyleSheet, Text, TextInput, View, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../App';
import { apiRequest } from '../api/client';
import PrimaryButton from '../components/PrimaryButton';
import BackgroundContainer from '../components/BackgroundContainer';
import { THEME } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingForm'>;

export default function BookingFormScreen({ navigation, route }: Props) {
  const { serviceId, serviceName } = route.params;
  const [complaint, setComplaint] = useState('Keluhan kesehatan umum...');
  const [bookingDate, setBookingDate] = useState(new Date(Date.now() + 86400000).toISOString().split('T')[0] + ' 10:00');
  const [loading, setLoading] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  async function handleSubmit() {
    if (!complaint || !bookingDate) {
      Alert.alert('Error', 'Silakan isi semua parameter input.');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({ serviceId, complaint, bookingDate }),
      });
      Alert.alert('BERHASIL', 'Jadwal konsultasi berhasil didaftarkan.');
      navigation.navigate('BookingHistory');
    } catch (error: any) {
      Alert.alert('Gagal Membuat Booking', error.message || 'Koneksi bermasalah.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <BackgroundContainer>
      <KeyboardAvoidingView 
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.formContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={styles.sectionHeader}>DEPLOY CONSULTATION REQUEST</Text>
            
            <View style={styles.serviceBadge}>
              <Ionicons name="medical" size={24} color={THEME.colors.cyan} style={styles.badgeIcon} />
              <View>
                <Text style={styles.serviceName}>{serviceName.toUpperCase()}</Text>
                <Text style={styles.serviceId}>SECTOR ID: #{serviceId}</Text>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>PATIENT COMPLAINT DIAGNOSTICS</Text>
              <TextInput 
                style={[styles.input, styles.textArea]} 
                placeholder="Describe symptoms or clinical requests..." 
                placeholderTextColor={THEME.colors.textMuted}
                value={complaint} 
                onChangeText={setComplaint} 
                multiline 
                numberOfLines={4}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>REQUESTED SCHEDULE (YYYY-MM-DD HH:MM)</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Enter schedule timeline" 
                placeholderTextColor={THEME.colors.textMuted}
                value={bookingDate} 
                onChangeText={setBookingDate} 
              />
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={THEME.colors.cyan} />
                <Text style={styles.loadingText}>TRANSMITTING APPOINTMENT LOG...</Text>
              </View>
            ) : (
              <View style={styles.buttonsContainer}>
                <PrimaryButton title="Commit Booking" onPress={handleSubmit} color="cyan" />
                <PrimaryButton 
                  title="Cancel & Back" 
                  onPress={() => navigation.goBack()} 
                  color="red" 
                />
              </View>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </BackgroundContainer>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: { 
    flex: 1, 
  },
  scrollContainer: { 
    flexGrow: 1, 
    justifyContent: 'center',
    padding: 20 
  },
  formContainer: {
    backgroundColor: THEME.colors.cardBg,
    borderWidth: THEME.glass.borderWidth,
    borderColor: THEME.glass.borderColor,
    borderRadius: THEME.glass.borderRadius,
    padding: 20,
    ...Platform.select({
      ios: {
        shadowColor: THEME.glass.shadowColor,
        shadowOffset: THEME.glass.shadowOffset,
        shadowOpacity: THEME.glass.shadowOpacity,
        shadowRadius: THEME.glass.shadowRadius,
      },
      android: {
        elevation: THEME.glass.elevation,
      },
      web: {
        boxShadow: '0px 10px 30px rgba(2, 132, 199, 0.12)',
        backdropFilter: 'blur(20px)',
      }
    }),
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 1.5,
    marginBottom: 16,
    textAlign: 'center',
  },
  serviceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.15)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  badgeIcon: {
    marginRight: 12,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0284C7',
    letterSpacing: 1,
  },
  serviceId: {
    fontSize: 9,
    color: THEME.colors.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 2,
  },
  inputContainer: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  input: { 
    backgroundColor: THEME.colors.inputBg, 
    borderWidth: 1, 
    borderColor: 'rgba(2, 132, 199, 0.25)', 
    padding: 12, 
    borderRadius: 16, 
    color: THEME.colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  buttonsContainer: {
    marginTop: 10,
  },
  loadingContainer: {
    marginVertical: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.cyan,
    letterSpacing: 1.5,
  },
});
