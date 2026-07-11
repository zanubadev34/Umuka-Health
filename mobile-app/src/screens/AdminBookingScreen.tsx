import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState, useRef } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Platform,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import BackgroundContainer from '../components/BackgroundContainer';
import { THEME } from '../theme';

type Booking = {
  id: number;
  userId: number;
  serviceId: number;
  complaint: string;
  bookingDate: string;
  status: string;
  createdAt: string;
  diagnosis?: string;
  diseaseDescription?: string;
  medicine?: string;
  totalFee?: number;
};

const SERVICE_MAP: Record<number, string> = {
  1: "Poli Umum",
  2: "Poli Gigi",
  3: "Poli Mata",
  4: "Poli THT",
  5: "Poli Kesehatan Mental",
  6: "Poli Gizi",
  7: "Poli Fisioterapi",
  8: "Poli Vaksinasi",
};

export default function AdminBookingScreen() {
  const { logout } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleLogout = async () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Apakah Anda yakin ingin keluar dari sistem admin?')) {
        await logout();
        navigation.replace('Login');
      }
      return;
    }
    Alert.alert('Konfirmasi Logout', 'Apakah Anda yakin ingin keluar dari sistem admin?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await logout();
          navigation.replace('Login');
        }
      }
    ]);
  };

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={handleLogout} style={{ padding: 4 }}>
          <Ionicons name="log-out-outline" size={24} color={THEME.colors.red} />
        </Pressable>
      ),
    });
  }, [navigation]);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal state
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [diagnosis, setDiagnosis] = useState('');
  const [diseaseDescription, setDiseaseDescription] = useState('');
  const [medicine, setMedicine] = useState('');
  const [totalFee, setTotalFee] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const getServiceName = (id: number) => SERVICE_MAP[id] || `Layanan #${id}`;

  const formatDateIndo = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      const day = date.getDate();
      const month = months[date.getMonth()];
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      return `${day} ${month} ${year}, ${hours}:${minutes}`;
    } catch (e) {
      return dateStr;
    }
  };

  const loadBookings = async () => {
    try {
      const data = await apiRequest<{ bookings: Booking[] }>('/bookings/all');
      setBookings(data.bookings || []);
    } catch (error: any) {
      console.warn("Gagal load all bookings:", error.message);
      Alert.alert('Error', 'Gagal memuat daftar booking. Pastikan Anda login sebagai admin.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadBookings();
  };

  const openCompleteModal = (booking: Booking) => {
    setSelectedBooking(booking);
    setDiagnosis('');
    setDiseaseDescription('');
    setMedicine('');
    setTotalFee('');
    setModalVisible(true);
  };

  const handleComplete = async () => {
    console.log("=== handleComplete triggered ===", { diagnosis, medicine, totalFee, selectedBookingId: selectedBooking?.id });
    if (!selectedBooking) return;
    if (!diagnosis.trim() || !medicine.trim() || !totalFee.trim()) {
      console.warn("handleComplete validation failed: empty fields", { diagnosis, medicine, totalFee });
      Alert.alert('Error', 'Diagnosis, jenis obat, dan total biaya wajib diisi.');
      return;
    }

    const fee = Number(totalFee.replace(/[^0-9]/g, ''));
    if (isNaN(fee) || fee <= 0) {
      Alert.alert('Error', 'Total biaya harus berupa angka yang valid.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest(`/bookings/${selectedBooking.id}/complete`, {
        method: 'PUT',
        body: JSON.stringify({
          diagnosis: diagnosis.trim(),
          diseaseDescription: diseaseDescription.trim(),
          medicine: medicine.trim(),
          totalFee: fee,
        }),
      });



      if (Platform.OS !== 'web') {
        Alert.alert('Berhasil', 'Booking telah diselesaikan dan struk pembayaran dibuat.');
      }
      setModalVisible(false);
      loadBookings();
    } catch (error: any) {
      if (Platform.OS === 'web') {
        console.error(error.message || 'Gagal menyelesaikan booking.');
      } else {
        Alert.alert('Error', error.message || 'Gagal menyelesaikan booking.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={THEME.colors.cyan} />
        <Text style={styles.loadingText}>MEMUAT DATA BOOKING...</Text>
      </View>
    );
  }

  const pendingBookings = bookings.filter(b => b.status === 'menunggu');
  const completedBookings = bookings.filter(b => b.status === 'selesai');

  function BookingCard({ item, index }: { item: Booking; index: number }) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          delay: index * 80,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          delay: index * 80,
          useNativeDriver: true,
        })
      ]).start();
    }, []);

    const isPending = item.status === 'menunggu';
    const statusColor = (THEME.colors.status as any)[item.status] || THEME.colors.yellow;

    return (
      <Animated.View style={[
        styles.card,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
          borderColor: statusColor + '40',
        }
      ]}>
        <View style={styles.cardHeader}>
          <Text style={styles.bookingId}>BOOKING #{item.id}</Text>
          <View style={[styles.badge, { backgroundColor: statusColor + '15', borderColor: statusColor + '40' }]}>
            <Text style={[styles.badgeText, { color: statusColor }]}>{item.status.toUpperCase()}</Text>
          </View>
        </View>

        <Text style={[styles.poliName, { color: '#0284C7' }]}>
          {getServiceName(item.serviceId).toUpperCase()}
        </Text>

        <View style={styles.detailRow}>
          <Text style={styles.label}>USER ID</Text>
          <Text style={styles.value}>{item.userId}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.label}>TANGGAL</Text>
          <Text style={styles.value}>{formatDateIndo(item.bookingDate)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.label}>KELUHAN</Text>
          <Text style={styles.value} numberOfLines={3}>{item.complaint}</Text>
        </View>

        {/* Tampilkan data medis jika sudah selesai */}
        {item.diagnosis && (
          <>
            <View style={styles.medicalDivider} />
            <View style={styles.detailRow}>
              <Text style={styles.label}>DIAGNOSIS</Text>
              <Text style={styles.value}>{item.diagnosis}</Text>
            </View>
            {item.diseaseDescription ? (
              <View style={styles.detailRow}>
                <Text style={styles.label}>KETERANGAN</Text>
                <Text style={styles.value}>{item.diseaseDescription}</Text>
              </View>
            ) : null}
            <View style={styles.detailRow}>
              <Text style={styles.label}>OBAT</Text>
              <Text style={styles.value}>{item.medicine}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>BIAYA</Text>
              <Text style={[styles.value, { fontWeight: '900', color: THEME.colors.green }]}>
                Rp{(item.totalFee || 0).toLocaleString('id-ID')}
              </Text>
            </View>
          </>
        )}

        {isPending && (
          <Pressable
            onPress={() => openCompleteModal(item)}
            style={({ pressed }) => [
              styles.completeButton,
              pressed ? { opacity: 0.8 } : {}
            ]}
          >
            <LinearGradient
              colors={['#10B981', '#059669']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.completeButtonGradient}
            >
              <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.completeButtonText}>SELESAIKAN BOOKING</Text>
            </LinearGradient>
          </Pressable>
        )}
      </Animated.View>
    );
  }

  return (
    <BackgroundContainer>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          {/* Stats Banner */}
          <View style={styles.statsBanner}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{pendingBookings.length}</Text>
              <Text style={styles.statLabel}>MENUNGGU</Text>
            </View>
            <View style={[styles.statDivider]} />
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: THEME.colors.green }]}>{completedBookings.length}</Text>
              <Text style={styles.statLabel}>SELESAI</Text>
            </View>
            <View style={[styles.statDivider]} />
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: THEME.colors.cyan }]}>{bookings.length}</Text>
              <Text style={styles.statLabel}>TOTAL</Text>
            </View>
          </View>

          <FlatList
            data={bookings}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.colors.cyan} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="clipboard-outline" size={48} color={THEME.colors.textMuted} />
                <Text style={styles.emptyText}>Belum ada booking masuk</Text>
              </View>
            }
            renderItem={({ item, index }) => <BookingCard item={item} index={index} />}
          />
        </View>

        {/* Modal Form Selesaikan Booking */}
        {/* Modal Form Selesaikan Booking */}
        {Platform.OS === 'web' ? (
          modalVisible && (
            <View style={[StyleSheet.absoluteFillObject, { zIndex: 9999 }]}>
              <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
                <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
                  <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                    <View style={styles.modalHeader}>
                      <Text style={styles.modalTitle}>SELESAIKAN BOOKING</Text>
                      <Pressable onPress={() => setModalVisible(false)}>
                        <Ionicons name="close-circle" size={28} color={THEME.colors.textMuted} />
                      </Pressable>
                    </View>

                    {selectedBooking && (
                      <Text style={styles.modalSubtitle}>
                        {getServiceName(selectedBooking.serviceId)} — Booking #{selectedBooking.id}
                      </Text>
                    )}

                    <View style={styles.modalDivider} />

                    <Text style={styles.inputLabel}>DIAGNOSIS PENYAKIT *</Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Contoh: Flu, Demam, Infeksi Tenggorokan"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={diagnosis}
                      onChangeText={setDiagnosis}
                    />

                    <Text style={styles.inputLabel}>KETERANGAN PENYAKIT</Text>
                    <TextInput
                      style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]}
                      placeholder="Deskripsi tambahan tentang kondisi pasien"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={diseaseDescription}
                      onChangeText={setDiseaseDescription}
                      multiline
                    />

                    <Text style={styles.inputLabel}>JENIS OBAT *</Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Contoh: Paracetamol 500mg, Amoxicillin"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={medicine}
                      onChangeText={setMedicine}
                    />

                    <Text style={styles.inputLabel}>TOTAL BIAYA (Rp) *</Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Contoh: 50000"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={totalFee}
                      onChangeText={setTotalFee}
                      keyboardType="numeric"
                    />

                    {submitting ? (
                      <View style={styles.submitLoadingContainer}>
                        <ActivityIndicator size="large" color={THEME.colors.green} />
                        <Text style={styles.submitLoadingText}>MEMPROSES...</Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={handleComplete}
                        style={({ pressed }) => [
                          styles.submitButton,
                          pressed ? { opacity: 0.8 } : {}
                        ]}
                      >
                        <LinearGradient
                          colors={['#10B981', '#059669']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.submitButtonGradient}
                        >
                          <Ionicons name="checkmark-done" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                          <Text style={styles.submitButtonText}>KONFIRMASI & SELESAIKAN</Text>
                        </LinearGradient>
                      </Pressable>
                    )}
                  </ScrollView>
                </Pressable>
              </Pressable>
            </View>
          )
        ) : (
          <Modal
            visible={modalVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setModalVisible(false)}
          >
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={{ flex: 1 }}
            >
              <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
                <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
                  <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                    <View style={styles.modalHeader}>
                      <Text style={styles.modalTitle}>SELESAIKAN BOOKING</Text>
                      <Pressable onPress={() => setModalVisible(false)}>
                        <Ionicons name="close-circle" size={28} color={THEME.colors.textMuted} />
                      </Pressable>
                    </View>

                    {selectedBooking && (
                      <Text style={styles.modalSubtitle}>
                        {getServiceName(selectedBooking.serviceId)} — Booking #{selectedBooking.id}
                      </Text>
                    )}

                    <View style={styles.modalDivider} />

                    <Text style={styles.inputLabel}>DIAGNOSIS PENYAKIT *</Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Contoh: Flu, Demam, Infeksi Tenggorokan"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={diagnosis}
                      onChangeText={setDiagnosis}
                    />

                    <Text style={styles.inputLabel}>KETERANGAN PENYAKIT</Text>
                    <TextInput
                      style={[styles.modalInput, { height: 80, textAlignVertical: 'top' }]}
                      placeholder="Deskripsi tambahan tentang kondisi pasien"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={diseaseDescription}
                      onChangeText={setDiseaseDescription}
                      multiline
                    />

                    <Text style={styles.inputLabel}>JENIS OBAT *</Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Contoh: Paracetamol 500mg, Amoxicillin"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={medicine}
                      onChangeText={setMedicine}
                    />

                    <Text style={styles.inputLabel}>TOTAL BIAYA (Rp) *</Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Contoh: 50000"
                      placeholderTextColor={THEME.colors.textMuted}
                      value={totalFee}
                      onChangeText={setTotalFee}
                      keyboardType="numeric"
                    />

                    {submitting ? (
                      <View style={styles.submitLoadingContainer}>
                        <ActivityIndicator size="large" color={THEME.colors.green} />
                        <Text style={styles.submitLoadingText}>MEMPROSES...</Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={handleComplete}
                        style={({ pressed }) => [
                          styles.submitButton,
                          pressed ? { opacity: 0.8 } : {}
                        ]}
                      >
                        <LinearGradient
                          colors={['#10B981', '#059669']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.submitButtonGradient}
                        >
                          <Ionicons name="checkmark-done" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                          <Text style={styles.submitButtonText}>KONFIRMASI & SELESAIKAN</Text>
                        </LinearGradient>
                      </Pressable>
                    )}
                  </ScrollView>
                </Pressable>
              </Pressable>
            </KeyboardAvoidingView>
          </Modal>
        )}
      </KeyboardAvoidingView>
    </BackgroundContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#0284C7',
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.5,
  },
  statsBanner: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.cardBg,
    borderWidth: THEME.glass.borderWidth,
    borderColor: THEME.glass.borderColor,
    borderRadius: 20,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    justifyContent: 'space-around',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: THEME.glass.shadowColor,
        shadowOffset: THEME.glass.shadowOffset,
        shadowOpacity: THEME.glass.shadowOpacity,
        shadowRadius: THEME.glass.shadowRadius,
      },
      android: { elevation: THEME.glass.elevation },
    }),
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '900',
    color: THEME.colors.yellow,
  },
  statLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 1.5,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(100, 116, 139, 0.2)',
  },
  emptyContainer: {
    padding: 60,
    alignItems: 'center',
  },
  emptyText: {
    color: THEME.colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 1,
    marginTop: 12,
  },
  card: {
    backgroundColor: THEME.colors.cardBg,
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: THEME.glass.borderWidth,
    ...Platform.select({
      ios: {
        shadowColor: THEME.glass.shadowColor,
        shadowOffset: THEME.glass.shadowOffset,
        shadowOpacity: THEME.glass.shadowOpacity,
        shadowRadius: THEME.glass.shadowRadius,
      },
      android: { elevation: THEME.glass.elevation },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.1)',
    paddingBottom: 8,
  },
  bookingId: {
    fontSize: 9,
    color: THEME.colors.textMuted,
    fontWeight: '800',
    letterSpacing: 1,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
  poliName: {
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  label: {
    width: 100,
    fontSize: 9,
    color: THEME.colors.textMuted,
    fontWeight: '800',
    letterSpacing: 1,
  },
  value: {
    flex: 1,
    fontSize: 13,
    color: THEME.colors.text,
    fontWeight: '600',
  },
  medicalDivider: {
    height: 1,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    marginVertical: 10,
  },
  completeButton: {
    borderRadius: 50,
    overflow: 'hidden',
    marginTop: 14,
  },
  completeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 0.8,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: THEME.colors.purple,
    letterSpacing: 1,
  },
  modalSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.cyan,
    marginTop: 6,
  },
  modalDivider: {
    height: 2,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    marginVertical: 16,
  },
  inputLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 10,
  },
  modalInput: {
    backgroundColor: 'rgba(241, 245, 249, 1)',
    borderWidth: 1.5,
    borderColor: 'rgba(124, 58, 237, 0.15)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.text,
  },
  submitButton: {
    borderRadius: 50,
    overflow: 'hidden',
    marginTop: 20,
    marginBottom: 10,
  },
  submitButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 0.8,
  },
  submitLoadingContainer: {
    marginVertical: 20,
    alignItems: 'center',
  },
  submitLoadingText: {
    marginTop: 8,
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.green,
    letterSpacing: 1.2,
  },
});
