import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { AuthProvider } from './src/context/AuthContext';
import BookingHistoryScreen from './src/screens/BookingHistoryScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import LoginScreen from './src/screens/LoginScreen';
import NotificationScreen from './src/screens/NotificationScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import PoliDetailScreen from './src/screens/PoliDetailScreen';
import PaymentReceiptScreen from './src/screens/PaymentReceiptScreen';
import AdminBookingScreen from './src/screens/AdminBookingScreen';
import { THEME } from './src/theme';

export type PaymentReceipt = {
  invoiceId: string;
  patientName: string;
  patientEmail: string;
  poliName: string;
  visitDate: string;
  complaint: string;
  serviceFee: number;
  adminFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  diagnosis?: string;
  diseaseDescription?: string;
  medicine?: string;
};

export type LocalBooking = {
  id: string;
  poliName: string;
  serviceId: number;
  complaint: string;
  bookingDate: string;
  status: string;
  createdAt: string;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Dashboard: undefined;
  BookingHistory: undefined;
  Notifications: undefined;
  Profile: undefined;
  PoliDetail: {
    poliId: number;
    poliName: string;
    description: string;
    operationalHours: string;
  };
  PaymentReceipt: {
    receipt: PaymentReceipt;
  };
  BookingForm: {
    serviceId: number;
    serviceName: string;
  };
  Services: undefined;
  AdminBooking: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerStyle: { backgroundColor: THEME.colors.background },
            headerTintColor: THEME.colors.cyan,
            headerTitleStyle: { fontWeight: '900' },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
          <Stack.Screen name="BookingHistory" component={BookingHistoryScreen} options={{ title: 'Riwayat Booking' }} />
          <Stack.Screen name="Notifications" component={NotificationScreen} options={{ title: 'Notifikasi' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil Saya' }} />
          <Stack.Screen name="PoliDetail" component={PoliDetailScreen} options={{ title: 'Detail Poli' }} />
          <Stack.Screen name="PaymentReceipt" component={PaymentReceiptScreen} options={{ headerShown: false }} />
          <Stack.Screen name="AdminBooking" component={AdminBookingScreen} options={{ title: 'Kelola Booking (Admin)', headerLeft: () => null }} />
        </Stack.Navigator>
        <StatusBar style="dark" />
      </NavigationContainer>
    </AuthProvider>
  );
}
