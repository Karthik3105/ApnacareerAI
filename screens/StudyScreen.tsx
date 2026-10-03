import React, { useState, useEffect } from 'react';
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
  BackHandler,
  Dimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRoute, useNavigation } from '@react-navigation/native';
import ScreenBackground from '../components/ScreenBackground';
import {
  quizService,
  QuizQuestion,
  QuizTakeData,
  QuizResultData,
  QuizReviewItem,
  EXAM_LIST,
  ExamInfo,
  MyQuizItem,
} from '../services/quizService';

const { width } = Dimensions.get('window');

interface StudyScreenProps {
  initialTab?: 'quiz' | 'timer' | 'pyq';
  onNavigateTab?: (tab: string) => void;
}

export default function StudyScreen({ initialTab = 'quiz', onNavigateTab }: StudyScreenProps = {}) {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const examsList = quizService.getExams();

  // Quiz Creator Form State
  const [quizTitle, setQuizTitle] = useState('');
  const [selectedExam, setSelectedExam] = useState('JEE');
  const [availableSubjects, setAvailableSubjects] = useState<string[]>(['Physics', 'Chemistry', 'Mathematics']);
  const [selectedSubject, setSelectedSubject] = useState<string>('Physics');
  const [availableChapters, setAvailableChapters] = useState<string[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<string>('');
  const [difficulty, setDifficulty] = useState<'basic' | 'moderate' | 'advanced'>('moderate');
  const [isShortAnswer, setIsShortAnswer] = useState(false);
  const [totalQuestions, setTotalQuestions] = useState(10);
  const [timeMinutes, setTimeMinutes] = useState(15);
  const [customQuestionsInput, setCustomQuestionsInput] = useState('10');
  const [customTimeInput, setCustomTimeInput] = useState('15');
  const [loadingMetadata, setLoadingMetadata] = useState(false);
  const [chapterSearch, setChapterSearch] = useState('');

  // AI Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('Consulting AI brain...');

  // Quiz Taking State
  const [isTakingQuiz, setIsTakingQuiz] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<QuizTakeData | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOmrModal, setShowOmrModal] = useState(false);

  // Result State & Review Filter State
  const [quizResult, setQuizResult] = useState<QuizResultData | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');

  // My Quizzes State
  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');
  const [myQuizzes, setMyQuizzes] = useState<MyQuizItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  useEffect(() => {
    if (activeTab === 'history') {
      setIsLoadingHistory(true);
      quizService.fetchMyQuizzes().then(data => {
        setMyQuizzes(data);
        setIsLoadingHistory(false);
      });
    }
  }, [activeTab]);

  const handleStartExistingQuiz = async (quizId: number, examType?: string, subject?: string) => {
    try {
      setIsGenerating(true);
      setGenerationStatus('Loading quiz...');
      const data = await quizService.fetchQuizQuestions(quizId, {
        subject: subject || 'General',
        chapter: 'General',
        count: 10,
        title: `Quiz ${quizId}`,
        examType: examType || 'General',
      });
      if (!data.questions || data.questions.length === 0) {
        throw new Error('AI generated 0 questions. Please try another topic.');
      }
      setActiveQuiz(data);
      setCurrentQIndex(0);
      setSelectedAnswers({});
      setMarkedForReview({});
      setSecondsLeft(data.timeLimitSeconds || 900);
      setIsTakingQuiz(true);
      setQuizResult(null);
      setReviewFilter('all');
    } catch (e: any) {
      Alert.alert('Notice', e.message || 'Unable to load quiz.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Hardware Back Button in StudyScreen
  useEffect(() => {
    const onBackPress = () => {
      // 1. Dismiss OMR modal if open
      if (showOmrModal) {
        setShowOmrModal(false);
        return true;
      }

      // 2. If currently taking a quiz, confirm before quitting
      if (isTakingQuiz) {
        Alert.alert(
          'Exit Quiz Session?',
          'Your active progress on this test will be lost. Are you sure you want to exit?',
          [
            { text: 'Continue Test', style: 'cancel' },
            {
              text: 'Exit',
              style: 'destructive',
              onPress: () => {
                setIsTakingQuiz(false);
                setActiveQuiz(null);
              },
            },
          ]
        );
        return true;
      }

      // 3. If viewing quiz results, return to quiz creator
      if (quizResult) {
        setQuizResult(null);
        return true;
      }

      return false; // let global navigation stack handle
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [isTakingQuiz, quizResult, showOmrModal]);

  // Load subjects when exam changes
  useEffect(() => {
    let isMounted = true;
    setLoadingMetadata(true);
    quizService
      .fetchSubjectsForExam(selectedExam)
      .then((subjects) => {
        if (isMounted && subjects.length > 0) {
          setAvailableSubjects(subjects);
          setSelectedSubject(subjects[0]);
        }
      })
      .finally(() => {
        if (isMounted) setLoadingMetadata(false);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedExam]);

  // Load chapters when selected subject changes
  useEffect(() => {
    let isMounted = true;
    if (selectedSubject) {
      quizService.fetchChaptersForSubject(selectedSubject, selectedExam).then((chapters) => {
        if (isMounted) {
          setAvailableChapters(chapters);
          setSelectedChapter(chapters.length > 0 ? chapters[0] : '');
        }
      });
    } else {
      setAvailableChapters([]);
      setSelectedChapter('');
    }
    return () => {
      isMounted = false;
    };
  }, [selectedSubject, selectedExam]);

  // Sync questions & time custom inputs
  const handleQuestionsChange = (valStr: string) => {
    setCustomQuestionsInput(valStr);
    const num = parseInt(valStr, 10);
    if (!isNaN(num)) {
      const clamped = Math.max(1, Math.min(50, num));
      setTotalQuestions(clamped);
    }
  };

  const adjustQuestions = (delta: number) => {
    const next = Math.max(1, Math.min(50, totalQuestions + delta));
    setTotalQuestions(next);
    setCustomQuestionsInput(String(next));
  };

  const handleTimeChange = (valStr: string) => {
    setCustomTimeInput(valStr);
    const num = parseInt(valStr, 10);
    if (!isNaN(num)) {
      const clamped = Math.max(1, Math.min(180, num));
      setTimeMinutes(clamped);
    }
  };

  const adjustTime = (delta: number) => {
    const next = Math.max(1, Math.min(180, timeMinutes + delta));
    setTimeMinutes(next);
    setCustomTimeInput(String(next));
  };

  const autoSetTime = () => {
    const calculated = Math.max(5, Math.round(totalQuestions * 1.5));
    setTimeMinutes(calculated);
    setCustomTimeInput(String(calculated));
  };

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

  // Handle route params for starting a quiz from Toast notification
  useEffect(() => {
    const startFromParams = async () => {
      if (route.params?.startQuizId && route.params?.startQuizTitle) {
        const qId = route.params.startQuizId;
        const qTitle = route.params.startQuizTitle;
        // clear params so it doesn't loop
        navigation.setParams({ startQuizId: undefined, startQuizTitle: undefined });

        try {
          setIsGenerating(true);
          setGenerationStatus('Loading your quiz...');

          const validQuestions = Math.max(1, Math.min(50, totalQuestions));
          const validTime = Math.max(1, Math.min(180, timeMinutes));

          const data = await quizService.fetchQuizQuestions(qId, {
            subject: selectedSubject || 'General',
            chapter: selectedChapter || 'Practice',
            count: validQuestions,
            title: qTitle,
            examType: selectedExam || 'JEE',
          });

          if (!data.questions || data.questions.length === 0) {
            throw new Error('Could not load quiz questions.');
          }

          setActiveQuiz(data);
          setCurrentQIndex(0);
          setSelectedAnswers({});
          setMarkedForReview({});
          setSecondsLeft(validTime * 60);
          setIsTakingQuiz(true);
          setQuizResult(null);
        } catch (e: any) {
          Alert.alert('Error', e.message || 'Failed to start the ready quiz.');
        } finally {
          setIsGenerating(false);
        }
      }
    };

    startFromParams();
  }, [route.params?.startQuizId]);

  // Action: Create and Start Quiz
  const handleStartQuiz = async () => {
    const validQuestions = Math.max(1, Math.min(50, totalQuestions));
    const validTime = Math.max(1, Math.min(180, timeMinutes));

    if (!selectedSubject) {
      Alert.alert('Missing Subject', 'Please select a subject.');
      return;
    }

    const finalTitle =
      quizTitle.trim() ||
      `${selectedExam} - ${selectedSubject} (${selectedChapter || 'Practice'})`;

    try {
      setIsGenerating(true);
      setGenerationStatus('Analyzing exam pattern...');

      const { quizId, pending } = await quizService.createQuiz(
        {
          title: finalTitle,
          examType: selectedExam,
          subjects: [selectedSubject],
          chapters: selectedChapter ? [selectedChapter] : [],
          difficulty,
          shortAnswer: isShortAnswer,
          mcq: !isShortAnswer,
          totalQuestions: validQuestions,
          timeMinutes: validTime,
        },
        (msg) => setGenerationStatus(msg)
      );

      if (pending) {
        setIsGenerating(false);
        Alert.alert(
          'Quiz Generating...',
          'Your quiz is taking a bit longer to generate. You can continue browsing, and we will notify you here when it is ready!'
        );
        return;
      }

      // Load questions
      const data = await quizService.fetchQuizQuestions(quizId, {
        subject: selectedSubject,
        chapter: selectedChapter || selectedSubject,
        count: validQuestions,
        title: finalTitle,
        examType: selectedExam,
      });

      if (!data.questions || data.questions.length === 0) {
        throw new Error('AI generated 0 questions. Please try another topic.');
      }

      setActiveQuiz(data);
      setCurrentQIndex(0);
      setSelectedAnswers({});
      setMarkedForReview({});
      setSecondsLeft(validTime * 60);
      setIsTakingQuiz(true);
      setQuizResult(null);
      setReviewFilter('all');
    } catch (e: any) {
      Alert.alert('Quiz Generation Notice', e.message || 'Unable to generate quiz at this moment. Please retry.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Action: Submit Quiz
  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    try {
      setIsSubmitting(true);
      setShowOmrModal(false);
      const timeTaken = activeQuiz.timeLimitSeconds - secondsLeft;
      await quizService.submitQuiz(activeQuiz.quizId, selectedAnswers, timeTaken, activeQuiz.questions);
      const result = await quizService.fetchQuizResult(activeQuiz.quizId, activeQuiz, selectedAnswers);
      setQuizResult(result);
      setIsTakingQuiz(false);
      setReviewFilter('all');
    } catch (e: any) {
      Alert.alert('Submission Error', e.message || 'Failed to submit quiz.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmSubmit = () => {
    if (!activeQuiz) return;
    const answeredCount = Object.keys(selectedAnswers).length;
    const unansweredCount = activeQuiz.questions.length - answeredCount;
    const reviewCount = Object.values(markedForReview).filter(Boolean).length;

    Alert.alert(
      'Submit Test & View Results?',
      `Summary:\n• Answered: ${answeredCount}\n• Unanswered: ${unansweredCount}\n• Marked for Review: ${reviewCount}\n\nAre you sure you want to finish the test?`,
      [
        { text: 'Keep Solving', style: 'cancel' },
        { text: 'Submit Now', style: 'default', onPress: handleSubmitQuiz },
      ]
    );
  };

  // Toggle Mark for Review
  const toggleMarkForReview = (qId: number) => {
    setMarkedForReview((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  // Helper formatting for timer
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const cleanPrompt = (text: string) => {
    return text.replace(/\$([^\$]+)\$/g, '$1').replace(/\\([a-zA-Z]+)/g, '$1');
  };

  const filteredChapters = availableChapters.filter((c) =>
    c.toLowerCase().includes(chapterSearch.toLowerCase())
  );

  // Filtered review items for results screen
  const filteredReviewItems = (quizResult?.reviewItems || []).filter((item) => {
    if (reviewFilter === 'correct') return item.isCorrect;
    if (reviewFilter === 'incorrect') return !item.isCorrect && !item.isUnanswered;
    if (reviewFilter === 'unanswered') return item.isUnanswered;
    return true;
  });

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ======================================================== */}
        {/* VIEW 1: QUIZ RESULT VIEW WITH ACCURACY & FULL QUESTION REVIEW */}
        {/* ======================================================== */}
        {quizResult && !isTakingQuiz && (
          <View style={styles.resultCard}>
            <LinearGradient
              colors={['rgba(16, 185, 129, 0.25)', 'rgba(15, 23, 42, 0.95)']}
              style={styles.resultHeaderGradient}
            >
              <Ionicons name="trophy" size={50} color="#f59e0b" style={{ marginBottom: 6 }} />
              <Text style={styles.resultTitle}>Test Completed! 🎉</Text>
              <Text style={styles.resultScoreBadge}>{quizResult.percentage} Accuracy</Text>
              <Text style={styles.resultScoreText}>
                Your Score: {quizResult.score} / {quizResult.total}
              </Text>
            </LinearGradient>

            {/* Score Breakdown Pills */}
            <View style={styles.resultStatsRow}>
              <View style={[styles.resultStatBox, { borderColor: 'rgba(16, 185, 129, 0.4)' }]}>
                <Text style={[styles.resultStatVal, { color: '#10b981' }]}>{quizResult.correctAnswers}</Text>
                <Text style={styles.resultStatLabel}>Correct</Text>
              </View>
              <View style={[styles.resultStatBox, { borderColor: 'rgba(239, 68, 68, 0.4)' }]}>
                <Text style={[styles.resultStatVal, { color: '#ef4444' }]}>{quizResult.incorrectAnswers}</Text>
                <Text style={styles.resultStatLabel}>Incorrect</Text>
              </View>
              <View style={[styles.resultStatBox, { borderColor: 'rgba(148, 163, 184, 0.3)' }]}>
                <Text style={[styles.resultStatVal, { color: '#94a3b8' }]}>{quizResult.unanswered}</Text>
                <Text style={styles.resultStatLabel}>Unanswered</Text>
              </View>
            </View>

            {/* Question Review Section matching website */}
            <View style={styles.reviewSection}>
              <View style={styles.reviewHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="list" size={22} color="#6366f1" style={{ marginRight: 8 }} />
                  <Text style={styles.reviewHeaderTitle}>Question Review</Text>
                </View>
              </View>

              {/* Review Filter Tabs */}
              <View style={styles.reviewFilterRow}>
                <TouchableOpacity
                  style={[styles.filterChip, reviewFilter === 'all' && styles.filterChipActive]}
                  onPress={() => setReviewFilter('all')}
                >
                  <Text style={[styles.filterChipText, reviewFilter === 'all' && styles.filterChipTextActive]}>
                    All ({quizResult.total})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, reviewFilter === 'correct' && styles.filterChipActiveCorrect]}
                  onPress={() => setReviewFilter('correct')}
                >
                  <Text style={[styles.filterChipText, reviewFilter === 'correct' && { color: '#10b981', fontWeight: '800' }]}>
                    Correct ({quizResult.correctAnswers})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, reviewFilter === 'incorrect' && styles.filterChipActiveIncorrect]}
                  onPress={() => setReviewFilter('incorrect')}
                >
                  <Text style={[styles.filterChipText, reviewFilter === 'incorrect' && { color: '#ef4444', fontWeight: '800' }]}>
                    Wrong ({quizResult.incorrectAnswers})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, reviewFilter === 'unanswered' && styles.filterChipActiveUnanswered]}
                  onPress={() => setReviewFilter('unanswered')}
                >
                  <Text style={[styles.filterChipText, reviewFilter === 'unanswered' && { color: '#94a3b8', fontWeight: '800' }]}>
                    Skipped ({quizResult.unanswered})
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Question-by-Question Detailed Cards */}
              {filteredReviewItems.map((item, idx) => {
                const letters = ['A', 'B', 'C', 'D', 'E'];
                return (
                  <View
                    key={idx}
                    style={[
                      styles.reviewItemCard,
                      item.isCorrect
                        ? styles.reviewCardCorrectBorder
                        : item.isUnanswered
                        ? styles.reviewCardUnansweredBorder
                        : styles.reviewCardWrongBorder,
                    ]}
                  >
                                        {/* Card Header matching website */}
                    <View style={styles.reviewItemTop}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={styles.reviewQCircle}>
                          <Text style={styles.reviewQCircleText}>Q{item.questionNumber}</Text>
                        </View>
                        <View style={styles.typeBadge}>
                          <Text style={styles.typeBadgeText}>
                            {item.isShortAnswer || item.options.length === 0 ? 'SHORT_ANSWER' : 'MCQ'}
                          </Text>
                        </View>
                      </View>

                      {/* Status Circle Icon */}
                      <View style={[
                        styles.statusCircleIcon,
                        item.isCorrect ? styles.statusCircleCorrect : styles.statusCircleWrong
                      ]}>
                        <Ionicons
                          name={item.isCorrect ? "checkmark" : "close"}
                          size={15}
                          color="#ffffff"
                        />
                      </View>
                    </View>

                    {/* Question Prompt */}
                    <Text style={styles.reviewPrompt}>{cleanPrompt(item.prompt)}</Text>

                    {/* Options List or Short Answer Layout */}
                    <View style={styles.reviewOptionsList}>
                      {item.isShortAnswer || item.options.length === 0 ? (
                        <View style={{ gap: 14, marginVertical: 4 }}>
                          {/* Your Answer Container */}
                          <View>
                            <Text style={styles.answerSectionLabel}>Your Answer:</Text>
                            <View style={[
                              styles.answerBox,
                              item.isCorrect ? styles.answerBoxCorrect : styles.answerBoxWrong
                            ]}>
                              <Text style={[
                                styles.answerBoxText,
                                item.isCorrect ? styles.answerBoxTextCorrect : styles.answerBoxTextWrong
                              ]}>
                                {item.userAnswer && item.userAnswer !== 'Not Answered' ? item.userAnswer : 'Unanswered'}
                              </Text>
                            </View>
                          </View>

                          {/* Correct Answer Container */}
                          <View>
                            <Text style={styles.answerSectionLabel}>Correct Answer:</Text>
                            <View style={[styles.answerBox, styles.answerBoxCorrect]}>
                              <Text style={[styles.answerBoxText, styles.answerBoxTextCorrect]}>
                                {item.correctAnswer || 'Not available'}
                              </Text>
                            </View>
                          </View>
                        </View>
                      ) : (
                      item.options.map((opt, optIdx) => {
                        const isCorrectOption = opt === item.correctAnswer;
                        const isUserSelected = opt === item.userAnswer;
                        const isUserWrongChoice = isUserSelected && !isCorrectOption;

                        let optBg = '#1e293b';
                        let optBorder = 'rgba(255, 255, 255, 0.08)';
                        let badgeText = '';
                        let badgeBg = '';

                        if (isCorrectOption) {
                          optBg = 'rgba(16, 185, 129, 0.15)';
                          optBorder = '#10b981';
                          badgeText = '✓ Correct Key';
                          badgeBg = '#10b981';
                        } else if (isUserWrongChoice) {
                          optBg = 'rgba(239, 68, 68, 0.15)';
                          optBorder = '#ef4444';
                          badgeText = '✗ Your Choice';
                          badgeBg = '#ef4444';
                        }

                        return (
                          <View
                            key={optIdx}
                            style={[
                              styles.reviewOptionItem,
                              { backgroundColor: optBg, borderColor: optBorder },
                            ]}
                          >
                            <View
                              style={[
                                styles.reviewOptionLetterBox,
                                isCorrectOption && { backgroundColor: '#10b981' },
                                isUserWrongChoice && { backgroundColor: '#ef4444' },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.reviewOptionLetterText,
                                  (isCorrectOption || isUserWrongChoice) && { color: '#ffffff' },
                                ]}
                              >
                                {letters[optIdx] || optIdx + 1}
                              </Text>
                            </View>

                            <Text
                              style={[
                                styles.reviewOptionText,
                                isCorrectOption && { color: '#ffffff', fontWeight: '700' },
                                isUserWrongChoice && { color: '#fca5a5' },
                              ]}
                            >
                              {opt}
                            </Text>

                            {badgeText !== '' && (
                              <View style={[styles.reviewOptionTag, { backgroundColor: badgeBg }]}>
                                <Text style={styles.reviewOptionTagText}>{badgeText}</Text>
                              </View>
                            )}
                          </View>
                        );
                      })
                      )}
                    </View>

                    {/* Explanation Box matching website */}
                    {item.explanation && (
                      <View style={styles.websiteExplanationCard}>
                        <View style={styles.explanationHeaderRow}>
                          <Ionicons name="bulb-outline" size={16} color="#8b5cf6" style={{ marginRight: 6 }} />
                          <Text style={styles.explanationHeaderText}>Explanation:</Text>
                        </View>
                        <Text style={styles.explanationBodyText}>{item.explanation}</Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            <TouchableOpacity style={styles.primaryBtn} onPress={() => setQuizResult(null)}>
              <Ionicons name="add-circle-outline" size={18} color="#ffffff" style={{ marginRight: 6 }} />
              <Text style={styles.primaryBtnText}>Practice Another Topic</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ======================================================== */}
        {/* VIEW 2: LIVE TEST TAKING WITH OMR SHEET & NAVIGATION */}
        {/* ======================================================== */}
        {isTakingQuiz && activeQuiz && (
          <View style={styles.takingQuizContainer}>
            {/* Top Bar: Subject, Timer, OMR Trigger */}
            <View style={styles.quizTopBar}>
              <View style={styles.timerChip}>
                <Ionicons
                  name="time-outline"
                  size={16}
                  color={secondsLeft < 120 ? '#ef4444' : '#00e5ff'}
                  style={{ marginRight: 4 }}
                />
                <Text style={[styles.timerChipText, secondsLeft < 120 && { color: '#ef4444' }]}>
                  {formatTime(secondsLeft)}
                </Text>
              </View>

              <Text style={styles.quizProgressText}>
                Q {currentQIndex + 1} of {activeQuiz.questions.length}
              </Text>

              {/* OMR Sheet Button */}
              <TouchableOpacity
                style={styles.omrTriggerBtn}
                onPress={() => setShowOmrModal(true)}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="grid" size={16} color="#00e5ff" style={{ marginRight: 4 }} />
                <Text style={styles.omrTriggerBtnText}>
                  OMR ({Object.keys(selectedAnswers).length}/{activeQuiz.questions.length})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Question Card */}
            {activeQuiz.questions[currentQIndex] && (
              <View style={styles.questionCard}>
                <View style={styles.questionMetaRow}>
                  <Text style={styles.questionNumberLabel}>
                    Question {currentQIndex + 1}
                  </Text>
                  {markedForReview[activeQuiz.questions[currentQIndex].id] && (
                    <View style={styles.markedBadge}>
                      <Ionicons name="star" size={12} color="#f59e0b" style={{ marginRight: 3 }} />
                      <Text style={styles.markedBadgeText}>Marked for Review</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.questionPrompt}>
                  {cleanPrompt(activeQuiz.questions[currentQIndex].prompt)}
                </Text>

                {/* Options List */}
                <View style={styles.optionsList}>
                  {activeQuiz.questions[currentQIndex].options.length === 0 ? (
                    <TextInput
                      style={{ backgroundColor: '#1e293b', color: '#ffffff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)', minHeight: 120, textAlignVertical: 'top', fontSize: 16 }}
                      placeholder="Type your answer here..."
                      placeholderTextColor="#64748b"
                      multiline
                      value={selectedAnswers[activeQuiz.questions[currentQIndex].id] || ''}
                      onChangeText={(text) => setSelectedAnswers((prev) => ({ ...prev, [activeQuiz.questions[currentQIndex].id]: text }))}
                    />
                  ) : (
                  activeQuiz.questions[currentQIndex].options.map((opt, optIdx) => {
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
                        activeOpacity={0.85}
                      >
                        <View style={[styles.optionLetterBox, isSelected && styles.optionLetterBoxSelected]}>
                          <Text
                            style={[
                              styles.optionLetterText,
                              isSelected && styles.optionLetterTextSelected,
                            ]}
                          >
                            {letters[optIdx] || optIdx + 1}
                          </Text>
                        </View>
                        <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                  )}
                </View>

                {/* Bottom Action Navigation Row */}
                <View style={styles.actionControlsRow}>
                  <TouchableOpacity
                    style={[styles.navBtn, currentQIndex === 0 && styles.navBtnDisabled]}
                    disabled={currentQIndex === 0}
                    onPress={() => setCurrentQIndex((i) => Math.max(0, i - 1))}
                  >
                    <Ionicons name="arrow-back" size={16} color={currentQIndex === 0 ? '#64748b' : '#ffffff'} />
                    <Text style={[styles.navBtnText, currentQIndex === 0 && { color: '#64748b' }]}>
                      Prev
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.reviewBtn,
                      markedForReview[activeQuiz.questions[currentQIndex].id] && styles.reviewBtnActive,
                    ]}
                    onPress={() => toggleMarkForReview(activeQuiz.questions[currentQIndex].id)}
                  >
                    <Ionicons
                      name={markedForReview[activeQuiz.questions[currentQIndex].id] ? 'star' : 'star-outline'}
                      size={15}
                      color="#f59e0b"
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.reviewBtnText}>
                      {markedForReview[activeQuiz.questions[currentQIndex].id] ? 'Marked' : 'Review'}
                    </Text>
                  </TouchableOpacity>

                  {currentQIndex < activeQuiz.questions.length - 1 ? (
                    <TouchableOpacity
                      style={styles.nextBtn}
                      onPress={() => setCurrentQIndex((i) => i + 1)}
                    >
                      <Text style={styles.nextBtnText}>Next</Text>
                      <Ionicons name="arrow-forward" size={16} color="#ffffff" />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={styles.submitTestBtn} onPress={confirmSubmit}>
                      <Text style={styles.submitTestBtnText}>Submit 🏁</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* Quick Horizontal OMR Mini-Strip */}
            <View style={styles.miniOmrStrip}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {activeQuiz.questions.map((q, idx) => {
                  const isCurrent = currentQIndex === idx;
                  const isAnswered = !!selectedAnswers[q.id];
                  const isMarked = !!markedForReview[q.id];

                  let bubbleBg = '#1e293b';
                  let bubbleBorder = 'rgba(255, 255, 255, 0.15)';
                  if (isCurrent) bubbleBorder = '#00e5ff';
                  if (isMarked) bubbleBg = '#d97706';
                  else if (isAnswered) bubbleBg = '#10b981';

                  return (
                    <TouchableOpacity
                      key={q.id}
                      style={[
                        styles.miniBubble,
                        { backgroundColor: bubbleBg, borderColor: bubbleBorder },
                        isCurrent && { borderWidth: 2 },
                      ]}
                      onPress={() => setCurrentQIndex(idx)}
                    >
                      <Text style={styles.miniBubbleText}>{idx + 1}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* VIEW 3: COMPREHENSIVE QUIZ CREATOR (UP TO 50 QS & ADJUSTABLE TIME) */}
        {/* ======================================================== */}
        {!isTakingQuiz && !quizResult && (
          <View style={styles.creatorContainer}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>AI Quizzes & Tests</Text>
              <Text style={styles.headerSub}>
                Practice any topic with custom question counts (up to 50), flexible timers & official OMR sheets
              </Text>
            </View>

            {/* Top Tabs */}
            <View style={{ flexDirection: 'row', backgroundColor: '#0f172a', borderRadius: 12, padding: 4, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)' }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center', backgroundColor: activeTab === 'create' ? '#1d4ed8' : 'transparent', shadowColor: activeTab === 'create' ? '#000' : 'transparent', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: activeTab === 'create' ? 2 : 0 }}
                onPress={() => setActiveTab('create')}
              >
                <Text style={{ fontWeight: '700', color: activeTab === 'create' ? '#ffffff' : '#94a3b8' }}>Generate Quiz</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center', backgroundColor: activeTab === 'history' ? '#1d4ed8' : 'transparent', shadowColor: activeTab === 'history' ? '#000' : 'transparent', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: activeTab === 'history' ? 2 : 0 }}
                onPress={() => setActiveTab('history')}
              >
                <Text style={{ fontWeight: '700', color: activeTab === 'history' ? '#ffffff' : '#94a3b8' }}>My Quizzes</Text>
              </TouchableOpacity>
            </View>

            {activeTab === 'history' && (
              <View>
                {isLoadingHistory ? (
                  <ActivityIndicator size="large" color="#00e5ff" style={{ marginTop: 40 }} />
                ) : myQuizzes.length === 0 ? (
                  <View style={{ alignItems: 'center', padding: 40 }}>
                    <Ionicons name="folder-open-outline" size={48} color="#64748b" />
                    <Text style={{ color: '#94a3b8', marginTop: 10 }}>No quizzes found.</Text>
                  </View>
                ) : (
                  myQuizzes.map((quiz) => (
                    <View key={quiz.id} style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)', elevation: 4, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Text style={{ fontSize: 18, fontWeight: '800', color: '#ffffff', flex: 1, marginRight: 10 }}>{quiz.title}</Text>
                        {quiz.examType ? <View style={{ backgroundColor: '#0f172a', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)' }}><Text style={{ fontSize: 12, fontWeight: '700', color: '#38bdf8' }}>{quiz.examType}</Text></View> : null}
                      </View>
                      
                      {quiz.subject ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                          <Ionicons name="pricetag-outline" size={14} color="#94a3b8" style={{ marginRight: 6 }} />
                          <Text style={{ fontSize: 13, color: '#cbd5e1', fontWeight: '500' }}>Subject: {quiz.subject}</Text>
                        </View>
                      ) : null}

                      <View style={{ flexDirection: 'row', marginTop: 12, backgroundColor: '#0f172a', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)', gap: 12 }}>
                        <View style={{ alignItems: 'center', flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '800', color: '#ffffff' }}>{quiz.questions || '--'}</Text>
                          <Text style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Questions</Text>
                        </View>
                        <View style={{ width: 1, backgroundColor: 'rgba(255, 255, 255, 0.1)' }} />
                        <View style={{ alignItems: 'center', flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '800', color: '#ffffff' }}>{quiz.minutes || '--'}</Text>
                          <Text style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Minutes</Text>
                        </View>
                      </View>

                      {quiz.isAttempted && (
                        <View style={{ marginTop: 16, padding: 12, backgroundColor: 'rgba(225, 29, 72, 0.15)', borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(225, 29, 72, 0.3)' }}>
                          <View>
                            <Text style={{ fontSize: 20, fontWeight: '800', color: '#f43f5e' }}>{quiz.scorePercentage || '--'}</Text>
                            <Text style={{ fontSize: 12, color: '#fda4af', fontWeight: '600' }}>{quiz.scoreText || 'Score'}</Text>
                          </View>
                          <Ionicons name="sync-circle" size={32} color="#f43f5e" />
                        </View>
                      )}
                      
                      {quiz.date ? (
                        <Text style={{ fontSize: 11, color: '#64748b', marginTop: 16, marginBottom: 8 }}>{quiz.date}</Text>
                      ) : <View style={{ marginTop: 16 }} />}

                      <TouchableOpacity
                        style={{ backgroundColor: '#2563eb', paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 4, borderWidth: 1, borderColor: '#3b82f6' }}
                        onPress={() => handleStartExistingQuiz(quiz.id, quiz.examType, quiz.subject)}
                      >
                        <Text style={{ color: '#ffffff', fontWeight: '800', fontSize: 15 }}>{quiz.isAttempted ? 'Retake' : 'Start'}</Text>
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            )}

            {activeTab === 'create' && (
              <View>
                {/* QUIZ TITLE (Website Parity: <input type="text" id="title" name="title">) */}
                <View style={styles.quizTitleSection}>
                  <View style={styles.titleLabelRow}>
                    <Text style={styles.sectionLabel}>Quiz Title</Text>
                    <View style={styles.requiredBadge}>
                      <Text style={styles.requiredBadgeText}>Required</Text>
                    </View>
                  </View>
                  <View style={styles.quizTitleBox}>
                    <Ionicons name="create-outline" size={18} color="#00e5ff" style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.quizTitleInput}
                      placeholder="e.g., JEE Main Physics Practice - Chapter 1"
                      placeholderTextColor="#64748b"
                      value={quizTitle}
                      onChangeText={setQuizTitle}
                      autoCapitalize="sentences"
                      returnKeyType="done"
                    />
                    {quizTitle.length > 0 && (
                      <TouchableOpacity onPress={() => setQuizTitle('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Ionicons name="close-circle" size={16} color="#94a3b8" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* 1. SELECT TARGET EXAM */}
                <Text style={styles.sectionLabel}>1. Select Target Exam ({examsList.length} Official Exams)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRowScroll}>
              {examsList.map((exam) => {
                const isActive = selectedExam === exam.code;
                return (
                  <TouchableOpacity
                    key={exam.code}
                    style={[styles.examPill, isActive && styles.examPillActive]}
                    onPress={() => {
                      setSelectedExam(exam.code);
                      setChapterSearch('');
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.examPillText, isActive && styles.examPillTextActive]}>
                      {exam.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* 2. SELECT SUBJECT (SINGLE RADIO SELECTION) */}
            <View style={styles.chapterHeaderRow}>
              <Text style={styles.sectionLabel}>
                2. Select Subject ({availableSubjects.length} Available)
              </Text>
            </View>
            {loadingMetadata ? (
              <ActivityIndicator size="small" color="#00e5ff" style={{ marginVertical: 10 }} />
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillRowScroll}>
                {availableSubjects.map((subject) => {
                  const isSelected = selectedSubject === subject;
                  return (
                    <TouchableOpacity
                      key={subject}
                      style={[styles.subjectPill, isSelected && styles.subjectPillActive]}
                      onPress={() => {
                        setSelectedSubject(subject);
                        setChapterSearch('');
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                        size={15}
                        color={isSelected ? '#00e5ff' : '#94a3b8'}
                        style={{ marginRight: 6 }}
                      />
                      <Text style={[styles.subjectPillText, isSelected && styles.subjectPillTextActive]}>
                        {subject}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {/* 3. SELECT CHAPTER FROM OFFICIAL SYLLABUS (SINGLE RADIO SELECTION) */}
            <View style={styles.chapterHeaderRow}>
              <Text style={styles.sectionLabel}>
                3. Choose Chapter / Topic ({availableChapters.length} Available)
              </Text>
            </View>

            {/* Chapter Search Filter */}
            <View style={styles.chapterSearchBox}>
              <Ionicons name="search" size={16} color="#64748b" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.chapterSearchInput}
                placeholder="Search chapter, unit, or topic..."
                placeholderTextColor="#64748b"
                value={chapterSearch}
                onChangeText={setChapterSearch}
              />
              {chapterSearch.length > 0 && (
                <TouchableOpacity onPress={() => setChapterSearch('')}>
                  <Ionicons name="close-circle" size={16} color="#94a3b8" />
                </TouchableOpacity>
              )}
            </View>

            {/* Chapter Selection List */}
            <View style={styles.chaptersGrid}>
              {filteredChapters.slice(0, 30).map((chap) => {
                const isSelected = selectedChapter === chap;
                return (
                  <TouchableOpacity
                    key={chap}
                    style={[styles.chapterCard, isSelected && styles.chapterCardActive]}
                    onPress={() => setSelectedChapter(chap)}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={isSelected ? '#00e5ff' : '#94a3b8'}
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      style={[styles.chapterCardText, isSelected && styles.chapterCardTextActive]}
                      numberOfLines={2}
                    >
                      {chap}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 4. CUSTOM QUESTIONS COUNT (UP TO 50) */}
            <View style={styles.configHeaderRow}>
              <Text style={styles.sectionLabel}>4. Number of Questions (1 - 50)</Text>
              <Text style={styles.highlightBadge}>{totalQuestions} Questions</Text>
            </View>

            <View style={styles.stepperContainer}>
              {/* Stepper controls */}
              <View style={styles.stepperBox}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => adjustQuestions(-5)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="remove" size={18} color="#ffffff" />
                </TouchableOpacity>

                <TextInput
                  style={styles.stepperInput}
                  keyboardType="numeric"
                  value={customQuestionsInput}
                  onChangeText={handleQuestionsChange}
                  maxLength={2}
                />

                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => adjustQuestions(5)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add" size={18} color="#ffffff" />
                </TouchableOpacity>
              </View>

              {/* Quick Preset Chips */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                {[5, 10, 15, 20, 25, 30, 50].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={[styles.quickNumPill, totalQuestions === num && styles.quickNumPillActive]}
                    onPress={() => {
                      setTotalQuestions(num);
                      setCustomQuestionsInput(String(num));
                    }}
                  >
                    <Text style={[styles.quickNumPillText, totalQuestions === num && styles.quickNumPillTextActive]}>
                      {num} Qs
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* 5. CUSTOM TIME DURATION (ADJUSTABLE IN MINS) */}
            <View style={styles.configHeaderRow}>
              <Text style={styles.sectionLabel}>5. Time Duration (Minutes)</Text>
              <TouchableOpacity style={styles.autoTimeBtn} onPress={autoSetTime}>
                <Ionicons name="flash-outline" size={12} color="#00e5ff" style={{ marginRight: 3 }} />
                <Text style={styles.autoTimeBtnText}>Auto (1.5 min/Q)</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.stepperContainer}>
              {/* Time Stepper controls */}
              <View style={styles.stepperBox}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => adjustTime(-5)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="remove" size={18} color="#ffffff" />
                </TouchableOpacity>

                <TextInput
                  style={styles.stepperInput}
                  keyboardType="numeric"
                  value={customTimeInput}
                  onChangeText={handleTimeChange}
                  maxLength={3}
                />

                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => adjustTime(5)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add" size={18} color="#ffffff" />
                </TouchableOpacity>
              </View>

              {/* Quick Time Preset Chips */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                {[5, 10, 15, 20, 30, 45, 60].map((mins) => (
                  <TouchableOpacity
                    key={mins}
                    style={[styles.quickNumPill, timeMinutes === mins && styles.quickNumPillActive]}
                    onPress={() => {
                      setTimeMinutes(mins);
                      setCustomTimeInput(String(mins));
                    }}
                  >
                    <Text style={[styles.quickNumPillText, timeMinutes === mins && styles.quickNumPillTextActive]}>
                      {mins}m
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* 6. DIFFICULTY LEVEL */}
            <Text style={styles.sectionLabel}>6. Difficulty Level</Text>
            <View style={styles.toggleRow}>
              {(['basic', 'moderate', 'advanced'] as const).map((diff) => (
                <TouchableOpacity
                  key={diff}
                  style={[styles.diffBtn, difficulty === diff && styles.diffBtnActive]}
                  onPress={() => setDifficulty(diff)}
                >
                  <Text style={[styles.diffBtnText, difficulty === diff && styles.diffBtnTextActive]}>
                    {diff.charAt(0).toUpperCase() + diff.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 7. QUESTION TYPE (MCQ VS SHORT ANSWER) */}
            <Text style={styles.sectionLabel}>7. Question Type</Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
              <TouchableOpacity
                style={[styles.diffBtn, !isShortAnswer && styles.diffBtnActive]}
                onPress={() => setIsShortAnswer(false)}
              >
                <Text style={[styles.diffBtnText, !isShortAnswer && styles.diffBtnTextActive]}>Multiple Choice (MCQ)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.diffBtn, isShortAnswer && styles.diffBtnActive]}
                onPress={() => setIsShortAnswer(true)}
              >
                <Text style={[styles.diffBtnText, isShortAnswer && styles.diffBtnTextActive]}>Short Answer</Text>
              </TouchableOpacity>
            </View>

            {/* START AI QUIZ BUTTON */}
            <TouchableOpacity
              style={styles.startQuizBtn}
              onPress={handleStartQuiz}
              disabled={isGenerating}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#1d4ed8', '#00e5ff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.startQuizGradient}
              >
                {isGenerating ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 10 }} />
                    <Text style={styles.startQuizText}>{generationStatus}</Text>
                  </View>
                ) : (
                  <>
                    <MaterialCommunityIcons name="lightning-bolt" size={20} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.startQuizText}>
                      Start AI Practice Test ({totalQuestions} Qs • {timeMinutes} Mins)
                    </Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
            </View>
          )}
        </View>
      )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ======================================================== */}
      {/* FULL-SCREEN OMR SHEET MODAL */}
      {/* ======================================================== */}
      <Modal visible={showOmrModal} animationType="slide" transparent onRequestClose={() => setShowOmrModal(false)}>
        <View style={styles.omrOverlay}>
          <View style={styles.omrModalContent}>
            {/* OMR Header */}
            <View style={styles.omrHeader}>
              <View>
                <Text style={styles.omrTitle}>OMR Question Sheet</Text>
                <Text style={styles.omrSub}>Tap any question number to switch instantly</Text>
              </View>
              <TouchableOpacity onPress={() => setShowOmrModal(false)} style={styles.omrCloseBtn}>
                <Ionicons name="close" size={22} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* OMR Status Legend */}
            <View style={styles.omrLegendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
                <Text style={styles.legendText}>Answered ({Object.keys(selectedAnswers).length})</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#94a3b8' }]} />
                <Text style={styles.legendText}>
                  Unanswered ({activeQuiz ? activeQuiz.questions.length - Object.keys(selectedAnswers).length : 0})
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
                <Text style={styles.legendText}>
                  Review ({Object.values(markedForReview).filter(Boolean).length})
                </Text>
              </View>
            </View>

            {/* OMR Bubble Grid */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.omrGridContainer}>
              {activeQuiz &&
                activeQuiz.questions.map((q, idx) => {
                  const isCurrent = currentQIndex === idx;
                  const isAnswered = !!selectedAnswers[q.id];
                  const isMarked = !!markedForReview[q.id];

                  let bubbleBg = '#1e293b';
                  let bubbleBorder = 'rgba(255, 255, 255, 0.2)';
                  if (isCurrent) bubbleBorder = '#00e5ff';
                  if (isMarked) bubbleBg = '#d97706';
                  else if (isAnswered) bubbleBg = '#10b981';

                  return (
                    <TouchableOpacity
                      key={q.id}
                      style={[
                        styles.omrGridBubble,
                        { backgroundColor: bubbleBg, borderColor: bubbleBorder },
                        isCurrent && { borderWidth: 2.5 },
                      ]}
                      onPress={() => {
                        setCurrentQIndex(idx);
                        setShowOmrModal(false);
                      }}
                    >
                      <Text style={styles.omrGridBubbleNum}>{idx + 1}</Text>
                      {isAnswered && !isMarked && (
                        <Ionicons name="checkmark" size={12} color="#ffffff" style={styles.bubbleIcon} />
                      )}
                      {isMarked && (
                        <Ionicons name="star" size={11} color="#ffffff" style={styles.bubbleIcon} />
                      )}
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>

            {/* OMR Modal Footer */}
            <View style={styles.omrFooter}>
              <TouchableOpacity style={styles.omrCancelBtn} onPress={() => setShowOmrModal(false)}>
                <Text style={styles.omrCancelBtnText}>Back to Question</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.omrSubmitBtn} onPress={confirmSubmit}>
                <Text style={styles.omrSubmitBtnText}>Submit Test 🏁</Text>
              </TouchableOpacity>
            </View>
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
  scrollContent: {
    padding: 16,
    paddingTop: 84, // Clean space for floating header buttons
    paddingBottom: 40,
  },
  creatorContainer: {
    gap: 12,
  },
  header: {
    marginBottom: 8,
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
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#38bdf8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 4,
  },
  configHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  highlightBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  autoTimeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  autoTimeBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#00e5ff',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperInput: {
    width: 44,
    textAlign: 'center',
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    paddingVertical: 4,
  },
  quickNumPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#0f172a',
    marginRight: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  quickNumPillActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    borderColor: '#00e5ff',
  },
  quickNumPillText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  quickNumPillTextActive: {
    color: '#00e5ff',
    fontWeight: '800',
  },
  pillRowScroll: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  examPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#0f172a',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  examPillActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.35)',
    borderColor: '#00e5ff',
  },
  examPillText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '700',
  },
  examPillTextActive: {
    color: '#00e5ff',
    fontWeight: '800',
  },
  subjectPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#1e293b',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  subjectPillActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#00e5ff',
  },
  subjectPillText: {
    color: '#cbd5e1',
    fontSize: 12.5,
    fontWeight: '600',
  },
  subjectPillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  quizTitleSection: {
    marginBottom: 16,
  },
  titleLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  requiredBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
  },
  requiredBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#00e5ff',
  },
  quizTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  quizTitleInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  chapterHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  chapterCountText: {
    fontSize: 11.5,
    color: '#64748b',
    fontWeight: '600',
  },
  chapterSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 8,
  },
  chapterSearchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13,
  },
  chaptersGrid: {
    gap: 6,
  },
  chapterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  chapterCardActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    borderColor: '#00e5ff',
  },
  chapterCardText: {
    flex: 1,
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  chapterCardTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  diffBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  diffBtnActive: {
    backgroundColor: '#1d4ed8',
  },
  diffBtnText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  diffBtnTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  startQuizBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 10,
  },
  startQuizGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  startQuizText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  // Taking Quiz Styles
  takingQuizContainer: {
    gap: 12,
  },
  quizTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  timerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  timerChipText: {
    color: '#00e5ff',
    fontSize: 13,
    fontWeight: '800',
  },
  quizProgressText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  omrTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00e5ff',
  },
  omrTriggerBtnText: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '700',
  },
  questionCard: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  questionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  questionNumberLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#38bdf8',
    textTransform: 'uppercase',
  },
  markedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  markedBadgeText: {
    fontSize: 10.5,
    color: '#f59e0b',
    fontWeight: '700',
  },
  questionPrompt: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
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
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  optionItemSelected: {
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    borderColor: '#00e5ff',
  },
  optionLetterBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  optionLetterBoxSelected: {
    backgroundColor: '#00e5ff',
  },
  optionLetterText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94a3b8',
  },
  optionLetterTextSelected: {
    color: '#0f172a',
  },
  optionText: {
    flex: 1,
    fontSize: 13.5,
    color: '#e2e8f0',
  },
  optionTextSelected: {
    color: '#ffffff',
    fontWeight: '700',
  },
  actionControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 8,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#1e293b',
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
    marginLeft: 4,
  },
  reviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  reviewBtnActive: {
    backgroundColor: '#f59e0b',
  },
  reviewBtnText: {
    color: '#fbbf24',
    fontSize: 12.5,
    fontWeight: '700',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#1d4ed8',
  },
  nextBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
    marginRight: 4,
  },
  submitTestBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#10b981',
  },
  submitTestBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  miniOmrStrip: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  miniBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBubbleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  // OMR Full Modal
  omrOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  omrModalContent: {
    backgroundColor: '#0b1120',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  omrHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  omrTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  omrSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  omrCloseBtn: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  omrLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 11.5,
    color: '#cbd5e1',
    fontWeight: '600',
  },
  omrGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    paddingVertical: 10,
  },
  omrGridBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  omrGridBubbleNum: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  bubbleIcon: {
    position: 'absolute',
    bottom: 3,
  },
  omrFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  omrCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#1e293b',
    alignItems: 'center',
  },
  omrCancelBtnText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '700',
  },
  omrSubmitBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#10b981',
    alignItems: 'center',
  },
  omrSubmitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  // Result View Styles
  resultCard: {
    gap: 14,
  },
  resultHeaderGradient: {
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  resultTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  resultScoreBadge: {
    fontSize: 16,
    fontWeight: '800',
    color: '#10b981',
    marginTop: 4,
  },
  resultScoreText: {
    fontSize: 14,
    color: '#cbd5e1',
    marginTop: 4,
  },
  resultStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  resultStatBox: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  resultStatVal: {
    fontSize: 22,
    fontWeight: '800',
  },
  resultStatLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
    fontWeight: '600',
  },
  reviewSection: {
    gap: 12,
    marginTop: 6,
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  reviewFilterRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  filterChipActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#00e5ff',
  },
  filterChipActiveCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10b981',
  },
  filterChipActiveIncorrect: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderColor: '#ef4444',
  },
  filterChipActiveUnanswered: {
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    borderColor: '#94a3b8',
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  reviewItemCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  reviewCardCorrectBorder: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  reviewCardWrongBorder: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  reviewCardUnansweredBorder: {
    borderColor: 'rgba(148, 163, 184, 0.25)',
  },
  reviewItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewItemQNum: {
    fontSize: 13,
    fontWeight: '800',
    color: '#38bdf8',
    textTransform: 'uppercase',
  },
  reviewBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  reviewBadgeCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  reviewBadgeWrong: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  reviewBadgeUnanswered: {
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    borderWidth: 1,
    borderColor: '#94a3b8',
  },
  reviewBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffffff',
  },
  reviewPrompt: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
    lineHeight: 21,
  },
  reviewOptionsList: {
    gap: 8,
    marginTop: 4,
  },
  reviewOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
  },
  reviewOptionLetterBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  reviewOptionLetterText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
  },
  reviewOptionText: {
    flex: 1,
    fontSize: 13,
    color: '#cbd5e1',
  },
  reviewOptionTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 6,
  },
  reviewOptionTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
  reviewExplanationBox: {
    backgroundColor: 'rgba(37, 99, 235, 0.15)',
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
  },
  reviewExplanationTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#00e5ff',
  },
  reviewExplanationText: {
    fontSize: 12.5,
    color: '#e2e8f0',
    lineHeight: 19,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1d4ed8',
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },

  reviewQCircle: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewQCircleText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  typeBadge: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
  },
  statusCircleIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCircleCorrect: {
    backgroundColor: '#10b981',
  },
  statusCircleWrong: {
    backgroundColor: '#ef4444',
  },
  answerSectionLabel: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 6,
    fontWeight: '500',
  },
  answerBox: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 10,
    justifyContent: 'center',
  },
  answerBoxWrong: {
    backgroundColor: '#ef4444',
  },
  answerBoxCorrect: {
    backgroundColor: '#10b981',
  },
  answerBoxText: {
    fontSize: 15,
    fontWeight: '700',
  },
  answerBoxTextWrong: {
    color: '#ffffff',
  },
  answerBoxTextCorrect: {
    color: '#ffffff',
  },
  websiteExplanationCard: {
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    padding: 14,
    marginTop: 14,
  },
  explanationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  explanationHeaderText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#a78bfa',
  },
  explanationBodyText: {
    fontSize: 13.5,
    color: '#e2e8f0',
    lineHeight: 22,
  },

});
