import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Dimensions,
  BackHandler,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { apiClient } from '../services/apiClient';

const { width } = Dimensions.get('window');

const TARGET_EXAMS = [
  'None',
  'JEE Main',
  'JEE Advanced',
  'NEET UG',
  'UPSC CSE',
  'GATE CS',
  'GATE ME',
  'GATE EE',
  'CAT',
  'NDA',
  'CDS',
  'SSC CGL',
  'IBPS PO',
  'SBI PO',
  'RRB NTPC',
  'CLAT',
  'AFCAT',
  'State PSC',
  'CA Foundation',
  'CSIR NET',
  'UGC NET',
];

interface SessionItem {
  id: string;
  time: string;
  type: 'Work' | 'Short Break' | 'Long Break';
  subject: string;
  duration: string;
  date?: string;
}

interface WeeklyStats {
  totalMins: number;
  sessions: number;
  avgMins: number;
  bestDay: string;
  goalMins: number;
  dayDistribution: { day: string; mins: number }[];
}

interface TimerScreenProps {
  onNavigateTab?: (tabId: string) => void;
}

export default function TimerScreen({ onNavigateTab }: TimerScreenProps) {
  // Timer Mode State: work (25), short (5), long (15), custom
  const [activeMode, setActiveMode] = useState<'work' | 'short' | 'long' | 'custom'>('work');
  const [workDurationMins, setWorkDurationMins] = useState(25);
  const [shortBreakMins, setShortBreakMins] = useState(5);
  const [longBreakMins, setLongBreakMins] = useState(15);
  const [customMins, setCustomMins] = useState(30);

  // Active Countdown State
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [cycleSession, setCycleSession] = useState(1); // 1 to 4

  // Session metadata
  const [subjectTag, setSubjectTag] = useState('');
  const [targetExam, setTargetExam] = useState('None');
  const [showExamPicker, setShowExamPicker] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customInputVal, setCustomInputVal] = useState('30');

  // Stats & Sessions
  const [todaySessions, setTodaySessions] = useState<SessionItem[]>([]);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [pastSessions, setPastSessions] = useState<SessionItem[]>([
    {
      id: 'p1',
      time: '11:30 AM',
      type: 'Work',
      subject: 'Physics - Mechanics',
      duration: '25 mins',
      date: 'Yesterday',
    },
    {
      id: 'p2',
      time: '10:15 AM',
      type: 'Work',
      subject: 'Mathematics - Calculus',
      duration: '25 mins',
      date: '28 Aug 2026',
    },
  ]);

  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats>({
    totalMins: 4,
    sessions: 1,
    avgMins: 4,
    bestDay: 'Sun',
    goalMins: 350,
    dayDistribution: [
      { day: 'Fri', mins: 0 },
      { day: 'Mon', mins: 0 },
      { day: 'Sat', mins: 0 },
      { day: 'Sun', mins: 4 },
      { day: 'Thu', mins: 0 },
      { day: 'Tue', mins: 0 },
      { day: 'Wed', mins: 0 },
    ],
  });

  // Interval Ref
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Hardware Back Handler
  useEffect(() => {
    const onBackPress = () => {
      if (showExamPicker) {
        setShowExamPicker(false);
        return true;
      }
      if (showCustomModal) {
        setShowCustomModal(false);
        return true;
      }
      if (isRunning) {
        Alert.alert(
          'Timer is Running',
          'Do you want to pause your session and return to Dashboard?',
          [
            { text: 'Stay', style: 'cancel' },
            {
              text: 'Leave',
              style: 'destructive',
              onPress: () => {
                setIsRunning(false);
                if (onNavigateTab) onNavigateTab('dashboard');
              },
            },
          ]
        );
        return true;
      }
      if (onNavigateTab) {
        onNavigateTab('dashboard');
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [showExamPicker, showCustomModal, isRunning, onNavigateTab]);

  // Load timer stats from backend
  useEffect(() => {
    loadTimerStats();
  }, []);

  const loadTimerStats = async () => {
    try {
      const res = await apiClient.request('/engagement/timer/stats');
      if (res.ok) {
        const data = await res.json();
        if (data.totalMins !== undefined) {
          setWeeklyStats({
            totalMins: data.totalMins || 4,
            sessions: data.sessions || 1,
            avgMins: data.avgMins || 4,
            bestDay: data.bestDay || 'Sun',
            goalMins: data.goalMins || 350,
            dayDistribution: data.dayDistribution || weeklyStats.dayDistribution,
          });
        }
      }
    } catch (e) {
      // Keep local defaults
    }
  };

  // Timer Tick
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  const handleTimerComplete = () => {
    setIsRunning(false);
    const completedMins = Math.round(getModeDuration(activeMode) / 60);

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newSession: SessionItem = {
      id: Date.now().toString(),
      time: timeStr,
      type: activeMode === 'work' ? 'Work' : activeMode === 'short' ? 'Short Break' : 'Long Break',
      subject: subjectTag.trim() || 'General Study',
      duration: `${completedMins} mins`,
    };

    setTodaySessions((prev) => [newSession, ...prev]);

    // Update weekly stats
    setWeeklyStats((prev) => ({
      ...prev,
      totalMins: prev.totalMins + completedMins,
      sessions: prev.sessions + 1,
      avgMins: Math.round((prev.totalMins + completedMins) / (prev.sessions + 1)),
    }));

    // Post session completion to backend
    apiClient.request('/engagement/timer/complete', {
      method: 'POST',
      body: JSON.stringify({
        durationMins: completedMins,
        mode: activeMode,
        subject: subjectTag.trim(),
        exam: targetExam,
      }),
    }).catch(() => {});

    // Next cycle
    if (activeMode === 'work') {
      if (cycleSession >= 4) {
        Alert.alert('Pomodoro Cycle Completed! 🎉', 'Awesome work! You completed 4 sessions. Enjoy a 15 min Long Break.');
        switchMode('long');
        setCycleSession(1);
      } else {
        Alert.alert('Focus Session Complete! 🏆', 'Great job! Time for a 5-minute break.');
        switchMode('short');
        setCycleSession((s) => s + 1);
      }
    } else {
      Alert.alert('Break Finished! ⚡', 'Ready for the next focus sprint?');
      switchMode('work');
    }
  };

  const getModeDuration = (mode: 'work' | 'short' | 'long' | 'custom') => {
    switch (mode) {
      case 'work':
        return workDurationMins * 60;
      case 'short':
        return shortBreakMins * 60;
      case 'long':
        return longBreakMins * 60;
      case 'custom':
        return customMins * 60;
    }
  };

  const switchMode = (mode: 'work' | 'short' | 'long' | 'custom') => {
    setActiveMode(mode);
    setIsRunning(false);
    setTimeLeft(getModeDuration(mode));
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(getModeDuration(activeMode));
  };

  const applyCustomDuration = () => {
    const parsed = parseInt(customInputVal, 10);
    if (parsed > 0 && parsed <= 180) {
      setCustomMins(parsed);
      setActiveMode('custom');
      setTimeLeft(parsed * 60);
      setIsRunning(false);
      setShowCustomModal(false);
    } else {
      Alert.alert('Invalid Duration', 'Please enter a valid time between 1 and 180 minutes.');
    }
  };

  // Mode Color
  const getModeColor = () => {
    switch (activeMode) {
      case 'work':
        return '#ef4444'; // Red
      case 'short':
        return '#10b981'; // Green
      case 'long':
        return '#3b82f6'; // Blue
      case 'custom':
        return '#a855f7'; // Purple
    }
  };

  const getModeGradient = (): [string, string] => {
    switch (activeMode) {
      case 'work':
        return ['#ef4444', '#b91c1c'];
      case 'short':
        return ['#10b981', '#047857'];
      case 'long':
        return ['#3b82f6', '#1d4ed8'];
      case 'custom':
        return ['#a855f7', '#7c3aed'];
    }
  };

  const maxWeeklyBar = Math.max(...weeklyStats.dayDistribution.map((d) => d.mins), 5);

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 1. HERO HEADER */}
        <View style={styles.heroHeader}>
          <Text style={styles.heroTitle}>Focus Timer</Text>
          <Text style={styles.heroSub}>
            Pomodoro-style focus sessions with streak tracking & weekly analytics
          </Text>
        </View>

        {/* 2. MAIN TIMER CARD (ApnaCareer Dark Theme Card) */}
        <View style={styles.timerCard}>
          {/* 4 Mode Pills */}
          <View style={styles.modeRow}>
            {/* Work 25m */}
            <TouchableOpacity
              style={[
                styles.modePill,
                activeMode === 'work' && styles.modePillWorkActive,
              ]}
              onPress={() => switchMode('work')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name="fire"
                size={15}
                color={activeMode === 'work' ? '#ffffff' : '#ef4444'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.modePillText,
                  activeMode === 'work' && styles.modePillTextActive,
                ]}
              >
                Work 25m
              </Text>
            </TouchableOpacity>

            {/* Short 5m */}
            <TouchableOpacity
              style={[
                styles.modePill,
                activeMode === 'short' && styles.modePillShortActive,
              ]}
              onPress={() => switchMode('short')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="cafe-outline"
                size={14}
                color={activeMode === 'short' ? '#ffffff' : '#10b981'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.modePillText,
                  activeMode === 'short' && styles.modePillTextActive,
                ]}
              >
                Short 5m
              </Text>
            </TouchableOpacity>

            {/* Long 15m */}
            <TouchableOpacity
              style={[
                styles.modePill,
                activeMode === 'long' && styles.modePillLongActive,
              ]}
              onPress={() => switchMode('long')}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name="weather-windy"
                size={14}
                color={activeMode === 'long' ? '#ffffff' : '#60a5fa'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.modePillText,
                  activeMode === 'long' && styles.modePillTextActive,
                ]}
              >
                Long 15m
              </Text>
            </TouchableOpacity>

            {/* Custom */}
            <TouchableOpacity
              style={[
                styles.modePill,
                activeMode === 'custom' && styles.modePillCustomActive,
              ]}
              onPress={() => setShowCustomModal(true)}
              activeOpacity={0.8}
            >
              <Ionicons
                name="options-outline"
                size={14}
                color={activeMode === 'custom' ? '#ffffff' : '#c084fc'}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.modePillText,
                  activeMode === 'custom' && styles.modePillTextActive,
                ]}
              >
                Custom
              </Text>
            </TouchableOpacity>
          </View>

          {/* CIRCULAR TIMER DISPLAY (Dark glowing style) */}
          <View style={styles.clockCenterWrapper}>
            <View style={[styles.clockGlowRing, { borderColor: getModeColor() }]}>
              <View style={styles.clockInnerRing}>
                <Text style={styles.clockDigits}>{formatTime(timeLeft)}</Text>
                <View style={[styles.modeBadge, { backgroundColor: `${getModeColor()}22` }]}>
                  <Text style={[styles.clockLabel, { color: getModeColor() }]}>
                    {activeMode === 'work'
                      ? 'FOCUS'
                      : activeMode === 'short'
                      ? 'SHORT BREAK'
                      : activeMode === 'long'
                      ? 'LONG BREAK'
                      : 'CUSTOM'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* CYCLE TRACKER */}
          <View style={styles.cycleWrapper}>
            <Text style={styles.cycleText}>Session {cycleSession} of 4</Text>
            <View style={styles.cycleDotsRow}>
              {[1, 2, 3, 4].map((dot) => (
                <View
                  key={dot}
                  style={[
                    styles.cycleDot,
                    dot <= cycleSession && {
                      backgroundColor: getModeColor(),
                      borderColor: getModeColor(),
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          {/* CONTROLS (START / PAUSE / RESET) */}
          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={styles.mainControlTouch}
              onPress={toggleTimer}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={getModeGradient()}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.mainControlBtn}
              >
                <Ionicons
                  name={isRunning ? 'pause' : 'play'}
                  size={20}
                  color="#ffffff"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.mainControlBtnText}>
                  {isRunning ? 'Pause' : 'Start Focus'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.resetBtn} onPress={resetTimer} activeOpacity={0.8}>
              <Ionicons name="refresh" size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          {/* METADATA INPUTS: SUBJECT TAG & TARGET EXAM */}
          <View style={styles.metaFormWrapper}>
            {/* Subject Tag */}
            <View style={styles.inputGroup}>
              <View style={styles.inputLabelRow}>
                <Ionicons name="book-outline" size={13} color="#00e5ff" style={{ marginRight: 5 }} />
                <Text style={styles.inputLabel}>Subject Tag</Text>
              </View>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Polity, Quant, Physics"
                placeholderTextColor="#64748b"
                value={subjectTag}
                onChangeText={setSubjectTag}
              />
            </View>

            {/* Target Exam Picker */}
            <View style={styles.inputGroup}>
              <View style={styles.inputLabelRow}>
                <Ionicons name="school-outline" size={13} color="#00e5ff" style={{ marginRight: 5 }} />
                <Text style={styles.inputLabel}>Target Exam</Text>
              </View>
              <TouchableOpacity
                style={styles.pickerTrigger}
                onPress={() => setShowExamPicker(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.pickerTriggerText}>{targetExam}</Text>
                <Ionicons name="chevron-down" size={16} color="#64748b" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 3. WEEKLY STUDY MINUTES CARD */}
        <View style={styles.statsCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleWithIcon}>
              <Ionicons name="bar-chart" size={18} color="#00e5ff" style={{ marginRight: 8 }} />
              <Text style={styles.cardTitle}>Weekly Study Minutes</Text>
            </View>
            <View style={styles.badgePill}>
              <Text style={styles.badgePillText}>Last 7 days</Text>
            </View>
          </View>

          {/* 4 Metric Cards */}
          <View style={styles.metricGrid}>
            <View style={styles.metricBox}>
              <Text style={[styles.metricNumber, { color: '#f87171' }]}>
                {weeklyStats.totalMins}
              </Text>
              <Text style={styles.metricLabel}>TOTAL MINS</Text>
            </View>

            <View style={styles.metricBox}>
              <Text style={[styles.metricNumber, { color: '#fbbf24' }]}>
                {weeklyStats.sessions}
              </Text>
              <Text style={styles.metricLabel}>SESSIONS</Text>
            </View>

            <View style={styles.metricBox}>
              <Text style={[styles.metricNumber, { color: '#34d399' }]}>
                {weeklyStats.avgMins}
              </Text>
              <Text style={styles.metricLabel}>AVG MINS</Text>
            </View>

            <View style={styles.metricBox}>
              <Text style={[styles.metricNumber, { color: '#fb923c' }]}>
                {weeklyStats.bestDay}
              </Text>
              <Text style={styles.metricLabel}>BEST DAY</Text>
            </View>
          </View>

          {/* Weekly 7-day Bar Chart */}
          <View style={styles.chartContainer}>
            <View style={styles.chartYAxis}>
              <Text style={styles.chartYText}>5m</Text>
              <Text style={styles.chartYText}>0m</Text>
            </View>

            <View style={styles.chartBarsArea}>
              <View style={styles.chartHorizontalLine} />
              <View style={styles.chartBarsRow}>
                {weeklyStats.dayDistribution.map((item, idx) => {
                  const barHeightPct = Math.min(
                    100,
                    Math.max(item.mins > 0 ? 25 : 0, (item.mins / maxWeeklyBar) * 100)
                  );
                  return (
                    <View key={idx} style={styles.chartBarCol}>
                      <View style={styles.chartBarTrack}>
                        {item.mins > 0 && (
                          <View
                            style={[
                              styles.chartBarFill,
                              {
                                height: `${barHeightPct}%`,
                                backgroundColor: '#00e5ff',
                              },
                            ]}
                          />
                        )}
                      </View>
                      <Text style={styles.chartDayText}>{item.day}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Weekly Goal Progress */}
          <View style={styles.goalSection}>
            <View style={styles.goalLabelsRow}>
              <Text style={styles.goalLabel}>Weekly Goal Progress</Text>
              <Text style={styles.goalValue}>
                {weeklyStats.totalMins} / {weeklyStats.goalMins} mins this week
              </Text>
            </View>
            <View style={styles.goalTrack}>
              <View
                style={[
                  styles.goalFill,
                  {
                    width: `${Math.min(
                      100,
                      (weeklyStats.totalMins / weeklyStats.goalMins) * 100
                    )}%`,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* 4. TODAY'S SESSIONS CARD */}
        <View style={styles.statsCard}>
          <View style={styles.cardTitleWithIcon}>
            <Ionicons name="time-outline" size={18} color="#34d399" style={{ marginRight: 8 }} />
            <Text style={styles.cardTitle}>Today's Sessions</Text>
          </View>

          {/* Table Header */}
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.thCell, { flex: 1.2 }]}>Time</Text>
            <Text style={[styles.thCell, { flex: 1.3 }]}>Type</Text>
            <Text style={[styles.thCell, { flex: 2 }]}>Subject</Text>
            <Text style={[styles.thCell, { flex: 1.2, textAlign: 'right' }]}>Duration</Text>
          </View>

          {/* Table Rows or Empty State */}
          {todaySessions.length === 0 ? (
            <View style={styles.emptySessionBox}>
              <MaterialCommunityIcons name="timer-sand" size={30} color="#64748b" />
              <Text style={styles.emptySessionText}>
                No sessions logged today — start your first!
              </Text>
            </View>
          ) : (
            todaySessions.map((session) => (
              <View key={session.id} style={styles.tableRow}>
                <Text style={[styles.tdCell, { flex: 1.2 }]}>{session.time}</Text>
                <Text
                  style={[
                    styles.tdCell,
                    {
                      flex: 1.3,
                      fontWeight: '700',
                      color: session.type === 'Work' ? '#f87171' : '#34d399',
                    },
                  ]}
                >
                  {session.type}
                </Text>
                <Text style={[styles.tdCell, { flex: 2 }]} numberOfLines={1}>
                  {session.subject}
                </Text>
                <Text style={[styles.tdCell, { flex: 1.2, textAlign: 'right' }]}>
                  {session.duration}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* 5. POMODORO TIPS CARD */}
        <View style={styles.tipsCard}>
          <View style={styles.tipsHeaderRow}>
            <Ionicons name="bulb-outline" size={18} color="#f59e0b" style={{ marginRight: 6 }} />
            <Text style={styles.tipsHeaderTitle}>Pomodoro Tips</Text>
          </View>

          <View style={styles.tipsList}>
            <View style={styles.tipItem}>
              <Ionicons name="checkmark-circle" size={16} color="#10b981" style={styles.tipCheck} />
              <Text style={styles.tipText}>Work 25 min, break 5 min</Text>
            </View>

            <View style={styles.tipItem}>
              <Ionicons name="checkmark-circle" size={16} color="#10b981" style={styles.tipCheck} />
              <Text style={styles.tipText}>Every 4 sessions → Long Break</Text>
            </View>

            <View style={styles.tipItem}>
              <Ionicons name="checkmark-circle" size={16} color="#10b981" style={styles.tipCheck} />
              <Text style={styles.tipText}>Tag your subject for better insights</Text>
            </View>

            <View style={styles.tipItem}>
              <Ionicons name="checkmark-circle" size={16} color="#10b981" style={styles.tipCheck} />
              <Text style={styles.tipText}>350 mins/week = ~1 hr/day habit</Text>
            </View>
          </View>
        </View>

        {/* 6. COLLAPSIBLE 30-DAY SESSION HISTORY */}
        <TouchableOpacity
          style={styles.accordionHeader}
          onPress={() => setHistoryOpen(!historyOpen)}
          activeOpacity={0.8}
        >
          <View style={styles.accordionLeft}>
            <Ionicons name="calendar-outline" size={18} color="#00e5ff" style={{ marginRight: 8 }} />
            <Text style={styles.accordionTitle}>Session History (30 days)</Text>
          </View>
          <Ionicons
            name={historyOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color="#94a3b8"
          />
        </TouchableOpacity>

        {historyOpen && (
          <View style={styles.accordionContent}>
            {pastSessions.map((session) => (
              <View key={session.id} style={styles.historyRow}>
                <View>
                  <Text style={styles.historySubject}>{session.subject}</Text>
                  <Text style={styles.historyMeta}>
                    {session.date} • {session.time} • {session.type}
                  </Text>
                </View>
                <Text style={styles.historyDuration}>{session.duration}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>

      {/* TARGET EXAM MODAL PICKER */}
      <Modal visible={showExamPicker} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Select Target Exam</Text>
              <TouchableOpacity onPress={() => setShowExamPicker(false)}>
                <Ionicons name="close" size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 350 }}>
              {TARGET_EXAMS.map((exam) => (
                <TouchableOpacity
                  key={exam}
                  style={[
                    styles.modalListItem,
                    targetExam === exam && styles.modalListItemActive,
                  ]}
                  onPress={() => {
                    setTargetExam(exam);
                    setShowExamPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalListItemText,
                      targetExam === exam && styles.modalListItemTextActive,
                    ]}
                  >
                    {exam}
                  </Text>
                  {targetExam === exam && (
                    <Ionicons name="checkmark" size={18} color="#00e5ff" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* CUSTOM DURATION MODAL */}
      <Modal visible={showCustomModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Custom Duration (Minutes)</Text>
              <TouchableOpacity onPress={() => setShowCustomModal(false)}>
                <Ionicons name="close" size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.textInput, { marginVertical: 16 }]}
              keyboardType="number-pad"
              placeholder="e.g. 45"
              placeholderTextColor="#64748b"
              value={customInputVal}
              onChangeText={setCustomInputVal}
            />
            <TouchableOpacity
              style={styles.mainControlTouch}
              onPress={applyCustomDuration}
            >
              <LinearGradient
                colors={['#a855f7', '#7c3aed']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.mainControlBtn}
              >
                <Text style={styles.mainControlBtnText}>Set Custom Timer</Text>
              </LinearGradient>
            </TouchableOpacity>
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
  // 1. HERO HEADER
  heroHeader: {
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#00e5ff',
  },
  heroButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#f8fafc',
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#ffffff',
  },
  heroSub: {
    fontSize: 12.5,
    color: '#94a3b8',
    marginTop: 4,
    lineHeight: 18,
  },

  // 2. MAIN TIMER CARD (ApnaCareer Theme Card)
  timerCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 20,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  modePillWorkActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderColor: '#ef4444',
  },
  modePillShortActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    borderColor: '#10b981',
  },
  modePillLongActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
    borderColor: '#3b82f6',
  },
  modePillCustomActive: {
    backgroundColor: 'rgba(168, 85, 247, 0.25)',
    borderColor: '#a855f7',
  },
  modePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
  },
  modePillTextActive: {
    color: '#ffffff',
  },

  // CLOCK RING
  clockCenterWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  clockGlowRing: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 15, 30, 0.6)',
  },
  clockInnerRing: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockDigits: {
    fontSize: 44,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1,
  },
  modeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 6,
  },
  clockLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2,
  },

  // CYCLE
  cycleWrapper: {
    alignItems: 'center',
    marginVertical: 10,
  },
  cycleText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
    marginBottom: 6,
  },
  cycleDotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cycleDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },

  // CONTROLS
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    marginBottom: 18,
  },
  mainControlTouch: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  mainControlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  mainControlBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  resetBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // FORM INPUTS
  metaFormWrapper: {
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: 14,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  inputGroup: {},
  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#cbd5e1',
  },
  textInput: {
    backgroundColor: 'rgba(10, 15, 30, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#ffffff',
  },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(10, 15, 30, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pickerTriggerText: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '600',
  },

  // 3. STATS CARD
  statsCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  badgePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  badgePillText: {
    fontSize: 10.5,
    color: '#94a3b8',
    fontWeight: '600',
  },

  metricGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricBox: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderRadius: 12,
    padding: 9,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  metricNumber: {
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748b',
  },

  // BAR CHART
  chartContainer: {
    flexDirection: 'row',
    height: 85,
    marginTop: 6,
    marginBottom: 12,
  },
  chartYAxis: {
    justifyContent: 'space-between',
    paddingVertical: 4,
    paddingRight: 8,
  },
  chartYText: {
    fontSize: 9.5,
    color: '#64748b',
    fontWeight: '600',
  },
  chartBarsArea: {
    flex: 1,
    position: 'relative',
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  chartHorizontalLine: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  chartBarsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingBottom: 2,
  },
  chartBarCol: {
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  chartBarTrack: {
    width: 20,
    height: 56,
    justifyContent: 'flex-end',
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    overflow: 'hidden',
  },
  chartBarFill: {
    width: '100%',
    borderRadius: 4,
  },
  chartDayText: {
    fontSize: 9,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '600',
  },

  // GOAL
  goalSection: {
    marginTop: 4,
  },
  goalLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  goalLabel: {
    fontSize: 11,
    color: '#cbd5e1',
    fontWeight: '700',
  },
  goalValue: {
    fontSize: 11,
    color: '#00e5ff',
    fontWeight: '600',
  },
  goalTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  goalFill: {
    height: '100%',
    backgroundColor: '#00e5ff',
    borderRadius: 3,
  },

  // TODAY'S SESSIONS TABLE
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginTop: 8,
    marginBottom: 6,
  },
  thCell: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
  },
  emptySessionBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
  },
  emptySessionText: {
    fontSize: 12.5,
    color: '#64748b',
    marginTop: 8,
    fontWeight: '500',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
  },
  tdCell: {
    fontSize: 12,
    color: '#cbd5e1',
  },

  // 5. TIPS CARD
  tipsCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  tipsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  tipsHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#f59e0b',
  },
  tipsList: {
    gap: 8,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipCheck: {
    marginRight: 8,
  },
  tipText: {
    fontSize: 12.5,
    color: '#cbd5e1',
    fontWeight: '500',
  },

  // 6. ACCORDION
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    padding: 14,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  accordionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accordionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  accordionContent: {
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  historySubject: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  historyMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  historyDuration: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00e5ff',
  },

  // MODAL
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  modalListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 8,
  },
  modalListItemActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
  },
  modalListItemText: {
    fontSize: 13.5,
    color: '#cbd5e1',
  },
  modalListItemTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
});
