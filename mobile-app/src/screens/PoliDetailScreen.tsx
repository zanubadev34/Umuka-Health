import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PaymentReceipt, RootStackParamList } from '../../App';
import BackgroundContainer from '../components/BackgroundContainer';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { THEME } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PoliDetail'>;

const POLI_IMAGES: Record<string, any> = {
  "poli umum": require('../assets/poli_umum.png'),
  "poli gigi": require('../assets/poli_gigi.png'),
  "poli mata": require('../assets/poli_mata.png'),
  "poli tht": require('../assets/poli_tht.png'),
  "poli kesehatan mental": require('../assets/poli_mental.png'),
  "poli gizi": require('../assets/poli_gizi.png'),
  "poli fisioterapi": require('../assets/poli_fisioterapi.png'),
  "poli vaksinasi": require('../assets/poli_vaksinasi.png'),
  "poli vaksinasi dan imunisasi": require('../assets/poli_vaksinasi.png'),
};

const SERVICE_FEES: Record<string, number> = {
  "poli umum": 35000,
  "poli gigi": 80000,
  "poli mata": 90000,
  "poli tht": 75000,
  "poli kesehatan mental": 120000,
  "poli gizi": 60000,
  "poli fisioterapi": 150000,
  "poli vaksinasi": 100000,
  "poli vaksinasi dan imunisasi": 100000,
};

const PAYMENT_METHODS = ['QRIS', 'Virtual Account', 'E-Wallet', 'Transfer Bank'];
const PAYMENT_STATUSES = ['Menunggu Pembayaran', 'Lunas', 'Diproses'];

