import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Animated,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const EXAM_TYPES = [
  'JEE Main',
  'JEE Advanced',
  'NEET UG',
  'GATE CS',
  'UPSC CSE',
  'CBSE Class 12',
  'SSC CGL',
];

const SUBJECTS_MAP: { [exam: string]: string[] } = {
  'JEE Main': ['Physics', 'Chemistry', 'Mathematics'],
  'JEE Advanced': ['Physics', 'Chemistry', 'Mathematics'],
  'NEET UG': ['Physics', 'Chemistry', 'Biology (Botany)', 'Biology (Zoology)'],
  'GATE CS': ['Data Structures', 'Algorithms', 'Operating Systems', 'DBMS', 'Computer Networks'],
  'UPSC CSE': ['Indian Polity', 'Modern History', 'Geography', 'Economics', 'Environment'],
  'CBSE Class 12': ['Physics', 'Chemistry', 'Mathematics', 'Computer Science'],
  'SSC CGL': ['Quantitative Aptitude', 'Reasoning', 'General Awareness', 'English'],
};

// Comprehensive Question Bank generated to match live exam standards
const QUESTION_BANK: { [subject: string]: Array<{
  id: string;
  exam: string;
  subject: string;
  topic: string;
  difficulty: 'Basic' | 'Moderate' | 'Advanced';
  question: string;
  formula?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}> } = {
  'Physics': [
    {
      id: 'p-1',
      exam: 'JEE Main',
      subject: 'Physics',
      topic: 'Kinematics & Projectile',
      difficulty: 'Moderate',
      question: 'A projectile is launched from ground level with velocity u at angle θ. What is the maximum height attained?',
      formula: 'H_{max} = \\frac{u^2 \\sin^2 \\theta}{2g}',
      options: [
        'H = (u² · sin²θ) / (2g)',
        'H = (u² · sin 2θ) / g',
        'H = (2u · sin θ) / g',
        'H = (u² · cos²θ) / (2g)',
      ],
      correctIndex: 0,
      explanation: 'At peak trajectory, vertical velocity vy = 0. Using v² = u² - 2gH: 0 = (u sin θ)² - 2gH => H = (u² sin²θ) / (2g).',
    },
    {
      id: 'p-2',
      exam: 'JEE Main',
      subject: 'Physics',
      topic: 'Electromagnetism',
      difficulty: 'Moderate',
      question: 'A circular coil of radius R carries a current I. What is the magnetic field B at its center?',
      formula: 'B = \\frac{\\mu_0 I}{2R}',
      options: [
        'B = (μ₀ I) / (2R)',
        'B = (μ₀ I) / (4π R)',
        'B = (μ₀ I R) / 2',
        'B = (2μ₀ I) / R',
      ],
      correctIndex: 0,
      explanation: 'From the Biot-Savart law integrated over a complete loop of radius R: B = (μ₀ I) / (2R).',
    },
    {
      id: 'p-3',
      exam: 'JEE Main',
      subject: 'Physics',
      topic: 'Modern Physics',
      difficulty: 'Basic',
      question: 'In photoelectric emission, the kinetic energy of emitted photoelectrons depends directly on:',
      options: [
        'Frequency of incident radiation',
        'Intensity of incident light',
        'Velocity of source',
        'Time of exposure',
      ],
      correctIndex: 0,
      explanation: 'By Einstein\'s photoelectric equation KE_max = hν - Φ. Kinetic energy depends strictly on the frequency ν of the incident photons.',
    },
    {
      id: 'p-4',
      exam: 'JEE Advanced',
      subject: 'Physics',
      topic: 'Rotational Dynamics',
      difficulty: 'Advanced',
      question: 'A solid cylinder of mass M and radius R rolls without slipping down an incline of angle θ. Its acceleration is:',
      formula: 'a = \\frac{g \\sin \\theta}{1 + I/(MR^2)} = \\frac{2}{3} g \\sin \\theta',
      options: [
        'a = (2/3) g sin θ',
        'a = (1/2) g sin θ',
        'a = (5/7) g sin θ',
        'a = g sin θ',
      ],
      correctIndex: 0,
      explanation: 'For a solid cylinder, I = (1/2) M R². The linear acceleration for rolling without slipping is a = (g sin θ) / (1 + k²/R²) = (g sin θ) / (1 + 1/2) = (2/3) g sin θ.',
    },
  ],
  'Chemistry': [
    {
      id: 'c-1',
      exam: 'JEE Main',
      subject: 'Chemistry',
      topic: 'Chemical Kinetics',
      difficulty: 'Moderate',
      question: 'For a first-order chemical reaction, the half-life period t_{1/2} is expressed as:',
      formula: 't_{1/2} = \\frac{\\ln 2}{k} = \\frac{0.693}{k}',
      options: [
        't_{1/2} = 0.693 / k',
        't_{1/2} = k / 0.693',
        't_{1/2} = [A]_0 / (2k)',
        't_{1/2} = 1 / (k [A]_0)',
      ],
      correctIndex: 0,
      explanation: 'For a 1st order reaction, integrating -d[A]/dt = k[A] gives kt = ln([A]_0 / [A]). At t = t_{1/2}, [A] = [A]_0 / 2, so t_{1/2} = ln(2)/k ≈ 0.693/k.',
    },
    {
      id: 'c-2',
      exam: 'NEET UG',
      subject: 'Chemistry',
      topic: 'Coordination Chemistry',
      difficulty: 'Moderate',
      question: 'Which of the following complex ions is diamagnetic?',
      options: [
        '[Co(NH₃)₆]³⁺ (low spin, d⁶)',
        '[FeF₆]³⁻',
        '[NiCl₄]²⁻',
        '[Cr(H₂O)₆]³⁺',
      ],
      correctIndex: 0,
      explanation: 'Co³⁺ is a d⁶ ion. NH₃ is a strong field ligand causing complete pairing into t_{2g}⁶ e_g⁰ with 0 unpaired electrons, rendering it diamagnetic.',
    },
  ],
  'Mathematics': [
    {
      id: 'm-1',
      exam: 'JEE Main',
      subject: 'Mathematics',
      topic: 'Definite Integrals',
      difficulty: 'Moderate',
      question: 'Evaluate the definite integral: ∫ (from 0 to π/2) [ (sin x) / (sin x + cos x) ] dx',
      formula: 'I = \\int_0^{\\pi/2} \\frac{\\sin x}{\\sin x + \\cos x} dx = \\frac{\\pi}{4}',
      options: [
        'π / 4',
        'π / 2',
        'π',
        '1',
      ],
      correctIndex: 0,
      explanation: 'Using property ∫_0^a f(x)dx = ∫_0^a f(a-x)dx: 2I = ∫_0^{π/2} 1 dx = π/2 => I = π/4.',
    },
    {
      id: 'm-2',
      exam: 'JEE Advanced',
      subject: 'Mathematics',
      topic: 'Matrices & Determinants',
      difficulty: 'Advanced',
      question: 'If A is a 3x3 invertible matrix with det(A) = 4, find det(adj(A)):',
      formula: '\\det(\\text{adj}(A)) = (\\det A)^{n-1} = 4^{3-1} = 16',
      options: [
        '16',
        '64',
        '4',
        '12',
      ],
      correctIndex: 0,
      explanation: 'For an n x n matrix, det(adj(A)) = (det A)^(n - 1). Here n = 3, so det(adj(A)) = 4^(3 - 1) = 4² = 16.',
    },
  ],
  'Data Structures': [
    {
      id: 'ds-1',
      exam: 'GATE CS',
      subject: 'Data Structures',
      topic: 'Binary Search Trees',
      difficulty: 'Moderate',
      question: 'What is the worst-case time complexity to search an element in an unbalanced Binary Search Tree?',
      options: [
        'O(n)',
        'O(log n)',
        'O(n log n)',
        'O(1)',
      ],
      correctIndex: 0,
      explanation: 'In the worst case (skewed tree), a BST degrades into a linked list with depth n, resulting in O(n) search time.',
    },
    {
      id: 'ds-2',
      exam: 'GATE CS',
      subject: 'Data Structures',
      topic: 'Graph Algorithms',
      difficulty: 'Moderate',
      question: 'Dijkstra\'s single-source shortest path algorithm using a Min-Heap priority queue runs in:',
      options: [
        'O((V + E) log V)',
        'O(V²)',
        'O(V · E)',
        'O(E log E)',
      ],
      correctIndex: 0,
      explanation: 'With an adjacency list and min-heap, each vertex extraction takes O(log V) and each decrease-key takes O(log V) across E edges, giving O((V + E) log V).',
    },
  ],
};

