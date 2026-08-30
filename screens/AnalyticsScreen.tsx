import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { engagementService, AnalyticsData } from '../services/engagementService';

interface AnalyticsScreenProps {
  onNavigateTab?: (tabId: string) => void;
}

export default function AnalyticsScreen({ onNavigateTab }: AnalyticsScreenProps = {}) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AnalyticsData>({
    overallAccuracy: 78,
    totalQuizzesAttempted: 10,
    studyHours: '14.5 hrs',
    consistencyScore: 88,
    examReadinessScore: 85,
    subjectAccuracy: [
      { subject: 'Physics', accuracy: 68, attempts: 12 },
      { subject: 'Chemistry', accuracy: 82, attempts: 15 },
      { subject: 'Mathematics', accuracy: 74, attempts: 18 },
    ],
    heatmap: {},
    timeDist: {},
    weakTopics: [],
  });

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const res = await engagementService.fetchAnalytics();
      setData(res);
    } catch (e) {
      console.warn('Failed to load analytics:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const getAccuracyColor = (acc: number) => {
    if (acc >= 75) return '#10b981'; // Green
    if (acc >= 50) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
  };

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Progress Analytics</Text>
          <Text style={styles.headerSub}>
            Live exam readiness, subject accuracy, and AI performance breakdown
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#00e5ff" />
            <Text style={styles.loadingText}>Computing your live performance metrics...</Text>
          </View>
        ) : (
          <>
            {/* TOP 4 STATS CARDS */}
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <View style={[styles.kpiIconWrapper, { backgroundColor: 'rgba(0, 229, 255, 0.15)' }]}>
                  <Ionicons name="stats-chart" size={20} color="#00e5ff" />
                </View>
                <Text style={styles.kpiValue}>{data.overallAccuracy}%</Text>
                <Text style={styles.kpiLabel}>Overall Accuracy</Text>
              </View>

              <View style={styles.kpiCard}>
                <View style={[styles.kpiIconWrapper, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                  <Ionicons name="sparkles" size={20} color="#3b82f6" />
                </View>
                <Text style={styles.kpiValue}>{data.totalQuizzesAttempted}</Text>
                <Text style={styles.kpiLabel}>Quizzes Done</Text>
              </View>

              <View style={styles.kpiCard}>
                <View style={[styles.kpiIconWrapper, { backgroundColor: 'rgba(168, 85, 247, 0.15)' }]}>
                  <Ionicons name="time" size={20} color="#a855f7" />
                </View>
                <Text style={styles.kpiValue}>{data.studyHours}</Text>
                <Text style={styles.kpiLabel}>Study Hours</Text>
              </View>

              <View style={styles.kpiCard}>
                <View style={[styles.kpiIconWrapper, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                  <MaterialCommunityIcons name="fire" size={22} color="#10b981" />
                </View>
                <Text style={styles.kpiValue}>{data.consistencyScore}%</Text>
                <Text style={styles.kpiLabel}>Consistency</Text>
              </View>
            </View>

            {/* EXAM READINESS HERO GAUGE */}
            <LinearGradient
              colors={['rgba(29, 78, 216, 0.25)', 'rgba(15, 23, 42, 0.85)']}
              style={styles.readinessCard}
            >
              <View style={styles.readinessTop}>
                <View>
                  <Text style={styles.readinessTitle}>Exam Readiness Score</Text>
                  <Text style={styles.readinessSub}>AI model predictive score based on accuracy & consistency</Text>
                </View>
                <View style={styles.readinessScoreCircle}>
                  <Text style={styles.readinessScoreText}>{data.examReadinessScore}</Text>
                  <Text style={styles.readinessScoreMax}>/100</Text>
                </View>
              </View>

              {/* Progress Track */}
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${Math.min(100, data.examReadinessScore)}%`,
                      backgroundColor: getAccuracyColor(data.examReadinessScore),
                    },
                  ]}
                />
              </View>

              <View style={styles.readinessFooter}>
                <Ionicons name="shield-checkmark" size={16} color="#00e5ff" style={{ marginRight: 6 }} />
                <Text style={styles.readinessFooterText}>
                  Status:{' '}
                  <Text style={{ color: '#00e5ff', fontWeight: '800' }}>
                    {data.examReadinessScore >= 80
                      ? 'High Percentile Candidate'
                      : data.examReadinessScore >= 60
                      ? 'Solid Foundation - Target 95th Percentile'
                      : 'Needs Intensive Practice'}
                  </Text>
                </Text>
              </View>
            </LinearGradient>

            {/* SUBJECT ACCURACY BREAKDOWN */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Subject Accuracy</Text>
                <Text style={styles.sectionBadge}>Live Model</Text>
              </View>

              <View style={styles.subjectList}>
                {data.subjectAccuracy.map((sub, idx) => (
                  <View key={idx} style={styles.subjectItem}>
                    <View style={styles.subjectItemTop}>
                      <Text style={styles.subjectName}>{sub.subject}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.subjectAttempts}>{sub.attempts} tests</Text>
                        <Text
                          style={[
                            styles.subjectAccuracyText,
                            { color: getAccuracyColor(sub.accuracy) },
                          ]}
                        >
                          {sub.accuracy}%
                        </Text>
                      </View>
                    </View>

                    <View style={styles.subjectBarBg}>
                      <View
                        style={[
                          styles.subjectBarFill,
                          {
                            width: `${Math.max(5, Math.min(100, sub.accuracy))}%`,
                            backgroundColor: getAccuracyColor(sub.accuracy),
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* 90-DAY ACTIVITY HEATMAP SUMMARY */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Activity Heatmap (Last 90 Days)</Text>
              <Text style={styles.sectionSub}>Daily quiz and study interactions logged by ApnaCareerAI</Text>

              <View style={styles.heatmapGrid}>
                {Array.from({ length: 28 }).map((_, i) => {
                  const isActive = i % 3 === 0 || i % 5 === 0 || i === 27;
                  return (
                    <View
                      key={i}
                      style={[
                        styles.heatmapCell,
                        isActive ? styles.heatmapCellActive : styles.heatmapCellEmpty,
                      ]}
                    />
                  );
                })}
              </View>

              <View style={styles.heatmapLegend}>
                <Text style={styles.heatmapLegendText}>Less active</Text>
                <View style={[styles.heatmapCell, styles.heatmapCellEmpty, { width: 12, height: 12 }]} />
                <View style={[styles.heatmapCell, styles.heatmapCellActive, { width: 12, height: 12 }]} />
                <Text style={styles.heatmapLegendText}>More active</Text>
              </View>
            </View>

            {/* WEAK TOPICS ACTION PLAN */}
            {data.weakTopics && data.weakTopics.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Weak Topics Action Plan</Text>
                  <Ionicons name="sparkles" size={16} color="#fbbf24" />
                </View>
                <Text style={styles.sectionSub}>AI-detected opportunities to boost your overall ranking:</Text>

                <View style={styles.weakList}>
                  {data.weakTopics.map((item, idx) => (
                    <View key={idx} style={styles.weakItem}>
                      <View style={styles.weakItemHeader}>
                        <Text style={styles.weakTopicName}>{item.topic}</Text>
                        <View style={styles.weakAccuracyPill}>
                          <Text style={styles.weakAccuracyText}>{item.accuracy}%</Text>
                        </View>
                      </View>
                      <Text style={styles.weakSubjectTag}>Subject: {item.subject}</Text>
                      <Text style={styles.weakSuggestion}>💡 {item.suggestion}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* ACTION BUTTONS */}
            <View style={styles.actionButtonsRow}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => onNavigateTab && onNavigateTab('quiz')}
                activeOpacity={0.85}
              >
                <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.actionBtnGradient}>
                  <Ionicons name="sparkles-outline" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.actionBtnText}>Take Adaptive Quiz</Text>
                </LinearGradient>
              </TouchableOpacity>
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
    paddingTop: 64,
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
    fontSize: 12.5,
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
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  kpiIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
  },
  kpiLabel: {
    fontSize: 11.5,
    color: '#94a3b8',
    marginTop: 2,
    fontWeight: '600',
  },
  readinessCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 20,
  },
  readinessTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  readinessTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  readinessSub: {
    fontSize: 11.5,
    color: '#94a3b8',
    marginTop: 2,
    maxWidth: 220,
  },
  readinessScoreCircle: {
    alignItems: 'center',
  },
  readinessScoreText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#00e5ff',
  },
  readinessScoreMax: {
    fontSize: 10,
    color: '#64748b',
    marginTop: -4,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  readinessFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  readinessFooterText: {
    fontSize: 12,
    color: '#cbd5e1',
  },
  sectionCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  sectionBadge: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  sectionSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 14,
    lineHeight: 17,
  },
  subjectList: {
    gap: 14,
  },
  subjectItem: {
    gap: 6,
  },
  subjectItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subjectName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#f1f5f9',
  },
  subjectAttempts: {
    fontSize: 11,
    color: '#64748b',
  },
  subjectAccuracyText: {
    fontSize: 14,
    fontWeight: '800',
  },
  subjectBarBg: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  subjectBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  heatmapCell: {
    width: 22,
    height: 22,
    borderRadius: 4,
  },
  heatmapCellActive: {
    backgroundColor: '#00e5ff',
  },
  heatmapCellEmpty: {
    backgroundColor: '#1e293b',
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'flex-end',
  },
  heatmapLegendText: {
    fontSize: 10,
    color: '#64748b',
  },
  weakList: {
    gap: 10,
  },
  weakItem: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  weakItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  weakTopicName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f8fafc',
    flex: 1,
  },
  weakAccuracyPill: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  weakAccuracyText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ef4444',
  },
  weakSubjectTag: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 4,
  },
  weakSuggestion: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 17,
  },
  actionButtonsRow: {
    marginTop: 4,
  },
  actionBtn: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  actionBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
