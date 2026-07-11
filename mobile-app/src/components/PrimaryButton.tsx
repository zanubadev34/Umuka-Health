import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, ViewStyle, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { THEME } from '../theme';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  color?: 'cyan' | 'magenta' | 'purple' | 'green' | 'red';
  style?: ViewStyle;
}

export default function PrimaryButton({ title, onPress, color = 'cyan', style }: PrimaryButtonProps) {
  const baseColor = THEME.colors[color];
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Press animations
  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  // Define gradients mapping
  const gradientMap = {
    cyan: ['#38BDF8', '#0284C7'],     // Watery Sky Blue
    magenta: ['#F472B6', '#DB2777'],  // Sweet Raspberry Magenta
    purple: ['#A78BFA', '#7C3AED'],   // Rich Lavender
    green: ['#4ADE80', '#16A34A'],    // Fresh Grass Green
    red: ['#F87171', '#DC2626'],      // Alert Red
  };

  const colors = (gradientMap[color] || gradientMap.cyan) as [string, string];

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        style={styles.pressable}
      >
        <LinearGradient
          colors={colors}
          style={styles.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        >
          {/* Glossy top-highlight overlay */}
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.4)', 'rgba(255, 255, 255, 0.05)']}
            style={styles.glossyOverlay}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          />
          <Text style={styles.text}>{title.toUpperCase()}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pressable: {
    marginVertical: 8,
    borderRadius: 28,
    overflow: 'hidden',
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
        boxShadow: '0px 4px 10px rgba(2, 132, 199, 0.25)',
      }
    }),
  },
  gradient: {
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  glossyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '48%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 1.5,
    fontSize: 14,
    textShadowColor: 'rgba(0, 0, 0, 0.15)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
