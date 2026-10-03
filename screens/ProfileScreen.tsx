import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import ScreenBackground from '../components/ScreenBackground';
import AuthModal from '../components/AuthModal';
import { apiClient, UserProfile } from '../services/apiClient';

interface ProfileScreenProps {
  onNavigateTab?: (tabId: string) => void;
}

export default function ProfileScreen({ onNavigateTab }: ProfileScreenProps) {
  const [currentUser, setCurrentUser] = useState<UserProfile>(apiClient.getCurrentUser());

  // Auth Modal State
  const [authModalVisible, setAuthModalVisible] = useState(false);

  useEffect(() => {
    // Subscribe to auth state updates
    const unsubscribe = apiClient.onAuthChange((user) => {
      setCurrentUser(user);
    });
    // Check initial auth
    apiClient.checkAuth().then((user) => setCurrentUser(user));
    return unsubscribe;
  }, []);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of ApnaCareerAI?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await apiClient.logout();
          Alert.alert('Signed Out', 'You have been logged out.');
        },
      },
    ]);
  };

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {(currentUser.name || 'A').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.userName}>{currentUser.name || 'Guest Aspirant'}</Text>
          <Text style={styles.userEmail}>{currentUser.email || 'Sign in to sync your study progress'}</Text>

          <View style={styles.badgeRow}>
            <View style={[styles.statusBadge, currentUser.isLoggedIn ? styles.statusBadgeActive : styles.statusBadgeInactive]}>
              <Text style={[styles.statusBadgeText, currentUser.isLoggedIn ? styles.statusBadgeTextActive : styles.statusBadgeTextInactive]}>
                {currentUser.isLoggedIn ? 'LOGGED IN' : 'GUEST MODE'}
              </Text>
            </View>
            <View style={styles.proBadge}>
              <Text style={styles.proBadgeText}>{currentUser.isPremium ? 'PRO SCHOLAR' : 'FREE PLAN'}</Text>
            </View>
          </View>

          {currentUser.isLoggedIn ? (
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={16} color="#dc2626" />
              <Text style={styles.logoutBtnText}>Sign Out</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.loginTriggerBtn}
              onPress={() => setAuthModalVisible(true)}
            >
              <Ionicons name="log-in-outline" size={18} color="#ffffff" />
              <Text style={styles.loginTriggerBtnText}>Log In / Sign Up</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Academic Profile */}
        <Text style={styles.sectionTitle}>Academic Profile</Text>
        <View style={styles.menuCard}>
          <View style={styles.menuRow}>
            <View style={styles.menuIconBox}>
              <Ionicons name="school-outline" size={20} color="#2563eb" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuLabel}>Target Exam</Text>
              <Text style={styles.menuSublabel}>{currentUser.examTarget || 'JEE Main & Advanced'}</Text>
            </View>
          </View>
          <View style={styles.menuRow}>
            <View style={styles.menuIconBox}>
              <Ionicons name="sparkles-outline" size={20} color="#2563eb" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuLabel}>AI Models</Text>
              <Text style={styles.menuSublabel}>ApnaCareerAI Cloud v2.0</Text>
            </View>
          </View>
        </View>

        <Text style={styles.versionFooter}>ApnaCareerAI App • Version 1.1.0</Text>
      </ScrollView>

      {/* Auth Modal */}
      <AuthModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 84, // Leave ample room for floating drawer button
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 24,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    borderWidth: 2,
    borderColor: '#00e5ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#00e5ff',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  userEmail: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  statusBadgeInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusBadgeTextActive: {
    color: '#34d399',
  },
  statusBadgeTextInactive: {
    color: '#94a3b8',
  },
  proBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.4)',
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#00e5ff',
  },
  loginTriggerBtn: {
    backgroundColor: '#1d4ed8',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  loginTriggerBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 6,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutBtnText: {
    color: '#f87171',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#cbd5e1',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  menuCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  menuSublabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 1,
  },
  versionFooter: {
    textAlign: 'center',
    fontSize: 12,
    color: '#64748b',
    marginTop: 10,
  },
});
