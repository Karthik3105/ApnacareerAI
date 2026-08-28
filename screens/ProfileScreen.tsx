import React, { useState } from 'react';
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
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface ProfileScreenProps {
  isLoggedIn?: boolean;
  userName?: string;
  isPremium?: boolean;
  onUpdateAuth?: (loggedIn: boolean, name: string, premium: boolean) => void;
}

export default function ProfileScreen({
  isLoggedIn = true,
  userName = 'Karthik',
  isPremium = false,
  onUpdateAuth,
}: ProfileScreenProps) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [offlineCacheEnabled, setOfflineCacheEnabled] = useState(true);

  // Auth Modal State
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');

  const handleUpgrade = () => {
    Alert.alert(
      'Upgrade to Pro Scholar 🚀',
      'Unlock Unlimited AI Doubt Solver, ATS Resume DOCX exports, and 50,000+ PYQs for ₹499/month.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm (Activate PRO)',
          onPress: () => {
            if (onUpdateAuth) {
              onUpdateAuth(true, userName, true);
            }
            Alert.alert('Congratulations! 🎉', 'You are now an ApnaCareerAI Pro Scholar member.');
          },
        },
      ]
    );
  };

  const handleAuthSubmit = () => {
    if (!authEmail.trim() || !authPassword.trim()) {
      Alert.alert('Error', 'Please enter your email and password.');
      return;
    }
    const name = isLoginMode ? (authEmail.split('@')[0] || 'Scholar') : (authName || 'Scholar');
    if (onUpdateAuth) {
      onUpdateAuth(true, name, isPremium);
    }
    setAuthModalVisible(false);
    Alert.alert('Welcome! 👋', `Successfully logged in as ${name}.`);
  };

  const handleLogout = () => {
    Alert.alert('Confirm Sign Out', 'Are you sure you want to sign out of ApnaCareerAI?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          if (onUpdateAuth) {
            onUpdateAuth(false, 'Guest', false);
          }
          Alert.alert('Signed Out', 'You have been signed out.');
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.avatarRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.profileName}>{userName}</Text>
              <View style={[styles.planBadge, isPremium && styles.planBadgePro]}>
                <Text style={styles.planBadgeText}>{isPremium ? 'PRO SCHOLAR' : 'FREE'}</Text>
              </View>
            </View>
            <Text style={styles.profileEmail}>karthik@apnacareerai.in</Text>
            <Text style={styles.profileGoal}>🎯 Goal: JEE Adv & Senior Software Engineer</Text>
          </View>
        </View>
      </View>

      {/* Subscription Banner */}
      {!isPremium ? (
        <LinearGradient colors={['#1d4ed8', '#00e5ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.proBanner}>
          <View style={styles.proBannerContent}>
            <View style={styles.proIconCircle}>
              <Ionicons name="sparkles" size={20} color="#ffffff" />
            </View>
            <View style={styles.proBannerText}>
              <Text style={styles.proBannerTitle}>Upgrade to Pro Scholar</Text>
              <Text style={styles.proBannerSubtitle}>
                Unlimited AI Doubts, 50,000+ PYQs & ATS DOCX Resumes
              </Text>
            </View>
          </View>
          <TouchableOpacity style={styles.upgradeBtn} activeOpacity={0.85} onPress={handleUpgrade}>
            <Text style={styles.upgradeBtnText}>Upgrade for ₹499/mo</Text>
          </TouchableOpacity>
        </LinearGradient>
      ) : (
        <View style={styles.activeProCard}>
          <Ionicons name="shield-checkmark" size={24} color="#10b981" />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.activeProTitle}>Pro Scholar Active</Text>
            <Text style={styles.activeProSub}>All AI features, downloads, and priority support unlocked.</Text>
          </View>
        </View>
      )}

      {/* Plan Features Checklist */}
      <Text style={styles.sectionHeader}>Subscription Benefits</Text>
      <View style={styles.benefitsCard}>
        <View style={styles.benefitRow}>
          <Ionicons name="checkmark-circle" size={18} color="#00e5ff" />
          <Text style={styles.benefitText}>Unlimited 24/7 AI Physics, Chemistry & Math Derivations</Text>
        </View>
        <View style={styles.benefitRow}>
          <Ionicons name="checkmark-circle" size={18} color="#00e5ff" />
          <Text style={styles.benefitText}>Full PYQ Vault: JEE, NEET, UPSC, GATE (2015-2024)</Text>
        </View>
        <View style={styles.benefitRow}>
          <Ionicons name="checkmark-circle" size={18} color="#00e5ff" />
          <Text style={styles.benefitText}>ATS Resume Builder with 5 Premium Formats</Text>
        </View>
        <View style={styles.benefitRow}>
          <Ionicons name="checkmark-circle" size={18} color="#00e5ff" />
          <Text style={styles.benefitText}>Direct 1-Click Job Applications to Tier-1 Companies</Text>
        </View>
      </View>

      {/* App Preferences */}
      <Text style={styles.sectionHeader}>Preferences & Settings</Text>
      <View style={styles.settingsCard}>
        <View style={styles.settingRow}>
          <View style={styles.settingLabelRow}>
            <Ionicons name="notifications-outline" size={18} color="#94a3b8" />
            <Text style={styles.settingLabel}>Push Notifications & Streaks</Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: '#334155', true: '#1d4ed8' }}
            thumbColor={notificationsEnabled ? '#00e5ff' : '#94a3b8'}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingLabelRow}>
            <Ionicons name="cloud-download-outline" size={18} color="#94a3b8" />
            <Text style={styles.settingLabel}>Offline Study Sync & Cache</Text>
          </View>
          <Switch
            value={offlineCacheEnabled}
            onValueChange={setOfflineCacheEnabled}
            trackColor={{ false: '#334155', true: '#1d4ed8' }}
            thumbColor={offlineCacheEnabled ? '#00e5ff' : '#94a3b8'}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingLabelRow}>
            <Ionicons name="moon-outline" size={18} color="#94a3b8" />
            <Text style={styles.settingLabel}>Executive Midnight Dark Theme</Text>
          </View>
          <Text style={styles.settingValActive}>Active</Text>
        </View>
      </View>

      {/* Account Actions */}
      <Text style={styles.sectionHeader}>Account</Text>
      <View style={styles.accountActionsCard}>
        <TouchableOpacity
          style={styles.accountActionRow}
          onPress={() => setAuthModalVisible(true)}
        >
          <Ionicons name="person-circle-outline" size={18} color="#38bdf8" />
          <Text style={styles.accountActionText}>
            {isLoggedIn ? 'Switch / Change Account' : 'Sign In / Register'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color="#64748b" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.accountActionRow}
          onPress={() => Alert.alert('Privacy & Terms', 'ApnaCareerAI safeguards all student information under standard AES-256 data privacy standards.')}
        >
          <Ionicons name="shield-outline" size={18} color="#94a3b8" />
          <Text style={styles.accountActionText}>Privacy Policy & Terms</Text>
          <Ionicons name="chevron-forward" size={16} color="#64748b" />
        </TouchableOpacity>

        {isLoggedIn && (
          <TouchableOpacity
            style={[styles.accountActionRow, { borderBottomWidth: 0 }]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={18} color="#ef4444" />
            <Text style={[styles.accountActionText, { color: '#ef4444' }]}>Sign Out</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Auth Modal */}
      <Modal visible={authModalVisible} transparent animationType="fade" onRequestClose={() => setAuthModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{isLoginMode ? 'Sign In' : 'Create Account'}</Text>
              <TouchableOpacity onPress={() => setAuthModalVisible(false)}>
                <Ionicons name="close" size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {!isLoginMode && (
              <View style={styles.authField}>
                <Text style={styles.authFieldLabel}>Full Name</Text>
                <TextInput
                  style={styles.authInput}
                  placeholder="Your Name"
                  placeholderTextColor="#64748b"
                  value={authName}
                  onChangeText={setAuthName}
                />
              </View>
            )}

            <View style={styles.authField}>
              <Text style={styles.authFieldLabel}>Email Address</Text>
              <TextInput
                style={styles.authInput}
                placeholder="name@example.com"
                placeholderTextColor="#64748b"
                value={authEmail}
                onChangeText={setAuthEmail}
                keyboardType="email-address"
              />
            </View>

            <View style={styles.authField}>
              <Text style={styles.authFieldLabel}>Password</Text>
              <TextInput
                style={styles.authInput}
                placeholder="••••••••"
                placeholderTextColor="#64748b"
                secureTextEntry
                value={authPassword}
                onChangeText={setAuthPassword}
              />
            </View>

            <TouchableOpacity style={styles.authSubmitBtn} onPress={handleAuthSubmit}>
              <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.authSubmitGradient}>
                <Text style={styles.authSubmitText}>{isLoginMode ? 'Sign In' : 'Sign Up'}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.authToggleBtn}
              onPress={() => setIsLoginMode(!isLoginMode)}
            >
              <Text style={styles.authToggleText}>
                {isLoginMode ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  profileCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
  },
  planBadge: {
    backgroundColor: '#334155',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 8,
  },
  planBadgePro: {
    backgroundColor: '#1d4ed8',
  },
  planBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  profileEmail: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  profileGoal: {
    fontSize: 11.5,
    color: '#38bdf8',
    marginTop: 4,
  },
  proBanner: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
  },
  proBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  proIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  proBannerText: {
    flex: 1,
  },
  proBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  proBannerSubtitle: {
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
    lineHeight: 16,
  },
  upgradeBtn: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  upgradeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1d4ed8',
  },
  activeProCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    marginBottom: 20,
  },
  activeProTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10b981',
  },
  activeProSub: {
    fontSize: 11.5,
    color: '#cbd5e1',
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 10,
  },
  benefitsCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
    gap: 10,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  benefitText: {
    fontSize: 12,
    color: '#cbd5e1',
    flex: 1,
  },
  settingsCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  settingLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  settingLabel: {
    fontSize: 13,
    color: '#f8fafc',
  },
  settingValActive: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00e5ff',
  },
  accountActionsCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  accountActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    gap: 10,
  },
  accountActionText: {
    fontSize: 13,
    color: '#f8fafc',
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#0f172a',
    borderRadius: 20,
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
    fontSize: 17,
    fontWeight: '800',
    color: '#ffffff',
  },
  authField: {
    marginBottom: 12,
  },
  authFieldLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: 4,
  },
  authInput: {
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#f8fafc',
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  authSubmitBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 10,
  },
  authSubmitGradient: {
    paddingVertical: 11,
    alignItems: 'center',
  },
  authSubmitText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  authToggleBtn: {
    marginTop: 12,
    alignItems: 'center',
  },
  authToggleText: {
    fontSize: 12,
    color: '#00e5ff',
  },
});
