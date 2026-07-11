import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useIsFocused } from '@react-navigation/native';
import React, { useEffect, useState, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  RefreshControl, 
  Pressable, 
  ActivityIndicator,
  Dimensions,
  Image,
  Animated,
  Alert,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { RootStackParamList } from '../../App';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import BackgroundContainer from '../components/BackgroundContainer';
import { THEME } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

const { width } = Dimensions.get('window');

// Asset Mapping for Poli Images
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
  "poli kulit dan kelamin": require('../assets/poli_umum.png'), 
  "poli kesehatan reproduksi": require('../assets/poli_mental.png'), 
};

// Fallback Data Local
const LOCAL_FALLBACK_POLIS = [
  { id: 1, name: "Poli Umum", description: "Pemeriksaan kesehatan umum dan konsultasi awal", operationalHours: "08:00 - 15:00", accent: "cyan" },
  { id: 2, name: "Poli Gigi", description: "Pemeriksaan dan perawatan kesehatan gigi", operationalHours: "08:00 - 15:00", accent: "purple" },
  { id: 3, name: "Poli Mata", description: "Pemeriksaan kesehatan mata dan penglihatan", operationalHours: "08:00 - 15:00", accent: "blue" },
  { id: 4, name: "Poli THT", description: "Pemeriksaan telinga, hidung, dan tenggorokan", operationalHours: "08:00 - 15:00", accent: "yellow" },
  { id: 5, name: "Poli Kesehatan Mental", description: "Konseling dan layanan psikologis mahasiswa", operationalHours: "08:00 - 15:00", accent: "magenta" },
  { id: 6, name: "Poli Gizi", description: "Konsultasi nutrisi dan pola makan sehat", operationalHours: "08:00 - 15:00", accent: "green" },
  { id: 7, name: "Poli Fisioterapi", description: "Terapi pemulihan gerak dan rehabilitasi", operationalHours: "08:00 - 15:00", accent: "blue" },
  { id: 8, name: "Poli Vaksinasi", description: "Layanan vaksinasi dan imunisasi", operationalHours: "08:00 - 15:00", accent: "green" },
];

