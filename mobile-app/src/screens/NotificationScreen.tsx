import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { FlatList, StyleSheet, Text, View, ActivityIndicator, RefreshControl, Pressable, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../api/client';
import BackgroundContainer from '../components/BackgroundContainer';
import { THEME } from '../theme';

type Notification = { id: number; title: string; message: string; isRead: boolean; createdAt: string };
type User = { id: number; name: string; email: string; role: string };

export default function NotificationScreen() {
  const isFocused = useIsFocused();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const formatDateIndo = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      
      const months = [
        "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
        "Jul", "Agt", "Sep", "Okt", "Nov", "Des"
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

  const loadNotifications = async () => {
    try {
      const rawUser = await AsyncStorage.getItem('user');
      const user = rawUser ? (JSON.parse(rawUser) as User) : null;
      if (!user) throw new Error('User data missing');

      const cacheKey = `notifications_${user.email}`;

      // Load local notifications (written by PoliDetailScreen on booking)
      const localRaw = await AsyncStorage.getItem(cacheKey);
      const localNotifs: Notification[] = localRaw ? JSON.parse(localRaw) : [];
      setNotifications(localNotifs);

      // Try to also fetch backend notifs and merge (additive, no replace)
      try {
        const data = await apiRequest<{ notifications: Notification[] }>(`/notifications/user/${user.id}`);
        if (data.notifications && data.notifications.length > 0) {
          const localIds = new Set(localNotifs.map(n => n.id));
          const backendOnly = data.notifications.filter(n => !localIds.has(n.id));
          const merged = [...localNotifs, ...backendOnly];
          setNotifications(merged);
          await AsyncStorage.setItem(cacheKey, JSON.stringify(merged));
        }
      } catch (_) {
        // backend tidak tersedia, pakai lokal saja
      }

      setIsOffline(false);
    } catch (error: any) {
      console.warn("Gagal load notifications:", error.message);
      setIsOffline(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleMarkAsRead = async (id: number) => {
    const rawUser = await AsyncStorage.getItem('user');
    const user = rawUser ? (JSON.parse(rawUser) as User) : null;

    setNotifications(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, isRead: true } : n);
      // Persist updated list back to per-user cache
      if (user) {
        AsyncStorage.setItem(`notifications_${user.email}`, JSON.stringify(updated));
      }
      return updated;
    });
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
    } catch (error) {
      console.log("Offline mark read: bypass API update.");
    }
  };

  useEffect(() => {
    if (isFocused) {
      loadNotifications();
    }
  }, [isFocused]);

  const onRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  const getNotifIcon = (title: string) => {
    const titleLower = title.toLowerCase();
    if (titleLower.includes('booking') || titleLower.includes('buat')) return 'calendar';
    if (titleLower.includes('reminder') || titleLower.includes('jadwal') || titleLower.includes('mendekat')) return 'time';
    if (titleLower.includes('status')) return 'sync';
    return 'information-circle';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={THEME.colors.cyan} />
        <Text style={styles.loadingText}>BUFFERING STREAM CHANNELS...</Text>
      </View>
    );
  }

  // Animated notification item
  function NotificationItem({ item, index }: { item: Notification; index: number }) {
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

    const accentColor = item.isRead ? THEME.colors.textMuted : '#0284C7';
    const cardBorder = item.isRead ? 'rgba(2, 132, 199, 0.1)' : '#0284C7';

    return (
      <Animated.View style={[
        styles.cardWrapper,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
      ]}>
        <Pressable 
          style={[
            styles.card, 
            { 
              borderColor: item.isRead ? 'rgba(0, 0, 0, 0.05)' : cardBorder + '30',
              opacity: item.isRead ? 0.8 : 1 
            }
          ]}
          onPress={() => !item.isRead && handleMarkAsRead(item.id)}
        >
          <View style={styles.cardHeader}>
            <View style={styles.titleRow}>
              <Ionicons 
                name={getNotifIcon(item.title) as any} 
                size={18} 
                color={accentColor} 
                style={styles.icon}
              />
              <Text style={[styles.title, { color: item.isRead ? THEME.colors.text : '#0284C7' }]}>
                {item.title.toUpperCase()}
              </Text>
            </View>
            {!item.isRead && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>NEW</Text>
              </View>
            )}
          </View>
          
          <Text style={styles.message}>{item.message}</Text>
          
          <View style={styles.footerRow}>
            <Text style={styles.time}>{formatDateIndo(item.createdAt)}</Text>
            {!item.isRead && (
              <Text style={styles.readActionText}>[ TAP TO ACKNOWLEDGE ]</Text>
            )}
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <BackgroundContainer>
      <View style={styles.container}>
        {isOffline && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerText}>⚡ OFFLINE MODE: CACHED ALERT CHANNELS ⚡</Text>
          </View>
        )}

        <FlatList
          data={notifications}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.colors.cyan} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Belum ada notifikasi</Text>
            </View>
          }
          renderItem={({ item, index }) => <NotificationItem item={item} index={index} />}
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
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
    borderWidth: 1,
    borderColor: '#0284C7',
    padding: 10,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 16,
    alignItems: 'center',
  },
  offlineBannerText: {
    color: '#0284C7',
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
        boxShadow: '0px 6px 20px rgba(2, 132, 199, 0.08)',
        backdropFilter: 'blur(10px)',
      }
    })
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  icon: {
    marginRight: 8,
  },
  title: { 
    fontWeight: '900', 
    fontSize: 13, 
    letterSpacing: 0.5,
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: THEME.colors.green,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  message: {
    color: THEME.colors.text,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.85,
    marginBottom: 12,
    paddingLeft: 26,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.1)',
    paddingTop: 8,
    paddingLeft: 26,
  },
  time: { 
    color: THEME.colors.textMuted, 
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  readActionText: {
    fontSize: 9,
    color: '#0284C7',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