function generateInvoiceId(): string {
  const ts = Date.now();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-${ts}-${rand}`;
}

function formatDateIndo(date: Date): string {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export default function PoliDetailScreen({ route, navigation }: Props) {
  const { poliId, poliName, description, operationalHours } = route.params;
  const { user } = useAuth();

  const [complaint, setComplaint] = useState('');
  const [selectedDateIdx, setSelectedDateIdx] = useState(0);
  const [loading, setLoading] = useState(false);

  // Generate next 7 days
  const dateOptions = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d;
  });

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const imageSource = POLI_IMAGES[poliName.toLowerCase()] || require('../assets/poli_umum.png');

  const handlePressIn = () =>
    Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start();
  const handlePressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();

  async function handleCreateBooking() {
    console.log("=== handleCreateBooking triggered ===", { complaint: complaint ? complaint.trim() : '', user });
    if (!complaint.trim()) {
      console.warn("handleCreateBooking: Keluhan is empty!");
      Alert.alert('Keluhan wajib diisi', 'Silakan masukkan keluhan Anda sebelum membuat booking.');
      return;
    }
    if (!user) {
      console.warn("handleCreateBooking: User is missing!");
      Alert.alert('Sesi berakhir', 'Silakan login kembali.');
      return;
    }

    setLoading(true);
    try {
      const visitDate = dateOptions[selectedDateIdx];
      const visitDateISO = visitDate.toISOString();
      const visitDateLabel = formatDateIndo(visitDate);
      const now = new Date().toISOString();

      // --- Try posting booking to health-service ---
      let bookingId: string | number = `LOCAL-${Date.now()}`;
      try {
        const bookingRes = await apiRequest<{ booking: any }>('/bookings', {
          method: 'POST',
          body: JSON.stringify({
            serviceId: poliId,
            complaint: complaint.trim(),
            bookingDate: visitDateISO,
          }),
        });
        if (bookingRes.booking?.id) {
          bookingId = bookingRes.booking.id;
        }
      } catch (err) {
        console.warn("Gagal posting booking ke backend, menyimpan secara lokal:", err);
      }

      // --- Save Booking to local storage ---
      const bookKey = `bookings_${user.email}`;
      const existingBooks = await AsyncStorage.getItem(bookKey);
      const localBookings: any[] = existingBooks ? JSON.parse(existingBooks) : [];
      const newBooking = {
        id: bookingId,
        poliName,
        serviceId: poliId,
        complaint: complaint.trim(),
        bookingDate: visitDateISO,
        status: 'menunggu',
        createdAt: now,
      };
      localBookings.unshift(newBooking);
      await AsyncStorage.setItem(bookKey, JSON.stringify(localBookings));

      // --- Save Notification to local storage ---
      const notifKey = `notifications_${user.email}`;
      const existingNotifs = await AsyncStorage.getItem(notifKey);
      const localNotifs: any[] = existingNotifs ? JSON.parse(existingNotifs) : [];
      localNotifs.unshift({
        id: Date.now(),
        title: 'Booking Berhasil Dibuat',
        message: `Booking ${poliName} pada ${visitDateLabel} berhasil dibuat. Silakan tunggu konfirmasi dari admin.`,
        isRead: false,
        createdAt: now,
      });
      await AsyncStorage.setItem(notifKey, JSON.stringify(localNotifs));

      if (Platform.OS === 'web') {
        navigation.replace('BookingHistory');
      } else {
        Alert.alert(
          'Booking Berhasil',
          `Booking ${poliName} Anda telah dibuat dan sedang menunggu konfirmasi admin.`,
          [{ text: 'OK', onPress: () => navigation.replace('BookingHistory') }]
        );
      }

    } catch (err: any) {
      if (Platform.OS === 'web') {
        console.error('Terjadi kesalahan:', err.message);
      } else {
        Alert.alert('Gagal', 'Terjadi kesalahan: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <BackgroundContainer>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Poli Image */}
        <View style={styles.imageCard}>
          <Image source={imageSource} style={styles.poliImage} resizeMode="cover" />
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.95)']}
            style={StyleSheet.absoluteFillObject}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 0, y: 1 }}
          />
        </View>

        {/* Poli Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.poliName}>{poliName}</Text>
          <Text style={styles.poliDesc}>{description}</Text>
          <View style={styles.hoursRow}>
            <Ionicons name="time-outline" size={14} color={THEME.colors.cyan} />
            <Text style={styles.hoursText}>{operationalHours}</Text>
          </View>
        </View>

        {/* Booking Form */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Form Booking</Text>

          {/* Complaint Input */}
          <Text style={styles.inputLabel}>Keluhan *</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Deskripsikan keluhan Anda..."
            placeholderTextColor={THEME.colors.textMuted}
            value={complaint}
            onChangeText={setComplaint}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          {/* Date Selector */}
          <Text style={styles.inputLabel}>Pilih Tanggal Kunjungan *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
            {dateOptions.map((date, idx) => {
              const selected = selectedDateIdx === idx;
              return (
                <Pressable
                  key={idx}
                  style={[styles.dateChip, selected && styles.dateChipSelected]}
                  onPress={() => setSelectedDateIdx(idx)}
                >
                  <Text style={[styles.dateChipDay, selected && styles.dateChipDaySelected]}>
                    {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][date.getDay()]}
                  </Text>
                  <Text style={[styles.dateChipNum, selected && styles.dateChipNumSelected]}>
                    {date.getDate()}
                  </Text>
                  <Text style={[styles.dateChipMonth, selected && styles.dateChipMonthSelected]}>
                    {['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'][date.getMonth()]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.selectedDateLabel}>
            📅 {formatDateIndo(dateOptions[selectedDateIdx])}
          </Text>

          {/* Submit Button */}
          <Animated.View style={{ transform: [{ scale: scaleAnim }], marginTop: 16 }}>
            <Pressable
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={handleCreateBooking}
              disabled={loading}
            >
              <LinearGradient
                colors={['#0EA5E9', '#06B6D4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitButton}
              >
                <Ionicons name="calendar-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.submitText}>
                  {loading ? 'Memproses...' : 'Buat Booking Layanan'}
                </Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </View>
      </ScrollView>
    </BackgroundContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 40,
  },
  imageCard: {
    height: 220,
    overflow: 'hidden',
  },
  poliImage: {
    width: '100%',
    height: '100%',
  },
  infoCard: {
    margin: 16,
    marginTop: -24,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    ...Platform.select({
      ios: { shadowColor: '#0284C7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 12 },
      android: { elevation: 5 },
      web: { boxShadow: '0 4px 20px rgba(2,132,199,0.12)' },
    }),
  },
  poliName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0284C7',
    marginBottom: 6,
  },
  poliDesc: {
    fontSize: 14,
    color: THEME.colors.textMuted,
    lineHeight: 20,
    marginBottom: 10,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hoursText: {
    fontSize: 13,
    color: THEME.colors.cyan,
    fontWeight: '600',
    marginLeft: 4,
  },
  formCard: {
    margin: 16,
    marginTop: 4,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    ...Platform.select({
      ios: { shadowColor: '#0284C7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12 },
      android: { elevation: 4 },
      web: { boxShadow: '0 4px 20px rgba(2,132,199,0.1)' },
    }),
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0284C7',
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.text,
    marginBottom: 8,
  },
  textArea: {
    borderWidth: 1.5,
    borderColor: 'rgba(2,132,199,0.2)',
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: THEME.colors.text,
    backgroundColor: 'rgba(240,248,255,0.6)',
    minHeight: 100,
    marginBottom: 20,
  },
  dateScroll: {
    marginBottom: 8,
  },
  dateChip: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginRight: 8,
    backgroundColor: 'rgba(240,248,255,0.8)',
    borderWidth: 1.5,
    borderColor: 'rgba(2,132,199,0.15)',
    minWidth: 56,
  },
  dateChipSelected: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
  },
  dateChipDay: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    marginBottom: 2,
  },
  dateChipDaySelected: {
    color: '#fff',
  },
  dateChipNum: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0284C7',
  },
  dateChipNumSelected: {
    color: '#fff',
  },
  dateChipMonth: {
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  dateChipMonthSelected: {
    color: 'rgba(255,255,255,0.85)',
  },
  selectedDateLabel: {
    fontSize: 13,
    color: THEME.colors.text,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 4,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 50,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
  },
});
