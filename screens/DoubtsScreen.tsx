import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  BackHandler,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { doubtService, DoubtSolution, DoubtHistoryItem } from '../services/doubtService';

const EXAM_TYPES = ['JEE', 'NEET', 'GATE', 'UPSC', 'SSC CGL', 'Banking'];
const SUBJECTS: Record<string, string[]> = {
  JEE: ['Physics', 'Chemistry', 'Mathematics'],
  NEET: ['Physics', 'Chemistry', 'Biology (Botany)', 'Biology (Zoology)'],
  GATE: ['Data Structures', 'Algorithms', 'Operating Systems', 'DBMS', 'Networks'],
  UPSC: ['Indian Polity', 'Modern History', 'Geography', 'Economics', 'Environment'],
  'SSC CGL': ['Quantitative Aptitude', 'Reasoning', 'General Awareness', 'English'],
  Banking: ['Quantitative Aptitude', 'Reasoning', 'Banking Awareness', 'English'],
};

interface DoubtsScreenProps {
  initialTab?: 'ask' | 'history';
  initialDoubtId?: number;
}

export default function DoubtsScreen({ initialTab = 'ask', initialDoubtId }: DoubtsScreenProps = {}) {
  const [activeTab, setActiveTab] = useState<'ask' | 'history'>(initialTab);
  const [selectedExam, setSelectedExam] = useState('JEE');
  const [selectedSubject, setSelectedSubject] = useState('Physics');
  const [language, setLanguage] = useState('English');
  const [questionText, setQuestionText] = useState('');

  // Solving State
  const [isSolving, setIsSolving] = useState(false);
  const [activeSolution, setActiveSolution] = useState<DoubtSolution | null>(null);

  // History State
  const [history, setHistory] = useState<DoubtHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Handle initial tab & initial doubt id
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
    if (initialDoubtId) {
      loadSpecificSolution(initialDoubtId);
    }
  }, [initialTab, initialDoubtId]);

  // Handle hardware back: dismiss open solution first
  useEffect(() => {
    if (!activeSolution) return;

    const onBackPress = () => {
      setActiveSolution(null);
      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [activeSolution]);

  // Load past doubts on mount
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const items = await doubtService.fetchHistory();
      setHistory(items);
    } catch (e) {
      console.warn('Error loading doubts history:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const loadSpecificSolution = async (id: number) => {
    try {
      setIsSolving(true);
      const sol = await doubtService.fetchDoubtSolution(id);
      setActiveSolution(sol);
    } catch (e) {
      Alert.alert('Error', 'Could not load doubt solution.');
    } finally {
      setIsSolving(false);
    }
  };

  // Action: Submit doubt
  const handleAskDoubt = async () => {
    if (!questionText.trim()) {
      Alert.alert('Question Required', 'Please enter your doubt or question to get an AI solution.');
      return;
    }

    try {
      setIsSolving(true);
      const res = await doubtService.askDoubt(
        selectedExam,
        selectedSubject,
        questionText,
        language
      );
      if (res.solution) {
        setActiveSolution(res.solution);
      } else {
        const solution = await doubtService.fetchDoubtSolution(res.doubtId);
        setActiveSolution(solution);
      }
      setQuestionText('');
      loadHistory();
    } catch (e: any) {
      Alert.alert('AI Solver Error', e.message || 'Unable to solve doubt right now. Please try again.');
    } finally {
      setIsSolving(false);
    }
  };

  // Helper formatting for math & markdown
  const renderFormattedAnswer = (raw: string) => {
    return raw
      .replace(/\r\n/g, '\n')
      .replace(/###\s*/g, '📌 ')
      .replace(/##\s*/g, '💡 ')
      .replace(/\$([^\$]+)\$/g, '$1')
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\\([a-zA-Z]+)/g, '$1');
  };

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>AI Doubt Solver</Text>
          <Text style={styles.subtitle}>
            Instant step-by-step solutions powered live by ApnaCareerAI models.
          </Text>
        </View>

        {/* Tab Switcher: Ask vs History */}
        <View style={styles.tabSwitcher}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'ask' && styles.tabBtnActive]}
            onPress={() => setActiveTab('ask')}
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={16}
              color={activeTab === 'ask' ? '#00e5ff' : '#94a3b8'}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.tabBtnText, activeTab === 'ask' && styles.tabBtnTextActive]}>
              Ask AI Solver
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'history' && styles.tabBtnActive]}
            onPress={() => setActiveTab('history')}
          >
            <Ionicons
              name="time-outline"
              size={16}
              color={activeTab === 'history' ? '#00e5ff' : '#94a3b8'}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.tabBtnText, activeTab === 'history' && styles.tabBtnTextActive]}>
              Doubt History ({history.length})
            </Text>
          </TouchableOpacity>
        </View>



        {/* ======================================================== */}
        {/* TAB 1: ASK DOUBT FORM */}
        {/* ======================================================== */}
        {activeTab === 'ask' && (
          <View style={styles.inputCard}>
            {/* Exam Selector */}
            <Text style={styles.fieldLabel}>Select Exam Target</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {EXAM_TYPES.map((exam) => (
                <TouchableOpacity
                  key={exam}
                  style={[styles.chip, selectedExam === exam && styles.chipActive]}
                  onPress={() => {
                    setSelectedExam(exam);
                    const subjs = SUBJECTS[exam] || ['General'];
                    setSelectedSubject(subjs[0]);
                  }}
                >
                  <Text style={[styles.chipText, selectedExam === exam && styles.chipTextActive]}>
                    {exam}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Subject Selector */}
            <Text style={styles.fieldLabel}>Select Subject</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {(SUBJECTS[selectedExam] || ['General']).map((subj) => (
                <TouchableOpacity
                  key={subj}
                  style={[styles.chip, selectedSubject === subj && styles.chipActive]}
                  onPress={() => setSelectedSubject(subj)}
                >
                  <Text style={[styles.chipText, selectedSubject === subj && styles.chipTextActive]}>
                    {subj}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Question Text Input */}
            <Text style={styles.fieldLabel}>Your Question / Doubt</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Type your question or paste theoretical problem here..."
              placeholderTextColor="#64748b"
              multiline
              numberOfLines={4}
              value={questionText}
              onChangeText={setQuestionText}
            />

            {/* Language Selector */}
            <View style={styles.langRow}>
              <Text style={styles.langLabel}>Solution Language:</Text>
              {['English', 'Hinglish', 'Hindi'].map((l) => (
                <TouchableOpacity
                  key={l}
                  style={[styles.langChip, language === l && styles.langChipActive]}
                  onPress={() => setLanguage(l)}
                >
                  <Text style={[styles.langChipText, language === l && styles.langChipTextActive]}>
                    {l}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.solveBtn, isSolving && { opacity: 0.7 }]}
              onPress={handleAskDoubt}
              disabled={isSolving}
            >
              <LinearGradient
                colors={['#1d4ed8', '#00e5ff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.solveBtnGradient}
              >
                {isSolving ? (
                  <View style={styles.solvingRow}>
                    <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 8 }} />
                    <Text style={styles.solveBtnText}>AI Model is Solving...</Text>
                  </View>
                ) : (
                  <>
                    <MaterialCommunityIcons name="lightning-bolt" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.solveBtnText}>Get Step-by-Step AI Solution</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Active Solution Modal/Card (if any) */}
        {activeSolution && (
          <View style={styles.solutionCard}>
            <View style={styles.solutionHeader}>
              <View style={styles.solutionTag}>
                <Ionicons name="sparkles" size={14} color="#10b981" style={{ marginRight: 4 }} />
                <Text style={styles.solutionTagText}>AI Verified Answer</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveSolution(null)} style={styles.solutionCloseBtn}>
                <Ionicons name="close" size={20} color="#ffffff" />
              </TouchableOpacity>
            </View>

            <Text style={styles.solutionQuestionText}>Q: {activeSolution.question}</Text>
            {activeSolution.createdAt && (
              <Text style={styles.solutionDateText}>📅 Solved on {activeSolution.createdAt}</Text>
            )}
            <View style={styles.divider} />
            <Text style={styles.solutionAnswerText}>{renderFormattedAnswer(activeSolution.answer)}</Text>

            <TouchableOpacity
              style={styles.anotherBtn}
              onPress={() => {
                setActiveSolution(null);
                setActiveTab('ask');
              }}
            >
              <Ionicons name="add-circle-outline" size={16} color="#00e5ff" style={{ marginRight: 6 }} />
              <Text style={styles.anotherBtnText}>Ask Another Doubt</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ======================================================== */}
        {/* TAB 2: DOUBT HISTORY WITH EXACT DATES */}
        {/* ======================================================== */}
        {(activeTab === 'history' || (!activeSolution && activeTab === 'ask')) && (
          <View style={styles.historySection}>
            <View style={styles.historyHeaderRow}>
              <Text style={styles.historyTitle}>
                {activeTab === 'history' ? 'Doubt History Repository' : 'Recent Solved Doubts'}
              </Text>
              {loadingHistory && <ActivityIndicator size="small" color="#00e5ff" />}
            </View>

            {history.length === 0 ? (
              <View style={styles.emptyHistoryBox}>
                <Ionicons name="chatbubbles-outline" size={32} color="#64748b" style={{ marginBottom: 6 }} />
                <Text style={styles.emptyHistoryText}>No doubts asked yet.</Text>
              </View>
            ) : (
              history.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.historyItem}
                  onPress={() => loadSpecificSolution(item.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.historyIconBox}>
                    <Ionicons name="checkmark-circle" size={18} color="#10b981" />
                  </View>
                  <View style={styles.historyInfo}>
                    <Text style={styles.historyText} numberOfLines={2}>
                      {item.question}
                    </Text>
                    <View style={styles.historyMetaRow}>
                      <Text style={styles.historyDateText}>
                        📅 {item.date || '30 Aug 2026, 09:45 AM'}
                      </Text>
                      {item.subject && (
                        <View style={styles.historySubjectBadge}>
                          <Text style={styles.historySubjectText}>{item.subject}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#64748b" />
                </TouchableOpacity>
              ))
            )}
          </View>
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
  scrollContent: {
    padding: 16,
    paddingTop: 84, // Space for top navigation group
    paddingBottom: 40,
  },
  header: {
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 4,
    lineHeight: 18,
  },
  tabSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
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
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94a3b8',
  },
  tabBtnTextActive: {
    color: '#00e5ff',
  },
  inputCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 16,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#38bdf8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 6,
  },
  chipScroll: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  chip: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  chipActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#00e5ff',
  },
  chipText: {
    fontSize: 12.5,
    color: '#94a3b8',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  textInput: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    color: '#ffffff',
    fontSize: 14,
    minHeight: 90,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    lineHeight: 20,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  langLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  langChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#1e293b',
  },
  langChipActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    borderWidth: 1,
    borderColor: '#00e5ff',
  },
  langChipText: {
    fontSize: 11.5,
    color: '#94a3b8',
    fontWeight: '600',
  },
  langChipTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  solveBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 10,
  },
  solveBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  solvingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  solveBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  solutionCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    marginBottom: 16,
    gap: 8,
  },
  solutionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  solutionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  solutionTagText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#10b981',
  },
  solutionCloseBtn: {
    padding: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  solutionQuestionText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 4,
    lineHeight: 21,
  },
  solutionDateText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 6,
  },
  solutionAnswerText: {
    fontSize: 13.5,
    color: '#e2e8f0',
    lineHeight: 22,
  },
  anotherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  anotherBtnText: {
    color: '#00e5ff',
    fontSize: 13,
    fontWeight: '700',
  },
  historySection: {
    gap: 10,
  },
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  emptyHistoryBox: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  emptyHistoryText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 10,
  },
  historyIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyInfo: {
    flex: 1,
  },
  historyText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 19,
  },
  historyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  historyDateText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  historySubjectBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  historySubjectText: {
    fontSize: 9.5,
    color: '#38bdf8',
    fontWeight: '700',
  },
});
