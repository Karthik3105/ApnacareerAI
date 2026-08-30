import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { engagementService, UserPerformanceStats } from '../services/engagementService';

const { width } = Dimensions.get('window');

interface HomeScreenProps {
  onNavigateTab: (tabId: string) => void;
  userName?: string;
  isPremium?: boolean;
}

export default function HomeScreen({
  onNavigateTab,
  userName = 'Aspirant',
  isPremium = false,
}: HomeScreenProps) {
  const [appliedJobs, setAppliedJobs] = useState<{ [key: string]: boolean }>({});
  const [loadingStats, setLoadingStats] = useState(true);
  const [stats, setStats] = useState<UserPerformanceStats>({
    doubtsSolved: 2,
    doubtsDelta: '+2 today',
    studyHours: '2.5h',
    studyHoursDelta: 'This week',
    quizAccuracy: '50%',
    quizAccuracyDelta: 'Live Model',
    nationalRank: '#5',
    nationalRankDelta: 'India',
    currentStreak: 3,
    completedTasksCount: 2,
    totalTasksCount: 4,
  });

  useEffect(() => {
    let isMounted = true;
    const loadRealStats = async () => {
      try {
        setLoadingStats(true);
        const liveStats = await engagementService.fetchUserPerformanceStats(userName);
        if (isMounted) {
          setStats(liveStats);
        }
      } catch (e) {
        console.warn('Failed to load real performance stats:', e);
      } finally {
        if (isMounted) setLoadingStats(false);
      }
    };
    loadRealStats();
    return () => {
      isMounted = false;
    };
  }, [userName]);

  const handleApplyJob = (jobId: string, jobTitle: string) => {
    setAppliedJobs((prev) => ({ ...prev, [jobId]: true }));
    Alert.alert('Applied! 🚀', `Your profile was submitted for ${jobTitle}.`);
  };

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Top Welcome & Streak Card */}
      <LinearGradient colors={['#111827', '#0f172a']} style={styles.welcomeCard}>
        <View style={styles.welcomeRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.welcomeInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.greetingText}>Hello, {userName} 👋</Text>
              <View style={styles.proBadge}>
                <Text style={styles.proBadgeText}>{isPremium ? 'PRO' : 'FREE'}</Text>
              </View>
            </View>
            <Text style={styles.targetExamText}>Target: JEE & Tech Careers 2025</Text>
          </View>
          <TouchableOpacity
            style={styles.streakBadge}
            onPress={() => onNavigateTab('streak')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="fire" size={20} color="#f59e0b" />
            <Text style={styles.streakCount}>{stats.currentStreak}</Text>
            <Text style={styles.streakLabel}>days</Text>
          </TouchableOpacity>
        </View>

        {/* Streak Goal Progress */}
        <View style={styles.streakProgressContainer}>
          <View style={styles.streakProgressHeader}>
            <Text style={styles.streakProgressTitle}>Daily Study Goal</Text>
            <Text style={styles.streakProgressValue}>
              {stats.completedTasksCount} / {stats.totalTasksCount} Tasks
            </Text>
          </View>
          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${(stats.completedTasksCount / stats.totalTasksCount) * 100}%` },
              ]}
            />
          </View>
        </View>
      </LinearGradient>

      {/* Quick Action Grid */}
      <Text style={styles.sectionHeader}>Quick Actions</Text>
      <View style={styles.actionGrid}>
        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.8}
          onPress={() => onNavigateTab('doubts')}
        >
          <LinearGradient colors={['rgba(0, 229, 255, 0.15)', 'rgba(0, 229, 255, 0.05)']} style={styles.actionIconBox}>
            <Ionicons name="chatbubble-ellipses" size={24} color="#00e5ff" />
          </LinearGradient>
          <Text style={styles.actionTitle}>AI Doubt Solver</Text>
          <Text style={styles.actionSubtitle}>Step-by-step formulas</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.8}
          onPress={() => onNavigateTab('career')}
        >
          <LinearGradient colors={['rgba(29, 78, 216, 0.2)', 'rgba(29, 78, 216, 0.05)']} style={styles.actionIconBox}>
            <Ionicons name="briefcase" size={24} color="#60a5fa" />
          </LinearGradient>
          <Text style={styles.actionTitle}>Resume Builder</Text>
          <Text style={styles.actionSubtitle}>ATS 95%+ score</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.8}
          onPress={() => onNavigateTab('study')}
        >
          <LinearGradient colors={['rgba(245, 158, 11, 0.15)', 'rgba(245, 158, 11, 0.05)']} style={styles.actionIconBox}>
            <Ionicons name="book" size={24} color="#f59e0b" />
          </LinearGradient>
          <Text style={styles.actionTitle}>Daily AI Quiz</Text>
          <Text style={styles.actionSubtitle}>10 min timed challenge</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.8}
          onPress={() => onNavigateTab('timer')}
        >
          <LinearGradient colors={['rgba(168, 85, 247, 0.15)', 'rgba(168, 85, 247, 0.05)']} style={styles.actionIconBox}>
            <Ionicons name="timer-outline" size={24} color="#c084fc" />
          </LinearGradient>
          <Text style={styles.actionTitle}>Focus Timer</Text>
          <Text style={styles.actionSubtitle}>25m Pomodoro room</Text>
        </TouchableOpacity>
      </View>

      {/* Real-Time Learning Stats */}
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
          {loadingStats ? (
            <ActivityIndicator size="small" color="#00e5ff" />
          ) : (
            <Text style={styles.statVal}>{stats.doubtsSolved}</Text>
          )}
          <Text style={styles.statName}>Doubts Solved</Text>
          <Text style={styles.statDelta}>{stats.doubtsDelta}</Text>
        </View>
        <View style={styles.statBox}>
          {loadingStats ? (
            <ActivityIndicator size="small" color="#00e5ff" />
          ) : (
            <Text style={styles.statVal}>{stats.studyHours}</Text>
          )}
          <Text style={styles.statName}>Study Hours</Text>
          <Text style={styles.statDelta}>{stats.studyHoursDelta}</Text>
        </View>
        <View style={styles.statBox}>
          {loadingStats ? (
            <ActivityIndicator size="small" color="#00e5ff" />
          ) : (
            <Text style={styles.statVal}>{stats.quizAccuracy}</Text>
          )}
          <Text style={styles.statName}>Quiz Accuracy</Text>
          <Text style={styles.statDelta}>{stats.quizAccuracyDelta}</Text>
        </View>
        <View style={styles.statBox}>
          {loadingStats ? (
            <ActivityIndicator size="small" color="#00e5ff" />
          ) : (
            <Text style={styles.statVal}>{stats.nationalRank}</Text>
          )}
          <Text style={styles.statName}>National Rank</Text>
          <Text style={styles.statDelta}>{stats.nationalRankDelta}</Text>
        </View>
      </TouchableOpacity>

      {/* Engagement & Study Tools */}
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionHeader}>Engagement & Study Tools</Text>
      </View>
      <View style={styles.actionGrid}>
        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.8}
          onPress={() => onNavigateTab('streak')}
        >
          <LinearGradient colors={['rgba(245, 158, 11, 0.2)', 'rgba(245, 158, 11, 0.05)']} style={styles.actionIconBox}>
            <MaterialCommunityIcons name="fire" size={24} color="#f59e0b" />
          </LinearGradient>
          <Text style={styles.actionTitle}>My Streak</Text>
          <Text style={styles.actionSubtitle}>Daily rewards & check-in</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.8}
          onPress={() => onNavigateTab('notes')}
        >
          <LinearGradient colors={['rgba(59, 130, 246, 0.2)', 'rgba(59, 130, 246, 0.05)']} style={styles.actionIconBox}>
            <Ionicons name="bookmark" size={24} color="#3b82f6" />
          </LinearGradient>
          <Text style={styles.actionTitle}>Study Notes</Text>
          <Text style={styles.actionSubtitle}>Formulas & bookmarks</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.8}
          onPress={() => onNavigateTab('analytics')}
        >
          <LinearGradient colors={['rgba(0, 229, 255, 0.2)', 'rgba(0, 229, 255, 0.05)']} style={styles.actionIconBox}>
            <Ionicons name="bar-chart" size={24} color="#00e5ff" />
          </LinearGradient>
          <Text style={styles.actionTitle}>Analytics</Text>
          <Text style={styles.actionSubtitle}>Accuracy & readiness</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.8}
          onPress={() => onNavigateTab('leaderboard')}
        >
          <LinearGradient colors={['rgba(234, 179, 8, 0.2)', 'rgba(234, 179, 8, 0.05)']} style={styles.actionIconBox}>
            <Ionicons name="trophy" size={24} color="#eab308" />
          </LinearGradient>
          <Text style={styles.actionTitle}>Leaderboard</Text>
          <Text style={styles.actionSubtitle}>All India rankings</Text>
        </TouchableOpacity>
      </View>

      {/* Recommended Practice Papers */}
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionHeader}>Recommended PYQ Sets</Text>
        <TouchableOpacity onPress={() => onNavigateTab('study')}>
          <Text style={styles.viewAllText}>View all ›</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
        <View style={styles.pyqCard}>
          <View style={styles.pyqHeader}>
            <Text style={styles.pyqExam}>JEE Mains 2024</Text>
            <View style={styles.pyqTag}><Text style={styles.pyqTagText}>Math</Text></View>
          </View>
          <Text style={styles.pyqTitle}>Definite Integrals & Area</Text>
          <Text style={styles.pyqSub}>30 Questions • Complete AI Derivations</Text>
          <TouchableOpacity style={styles.pyqButton} onPress={() => onNavigateTab('study')}>
            <Text style={styles.pyqButtonText}>Practice Now</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.pyqCard}>
          <View style={styles.pyqHeader}>
            <Text style={styles.pyqExam}>NEET UG 2024</Text>
            <View style={[styles.pyqTag, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Text style={[styles.pyqTagText, { color: '#10b981' }]}>Biology</Text>
            </View>
          </View>
          <Text style={styles.pyqTitle}>Human Physiology Master</Text>
          <Text style={styles.pyqSub}>45 Questions • Diagrammatic Explanations</Text>
          <TouchableOpacity style={styles.pyqButton} onPress={() => onNavigateTab('study')}>
            <Text style={styles.pyqButtonText}>Practice Now</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.pyqCard}>
          <View style={styles.pyqHeader}>
            <Text style={styles.pyqExam}>GATE CS 2023</Text>
            <View style={[styles.pyqTag, { backgroundColor: 'rgba(168, 85, 247, 0.15)' }]}>
              <Text style={[styles.pyqTagText, { color: '#c084fc' }]}>Algorithms</Text>
            </View>
          </View>
          <Text style={styles.pyqTitle}>Dynamic Programming & Graphs</Text>
          <Text style={styles.pyqSub}>25 Questions • Complexity Breakdowns</Text>
          <TouchableOpacity style={styles.pyqButton} onPress={() => onNavigateTab('study')}>
            <Text style={styles.pyqButtonText}>Practice Now</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Featured Jobs & Internships */}
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionHeader}>Matched Opportunities</Text>
        <TouchableOpacity onPress={() => onNavigateTab('career')}>
          <Text style={styles.viewAllText}>See all ›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.jobList}>
        <View style={styles.jobCard}>
          <View style={styles.jobHeaderRow}>
            <View style={styles.jobInfo}>
              <Text style={styles.jobTitle}>Frontend Engineer (React / Mobile)</Text>
              <Text style={styles.companyName}>TechNova Labs • Remote</Text>
            </View>
            <View style={styles.salaryBadge}>
              <Text style={styles.salaryText}>₹12L - ₹18L</Text>
            </View>
          </View>
          <Text style={styles.jobSnippet}>
            Looking for engineers skilled in React, TypeScript, and modern mobile app architecture.
          </Text>
          <View style={styles.jobFooter}>
            <View style={styles.tagRow}>
              <View style={styles.jobTag}><Text style={styles.jobTagText}>Full-Time</Text></View>
              <View style={styles.jobTag}><Text style={styles.jobTagText}>ATS Match 94%</Text></View>
            </View>
            <TouchableOpacity
              style={[styles.applyButton, appliedJobs['job-1'] && styles.appliedButton]}
              disabled={appliedJobs['job-1']}
              onPress={() => handleApplyJob('job-1', 'Frontend Engineer')}
            >
              <Text style={styles.applyButtonText}>
                {appliedJobs['job-1'] ? 'Applied ✓' : 'Quick Apply'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.jobCard}>
          <View style={styles.jobHeaderRow}>
            <View style={styles.jobInfo}>
              <Text style={styles.jobTitle}>AI / ML Software Trainee</Text>
              <Text style={styles.companyName}>CognitiveAI • Bengaluru, India</Text>
            </View>
            <View style={styles.salaryBadge}>
              <Text style={styles.salaryText}>₹8L - ₹14L</Text>
            </View>
          </View>
          <Text style={styles.jobSnippet}>
            Freshers and 2024/2025 graduates with strong Python, Math, and Machine Learning foundation.
          </Text>
          <View style={styles.jobFooter}>
            <View style={styles.tagRow}>
              <View style={styles.jobTag}><Text style={styles.jobTagText}>Fresher Friendly</Text></View>
              <View style={styles.jobTag}><Text style={styles.jobTagText}>ATS Match 91%</Text></View>
            </View>
            <TouchableOpacity
              style={[styles.applyButton, appliedJobs['job-2'] && styles.appliedButton]}
              disabled={appliedJobs['job-2']}
              onPress={() => handleApplyJob('job-2', 'AI / ML Software Trainee')}
            >
              <Text style={styles.applyButtonText}>
                {appliedJobs['job-2'] ? 'Applied ✓' : 'Quick Apply'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={{ height: 28 }} />
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  content: {
    padding: 16,
    paddingBottom: 24,
  },
  welcomeCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
  },
  welcomeInfo: {
    flex: 1,
    marginLeft: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greetingText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  proBadge: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 8,
  },
  proBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  targetExamText: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  streakBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  streakCount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#f59e0b',
  },
  streakLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#f59e0b',
  },
  streakProgressContainer: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  streakProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  streakProgressTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#cbd5e1',
  },
  streakProgressValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00e5ff',
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#00e5ff',
    borderRadius: 4,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 12,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#00e5ff',
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  actionCard: {
    width: (width - 44) / 2,
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    marginBottom: 12,
  },
  actionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 3,
  },
  actionSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 10,
    marginHorizontal: 3,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  statVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f8fafc',
  },
  statName: {
    fontSize: 9.5,
    color: '#94a3b8',
    marginTop: 2,
    textAlign: 'center',
  },
  statDelta: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#10b981',
    marginTop: 3,
  },
  horizontalScroll: {
    marginBottom: 20,
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  pyqCard: {
    width: 250,
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pyqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pyqExam: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38bdf8',
  },
  pyqTag: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pyqTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#38bdf8',
  },
  pyqTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 4,
  },
  pyqSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginBottom: 12,
  },
  pyqButton: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pyqButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f8fafc',
  },
  jobList: {
    gap: 12,
  },
  jobCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
  },
  jobHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  jobInfo: {
    flex: 1,
    marginRight: 8,
  },
  jobTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f8fafc',
  },
  companyName: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  salaryBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    alignSelf: 'flex-start',
  },
  salaryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10b981',
  },
  jobSnippet: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 17,
    marginBottom: 12,
  },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
  },
  jobTag: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  jobTagText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
  },
  applyButton: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  appliedButton: {
    backgroundColor: '#059669',
  },
  applyButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
});
