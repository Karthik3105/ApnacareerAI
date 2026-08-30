import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  SafeAreaView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import ScreenBackground from '../components/ScreenBackground';
import { quizService, QuizQuestion, QuizTakeData, QuizResultData } from '../services/quizService';

const EXAM_TYPES = [
  'JEE',
  'NEET',
  'GATE',
  'UPSC',
  'SSC CGL',
  'Banking',
  'CA Foundation',
];

interface StudyScreenProps {
  initialTab?: 'quiz' | 'timer' | 'pyq';
  onNavigateTab?: (tab: string) => void;
}

export default function StudyScreen({ initialTab = 'quiz', onNavigateTab }: StudyScreenProps = {}) {
  const [activeTab, setActiveTab] = useState<'quiz' | 'timer' | 'pyq'>(initialTab);

  // Quiz Creator Form State
  const [selectedExam, setSelectedExam] = useState('JEE');
  const [availableSubjects, setAvailableSubjects] = useState<string[]>(['Physics', 'Chemistry', 'Mathematics']);
  const [selectedSubject, setSelectedSubject] = useState('Physics');
  const [availableChapters, setAvailableChapters] = useState<string[]>([]);
  const [selectedChapter, setSelectedChapter] = useState('');
  const [difficulty, setDifficulty] = useState<'basic' | 'moderate' | 'advanced'>('moderate');
  const [totalQuestions, setTotalQuestions] = useState(10);
  const [timeMinutes, setTimeMinutes] = useState(15);
  const [loadingMetadata, setLoadingMetadata] = useState(false);

  // AI Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('Consulting AI brain...');

  // Quiz Taking State
  const [isTakingQuiz, setIsTakingQuiz] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<QuizTakeData | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Result State
  const [quizResult, setQuizResult] = useState<QuizResultData | null>(null);

  // Pomodoro Timer State
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<'work' | 'break'>('work');
  const [streakCount, setStreakCount] = useState(3);

  // Load subjects when exam changes
  useEffect(() => {
    let isMounted = true;
    setLoadingMetadata(true);
    quizService
      .fetchSubjects(selectedExam)
      .then((subjects) => {
        if (isMounted) {
          setAvailableSubjects(subjects);
          if (subjects.length > 0) {
            setSelectedSubject(subjects[0]);
          }
        }
      })
      .finally(() => {
        if (isMounted) setLoadingMetadata(false);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedExam]);

  // Load chapters when subject changes
  useEffect(() => {
    let isMounted = true;
    if (selectedSubject) {
      quizService.fetchChapters(selectedSubject, selectedExam).then((chapters) => {
        if (isMounted) {
          setAvailableChapters(chapters);
          if (chapters.length > 0) setSelectedChapter(chapters[0]);
        }
      });
    }
    return () => {
      isMounted = false;
    };
  }, [selectedSubject, selectedExam]);

  // Countdown timer for taking quiz
  useEffect(() => {
    let timer: any = null;
    if (isTakingQuiz && secondsLeft > 0) {
      timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    } else if (isTakingQuiz && secondsLeft === 0) {
      Alert.alert('Time Up! ⏰', 'The allocated time has ended. Submitting your quiz now.');
      handleSubmitQuiz();
    }
    return () => clearInterval(timer);
  }, [isTakingQuiz, secondsLeft]);

  // Pomodoro focus timer
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => setTimerSeconds((s) => s - 1), 1000);
    } else if (isTimerRunning && timerSeconds === 0) {
      setIsTimerRunning(false);
      Alert.alert(
        'Session Completed! 🔔',
        timerMode === 'work' ? 'Great focus! Take a 5 minute break.' : 'Break over! Ready for another study sprint?'
      );
      if (timerMode === 'work') {
        setTimerMode('break');
        setTimerSeconds(5 * 60);
        setStreakCount((s) => s + 1);
      } else {
        setTimerMode('work');
        setTimerSeconds(25 * 60);
      }
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerSeconds, timerMode]);

  // Action: Create and Start Quiz
  const handleStartQuiz = async () => {
    try {
      setIsGenerating(true);
      setGenerationStatus('Connecting to ApnaCareerAI Models...');

      // Rotating messages while polling
      const funMessages = [
        'Analyzing exam syllabus...',
        'Crafting unique questions with AI...',
        'Generating multiple-choice options...',
        'Validating answer keys and hints...',
        'Almost ready, setting up your test paper...',
      ];
      let msgIdx = 0;
      const msgInterval = setInterval(() => {
        msgIdx = (msgIdx + 1) % funMessages.length;
        setGenerationStatus(funMessages[msgIdx]);
      }, 2500);

      const { quizId } = await quizService.createQuiz({
        title: `${selectedExam} ${selectedSubject} Practice Quiz`,
        examType: selectedExam,
        subjects: [selectedSubject],
        chapters: selectedChapter ? [selectedChapter] : [],
        difficulty,
        totalQuestions,
        timeMinutes,
      });

      // Poll status
      await quizService.pollQuizStatus(quizId);
      clearInterval(msgInterval);

      // Load questions
      const data = await quizService.fetchQuizQuestions(quizId);
      if (!data.questions || data.questions.length === 0) {
        throw new Error('AI generated 0 questions. Please try another subject.');
      }

      setActiveQuiz(data);
      setCurrentQIndex(0);
      setSelectedAnswers({});
      setSecondsLeft(timeMinutes * 60);
      setIsTakingQuiz(true);
      setQuizResult(null);
    } catch (e: any) {
      Alert.alert('Quiz Generation Error', e.message || 'Unable to generate quiz at this moment. Please retry.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Action: Submit Quiz
  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    try {
      setIsSubmitting(true);
      const timeTaken = activeQuiz.timeLimitSeconds - secondsLeft;
      await quizService.submitQuiz(activeQuiz.quizId, selectedAnswers, timeTaken);
      const result = await quizService.fetchQuizResult(activeQuiz.quizId);
      setQuizResult(result);
      setIsTakingQuiz(false);
    } catch (e: any) {
      Alert.alert('Submission Error', e.message || 'Failed to submit quiz.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper formatting for timer
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  // Clean mathematical prompt text for display
  const cleanPrompt = (text: string) => {
    return text.replace(/\$([^\$]+)\$/g, '$1').replace(/\\([a-zA-Z]+)/g, '$1');
  };

  return (
    <ScreenBackground style={styles.container}>
      {/* Top Segmented Navigation */}
      <View style={styles.topSegment}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'quiz' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('quiz')}
        >
          <Ionicons name="sparkles" size={16} color={activeTab === 'quiz' ? '#00e5ff' : '#64748b'} />
          <Text style={[styles.segmentText, activeTab === 'quiz' && styles.segmentTextActive]}>AI Quizzes</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'timer' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('timer')}
        >
          <Ionicons name="timer" size={16} color={activeTab === 'timer' ? '#00e5ff' : '#64748b'} />
          <Text style={[styles.segmentText, activeTab === 'timer' && styles.segmentTextActive]}>Focus Timer</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'pyq' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('pyq')}
        >
          <Ionicons name="library" size={16} color={activeTab === 'pyq' ? '#00e5ff' : '#64748b'} />
          <Text style={[styles.segmentText, activeTab === 'pyq' && styles.segmentTextActive]}>PYQs</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* TAB 1: AI QUIZ GENERATOR & ENGINE */}
        {activeTab === 'quiz' && (
          <>
            {/* Quiz Result View */}
            {quizResult && !isTakingQuiz && (
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <Ionicons name="trophy" size={48} color="#f59e0b" />
                  <Text style={styles.resultTitle}>Quiz Completed!</Text>
                  <Text style={styles.resultScoreBadge}>{quizResult.percentage}</Text>
                  <Text style={styles.resultScoreText}>
                    Your Score: {quizResult.score} / {quizResult.total}
                  </Text>
                </View>

                <View style={styles.resultStatsRow}>
                  <View style={styles.resultStatBox}>
                    <Text style={[styles.resultStatVal, { color: '#16a34a' }]}>{quizResult.correctAnswers}</Text>
                    <Text style={styles.resultStatLabel}>Correct</Text>
                  </View>
                  <View style={styles.resultStatBox}>
                    <Text style={[styles.resultStatVal, { color: '#dc2626' }]}>{quizResult.incorrectAnswers}</Text>
                    <Text style={styles.resultStatLabel}>Incorrect</Text>
                  </View>
                  <View style={styles.resultStatBox}>
                    <Text style={[styles.resultStatVal, { color: '#64748b' }]}>{quizResult.unanswered}</Text>
                    <Text style={styles.resultStatLabel}>Unanswered</Text>
                  </View>
                </View>

                <TouchableOpacity style={styles.primaryBtn} onPress={() => setQuizResult(null)}>
                  <Ionicons name="add-circle-outline" size={18} color="#ffffff" />
                  <Text style={styles.primaryBtnText}>Create Another Quiz</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Live Taking Quiz Screen */}
            {isTakingQuiz && activeQuiz && (
              <View style={styles.takingQuizContainer}>
                {/* Timer and Progress bar */}
                <View style={styles.quizTopBar}>
                  <View style={styles.timerChip}>
                    <Ionicons name="time-outline" size={16} color={secondsLeft < 120 ? '#dc2626' : '#2563eb'} />
                    <Text style={[styles.timerChipText, secondsLeft < 120 && { color: '#dc2626' }]}>
                      {formatTime(secondsLeft)}
                    </Text>
                  </View>
                  <Text style={styles.quizProgressText}>
                    Question {currentQIndex + 1} of {activeQuiz.questions.length}
                  </Text>
                </View>

                {/* Question Card */}
                {activeQuiz.questions[currentQIndex] && (
                  <View style={styles.questionCard}>
                    <Text style={styles.questionPrompt}>
                      {cleanPrompt(activeQuiz.questions[currentQIndex].prompt)}
                    </Text>

                    {/* Options */}
                    <View style={styles.optionsList}>
                      {activeQuiz.questions[currentQIndex].options.map((opt, optIdx) => {
                        const qId = activeQuiz.questions[currentQIndex].id;
                        const isSelected = selectedAnswers[qId] === opt;
                        const letters = ['A', 'B', 'C', 'D', 'E'];
                        return (
                          <TouchableOpacity
                            key={optIdx}
                            style={[styles.optionItem, isSelected && styles.optionItemSelected]}
                            onPress={() => {
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [qId]: opt,
                              }));
                            }}
                          >
                            <View style={[styles.optionLetterBox, isSelected && styles.optionLetterBoxSelected]}>
                              <Text
                                style={[styles.optionLetterText, isSelected && styles.optionLetterTextSelected]}
                              >
                                {letters[optIdx] || optIdx + 1}
                              </Text>
                            </View>
                            <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                              {cleanPrompt(opt)}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Navigation and Submit Buttons */}
                <View style={styles.quizNavRow}>
                  <TouchableOpacity
                    style={[styles.secondaryBtn, currentQIndex === 0 && { opacity: 0.4 }]}
                    disabled={currentQIndex === 0}
                    onPress={() => setCurrentQIndex((i) => Math.max(0, i - 1))}
                  >
                    <Ionicons name="arrow-back" size={18} color="#2563eb" />
                    <Text style={styles.secondaryBtnText}>Previous</Text>
                  </TouchableOpacity>

                  {currentQIndex < activeQuiz.questions.length - 1 ? (
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={() => setCurrentQIndex((i) => i + 1)}
                    >
                      <Text style={styles.primaryBtnText}>Next</Text>
                      <Ionicons name="arrow-forward" size={18} color="#ffffff" />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: '#16a34a' }]}
                      onPress={handleSubmitQuiz}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Ionicons name="checkmark-done" size={18} color="#ffffff" />
                          <Text style={styles.primaryBtnText}>Submit Quiz</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* Quiz Creator Form (Default when not taking quiz) */}
            {!isTakingQuiz && !quizResult && (
              <View style={styles.creatorCard}>
                <View style={styles.cardHeader}>
                  <Ionicons name="bulb" size={24} color="#2563eb" />
                  <Text style={styles.cardTitle}>Create AI Quiz</Text>
                </View>
                <Text style={styles.cardSubtitle}>
                  Powered live by ApnaCareerAI models with zero repeated questions.
                </Text>

                {/* 1. Target Exam */}
                <Text style={styles.fieldLabel}>Target Exam</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                  {EXAM_TYPES.map((exam) => (
                    <TouchableOpacity
                      key={exam}
                      style={[styles.chip, selectedExam === exam && styles.chipActive]}
                      onPress={() => setSelectedExam(exam)}
                    >
                      <Text style={[styles.chipText, selectedExam === exam && styles.chipTextActive]}>
                        {exam}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* 2. Subject */}
                <Text style={styles.fieldLabel}>Subject</Text>
                {loadingMetadata ? (
                  <ActivityIndicator size="small" color="#2563eb" style={{ alignSelf: 'flex-start', marginVertical: 8 }} />
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                    {availableSubjects.map((subj) => (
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
                )}

                {/* 3. Difficulty */}
                <Text style={styles.fieldLabel}>Difficulty Level</Text>
                <View style={styles.difficultyRow}>
                  {(['basic', 'moderate', 'advanced'] as const).map((lvl) => (
                    <TouchableOpacity
                      key={lvl}
                      style={[styles.difficultyBtn, difficulty === lvl && styles.difficultyBtnActive]}
                      onPress={() => setDifficulty(lvl)}
                    >
                      <Text
                        style={[
                          styles.difficultyBtnText,
                          difficulty === lvl && styles.difficultyBtnTextActive,
                        ]}
                      >
                        {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* 4. Question Count & Duration */}
                <View style={styles.statsRowInputs}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.fieldLabel}>Questions (Max 50)</Text>
                    <View style={styles.numberInputBox}>
                      {[5, 10, 20, 50].map((num) => (
                        <TouchableOpacity
                          key={num}
                          style={[styles.numChip, totalQuestions === num && styles.numChipActive]}
                          onPress={() => setTotalQuestions(num)}
                        >
                          <Text
                            style={[
                              styles.numChipText,
                              totalQuestions === num && styles.numChipTextActive,
                            ]}
                          >
                            {num}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.fieldLabel}>Time (Mins)</Text>
                    <View style={styles.numberInputBox}>
                      {[5, 15, 30, 60].map((mins) => (
                        <TouchableOpacity
                          key={mins}
                          style={[styles.numChip, timeMinutes === mins && styles.numChipActive]}
                          onPress={() => setTimeMinutes(mins)}
                        >
                          <Text
                            style={[styles.numChipText, timeMinutes === mins && styles.numChipTextActive]}
                          >
                            {mins}m
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>

                {/* Generate Button */}
                <TouchableOpacity
                  style={[styles.generateBtn, isGenerating && { opacity: 0.7 }]}
                  onPress={handleStartQuiz}
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <View style={styles.generatingState}>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={styles.generatingText}>{generationStatus}</Text>
                    </View>
                  ) : (
                    <>
                      <Ionicons name="sparkles" size={20} color="#ffffff" />
                      <Text style={styles.generateBtnText}>Generate Unique Quiz with AI</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </>
        )}

        {/* TAB 2: FOCUS POMODORO TIMER */}
        {activeTab === 'timer' && (
          <View style={styles.timerCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="timer" size={24} color="#2563eb" />
              <Text style={styles.cardTitle}>Study Sprint Timer</Text>
            </View>

            <View style={styles.pomodoroCircle}>
              <Text style={styles.pomodoroDigits}>{formatTime(timerSeconds)}</Text>
              <Text style={styles.pomodoroLabel}>
                {timerMode === 'work' ? 'Deep Work Session' : 'Rest & Relax'}
              </Text>
            </View>

            <View style={styles.streakIndicator}>
              <Ionicons name="flame" size={20} color="#ea580c" />
              <Text style={styles.streakIndicatorText}>{streakCount} Study Sprints Completed Today</Text>
            </View>

            <View style={styles.timerControls}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1, marginRight: 8 }]}
                onPress={() => setIsTimerRunning(!isTimerRunning)}
              >
                <Ionicons name={isTimerRunning ? 'pause' : 'play'} size={18} color="#ffffff" />
                <Text style={styles.primaryBtnText}>{isTimerRunning ? 'Pause' : 'Start Focus'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryBtn, { paddingHorizontal: 20 }]}
                onPress={() => {
                  setIsTimerRunning(false);
                  setTimerSeconds(25 * 60);
                  setTimerMode('work');
                }}
              >
                <Ionicons name="refresh" size={18} color="#2563eb" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* TAB 3: PREVIOUS YEAR QUESTIONS */}
        {activeTab === 'pyq' && (
          <View style={styles.pyqCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="library" size={24} color="#2563eb" />
              <Text style={styles.cardTitle}>Official PYQ Repository</Text>
            </View>
            <Text style={styles.cardSubtitle}>
              Authentic past paper questions compiled across JEE, NEET, GATE, and UPSC.
            </Text>

            {['JEE Main (2020-2024)', 'NEET UG (2019-2024)', 'GATE CS (2018-2024)', 'UPSC Prelims (2015-2024)'].map(
              (examTitle, idx) => (
                <View key={idx} style={styles.pyqItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pyqTitle}>{examTitle}</Text>
                    <Text style={styles.pyqSubtitle}>Chapter-wise curated with step-by-step AI answers</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.pyqPracticeBtn}
                    onPress={() => {
                      setSelectedExam(examTitle.split(' ')[0]);
                      setActiveTab('quiz');
                    }}
                  >
                    <Text style={styles.pyqPracticeBtnText}>Practice</Text>
                  </TouchableOpacity>
                </View>
              )
            )}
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
  topSegment: {
    flexDirection: 'row',
    backgroundColor: '#0b1120',
    paddingHorizontal: 16,
    paddingVertical: 10,
    paddingTop: 64, // Leave room for floating drawer button
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
    marginLeft: 6,
  },
  segmentTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  creatorCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    marginLeft: 8,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 16,
    lineHeight: 18,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#cbd5e1',
    marginTop: 12,
    marginBottom: 8,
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
  difficultyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  difficultyBtnActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    borderColor: '#00e5ff',
  },
  difficultyBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  difficultyBtnTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  statsRowInputs: {
    flexDirection: 'row',
    marginTop: 4,
  },
  numberInputBox: {
    flexDirection: 'row',
    gap: 4,
  },
  numChip: {
    flex: 1,
    paddingVertical: 8,
    backgroundColor: '#1e293b',
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  numChipActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    borderColor: '#00e5ff',
  },
  numChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  numChipTextActive: {
    color: '#00e5ff',
  },
  generateBtn: {
    backgroundColor: '#1d4ed8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 24,
  },
  generateBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
  },
  generatingState: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  generatingText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 10,
  },
  // Taking Quiz Styles
  takingQuizContainer: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  quizTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  timerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  timerChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#00e5ff',
    marginLeft: 4,
  },
  quizProgressText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  questionCard: {
    marginBottom: 20,
  },
  questionPrompt: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    lineHeight: 24,
    marginBottom: 16,
  },
  optionsList: {
    gap: 10,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#0a0f1d',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  optionItemSelected: {
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    borderColor: '#00e5ff',
  },
  optionLetterBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionLetterBoxSelected: {
    backgroundColor: '#00e5ff',
  },
  optionLetterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  optionLetterTextSelected: {
    color: '#070b14',
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    color: '#cbd5e1',
    lineHeight: 20,
  },
  optionTextSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  quizNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
  },
  primaryBtn: {
    backgroundColor: '#1d4ed8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginHorizontal: 4,
  },
  secondaryBtn: {
    backgroundColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  secondaryBtnText: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  // Result View
  resultCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.9)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  resultHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  resultTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 8,
  },
  resultScoreBadge: {
    fontSize: 42,
    fontWeight: '900',
    color: '#00e5ff',
    marginVertical: 4,
  },
  resultScoreText: {
    fontSize: 15,
    color: '#94a3b8',
    fontWeight: '600',
  },
  resultStatsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 24,
  },
  resultStatBox: {
    alignItems: 'center',
  },
  resultStatVal: {
    fontSize: 20,
    fontWeight: '800',
  },
  resultStatLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  // Timer View
  timerCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pomodoroCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    borderWidth: 4,
    borderColor: '#00e5ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 24,
  },
  pomodoroDigits: {
    fontSize: 44,
    fontWeight: '900',
    color: '#ffffff',
  },
  pomodoroLabel: {
    fontSize: 13,
    color: '#00e5ff',
    fontWeight: '600',
    marginTop: 4,
  },
  streakIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 24,
  },
  streakIndicatorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#f59e0b',
    marginLeft: 6,
  },
  timerControls: {
    flexDirection: 'row',
    width: '100%',
  },
  // PYQ View
  pyqCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pyqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  pyqTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  pyqSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  pyqPracticeBtn: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pyqPracticeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
});
