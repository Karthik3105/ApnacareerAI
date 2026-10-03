import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import {
  engagementService,
  UserPerformanceStats,
  FullDashboardData,
} from '../services/engagementService';

const { width } = Dimensions.get('window');

interface HomeScreenProps {
  onNavigateTab: (tabId: string) => void;
  onOpenAuth?: (mode: 'login' | 'register') => void;
  userName?: string;
  isLoggedIn?: boolean;
  isPremium?: boolean;
}

export default function HomeScreen({
  onNavigateTab,
  onOpenAuth,
  userName = 'Aspirant',
  isLoggedIn,
  isPremium = false,
}: HomeScreenProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<UserPerformanceStats>({
    doubtsSolved: 0,
    doubtsDelta: '+0 today',
    studyHours: '1.5h',
    studyHoursDelta: 'This week',
    quizAccuracy: '75%',
    quizAccuracyDelta: 'Average',
    nationalRank: '#--',
    nationalRankDelta: 'Live Rank',
    currentStreak: 0,
    completedTasksCount: 0,
    totalTasksCount: 4,
  });

  const [dashData, setDashData] = useState<FullDashboardData>({
    targetExam: 'JEE',
    planName: 'Free Aspirant Plan',
    currentStreak: 0,
    doubtsThisMonth: 0,
    resumesCreated: 0,
    jobsSaved: 0,
    upcomingExamsCount: 3,
    aiRecommendation: {
      title: 'Thermodynamics & Heat Transfer',
      reason: 'High Weightage in JEE • 12 Questions',
      questions: 2,
      duration: '5 min',
    },
    recentActivity: [
      { id: '1', title: 'Karthik Kumar - Resume', date: '30 Aug 2026, 12:23 PM', type: 'resume' },
      { id: '2', title: 'Electric potential due to point charge q', date: '30 Aug 2026, 09:45 AM', type: 'doubt' },
      { id: '3', title: 'Newton second law of motion in simple terms', date: '30 Aug 2026, 07:37 AM', type: 'doubt' },
    ],
    activeQuiz: {
      title: 'Test Quiz Flow',
      exam: 'JEE',
      questions: 2,
      duration: '5 min',
    },
    upcomingExams: [
      { name: 'IBPS PO 2026', date: '15 Oct 2026', daysLeft: '43 days left' },
      { name: 'CAT 2026', date: '30 Nov 2026', daysLeft: '89 days left' },
      { name: 'SNAP 2026', date: '08 Dec 2026', daysLeft: '97 days left' },
    ],
  });

  const [refreshing, setRefreshing] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [liveStats, liveDash] = await Promise.all([
        engagementService.fetchUserPerformanceStats(userName),
        engagementService.fetchFullDashboardData(),
      ]);
      setStats(liveStats);
      setDashData(liveDash);
    } catch (e) {
      console.warn('Dashboard load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [userName]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAll();
  };

  const displayName =
    dashData.userName && !dashData.userName.toLowerCase().includes('guest')
      ? dashData.userName
      : userName && !userName.toLowerCase().includes('guest')
      ? userName
      : 'Aspirant';

  const isGuest =
    isLoggedIn === false ||
    displayName === 'Aspirant' ||
    displayName === 'Guest Aspirant' ||
    displayName.toLowerCase().includes('guest');

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#00e5ff"
            colors={['#00e5ff']}
          />
        }
      >
        {/* 1. TOP WELCOME HERO BANNER (As in website) */}
        <LinearGradient
          colors={['rgba(29, 78, 216, 0.25)', 'rgba(15, 23, 42, 0.9)']}
          style={styles.welcomeCard}
        >
          {isGuest ? (
            <View style={styles.guestWelcomeRow}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <Text style={styles.greetingText}>Welcome to ApnaCareerAI 👋</Text>
                <Text style={styles.guestHeroSub}>
                  AI-Powered Unified Exam & Career Engine
                </Text>
              </View>
              <View style={styles.guestBtnGroup}>
                <TouchableOpacity
                  style={styles.guestLoginBtn}
                  onPress={() => (onOpenAuth ? onOpenAuth('login') : onNavigateTab('account'))}
                  activeOpacity={0.8}
                >
                  <Text style={styles.guestLoginBtnText}>Login</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.guestSignupBtn}
                  onPress={() => (onOpenAuth ? onOpenAuth('register') : onNavigateTab('account'))}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#fbbf24', '#f59e0b', '#d97706']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.guestSignupGradient}
                  >
                    <Text style={styles.guestSignupBtnText}>Sign Up</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.welcomeRow}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{(displayName || 'A').charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.welcomeInfo}>
                <Text style={styles.greetingText}>Welcome back, {displayName}! 👋</Text>
                <View style={styles.tagPillRow}>
                  <View style={styles.planPill}>
                    <Text style={styles.planPillText}>Plan: {dashData.planName}</Text>
                  </View>
                  <View style={styles.targetPill}>
                    <Text style={styles.targetPillText}>Target: {dashData.targetExam}</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity
                style={styles.upgradeBtn}
                onPress={() => onNavigateTab('account')}
                activeOpacity={0.8}
              >
                <Text style={styles.upgradeBtnText}>My Account</Text>
              </TouchableOpacity>
            </View>
          )}
        </LinearGradient>

        {/* 2, 3, 4: PERSONALIZED HERO, USAGE & PERFORMANCE CARDS (SHOWN ONLY WHEN LOGGED IN) */}
        {!isGuest ? (
          <>
            {/* 2. THREE HERO HIGHLIGHT CARDS (Streak, Next Exam, Peer Study Rooms) */}
            <View style={styles.heroCardsRow}>
              {/* Card 1: My Streak */}
              <TouchableOpacity
                style={styles.heroHighlightCard}
                onPress={() => onNavigateTab('streak')}
                activeOpacity={0.85}
              >
                <View style={styles.heroCardTop}>
                  <Text style={styles.heroHighlightTitle}>My Streak</Text>
                  <MaterialCommunityIcons name="fire" size={24} color="#f59e0b" />
                </View>
                <Text style={styles.heroHighlightBigVal}>{stats.currentStreak} Days</Text>
                <Text style={styles.heroHighlightSub}>Keep your flame burning</Text>
              </TouchableOpacity>

              {/* Card 2: Next Exam */}
              <TouchableOpacity
                style={styles.heroHighlightCard}
                onPress={() => onNavigateTab('pyq')}
                activeOpacity={0.85}
              >
                <View style={styles.heroCardTop}>
                  <Text style={styles.heroHighlightTitle}>Next Exam</Text>
                  <Ionicons name="calendar-outline" size={22} color="#00e5ff" />
                </View>
                <Text style={styles.heroHighlightBigVal} numberOfLines={1}>
                  {dashData.upcomingExams[0]?.name.split(' ')[0] || 'JEE'}
                </Text>
                <Text style={styles.heroHighlightSub}>
                  {dashData.upcomingExams[0]?.daysLeft || 'Target 2026'}
                </Text>
              </TouchableOpacity>

              {/* Card 3: Peer Study Rooms */}
              <TouchableOpacity
                style={styles.heroHighlightCard}
                onPress={() => onNavigateTab('rooms')}
                activeOpacity={0.85}
              >
                <View style={styles.heroCardTop}>
                  <Text style={styles.heroHighlightTitle}>Study Rooms</Text>
                  <Ionicons name="people-outline" size={22} color="#a855f7" />
                </View>
                <Text style={styles.heroHighlightBigVal}>Battle</Text>
                <Text style={styles.heroHighlightSub}>Study with peers</Text>
              </TouchableOpacity>
            </View>

            {/* 3. LIVE MONTHLY USAGE & METRIC BADGES (4 Cards matching website) */}
            <View style={styles.usageRow}>
              <TouchableOpacity
                style={styles.usageCard}
                onPress={() => onNavigateTab('doubts')}
                activeOpacity={0.8}
              >
                <Text style={styles.usageNum}>{dashData.doubtsThisMonth}</Text>
                <Text style={styles.usageLabel}>Doubts This Month</Text>
                <Text style={styles.usageSub}>Today: 3 allowed</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.usageCard}
                onPress={() => onNavigateTab('resume')}
                activeOpacity={0.8}
              >
                <Text style={styles.usageNum}>{dashData.resumesCreated}</Text>
                <Text style={styles.usageLabel}>Resumes Created</Text>
                <Text style={styles.usageSub}>Limit: 1</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.usageCard}
                onPress={() => onNavigateTab('jobs')}
                activeOpacity={0.8}
              >
                <Text style={styles.usageNum}>{dashData.jobsSaved}</Text>
                <Text style={styles.usageLabel}>Jobs Saved</Text>
                <Text style={styles.usageSub}>Find Jobs</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.usageCard}
                onPress={() => onNavigateTab('pyq')}
                activeOpacity={0.8}
              >
                <Text style={styles.usageNum}>{dashData.upcomingExamsCount}</Text>
                <Text style={styles.usageLabel}>Upcoming Exams</Text>
                <Text style={styles.usageSub}>View All</Text>
              </TouchableOpacity>
            </View>

            {/* 4. REAL-TIME LEARNING PERFORMANCE (Real App Data as requested by user) */}
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionHeader}>Your Learning Performance</Text>
              <TouchableOpacity onPress={() => onNavigateTab('analytics')}>
                <Text style={styles.viewAllText}>View Analytics ›</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => onNavigateTab('analytics')}
              style={styles.statsRow}
            >
              <View style={styles.statBox}>
                {loading ? (
                  <ActivityIndicator size="small" color="#00e5ff" />
                ) : (
                  <Text style={styles.statVal}>{dashData.doubtsThisMonth > 0 ? dashData.doubtsThisMonth : stats.doubtsSolved}</Text>
                )}
                <Text style={styles.statName}>Doubts Solved</Text>
                <Text style={styles.statDelta}>{dashData.doubtsThisMonth > 0 ? `+${dashData.doubtsThisMonth} today` : stats.doubtsDelta}</Text>
              </View>

              <View style={styles.statBox}>
                {loading ? (
                  <ActivityIndicator size="small" color="#00e5ff" />
                ) : (
                  <Text style={styles.statVal}>{stats.studyHours}</Text>
                )}
                <Text style={styles.statName}>Study Hours</Text>
                <Text style={styles.statDelta}>{stats.studyHoursDelta}</Text>
              </View>

              <View style={styles.statBox}>
                {loading ? (
                  <ActivityIndicator size="small" color="#00e5ff" />
                ) : (
                  <Text style={styles.statVal}>{stats.quizAccuracy}</Text>
                )}
                <Text style={styles.statName}>Quiz Accuracy</Text>
                <Text style={styles.statDelta}>{stats.quizAccuracyDelta}</Text>
              </View>

              <View style={styles.statBox}>
                {loading ? (
                  <ActivityIndicator size="small" color="#00e5ff" />
                ) : (
                  <Text style={styles.statVal}>{stats.nationalRank}</Text>
                )}
                <Text style={styles.statName}>Rank</Text>
                <Text style={styles.statDelta}>{stats.nationalRankDelta}</Text>
              </View>
            </TouchableOpacity>
          </>
        ) : (
          /* GUEST PROMO: Shown only when not logged in */
          <View style={styles.guestCtaCard}>
            <View style={styles.guestCtaTopRow}>
              <View style={styles.guestCtaIconBox}>
                <Ionicons name="trophy-outline" size={24} color="#f59e0b" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.guestCtaTitle}>Track Streaks & National Rank</Text>
                <Text style={styles.guestCtaSub}>
                  Sign in or create a free account to track your daily practice streaks, mock test analytics, and compete on the live national leaderboard.
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.guestCtaBtn}
              onPress={() => (onOpenAuth ? onOpenAuth('login') : onNavigateTab('account'))}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#00e5ff', '#0284c7']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.guestCtaBtnGradient}
              >
                <Text style={styles.guestCtaBtnText}>Sign In to Track Performance</Text>
                <Ionicons name="arrow-forward" size={16} color="#ffffff" style={{ marginLeft: 6 }} />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* 5. QUICK ACTIONS GRID (Matches Website Tools) */}
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionHeader}>Quick Actions</Text>
        </View>
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => onNavigateTab('doubts')}
          >
            <LinearGradient colors={['rgba(0, 229, 255, 0.2)', 'rgba(0, 229, 255, 0.05)']} style={styles.actionIconBox}>
              <Ionicons name="chatbubble-ellipses" size={24} color="#00e5ff" />
            </LinearGradient>
            <Text style={styles.actionTitle}>Ask Doubt</Text>
            <Text style={styles.actionSubtitle}>Step-by-step AI</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => onNavigateTab('resume')}
          >
            <LinearGradient colors={['rgba(29, 78, 216, 0.2)', 'rgba(29, 78, 216, 0.05)']} style={styles.actionIconBox}>
              <Ionicons name="document-text" size={24} color="#60a5fa" />
            </LinearGradient>
            <Text style={styles.actionTitle}>Build Resume</Text>
            <Text style={styles.actionSubtitle}>ATS 95%+ score</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => onNavigateTab('quiz')}
          >
            <LinearGradient colors={['rgba(245, 158, 11, 0.2)', 'rgba(245, 158, 11, 0.05)']} style={styles.actionIconBox}>
              <Ionicons name="sparkles" size={24} color="#f59e0b" />
            </LinearGradient>
            <Text style={styles.actionTitle}>Create Quiz</Text>
            <Text style={styles.actionSubtitle}>Adaptive tests</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => onNavigateTab('pyq')}
          >
            <LinearGradient colors={['rgba(16, 185, 129, 0.2)', 'rgba(16, 185, 129, 0.05)']} style={styles.actionIconBox}>
              <Ionicons name="library" size={24} color="#10b981" />
            </LinearGradient>
            <Text style={styles.actionTitle}>PYQ Practice</Text>
            <Text style={styles.actionSubtitle}>Official papers</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => onNavigateTab('jobs')}
          >
            <LinearGradient colors={['rgba(236, 72, 153, 0.2)', 'rgba(236, 72, 153, 0.05)']} style={styles.actionIconBox}>
              <Ionicons name="briefcase" size={24} color="#ec4899" />
            </LinearGradient>
            <Text style={styles.actionTitle}>Find Jobs</Text>
            <Text style={styles.actionSubtitle}>Top engineering</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => onNavigateTab('rooms')}
          >
            <LinearGradient colors={['rgba(168, 85, 247, 0.2)', 'rgba(168, 85, 247, 0.05)']} style={styles.actionIconBox}>
              <Ionicons name="people" size={24} color="#a855f7" />
            </LinearGradient>
            <Text style={styles.actionTitle}>Study Rooms</Text>
            <Text style={styles.actionSubtitle}>Peer quiz battles</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => onNavigateTab('notes')}
          >
            <LinearGradient colors={['rgba(20, 184, 166, 0.2)', 'rgba(20, 184, 166, 0.05)']} style={styles.actionIconBox}>
              <Ionicons name="bookmark" size={24} color="#14b8a6" />
            </LinearGradient>
            <Text style={styles.actionTitle}>My Notes</Text>
            <Text style={styles.actionSubtitle}>Formulas & tips</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            activeOpacity={0.8}
            onPress={() => onNavigateTab('timer')}
          >
            <LinearGradient colors={['rgba(239, 68, 68, 0.2)', 'rgba(239, 68, 68, 0.05)']} style={styles.actionIconBox}>
              <Ionicons name="timer" size={24} color="#ef4444" />
            </LinearGradient>
            <Text style={styles.actionTitle}>Focus Timer</Text>
            <Text style={styles.actionSubtitle}>Pomodoro & streak</Text>
          </TouchableOpacity>
        </View>

        {/* 6. QUIZ UPDATES / READY TO TAKE TEST (From Website Card) */}
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionHeader}>Quiz Updates & Challenges</Text>
        </View>
        <LinearGradient
          colors={['rgba(17, 24, 39, 0.95)', 'rgba(15, 23, 42, 0.95)']}
          style={styles.quizChallengeCard}
        >
          <View style={styles.quizCardLeft}>
            <View style={styles.readyBadge}>
              <Text style={styles.readyBadgeText}>READY TO TAKE</Text>
            </View>
            <Text style={styles.quizCardTitle}>{dashData.activeQuiz.title}</Text>
            <Text style={styles.quizCardSub}>
              {dashData.activeQuiz.exam} • {dashData.activeQuiz.questions} Questions • {dashData.activeQuiz.duration}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.startQuizBtn}
            onPress={() => onNavigateTab('quiz')}
          >
            <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.startQuizBtnGradient}>
              <Text style={styles.startQuizBtnText}>Start Quiz</Text>
            </LinearGradient>
          </TouchableOpacity>
        </LinearGradient>

        {/* 7 & 8. MY ITEMS & RECENT ACTIVITY (HIDDEN WHEN LOGGED OUT) */}
        {!isGuest && (
          <>
            {/* 7. MY ITEMS & SAVED WORK */}
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionHeader}>My Items</Text>
            </View>
            <View style={styles.myItemsGrid}>
              <TouchableOpacity
                style={styles.myItemCard}
                onPress={() => onNavigateTab('resume')}
              >
                <Ionicons name="document-text-outline" size={22} color="#00e5ff" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.myItemTitle}>My Resumes</Text>
                  <Text style={styles.myItemSub}>{dashData.resumesCreated} saved (ATS Word)</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#64748b" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.myItemCard}
                onPress={() => onNavigateTab('doubts')}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={22} color="#3b82f6" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.myItemTitle}>Doubt History</Text>
                  <Text style={styles.myItemSub}>{stats.doubtsSolved} questions solved</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#64748b" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.myItemCard}
                onPress={() => onNavigateTab('quiz')}
              >
                <Ionicons name="sparkles-outline" size={22} color="#f59e0b" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.myItemTitle}>My Quizzes</Text>
                  <Text style={styles.myItemSub}>1 completed test</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#64748b" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.myItemCard}
                onPress={() => onNavigateTab('notes')}
              >
                <Ionicons name="bookmark-outline" size={22} color="#a855f7" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.myItemTitle}>Saved Notes</Text>
                  <Text style={styles.myItemSub}>Formulas & cheatsheets</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* 8. RECENT ACTIVITY STREAM (Matches Website Card) */}
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionHeader}>Recent Activity</Text>
            </View>
            <View style={styles.recentActivityBox}>
              {dashData.recentActivity.map((act) => (
                <View key={act.id} style={styles.recentActivityItem}>
                  <View style={styles.recentActivityDot}>
                    <Ionicons
                      name={
                        act.type === 'resume'
                          ? 'document-text'
                          : act.type === 'doubt'
                          ? 'chatbubble-ellipses'
                          : 'sparkles'
                      }
                      size={14}
                      color="#00e5ff"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.recentActivityTitle} numberOfLines={1}>
                      {act.title}
                    </Text>
                    <Text style={styles.recentActivityDate}>{act.date}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {/* 9. UPCOMING EXAMS COUNTDOWN (Matches Website Card) */}
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionHeader}>Upcoming Exams Countdown</Text>
        </View>
        <View style={styles.examsList}>
          {dashData.upcomingExams.map((exam, idx) => (
            <View key={idx} style={styles.examItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.examItemName}>{exam.name}</Text>
                <Text style={styles.examItemDate}>{exam.date}</Text>
              </View>
              <View style={styles.examDaysPill}>
                <Text style={styles.examDaysPillText}>{exam.daysLeft}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* 10. YOUR PLAN FEATURES (HIDDEN WHEN LOGGED OUT) */}
        {!isGuest && (
          <>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionHeader}>Your Plan Features</Text>
            </View>
            <View style={styles.planFeaturesCard}>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                <Text style={styles.featureItemText}>3/day Daily Doubts (Free Plan)</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                <Text style={styles.featureItemText}>1 Free ATS Resume Export (.docx)</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                <Text style={styles.featureItemText}>Unlimited AI Quizzes & PYQ Repository</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                <Text style={styles.featureItemText}>Leaderboard & Daily Streaks</Text>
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
    paddingTop: 84, // ample room for floating menu button
    paddingBottom: 40,
  },
  welcomeCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  guestWelcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  guestHeroSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  guestBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guestLoginBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  guestLoginBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  guestSignupBtn: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  guestSignupGradient: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  guestSignupBtnText: {
    color: '#0f172a',
    fontSize: 12.5,
    fontWeight: '800',
  },
  guestCtaCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 20,
  },
  guestCtaTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  guestCtaIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCtaTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  guestCtaSub: {
    fontSize: 12,
    color: '#94a3b8',
    lineHeight: 18,
  },
  guestCtaBtn: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  guestCtaBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  guestCtaBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  welcomeInfo: {
    flex: 1,
  },
  greetingText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  tagPillRow: {
    flexDirection: 'row',
    gap: 6,
  },
  planPill: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  planPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#60a5fa',
  },
  targetPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  targetPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#34d399',
  },
  upgradeBtn: {
    backgroundColor: '#00e5ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  upgradeBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#070b14',
  },
  heroCardsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  heroHighlightCard: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  heroHighlightTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  heroHighlightBigVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 2,
  },
  heroHighlightSub: {
    fontSize: 10,
    color: '#64748b',
  },
  usageRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  usageCard: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
  },
  usageNum: {
    fontSize: 18,
    fontWeight: '900',
    color: '#00e5ff',
  },
  usageLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
  },
  usageSub: {
    fontSize: 9,
    color: '#64748b',
    marginTop: 2,
    textAlign: 'center',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 6,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  viewAllText: {
    fontSize: 12,
    color: '#00e5ff',
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.8)',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  statVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
  },
  statName: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '600',
  },
  statDelta: {
    fontSize: 9.5,
    color: '#10b981',
    marginTop: 2,
    fontWeight: '700',
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  actionCard: {
    width: '48%',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  actionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
  },
  quizChallengeCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  quizCardLeft: {
    flex: 1,
    marginRight: 10,
  },
  readyBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    marginBottom: 6,
  },
  readyBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#34d399',
  },
  quizCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 2,
  },
  quizCardSub: {
    fontSize: 11,
    color: '#94a3b8',
  },
  startQuizBtn: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  startQuizBtnGradient: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  startQuizBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  myItemsGrid: {
    gap: 8,
    marginBottom: 20,
  },
  myItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  myItemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#f1f5f9',
  },
  myItemSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  recentActivityBox: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
    gap: 12,
  },
  recentActivityItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentActivityDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentActivityTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#f8fafc',
  },
  recentActivityDate: {
    fontSize: 10.5,
    color: '#64748b',
    marginTop: 1,
  },
  examsList: {
    gap: 8,
    marginBottom: 20,
  },
  examItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  examItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  examItemDate: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  examDaysPill: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  examDaysPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#60a5fa',
  },
  planFeaturesCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 10,
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureItemText: {
    fontSize: 12.5,
    color: '#cbd5e1',
    fontWeight: '600',
  },
});
