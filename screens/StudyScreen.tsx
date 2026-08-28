import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const STUDY_TABS = [
  { id: 'quiz', label: 'AI Quizzes', icon: 'bulb-outline' },
  { id: 'pyq', label: 'PYQ Vault', icon: 'document-text-outline' },
  { id: 'timer', label: 'Focus Timer', icon: 'timer-outline' },
  { id: 'leaderboard', label: 'Leaderboard', icon: 'trophy-outline' },
];

interface Question {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_QUESTIONS: Question[] = [
  {
    id: 1,
    question: 'In projectile motion, at what launch angle is the horizontal range maximum for a given velocity?',
    options: ['30°', '45°', '60°', '90°'],
    correctIndex: 1,
    explanation: 'Range R = (u² · sin(2θ)) / g. The maximum value of sin(2θ) is 1 when 2θ = 90°, which yields θ = 45°.',
  },
  {
    id: 2,
    question: 'Which of the following compounds exhibits both Frenkel and Schottky defects?',
    options: ['NaCl', 'AgBr', 'CsCl', 'ZnS'],
    correctIndex: 1,
    explanation: 'Silver bromide (AgBr) has intermediate ionic radius ratio, enabling both Frenkel and Schottky crystal defects.',
  },
  {
    id: 3,
    question: 'What is the time complexity of searching in a balanced Binary Search Tree (AVL / Red-Black)?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
    explanation: 'Balanced BSTs guarantee height h = O(log n), so search, insertion, and deletion are all O(log n).',
  },
  {
    id: 4,
    question: 'Which Article of the Indian Constitution provides the Right to Constitutional Remedies?',
    options: ['Article 19', 'Article 21', 'Article 32', 'Article 44'],
    correctIndex: 2,
    explanation: 'Article 32 was described by Dr. B.R. Ambedkar as the "Heart and Soul" of the Indian Constitution.',
  },
];

const LEADERBOARD_USERS = [
  { rank: 1, name: 'Ananya Sharma', points: '4,850', streak: 28, exam: 'JEE Adv (AIR 14)' },
  { rank: 2, name: 'Rohan Verma', points: '4,620', streak: 24, exam: 'NEET UG (Top 0.1%)' },
  { rank: 3, name: 'Priya Iyer', points: '4,410', streak: 21, exam: 'UPSC CSAT' },
  { rank: 4, name: 'Aarav Patel', points: '4,150', streak: 19, exam: 'GATE CS' },
  { rank: 5, name: 'Siddharth Rao', points: '3,980', streak: 17, exam: 'JEE Mains' },
  { rank: 6, name: 'Meera Nair', points: '3,820', streak: 14, exam: 'Software Eng' },
  { rank: 7, name: 'Kunal Sen', points: '3,650', streak: 12, exam: 'Data Science' },
];

export default function StudyScreen() {
  const [activeTab, setActiveTab] = useState('quiz');

  // Quiz Engine States
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Focus Timer States
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<'work' | 'break'>('work');
  const [completedSessions, setCompletedSessions] = useState(3);

  // PYQ Vault States
  const [selectedExam, setSelectedExam] = useState('JEE Main');
  const [selectedYear, setSelectedYear] = useState('2024');

  // Timer Tick Effect
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      if (timerMode === 'work') {
        setCompletedSessions((s) => s + 1);
        Alert.alert('Deep Focus Complete! 🏆', 'Great work! Take a 5-minute break.');
        setTimerMode('break');
        setTimerSeconds(5 * 60);
      } else {
        Alert.alert('Break Over! ⚡', 'Ready for your next focus session?');
        setTimerMode('work');
        setTimerSeconds(25 * 60);
      }
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSeconds, timerMode]);

  const handleSelectOption = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);
    if (index === QUIZ_QUESTIONS[currentQIndex].correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQIndex + 1 < QUIZ_QUESTIONS.length) {
      setCurrentQIndex((i) => i + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setQuizFinished(true);
    }
  };

  const handleRestartQuiz = () => {
    setCurrentQIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setQuizFinished(false);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Top Study Segment Tabs */}
      <View style={styles.segmentBar}>
        {STUDY_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={[styles.segmentButton, active && styles.segmentButtonActive]}
              activeOpacity={0.8}
            >
              <Ionicons
                name={tab.icon as any}
                size={16}
                color={active ? '#ffffff' : '#94a3b8'}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.segmentButtonText, active && styles.segmentButtonTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* TAB 1: AI QUIZZES */}
      {activeTab === 'quiz' && (
        <View style={styles.tabContent}>
          {!quizFinished ? (
            <View style={styles.quizCard}>
              <View style={styles.quizProgressHeader}>
                <Text style={styles.qCounter}>
                  Question {currentQIndex + 1} of {QUIZ_QUESTIONS.length}
                </Text>
                <View style={styles.scorePill}>
                  <Text style={styles.scorePillText}>Score: {score}</Text>
                </View>
              </View>

              <Text style={styles.questionText}>
                {QUIZ_QUESTIONS[currentQIndex].question}
              </Text>

              {/* Options */}
              <View style={styles.optionsList}>
                {QUIZ_QUESTIONS[currentQIndex].options.map((opt, idx) => {
                  const isCorrect = idx === QUIZ_QUESTIONS[currentQIndex].correctIndex;
                  const isSelected = selectedOption === idx;

                  let optStyle = styles.optionItem;
                  let textStyle = styles.optionText;

                  if (isAnswered) {
                    if (isCorrect) {
                      optStyle = styles.optionItemCorrect;
                      textStyle = styles.optionTextCorrect;
                    } else if (isSelected) {
                      optStyle = styles.optionItemWrong;
                      textStyle = styles.optionTextWrong;
                    }
                  } else if (isSelected) {
                    optStyle = styles.optionItemSelected;
                  }

                  return (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => handleSelectOption(idx)}
                      style={optStyle}
                      activeOpacity={0.8}
                      disabled={isAnswered}
                    >
                      <View style={styles.optionLetterBox}>
                        <Text style={styles.optionLetter}>{String.fromCharCode(65 + idx)}</Text>
                      </View>
                      <Text style={textStyle}>{opt}</Text>
                      {isAnswered && isCorrect && (
                        <Ionicons name="checkmark-circle" size={20} color="#10b981" />
                      )}
                      {isAnswered && isSelected && !isCorrect && (
                        <Ionicons name="close-circle" size={20} color="#ef4444" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Explanation Card when answered */}
              {isAnswered && (
                <View style={styles.explanationCard}>
                  <View style={styles.explanationHeader}>
                    <Ionicons name="bulb-outline" size={16} color="#00e5ff" />
                    <Text style={styles.explanationTitle}>Detailed Explanation</Text>
                  </View>
                  <Text style={styles.explanationContent}>
                    {QUIZ_QUESTIONS[currentQIndex].explanation}
                  </Text>
                  <TouchableOpacity style={styles.nextButton} onPress={handleNextQuestion}>
                    <Text style={styles.nextButtonText}>
                      {currentQIndex + 1 === QUIZ_QUESTIONS.length ? 'Finish Quiz' : 'Next Question ›'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.resultCard}>
              <View style={styles.trophyCircle}>
                <Ionicons name="trophy" size={44} color="#ffd700" />
              </View>
              <Text style={styles.resultTitle}>Quiz Completed! 🎉</Text>
              <Text style={styles.resultSubtitle}>
                You answered {score} out of {QUIZ_QUESTIONS.length} correctly ({Math.round((score / QUIZ_QUESTIONS.length) * 100)}%).
              </Text>
              <TouchableOpacity style={styles.restartButton} onPress={handleRestartQuiz}>
                <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.restartGradient}>
                  <Ionicons name="reload" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.restartButtonText}>Practice Another Quiz</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* TAB 2: PYQ VAULT */}
      {activeTab === 'pyq' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionHeader}>Previous Year Question Repository</Text>
          {/* Exam Selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
            {['JEE Main', 'JEE Advanced', 'NEET UG', 'UPSC CSAT', 'GATE CS'].map((exam) => (
              <TouchableOpacity
                key={exam}
                onPress={() => setSelectedExam(exam)}
                style={[styles.examChip, selectedExam === exam && styles.examChipActive]}
              >
                <Text style={[styles.examChipText, selectedExam === exam && styles.examChipTextActive]}>
                  {exam}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Paper List */}
          <View style={styles.paperList}>
            {[2024, 2023, 2022, 2021].map((year) => (
              <View key={year} style={styles.paperCard}>
                <View style={styles.paperHeader}>
                  <View style={styles.paperBadge}>
                    <Text style={styles.paperBadgeText}>{selectedExam} {year}</Text>
                  </View>
                  <Text style={styles.paperQuestionsCount}>90 Questions • 3 Hours</Text>
                </View>
                <Text style={styles.paperDescription}>
                  Official past question paper with detailed step-by-step AI derivations, formula sheets, and cut-off analysis.
                </Text>
                <View style={styles.paperActions}>
                  <TouchableOpacity
                    style={styles.paperActionBtn}
                    onPress={() => Alert.alert('Test Session Started', `Now practicing ${selectedExam} ${year} under exam conditions.`)}
                  >
                    <Ionicons name="play" size={14} color="#ffffff" style={{ marginRight: 4 }} />
                    <Text style={styles.paperActionBtnText}>Practice Paper</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.paperOutlineBtn}
                    onPress={() => Alert.alert('Solutions Vault', `Downloading complete solution sheet for ${selectedExam} ${year}.`)}
                  >
                    <Ionicons name="download-outline" size={14} color="#38bdf8" style={{ marginRight: 4 }} />
                    <Text style={styles.paperOutlineBtnText}>Solutions PDF</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* TAB 3: FOCUS TIMER */}
      {activeTab === 'timer' && (
        <View style={styles.tabContent}>
          <View style={styles.timerContainer}>
            <View style={styles.timerModePill}>
              <Text style={styles.timerModePillText}>
                {timerMode === 'work' ? '🧠 Deep Focus Session' : '☕ Rest & Rejuvenate'}
              </Text>
            </View>

            {/* Circular Timer Clock */}
            <View style={styles.timerCircle}>
              <Text style={styles.timerDigits}>{formatTimer(timerSeconds)}</Text>
              <Text style={styles.timerSubLabel}>
                {isTimerRunning ? 'STAY CONCENTRATED' : 'PRESS START'}
              </Text>
            </View>

            {/* Controls */}
            <View style={styles.timerControls}>
              <TouchableOpacity
                style={styles.timerControlBtn}
                onPress={() => {
                  setTimerSeconds(25 * 60);
                  setIsTimerRunning(false);
                }}
              >
                <Ionicons name="refresh" size={22} color="#94a3b8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.timerMainPlayBtn}
                onPress={() => setIsTimerRunning(!isTimerRunning)}
              >
                <Ionicons
                  name={isTimerRunning ? 'pause' : 'play'}
                  size={28}
                  color="#ffffff"
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.timerControlBtn}
                onPress={() => {
                  setTimerMode(timerMode === 'work' ? 'break' : 'work');
                  setTimerSeconds(timerMode === 'work' ? 5 * 60 : 25 * 60);
                  setIsTimerRunning(false);
                }}
              >
                <Ionicons name="swap-horizontal" size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Completed Sessions */}
            <View style={styles.sessionsTracker}>
              <Text style={styles.sessionsTitle}>Today's Focus Streak</Text>
              <View style={styles.dotsRow}>
                {[1, 2, 3, 4, 5].map((dot) => (
                  <View
                    key={dot}
                    style={[
                      styles.streakDot,
                      dot <= completedSessions && styles.streakDotActive,
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.sessionsSummary}>
                {completedSessions} deep sessions completed (75 mins focus)
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* TAB 4: LEADERBOARD */}
      {activeTab === 'leaderboard' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionHeader}>National Hall of Fame</Text>
          <Text style={styles.sectionSub}>Top active scholars across India based on AI quizzes & streaks</Text>

          {/* Podium for Top 3 */}
          <View style={styles.podiumContainer}>
            {/* Rank 2 */}
            <View style={[styles.podiumCol, { height: 110 }]}>
              <Text style={styles.podiumMedal}>🥈</Text>
              <Text style={styles.podiumName}>Rohan V.</Text>
              <Text style={styles.podiumPts}>4,620</Text>
              <View style={[styles.podiumBlock, { height: 50, backgroundColor: '#334155' }]}>
                <Text style={styles.podiumRankNum}>2</Text>
              </View>
            </View>

            {/* Rank 1 */}
            <View style={[styles.podiumCol, { height: 135 }]}>
              <Text style={styles.podiumCrown}>👑</Text>
              <Text style={styles.podiumMedal}>🥇</Text>
              <Text style={styles.podiumName}>Ananya S.</Text>
              <Text style={[styles.podiumPts, { color: '#ffd700' }]}>4,850</Text>
              <View style={[styles.podiumBlock, { height: 75, backgroundColor: '#1d4ed8' }]}>
                <Text style={styles.podiumRankNum}>1</Text>
              </View>
            </View>

            {/* Rank 3 */}
            <View style={[styles.podiumCol, { height: 95 }]}>
              <Text style={styles.podiumMedal}>🥉</Text>
              <Text style={styles.podiumName}>Priya I.</Text>
              <Text style={styles.podiumPts}>4,410</Text>
              <View style={[styles.podiumBlock, { height: 38, backgroundColor: '#1e293b' }]}>
                <Text style={styles.podiumRankNum}>3</Text>
              </View>
            </View>
          </View>

          {/* Leaderboard Table List */}
          <View style={styles.leaderboardList}>
            {LEADERBOARD_USERS.map((user) => (
              <View key={user.rank} style={styles.leaderboardRow}>
                <Text style={styles.rowRank}>#{user.rank}</Text>
                <View style={styles.rowAvatar}>
                  <Text style={styles.rowAvatarText}>{user.name.charAt(0)}</Text>
                </View>
                <View style={styles.rowDetails}>
                  <Text style={styles.rowName}>{user.name}</Text>
                  <Text style={styles.rowExam}>{user.exam}</Text>
                </View>
                <View style={styles.rowStreak}>
                  <MaterialCommunityIcons name="fire" size={14} color="#f59e0b" />
                  <Text style={styles.rowStreakText}>{user.streak}d</Text>
                </View>
                <Text style={styles.rowPoints}>{user.points} pts</Text>
              </View>
            ))}
          </View>
        </View>
      )}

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
  segmentBar: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
  },
  segmentButtonActive: {
    backgroundColor: '#1d4ed8',
  },
  segmentButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
  },
  segmentButtonTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  tabContent: {
    flex: 1,
  },
  quizCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  quizProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  qCounter: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00e5ff',
  },
  scorePill: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  scorePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38bdf8',
  },
  questionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
    lineHeight: 22,
    marginBottom: 16,
  },
  optionsList: {
    gap: 10,
    marginBottom: 16,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  optionItemSelected: {
    borderColor: '#1d4ed8',
    backgroundColor: 'rgba(29, 78, 216, 0.1)',
  },
  optionItemCorrect: {
    borderColor: '#10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  optionItemWrong: {
    borderColor: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  optionLetterBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  optionLetter: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  optionText: {
    fontSize: 13,
    color: '#f8fafc',
    flex: 1,
  },
  optionTextCorrect: {
    color: '#10b981',
    fontWeight: '700',
  },
  optionTextWrong: {
    color: '#ef4444',
    fontWeight: '700',
  },
  explanationCard: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.2)',
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  explanationTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00e5ff',
    marginLeft: 6,
  },
  explanationContent: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
    marginBottom: 12,
  },
  nextButton: {
    backgroundColor: '#1d4ed8',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  nextButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  resultCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  trophyCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 6,
  },
  resultSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 20,
  },
  restartButton: {
    borderRadius: 14,
    overflow: 'hidden',
    width: '100%',
  },
  restartGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  restartButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 6,
  },
  sectionSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 16,
  },
  chipsScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  examChip: {
    backgroundColor: '#111827',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  examChipActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#1d4ed8',
  },
  examChipText: {
    fontSize: 11.5,
    color: '#94a3b8',
  },
  examChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  paperList: {
    gap: 12,
  },
  paperCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  paperHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  paperBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  paperBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38bdf8',
  },
  paperQuestionsCount: {
    fontSize: 11,
    color: '#94a3b8',
  },
  paperDescription: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 17,
    marginBottom: 12,
  },
  paperActions: {
    flexDirection: 'row',
    gap: 10,
  },
  paperActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1d4ed8',
    paddingVertical: 8,
    borderRadius: 10,
  },
  paperActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  paperOutlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    paddingVertical: 8,
    borderRadius: 10,
  },
  paperOutlineBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38bdf8',
  },
  timerContainer: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  timerModePill: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    marginBottom: 24,
  },
  timerModePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00e5ff',
  },
  timerCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 4,
    borderColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#070b14',
    marginBottom: 24,
  },
  timerDigits: {
    fontSize: 42,
    fontWeight: '900',
    fontFamily: 'monospace',
    color: '#ffffff',
    letterSpacing: 2,
  },
  timerSubLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
    marginTop: 4,
    letterSpacing: 1,
  },
  timerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 24,
  },
  timerControlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerMainPlayBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionsTracker: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    paddingTop: 16,
    width: '100%',
  },
  sessionsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#cbd5e1',
    marginBottom: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  streakDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#1e293b',
  },
  streakDotActive: {
    backgroundColor: '#f59e0b',
  },
  sessionsSummary: {
    fontSize: 11,
    color: '#94a3b8',
  },
  podiumContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 24,
    gap: 12,
  },
  podiumCol: {
    alignItems: 'center',
    width: (width - 64) / 3,
  },
  podiumCrown: {
    fontSize: 16,
    marginBottom: -4,
  },
  podiumMedal: {
    fontSize: 22,
    marginBottom: 4,
  },
  podiumName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  podiumPts: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 4,
  },
  podiumBlock: {
    width: '100%',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumRankNum: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
  },
  leaderboardList: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  rowRank: {
    fontSize: 12,
    fontWeight: '800',
    color: '#38bdf8',
    width: 32,
  },
  rowAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  rowAvatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  rowDetails: {
    flex: 1,
  },
  rowName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  rowExam: {
    fontSize: 10.5,
    color: '#94a3b8',
  },
  rowStreak: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 10,
  },
  rowStreakText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#f59e0b',
    marginLeft: 2,
  },
  rowPoints: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00e5ff',
  },
});