export default function DashboardScreen({ navigation }: Props) {
  const { user } = useAuth();
  const isFocused = useIsFocused();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [polis, setPolis] = useState<any[]>(LOCAL_FALLBACK_POLIS);

  const [stats, setStats] = useState({
    totalBookings: 0,
    activeBookings: 0,
    newNotifications: 0,
  });

  // Animations
  const contentFadeAnim = useRef(new Animated.Value(0)).current;

  const loadData = async () => {
    if (!user) return;
    try {
      // 1. Fetch bookings
      const bookingsData = await apiRequest<{ bookings: any[] }>(`/bookings/user/${user.id}`);
      const active = bookingsData.bookings.filter(
        (b: any) => b.status === 'menunggu' || b.status === 'diproses'
      ).length;

      // 2. Fetch notifications
      const notificationsData = await apiRequest<{ notifications: any[] }>(`/notifications/user/${user.id}`);
      const unread = notificationsData.notifications.filter((n: any) => !n.isRead).length;

      setStats({
        totalBookings: bookingsData.bookings.length,
        activeBookings: active,
        newNotifications: unread,
      });

      // 3. Fetch clinical services (polis)
      try {
        const servicesData = await apiRequest<{ services: any[] }>('/services');
        if (servicesData && servicesData.services && servicesData.services.length >= 8) {
          setPolis(servicesData.services);
        } else {
          setPolis(LOCAL_FALLBACK_POLIS);
        }
      } catch (err) {
        setPolis(LOCAL_FALLBACK_POLIS);
      }

      setIsOfflineMode(false);
    } catch (error) {
      console.warn("Menggunakan fallback data statistik dashboard.");
      setIsOfflineMode(true);

      // Read local stats from per-user AsyncStorage
      try {
        const bookRaw = await AsyncStorage.getItem(`bookings_${user.email}`);
        const localBookings = bookRaw ? JSON.parse(bookRaw) : [];
        const notifRaw = await AsyncStorage.getItem(`notifications_${user.email}`);
        const localNotifs = notifRaw ? JSON.parse(notifRaw) : [];
        const unread = localNotifs.filter((n: any) => !n.isRead).length;
        const active = localBookings.filter(
          (b: any) => b.status === 'menunggu' || b.status === 'diproses'
        ).length;
        setStats({
          totalBookings: localBookings.length,
          activeBookings: active,
          newNotifications: unread,
        });
      } catch (_) {
        setStats({ totalBookings: 0, activeBookings: 0, newNotifications: 0 });
      }
      setPolis(LOCAL_FALLBACK_POLIS);
    } finally {
      setLoading(false);
      setRefreshing(false);
      
      Animated.timing(contentFadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start();
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      navigation.replace('AdminBooking');
      return;
    }
    if (isFocused) {
      loadData();
    }
  }, [user, isFocused]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={THEME.colors.cyan} />
        <Text style={styles.loadingText}>SYNCHRONIZING HEALTH ENGINE...</Text>
      </View>
    );
  }

  // Quick Action pill component
  function QuickActionButton({ title, icon, color, onPress }: { title: string; icon: string; color: string; onPress: () => void }) {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePressIn = () => {
      Animated.spring(scaleAnim, { toValue: 0.94, useNativeDriver: true }).start();
    };

    const handlePressOut = () => {
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
    };

    const outlineColor = (THEME.colors[color as keyof typeof THEME.colors] as string) || THEME.colors.cyan;

    return (
      <Animated.View style={[styles.quickActionWrapper, { transform: [{ scale: scaleAnim }] }]}>
        <Pressable
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={onPress}
          style={[styles.quickActionButton, { borderColor: outlineColor + '40' }]}
        >
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.95)', 'rgba(235, 245, 255, 0.85)']}
            style={styles.quickGradient}
          >
            {/* Top Gloss */}
            <View style={styles.buttonGloss} />
            <Ionicons name={icon as any} size={22} color={outlineColor} style={styles.quickIcon} />
            <Text style={styles.quickText}>{title}</Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    );
  }

  // Poli Card component with staggered animation
  function PoliCard({ item, index, onPress }: { item: any; index: number; onPress: () => void }) {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          delay: index * 80,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          delay: index * 80,
          useNativeDriver: true,
        })
      ]).start();
    }, []);

    const handlePressIn = () => {
      Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start();
    };

    const handlePressOut = () => {
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
    };

    const imageSource = POLI_IMAGES[item.name.toLowerCase()] || require('../assets/poli_umum.png');

    return (
      <Animated.View style={[
        styles.poliCardWrapper, 
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }
      ]}>
        <Pressable
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={onPress}
          style={styles.poliCard}
        >
          <View style={styles.poliImageContainer}>
            <Image source={imageSource} style={styles.poliImage} />
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.4)', 'rgba(255, 255, 255, 0)']}
              style={StyleSheet.absoluteFillObject}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 0.5 }}
            />
          </View>
          <View style={styles.poliCardContent}>
            <Text style={styles.poliName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.poliDesc} numberOfLines={3}>{item.description}</Text>
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <BackgroundContainer>
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.colors.cyan} />
        }
      >
        <Animated.View style={{ opacity: contentFadeAnim }}>
          {/* Header Section */}
          <View style={styles.header}>
            <View>
              <Text style={styles.welcomeText}>Welcome,</Text>
              <Text style={styles.userName}>{user?.name || 'CITRA'}</Text>
              <Text style={styles.systemSub}>UMUKA Health Monitoring System</Text>
            </View>
            <Pressable 
              style={styles.profileBadge}
              onPress={() => navigation.navigate('Profile')}
            >
              <LinearGradient
                colors={['#FFFFFF', 'rgba(255, 255, 255, 0.7)']}
                style={styles.profileGradient}
              >
                <Ionicons name="person" size={20} color={THEME.colors.cyan} />
              </LinearGradient>
            </Pressable>
          </View>

          {/* Mini Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{polis.length}</Text>
              <Text style={styles.statLabel}>Poli Aktif</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{stats.totalBookings}</Text>
              <Text style={styles.statLabel}>Booking Saya</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statVal}>{stats.newNotifications}</Text>
              <Text style={styles.statLabel}>Notifikasi</Text>
            </View>
          </View>

          {/* Quick Actions Panel */}
          <View style={styles.sectionContainer}>
            <View style={styles.quickActionsGrid}>
              <QuickActionButton 
                title="Riwayat Booking" 
                icon="calendar-outline" 
                color="cyan" 
                onPress={() => navigation.navigate('BookingHistory')} 
              />
              <QuickActionButton 
                title="Notifikasi" 
                icon="notifications-outline" 
                color="green" 
                onPress={() => navigation.navigate('Notifications')} 
              />
              <QuickActionButton 
                title="Profile" 
                icon="person-outline" 
                color="magenta" 
                onPress={() => navigation.navigate('Profile')} 
              />
            </View>
          </View>

          {/* Hero text banner */}
          <View style={styles.heroContainer}>
            <Text style={styles.heroText}>Kami Bersedia Melayani Anda</Text>
            <View style={styles.heroGlow} />
          </View>

          {/* List Poli Grid Section */}
          <View style={styles.listPoliContainer}>
            <Text style={styles.sectionTitle}>List Poli</Text>
            <View style={styles.polisGrid}>
              {polis.map((item, index) => (
                <PoliCard 
                  key={item.id} 
                  item={item} 
                  index={index} 
                  onPress={() => navigation.navigate('PoliDetail', {
                    poliId: item.id,
                    poliName: item.name,
                    description: item.description,
                    operationalHours: item.operationalHours || item.operational_hours || '08:00 - 15:00',
                  })}
                />
              ))}
            </View>
          </View>

        </Animated.View>
      </ScrollView>
    </BackgroundContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { 
    flex: 1, 
    backgroundColor: THEME.colors.background, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  loadingText: { 
    marginTop: 12, 
    color: '#0284C7', 
    fontWeight: '800', 
    fontSize: 12, 
    letterSpacing: 1.5 
  },
  scrollContainer: { 
    padding: 20,
    paddingBottom: 40,
  },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20 
  },
  welcomeText: { 
    fontSize: 14, 
    color: THEME.colors.textMuted, 
    fontWeight: '600' 
  },
  userName: { 
    fontSize: 30, 
    fontWeight: '900', 
    color: '#0284C7',
    textShadowColor: 'rgba(2, 132, 199, 0.1)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  systemSub: { 
    fontSize: 11, 
    color: THEME.colors.green, 
    letterSpacing: 0.5, 
    marginTop: 2,
    fontWeight: '700',
  },
  profileBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: THEME.glass.borderWidth,
    borderColor: THEME.glass.borderColor,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: THEME.glass.shadowColor,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0px 4px 10px rgba(2, 132, 199, 0.15)',
      }
    })
  },
  profileGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    width: '31%',
    backgroundColor: THEME.colors.cardBg,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: THEME.glass.borderWidth,
    borderColor: THEME.glass.borderColor,
  },
  statVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0284C7',
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionWrapper: {
    width: '48%',
    marginBottom: 12,
  },
  quickActionButton: {
    borderRadius: 28,
    borderWidth: 1.5,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#0284C7',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
      },
      android: {
        elevation: 2,
      },
      web: {
        boxShadow: '0px 4px 12px rgba(2, 132, 199, 0.1)',
      }
    })
  },
  quickGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 28,
    position: 'relative',
  },
  buttonGloss: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  quickIcon: {
    marginRight: 10,
  },
  quickText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E293B',
  },
  heroContainer: {
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.2)',
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 28,
    position: 'relative',
    overflow: 'hidden',
  },
  heroText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0284C7',
    textAlign: 'center',
    lineHeight: 28,
    zIndex: 1,
  },
  heroGlow: {
    position: 'absolute',
    top: -40,
    width: width * 0.6,
    height: width * 0.6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    opacity: 0.5,
  },
  listPoliContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0284C7',
    marginBottom: 16,
    paddingLeft: 4,
  },
  polisGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  poliCardWrapper: {
    width: '48%',
    marginBottom: 16,
  },
  poliCard: {
    backgroundColor: THEME.colors.cardBg,
    borderRadius: 20,
    borderWidth: THEME.glass.borderWidth,
    borderColor: THEME.glass.borderColor,
    overflow: 'hidden',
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
        boxShadow: '0px 8px 24px rgba(2, 132, 199, 0.1)',
        backdropFilter: 'blur(10px)',
      }
    })
  },
  poliImageContainer: {
    height: 110,
    width: '100%',
    backgroundColor: 'rgba(2, 132, 199, 0.05)',
  },
  poliImage: {
    height: '100%',
    width: '100%',
    resizeMode: 'cover',
  },
  poliCardContent: {
    padding: 12,
  },
  poliName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 4,
  },
  poliDesc: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    lineHeight: 15,
    fontWeight: '600',
  },
});
