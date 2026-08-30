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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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

export default function DoubtsScreen() {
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
    // Clean markdown headings, boldings, and latex brackets for clear native reading
    const clean = raw
      .replace(/\r\n/g, '\n')
      .replace(/###\s*/g, '📌 ')
      .replace(/##\s*/g, '💡 ')
      .replace(/\$([^\$]+)\$/g, '$1')
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\\([a-zA-Z]+)/g, '$1');

    return clean;
  };

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>AI Doubt Solver</Text>
          <Text style={styles.subtitle}>
            Instant step-by-step solutions powered live by ApnaCareerAI models.
          </Text>
        </View>

        {/* Active Solution Card (if any) */}
        {activeSolution && (
          <View style={styles.solutionCard}>
            <View style={styles.solutionHeader}>
              <View style={styles.solutionTag}>
                <Ionicons name="sparkles" size={14} color="#16a34a" />
                <Text style={styles.solutionTagText}>AI Verified Answer</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveSolution(null)}>
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.solutionQuestionText}>Q: {activeSolution.question}</Text>
            <View style={styles.divider} />
            <Text style={styles.solutionAnswerText}>{renderFormattedAnswer(activeSolution.answer)}</Text>

            <TouchableOpacity
              style={styles.anotherBtn}
              onPress={() => setActiveSolution(null)}
            >
              <Ionicons name="add-circle-outline" size={16} color="#2563eb" />
              <Text style={styles.anotherBtnText}>Ask Another Question</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Ask Question Card */}
        <View style={styles.inputCard}>
          <Text style={styles.fieldLabel}>Select Exam</Text>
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

          <Text style={styles.fieldLabel}>Subject</Text>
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

          <Text style={styles.fieldLabel}>Type or Paste Your Doubt</Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={5}
            placeholder="e.g., A particle moves with constant acceleration a. If its initial velocity is u, derive the relation v² = u² + 2as..."
            placeholderTextColor="#94a3b8"
            value={questionText}
            onChangeText={setQuestionText}
          />

          <TouchableOpacity
            style={[styles.solveBtn, isSolving && { opacity: 0.7 }]}
            onPress={handleAskDoubt}
            disabled={isSolving}
          >
            {isSolving ? (
              <View style={styles.solvingRow}>
                <ActivityIndicator size="small" color="#ffffff" />
                <Text style={styles.solveBtnText}>AI Model is Solving...</Text>
              </View>
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color="#ffffff" />
                <Text style={styles.solveBtnText}>Get Step-by-Step AI Solution</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* History Section */}
        {history.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.historyTitle}>Recent Solved Doubts</Text>
            {history.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.historyItem}
                onPress={async () => {
                  try {
                    setIsSolving(true);
                    const sol = await doubtService.fetchDoubtSolution(item.id);
                    setActiveSolution(sol);
                  } catch (e) {
                    Alert.alert('Error', 'Could not open doubt solution.');
                  } finally {
                    setIsSolving(false);
                  }
                }}
              >
                <View style={styles.historyIconBox}>
                  <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                </View>
                <Text style={styles.historyText} numberOfLines={2}>
                  {item.question}
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
              </TouchableOpacity>
            ))}
          </View>
        )}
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
    paddingTop: 64, // Leave room for floating drawer button
    paddingBottom: 40,
  },
  header: {
    marginBottom: 18,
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
  inputCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#cbd5e1',
    marginBottom: 8,
    marginTop: 10,
  },
  chipScroll: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  chip: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  chipActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    borderColor: '#00e5ff',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  chipTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  textArea: {
    backgroundColor: '#0a0f1d',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 12,
    fontSize: 14,
    color: '#ffffff',
    textAlignVertical: 'top',
    minHeight: 110,
    marginTop: 4,
  },
  solveBtn: {
    backgroundColor: '#1d4ed8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 18,
  },
  solveBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
  },
  solvingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  solutionCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.9)',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  solutionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  solutionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  solutionTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#34d399',
    marginLeft: 4,
  },
  solutionQuestionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    lineHeight: 22,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 12,
  },
  solutionAnswerText: {
    fontSize: 14,
    color: '#cbd5e1',
    lineHeight: 22,
  },
  anotherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.2)',
  },
  anotherBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#00e5ff',
    marginLeft: 6,
  },
  historySection: {
    marginTop: 8,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 12,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 8,
  },
  historyIconBox: {
    marginRight: 10,
  },
  historyText: {
    flex: 1,
    fontSize: 13,
    color: '#cbd5e1',
    fontWeight: '500',
  },
});
