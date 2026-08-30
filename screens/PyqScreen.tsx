import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { pyqService, PYQQuestion } from '../services/pyqService';

const EXAMS = ['All', 'JEE', 'NEET', 'UPSC', 'GATE'];
const YEARS = [2024, 2023, 2022];

export default function PyqScreen() {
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

  const filteredQuestions = questions.filter(
    (q) =>
      searchQuery === '' ||
      q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Official PYQ Repository</Text>
          <Text style={styles.headerSub}>
            Authentic past examination papers with instant AI step-by-step derivations
          </Text>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={styles.statPillNum}>25,000+</Text>
            <Text style={styles.statPillLabel}>PYQ Questions</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statPillNum}>8 Exams</Text>
            <Text style={styles.statPillLabel}>National Repos</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statPillNum}>2015-2024</Text>
            <Text style={styles.statPillLabel}>Years Covered</Text>
          </View>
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
        </View>

        {/* Exam Filters */}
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

        {/* Year Filters */}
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

        {/* Questions List */}
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#00e5ff" />
            <Text style={styles.loadingText}>Loading official PYQ papers...</Text>
          </View>
        ) : (
          <View style={styles.questionsList}>
            {filteredQuestions.map((q) => {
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
                  <Text style={styles.questionText}>{q.question}</Text>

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

                  {/* AI Derivation Button */}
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
                      <Ionicons name="sparkles" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.solveAiBtnText}>Solve with AI Derivation</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* AI SOLUTION MODAL */}
      <Modal visible={!!activeSolution} animationType="slide" transparent>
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

            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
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
    paddingTop: 64,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
  },
  headerSub: {
    fontSize: 12.5,
    color: '#94a3b8',
    marginTop: 4,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statPill: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.8)',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  statPillNum: {
    fontSize: 14,
    fontWeight: '800',
    color: '#00e5ff',
  },
  statPillLabel: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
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
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13,
  },
  filterScroll: {
    marginBottom: 10,
  },
  examChip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginRight: 8,
  },
  examChipActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#00e5ff',
  },
  examChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  examChipTextActive: {
    color: '#ffffff',
  },
  yearRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  yearChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  yearChipActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.2)',
    borderColor: '#00e5ff',
  },
  yearChipText: {
    fontSize: 11.5,
    color: '#64748b',
    fontWeight: '700',
  },
  yearChipTextActive: {
    color: '#00e5ff',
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
  questionsList: {
    gap: 16,
  },
  questionCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  examTag: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  examTagText: {
    color: '#60a5fa',
    fontSize: 11,
    fontWeight: '800',
  },
  shiftText: {
    flex: 1,
    color: '#94a3b8',
    fontSize: 11,
  },
  subjectPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  subjectPillText: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: '700',
  },
  questionText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ffffff',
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
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  optionCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10b981',
  },
  optionIncorrect: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderColor: '#ef4444',
  },
  optionCorrectHighlight: {
    borderColor: '#10b981',
  },
  optionKeyCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  optionKeyText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '800',
  },
  optionText: {
    flex: 1,
    fontSize: 13,
    color: '#cbd5e1',
    lineHeight: 18,
  },
  optionTextCorrect: {
    color: '#34d399',
    fontWeight: '700',
  },
  optionTextIncorrect: {
    color: '#f87171',
  },
  solveAiBtn: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  solveAiBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  solveAiBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  aiLoadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  aiLoadingText: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 12,
    textAlign: 'center',
  },
  solutionBox: {
    paddingVertical: 10,
  },
  correctKeyPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  correctKeyText: {
    color: '#34d399',
    fontSize: 12,
    fontWeight: '900',
  },
  solutionText: {
    fontSize: 13.5,
    color: '#e2e8f0',
    lineHeight: 22,
  },
});
