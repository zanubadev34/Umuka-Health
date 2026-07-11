import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState, useEffect, useRef } from 'react';
import { Alert, Animated, StyleSheet, Text, TextInput, View, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../App';
import PrimaryButton from '../components/PrimaryButton';
import BackgroundContainer from '../components/BackgroundContainer';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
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

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Error', 'Silakan masukkan email dan password');
      return;
    }
    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      if (loggedInUser.role === 'admin') {
        navigation.replace('AdminBooking');
      } else {
        navigation.replace('Dashboard');
      }
    } catch (error: any) {
      Alert.alert('Login Gagal', error.message || 'Koneksi ke server gagal.');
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
            {/* Visual Icon Header */}
            <View style={styles.iconHeaderContainer}>
              <View style={styles.iconCircle}>
                <Ionicons name="medical" size={40} color="#FFFFFF" />
              </View>
              <Text style={styles.title}>UMUKA HEALTH</Text>
              <Text style={styles.subtitle}>MONITORING & BOOKING SYSTEM</Text>
            </View>

            <View style={styles.dividerContainer}>
              <View style={styles.glossyLine} />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Enter email address" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={email} 
                  onChangeText={setEmail} 
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>PASSWORD</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color={THEME.colors.textMuted} style={styles.inputIcon} />
                <TextInput 
                  style={styles.input} 
                  placeholder="Enter secure passcode" 
                  placeholderTextColor={THEME.colors.textMuted}
                  value={password} 
                  onChangeText={setPassword} 
                  secureTextEntry 
                />
              </View>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={THEME.colors.cyan} />
                <Text style={styles.loadingText}>AUTHORIZING SECURE ACCESS...</Text>
              </View>
            ) : (
              <View style={styles.buttonsContainer}>
                <PrimaryButton title="Login" onPress={handleLogin} color="cyan" />
                <PrimaryButton 
                  title="Create New Account" 
                  onPress={() => navigation.navigate('Register')} 
                  color="green" 
                />
              </View>
            )}

            <Text style={styles.footerText}>SECURE HEALTH NETWORK // V.3.0</Text>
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
    padding: 24 
  },
  formContainer: {
    backgroundColor: THEME.colors.cardBg,
    borderWidth: THEME.glass.borderWidth,
    borderColor: THEME.glass.borderColor,
    borderRadius: THEME.glass.borderRadius,
    padding: 24,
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
        boxShadow: '0px 10px 30px rgba(2, 132, 199, 0.15)',
        backdropFilter: 'blur(20px)',
      }
    }),
  },
  iconHeaderContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#0284C7',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0px 6px 15px rgba(2, 132, 199, 0.3)',
      }
    })
  },
  title: { 
    fontSize: 28, 
    fontWeight: '900', 
    textAlign: 'center', 
    color: '#0284C7',
    letterSpacing: 1.5,
  },
  subtitle: { 
    fontSize: 10, 
    fontWeight: '700', 
    textAlign: 'center', 
    color: THEME.colors.green,
    letterSpacing: 2,
    marginTop: 4,
  },
  dividerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  glossyLine: {
    height: 3,
    width: '60%',
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
    borderRadius: 2,
  },
  inputContainer: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.colors.textMuted,
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.inputBg,
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.25)',
    borderRadius: 16,
    paddingHorizontal: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: { 
    flex: 1,
    paddingVertical: 12,
    color: THEME.colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  buttonsContainer: {
    marginTop: 16,
  },
  loadingContainer: {
    marginVertical: 24,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.cyan,
    letterSpacing: 1.5,
  },
  footerText: {
    fontSize: 9,
    color: THEME.colors.textMuted,
    textAlign: 'center',
    marginTop: 24,
    letterSpacing: 1,
    fontWeight: '700',
  },
});
