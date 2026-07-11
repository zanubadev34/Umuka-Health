import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../App';
import BackgroundContainer from '../components/BackgroundContainer';
import { THEME } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentReceipt'>;

function formatRupiah(amount: number): string {
  return 'Rp ' + amount.toLocaleString('id-ID');
}

function statusColor(status: string): string {
  if (status === 'Lunas') return '#10B981';
  if (status === 'Diproses') return '#F59E0B';
  return '#6B7280';
}

function statusIcon(status: string): string {
  if (status === 'Lunas') return 'checkmark-circle';
  if (status === 'Diproses') return 'sync-circle';
  return 'time';
}

export default function PaymentReceiptScreen({ route, navigation }: Props) {
  const { receipt } = route.params;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;


  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  function ReceiptRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
    return (
      <View style={styles.row}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={[styles.rowValue, bold && styles.rowValueBold]}>{value}</Text>
      </View>
    );
  }

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const handlePressIn = () =>
    Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start();
  const handlePressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();



  return (
    <BackgroundContainer>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {/* Header */}
          <LinearGradient
            colors={['#0EA5E9', '#06B6D4', '#34D399']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.receiptHeader}
          >
            <View style={styles.headerIconCircle}>
              <Ionicons name="receipt-outline" size={36} color="#fff" />
            </View>
            <Text style={styles.headerTitle}>Struk Pembayaran</Text>
            <Text style={styles.invoiceId}>{receipt.invoiceId}</Text>
          </LinearGradient>

          {/* Status Badge */}
          <View style={styles.statusBadgeRow}>
            <View style={[styles.statusBadge, { backgroundColor: statusColor(receipt.paymentStatus) + '15', borderColor: statusColor(receipt.paymentStatus) + '40' }]}>
              <Ionicons name={statusIcon(receipt.paymentStatus) as any} size={16} color={statusColor(receipt.paymentStatus)} />
              <Text style={[styles.statusText, { color: statusColor(receipt.paymentStatus) }]}>
                {receipt.paymentStatus}
              </Text>
            </View>
          </View>

          {/* Patient Info */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Data Pasien</Text>
            <ReceiptRow label="Nama" value={receipt.patientName} />
            <View style={styles.divider} />
            <ReceiptRow label="Email" value={receipt.patientEmail} />
          </View>

          {/* Booking Info */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Detail Layanan</Text>
            <ReceiptRow label="Poli" value={receipt.poliName} />
            <View style={styles.divider} />
            <ReceiptRow label="Tanggal Kunjungan" value={receipt.visitDate} />
            <View style={styles.divider} />
            <ReceiptRow label="Keluhan" value={receipt.complaint} />
          </View>

          {/* Hasil Pemeriksaan */}
          {(receipt.diagnosis || receipt.medicine) && (
            <View style={styles.card}>
              <Text style={[styles.cardTitle, { color: THEME.colors.green }]}>Hasil Pemeriksaan</Text>
              {receipt.diagnosis ? (
                <>
                  <ReceiptRow label="Diagnosis" value={receipt.diagnosis} />
                  {receipt.diseaseDescription || receipt.medicine ? <View style={styles.divider} /> : null}
                </>
              ) : null}
              {receipt.diseaseDescription ? (
                <>
                  <ReceiptRow label="Keterangan" value={receipt.diseaseDescription} />
                  {receipt.medicine ? <View style={styles.divider} /> : null}
                </>
              ) : null}
              {receipt.medicine ? (
                <ReceiptRow label="Obat" value={receipt.medicine} />
              ) : null}
            </View>
          )}

          {/* Payment Breakdown */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Rincian Pembayaran</Text>
            <ReceiptRow label="Biaya Layanan" value={formatRupiah(receipt.serviceFee)} />
            <View style={styles.divider} />
            <ReceiptRow label="Biaya Admin" value={formatRupiah(receipt.adminFee)} />
            <View style={styles.totalDivider} />
            <ReceiptRow label="TOTAL PEMBAYARAN" value={formatRupiah(receipt.total)} bold />
          </View>

          {/* Footer note */}
          <Text style={styles.footerNote}>
            Struk ini telah otomatis disimpan ke Riwayat Booking Anda.
          </Text>

          {/* Back Button */}
          <Animated.View style={{ transform: [{ scale: scaleAnim }], marginTop: 12 }}>
            <Pressable
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              onPress={() => navigation.navigate('Dashboard')}
            >
              <LinearGradient
                colors={['#0EA5E9', '#06B6D4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.backButton}
              >
                <Ionicons name="home-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.backButtonText}>Kembali ke Dashboard</Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </BackgroundContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  receiptHeader: {
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    marginBottom: 16,
  },
  headerIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  invoiceId: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  statusBadgeRow: {
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 50,
    borderWidth: 1.5,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
    ...Platform.select({
      ios: { shadowColor: '#0284C7', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 10 },
      android: { elevation: 4 },
      web: { boxShadow: '0 4px 16px rgba(2,132,199,0.1)' },
    }),
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0EA5E9',
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 6,
  },
  rowLabel: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    fontWeight: '500',
    flex: 1,
  },
  rowValue: {
    fontSize: 13,
    color: THEME.colors.text,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  rowValueBold: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0284C7',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(2,132,199,0.08)',
    marginVertical: 2,
  },
  totalDivider: {
    height: 1.5,
    backgroundColor: 'rgba(2,132,199,0.2)',
    marginVertical: 8,
  },
  footerNote: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 50,
    marginTop: 4,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 50,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
  },
});
