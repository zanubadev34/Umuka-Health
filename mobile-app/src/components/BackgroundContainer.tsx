import React from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { THEME } from '../theme';

const { width, height } = Dimensions.get('window');

interface BackgroundContainerProps {
  children: React.ReactNode;
}

export default function BackgroundContainer({ children }: BackgroundContainerProps) {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[THEME.colors.bgGradientStart, THEME.colors.bgGradientEnd]}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0.1, y: 0.1 }}
        end={{ x: 0.9, y: 0.9 }}
      />
      
      {/* Glossy Frutiger Aero Bubbles */}
      <View style={[styles.bubble, styles.bubble1]} />
      <View style={[styles.bubble, styles.bubble2]} />
      <View style={[styles.bubble, styles.bubble3]} />
      <View style={[styles.bubble, styles.bubble4]} />

      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  content: {
    flex: 1,
  },
  bubble: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  bubble1: {
    width: width * 0.5,
    height: width * 0.5,
    top: -20,
    left: -40,
    backgroundColor: 'rgba(2, 132, 199, 0.08)',
  },
  bubble2: {
    width: width * 0.35,
    height: width * 0.35,
    bottom: height * 0.2,
    right: -40,
    backgroundColor: 'rgba(22, 163, 74, 0.06)',
  },
  bubble3: {
    width: 60,
    height: 60,
    top: height * 0.3,
    left: width * 0.1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    opacity: 0.8,
  },
  bubble4: {
    width: 30,
    height: 30,
    top: height * 0.25,
    left: width * 0.22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    opacity: 0.6,
  },
});