export default function StudyScreen() {
  const [activeSubTab, setActiveSubTab] = useState<'quizzes' | 'pyq' | 'timer' | 'leaderboard'>('quizzes');

  // Quiz Engine State
  const [isTakingQuiz, setIsTakingQuiz] = useState(false);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Quiz Creation Form State (matches website /quiz/create)
  const [selectedExam, setSelectedExam] = useState('JEE Main');
  const [selectedSubject, setSelectedSubject] = useState('Physics');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'Basic' | 'Moderate' | 'Advanced'>('Moderate');
  const [questionCount, setQuestionCount] = useState(5);
  const [timeMinutes, setTimeMinutes] = useState(10);

  // Active Quiz State
  const [activeQuestions, setActiveQuestions] = useState<any[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<{ [index: number]: number }>({});
  const [markedForReview, setMarkedForReview] = useState<{ [index: number]: boolean }>({});
  const [secondsRemaining, setSecondsRemaining] = useState(600);

  // Timer State
  const [pomodoroSeconds, setPomodoroSeconds] = useState(25 * 60);
  const [isPomodoroRunning, setIsPomodoroRunning] = useState(false);
  const [pomodoroMode, setPomodoroMode] = useState<'work' | 'break'>('work');
  const [pomodoroStreak, setPomodoroStreak] = useState(4);

  // Focus Timer Interval
  useEffect(() => {
    let interval: any = null;
    if (isPomodoroRunning && pomodoroSeconds > 0) {
      interval = setInterval(() => setPomodoroSeconds((s) => s - 1), 1000);
    } else if (pomodoroSeconds === 0) {
      setIsPomodoroRunning(false);
      Alert.alert('Session Complete! 🔔', pomodoroMode === 'work' ? 'Great focus! Take a 5-minute break.' : 'Break over! Ready for next session?');
      if (pomodoroMode === 'work') {
        setPomodoroMode('break');
        setPomodoroSeconds(5 * 60);
        setPomodoroStreak((s) => s + 1);
      } else {
        setPomodoroMode('work');
        setPomodoroSeconds(25 * 60);
      }
    }
    return () => clearInterval(interval);
  }, [isPomodoroRunning, pomodoroSeconds, pomodoroMode]);

  // Quiz Countdown Interval
  useEffect(() => {
    let interval: any = null;
    if (isTakingQuiz && secondsRemaining > 0 && !isQuizCompleted) {
      interval = setInterval(() => setSecondsRemaining((s) => s - 1), 1000);
    } else if (isTakingQuiz && secondsRemaining === 0 && !isQuizCompleted) {
      Alert.alert('Time Up! ⏰', 'The allocated quiz duration has ended. Submitting your answers.');
      finishQuiz();
    }
    return () => clearInterval(interval);
  }, [isTakingQuiz, secondsRemaining, isQuizCompleted]);

  // Start a Quiz
  const startQuiz = (questions: any[], durationMins: number) => {
    setActiveQuestions(questions);
    setCurrentQIndex(0);
    setUserAnswers({});
    setMarkedForReview({});
    setSecondsRemaining(durationMins * 60);
    setIsTakingQuiz(true);
    setIsQuizCompleted(false);
    setShowCreateModal(false);
  };

  // Launch Generated Quiz
  const handleGenerateQuiz = () => {
    let pool = QUESTION_BANK[selectedSubject] || QUESTION_BANK['Physics'];
    // Filter by difficulty if available, else pick pool
    let filtered = pool.filter((q) => q.difficulty === selectedDifficulty);
    if (filtered.length === 0) filtered = pool;

    // Expand pool to match requested count
    let generated: any[] = [];
    while (generated.length < questionCount) {
      generated.push(...filtered);
    }
    generated = generated.slice(0, questionCount);

    startQuiz(generated, timeMinutes);
  };

  // Select Option
  const handleSelectOption = (optIndex: number) => {
    if (isQuizCompleted) return;
    setUserAnswers((prev) => ({ ...prev, [currentQIndex]: optIndex }));
  };

  // Toggle Review
  const toggleMarkForReview = () => {
    setMarkedForReview((prev) => ({
      ...prev,
      [currentQIndex]: !prev[currentQIndex],
    }));
  };

  // Submit Quiz
  const finishQuiz = () => {
    setIsQuizCompleted(true);
  };

  // Calculate Results
  const calculateScore = () => {
    let correct = 0;
    let attempted = 0;
    activeQuestions.forEach((q, idx) => {
      if (userAnswers[idx] !== undefined) {
        attempted++;
        if (userAnswers[idx] === q.correctIndex) {
          correct++;
        }
      }
    });
    return {
      correct,
      attempted,
      total: activeQuestions.length,
      percentage: activeQuestions.length > 0 ? Math.round((correct / activeQuestions.length) * 100) : 0,
    };
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const currentQ = activeQuestions[currentQIndex];
  const scoreResults = calculateScore();

  return (
    <View style={styles.container}>
      {/* Top Segmented Sub-Navbar */}
      <View style={styles.subNavBar}>
        <TouchableOpacity
          style={[styles.subNavItem, activeSubTab === 'quizzes' && styles.subNavItemActive]}
          onPress={() => setActiveSubTab('quizzes')}
        >
          <Ionicons
            name="school-outline"
            size={16}
            color={activeSubTab === 'quizzes' ? '#00e5ff' : '#94a3b8'}
          />
          <Text style={[styles.subNavText, activeSubTab === 'quizzes' && styles.subNavTextActive]}>
            AI Quizzes
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.subNavItem, activeSubTab === 'pyq' && styles.subNavItemActive]}
          onPress={() => setActiveSubTab('pyq')}
        >
          <Ionicons
            name="library-outline"
            size={16}
            color={activeSubTab === 'pyq' ? '#00e5ff' : '#94a3b8'}
          />
          <Text style={[styles.subNavText, activeSubTab === 'pyq' && styles.subNavTextActive]}>
            PYQ Vault
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.subNavItem, activeSubTab === 'timer' && styles.subNavItemActive]}
          onPress={() => setActiveSubTab('timer')}
        >
          <Ionicons
            name="timer-outline"
            size={16}
            color={activeSubTab === 'timer' ? '#00e5ff' : '#94a3b8'}
          />
          <Text style={[styles.subNavText, activeSubTab === 'timer' && styles.subNavTextActive]}>
            Focus Timer
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.subNavItem, activeSubTab === 'leaderboard' && styles.subNavItemActive]}
          onPress={() => setActiveSubTab('leaderboard')}
        >
          <Ionicons
            name="trophy-outline"
            size={16}
            color={activeSubTab === 'leaderboard' ? '#00e5ff' : '#94a3b8'}
          />
          <Text style={[styles.subNavText, activeSubTab === 'leaderboard' && styles.subNavTextActive]}>
            Ranks
          </Text>
        </TouchableOpacity>
      </View>

      {/* SUBTAB 1: AI QUIZZES */}
      {activeSubTab === 'quizzes' && (
        <View style={{ flex: 1 }}>
          {/* If NOT taking quiz: Show Dashboard & Create Quiz trigger */}
          {!isTakingQuiz ? (
            <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
              {/* Hero Banner with Create Quiz Button */}
              <LinearGradient colors={['#1d4ed8', '#0ea5e9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.quizHeroBanner}>
                <View style={styles.heroRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.heroTitle}>AI Exam Practice Hub</Text>
                    <Text style={styles.heroSub}>
                      Generate personalized quizzes for JEE, NEET, GATE & UPSC with instant AI evaluation.
                    </Text>
                  </View>
                  <View style={styles.heroIconCircle}>
                    <Ionicons name="sparkles" size={26} color="#ffffff" />
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.createQuizBtn}
                  activeOpacity={0.85}
                  onPress={() => setShowCreateModal(true)}
                >
                  <Ionicons name="add-circle-outline" size={20} color="#1d4ed8" style={{ marginRight: 6 }} />
                  <Text style={styles.createQuizBtnText}>Create Custom AI Quiz</Text>
                </TouchableOpacity>
              </LinearGradient>

              {/* Quick Preset Quizzes */}
              <Text style={styles.sectionTitle}>Featured Practice Sets</Text>

              <TouchableOpacity
                style={styles.presetCard}
                activeOpacity={0.8}
                onPress={() => startQuiz(QUESTION_BANK['Physics'], 10)}
              >
                <View style={styles.presetHeader}>
                  <View style={styles.examTag}>
                    <Text style={styles.examTagText}>JEE MAIN 2024</Text>
                  </View>
                  <Text style={styles.presetMeta}>4 Questions • 10 Mins</Text>
                </View>
                <Text style={styles.presetTitle}>Physics: Mechanics & Electromagnetism Mock</Text>
                <Text style={styles.presetDesc}>Kinematics, rotational dynamics, Biot-Savart & photo-electric effect.</Text>
                <View style={styles.presetActionRow}>
                  <Text style={styles.startActionText}>Start Quiz Now →</Text>
                  <View style={styles.difficultyBadge}>
                    <Text style={styles.difficultyText}>Moderate</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.presetCard}
                activeOpacity={0.8}
                onPress={() => startQuiz(QUESTION_BANK['Mathematics'], 15)}
              >
                <View style={styles.presetHeader}>
                  <View style={[styles.examTag, { backgroundColor: 'rgba(168, 85, 247, 0.18)' }]}>
                    <Text style={[styles.examTagText, { color: '#c084fc' }]}>JEE ADVANCED</Text>
                  </View>
                  <Text style={styles.presetMeta}>2 Questions • 15 Mins</Text>
                </View>
                <Text style={styles.presetTitle}>Mathematics: Definite Integrals & Matrices</Text>
                <Text style={styles.presetDesc}>High-yield calculus and linear algebra derivations.</Text>
                <View style={styles.presetActionRow}>
                  <Text style={styles.startActionText}>Start Quiz Now →</Text>
                  <View style={styles.difficultyBadge}>
                    <Text style={styles.difficultyText}>Advanced</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.presetCard}
                activeOpacity={0.8}
                onPress={() => startQuiz(QUESTION_BANK['Data Structures'], 10)}
              >
                <View style={styles.presetHeader}>
                  <View style={[styles.examTag, { backgroundColor: 'rgba(16, 185, 129, 0.18)' }]}>
                    <Text style={[styles.examTagText, { color: '#34d399' }]}>GATE CS 2024</Text>
                  </View>
                  <Text style={styles.presetMeta}>2 Questions • 10 Mins</Text>
                </View>
                <Text style={styles.presetTitle}>Computer Science: Data Structures & Algorithms</Text>
                <Text style={styles.presetDesc}>BST complexities, priority queues & shortest path theorems.</Text>
                <View style={styles.presetActionRow}>
                  <Text style={styles.startActionText}>Start Quiz Now →</Text>
                  <View style={styles.difficultyBadge}>
                    <Text style={styles.difficultyText}>Moderate</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </ScrollView>
          ) : isQuizCompleted ? (
            /* SCORECARD & DETAILED SOLUTIONS */
            <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
              <View style={styles.scorecardCard}>
                <View style={styles.trophyCircle}>
                  <Text style={{ fontSize: 36 }}>🏆</Text>
                </View>
                <Text style={styles.scorecardTitle}>Quiz Evaluation Complete!</Text>
                <Text style={styles.scorecardSub}>Your performance breakdown is ready</Text>

                <View style={styles.scoreStatsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{scoreResults.correct}</Text>
                    <Text style={styles.statLabel}>Correct</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNum, { color: '#ef4444' }]}>
                      {scoreResults.attempted - scoreResults.correct}
                    </Text>
                    <Text style={styles.statLabel}>Incorrect</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={[styles.statNum, { color: '#00e5ff' }]}>
                      {scoreResults.percentage}%
                    </Text>
                    <Text style={styles.statLabel}>Accuracy</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.retakeBtn}
                  onPress={() => setIsTakingQuiz(false)}
                >
                  <Text style={styles.retakeBtnText}>Return to Quiz Hub</Text>
                </TouchableOpacity>
              </View>

              {/* Step-by-Step Question Review */}
              <Text style={styles.sectionTitle}>Question Review & Detailed Explanations</Text>
              {activeQuestions.map((q, idx) => {
                const userAns = userAnswers[idx];
                const isCorrect = userAns === q.correctIndex;
                const isAttempted = userAns !== undefined;

                return (
                  <View key={q.id} style={styles.solutionCard}>
                    <View style={styles.solutionTopRow}>
                      <Text style={styles.solutionQNum}>Question {idx + 1}</Text>
                      <View style={[styles.statusPill, isCorrect ? styles.statusPillGreen : isAttempted ? styles.statusPillRed : styles.statusPillGray]}>
                        <Text style={styles.statusPillText}>
                          {isCorrect ? 'Correct +4' : isAttempted ? 'Incorrect -1' : 'Unattempted'}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.solutionQText}>{q.question}</Text>
                    {q.formula && (
                      <View style={styles.formulaBox}>
                        <Text style={styles.formulaText}>{q.formula}</Text>
                      </View>
                    )}

                    <View style={styles.solutionOptions}>
                      {q.options.map((opt: string, optIdx: number) => {
                        const isThisCorrect = optIdx === q.correctIndex;
                        const isUserPick = optIdx === userAns;

                        let optStyle = styles.solOptDefault;
                        if (isThisCorrect) optStyle = styles.solOptCorrect;
                        else if (isUserPick && !isThisCorrect) optStyle = styles.solOptWrong;

                        return (
                          <View key={optIdx} style={[styles.solOptBox, optStyle]}>
                            <Text style={styles.solOptLetter}>
                              {String.fromCharCode(65 + optIdx)}.
                            </Text>
                            <Text style={styles.solOptText}>{opt}</Text>
                            {isThisCorrect && <Ionicons name="checkmark-circle" size={16} color="#10b981" />}
                            {isUserPick && !isThisCorrect && <Ionicons name="close-circle" size={16} color="#ef4444" />}
                          </View>
                        );
                      })}
                    </View>

                    <View style={styles.explanationBox}>
                      <Text style={styles.explanationHeader}>AI Concept & Mathematical Explanation:</Text>
                      <Text style={styles.explanationBody}>{q.explanation}</Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            /* ACTIVE QUIZ TAKING INTERFACE (matching /quiz/<id>/take) */
            <View style={{ flex: 1 }}>
              {/* Quiz Control Bar: Timer, Question Count, Review Toggle */}
              <View style={styles.quizActiveHeader}>
                <TouchableOpacity
                  style={styles.exitQuizBtn}
                  onPress={() => {
                    Alert.alert('Exit Quiz?', 'Your current progress will be lost.', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Exit', style: 'destructive', onPress: () => setIsTakingQuiz(false) },
                    ]);
                  }}
                >
                  <Ionicons name="close" size={20} color="#94a3b8" />
                </TouchableOpacity>

                <View style={styles.timerBadge}>
                  <Ionicons name="time-outline" size={16} color="#00e5ff" style={{ marginRight: 5 }} />
                  <Text style={styles.timerText}>{formatTimer(secondsRemaining)}</Text>
                </View>

                <TouchableOpacity
                  style={[styles.reviewBtn, markedForReview[currentQIndex] && styles.reviewBtnActive]}
                  onPress={toggleMarkForReview}
                >
                  <Ionicons
                    name={markedForReview[currentQIndex] ? 'bookmark' : 'bookmark-outline'}
                    size={16}
                    color={markedForReview[currentQIndex] ? '#f59e0b' : '#94a3b8'}
                  />
                  <Text style={[styles.reviewBtnText, markedForReview[currentQIndex] && { color: '#f59e0b' }]}>
                    {markedForReview[currentQIndex] ? 'Review Marked' : 'Mark Review'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Horizontal Question Stepper / Navigator */}
              <View style={styles.stepperBar}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12 }}>
                  {activeQuestions.map((q, idx) => {
                    const isCurrent = idx === currentQIndex;
                    const isAnswered = userAnswers[idx] !== undefined;
                    const isMarked = markedForReview[idx];

                    let pillStyle = styles.stepPillDefault;
                    if (isCurrent) pillStyle = styles.stepPillActive;
                    else if (isMarked) pillStyle = styles.stepPillMarked;
                    else if (isAnswered) pillStyle = styles.stepPillAnswered;

                    return (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => setCurrentQIndex(idx)}
                        style={[styles.stepPill, pillStyle]}
                      >
                        <Text style={[styles.stepPillText, isCurrent && { color: '#ffffff', fontWeight: '800' }]}>
                          {idx + 1}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Question Card */}
              <ScrollView style={styles.quizQuestionScroll} contentContainerStyle={{ padding: 16 }}>
                <View style={styles.qMetaRow}>
                  <View style={styles.examTag}>
                    <Text style={styles.examTagText}>{currentQ.exam}</Text>
                  </View>
                  <Text style={styles.subjectMetaText}>{currentQ.subject} • {currentQ.topic}</Text>
                </View>

                <Text style={styles.qMainText}>
                  {currentQIndex + 1}. {currentQ.question}
                </Text>

                {currentQ.formula && (
                  <View style={styles.formulaMonospaceBox}>
                    <Ionicons name="code-slash" size={14} color="#00e5ff" style={{ marginRight: 6 }} />
                    <Text style={styles.formulaMonospaceText}>{currentQ.formula}</Text>
                  </View>
                )}

                {/* 4 Selectable Option Tiles */}
                <View style={styles.optionsList}>
                  {currentQ.options.map((optText: string, optIdx: number) => {
                    const isSelected = userAnswers[currentQIndex] === optIdx;

                    return (
                      <TouchableOpacity
                        key={optIdx}
                        style={[styles.optionTile, isSelected && styles.optionTileSelected]}
                        activeOpacity={0.7}
                        onPress={() => handleSelectOption(optIdx)}
                      >
                        <View style={[styles.optionIndexCircle, isSelected && styles.optionIndexCircleSelected]}>
                          <Text style={[styles.optionIndexText, isSelected && styles.optionIndexTextSelected]}>
                            {String.fromCharCode(65 + optIdx)}
                          </Text>
                        </View>
                        <Text style={[styles.optionTileText, isSelected && styles.optionTileTextSelected]}>
                          {optText}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Bottom Nav: Previous, Next, Submit */}
              <View style={styles.quizBottomBar}>
                <TouchableOpacity
                  style={[styles.navBtn, currentQIndex === 0 && styles.navBtnDisabled]}
                  disabled={currentQIndex === 0}
                  onPress={() => setCurrentQIndex((i) => i - 1)}
                >
                  <Ionicons name="arrow-back" size={16} color={currentQIndex === 0 ? '#475569' : '#ffffff'} />
                  <Text style={[styles.navBtnText, currentQIndex === 0 && { color: '#475569' }]}>Prev</Text>
                </TouchableOpacity>

                {currentQIndex < activeQuestions.length - 1 ? (
                  <TouchableOpacity
                    style={[styles.navBtn, styles.navBtnPrimary]}
                    onPress={() => setCurrentQIndex((i) => i + 1)}
                  >
                    <Text style={styles.navBtnPrimaryText}>Next Question</Text>
                    <Ionicons name="arrow-forward" size={16} color="#ffffff" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.navBtn, styles.navBtnSubmit]}
                    onPress={() => {
                      Alert.alert(
                        'Submit Quiz?',
                        `You have answered ${scoreResults.attempted} out of ${activeQuestions.length} questions.`,
                        [
                          { text: 'Review Answers', style: 'cancel' },
                          { text: 'Confirm Submit', onPress: finishQuiz },
                        ]
                      );
                    }}
                  >
                    <Text style={styles.navBtnSubmitText}>Finish & Grade</Text>
                    <Ionicons name="checkmark-done" size={16} color="#ffffff" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </View>
      )}

      {/* SUBTAB 2: PYQ VAULT (matches /pyq/) */}
      {activeSubTab === 'pyq' && (
        <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>Official Previous Year Papers</Text>
          <Text style={styles.sectionSubtitle}>Complete question sets with answer keys & video derivations</Text>

          <View style={styles.pyqList}>
            {[
              { exam: 'JEE Main', year: '2024', shift: 'Session 1 (Jan 27)', questions: 90, subject: 'Physics, Chem, Math' },
              { exam: 'JEE Main', year: '2023', shift: 'Session 2 (Apr 08)', questions: 90, subject: 'Physics, Chem, Math' },
              { exam: 'JEE Advanced', year: '2024', shift: 'Paper 1 & 2', questions: 108, subject: 'PCM Advanced' },
              { exam: 'NEET UG', year: '2024', shift: 'All India Code R1', questions: 200, subject: 'Physics, Chem, Biology' },
              { exam: 'GATE CS', year: '2024', shift: 'Forenoon Session', questions: 65, subject: 'Computer Science & IT' },
              { exam: 'UPSC CSE', year: '2023', shift: 'GS Paper 1 (Prelims)', questions: 100, subject: 'General Studies' },
            ].map((p, idx) => (
              <View key={idx} style={styles.pyqCard}>
                <View style={styles.pyqTopRow}>
                  <View style={styles.examTag}>
                    <Text style={styles.examTagText}>{p.exam} {p.year}</Text>
                  </View>
                  <Text style={styles.pyqShiftText}>{p.shift}</Text>
                </View>

                <Text style={styles.pyqSubject}>{p.subject}</Text>
                <Text style={styles.pyqMeta}>{p.questions} Questions • Official NTA/IIT Solutions</Text>

                <View style={styles.pyqActions}>
                  <TouchableOpacity
                    style={styles.pyqPracticeBtn}
                    onPress={() => {
                      const pool = QUESTION_BANK['Physics'];
                      startQuiz(pool, 15);
                      setActiveSubTab('quizzes');
                    }}
                  >
                    <Ionicons name="play" size={14} color="#ffffff" style={{ marginRight: 4 }} />
                    <Text style={styles.pyqPracticeText}>Practice Paper</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.pyqDownloadBtn}
                    onPress={() => Alert.alert('Download Started 📄', `${p.exam} ${p.year} paper downloaded with official keys.`)}
                  >
                    <Ionicons name="download-outline" size={16} color="#00e5ff" />
                    <Text style={styles.pyqDownloadText}>PDF Keys</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* SUBTAB 3: POMODORO FOCUS TIMER (matches /engagement/timer) */}
      {activeSubTab === 'timer' && (
        <ScrollView style={styles.scrollArea} contentContainerStyle={[styles.scrollContent, { alignItems: 'center' }]}>
          <Text style={styles.sectionTitle}>Deep Study Pomodoro</Text>
          <Text style={styles.sectionSubtitle}>25-minute deep focus intervals with scientific rest breaks</Text>

          {/* Mode Switcher */}
          <View style={styles.timerModeSwitch}>
            <TouchableOpacity
              style={[styles.timerModeBtn, pomodoroMode === 'work' && styles.timerModeBtnActive]}
              onPress={() => {
                setIsPomodoroRunning(false);
                setPomodoroMode('work');
                setPomodoroSeconds(25 * 60);
              }}
            >
              <Text style={[styles.timerModeText, pomodoroMode === 'work' && styles.timerModeTextActive]}>
                25m Focus
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.timerModeBtn, pomodoroMode === 'break' && styles.timerModeBtnActive]}
              onPress={() => {
                setIsPomodoroRunning(false);
                setPomodoroMode('break');
                setPomodoroSeconds(5 * 60);
              }}
            >
              <Text style={[styles.timerModeText, pomodoroMode === 'break' && styles.timerModeTextActive]}>
                5m Short Break
              </Text>
            </TouchableOpacity>
          </View>

          {/* Giant Clock Circle */}
          <View style={styles.clockCircle}>
            <Text style={styles.clockDigital}>{formatTimer(pomodoroSeconds)}</Text>
            <Text style={styles.clockStatusText}>
              {isPomodoroRunning ? (pomodoroMode === 'work' ? '🔥 Focus Zone Active' : '☕ Relaxing Break') : 'Paused'}
            </Text>
          </View>

          {/* Controls: Start / Pause / Reset */}
          <View style={styles.clockControls}>
            <TouchableOpacity
              style={styles.resetClockBtn}
              onPress={() => {
                setIsPomodoroRunning(false);
                setPomodoroSeconds(pomodoroMode === 'work' ? 25 * 60 : 5 * 60);
              }}
            >
              <Ionicons name="refresh" size={20} color="#94a3b8" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.playClockBtn}
              onPress={() => setIsPomodoroRunning(!isPomodoroRunning)}
            >
              <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.playClockGradient}>
                <Ionicons
                  name={isPomodoroRunning ? 'pause' : 'play'}
                  size={26}
                  color="#ffffff"
                />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Streak Sessions Indicator */}
          <View style={styles.streakDotsCard}>
            <Text style={styles.streakDotsLabel}>Today's Focus Cycles Completed: {pomodoroStreak}</Text>
            <View style={styles.streakDotsRow}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.streakDot,
                    i <= pomodoroStreak && styles.streakDotFilled,
                  ]}
                />
              ))}
            </View>
          </View>
        </ScrollView>
      )}

      {/* SUBTAB 4: LEADERBOARD (matches /engagement/leaderboard) */}
      {activeSubTab === 'leaderboard' && (
        <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>All-India Scholar Ranks</Text>
          <Text style={styles.sectionSubtitle}>Top performers ranked by weekly quiz accuracy & doubts solved</Text>

          {/* Podium for Top 3 */}
          <View style={styles.podiumContainer}>
            {/* Rank 2 - Silver */}
            <View style={[styles.podiumColumn, { height: 130 }]}>
              <View style={styles.podiumAvatar}>
                <Text style={{ fontSize: 20 }}>🥈</Text>
              </View>
              <Text style={styles.podiumName}>Rohan V.</Text>
              <Text style={styles.podiumPoints}>2,840 pts</Text>
              <View style={[styles.podiumBlock, { height: 60, backgroundColor: '#475569' }]}>
                <Text style={styles.podiumRankNum}>2</Text>
              </View>
            </View>

            {/* Rank 1 - Gold */}
            <View style={[styles.podiumColumn, { height: 160 }]}>
              <View style={[styles.podiumAvatar, { borderColor: '#eab308', borderWidth: 2 }]}>
                <Text style={{ fontSize: 24 }}>🥇</Text>
              </View>
              <Text style={[styles.podiumName, { color: '#facc15' }]}>Aditi S.</Text>
              <Text style={styles.podiumPoints}>3,420 pts</Text>
              <View style={[styles.podiumBlock, { height: 90, backgroundColor: '#ca8a04' }]}>
                <Text style={styles.podiumRankNum}>1</Text>
              </View>
            </View>

            {/* Rank 3 - Bronze */}
            <View style={[styles.podiumColumn, { height: 115 }]}>
              <View style={styles.podiumAvatar}>
                <Text style={{ fontSize: 20 }}>🥉</Text>
              </View>
              <Text style={styles.podiumName}>Varun K.</Text>
              <Text style={styles.podiumPoints}>2,610 pts</Text>
              <View style={[styles.podiumBlock, { height: 45, backgroundColor: '#92400e' }]}>
                <Text style={styles.podiumRankNum}>3</Text>
              </View>
            </View>
          </View>

          {/* User Rankings Table */}
          <View style={styles.ranksList}>
            {[
              { rank: 4, name: 'Priya Sharma', exam: 'JEE Main', score: '2,480 pts', streak: '12d 🔥' },
              { rank: 5, name: 'Ananya Verma', exam: 'NEET UG', score: '2,350 pts', streak: '9d 🔥' },
              { rank: 6, name: 'Karthik (You)', exam: 'JEE Adv', score: '2,190 pts', streak: '5d 🔥', isUser: true },
              { rank: 7, name: 'Devendra P.', exam: 'GATE CS', score: '2,040 pts', streak: '7d 🔥' },
            ].map((u) => (
              <View key={u.rank} style={[styles.rankRow, u.isUser && styles.rankRowUser]}>
                <Text style={styles.rankColNum}>#{u.rank}</Text>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.rankColName, u.isUser && { color: '#00e5ff' }]}>{u.name}</Text>
                  <Text style={styles.rankColExam}>{u.exam} • {u.streak}</Text>
                </View>
                <Text style={styles.rankColScore}>{u.score}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* CREATE QUIZ MODAL (matches /quiz/create) */}
      <Modal
        visible={showCreateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Configure AI Quiz</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Exam Picker */}
              <Text style={styles.modalFieldLabel}>Target Examination</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                {EXAM_TYPES.map((exam) => (
                  <TouchableOpacity
                    key={exam}
                    style={[styles.chipItem, selectedExam === exam && styles.chipItemActive]}
                    onPress={() => {
                      setSelectedExam(exam);
                      const subList = SUBJECTS_MAP[exam] || ['Physics'];
                      setSelectedSubject(subList[0]);
                    }}
                  >
                    <Text style={[styles.chipText, selectedExam === exam && styles.chipTextActive]}>
                      {exam}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Subject Picker */}
              <Text style={styles.modalFieldLabel}>Subject</Text>
              <View style={styles.chipsWrap}>
                {(SUBJECTS_MAP[selectedExam] || ['Physics']).map((sub) => (
                  <TouchableOpacity
                    key={sub}
                    style={[styles.chipItem, selectedSubject === sub && styles.chipItemActive]}
                    onPress={() => setSelectedSubject(sub)}
                  >
                    <Text style={[styles.chipText, selectedSubject === sub && styles.chipTextActive]}>
                      {sub}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Difficulty */}
              <Text style={styles.modalFieldLabel}>Difficulty Level</Text>
              <View style={styles.rowSelector}>
                {(['Basic', 'Moderate', 'Advanced'] as const).map((diff) => (
                  <TouchableOpacity
                    key={diff}
                    style={[styles.diffBtn, selectedDifficulty === diff && styles.diffBtnActive]}
                    onPress={() => setSelectedDifficulty(diff)}
                  >
                    <Text style={[styles.diffBtnText, selectedDifficulty === diff && styles.diffBtnTextActive]}>
                      {diff}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Question Count & Time */}
              <View style={styles.rowTwoCols}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.modalFieldLabel}>Question Count</Text>
                  <View style={styles.stepperInput}>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => setQuestionCount((c) => Math.max(2, c - 2))}
                    >
                      <Ionicons name="remove" size={16} color="#ffffff" />
                    </TouchableOpacity>
                    <Text style={styles.stepperValue}>{questionCount} Qs</Text>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => setQuestionCount((c) => Math.min(20, c + 2))}
                    >
                      <Ionicons name="add" size={16} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.modalFieldLabel}>Duration (Mins)</Text>
                  <View style={styles.stepperInput}>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => setTimeMinutes((m) => Math.max(5, m - 5))}
                    >
                      <Ionicons name="remove" size={16} color="#ffffff" />
                    </TouchableOpacity>
                    <Text style={styles.stepperValue}>{timeMinutes} min</Text>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => setTimeMinutes((m) => Math.min(60, m + 5))}
                    >
                      <Ionicons name="add" size={16} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Generate Trigger */}
              <TouchableOpacity
                style={styles.generateModalBtn}
                onPress={handleGenerateQuiz}
              >
                <LinearGradient colors={['#1d4ed8', '#00e5ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.generateGradient}>
                  <Ionicons name="sparkles" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={styles.generateBtnText}>Start {selectedExam} Quiz ({questionCount} Qs)</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  subNavBar: {
    flexDirection: 'row',
    backgroundColor: '#0b1120',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  subNavItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 8,
    gap: 4,
  },
  subNavItemActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
  },
  subNavText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94a3b8',
  },
  subNavTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  quizHeroBanner: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  heroTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#ffffff',
  },
  heroSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
    lineHeight: 16,
  },
  heroIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  createQuizBtn: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
  },
  createQuizBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1d4ed8',
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 14,
  },
  presetCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 12,
  },
  presetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  examTag: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  examTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#00e5ff',
  },
  presetMeta: {
    fontSize: 11.5,
    color: '#94a3b8',
  },
  presetTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 4,
  },
  presetDesc: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 16,
    marginBottom: 10,
  },
  presetActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 8,
  },
  startActionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#38bdf8',
  },
  difficultyBadge: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  difficultyText: {
    fontSize: 10.5,
    color: '#94a3b8',
  },
  // Active Quiz View
  quizActiveHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: '#0b1120',
  },
  exitQuizBtn: {
    padding: 6,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#00e5ff',
  },
  reviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  reviewBtnActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  reviewBtnText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  stepperBar: {
    backgroundColor: '#111827',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  stepPill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  stepPillDefault: {
    backgroundColor: '#1e293b',
  },
  stepPillActive: {
    backgroundColor: '#1d4ed8',
    borderWidth: 2,
    borderColor: '#00e5ff',
  },
  stepPillAnswered: {
    backgroundColor: '#059669',
  },
  stepPillMarked: {
    backgroundColor: '#d97706',
  },
  stepPillText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '700',
  },
  quizQuestionScroll: {
    flex: 1,
  },
  qMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  subjectMetaText: {
    fontSize: 11.5,
    color: '#94a3b8',
  },
  qMainText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
    lineHeight: 22,
    marginBottom: 12,
  },
  formulaMonospaceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0b1120',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
    marginBottom: 14,
  },
  formulaMonospaceText: {
    fontSize: 13,
    color: '#00e5ff',
    fontFamily: 'monospace',
  },
  optionsList: {
    gap: 10,
    marginTop: 6,
  },
  optionTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  optionTileSelected: {
    backgroundColor: 'rgba(29, 78, 216, 0.25)',
    borderColor: '#38bdf8',
  },
  optionIndexCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  optionIndexCircleSelected: {
    backgroundColor: '#1d4ed8',
  },
  optionIndexText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  optionIndexTextSelected: {
    color: '#ffffff',
  },
  optionTileText: {
    flex: 1,
    fontSize: 13,
    color: '#cbd5e1',
  },
  optionTileTextSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  quizBottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#0b1120',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '600',
  },
  navBtnPrimary: {
    backgroundColor: '#1d4ed8',
  },
  navBtnPrimaryText: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '700',
  },
  navBtnSubmit: {
    backgroundColor: '#059669',
  },
  navBtnSubmitText: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '700',
  },
  // Scorecard
  scorecardCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 20,
  },
  trophyCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(234, 179, 8, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  scorecardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  scorecardSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  scoreStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginVertical: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  statBox: {
    alignItems: 'center',
  },
  statNum: {
    fontSize: 22,
    fontWeight: '800',
    color: '#10b981',
  },
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  retakeBtn: {
    backgroundColor: '#1d4ed8',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  retakeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  // Solutions review
  solutionCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 14,
  },
  solutionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  solutionQNum: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f8fafc',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
  },
  statusPillRed: {
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
  },
  statusPillGray: {
    backgroundColor: '#334155',
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#f8fafc',
  },
  solutionQText: {
    fontSize: 13.5,
    color: '#f8fafc',
    lineHeight: 19,
    marginBottom: 8,
  },
  formulaBox: {
    backgroundColor: '#0b1120',
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
  },
  formulaText: {
    fontSize: 12,
    color: '#00e5ff',
    fontFamily: 'monospace',
  },
  solutionOptions: {
    gap: 6,
    marginBottom: 12,
  },
  solOptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  solOptDefault: {
    borderColor: 'transparent',
  },
  solOptCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10b981',
  },
  solOptWrong: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#ef4444',
  },
  solOptLetter: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    marginRight: 6,
  },
  solOptText: {
    flex: 1,
    fontSize: 12,
    color: '#f8fafc',
  },
  explanationBox: {
    backgroundColor: '#0b1120',
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#38bdf8',
  },
  explanationHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38bdf8',
    marginBottom: 4,
  },
  explanationBody: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 17,
  },
  // PYQ Cards
  pyqList: {
    gap: 12,
  },
  pyqCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pyqTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  pyqShiftText: {
    fontSize: 11.5,
    color: '#94a3b8',
  },
  pyqSubject: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 2,
  },
  pyqMeta: {
    fontSize: 11.5,
    color: '#cbd5e1',
    marginBottom: 12,
  },
  pyqActions: {
    flexDirection: 'row',
    gap: 10,
  },
  pyqPracticeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1d4ed8',
    paddingVertical: 9,
    borderRadius: 10,
  },
  pyqPracticeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  pyqDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 4,
  },
  pyqDownloadText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#00e5ff',
  },
  // Focus Timer
  timerModeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  timerModeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  timerModeBtnActive: {
    backgroundColor: '#1d4ed8',
  },
  timerModeText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  timerModeTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  clockCircle: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 4,
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  clockDigital: {
    fontSize: 48,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 2,
  },
  clockStatusText: {
    fontSize: 12,
    color: '#38bdf8',
    marginTop: 4,
  },
  clockControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 28,
  },
  resetClockBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playClockBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
  },
  playClockGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakDotsCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    width: '100%',
  },
  streakDotsLabel: {
    fontSize: 12.5,
    color: '#cbd5e1',
    marginBottom: 10,
  },
  streakDotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  streakDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#1e293b',
  },
  streakDotFilled: {
    backgroundColor: '#00e5ff',
  },
  // Leaderboard
  podiumContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 24,
    gap: 12,
  },
  podiumColumn: {
    alignItems: 'center',
    width: 85,
  },
  podiumAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  podiumName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f8fafc',
  },
  podiumPoints: {
    fontSize: 10.5,
    color: '#94a3b8',
    marginBottom: 6,
  },
  podiumBlock: {
    width: '100%',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumRankNum: {
    fontSize: 20,
    fontWeight: '900',
    color: '#ffffff',
  },
  ranksList: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  rankRowUser: {
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
  },
  rankColNum: {
    fontSize: 13,
    fontWeight: '800',
    color: '#94a3b8',
    width: 32,
  },
  rankColName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f8fafc',
  },
  rankColExam: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  rankColScore: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#00e5ff',
  },
  // Modal Sheet
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#ffffff',
  },
  modalFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 8,
    marginTop: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chipItem: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    marginRight: 6,
  },
  chipItemActive: {
    backgroundColor: '#1d4ed8',
  },
  chipText: {
    fontSize: 11.5,
    color: '#cbd5e1',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  rowSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  diffBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#1e293b',
    alignItems: 'center',
  },
  diffBtnActive: {
    backgroundColor: '#1d4ed8',
  },
  diffBtnText: {
    fontSize: 12,
    color: '#cbd5e1',
    fontWeight: '600',
  },
  diffBtnTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  rowTwoCols: {
    flexDirection: 'row',
    marginBottom: 18,
  },
  stepperInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 4,
  },
  stepperBtn: {
    padding: 8,
  },
  stepperValue: {
    flex: 1,
    textAlign: 'center',
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12.5,
  },
  generateModalBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 10,
    marginBottom: 16,
  },
  generateGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  generateBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },
});
