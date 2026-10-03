import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { apiClient } from '../services/apiClient';

export type AuthMode = 'login' | 'register' | 'forgot';

interface AuthModalProps {
  visible: boolean;
  initialMode?: AuthMode;
  onClose: () => void;
  onSuccess?: () => void;
}

const EXAM_OPTIONS = ['JEE', 'NEET', 'GATE', 'UPSC', 'SSC CGL', 'Banking', 'Campus Placements'];

export default function AuthModal({
  visible,
  initialMode = 'login',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [examTarget, setExamTarget] = useState('JEE');

  // Synchronize mode when modal opens
  React.useEffect(() => {
    setMode(initialMode);
  }, [initialMode, visible]);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please enter both your email address and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.login(email.trim(), password);
      if (res.success) {
        Alert.alert('Welcome Back! 🎉', 'You have logged in successfully.');
        onClose();
        if (onSuccess) onSuccess();
      } else {
        Alert.alert('Login Failed', res.error || 'Invalid email or password. Please try again.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Unable to connect to ApnaCareerAI server.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please fill in your name, email, and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.register(name.trim(), email.trim(), password, examTarget);
      if (res.success) {
        Alert.alert('Account Created! 🚀', `Welcome to ApnaCareerAI, ${name.trim()}!`);
        onClose();
        if (onSuccess) onSuccess();
      } else {
        Alert.alert('Registration Failed', res.error || 'Could not register. Email may already be in use.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Unable to connect to ApnaCareerAI server.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      Alert.alert('Missing Email', 'Please enter your registered email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    try {
      setLoading(true);
      const res = await apiClient.forgotPassword(trimmedEmail);
      if (res.success) {
        Alert.alert(
          'Reset Link Sent! ✉️',
          `${res.message || 'An email has been sent with instructions to reset your password.'}\n\n⚠️ Note: If you don't see the email in your Primary inbox, please check your Spam/Junk or Promotions folder (delivery may take 1-2 minutes).`,
          [
            {
              text: 'Back to Sign In',
              onPress: () => setMode('login'),
            },
          ]
        );
      } else {
        Alert.alert('Request Failed', res.error || 'Unable to send reset link. Please try again.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Unable to connect to ApnaCareerAI server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        style={styles.overlay}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              {mode === 'forgot' ? (
                <>
                  <Text style={styles.brandTitle}>
                    Forgot <Text style={{ color: '#00e5ff' }}>Password</Text>
                  </Text>
                  <Text style={styles.subtitle}>Enter your email to reset your password</Text>
                </>
              ) : (
                <>
                  <Text style={styles.brandTitle}>
                    ApnaCareer<Text style={{ color: '#00e5ff' }}>AI</Text>
                  </Text>
                  <Text style={styles.subtitle}>
                    {mode === 'login'
                      ? 'Sign in to access your sync tests & AI career models'
                      : 'Join 100,000+ aspirants on ApnaCareerAI'}
                  </Text>
                </>
              )}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          {/* Mode Switcher / Back Banner */}
          {mode === 'forgot' ? (
            <TouchableOpacity
              style={styles.backToLoginBanner}
              onPress={() => setMode('login')}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={16} color="#00e5ff" style={{ marginRight: 8 }} />
              <Text style={styles.backToLoginBannerText}>Back to Sign In</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.tabSwitcher}>
              <TouchableOpacity
                style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
                onPress={() => setMode('login')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="log-in-outline"
                  size={16}
                  color={mode === 'login' ? '#00e5ff' : '#94a3b8'}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.tabBtnText, mode === 'login' && styles.tabBtnTextActive]}>
                  Login
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabBtn, mode === 'register' && styles.tabBtnSignupActive]}
                onPress={() => setMode('register')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="sparkles"
                  size={14}
                  color={mode === 'register' ? '#0f172a' : '#fbbf24'}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    mode === 'register' ? styles.tabBtnSignupTextActive : { color: '#fbbf24' },
                  ]}
                >
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* REGISTER NAME */}
            {mode === 'register' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Full Name</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="person-outline" size={17} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Karthik Kumar"
                    placeholderTextColor="#64748b"
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            )}

            {/* EMAIL (Used in all 3 modes: login, register, forgot) */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={17} color="#64748b" style={styles.inputIcon} />
                <TextInput
                  style={styles.textInput}
                  placeholder="name@example.com"
                  placeholderTextColor="#64748b"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            </View>

            {/* PASSWORD (Only in login and register) */}
            {mode !== 'forgot' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Password</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed-outline" size={17} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="••••••••"
                    placeholderTextColor="#64748b"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                </View>
              </View>
            )}

            {/* FORGOT PASSWORD LINK (Shown in Login mode right below Password) */}
            {mode === 'login' && (
              <View style={styles.forgotRow}>
                <TouchableOpacity
                  onPress={() => setMode('forgot')}
                  activeOpacity={0.7}
                  style={styles.forgotTouch}
                >
                  <Text style={styles.forgotText}>
                    Forgot your password?{' '}
                    <Text style={styles.forgotLink}>Reset it</Text>
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* EXAM TARGET (REGISTER ONLY) */}
            {mode === 'register' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Primary Exam Target</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.examScroll}>
                  {EXAM_OPTIONS.map((exam) => (
                    <TouchableOpacity
                      key={exam}
                      style={[styles.examPill, examTarget === exam && styles.examPillActive]}
                      onPress={() => setExamTarget(exam)}
                    >
                      <Text style={[styles.examPillText, examTarget === exam && styles.examPillTextActive]}>
                        {exam}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* SECURITY BADGE FOR FORGOT PASSWORD MODE */}
            {mode === 'forgot' && (
              <View style={styles.secureNotice}>
                <Ionicons name="shield-checkmark" size={18} color="#00e5ff" style={{ marginRight: 8 }} />
                <Text style={styles.secureNoticeText}>
                  We'll send a secure link to reset your password.
                </Text>
              </View>
            )}

            {/* ACTION BUTTON */}
            {mode === 'login' && (
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#1d4ed8', '#00e5ff']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitGradient}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Ionicons name="log-in-outline" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.submitText}>Login to ApnaCareerAI</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            )}

            {mode === 'register' && (
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleRegister}
                disabled={loading}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#fbbf24', '#f59e0b', '#d97706']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitGradient}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#0f172a" />
                  ) : (
                    <>
                      <Ionicons name="sparkles" size={16} color="#0f172a" style={{ marginRight: 6 }} />
                      <Text style={[styles.submitText, { color: '#0f172a', fontWeight: '800' }]}>
                        Create Free Account
                      </Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            )}

            {mode === 'forgot' && (
              <>
                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleForgotPassword}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#1d4ed8', '#00e5ff']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.submitGradient}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Ionicons name="send" size={16} color="#ffffff" style={{ marginRight: 8 }} />
                        <Text style={styles.submitText}>Send Reset Link</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                <View style={styles.spamNotice}>
                  <Ionicons name="information-circle-outline" size={15} color="#94a3b8" style={{ marginRight: 6, marginTop: 1 }} />
                  <Text style={styles.spamNoticeText}>
                    Note: If you don't see the email in your primary inbox, please check your Spam or Promotions folder (may take 1-2 minutes).
                  </Text>
                </View>
              </>
            )}

            {/* FOOTER NAVIGATION */}
            <View style={styles.footerNote}>
              {mode === 'forgot' ? (
                <Text style={styles.footerNoteText}>
                  Remember your password?{' '}
                  <Text style={styles.footerNoteLink} onPress={() => setMode('login')}>
                    Log In
                  </Text>
                </Text>
              ) : (
                <Text style={styles.footerNoteText}>
                  {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
                  <Text
                    style={styles.footerNoteLink}
                    onPress={() => setMode(mode === 'login' ? 'register' : 'login')}
                  >
                    {mode === 'login' ? 'Sign Up for Free' : 'Log in here'}
                  </Text>
                </Text>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#0b1120',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12.5,
    color: '#94a3b8',
    marginTop: 4,
    maxWidth: 270,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  tabSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#070b14',
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.4)',
  },
  tabBtnSignupActive: {
    backgroundColor: '#f59e0b',
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94a3b8',
  },
  tabBtnTextActive: {
    color: '#00e5ff',
  },
  tabBtnSignupTextActive: {
    color: '#0f172a',
  },
  backToLoginBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
  },
  backToLoginBannerText: {
    color: '#00e5ff',
    fontSize: 13,
    fontWeight: '700',
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    paddingVertical: 12,
    color: '#ffffff',
    fontSize: 14,
  },
  forgotRow: {
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 16,
  },
  forgotTouch: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  forgotText: {
    fontSize: 12.5,
    color: '#94a3b8',
  },
  forgotLink: {
    color: '#00e5ff',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  examScroll: {
    flexDirection: 'row',
    marginTop: 4,
  },
  examPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#0f172a',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  examPillActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    borderColor: '#00e5ff',
  },
  examPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  examPillTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  secureNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.07)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.18)',
  },
  secureNoticeText: {
    color: '#cbd5e1',
    fontSize: 12,
    flex: 1,
    lineHeight: 17,
  },
  submitBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 6,
    marginBottom: 10,
  },
  submitGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  submitText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  websiteResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    borderRadius: 12,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.22)',
    marginBottom: 12,
  },
  websiteResetText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#00e5ff',
  },
  spamNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  spamNoticeText: {
    flex: 1,
    fontSize: 11.5,
    color: '#94a3b8',
    lineHeight: 16,
  },
  footerNote: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  footerNoteText: {
    fontSize: 12.5,
    color: '#94a3b8',
  },
  footerNoteLink: {
    color: '#00e5ff',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
