import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState, useRef } from 'react';
import { FlatList, StyleSheet, Text, View, ActivityIndicator, RefreshControl, Animated, Platform, Pressable } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { apiRequest } from '../api/client';
import BackgroundContainer from '../components/BackgroundContainer';
import { THEME } from '../theme';

type Booking = { 
  id: string | number; 
  serviceId: number; 
  poliName?: string;
  complaint: string; 
  bookingDate: string; 
  status: string; 
  diagnosis?: string;
  diseaseDescription?: string;
  medicine?: string;
  totalFee?: number;
};
type User = { id: number; name: string; email: string; role: string };

const SERVICE_MAP: Record<number, string> = {
  1: "Poli Umum",
  2: "Poli Gigi",
  3: "Poli Mata",
  4: "Poli THT",
  5: "Poli Kesehatan Mental",
  6: "Poli Gizi",
  7: "Poli Kulit dan Kelamin",
  8: "Poli Fisioterapi",
  9: "Poli Kesehatan Reproduksi",
  10: "Poli Vaksinasi dan Imunisasi"
};

export default function BookingHistoryScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const getServiceName = (id: number) => {
    return SERVICE_MAP[id] || `Poli Sektor #${id}`;
  };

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
      const rawUser = await AsyncStorage.getItem('user');
      const user = rawUser ? (JSON.parse(rawUser) as User) : null;
      if (!user) throw new Error('User data missing');
      setCurrentUser(user);

      // Load local bookings (from PoliDetailScreen saves)
      const localKey = `bookings_${user.email}`;
      const localRaw = await AsyncStorage.getItem(localKey);
      const localBookings: Booking[] = localRaw ? JSON.parse(localRaw) : [];

      // Try backend
      let backendBookings: Booking[] = [];
      try {
        const data = await apiRequest<{ bookings: Booking[] }>(`/bookings/user/${user.id}`);
        if (data.bookings) backendBookings = data.bookings;
      } catch (_) {
        // backend tidak tersedia, pakai lokal saja
      }

      // Merge: backend first (has real IDs), then local-only bookings not in backend
      const backendIds = new Set(backendBookings.map(b => String(b.id)));
      const localOnly = localBookings.filter(b => !backendIds.has(String(b.id)));
      const merged = [...backendBookings, ...localOnly];

      // Update local cache with merged backend data
      if (backendBookings.length > 0) {
        const cacheKey = `booking_history_${user.email}`;
        await AsyncStorage.setItem(cacheKey, JSON.stringify(backendBookings));
      }

      setBookings(merged);
      setIsOffline(false);
    } catch (error: any) {
      console.warn("Gagal load bookings:", error.message);
      setIsOffline(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      loadBookings();
    }
  }, [isFocused]);

  const onRefresh = () => {
    setRefreshing(true);
    loadBookings();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={THEME.colors.cyan} />
        <Text style={styles.loadingText}>EXTRACTING SCHEDULING LOGS...</Text>
      </View>
    );
  }

  // Booking Card component with entry animation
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

    const statusLower = item.status?.toLowerCase() || 'menunggu';
    const statusColor = (THEME.colors.status as any)[statusLower] || THEME.colors.yellow;

    const handlePressCard = () => {
      if (statusLower === 'selesai' && item.totalFee) {
        const fee = item.totalFee;
        const serviceFee = fee - 5000 > 0 ? fee - 5000 : fee;
        const adminFee = fee - 5000 > 0 ? 5000 : 0;
        const receipt = {
          invoiceId: `INV-BK-${item.id}`,
          patientName: currentUser?.name || 'Pasien',
          patientEmail: currentUser?.email || '',
          poliName: item.poliName || getServiceName(Number(item.serviceId)),
          visitDate: formatDateIndo(item.bookingDate),
          complaint: item.complaint,
          serviceFee,
          adminFee,
          total: fee,
          paymentMethod: 'QRIS',
          paymentStatus: 'Lunas',
          createdAt: item.bookingDate,
          diagnosis: item.diagnosis,
          diseaseDescription: item.diseaseDescription,
          medicine: item.medicine,
        };
        navigation.navigate('PaymentReceipt', { receipt });
      }
    };

    return (
      <Pressable onPress={handlePressCard}>
        <Animated.View style={[
          styles.card, 
          { 
            opacity: fadeAnim, 
            transform: [{ translateY: slideAnim }],
            borderColor: statusColor + '40',
          }
        ]}>
          <View style={styles.cardHeader}>
            <Text style={styles.bookingId}>LOG ID: #{item.id}</Text>
            <View style={[styles.badge, { backgroundColor: statusColor + '15', borderColor: statusColor + '40' }]}>
              <Text style={[styles.badgeText, { color: statusColor }]}>{statusLower.toUpperCase()}</Text>
            </View>
          </View>

          <Text style={[styles.title, { color: '#0284C7' }]}>{(item.poliName || getServiceName(Number(item.serviceId))).toUpperCase()}</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.label}>TIMELINE</Text>
            <Text style={styles.value}>{formatDateIndo(item.bookingDate)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.label}>DIAGNOSIS REQ</Text>
            <Text style={styles.value} numberOfLines={3}>{item.complaint}</Text>
          </View>

          {/* Tampilkan data medis jika sudah selesai */}
          {statusLower === 'selesai' && item.diagnosis && (
            <>
              <View style={{ height: 1, backgroundColor: 'rgba(22, 163, 74, 0.2)', marginVertical: 10 }} />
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
              <View style={{ height: 1, backgroundColor: 'rgba(2, 132, 199, 0.1)', marginVertical: 8 }} />
              <Text style={{ fontSize: 10, fontWeight: '800', color: THEME.colors.cyan, textAlign: 'center', letterSpacing: 0.5 }}>
                [ TAP UNTUK MELIHAT STRUK PEMBAYARAN ]
              </Text>
            </>
          )}
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <BackgroundContainer>
      <View style={styles.container}>
        {isOffline && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerText}>⚡ OFFLINE MODE: PRESENTING CACHED LOGS ⚡</Text>
          </View>
        )}

        <FlatList
          data={bookings}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.colors.cyan} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Belum ada riwayat booking</Text>
            </View>
          }
          renderItem={({ item, index }) => <BookingCard item={item} index={index} />}
        />
      </View>
    </BackgroundContainer>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
  },
  listContent: {
    padding: 16,
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  loadingText: { 
    marginTop: 12, 
    color: '#0284C7', 
    fontWeight: '800', 
    fontSize: 11, 
    letterSpacing: 1.5 
  },
  offlineBanner: {
    backgroundColor: 'rgba(217, 119, 6, 0.1)',
    borderWidth: 1,
    borderColor: THEME.colors.yellow,
    padding: 10,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 16,
    alignItems: 'center',
  },
  offlineBannerText: {
    color: THEME.colors.yellow,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: THEME.colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 1.5,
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
      android: {
        elevation: THEME.glass.elevation,
      },
      web: {
        boxShadow: '0px 6px 20px rgba(2, 132, 199, 0.08)',
        backdropFilter: 'blur(10px)',
      }
    })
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
  title: { 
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
});
