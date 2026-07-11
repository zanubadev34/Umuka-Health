import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, ActivityIndicator, RefreshControl, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../App';
import { apiRequest } from '../api/client';
import BackgroundContainer from '../components/BackgroundContainer';
import { THEME } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Services'>;

type Service = { 
  id: number; 
  name: string; 
  description: string; 
  operationalHours: string;
  icon?: string;
  accent?: 'cyan' | 'magenta' | 'purple' | 'green' | 'yellow' | 'blue';
};

const LOCAL_SERVICES: Service[] = [
  { id: 1, name: "Poli Umum", description: "Pemeriksaan kesehatan umum dan keluhan penyakit ringan.", operationalHours: "08:00 - 16:00", icon: "medical", accent: "cyan" },
  { id: 2, name: "Poli Gigi", description: "Pemeriksaan, pembersihan karang, dan perawatan kesehatan gigi.", operationalHours: "09:00 - 15:00", icon: "sparkles", accent: "purple" },
  { id: 3, name: "Poli Mata", description: "Pemeriksaan visus tajam penglihatan dan diagnosa kacamata.", operationalHours: "08:00 - 14:00", icon: "eye", accent: "blue" },
  { id: 4, name: "Poli THT", description: "Pemeriksaan klinis telinga, hidung, tenggorokan, dan pendengaran.", operationalHours: "10:00 - 15:00", icon: "ear", accent: "yellow" },
  { id: 5, name: "Poli Kesehatan Mental", description: "Konseling psikologis mahasiswa, manajemen stres akademik, dan depresi.", operationalHours: "09:00 - 16:00", icon: "heart", accent: "magenta" },
  { id: 6, name: "Poli Gizi", description: "Konsultasi pola makan, diet terapeutik, gizi buruk, dan obesitas.", operationalHours: "08:00 - 15:00", icon: "nutrition", accent: "green" },
  { id: 7, name: "Poli Kulit dan Kelamin", description: "Penanganan keluhan ruam kulit, infeksi jamur, alergi, dan kelamin.", operationalHours: "10:00 - 14:00", icon: "flask", accent: "cyan" },
  { id: 8, name: "Poli Fisioterapi", description: "Rehabilitasi fungsi otot, terapi pasca cedera fisik, dan sendi.", operationalHours: "09:00 - 15:00", icon: "body", accent: "blue" },
  { id: 9, name: "Poli Kesehatan Reproduksi", description: "Layanan konsultasi, edukasi seksualitas, dan kesehatan reproduktif.", operationalHours: "13:00 - 16:00", icon: "male-female", accent: "magenta" },
  { id: 10, name: "Poli Vaksinasi dan Imunisasi", description: "Booster vaksin mahasiswa, meningitis, hepatitis, dan vaksinasi umum.", operationalHours: "08:00 - 12:00", icon: "shield-half", accent: "green" }
];

export default function ServiceListScreen({ navigation }: Props) {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchServices = async () => {
    try {
      const data = await apiRequest<{ services: Service[] }>('/services');
      if (data.services && data.services.length > 0) {
        const updated = data.services.map((item, idx) => {
          const matched = LOCAL_SERVICES.find(s => s.name.toLowerCase() === item.name.toLowerCase());
          return {
            ...item,
            icon: matched?.icon || 'medical',
            accent: matched?.accent || 'cyan'
          };
        });
        setServices(updated);
      } else {
        setServices(LOCAL_SERVICES);
      }
    } catch (error) {
      console.warn("Gagal fetch services backend, menggunakan local services:", error);
      setServices(LOCAL_SERVICES);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchServices();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={THEME.colors.cyan} />
        <Text style={styles.loadingText}>ACCESSIBLE SERVICES LOAD SEQUENCE...</Text>
      </View>
    );
  }

  // Service Card with staggered animations
  function ServiceCard({ item, index }: { item: Service; index: number }) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;
    const scaleAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          delay: index * 60,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          delay: index * 60,
          useNativeDriver: true,
        })
      ]).start();
    }, []);

    const handlePressIn = () => {
      Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start();
    };

    const handlePressOut = () => {
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
    };

    const accentColor = THEME.colors[item.accent || 'cyan'];

    return (
      <Animated.View style={[
        styles.cardWrapper,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }
      ]}>
        <Pressable
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={() => navigation.navigate('BookingForm', { serviceId: item.id, serviceName: item.name })}
          style={[styles.card, { borderColor: accentColor + '40' }]}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.iconContainer, { backgroundColor: accentColor + '12', borderColor: accentColor + '30' }]}>
              <Ionicons 
                name={(item.icon || 'medical') as any} 
                size={22} 
                color={accentColor} 
              />
            </View>
            <View style={styles.titleContainer}>
              <Text style={[styles.name, { color: '#0284C7' }]}>{item.name.toUpperCase()}</Text>
              <Text style={styles.hours}>OPERATIONAL WINDOW: {item.operationalHours}</Text>
            </View>
          </View>
          <Text style={styles.description}>{item.description}</Text>
          
          <View style={styles.footerRow}>
            <Text style={[styles.actionTag, { color: accentColor }]}>[ INITIATE BOOKING CHECK-IN ]</Text>
            <Ionicons name="chevron-forward" size={16} color={accentColor} />
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <BackgroundContainer>
      <View style={styles.container}>
        <Text style={styles.sectionHeader}>SELECT CLINICAL SECTOR TO DEPLOY BOOKING</Text>
        <FlatList
          data={services}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.colors.cyan} />
          }
          renderItem={({ item, index }) => <ServiceCard item={item} index={index} />}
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
  sectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 1.2,
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  cardWrapper: {
    marginBottom: 16,
  },
  card: { 
    backgroundColor: THEME.colors.cardBg, 
    padding: 16, 
    borderRadius: 20, 
    borderWidth: THEME.glass.borderWidth,
    borderColor: THEME.glass.borderColor,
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
        boxShadow: '0px 8px 24px rgba(2, 132, 199, 0.08)',
        backdropFilter: 'blur(10px)',
      }
    })
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  titleContainer: {
    flex: 1,
  },
  name: { 
    fontSize: 15, 
    fontWeight: '900', 
    letterSpacing: 0.5,
  },
  hours: { 
    fontSize: 9, 
    color: THEME.colors.textMuted, 
    marginTop: 2,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  description: {
    color: THEME.colors.text,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.85,
    marginBottom: 14,
    paddingLeft: 2,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.1)',
    paddingTop: 10,
  },
  actionTag: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
