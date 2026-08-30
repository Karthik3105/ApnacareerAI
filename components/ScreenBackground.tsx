import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface ScreenBackgroundProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export const APP_GRADIENT_COLORS = ['#070b14', '#0d172e', '#060a12'] as const;

export default function ScreenBackground({ children, style }: ScreenBackgroundProps) {
  return (
    <View style={[styles.container, style]}>
      <LinearGradient
        colors={APP_GRADIENT_COLORS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070b14',
  },
});
