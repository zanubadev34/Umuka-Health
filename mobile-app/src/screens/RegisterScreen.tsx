import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState, useEffect, useRef } from 'react';
import { 
  Alert, 
  Animated, 
  StyleSheet, 
  Text, 
  TextInput, 
  View, 
  ActivityIndicator, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  Pressable,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { RootStackParamList } from '../../App';
import PrimaryButton from '../components/PrimaryButton';
import BackgroundContainer from '../components/BackgroundContainer';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config';
import { THEME } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  
  // User Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Real KTM photo/selection state
  const [selectedKtmImage, setSelectedKtmImage] = useState<string | null>(null);
  
  const [isScanning, setIsScanning] = useState(false);
  const [isScanned, setIsScanned] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [scanErrorType, setScanErrorType] = useState<'none' | 'invalid' | 'buram'>('none');
  const [skippedScan, setSkippedScan] = useState(false);
  
  // Extracted Student Info
  const [nim, setNim] = useState('');
  const [ttl, setTtl] = useState('');
  const [studyProgram, setStudyProgram] = useState('');
  const [faculty, setFaculty] = useState('');
  const [university, setUniversity] = useState('');

  const [loading, setLoading] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Reset all registration & scan states when mounted
  useEffect(() => {
    setName('');
    setEmail('');
    setPassword('');
    setSelectedKtmImage(null);
    setIsScanned(false);
    setScanSuccess(false);
    setScanErrorType('none');
    setNim('');
    setTtl('');
    setStudyProgram('');
    setFaculty('');
    setUniversity('');

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  // Launch camera to take KTM photo
  async function handleTakeKTMPhoto() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Akses Ditolak', 'Aplikasi membutuhkan izin kamera untuk mengambil foto KTM.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        setSelectedKtmImage(uri);
        console.log("Selected KTM image:", uri);
        // Clear old states
        setIsScanned(false);
        setScanSuccess(false);
      }
    } catch (err) {
      console.warn("Gagal membuka kamera:", err);
      Alert.alert('Gagal', 'Terjadi kesalahan saat membuka kamera.');
    }
  }

  // Open library to choose KTM from gallery
  async function handlePickKTMFromGallery() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Akses Ditolak', 'Aplikasi membutuhkan izin galeri untuk memilih foto KTM.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        setSelectedKtmImage(uri);
        console.log("Selected KTM image:", uri);
        // Clear old states
        setIsScanned(false);
        setScanSuccess(false);
      }
    } catch (err) {
      console.warn("Gagal membuka galeri:", err);
      Alert.alert('Gagal', 'Terjadi kesalahan saat membuka galeri.');
    }
  }

  // Send selected image to auth-service via multipart upload
  async function handleScanKTM() {
    if (!selectedKtmImage) {
      Alert.alert('Peringatan', 'Pilih atau ambil foto KTM terlebih dahulu.');
      return;
    }

    setIsScanning(true);
    setScanSuccess(false);
    setScanErrorType('none');

    const scanUrl = `${API_URL}/auth/scan-ktm`;
    console.log("Scan KTM URL:", scanUrl);

    try {
      // Build FormData payload
      const formData = new FormData();
      if (Platform.OS === 'web') {
        if (selectedKtmImage.startsWith('data:')) {
          const res = await fetch(selectedKtmImage);
          const blob = await res.blob();
          formData.append('ktmImage', blob, 'ktm_image.png');
        } else {
          formData.append('ktmImage', selectedKtmImage);
        }
      } else {
        const uriParts = selectedKtmImage.split('.');
        const fileType = uriParts[uriParts.length - 1] || 'png';
        formData.append('ktmImage', {
          uri: selectedKtmImage,
          name: `ktm_image.${fileType}`,
          type: `image/${fileType}`,
        } as any);
      }

      // Fetch gateway scan endpoint
      const response = await fetch(scanUrl, {
        method: 'POST',
        headers: {
          // fetch automatically generates the correct boundary headers for multipart/form-data
          'Accept': 'application/json',
        },
        body: formData,
      });

      const data = await response.json();
      console.log("Scan KTM response:", data);

      if (!response.ok) {
        throw new Error(data.message || 'Gagal membaca data KTM.');
      }

      if (data.isUmukaStudent) {
        setScanSuccess(true);
        setIsScanned(true);
        // Populate inputs with scanned data
        setNim(data.studentData.nim || '');
        setName(data.studentData.name || '');
        setTtl(data.studentData.ttl || '');
        setStudyProgram(data.studentData.studyProgram || '');
        setFaculty(data.studentData.faculty || '');
        setUniversity(data.studentData.university || '');
        
        // Auto-generate student email address
        if (data.studentData.name) {
          const cleanName = data.studentData.name.toLowerCase().replace(/\s+/g, '');
          setEmail(`${cleanName}@student.ac.id`);
        }
      }
    } catch (error: any) {
      console.log("Scan KTM error:", error);
      setIsScanned(true);
      setScanSuccess(false);
      
      // Clear form so user can't register with old mock data
      setNim('');
      setTtl('');
      setStudyProgram('');
      setFaculty('');
      setUniversity('');

      const msg = error.message?.toLowerCase() || '';
      if (msg.includes('kurang jelas') || msg.includes('blur')) {
        setScanErrorType('buram');
      } else {
        setScanErrorType('invalid');
      }
      Alert.alert('Validasi Gagal', error.message || 'KTM tidak valid atau gambar kurang jelas.');
    } finally {
      setIsScanning(false);
    }
  }

  async function handleRegister() {
    if (!name || !email || !password || !nim) {
      Alert.alert('Error', 'Semua kolom data wajib diisi (Nama, NIM, Email, Password).');
      return;
    }
    setLoading(true);

    // Extract birthPlace and birthDate from ttl
    let birthPlace = '';
    let birthDate = '';
    const commaIndex = ttl.indexOf(',');
    if (commaIndex !== -1) {
      birthPlace = ttl.substring(0, commaIndex).trim();
      birthDate = ttl.substring(commaIndex + 1).trim();
    } else {
      const parts = ttl.split(/\s+/);
      if (parts.length >= 2) {
        birthPlace = parts[0].trim();
        birthDate = parts.slice(1).join(' ').trim();
      }
    }

    try {
      await register(
        name,
        email,
        password,
        nim,
        studyProgram,
        faculty,
        university,
        scanSuccess,
        selectedKtmImage || '',
        ttl,
        birthPlace,
        birthDate
      );
      Alert.alert('Registrasi Berhasil', `Selamat datang ${name}! Akun Anda berhasil terdaftar.`, [
        { text: 'OK', onPress: () => navigation.replace('Dashboard') }
      ]);
    } catch (error: any) {
      Alert.alert('Register Gagal', error.message || 'Gagal mendaftarkan akun.');
    } finally {
      setLoading(false);
    }
  }

  const isScanDisabled = !selectedKtmImage || isScanning;

  // Register disabled until scan is validated and required fields are populated
  const isRegisterDisabled = 
    (!scanSuccess && !skippedScan) || 
    !nim.trim() || 
    !name.trim() || 
    !email.trim() || 
    !password.trim() || 
    password.length < 6;

  return (
    <BackgroundContainer>
      <KeyboardAvoidingView 
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.formContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            
            <View style={styles.iconHeaderContainer}>
              <View style={styles.iconCircle}>
                <Ionicons name="person-add" size={40} color="#FFFFFF" />
              </View>
              <Text style={styles.title}>REGISTRASI MAHASISWA</Text>
              <Text style={styles.subtitle}>UNIVERSITAS MUHAMMADIYAH KARANGANYAR (UMUKA)</Text>
            </View>

            {/* Info Banner */}
            <View style={styles.infoBanner}>
              <Ionicons name="information-circle-outline" size={18} color="#0284C7" style={{ marginRight: 8 }} />
              <Text style={styles.infoBannerText}>
                Layanan ini khusus untuk mahasiswa Universitas Muhammadiyah Karanganyar (UMUKA).
              </Text>
            </View>

            <View style={styles.dividerContainer}>
              <View style={styles.glossyLine} />
            </View>

            {/* SECTION 1: CAPTURE KTM */}
            <Text style={styles.sectionHeader}>TAHAP 1: UPLOAD & VERIFIKASI KTM</Text>

            <View style={styles.photoActionContainer}>
              <Pressable onPress={handleTakeKTMPhoto} style={styles.captureBtn}>
                <LinearGradient
                  colors={['#0EA5E9', '#0284C7']}
                  style={styles.actionBtnGradient}
                >
                  <Ionicons name="camera-outline" size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.actionBtnText}>Ambil Foto KTM</Text>
                </LinearGradient>
              </Pressable>

              <Pressable onPress={handlePickKTMFromGallery} style={styles.galleryBtn}>
                <LinearGradient
                  colors={['#7C3AED', '#6D28D9']}
                  style={styles.actionBtnGradient}
                >
                  <Ionicons name="images-outline" size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.actionBtnText}>Pilih dari Galeri</Text>
                </LinearGradient>
              </Pressable>
            </View>

            {/* Selected Image Preview */}
            {selectedKtmImage && (
              <View style={styles.previewContainer}>
                <Text style={styles.previewTitle}>Preview Foto KTM:</Text>
                <Image source={{ uri: selectedKtmImage }} style={styles.previewImage} resizeMode="contain" />
              </View>
            )}

            {isScanning ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={THEME.colors.cyan} />
                <Text style={styles.loadingText}>Sedang membaca data KTM...</Text>
              </View>
            ) : (
              <Pressable 
                onPress={handleScanKTM} 
                disabled={isScanDisabled} 
                style={({ pressed }) => [
                  styles.scanButton,
                  isScanDisabled ? styles.scanButtonDisabled : {},
                  pressed && !isScanDisabled ? { opacity: 0.8 } : {}
                ]}
              >
                <LinearGradient
                  colors={isScanDisabled ? ['#CBD5E1', '#94A3B8'] : ['#10B981', '#059669']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.scanButtonGradient}
                >
                  <Ionicons name="scan-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.scanButtonText}>SCAN KTM SEKARANG</Text>
                </LinearGradient>
              </Pressable>
            )}

            {/* Tombol Skip Scan */}
            {!scanSuccess && !skippedScan && (
              <Pressable 
                onPress={() => {
                  setSkippedScan(true);
                  setUniversity('Universitas Muhammadiyah Karanganyar');
                }} 
                style={({ pressed }) => [
                  styles.skipButton,
                  pressed ? { opacity: 0.7 } : {}
                ]}
              >
                <Ionicons name="arrow-forward-outline" size={16} color={THEME.colors.textMuted} style={{ marginRight: 6 }} />
                <Text style={styles.skipButtonText}>Lewati Scan, Isi Data Manual</Text>
              </Pressable>
            )}

            {/* Scan Feedback State Banner */}
            {isScanned && (
              <View style={styles.feedbackContainer}>
                {scanSuccess ? (
                  <View style={[styles.feedbackBanner, styles.feedbackSuccess]}>
                    <Ionicons name="checkmark-circle" size={18} color="#16A34A" style={{ marginRight: 8 }} />
                    <Text style={[styles.feedbackText, { color: '#16A34A' }]}>
                      KTM UMUKA berhasil diverifikasi.
                    </Text>
                  </View>
                ) : scanErrorType === 'buram' ? (
                  <View style={[styles.feedbackBanner, styles.feedbackBuram]}>
                    <Ionicons name="warning" size={18} color="#D97706" style={{ marginRight: 8 }} />
                    <Text style={[styles.feedbackText, { color: '#D97706' }]}>
                      Gambar KTM kurang jelas. Pastikan tulisan Universitas Muhammadiyah Karanganyar atau UMUKA terlihat.
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.feedbackBanner, styles.feedbackError]}>
                    <Ionicons name="close-circle" size={18} color="#DC2626" style={{ marginRight: 8 }} />
                    <Text style={[styles.feedbackText, { color: '#DC2626' }]}>
                      KTM tidak valid. Sistem ini hanya menerima mahasiswa UMUKA.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Skip Scan Feedback */}
            {skippedScan && !scanSuccess && (
              <View style={[styles.feedbackBanner, styles.feedbackSkipped]}>
                <Ionicons name="create-outline" size={18} color="#0284C7" style={{ marginRight: 8 }} />
                <Text style={[styles.feedbackText, { color: '#0284C7' }]}>
                  Mode manual aktif. Silakan isi data mahasiswa di bawah.
                </Text>
              </View>
            )}

            <View style={styles.dividerContainer}>
              <View style={styles.glossyLine} />
            </View>

            {/* Detected Card details */}
            {scanSuccess && (
              <View style={styles.academicInfoCard}>
                <Text style={styles.academicTitle}>Data Mahasiswa Terdeteksi</Text>
                <Text style={styles.academicText}>👤 Nama: {name || '-'}</Text>
                <Text style={styles.academicText}>💳 NIM: {nim || '-'}</Text>
                <Text style={styles.academicText}>📅 TTL: {ttl || '-'}</Text>
                <Text style={styles.academicText}>🎓 Prodi: {studyProgram || '-'}</Text>
                <Text style={styles.academicText}>🏛️ Fakultas: {faculty || '-'}</Text>
                <Text style={styles.academicText}>🏫 Universitas: {university || '-'}</Text>
              </View>
            )}

            {/* SECTION 2: VERIFICATION / EDITABLE FORM */}
            <Text style={styles.sectionHeader}>TAHAP 2: VERIFIKASI / FORM REGISTRASI</Text>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>NAMA LENGKAP</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Masukkan nama lengkap" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={name} 
                  onChangeText={setName} 
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>NIM</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="id-card-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Masukkan NIM" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={nim} 
                  onChangeText={setNim} 
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>TTL (TEMPAT, TANGGAL LAHIR)</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="calendar-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Contoh: Karanganyar, 12 Januari 2003" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={ttl} 
                  onChangeText={setTtl} 
                />
              </View>
              {!ttl && scanSuccess && (
                <Text style={styles.helperText}>
                  TTL belum terbaca otomatis. Silakan isi manual sesuai KTM.
                </Text>
              )}
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>PROGRAM STUDI</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="school-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Masukkan program studi" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={studyProgram} 
                  onChangeText={setStudyProgram} 
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>FAKULTAS</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="business-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Masukkan fakultas" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={faculty} 
                  onChangeText={setFaculty} 
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>UNIVERSITAS</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="library-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Masukkan universitas" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={university} 
                  onChangeText={setUniversity} 
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>EMAIL MAHASISWA</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="nama@student.ac.id" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={email} 
                  onChangeText={setEmail} 
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>PASSWORD (MIN. 6 KARAKTER)</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Masukkan password baru" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={password} 
                  onChangeText={setPassword} 
                  secureTextEntry 
                />
              </View>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={THEME.colors.purple} />
                <Text style={styles.loadingText}>MEMBUAT AKUN MAHASISWA...</Text>
              </View>
            ) : (
              <View style={styles.buttonsContainer}>
                <Pressable 
                  onPress={handleRegister} 
                  disabled={isRegisterDisabled}
                  style={({ pressed }) => [
                    styles.registerButton,
                    isRegisterDisabled ? styles.registerButtonDisabled : {},
                    pressed && !isRegisterDisabled ? { opacity: 0.8 } : {}
                  ]}
                >
                  <LinearGradient
                    colors={isRegisterDisabled ? ['#CBD5E1', '#94A3B8'] : ['#7C3AED', '#DB2777']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.registerGradient}
                  >
                    <Text style={styles.registerButtonText}>REGISTER SEKARANG</Text>
                  </LinearGradient>
                </Pressable>

                <PrimaryButton 
                  title="Back to Login" 
                  onPress={() => navigation.goBack()} 
                  color="cyan" 
                />
              </View>
            )}

            <Text style={styles.footerText}>SECURE STUDENT TERMINAL // v3.0</Text>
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
    padding: 16 
  },
  formContainer: {
    backgroundColor: THEME.colors.cardBg,
    borderWidth: THEME.glass.borderWidth,
    borderColor: THEME.glass.borderColor,
    borderRadius: THEME.glass.borderRadius,
    padding: 20,
    marginTop: 20,
    marginBottom: 20,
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
        boxShadow: '0px 10px 30px rgba(124, 58, 237, 0.15)',
        backdropFilter: 'blur(20px)',
      }
    }),
  },
  iconHeaderContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: THEME.colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  title: { 
    fontSize: 20, 
    fontWeight: '900', 
    textAlign: 'center', 
    color: THEME.colors.purple,
    letterSpacing: 1,
  },
  subtitle: { 
    fontSize: 9, 
    fontWeight: '800', 
    textAlign: 'center', 
    color: THEME.colors.cyan,
    letterSpacing: 0.5,
    marginTop: 4,
    paddingHorizontal: 8,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.25)',
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 11,
    color: '#0284C7',
    fontWeight: '700',
    lineHeight: 16,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '900',
    color: THEME.colors.purple,
    letterSpacing: 1,
    marginBottom: 14,
    textTransform: 'uppercase',
  },
  dividerContainer: {
    alignItems: 'center',
    marginVertical: 18,
  },
  glossyLine: {
    height: 2,
    width: '100%',
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
  },
  photoActionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 10,
  },
  captureBtn: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  galleryBtn: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  actionBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  previewContainer: {
    marginBottom: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  previewTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
  },
  inputContainer: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 1,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.inputBg,
    borderWidth: 1.5,
    borderColor: 'rgba(124, 58, 237, 0.18)',
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: { 
    flex: 1,
    paddingVertical: 10,
    color: THEME.colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  scanButton: {
    borderRadius: 50,
    overflow: 'hidden',
    marginBottom: 14,
  },
  scanButtonDisabled: {
    opacity: 0.6,
  },
  scanButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  scanButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  feedbackContainer: {
    marginBottom: 14,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
  },
  feedbackSuccess: {
    backgroundColor: 'rgba(22, 163, 74, 0.08)',
    borderColor: 'rgba(22, 163, 74, 0.3)',
  },
  feedbackBuram: {
    backgroundColor: 'rgba(217, 121, 6, 0.08)',
    borderColor: 'rgba(217, 121, 6, 0.3)',
  },
  feedbackError: {
    backgroundColor: 'rgba(220, 38, 38, 0.08)',
    borderColor: 'rgba(220, 38, 38, 0.3)',
  },
  feedbackSkipped: {
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
    borderColor: 'rgba(2, 132, 199, 0.25)',
    marginBottom: 14,
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginBottom: 10,
  },
  skipButtonText: {
    color: THEME.colors.textMuted,
    fontWeight: '700',
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  feedbackText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
  },
  academicInfoCard: {
    backgroundColor: 'rgba(124, 58, 237, 0.05)',
    borderWidth: 1.5,
    borderColor: 'rgba(124, 58, 237, 0.15)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  academicTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.purple,
    letterSpacing: 0.8,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  academicText: {
    fontSize: 13,
    color: THEME.colors.text,
    fontWeight: '600',
    marginBottom: 5,
  },
  helperText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
    marginTop: 4,
  },
  buttonsContainer: {
    marginTop: 10,
  },
  registerButton: {
    borderRadius: 50,
    overflow: 'hidden',
    marginBottom: 12,
  },
  registerButtonDisabled: {
    opacity: 0.6,
  },
  registerGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 0.8,
  },
  loadingContainer: {
    marginVertical: 14,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.purple,
    letterSpacing: 1.2,
  },
  footerText: {
    fontSize: 8,
    color: THEME.colors.textMuted,
    textAlign: 'center',
    marginTop: 20,
    letterSpacing: 0.5,
    fontWeight: '700',
  },
});
