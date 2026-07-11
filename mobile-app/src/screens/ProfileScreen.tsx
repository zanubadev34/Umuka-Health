import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Animated, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../App';
import PrimaryButton from '../components/PrimaryButton';
import BackgroundContainer from '../components/BackgroundContainer';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { THEME } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

export default function ProfileScreen({ navigation }: Props) {
  const { user, logout } = useAuth();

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

  async function handleLogout() {
    await logout();
    navigation.replace('Login');
  }

  async function handleDeleteHistory() {
    if (!user) return;

    const performDelete = async () => {
      try {
        console.log(`[Profile] Menghapus riwayat untuk userId: ${user.id}`);
        // 1. Delete from backend database
        try {
          const resBookings = await apiRequest<{ message: string }>(`/bookings/user/${user.id}`, { method: 'DELETE' });
          console.log('[Profile] Backend bookings delete response:', resBookings);

          const resNotifs = await apiRequest<{ message: string }>(`/notifications/user/${user.id}`, { method: 'DELETE' });
          console.log('[Profile] Backend notifications delete response:', resNotifs);
        } catch (apiErr: any) {
          console.error("[Profile] Gagal menghapus riwayat di backend:", apiErr.message);
          if (Platform.OS === 'web') {
            console.error('Gagal menghapus riwayat di server: ' + apiErr.message);
          } else {
            Alert.alert('Gagal di Database', 'Gagal menghapus riwayat di server: ' + apiErr.message);
          }
          return; // Batalkan pembersihan lokal jika backend gagal
        }

        // 2. Clear local caches
        await AsyncStorage.multiRemove([
          `booking_history_${user.email}`,
          `bookings_${user.email}`,
          `notifications_${user.email}`,
          `dashboard_stats_${user.email}`
        ]);

        if (Platform.OS !== 'web') {
          Alert.alert('Berhasil', 'Semua riwayat booking pendaftaran dan notifikasi berhasil dihapus.');
        }
      } catch (err: any) {
        if (Platform.OS === 'web') {
          console.error('Terjadi kesalahan saat menghapus data:', err.message);
        } else {
          Alert.alert('Gagal', 'Terjadi kesalahan saat menghapus data: ' + err.message);
        }
      }
    };

    if (Platform.OS === 'web') {
      await performDelete();
    } else {
      Alert.alert(
        'Konfirmasi Hapus',
        'Apakah Anda yakin ingin menghapus semua riwayat booking dan notifikasi? Tindakan ini tidak dapat dibatalkan.',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus Semua',
            style: 'destructive',
            onPress: performDelete
          }
        ]
      );
    }
  }

  return (
    <BackgroundContainer>
      <View style={styles.container}>
        <Animated.View style={[styles.profileCardWrapper, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          {/* Header Profile */}
          <View style={styles.headerContainer}>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={50} color="#FFFFFF" />
            </View>
            <Text style={styles.title}>IDENTITY CARD</Text>
            <Text style={styles.subtitle}>ACCESS STATUS: SECURE</Text>
          </View>

          {/* Identity Fields Card */}
          <View style={styles.card}>
            <View style={styles.infoRow}>
              <Text style={styles.label}>FULL NAME</Text>
              <Text style={styles.value}>{user?.name || 'CITRA'}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Text style={styles.label}>EMAIL ADDRESS</Text>
              <Text style={styles.value}>{user?.email || 'citra@student.ac.id'}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Text style={styles.label}>SYSTEM ROLE</Text>
              <View style={styles.roleContainer}>
                <Ionicons name="shield-checkmark" size={16} color={THEME.colors.green} style={styles.roleIcon} />
                <Text style={styles.roleValue}>{user?.role?.toUpperCase() || 'STUDENT'}</Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            <PrimaryButton 
              title="Hapus Semua Riwayat" 
              onPress={handleDeleteHistory} 
              color="red" 
            />
            <PrimaryButton 
              title="Logout / Terminate Session" 
              onPress={handleLogout} 
              color="magenta" 
            />
            <PrimaryButton 
              title="Back to Dashboard" 
              onPress={() => navigation.goBack()} 
              color="cyan" 
            />
          </View>
        </Animated.View>
      </View>
    </BackgroundContainer>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 24, 
    justifyContent: 'center',
  },
  profileCardWrapper: {
    width: '100%',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#0284C7',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0px 6px 15px rgba(2, 132, 199, 0.25)',
      }
    })
  },
  title: { 
    fontSize: 24, 
    fontWeight: '900', 
    color: '#0284C7', 
    letterSpacing: 1.5,
  },
  subtitle: { 
    fontSize: 10, 
    color: THEME.colors.green, 
    letterSpacing: 2, 
    marginTop: 4,
    fontWeight: '800',
  },
  card: { 
    backgroundColor: THEME.colors.cardBg, 
    padding: 20, 
    borderRadius: 24, 
    borderWidth: THEME.glass.borderWidth, 
    borderColor: THEME.glass.borderColor, 
    marginBottom: 24,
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
  infoRow: {
    paddingVertical: 10,
  },
  label: { 
    fontSize: 10, 
    color: THEME.colors.textMuted, 
    letterSpacing: 1,
    fontWeight: '700',
    marginBottom: 4,
  },
  value: { 
    fontSize: 15, 
    color: THEME.colors.text, 
    fontWeight: '600',
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleIcon: {
    marginRight: 6,
  },
  roleValue: {
    fontSize: 15,
    color: THEME.colors.green,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(2, 132, 199, 0.1)',
    marginVertical: 4,
  },
  actionsContainer: {
    marginTop: 8,
  },
});
