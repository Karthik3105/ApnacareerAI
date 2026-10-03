import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  BackHandler,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { pyqService, PYQQuestion, PYQStats, PYQ_PLAN_FEATURES } from '../services/pyqService';
import { apiClient } from '../services/apiClient';

const EXAMS = ['All', 'JEE', 'NEET', 'UPSC', 'GATE'];
const YEARS = [2024, 2023, 2022];

export default function PyqScreen() {
  const scrollViewRef = useRef<ScrollView>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Live website stats from apnacareerai.in/pyq/
  const [stats, setStats] = useState<PYQStats>({
    totalQuestions: 0,
    examsCovered: 0,
    yearsRange: '0 Years ( - )',
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // Filters & State
  const [selectedExam, setSelectedExam] = useState('All');
  const [selectedYear, setSelectedYear] = useState<number | undefined>(undefined);
  const [questions, setQuestions] = useState<PYQQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Option Map per question
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qId: string]: string }>({});

  // AI Solution Modal State
  const [activeSolution, setActiveSolution] = useState<{ question: PYQQuestion; solutionText: string } | null>(null);
  const [solvingAi, setSolvingAi] = useState(false);

  // Check user subscription status from website
  const isPremium = apiClient.getCurrentUser().isPremium;

  // Handle hardware back: dismiss AI solution modal if open
  useEffect(() => {
    if (!activeSolution) return;

    const onBackPress = () => {
      setActiveSolution(null);
      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [activeSolution]);

  // 1. Fetch live overview stats from apnacareerai.in/pyq/
  useEffect(() => {
    const fetchOverview = async () => {
      try {
        setStatsLoading(true);
        const liveStats = await pyqService.getLiveOverview();
        setStats(liveStats);
      } catch (err) {
        console.warn('Failed to load live PYQ overview:', err);
      } finally {
        setStatsLoading(false);
      }
    };
    fetchOverview();
  }, []);

  // 2. Fetch questions
  useEffect(() => {
    const loadQuestions = async () => {
      try {
        setLoading(true);
        const data = await pyqService.getQuestions({
          exam: selectedExam,
          year: selectedYear,
        });
        setQuestions(data);
      } catch (e) {
        console.warn('Error loading PYQs:', e);
      } finally {
        setLoading(false);
      }
    };
    loadQuestions();
  }, [selectedExam, selectedYear]);

  const handleSelectOption = (qId: string, optionKey: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optionKey }));
  };

  const handleSolveWithAI = async (q: PYQQuestion) => {
    try {
      setSolvingAi(true);
      setActiveSolution({ question: q, solutionText: 'Consulting ApnaCareerAI models for step-by-step derivation...' });

      const fullSolution = await pyqService.solveWithAI(q);
      setActiveSolution({ question: q, solutionText: fullSolution });
    } catch (e) {
      setActiveSolution({
        question: q,
        solutionText: q.explanation || `Correct Option: ${q.correctOption}`,
      });
    } finally {
      setSolvingAi(false);
    }
  };

  const handleDownloadPdf = (examName: string) => {
    if (!isPremium) {
      Alert.alert(
        'Pro Plan Required',
        'Official Past Year Paper PDF downloads are exclusive to Pro Plan members as shown in the Plan Features table. Upgrade to download high-res PDFs with answer keys!',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'View Plans', onPress: () => {} },
        ]
      );
    } else {
      Alert.alert('Download Started', `Generating official PDF for ${examName}...`);
    }
  };

  const scrollToTop = () => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const filteredQuestions = questions.filter(
    (q) =>
      searchQuery === '' ||
      q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          setShowScrollTop(y > 300);
        }}
        scrollEventThrottle={16}
      >
        {/* Header matching Website */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Previous Year Questions</Text>
          <Text style={styles.headerSub}>
            Master your exams with our comprehensive PYQ repository.
          </Text>
        </View>

        {/* Dynamic Stats Bar (Matching Website: Total Questions, Exams Covered, Years) */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#00e5ff' }]}>
              {statsLoading ? '-' : stats.totalQuestions}
            </Text>
            <Text style={styles.statLabel}>Total Questions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#10b981' }]}>
              {statsLoading ? '-' : stats.examsCovered}
            </Text>
            <Text style={styles.statLabel}>Exams Covered</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#38bdf8' }]}>
              {statsLoading ? '-' : (stats.yearsRange.match(/^[0-9]+/)?.[0] || '0')}
            </Text>
            <Text style={styles.statLabel}>
              {stats.yearsRange.includes('(') ? stats.yearsRange.replace(/^[0-9]+s*/, '') : 'Years ( - )'}
            </Text>
          </View>
        </View>

        {/* Plan Features Card (Matching exact Website Table from kk.pdf) */}
        <View style={styles.planCard}>
          <View style={styles.planHeader}>
            <Text style={styles.planTitle}>Plan Features</Text>
          </View>
          
          <View style={styles.planTable}>
            {/* Table Header */}
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.tableColHeader, { flex: 2, textAlign: 'left' }]}>Feature</Text>
              <Text style={[styles.tableColHeader, { flex: 1.5, textAlign: 'center' }]}>Free Plan</Text>
              <View style={{ flex: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={[styles.tableColHeader, { textAlign: 'center', marginRight: 4 }]}>Pro Plan</Text>
                <Ionicons name="star" size={12} color="#f59e0b" />
              </View>
            </View>

            {/* Table Rows */}
            {PYQ_PLAN_FEATURES.map((item, idx) => (
              <View key={idx} style={[styles.tableRow, idx === PYQ_PLAN_FEATURES.length - 1 && { borderBottomWidth: 0 }]}>
                <Text style={[styles.featureName, { flex: 2 }]}>{item.feature}</Text>
                
                {/* Free Plan Column */}
                <View style={{ flex: 1.5, alignItems: 'center', justifyContent: 'center' }}>
                  {item.freeText ? (
                    <View style={styles.badgeSecondary}>
                      <Text style={styles.badgeTextSecondary}>{item.freeText}</Text>
                    </View>
                  ) : item.freeCheck ? (
                    <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                  ) : (
                    <Ionicons name="close-circle" size={18} color="#ef4444" />
                  )}
                </View>

                {/* Pro Plan Column */}
                <View style={{ flex: 1.5, alignItems: 'center', justifyContent: 'center' }}>
                  {item.proText ? (
                    <View style={styles.badgeSuccess}>
                      <Text style={styles.badgeTextSuccess}>{item.proText}</Text>
                    </View>
                  ) : (
                    <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Section: Available Exams */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Available Exams</Text>
          {questions.length > 0 && (
            <TouchableOpacity onPress={() => handleDownloadPdf(selectedExam)}>
              <View style={styles.pdfDownloadPill}>
                <Ionicons name="download-outline" size={14} color="#f59e0b" style={{ marginRight: 4 }} />
                <Text style={styles.pdfDownloadPillText}>PDF Papers</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Exam Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          {EXAMS.map((exam) => (
            <TouchableOpacity
              key={exam}
              style={[styles.examChip, selectedExam === exam && styles.examChipActive]}
              onPress={() => setSelectedExam(exam)}
            >
              <Text style={[styles.examChipText, selectedExam === exam && styles.examChipTextActive]}>
                {exam}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Year Filter Chips */}
        <View style={styles.yearRow}>
          <TouchableOpacity
            style={[styles.yearChip, selectedYear === undefined && styles.yearChipActive]}
            onPress={() => setSelectedYear(undefined)}
          >
            <Text style={[styles.yearChipText, selectedYear === undefined && styles.yearChipTextActive]}>
              All Years
            </Text>
          </TouchableOpacity>
          {YEARS.map((yr) => (
            <TouchableOpacity
              key={yr}
              style={[styles.yearChip, selectedYear === yr && styles.yearChipActive]}
              onPress={() => setSelectedYear(yr)}
            >
              <Text style={[styles.yearChipText, selectedYear === yr && styles.yearChipTextActive]}>
                {yr}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#64748b" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search topics, chapters, formulas..."
            placeholderTextColor="#64748b"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>

        {/* Questions List */}
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#00e5ff" />
            <Text style={styles.loadingText}>Loading official PYQ papers...</Text>
          </View>
        ) : filteredQuestions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="journal-outline" size={48} color="#64748b" />
            <Text style={styles.emptyTitle}>No PYQs available for this filter</Text>
            <Text style={styles.emptySub}>Try selecting "All" exams or another year.</Text>
          </View>
        ) : (
          <View style={styles.questionsList}>
            {filteredQuestions.map((q, idx) => {
              const selectedOpt = selectedAnswers[q.id];
              const isAnswered = !!selectedOpt;

              return (
                <View key={q.id} style={styles.questionCard}>
                  {/* Card Meta Badges */}
                  <View style={styles.cardMetaRow}>
                    <View style={styles.examTag}>
                      <Text style={styles.examTagText}>
                        {q.exam} {q.year}
                      </Text>
                    </View>
                    <Text style={styles.shiftText}>{q.shift || q.chapter}</Text>
                    <View style={styles.subjectPill}>
                      <Text style={styles.subjectPillText}>{q.subject}</Text>
                    </View>
                  </View>

                  {/* Question Text */}
                  <Text style={styles.questionText}>
                    <Text style={{ color: '#00e5ff', fontWeight: 'bold' }}>Q{idx + 1}. </Text>
                    {q.question}
                  </Text>

                  {/* Options */}
                  <View style={styles.optionsList}>
                    {q.options.map((opt) => {
                      const isSelected = selectedOpt === opt.key;
                      const isCorrect = opt.key === q.correctOption;

                      let optStyle: any = styles.optionItem;
                      let textStyle: any = styles.optionText;

                      if (isAnswered) {
                        if (isSelected && isCorrect) {
                          optStyle = [styles.optionItem, styles.optionCorrect];
                          textStyle = [styles.optionText, styles.optionTextCorrect];
                        } else if (isSelected && !isCorrect) {
                          optStyle = [styles.optionItem, styles.optionIncorrect];
                          textStyle = [styles.optionText, styles.optionTextIncorrect];
                        } else if (isCorrect) {
                          optStyle = [styles.optionItem, styles.optionCorrectHighlight];
                          textStyle = [styles.optionText, styles.optionTextCorrect];
                        }
                      }

                      return (
                        <TouchableOpacity
                          key={opt.key}
                          style={optStyle}
                          onPress={() => handleSelectOption(q.id, opt.key)}
                          activeOpacity={0.8}
                        >
                          <View style={styles.optionKeyCircle}>
                            <Text style={styles.optionKeyText}>{opt.key}</Text>
                          </View>
                          <Text style={textStyle}>{opt.text}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Actions Row */}
                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      style={styles.solveAiBtn}
                      onPress={() => handleSolveWithAI(q)}
                      activeOpacity={0.85}
                    >
                      <LinearGradient
                        colors={['#1d4ed8', '#00e5ff']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.solveAiBtnGradient}
                      >
                        <Ionicons name="sparkles" size={14} color="#ffffff" style={{ marginRight: 6 }} />
                        <Text style={styles.solveAiBtnText}>AI Derivation</Text>
                      </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.pdfCardBtn}
                      onPress={() => handleDownloadPdf(q.exam)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="document-text-outline" size={14} color="#94a3b8" style={{ marginRight: 4 }} />
                      <Text style={styles.pdfCardBtnText}>PDF</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>

      {/* Floating Scroll to Top Button (Matching the yellow button in kk.pdf!) */}
      {showScrollTop && (
        <TouchableOpacity style={styles.floatingTopBtn} onPress={scrollToTop} activeOpacity={0.85}>
          <Ionicons name="arrow-up" size={24} color="#1e293b" />
        </TouchableOpacity>
      )}

      {/* AI SOLUTION MODAL */}
      <Modal
        visible={!!activeSolution}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveSolution(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="sparkles" size={20} color="#00e5ff" style={{ marginRight: 8 }} />
                <Text style={styles.modalTitle}>AI Step-by-Step Solution</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveSolution(null)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              {solvingAi ? (
                <View style={styles.aiLoadingBox}>
                  <ActivityIndicator size="large" color="#00e5ff" />
                  <Text style={styles.aiLoadingText}>
                    ApnaCareerAI model is deriving complete formulas & concepts...
                  </Text>
                </View>
              ) : (
                <View style={styles.solutionBox}>
                  <View style={styles.correctKeyPill}>
                    <Text style={styles.correctKeyText}>
                      CORRECT OPTION: {activeSolution?.question.correctOption}
                    </Text>
                  </View>
                  <Text style={styles.solutionText}>{activeSolution?.solutionText}</Text>
                </View>
              )}
            </ScrollView>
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
  content: {
    padding: 16,
    paddingTop: 84,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
  },
  headerSub: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 6,
    lineHeight: 19,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10.5,
    color: '#94a3b8',
    marginTop: 4,
    fontWeight: '500',
    textAlign: 'center',
  },
  planCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  planHeader: {
    alignItems: 'center',
    marginBottom: 14,
  },
  planTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  planTable: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  tableColHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  featureName: {
    fontSize: 13,
    color: '#e2e8f0',
    fontWeight: '500',
  },
  badgeSecondary: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  badgeTextSecondary: {
    fontSize: 11,
    fontWeight: '600',
    color: '#ffffff',
  },
  badgeSuccess: {
    backgroundColor: '#10b981',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeTextSuccess: {
    fontSize: 11,
    fontWeight: '600',
    color: '#ffffff',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  pdfDownloadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  pdfDownloadPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#f59e0b',
  },
  filterScroll: {
    marginBottom: 12,
  },
  examChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1e293b',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  examChipActive: {
    backgroundColor: '#00e5ff',
    borderColor: '#00e5ff',
  },
  examChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  examChipTextActive: {
    color: '#0f172a',
    fontWeight: '700',
  },
  yearRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  yearChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#1e293b',
  },
  yearChipActive: {
    backgroundColor: '#38bdf8',
  },
  yearChipText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  yearChipTextActive: {
    color: '#0f172a',
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13,
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 12,
  },
  emptyState: {
    padding: 36,
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 12,
  },
  emptySub: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 4,
  },
  questionsList: {
    gap: 14,
  },
  questionCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  examTag: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 8,
  },
  examTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#00e5ff',
  },
  shiftText: {
    fontSize: 11,
    color: '#94a3b8',
    flex: 1,
  },
  subjectPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  subjectPillText: {
    fontSize: 11,
    color: '#e2e8f0',
  },
  questionText: {
    fontSize: 14.5,
    color: '#f8fafc',
    lineHeight: 22,
    marginBottom: 14,
  },
  optionsList: {
    gap: 8,
    marginBottom: 14,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  optionCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10b981',
  },
  optionIncorrect: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#ef4444',
  },
  optionCorrectHighlight: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10b981',
  },
  optionKeyCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  optionKeyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  optionText: {
    flex: 1,
    fontSize: 13.5,
    color: '#e2e8f0',
  },
  optionTextCorrect: {
    color: '#34d399',
    fontWeight: '600',
  },
  optionTextIncorrect: {
    color: '#f87171',
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  solveAiBtn: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  solveAiBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  solveAiBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  pdfCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pdfCardBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  floatingTopBtn: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#eab308',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
  },
  aiLoadingBox: {
    padding: 30,
    alignItems: 'center',
  },
  aiLoadingText: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 14,
    textAlign: 'center',
  },
  solutionBox: {
    paddingVertical: 10,
  },
  correctKeyPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  correctKeyText: {
    color: '#34d399',
    fontSize: 12,
    fontWeight: '700',
  },
  solutionText: {
    color: '#e2e8f0',
    fontSize: 14,
    lineHeight: 22,
  },
});
