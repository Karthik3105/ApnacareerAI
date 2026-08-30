import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import ScreenBackground from '../components/ScreenBackground';
import { apiClient, UserProfile } from '../services/apiClient';

interface ProfileScreenProps {
  onNavigateTab?: (tabId: string) => void;
}

export default function ProfileScreen({ onNavigateTab }: ProfileScreenProps) {
  const [currentUser, setCurrentUser] = useState<UserProfile>(apiClient.getCurrentUser());
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [offlineCacheEnabled, setOfflineCacheEnabled] = useState(true);

  // Auth Modal State
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [examTarget, setExamTarget] = useState('JEE');
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    // Subscribe to auth state updates
    const unsubscribe = apiClient.onAuthChange((user) => {
      setCurrentUser(user);
    });
    // Check initial auth
    apiClient.checkAuth().then((user) => setCurrentUser(user));
    return unsubscribe;
  }, []);

  const handleAuthSubmit = async () => {
    if (!authEmail.trim() || !authPassword.trim()) {
      Alert.alert('Incomplete Form', 'Please provide both email and password.');
      return;
    }

    setAuthLoading(true);
    try {
      if (isLoginMode) {
        const res = await apiClient.login(authEmail, authPassword);
        if (res.success) {
          setAuthModalVisible(false);
          setAuthEmail('');
          setAuthPassword('');
          Alert.alert('Welcome Back! 🎉', 'Successfully logged into your ApnaCareerAI account.');
        } else {
          Alert.alert('Login Failed', res.error || 'Invalid credentials.');
        }
      } else {
        if (!authName.trim()) {
          Alert.alert('Name Required', 'Please enter your full name to create an account.');
          setAuthLoading(false);
          return;
        }
        const res = await apiClient.register(authName, authEmail, authPassword, examTarget);
        if (res.success) {
          setAuthModalVisible(false);
          setAuthEmail('');
          setAuthPassword('');
          setAuthName('');
          Alert.alert('Account Created! 🚀', 'Welcome to ApnaCareerAI! Your profile is ready.');
        } else {
          Alert.alert('Registration Failed', res.error || 'Could not create account.');
        }
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Network error.');
    } finally {
      setAuthLoading(false);
    }
  };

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

        {/* App Settings */}
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.menuCard}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuLabel}>Daily Study Reminders</Text>
              <Text style={styles.menuSublabel}>Notify about streaks and upcoming mocks</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
              thumbColor={notificationsEnabled ? '#2563eb' : '#f1f5f9'}
            />
          </View>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuLabel}>Offline Mode</Text>
              <Text style={styles.menuSublabel}>Cache formulas and recent doubts</Text>
            </View>
            <Switch
              value={offlineCacheEnabled}
              onValueChange={setOfflineCacheEnabled}
              trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
              thumbColor={offlineCacheEnabled ? '#2563eb' : '#f1f5f9'}
            />
          </View>
        </View>

        <Text style={styles.versionFooter}>ApnaCareerAI App • Version 1.1.0</Text>
      </ScrollView>

      {/* Auth Modal */}
      <Modal visible={authModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{isLoginMode ? 'Login to ApnaCareerAI' : 'Create Account'}</Text>
              <TouchableOpacity onPress={() => setAuthModalVisible(false)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.authModeToggle}>
              <TouchableOpacity
                style={[styles.authToggleBtn, isLoginMode && styles.authToggleBtnActive]}
                onPress={() => setIsLoginMode(true)}
              >
                <Text style={[styles.authToggleBtnText, isLoginMode && styles.authToggleBtnTextActive]}>
                  Log In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.authToggleBtn, !isLoginMode && styles.authToggleBtnActive]}
                onPress={() => setIsLoginMode(false)}
              >
                <Text style={[styles.authToggleBtnText, !isLoginMode && styles.authToggleBtnTextActive]}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>

            {!isLoginMode && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter your name"
                  placeholderTextColor="#94a3b8"
                  value={authName}
                  onChangeText={setAuthName}
                />
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.textInput}
                placeholder="name@example.com"
                placeholderTextColor="#94a3b8"
                keyboardType="email-address"
                autoCapitalize="none"
                value={authEmail}
                onChangeText={setAuthEmail}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Password</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter password"
                placeholderTextColor="#94a3b8"
                secureTextEntry
                value={authPassword}
                onChangeText={setAuthPassword}
              />
            </View>

            <TouchableOpacity
              style={[styles.submitAuthBtn, authLoading && { opacity: 0.7 }]}
              onPress={handleAuthSubmit}
              disabled={authLoading}
            >
              {authLoading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitAuthBtnText}>
                  {isLoginMode ? 'Sign In' : 'Create Account'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 64, // Leave room for floating drawer button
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
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  authModeToggle: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 3,
    marginBottom: 16,
  },
  authToggleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  authToggleBtnActive: {
    backgroundColor: '#1d4ed8',
  },
  authToggleBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  authToggleBtnTextActive: {
    color: '#ffffff',
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#cbd5e1',
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: '#0a0f1d',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#ffffff',
  },
  submitAuthBtn: {
    backgroundColor: '#1d4ed8',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  submitAuthBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
