import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { engagementService, StreakDashboardData } from '../services/engagementService';

import { apiClient } from '../services/apiClient';

interface StreakScreenProps {
  onNavigateTab?: (tabId: string) => void;
  userName?: string;
}

export default function StreakScreen({ onNavigateTab, userName }: StreakScreenProps = {}) {
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [data, setData] = useState<StreakDashboardData>({
    currentStreak: 0,
    longestStreak: 0,
    totalActiveDays: 0,
    levelBadge: 'Bronze Aspirant',
    levelColor: '#cd7f32',
    streakSafe: true,
    weeklyActivity: [
      { day: 'Mon', active: true },
      { day: 'Tue', active: false },
      { day: 'Wed', active: false },
      { day: 'Thu', active: false },
      { day: 'Fri', active: false },
      { day: 'Sat', active: false },
      { day: 'Sun', active: false },
    ],
    badges: [],
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const curUser = apiClient.getCurrentUser();
      const target = userName || curUser.name || curUser.email.split('@')[0];
      const dash = await engagementService.fetchStreakDashboard(target);
      setData(dash);
    } catch (e) {
      console.warn('Failed to load streak dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [userName]);

  const handleDailyCheckIn = async () => {
    try {
      setCheckingIn(true);
      const result = await engagementService.recordActivity('login');
      Alert.alert(
        result.isNewDay ? 'Streak Extended! 🔥' : 'Checked In! ✅',
        `Your active streak is ${result.streak} days! Keep studying daily to unlock higher rank badges.`
      );
      await loadData();
    } catch (e) {
      Alert.alert('Check-in Saved', 'Your study activity for today has been counted.');
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Learning Streak</Text>
          <Text style={styles.headerSub}>Consistent daily study builds unstoppable exam momentum</Text>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#00e5ff" />
            <Text style={styles.loadingText}>Syncing live streak from ApnaCareerAI...</Text>
          </View>
        ) : (
          <>
            {/* STREAK HERO CARD */}
            <LinearGradient
              colors={['rgba(29, 78, 216, 0.25)', 'rgba(15, 23, 42, 0.85)']}
              style={styles.heroCard}
            >
              <View style={styles.heroTop}>
                <View style={styles.flameContainer}>
                  <MaterialCommunityIcons name="fire" size={60} color={data.levelColor || '#ff9800'} />
                  <View style={styles.streakNumberBadge}>
                    <Text style={styles.streakNumberBadgeText}>{data.currentStreak}</Text>
                  </View>
                </View>

                <View style={styles.heroStats}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                    <Text style={styles.heroDaysCount}>{data.currentStreak}</Text>
                    <Text style={styles.heroDaysLabel}> Days</Text>
                  </View>
                  <Text style={styles.heroSubText}>
                    Longest: <Text style={styles.boldText}>{data.longestStreak}</Text> days &nbsp;|&nbsp; Total Active: <Text style={styles.boldText}>{data.totalActiveDays}</Text>
                  </Text>
                </View>
              </View>

              {/* Status & Level Pill */}
              <View style={styles.statusRow}>
                <View style={[styles.levelBadgePill, { borderColor: data.levelColor }]}>
                  <Ionicons name="trophy-outline" size={14} color={data.levelColor} />
                  <Text style={[styles.levelBadgeText, { color: data.levelColor }]}>
                    {data.levelBadge}
                  </Text>
                </View>

                <View style={styles.safePill}>
                  <Ionicons name="shield-checkmark-outline" size={14} color="#10b981" />
                  <Text style={styles.safePillText}>Streak Safe Today</Text>
                </View>
              </View>

              {/* Daily Check-In CTA Button */}
              <TouchableOpacity
                style={styles.checkInBtn}
                onPress={handleDailyCheckIn}
                disabled={checkingIn}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#1d4ed8', '#00e5ff']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.checkInBtnGradient}
                >
                  {checkingIn ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="lightning-bolt" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.checkInBtnText}>Claim Daily Study Check-In (+10 Pts)</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>

            {/* WEEKLY ACTIVITY TRACKER */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>This Week's Activity</Text>
              <View style={styles.weekRow}>
                {data.weeklyActivity.map((item, idx) => (
                  <View key={idx} style={styles.dayCol}>
                    <View
                      style={[
                        styles.dayCircle,
                        item.active ? styles.dayCircleActive : styles.dayCircleInactive,
                      ]}
                    >
                      <Ionicons
                        name={item.active ? 'checkmark' : 'close'}
                        size={16}
                        color={item.active ? '#ffffff' : '#64748b'}
                      />
                    </View>
                    <Text style={[styles.dayLabel, item.active && styles.dayLabelActive]}>
                      {item.day}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* YOUR BADGES & MILESTONES */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Milestone Badges</Text>
              <View style={styles.badgesGrid}>
                {data.badges.map((b, idx) => (
                  <View
                    key={idx}
                    style={[styles.badgeItem, b.unlocked ? styles.badgeItemUnlocked : styles.badgeItemLocked]}
                  >
                    <View
                      style={[
                        styles.badgeIconCircle,
                        b.unlocked ? styles.badgeIconCircleUnlocked : styles.badgeIconCircleLocked,
                      ]}
                    >
                      <Ionicons
                        name={b.icon as any}
                        size={24}
                        color={b.unlocked ? '#00e5ff' : '#64748b'}
                      />
                    </View>
                    <Text style={[styles.badgeName, b.unlocked && styles.badgeNameUnlocked]}>
                      {b.name}
                    </Text>
                    <Text style={styles.badgeDesc} numberOfLines={2}>
                      {b.description}
                    </Text>
                    <Text
                      style={[
                        styles.badgeStatus,
                        b.unlocked ? styles.badgeStatusUnlocked : styles.badgeStatusLocked,
                      ]}
                    >
                      {b.unlocked ? 'UNLOCKED' : 'LOCKED'}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* QUICK ACTIONS TO EXTEND STREAK */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Keep Your Streak Alive</Text>
              <Text style={styles.sectionSub}>Solve an AI Doubt or take a 5-minute quiz to earn extra streak multiplier.</Text>
              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.actionCardBtn}
                  onPress={() => onNavigateTab && onNavigateTab('doubts')}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={20} color="#00e5ff" />
                  <Text style={styles.actionCardBtnText}>Ask AI Doubt</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionCardBtn}
                  onPress={() => onNavigateTab && onNavigateTab('quiz')}
                >
                  <Ionicons name="sparkles-outline" size={20} color="#3b82f6" />
                  <Text style={styles.actionCardBtnText}>Take AI Quiz</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingTop: 84, // room for floating drawer button
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 4,
    lineHeight: 18,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 12,
  },
  heroCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 20,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  flameContainer: {
    position: 'relative',
    marginRight: 16,
  },
  streakNumberBadge: {
    position: 'absolute',
    top: -4,
    right: -6,
    backgroundColor: '#ef4444',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#070b14',
  },
  streakNumberBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  heroStats: {
    flex: 1,
  },
  heroDaysCount: {
    fontSize: 42,
    fontWeight: '900',
    color: '#ffffff',
    lineHeight: 46,
  },
  heroDaysLabel: {
    fontSize: 18,
    color: '#94a3b8',
    fontWeight: '600',
  },
  heroSubText: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
  },
  boldText: {
    fontWeight: '700',
    color: '#ffffff',
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  levelBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    gap: 6,
  },
  levelBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  safePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    gap: 6,
  },
  safePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#34d399',
  },
  checkInBtn: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  checkInBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  checkInBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  sectionCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 12,
  },
  sectionSub: {
    fontSize: 12.5,
    color: '#94a3b8',
    marginBottom: 14,
    lineHeight: 18,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCol: {
    alignItems: 'center',
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  dayCircleActive: {
    backgroundColor: '#1d4ed8',
    borderWidth: 1.5,
    borderColor: '#00e5ff',
  },
  dayCircleInactive: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dayLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  dayLabelActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeItem: {
    width: '48%',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  badgeItemUnlocked: {
    backgroundColor: 'rgba(37, 99, 235, 0.15)',
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  badgeItemLocked: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  badgeIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badgeIconCircleUnlocked: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
  },
  badgeIconCircleLocked: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  badgeName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 2,
  },
  badgeNameUnlocked: {
    color: '#ffffff',
  },
  badgeDesc: {
    fontSize: 10.5,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 6,
  },
  badgeStatus: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  badgeStatusUnlocked: {
    color: '#00e5ff',
  },
  badgeStatusLocked: {
    color: '#64748b',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCardBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    gap: 8,
  },
  actionCardBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
});
