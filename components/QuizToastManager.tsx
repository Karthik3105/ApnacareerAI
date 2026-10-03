import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiClient } from '../services/apiClient';

const { width } = Dimensions.get('window');

export interface QuizReadyData {
  quizId: number;
  title: string;
}

interface ToastItem extends QuizReadyData {
  id: string;
  animation: Animated.Value;
}

// Global navigation ref to be set by App
export const globalNavigationRef = React.createRef<any>();

const QuizToastManager = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    // Listen for new ready quizzes
    const unsubscribe = apiClient.onQuizReady((data: QuizReadyData) => {
      const newToast: ToastItem = {
        ...data,
        id: Math.random().toString(36).substring(7),
        animation: new Animated.Value(0),
      };

      setToasts((prev) => [newToast, ...prev]);

      // Animate in
      Animated.timing(newToast.animation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });

    return () => unsubscribe();
  }, []);

  const removeToast = (id: string) => {
    const toast = toasts.find((t) => t.id === id);
    if (toast) {
      // Animate out
      Animated.timing(toast.animation, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      });
    }
  };

  const handleStartQuiz = (toast: ToastItem) => {
    removeToast(toast.id);
    if (globalNavigationRef.current) {
      globalNavigationRef.current.navigate('Study', {
        startQuizId: toast.quizId,
        startQuizTitle: toast.title,
      });
    }
  };

  if (toasts.length === 0) return null;

  return (
    <View style={styles.container} pointerEvents="box-none">
      {toasts.map((toast) => {
        const translateY = toast.animation.interpolate({
          inputRange: [0, 1],
          outputRange: [-50, 0],
        });
        const opacity = toast.animation.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        });

        return (
          <Animated.View
            key={toast.id}
            style={[
              styles.toastContainer,
              { transform: [{ translateY }], opacity },
            ]}
          >
            <View style={styles.toastLeft}>
              <View style={styles.headerRow}>
                <Ionicons name="trophy-outline" size={20} color="#fff" />
                <Text style={styles.toastTitle}>Quiz Ready! 🏆</Text>
              </View>
              <Text style={styles.toastSubtitle} numberOfLines={2}>
                "{toast.title}" is ready to take
              </Text>
            </View>

            <View style={styles.toastRight}>
              <TouchableOpacity
                style={styles.startBtn}
                onPress={() => handleStartQuiz(toast)}
                activeOpacity={0.8}
              >
                <Text style={styles.startBtnText}>Start Now</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => removeToast(toast.id)}
                hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              >
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50, // Below status bar
    left: 0,
    right: 0,
    zIndex: 9999,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  toastContainer: {
    width: Math.min(width - 32, 400),
    backgroundColor: '#e8f5e9',
    borderRadius: 12,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: 12,
    overflow: 'hidden',
  },
  toastLeft: {
    flex: 1,
    backgroundColor: '#4caf50',
    padding: 12,
    paddingLeft: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  toastTitle: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 6,
  },
  toastSubtitle: {
    color: '#e8f5e9',
    fontSize: 13,
    lineHeight: 18,
  },
  toastRight: {
    backgroundColor: '#e8f5e9',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  startBtn: {
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    marginRight: 10,
  },
  startBtnText: {
    color: '#2e7d32',
    fontWeight: 'bold',
    fontSize: 14,
  },
  closeBtn: {
    padding: 4,
  },
});

export default QuizToastManager;
