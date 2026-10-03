import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  Switch,
  BackHandler,
  Share,
  Linking,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import {
  roomsService,
  RoomHeartbeatState,
  RoomChatMessage,
  RecentRoom,
  RoomSummaryData,
  BattleQuestion,
  BattleLeaderboardEntry,
  BattleScoresResponse,
  SyllabusExam,
} from '../services/roomsService';
import { apiClient } from '../services/apiClient';

interface RoomsScreenProps {
  onNavigateTab?: (tabId: string) => void;
}

export default function RoomsScreen({ onNavigateTab }: RoomsScreenProps = {}) {
  // Navigation inside Rooms: 'lobby' or 'room'
  const [currentView, setCurrentView] = useState<'lobby' | 'room'>('lobby');
  const [activeRoomCode, setActiveRoomCode] = useState<string>('426DAY');
  const [roomName, setRoomName] = useState('JEE Physics Champions');
  // Room Role: true if room host, false if joined using host code (Website Parity #hostControls)
  const [isHost, setIsHost] = useState(true);

  // Lobby States
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [createModalVisible, setCreateModalVisible] = useState(false);

  // Live Recent Rooms States (Website Parity)
  const [recentRooms, setRecentRooms] = useState<RecentRoom[]>([]);
  const [loadingRecentRooms, setLoadingRecentRooms] = useState(true);

  // Session Summary States (Website Parity)
  const [summaryModalVisible, setSummaryModalVisible] = useState(false);
  const [currentSummary, setCurrentSummary] = useState<RoomSummaryData | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [endingSession, setEndingSession] = useState(false);

  // Quiz Battle Config States (Website Parity)
  const [battleConfigVisible, setBattleConfigVisible] = useState(false);
  const [battleTab, setBattleTab] = useState<'syllabus' | 'custom'>('syllabus');
  const [syllabusData, setSyllabusData] = useState<SyllabusExam[]>([]);
  const [selectedExam, setSelectedExam] = useState('JEE (Main/Advanced)');
  const [selectedSubject, setSelectedSubject] = useState('Physics');
  const [selectedChapter, setSelectedChapter] = useState('');
  const [customExam, setCustomExam] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [customChapter, setCustomChapter] = useState('');
  const [startingBattle, setStartingBattle] = useState(false);
  const [examModalVisible, setExamModalVisible] = useState(false);
  const [subjectModalVisible, setSubjectModalVisible] = useState(false);
  const [chapterModalVisible, setChapterModalVisible] = useState(false);
  const [examSearchText, setExamSearchText] = useState('');
  const [subjectSearchText, setSubjectSearchText] = useState('');

  // Active Quiz Battle States (Website Parity)
  const [activeBattleVisible, setActiveBattleVisible] = useState(false);
  const [battlePhase, setBattlePhase] = useState<'question' | 'waiting' | 'results'>('question');
  const [battleId, setBattleId] = useState<string | null>(null);
  const [battleQuestions, setBattleQuestions] = useState<BattleQuestion[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [questionTimer, setQuestionTimer] = useState(30);
  const [battleScores, setBattleScores] = useState<BattleScoresResponse | null>(null);
  const [loadingBattleScores, setLoadingBattleScores] = useState(false);

  // Handle hardware back inside RoomsScreen
  useEffect(() => {
    const onBackPress = () => {
      // 0. If picker modals are visible, dismiss them
      if (chapterModalVisible) {
        setChapterModalVisible(false);
        return true;
      }
      if (subjectModalVisible) {
        setSubjectModalVisible(false);
        return true;
      }
      if (examModalVisible) {
        setExamModalVisible(false);
        return true;
      }
      // 1. If active battle modal is visible, confirm or close
      if (activeBattleVisible) {
        if (battlePhase === 'results') {
          setActiveBattleVisible(false);
          return true;
        }
        Alert.alert('Leave Battle?', 'Are you sure you want to exit the quiz battle?', [
          { text: 'Stay', style: 'cancel' },
          { text: 'Exit', style: 'destructive', onPress: () => setActiveBattleVisible(false) },
        ]);
        return true;
      }
      // 2. If battle config modal is visible, dismiss it
      if (battleConfigVisible) {
        setBattleConfigVisible(false);
        return true;
      }
      // 3. If summary modal is visible, dismiss it
      if (summaryModalVisible) {
        setSummaryModalVisible(false);
        return true;
      }
      // 4. If create modal is visible, dismiss it
      if (createModalVisible) {
        setCreateModalVisible(false);
        return true;
      }
      // 5. If in active room view, return to lobby
      if (currentView === 'room') {
        setCurrentView('lobby');
        return true;
      }
      return false; // let global navigation handler go back
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [
    chapterModalVisible,
    subjectModalVisible,
    examModalVisible,
    activeBattleVisible,
    battlePhase,
    battleConfigVisible,
    summaryModalVisible,
    createModalVisible,
    currentView,
  ]);
  const [newRoomName, setNewRoomName] = useState('');
  const [newSubjectTag, setNewSubjectTag] = useState('');
  const [newDurationMins, setNewDurationMins] = useState('25');
  const [isPrivate, setIsPrivate] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);

  // Active Room States
  const [roomState, setRoomState] = useState<RoomHeartbeatState>({
    member_count: 1,
    members: [{ username: 'You', is_host: true, is_active: true }],
    status: 'waiting',
    timer_mins: 25,
    start_ts: null,
    chat_locked: false,
    active_battle: null,
  });

  // Focus Timer States
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Chat States
  const [messages, setMessages] = useState<RoomChatMessage[]>([
    { username: 'System', content: 'Welcome! Keep chat friendly and on-topic.', sent_at: new Date().toISOString(), is_system: true },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Helper to format ISO timestamp into HH:MM (e.g. 04:39)
  const formatMessageTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) {
      return '';
    }
  };

  const handleJoinActiveBattle = (battleData: any) => {
    if (!battleData || !battleData.battle_id) return;
    setBattleConfigVisible(false);
    setBattleId(String(battleData.battle_id));
    setBattleQuestions(battleData.questions || []);
    setCurrentQuestionIdx(0);
    setUserAnswers({});
    setQuestionTimer(30);
    setBattleScores(null);
    setBattlePhase('question');
    setActiveBattleVisible(true);
  };

  // 1. Polling Heartbeat and Chat when in active room
  useEffect(() => {
    let interval: any = null;
    if (currentView === 'room' && activeRoomCode) {
      const poll = async () => {
        try {
          const state = await roomsService.fetchHeartbeat(activeRoomCode);
          setRoomState(state);

          // If room has ended (e.g. host ended the session), auto-fetch summary and return to lobby
          if (state.status === 'ended') {
            try {
              setLoadingSummary(true);
              const summary = await roomsService.fetchRoomSummary(activeRoomCode);
              setCurrentSummary(summary);
              setSummaryModalVisible(true);
            } catch (e) {
              console.warn('Auto summary fetch error on session end:', e);
            } finally {
              setLoadingSummary(false);
              setCurrentView('lobby');
              loadRecentRooms();
            }
            return;
          }

          // Update host status from server members list if matched
          const currentUser = apiClient.getCurrentUser();
          if (state.members && state.members.length > 0 && currentUser?.name) {
            const myMember = state.members.find(
              m => m.username && m.username.trim().toLowerCase() === currentUser.name.trim().toLowerCase()
            );
            if (myMember !== undefined) {
              setIsHost(!!myMember.is_host);
            }
          }

          const fetchedMessages = await roomsService.fetchMessages(activeRoomCode);
          if (fetchedMessages && fetchedMessages.length > 0) {
            setMessages(fetchedMessages);
          }
        } catch (e) {
          // ignore error
        }
      };
      poll();
      interval = setInterval(poll, 3000); // Polling every 3 seconds for snappy chat
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentView, activeRoomCode]);

  // 2. Server-Synced Timer Tick
  useEffect(() => {
    let interval: any = null;
    if (currentView === 'room' && roomState) {
      interval = setInterval(() => {
        if (roomState.status === 'active') {
          if (roomState.start_ts) {
            const startTsUtc = !roomState.start_ts.endsWith('Z') ? roomState.start_ts + 'Z' : roomState.start_ts;
            const elapsed = (Date.now() - new Date(startTsUtc).getTime()) / 1000;
            const totalSeconds = (roomState.timer_mins || 25) * 60;
            const remaining = Math.max(0, totalSeconds - elapsed);
            setTimerSeconds(Math.round(remaining));
            setIsTimerRunning(remaining > 0);
          } else {
            setTimerSeconds((roomState.timer_mins || 25) * 60);
            setIsTimerRunning(false);
          }
        } else if (roomState.status === 'break') {
          setTimerSeconds(5 * 60);
          setIsTimerRunning(false);
        } else {
          setTimerSeconds((roomState.timer_mins || 25) * 60);
          setIsTimerRunning(false);
        }
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentView, roomState]);

  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) {
      Alert.alert('Room Name Required', 'Please enter a name for your study room.');
      return;
    }

    try {
      setCreatingRoom(true);
      const res = await roomsService.createRoom({
        name: newRoomName.trim(),
        subject_tag: newSubjectTag.trim() || 'General Studies',
        timer_duration_mins: parseInt(newDurationMins, 10) || 25,
        is_private: isPrivate,
      });

      setActiveRoomCode(res.roomCode);
      setRoomName(newRoomName.trim());
      setIsHost(true); // Created room -> User is Host!
      setTimerSeconds((parseInt(newDurationMins, 10) || 25) * 60);
      setCreateModalVisible(false);
      setActiveBattleVisible(false);
      setBattleConfigVisible(false);
      setCurrentView('room');
      Alert.alert('Room Created! 🚀', `Room Code: ${res.roomCode}\nShare this code with your friends to study together.`);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Unable to create room.');
    } finally {
      setCreatingRoom(false);
    }
  };

  // Fetch live recent rooms on mount
  const loadRecentRooms = async () => {
    try {
      setLoadingRecentRooms(true);
      const list = await roomsService.fetchRecentRooms();
      setRecentRooms(list);
    } catch (e) {
      console.warn('loadRecentRooms error:', e);
    } finally {
      setLoadingRecentRooms(false);
    }
  };

  useEffect(() => {
    loadRecentRooms();
  }, []);

  const handleJoinByCode = async () => {
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length !== 6) {
      Alert.alert('Invalid Code', 'Please enter a valid 6-character room code.');
      return;
    }

    setActiveRoomCode(code);
    setRoomName(`Study Room (${code})`);
    setIsHost(false); // User joined using host code -> NOT the host!
    setActiveBattleVisible(false);
    setBattleConfigVisible(false);
    setCurrentView('room');
    setJoinCodeInput('');

    try {
      const isHostUser = await roomsService.checkIsHost(code);
      setIsHost(isHostUser);
    } catch (e) {}
  };

  const handleRejoinRoom = async (room: RecentRoom) => {
    setActiveRoomCode(room.code);
    setRoomName(room.name || `Study Room (${room.code})`);
    setIsHost(false); // Default to non-host until server confirms host status
    setActiveBattleVisible(false);
    setBattleConfigVisible(false);
    setCurrentView('room');

    try {
      const isHostUser = await roomsService.checkIsHost(room.code);
      setIsHost(isHostUser);
    } catch (e) {}
  };

  const handleViewSummary = async (roomCode: string) => {
    try {
      setLoadingSummary(true);
      setSummaryModalVisible(true);
      const data = await roomsService.fetchRoomSummary(roomCode);
      setCurrentSummary(data);
    } catch (e) {
      Alert.alert('Error', 'Unable to load study session summary.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleEndSessionPress = () => {
    Alert.alert(
      'End Study Session?',
      'End this study session for all members? A completed session summary will be generated.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Session',
          style: 'destructive',
          onPress: async () => {
            try {
              setEndingSession(true);
              await roomsService.endSession(activeRoomCode);
              const summary = await roomsService.fetchRoomSummary(activeRoomCode);
              setCurrentSummary(summary);
              setSummaryModalVisible(true);
              setCurrentView('lobby');
              loadRecentRooms();
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Could not end study session.');
            } finally {
              setEndingSession(false);
            }
          },
        },
      ]
    );
  };

  // 3. Battle Question 30s Countdown Timer (Website Parity)
  useEffect(() => {
    let interval: any = null;
    if (activeBattleVisible && battlePhase === 'question') {
      interval = setInterval(() => {
        setQuestionTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            handleNextBattleQuestion();
            return 30;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeBattleVisible, battlePhase, currentQuestionIdx, battleQuestions]);

  const handleOpenBattleConfig = async () => {
    setBattleConfigVisible(true);
    if (syllabusData.length === 0) {
      const data = await roomsService.fetchSyllabusData();
      setSyllabusData(data);
      if (data.length > 0) {
        setSelectedExam(data[0].name);
        if (data[0].subjects && data[0].subjects.length > 0) {
          setSelectedSubject(data[0].subjects[0].name);
          setSelectedChapter(data[0].subjects[0].chapters && data[0].subjects[0].chapters[0] ? data[0].subjects[0].chapters[0] : '');
        }
      }
    }
  };

  const handleSelectExam = (examName: string) => {
    setSelectedExam(examName);
    setExamModalVisible(false);
    const examObj = syllabusData.find(e => e.name === examName);
    if (examObj && examObj.subjects && examObj.subjects.length > 0) {
      setSelectedSubject(examObj.subjects[0].name);
      setSelectedChapter(examObj.subjects[0].chapters && examObj.subjects[0].chapters[0] ? examObj.subjects[0].chapters[0] : '');
    } else {
      setSelectedSubject('');
      setSelectedChapter('');
    }
  };

  const handleSelectSubject = (subName: string) => {
    setSelectedSubject(subName);
    setSubjectModalVisible(false);
    const examObj = syllabusData.find(e => e.name === selectedExam);
    const subObj = examObj?.subjects?.find(s => s.name === subName);
    if (subObj && subObj.chapters && subObj.chapters.length > 0) {
      setSelectedChapter(subObj.chapters[0] || '');
    } else {
      setSelectedChapter('');
    }
  };

  const currentExamObj = syllabusData.find(e => e.name === selectedExam);
  const currentSubjectObj = currentExamObj?.subjects?.find(s => s.name === selectedSubject);
  const availableChapters = currentSubjectObj?.chapters || [];

  const filteredExams = syllabusData.filter(e =>
    !examSearchText.trim() || e.name.toLowerCase().includes(examSearchText.trim().toLowerCase())
  );

  const filteredSubjects = (currentExamObj?.subjects || []).filter(s =>
    !subjectSearchText.trim() || s.name.toLowerCase().includes(subjectSearchText.trim().toLowerCase())
  );

  const getCorrectAnswerLetter = (q: BattleQuestion): string => {
    if (!q.correct_answer) return 'A';
    const raw = String(q.correct_answer).trim();
    if (['A', 'B', 'C', 'D'].includes(raw.toUpperCase())) {
      return raw.toUpperCase();
    }
    if (q.options && Array.isArray(q.options)) {
      const idx = q.options.findIndex(opt => opt.trim().toLowerCase() === raw.toLowerCase());
      if (idx >= 0) {
        return ['A', 'B', 'C', 'D'][idx];
      }
    }
    return raw;
  };

  const handleStartBattle = async () => {
    let exam = selectedExam;
    let sub = selectedSubject;
    let chap = selectedChapter;
    let isCustom = false;

    if (battleTab === 'custom') {
      if (!customExam.trim() || !customSubject.trim()) {
        Alert.alert('Required Fields', 'Please enter both an Exam name and a Subject name.');
        return;
      }
      exam = customExam.trim();
      sub = customSubject.trim();
      chap = customChapter.trim();
      isCustom = true;
    }

    try {
      setStartingBattle(true);
      const battleRes = await roomsService.startBattle(
        activeRoomCode,
        exam,
        sub,
        5,
        chap,
        isCustom
      );

      if (battleRes && battleRes.questions && battleRes.questions.length > 0) {
        setBattleConfigVisible(false);
        setBattleId(String(battleRes.battle_id));
        setBattleQuestions(battleRes.questions);
        setCurrentQuestionIdx(0);
        setUserAnswers({});
        setQuestionTimer(30);
        setBattleScores(null);
        setBattlePhase('question');
        setActiveBattleVisible(true);
      } else {
        Alert.alert('Quiz Battle Error', 'Could not generate quiz battle. Please try again.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Unable to start quiz battle.');
    } finally {
      setStartingBattle(false);
    }
  };

  const handleSelectOption = (qId: number | string, optionLetter: string) => {
    setUserAnswers(prev => ({
      ...prev,
      [String(qId)]: optionLetter,
    }));
  };

  const handleNextBattleQuestion = () => {
    if (currentQuestionIdx < battleQuestions.length - 1) {
      setCurrentQuestionIdx(prev => prev + 1);
      setQuestionTimer(30);
    } else {
      handleSubmitBattle();
    }
  };

  const handleSubmitBattle = async () => {
    setBattlePhase('waiting');
    try {
      if (battleId) {
        await roomsService.submitBattleAnswers(activeRoomCode, battleId, userAnswers);
      }
    } catch (e) {
      console.warn('submitBattle error:', e);
    }

    try {
      setLoadingBattleScores(true);
      setBattlePhase('results');
      const scores = await roomsService.fetchBattleScores(
        activeRoomCode,
        battleId || 'current_battle',
        battleQuestions,
        userAnswers,
        roomState.members
      );
      setBattleScores(scores);
    } catch (e) {
      console.warn('fetchBattleScores error:', e);
    } finally {
      setLoadingBattleScores(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || roomState.chat_locked || roomState.status === 'active') return;
    const msgText = chatInput.trim();
    setChatInput('');

    const newMsg: RoomChatMessage = {
      username: 'You',
      content: msgText,
      sent_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, newMsg]);

    const sent = await roomsService.sendMessage(activeRoomCode, msgText);
    if (sent) {
      try {
        const fetchedMessages = await roomsService.fetchMessages(activeRoomCode);
        if (fetchedMessages && fetchedMessages.length > 0) {
          setMessages(fetchedMessages);
        }
      } catch (e) {}
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <ScreenBackground style={styles.container}>
      {currentView === 'lobby' ? (
        // ===================== LOBBY VIEW =====================
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Peer Study Rooms</Text>
            <Text style={styles.headerSub}>
              Collaborate in real-time, share focus timers, and battle in live MCQ quizzes
            </Text>
          </View>

          {/* JOIN ROOM BY 6-DIGIT CODE */}
          <LinearGradient
            colors={['rgba(29, 78, 216, 0.25)', 'rgba(15, 23, 42, 0.85)']}
            style={styles.joinBox}
          >
            <Text style={styles.boxTitle}>Join Room with Code</Text>
            <View style={styles.joinInputRow}>
              <TextInput
                style={styles.joinInput}
                placeholder="6-DIGIT CODE"
                placeholderTextColor="#64748b"
                autoCapitalize="characters"
                maxLength={6}
                value={joinCodeInput}
                onChangeText={setJoinCodeInput}
              />
              <TouchableOpacity
                style={styles.joinBtn}
                onPress={handleJoinByCode}
                activeOpacity={0.85}
              >
                <Text style={styles.joinBtnText}>Join</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* CREATE NEW ROOM BUTTON */}
          <TouchableOpacity
            style={styles.createBtn}
            onPress={() => setCreateModalVisible(true)}
            activeOpacity={0.85}
          >
            <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.createBtnGradient}>
              <Ionicons name="add-circle" size={20} color="#ffffff" style={{ marginRight: 8 }} />
              <Text style={styles.createBtnText}>Create Study Room</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* MY RECENT ROOMS SECTION (Website Parity) */}
          <View style={styles.sectionHeaderRowBetween}>
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="time" size={18} color="#f59e0b" style={{ marginRight: 6 }} />
              <Text style={styles.sectionTitle}>My Recent Rooms</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{recentRooms.length} Rooms</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={loadRecentRooms}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.refreshBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh" size={16} color="#00e5ff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.sectionSubtitle}>
            Rejoin active study sessions or review your completed summaries.
          </Text>

          {loadingRecentRooms ? (
            <View style={styles.recentLoadingContainer}>
              <ActivityIndicator size="small" color="#00e5ff" />
              <Text style={styles.recentLoadingText}>Syncing study rooms...</Text>
            </View>
          ) : recentRooms.length === 0 ? (
            <View style={styles.emptyRoomsBox}>
              <Ionicons name="people-outline" size={32} color="#64748b" style={{ marginBottom: 6 }} />
              <Text style={styles.emptyRoomsText}>No recent rooms found.</Text>
              <Text style={styles.emptyRoomsSub}>
                Create a study room or join with a 6-digit code to start collaborating!
              </Text>
            </View>
          ) : (
            <View style={styles.roomsList}>
              {recentRooms.map((room) => {
                const isBreak = room.status === 'break';
                const isActive = room.status === 'active';
                const isWaiting = room.status === 'waiting';
                const isEnded = room.isEnded || room.status === 'ended';

                return (
                  <View key={room.code} style={styles.roomCard}>
                    {/* Card Top: Status & Members */}
                    <View style={styles.roomCardTop}>
                      <View
                        style={[
                          styles.statusBadge,
                          isActive && styles.statusBadgeActive,
                          isBreak && styles.statusBadgeBreak,
                          isWaiting && styles.statusBadgeWaiting,
                          isEnded && styles.statusBadgeEnded,
                        ]}
                      >
                        {isActive && <View style={styles.pulsingDot} />}
                        {isBreak && <Ionicons name="cafe" size={11} color="#f59e0b" style={{ marginRight: 4 }} />}
                        {isWaiting && <Ionicons name="hourglass-outline" size={11} color="#00e5ff" style={{ marginRight: 4 }} />}
                        {isEnded && <Ionicons name="flag" size={11} color="#94a3b8" style={{ marginRight: 4 }} />}
                        <Text
                          style={[
                            styles.statusBadgeText,
                            isActive && { color: '#10b981' },
                            isBreak && { color: '#f59e0b' },
                            isWaiting && { color: '#00e5ff' },
                            isEnded && { color: '#94a3b8' },
                          ]}
                        >
                          {isActive ? 'Active' : isBreak ? 'Break' : isEnded ? 'Ended' : 'Waiting'}
                        </Text>
                      </View>

                      <View style={styles.memberPill}>
                        <Ionicons name="people" size={12} color="#94a3b8" style={{ marginRight: 4 }} />
                        <Text style={styles.memberPillText}>{room.memberCount || '0/10'}</Text>
                      </View>
                    </View>

                    {/* Card Middle: Title & Subject Tag */}
                    <Text style={styles.roomCardTitle} numberOfLines={1}>
                      {room.name}
                    </Text>
                    <View style={styles.roomCardTagRow}>
                      <Ionicons name="pricetag" size={11} color="#64748b" style={{ marginRight: 4 }} />
                      <Text style={styles.roomCardTagText} numberOfLines={1}>
                        {room.subjectTag}
                      </Text>
                    </View>

                    {/* Card Bottom: Room Code & Action (Rejoin if active, View Summary if ended) */}
                    <View style={styles.roomCardBottom}>
                      <View style={styles.roomCodeBox}>
                        <Text style={styles.roomCodeLabel}>Code: </Text>
                        <Text style={styles.roomCodeHighlight}>{room.code}</Text>
                      </View>

                      {!isEnded ? (
                        <TouchableOpacity
                          style={styles.rejoinBtn}
                          onPress={() => handleRejoinRoom(room)}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.rejoinBtnText}>Rejoin</Text>
                          <Ionicons name="arrow-forward" size={13} color="#070b14" style={{ marginLeft: 4 }} />
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          style={styles.viewSummaryBtn}
                          onPress={() => handleViewSummary(room.code)}
                          activeOpacity={0.85}
                        >
                          <Ionicons name="eye-outline" size={13} color="#94a3b8" style={{ marginRight: 4 }} />
                          <Text style={styles.viewSummaryBtnText}>Summary</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* HOW IT WORKS CARDS */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>How Peer Study Rooms Work</Text>
          </View>
          <View style={styles.infoCardsGrid}>
            <View style={styles.infoCard}>
              <Ionicons name="timer" size={24} color="#00e5ff" style={{ marginBottom: 6 }} />
              <Text style={styles.infoCardTitle}>Shared Focus Timer</Text>
              <Text style={styles.infoCardSub}>Synchronized Pomodoro rounds across all peers.</Text>
            </View>

            <View style={styles.infoCard}>
              <Ionicons name="trophy" size={24} color="#f59e0b" style={{ marginBottom: 6 }} />
              <Text style={styles.infoCardTitle}>Live Quiz Battles</Text>
              <Text style={styles.infoCardSub}>Trigger 5-minute MCQ races with live leaderboard.</Text>
            </View>
          </View>
        </ScrollView>
      ) : (
        // ===================== ACTIVE STUDY ROOM VIEW =====================
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Room Top Navigation */}
          <View style={styles.roomTopNav}>
            <TouchableOpacity
              style={styles.leaveRoomBtn}
              onPress={() => setCurrentView('lobby')}
            >
              <Ionicons name="arrow-back" size={18} color="#ffffff" style={{ marginRight: 4 }} />
              <Text style={styles.leaveRoomText}>Lobby</Text>
            </TouchableOpacity>

            <View style={styles.roomCodeDisplay}>
              <Text style={styles.activeRoomCodeLabel}>CODE: </Text>
              <Text style={styles.roomCodeValue}>{activeRoomCode}</Text>
            </View>
          </View>

          <Text style={styles.activeRoomTitle}>{roomName}</Text>

          {/* Synchronized Focus Timer Card */}
          <LinearGradient
            colors={['rgba(29, 78, 216, 0.25)', 'rgba(15, 23, 42, 0.95)']}
            style={styles.timerHeroCard}
          >
            <Text style={styles.timerStatusLabel}>
              {roomState.status === 'active' ? '🔥 DEEP FOCUS IN PROGRESS' : roomState.status === 'break' ? '☕ BREAK TIME' : 'PAUSED - READY TO SPRINT'}
            </Text>
            <Text style={styles.timerBigDigits}>{formatTimer(timerSeconds)}</Text>

            {/* HOST CONTROLS (Website Parity #hostControls - ONLY visible to Room Host) */}
            {isHost ? (
              <View style={styles.timerBtnsRow}>
                <TouchableOpacity
                  style={[styles.timerControlBtn, roomState?.status === 'active' && styles.timerControlBtnActive]}
                  onPress={async () => {
                    if (roomState?.status !== 'active') {
                      const res = await roomsService.startTimer(activeRoomCode);
                      if (res && res.status === 'active') {
                        setRoomState(prev => ({
                          ...prev,
                          status: 'active',
                          start_ts: res.start_ts,
                          chat_locked: true,
                        }));
                      }
                    }
                  }}
                >
                  <Ionicons name={roomState?.status === 'active' ? 'pause' : 'play'} size={18} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.timerControlBtnText}>{roomState?.status === 'active' ? 'Focusing...' : 'Start Focus'}</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.timerControlBtn, { backgroundColor: roomState?.status === 'break' ? '#10b981' : '#475569' }]}
                  onPress={async () => {
                    const res = await roomsService.startBreak(activeRoomCode);
                    if (res && res.status === 'break') {
                      setRoomState(prev => ({
                        ...prev,
                        status: 'break',
                        start_ts: null,
                        chat_locked: false,
                      }));
                    }
                  }}
                >
                  <Ionicons name="cafe" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.timerControlBtnText}>{roomState?.status === 'break' ? 'On Break' : 'Take a Break'}</Text>
                </TouchableOpacity>

                {/* Start Quiz Battle Button (Visible when on break - ONLY for host) */}
                {roomState?.status === 'break' && (
                  <TouchableOpacity
                    style={[styles.timerControlBtn, styles.battleBtn]}
                    onPress={() => {
                      if (roomState?.active_battle?.battle_id) {
                        handleJoinActiveBattle(roomState.active_battle);
                      } else {
                        handleOpenBattleConfig();
                      }
                    }}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="flash" size={17} color="#0f172a" style={{ marginRight: 5 }} />
                    <Text style={styles.battleBtnText}>Quiz Battle</Text>
                  </TouchableOpacity>
                )}

                {/* End Session Button (ONLY for host) */}
                <TouchableOpacity
                  style={[styles.timerControlBtn, styles.endSessionBtn]}
                  onPress={handleEndSessionPress}
                  disabled={endingSession}
                  activeOpacity={0.8}
                >
                  {endingSession ? (
                    <ActivityIndicator size="small" color="#f87171" />
                  ) : (
                    <>
                      <Ionicons name="flag-outline" size={17} color="#f87171" style={{ marginRight: 6 }} />
                      <Text style={styles.endSessionBtnText}>End Session</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              /* Non-Host Member View: Synced session status pill (No control buttons) */
              <View style={styles.memberStatusBox}>
                <View style={styles.memberStatusPill}>
                  <Ionicons
                    name={roomState.status === 'active' ? 'flame' : roomState.status === 'break' ? 'cafe' : 'shield-checkmark'}
                    size={14}
                    color={roomState.status === 'active' ? '#00e5ff' : roomState.status === 'break' ? '#10b981' : '#fbbf24'}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.memberStatusPillText}>
                    {roomState.status === 'active'
                      ? 'Focus Session in Progress • Host Controlled 👑'
                      : roomState.status === 'break'
                      ? 'Break Time • Host can resume or start Quiz Battle ☕'
                      : 'Waiting for Host to start session 👑'}
                  </Text>
                </View>
              </View>
            )}
          </LinearGradient>

          {/* Break Quiz Battle Callout Banner (Website Parity) */}
          {roomState?.status === 'break' && (
            <LinearGradient
              colors={['rgba(245, 158, 11, 0.25)', 'rgba(217, 119, 6, 0.1)']}
              style={styles.breakBattleBanner}
            >
              <View style={styles.breakBattleBannerLeft}>
                <View style={styles.breakBattleIconBox}>
                  <Ionicons name="flash" size={22} color="#f59e0b" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.breakBattleTitle}>
                    {roomState?.active_battle?.battle_id
                      ? 'Quiz Battle Live! ⚡'
                      : isHost
                      ? 'Break Time Quiz Battle! ⚡'
                      : 'Room on Break ☕'}
                  </Text>
                  <Text style={styles.breakBattleSub}>
                    {roomState?.active_battle?.battle_id
                      ? 'Host has started a live quiz battle! Tap to join and answer MCQs.'
                      : isHost
                      ? 'Challenge room peers to a live 5-question AI syllabus quiz!'
                      : 'Relax and recharge! The host can resume focus or launch a Quiz Battle.'}
                  </Text>
                </View>
              </View>
              {(isHost || roomState?.active_battle?.battle_id) && (
                <TouchableOpacity
                  style={styles.breakBattleLaunchBtn}
                  onPress={() => {
                    if (roomState?.active_battle?.battle_id) {
                      handleJoinActiveBattle(roomState.active_battle);
                    } else if (isHost) {
                      handleOpenBattleConfig();
                    }
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.breakBattleLaunchBtnText}>
                    {roomState?.active_battle?.battle_id ? 'Join Battle' : 'Start Battle'}
                  </Text>
                  <Ionicons name="arrow-forward" size={14} color="#0f172a" style={{ marginLeft: 4 }} />
                </TouchableOpacity>
              )}
            </LinearGradient>
          )}

          {/* Active Battle In Progress Banner (if active_battle is running in room) */}
          {roomState?.active_battle?.battle_id && !activeBattleVisible && (
            <TouchableOpacity
              style={styles.liveBattleBanner}
              onPress={() => handleJoinActiveBattle(roomState.active_battle)}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#ef4444', '#dc2626']}
                style={styles.liveBattleGradient}
              >
                <Ionicons name="flame" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.liveBattleTitle}>🔥 QUIZ BATTLE IN PROGRESS</Text>
                  <Text style={styles.liveBattleSub}>Room members are answering live MCQs! Tap to join.</Text>
                </View>
                <View style={styles.liveBattleJoinBadge}>
                  <Text style={styles.liveBattleJoinBadgeText}>JOIN NOW</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          )}

          {/* Members Presence Section */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Room Members ({roomState.member_count})</Text>
          </View>
          <View style={styles.membersList}>
            {roomState.members.map((m, idx) => (
              <View key={idx} style={styles.memberItem}>
                <View style={styles.memberAvatar}>
                  <Text style={styles.memberAvatarText}>
                    {(m.username || 'A').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.memberName}>{m.username}</Text>
                {m.is_host && (
                  <View style={styles.hostBadge}>
                    <Ionicons name="ribbon" size={12} color="#fbbf24" style={{ marginRight: 3 }} />
                    <Text style={styles.hostBadgeText}>Host</Text>
                  </View>
                )}
                <View style={styles.onlineDot} />
              </View>
            ))}
          </View>

          {/* Live Room Chat (Website Parity) */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Study Chat & Questions</Text>
          </View>
          <View style={styles.chatBox}>
            <View style={styles.chatNotice}>
              <Ionicons name="chatbubble-ellipses-outline" size={14} color="#b45309" style={{ marginRight: 5 }} />
              <Text style={styles.chatNoticeText}>Welcome! Keep chat friendly and on-topic.</Text>
            </View>

            <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled showsVerticalScrollIndicator={false}>
              {messages.map((msg, i) => (
                <View key={i} style={styles.chatBubble}>
                  <View style={styles.chatBubbleHeader}>
                    <Text style={styles.chatUsername}>{msg.username}</Text>
                    <Text style={styles.chatTimestamp}>{formatMessageTime(msg.sent_at)}</Text>
                  </View>
                  <Text style={styles.chatMessageText}>{msg.content}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.chatInputRow}>
              {roomState.chat_locked || roomState.status === 'active' ? (
                <View style={styles.chatLockedBanner}>
                  <Ionicons name="lock-closed" size={16} color="#e2e8f0" style={{ marginRight: 6 }} />
                  <Text style={styles.chatLockedText}>Chat locked during deep focus session</Text>
                </View>
              ) : (
                <>
                  <TextInput
                    style={styles.chatInputField}
                    placeholder="Type a message..."
                    placeholderTextColor="#94a3b8"
                    value={chatInput}
                    onChangeText={setChatInput}
                    onSubmitEditing={handleSendMessage}
                  />
                  <TouchableOpacity style={styles.chatSendBtn} onPress={handleSendMessage} activeOpacity={0.85}>
                    <Ionicons name="send" size={16} color="#0f172a" />
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </ScrollView>
      )}

      {/* CREATE ROOM MODAL */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Study Room</Text>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Room Name</Text>
            <TextInput
              style={styles.inputField}
              placeholder="e.g. UPSC CSE Night Owls"
              placeholderTextColor="#64748b"
              value={newRoomName}
              onChangeText={setNewRoomName}
            />

            <Text style={styles.inputLabel}>Subject / Topic</Text>
            <TextInput
              style={styles.inputField}
              placeholder="e.g. Indian Polity / JEE Physics"
              placeholderTextColor="#64748b"
              value={newSubjectTag}
              onChangeText={setNewSubjectTag}
            />

            <Text style={styles.inputLabel}>Sprint Timer (Minutes)</Text>
            <TextInput
              style={styles.inputField}
              keyboardType="numeric"
              placeholder="25"
              placeholderTextColor="#64748b"
              value={newDurationMins}
              onChangeText={setNewDurationMins}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Private Room (Require Code)</Text>
              <Switch
                value={isPrivate}
                onValueChange={setIsPrivate}
                trackColor={{ false: '#1e293b', true: '#1d4ed8' }}
                thumbColor={isPrivate ? '#00e5ff' : '#94a3b8'}
              />
            </View>

            <TouchableOpacity
              style={styles.modalCreateBtn}
              onPress={handleCreateRoom}
              disabled={creatingRoom}
            >
              <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.modalCreateBtnGradient}>
                {creatingRoom ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalCreateBtnText}>Create & Join Room</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* SESSION COMPLETE SUMMARY MODAL (Website Parity) */}
      <Modal
        visible={summaryModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSummaryModalVisible(false)}
      >
        <View style={styles.summaryModalOverlay}>
          <View style={styles.summaryModalContent}>
            {/* Modal Header Bar */}
            <View style={styles.summaryHeaderBar}>
              <View style={styles.summaryBadgePill}>
                <Ionicons name="star" size={12} color="#fbbf24" style={{ marginRight: 4 }} />
                <Text style={styles.summaryBadgePillText}>STUDY SESSION COMPLETED</Text>
              </View>
              <TouchableOpacity
                onPress={() => setSummaryModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close-circle" size={26} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {loadingSummary ? (
              <View style={styles.summaryLoadingBox}>
                <ActivityIndicator size="large" color="#00e5ff" />
                <Text style={styles.summaryLoadingText}>Generating AI Session Summary...</Text>
              </View>
            ) : currentSummary ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                <Text style={styles.summaryMainTitle}>{currentSummary.title || 'Session Complete! 🎉'}</Text>
                <Text style={styles.summarySubtitle}>
                  {currentSummary.roomName} {currentSummary.subject ? `— ${currentSummary.subject}` : ''}
                </Text>

                {/* 4 STATS CARDS GRID */}
                <View style={styles.summaryStatsGrid}>
                  {currentSummary.stats.map((st, i) => (
                    <View key={i} style={styles.summaryStatCard}>
                      <Text style={styles.summaryStatValue}>{st.value}</Text>
                      <Text style={styles.summaryStatLabel}>{st.label}</Text>
                    </View>
                  ))}
                </View>

                {/* LEADERBOARD */}
                <View style={styles.leaderboardCard}>
                  <View style={styles.leaderboardHeaderRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="bar-chart" size={16} color="#00e5ff" style={{ marginRight: 6 }} />
                      <Text style={styles.leaderboardTitle}>Member Focus Leaderboard</Text>
                    </View>
                    <View style={styles.participantsBadge}>
                      <Text style={styles.participantsBadgeText}>
                        {currentSummary.leaderboard.length} Participants
                      </Text>
                    </View>
                  </View>

                  {currentSummary.leaderboard.map((m, idx) => (
                    <View key={idx} style={styles.leaderboardRow}>
                      <View style={styles.rankBadge}>
                        <Text style={styles.rankBadgeText}>#{m.rank}</Text>
                      </View>
                      <View style={styles.leaderboardAvatar}>
                        <Text style={styles.leaderboardAvatarText}>{m.name.charAt(0).toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Text style={styles.leaderboardName}>{m.name}</Text>
                          {m.isYou && (
                            <View style={styles.youBadge}>
                              <Text style={styles.youBadgeText}>You</Text>
                            </View>
                          )}
                          {m.isHost && (
                            <View style={styles.hostBadgeSm}>
                              <Ionicons name="ribbon" size={10} color="#fbbf24" style={{ marginRight: 2 }} />
                              <Text style={styles.hostBadgeSmText}>Host</Text>
                            </View>
                          )}
                        </View>
                      </View>
                      <Text style={styles.leaderboardTimeText}>{m.focusTime}</Text>
                    </View>
                  ))}
                </View>

                {/* VIRAL SHARE SESSION */}
                <View style={styles.shareCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                    <Ionicons name="share-social" size={16} color="#f59e0b" style={{ marginRight: 6 }} />
                    <Text style={styles.shareCardTitle}>Share Your Session</Text>
                  </View>
                  <Text style={styles.shareCardSub}>
                    Invite classmates and let your friends know you're crushing your exam goals!
                  </Text>

                  <View style={styles.shareQuoteBox}>
                    <Text style={styles.shareQuoteText}>
                      {currentSummary.shareText ||
                        `🔥 I studied ${currentSummary.stats[0]?.value || '25'} mins today on ApnaCareerAI!\nExam prep with my study group.\nJoin us: https://apnacareerai.com/rooms/${activeRoomCode}`}
                    </Text>
                  </View>

                  <View style={styles.shareBtnsRow}>
                    <TouchableOpacity
                      style={styles.whatsappBtn}
                      onPress={() => {
                        const shareTxt = currentSummary.shareText ||
                          `🔥 I studied today on ApnaCareerAI!\nExam prep with my study group.\nJoin us: https://apnacareerai.com/rooms/${activeRoomCode}`;
                        Linking.openURL(`whatsapp://send?text=${encodeURIComponent(shareTxt)}`).catch(() => {
                          Alert.alert('Share', shareTxt);
                        });
                      }}
                      activeOpacity={0.85}
                    >
                      <Ionicons name="logo-whatsapp" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.whatsappBtnText}>Share WhatsApp</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.copyBtn}
                      onPress={async () => {
                        const shareTxt = currentSummary.shareText ||
                          `🔥 I studied today on ApnaCareerAI!\nExam prep with my study group.\nJoin us: https://apnacareerai.com/rooms/${activeRoomCode}`;
                        try {
                          await Share.share({ message: shareTxt });
                        } catch (e) {
                          Alert.alert('Study Session', shareTxt);
                        }
                      }}
                      activeOpacity={0.85}
                    >
                      <Ionicons name="share-outline" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.copyBtnText}>Share Link</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* ACTION BUTTONS */}
                <View style={styles.summaryActionsRow}>
                  <TouchableOpacity
                    style={styles.summaryPrimaryBtn}
                    onPress={() => {
                      setSummaryModalVisible(false);
                      setCreateModalVisible(true);
                    }}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="repeat" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.summaryPrimaryBtnText}>Start Another Session</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.summarySecondaryBtn}
                    onPress={() => {
                      setSummaryModalVisible(false);
                      setCurrentView('lobby');
                      loadRecentRooms();
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.summarySecondaryBtnText}>Back to Lobby</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* ==================== 1. BATTLE CONFIG MODAL (Website Parity) ==================== */}
      <Modal
        visible={battleConfigVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setBattleConfigVisible(false)}
      >
        <View style={styles.battleModalOverlay}>
          <View style={styles.battleModalContent}>
            <View style={styles.battleModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={styles.battleIconHeaderBox}>
                  <Ionicons name="flash" size={18} color="#f59e0b" />
                </View>
                <Text style={styles.battleModalTitle}>Configure Quiz Battle</Text>
              </View>
              <TouchableOpacity
                onPress={() => setBattleConfigVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close-circle" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* TAB SELECTOR: Existing Syllabus vs Customized Syllabus */}
            <View style={styles.battleTabsRow}>
              <TouchableOpacity
                style={[styles.battleTabBtn, battleTab === 'syllabus' && styles.battleTabBtnActive]}
                onPress={() => setBattleTab('syllabus')}
              >
                <Ionicons
                  name="book"
                  size={14}
                  color={battleTab === 'syllabus' ? '#f59e0b' : '#94a3b8'}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.battleTabBtnText, battleTab === 'syllabus' && styles.battleTabBtnTextActive]}>
                  Existing Syllabus
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.battleTabBtn, battleTab === 'custom' && styles.battleTabBtnActive]}
                onPress={() => setBattleTab('custom')}
              >
                <Ionicons
                  name="create-outline"
                  size={14}
                  color={battleTab === 'custom' ? '#f59e0b' : '#94a3b8'}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.battleTabBtnText, battleTab === 'custom' && styles.battleTabBtnTextActive]}>
                  Customized Syllabus
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
              {battleTab === 'syllabus' ? (
                // EXISTING SYLLABUS TAB
                <View>
                  <Text style={styles.inputLabel}>Select Exam</Text>
                  <TouchableOpacity
                    style={styles.pickerSelectorBox}
                    onPress={() => {
                      setExamSearchText('');
                      setExamModalVisible(true);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.pickerSelectorText} numberOfLines={1}>
                      {selectedExam || 'Select Exam'}
                    </Text>
                    <Ionicons name="chevron-down" size={18} color="#94a3b8" />
                  </TouchableOpacity>

                  <Text style={styles.inputLabel}>Select Subject</Text>
                  <TouchableOpacity
                    style={styles.pickerSelectorBox}
                    onPress={() => {
                      setSubjectSearchText('');
                      setSubjectModalVisible(true);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.pickerSelectorText} numberOfLines={1}>
                      {selectedSubject || 'Select Subject'}
                    </Text>
                    <Ionicons name="chevron-down" size={18} color="#94a3b8" />
                  </TouchableOpacity>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                    <Text style={[styles.inputLabel, { marginTop: 0 }]}>Chapter / Topic (Optional)</Text>
                    {availableChapters.length > 0 && (
                      <TouchableOpacity onPress={() => setChapterModalVisible(true)}>
                        <Text style={{ fontSize: 12, color: '#f59e0b', fontWeight: '700' }}>Pick from List</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <TextInput
                    style={styles.inputField}
                    placeholder="e.g., Kinematics, Fundamental Rights (or leave empty)"
                    placeholderTextColor="#64748b"
                    value={selectedChapter}
                    onChangeText={setSelectedChapter}
                  />
                  <Text style={styles.helperText}>
                    Leave empty for full subject syllabus, or select/type a custom topic.
                  </Text>
                </View>
              ) : (
                // CUSTOMIZED SYLLABUS TAB
                <View>
                  <View style={styles.guardrailBanner}>
                    <Ionicons name="shield-checkmark" size={16} color="#fbbf24" style={{ marginRight: 6, marginTop: 1 }} />
                    <Text style={styles.guardrailText}>
                      <Text style={{ fontWeight: '800' }}>Syllabus Guardrail: </Text>
                      Irrelevant topics (movies, gaming, gossip) are blocked. Only educational/exam topics are accepted.
                    </Text>
                  </View>

                  <Text style={styles.inputLabel}>Exam Name <Text style={{ color: '#ef4444' }}>*</Text></Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="e.g., UPPSC Prelims 2026, ISRO Scientist Exam"
                    placeholderTextColor="#64748b"
                    value={customExam}
                    onChangeText={setCustomExam}
                  />

                  <Text style={styles.inputLabel}>Subject Name <Text style={{ color: '#ef4444' }}>*</Text></Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="e.g., Indian Constitution, Microeconomics"
                    placeholderTextColor="#64748b"
                    value={customSubject}
                    onChangeText={setCustomSubject}
                  />

                  <Text style={styles.inputLabel}>Chapter / Topic (Optional)</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="e.g., Directive Principles, Elasticity of Demand"
                    placeholderTextColor="#64748b"
                    value={customChapter}
                    onChangeText={setCustomChapter}
                  />
                </View>
              )}

              <View style={styles.battleModalFooter}>
                <TouchableOpacity
                  style={styles.battleCancelBtn}
                  onPress={() => setBattleConfigVisible(false)}
                >
                  <Text style={styles.battleCancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.battleStartSubmitBtn}
                  onPress={handleStartBattle}
                  disabled={startingBattle}
                  activeOpacity={0.85}
                >
                  <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.battleStartGradient}>
                    {startingBattle ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <ActivityIndicator size="small" color="#0f172a" style={{ marginRight: 8 }} />
                        <Text style={styles.battleStartSubmitText}>Generating Quiz...</Text>
                      </View>
                    ) : (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name="flash" size={16} color="#0f172a" style={{ marginRight: 6 }} />
                        <Text style={styles.battleStartSubmitText}>Generate & Start Battle</Text>
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ==================== EXAM PICKER MODAL ==================== */}
      <Modal
        visible={examModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setExamModalVisible(false)}
      >
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Exam</Text>
              <TouchableOpacity onPress={() => setExamModalVisible(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.pickerSearchInput}
              placeholder="Search exam name..."
              placeholderTextColor="#64748b"
              value={examSearchText}
              onChangeText={setExamSearchText}
            />

            <ScrollView style={{ maxHeight: 350 }} showsVerticalScrollIndicator={false}>
              {filteredExams.map((ex, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.pickerItemRow, selectedExam === ex.name && styles.pickerItemRowSelected]}
                  onPress={() => handleSelectExam(ex.name)}
                >
                  <Text style={[styles.pickerItemText, selectedExam === ex.name && styles.pickerItemTextSelected]}>
                    {ex.name}
                  </Text>
                  {selectedExam === ex.name && (
                    <Ionicons name="checkmark-circle" size={18} color="#f59e0b" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ==================== SUBJECT PICKER MODAL ==================== */}
      <Modal
        visible={subjectModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSubjectModalVisible(false)}
      >
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Subject</Text>
              <TouchableOpacity onPress={() => setSubjectModalVisible(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.pickerSearchInput}
              placeholder="Search subject..."
              placeholderTextColor="#64748b"
              value={subjectSearchText}
              onChangeText={setSubjectSearchText}
            />

            <ScrollView style={{ maxHeight: 350 }} showsVerticalScrollIndicator={false}>
              {filteredSubjects.map((sub, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.pickerItemRow, selectedSubject === sub.name && styles.pickerItemRowSelected]}
                  onPress={() => handleSelectSubject(sub.name)}
                >
                  <Text style={[styles.pickerItemText, selectedSubject === sub.name && styles.pickerItemTextSelected]}>
                    {sub.name}
                  </Text>
                  {selectedSubject === sub.name && (
                    <Ionicons name="checkmark-circle" size={18} color="#f59e0b" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ==================== CHAPTER PICKER MODAL ==================== */}
      <Modal
        visible={chapterModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setChapterModalVisible(false)}
      >
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Chapter / Topic</Text>
              <TouchableOpacity onPress={() => setChapterModalVisible(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 350 }} showsVerticalScrollIndicator={false}>
              {availableChapters.map((chap, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.pickerItemRow, selectedChapter === chap && styles.pickerItemRowSelected]}
                  onPress={() => {
                    setSelectedChapter(chap);
                    setChapterModalVisible(false);
                  }}
                >
                  <Text style={[styles.pickerItemText, selectedChapter === chap && styles.pickerItemTextSelected]}>
                    {chap}
                  </Text>
                  {selectedChapter === chap && (
                    <Ionicons name="checkmark-circle" size={18} color="#f59e0b" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ==================== 2. ACTIVE QUIZ BATTLE MODAL (Website Parity) ==================== */}
      <Modal
        visible={activeBattleVisible}
        animationType="fade"
        transparent
        onRequestClose={() => {
          if (battlePhase === 'results') {
            setActiveBattleVisible(false);
          } else {
            Alert.alert('Leave Battle?', 'Are you sure you want to exit the quiz battle?', [
              { text: 'Stay', style: 'cancel' },
              { text: 'Exit', style: 'destructive', onPress: () => setActiveBattleVisible(false) },
            ]);
          }
        }}
      >
        <View style={styles.quizBattleOverlay}>
          <View style={styles.quizBattleCard}>
            {battlePhase === 'question' ? (
              // PHASE 1: QUESTION VIEW
              <View style={styles.quizQuestionView}>
                <View style={styles.quizTopBar}>
                  <View style={styles.quizQNumPill}>
                    <Text style={styles.quizQNumPillText}>
                      Question {currentQuestionIdx + 1} of {battleQuestions.length}
                    </Text>
                  </View>

                  <View style={styles.quizTimerBox}>
                    <Ionicons name="stopwatch" size={16} color="#ef4444" style={{ marginRight: 4 }} />
                    <Text style={styles.quizTimerDigits}>{questionTimer}s</Text>
                  </View>
                </View>

                {/* 30s Countdown Progress Bar */}
                <View style={styles.quizProgressBarTrack}>
                  <View
                    style={[
                      styles.quizProgressBarFill,
                      { width: `${Math.max(0, Math.min(100, (questionTimer / 30) * 100))}%` },
                    ]}
                  />
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                  <Text style={styles.quizQuestionText}>
                    {battleQuestions[currentQuestionIdx]?.question || 'Loading question...'}
                  </Text>

                  {/* 4 MCQ Options */}
                  <View style={styles.quizOptionsContainer}>
                    {(battleQuestions[currentQuestionIdx]?.options || []).map((opt, oIdx) => {
                      const letters = ['A', 'B', 'C', 'D'];
                      const letter = letters[oIdx] || 'A';
                      const currentQId = String(battleQuestions[currentQuestionIdx]?.id || currentQuestionIdx + 1);
                      const isSelected = userAnswers[currentQId] === letter;

                      return (
                        <TouchableOpacity
                          key={oIdx}
                          style={[styles.quizOptionBtn, isSelected && styles.quizOptionBtnSelected]}
                          onPress={() => handleSelectOption(currentQId, letter)}
                          activeOpacity={0.8}
                        >
                          <View style={[styles.quizOptionLetterCircle, isSelected && styles.quizOptionLetterCircleSelected]}>
                            <Text style={[styles.quizOptionLetterText, isSelected && styles.quizOptionLetterTextSelected]}>
                              {letter}
                            </Text>
                          </View>
                          <Text style={[styles.quizOptionText, isSelected && styles.quizOptionTextSelected]}>
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.quizBottomRow}>
                    <TouchableOpacity
                      style={[
                        styles.quizNextBtn,
                        !userAnswers[String(battleQuestions[currentQuestionIdx]?.id || currentQuestionIdx + 1)] && styles.quizNextBtnDisabled
                      ]}
                      disabled={!userAnswers[String(battleQuestions[currentQuestionIdx]?.id || currentQuestionIdx + 1)]}
                      onPress={handleNextBattleQuestion}
                      activeOpacity={0.85}
                    >
                      <LinearGradient
                        colors={
                          userAnswers[String(battleQuestions[currentQuestionIdx]?.id || currentQuestionIdx + 1)]
                            ? ['#1d4ed8', '#00e5ff']
                            : ['#334155', '#475569']
                        }
                        style={styles.quizNextGradient}
                      >
                        <Text style={styles.quizNextBtnText}>
                          {currentQuestionIdx === battleQuestions.length - 1 ? 'Submit Battle 🚀' : 'Next Question'}
                        </Text>
                        <Ionicons
                          name={currentQuestionIdx === battleQuestions.length - 1 ? 'checkmark-circle' : 'arrow-forward'}
                          size={18}
                          color="#ffffff"
                          style={{ marginLeft: 6 }}
                        />
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              </View>
            ) : battlePhase === 'waiting' ? (
              // PHASE 2: WAITING FOR OTHERS
              <View style={styles.quizWaitingView}>
                <ActivityIndicator size="large" color="#00e5ff" style={{ marginBottom: 16 }} />
                <Text style={styles.quizWaitingTitle}>Waiting for others to finish...</Text>
                <Text style={styles.quizWaitingSub}>
                  We're calculating ranks and AI scores across the study group.
                </Text>
              </View>
            ) : (
              // PHASE 3: LEADERBOARD & QUESTION ANALYSIS
              <View style={styles.quizResultsView}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                  <View style={styles.resultsHeader}>
                    <Ionicons name="trophy" size={36} color="#f59e0b" style={{ marginBottom: 6 }} />
                    <Text style={styles.resultsTitle}>Battle Leaderboard</Text>
                    <Text style={styles.resultsSub}>Check out who scored the top rank in this battle!</Text>
                  </View>

                  {/* Leaderboard Table */}
                  <View style={styles.battleLeaderboardCard}>
                    {loadingBattleScores ? (
                      <View style={{ padding: 24, alignItems: 'center' }}>
                        <ActivityIndicator size="small" color="#00e5ff" />
                        <Text style={{ color: '#94a3b8', marginTop: 8, fontSize: 13 }}>Loading final ranks...</Text>
                      </View>
                    ) : (
                      (battleScores?.leaderboard || []).map((entry, idx) => {
                        const total = entry.total || 5;
                        const acc = Math.round((entry.score / total) * 100);
                        const wrong = Math.max(0, total - entry.score);
                        const is1st = idx === 0;

                        return (
                          <View key={idx} style={styles.battleLeaderboardRow}>
                            <View style={[styles.battleRankBadge, is1st && styles.battleRank1stBadge]}>
                              {is1st ? (
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <Ionicons name="trophy" size={12} color="#0f172a" style={{ marginRight: 3 }} />
                                  <Text style={styles.battleRank1stText}>1st</Text>
                                </View>
                              ) : (
                                <Text style={styles.battleRankText}>#{entry.rank}</Text>
                              )}
                            </View>

                            <View style={{ flex: 1, marginLeft: 10 }}>
                              <Text style={styles.battleMemberName}>{entry.username}</Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}>
                                <View style={styles.battleScoreBadge}>
                                  <Text style={styles.battleScoreBadgeText}>{entry.score} / {total}</Text>
                                </View>
                                <Text style={styles.battleAccText}>{acc}% Acc</Text>
                              </View>
                            </View>

                            <View style={styles.battleBreakdownBox}>
                              <View style={styles.rightTag}>
                                <Text style={styles.rightTagText}>✔ {entry.score}</Text>
                              </View>
                              <View style={styles.wrongTag}>
                                <Text style={styles.wrongTagText}>✖ {wrong}</Text>
                              </View>
                            </View>
                          </View>
                        );
                      })
                    )}
                  </View>

                  {/* Question-by-Question Analysis & Explanations */}
                  <View style={styles.analysisSection}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                      <Ionicons name="journal" size={18} color="#00e5ff" style={{ marginRight: 8 }} />
                      <Text style={styles.analysisSectionTitle}>Question-by-Question Analysis & Explanations</Text>
                    </View>

                    {(battleScores?.questions && battleScores.questions.length > 0 ? battleScores.questions : battleQuestions).map((q, qIdx) => {
                      const correctLetter = getCorrectAnswerLetter(q);

                      return (
                        <View key={qIdx} style={styles.questionAnalysisCard}>
                          <View style={styles.questionAnalysisTopRow}>
                            <Text style={styles.questionAnalysisQTitle}>Q{qIdx + 1}. {q.question}</Text>
                            <View style={styles.ansPill}>
                              <Ionicons name="checkmark-circle" size={14} color="#10b981" style={{ marginRight: 3 }} />
                              <Text style={styles.ansPillText}>Ans: {correctLetter}</Text>
                            </View>
                          </View>

                          {/* Options pills */}
                          <View style={styles.analysisOptionsGrid}>
                            {(q.options || []).map((opt, oIdx) => {
                              const letter = ['A', 'B', 'C', 'D'][oIdx] || '';
                              const isCorrectOpt = letter === correctLetter || opt.trim().toLowerCase() === correctLetter.toLowerCase();
                              return (
                                <View
                                  key={oIdx}
                                  style={[styles.analysisOptBadge, isCorrectOpt && styles.analysisOptBadgeCorrect]}
                                >
                                  <Text style={[styles.analysisOptLetter, isCorrectOpt && styles.analysisOptLetterCorrect]}>
                                    {letter}:
                                  </Text>
                                  <Text style={[styles.analysisOptText, isCorrectOpt && styles.analysisOptTextCorrect]}>
                                    {opt}
                                  </Text>
                                </View>
                              );
                            })}
                          </View>

                          {/* AI Explanation */}
                          <View style={styles.explanationBox}>
                            <Ionicons name="bulb" size={15} color="#f59e0b" style={{ marginRight: 6, marginTop: 1 }} />
                            <Text style={styles.explanationText}>
                              <Text style={{ fontWeight: '800' }}>Explanation: </Text>
                              {q.explanation || 'Detailed AI conceptual explanation based on standard exam curriculum.'}
                            </Text>
                          </View>

                          {/* Player Responses */}
                          <View style={styles.playerResponsesRow}>
                            <Text style={styles.playerResponsesLabel}>Player Responses: </Text>
                            {(battleScores?.leaderboard || []).map((entry, eIdx) => {
                              const pAns = entry.answers && (entry.answers[String(q.id)] || entry.answers[String(qIdx + 1)])
                                ? String(entry.answers[String(q.id)] || entry.answers[String(qIdx + 1)]).trim().toUpperCase()
                                : '-';
                              const isCorrect = pAns === correctLetter;
                              return (
                                <View
                                  key={eIdx}
                                  style={[styles.playerAnsPill, isCorrect ? styles.playerAnsPillCorrect : styles.playerAnsPillWrong]}
                                >
                                  <Text style={[styles.playerAnsPillText, isCorrect ? styles.playerAnsPillCorrectText : styles.playerAnsPillWrongText]}>
                                    {entry.username}: {pAns} ({isCorrect ? '✔' : '✖'})
                                  </Text>
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      );
                    })}
                  </View>

                  {/* Return to Room Button */}
                  <TouchableOpacity
                    style={styles.closeBattleBtn}
                    onPress={() => setActiveBattleVisible(false)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.closeBattleBtnText}>Close & Return to Room</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            )}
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
    marginBottom: 18,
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
  joinBox: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  boxTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f1f5f9',
    marginBottom: 10,
  },
  joinInputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  joinInput: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  joinBtn: {
    backgroundColor: '#00e5ff',
    borderRadius: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#070b14',
  },
  createBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 24,
  },
  createBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  createBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  sectionHeaderRow: {
    marginBottom: 10,
    marginTop: 6,
  },
  sectionHeaderRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 4,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 14,
    lineHeight: 16,
  },
  countBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f1f5f9',
  },
  refreshBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
  },
  recentLoadingContainer: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    borderRadius: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  recentLoadingText: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '600',
  },
  emptyRoomsBox: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    borderRadius: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  emptyRoomsText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyRoomsSub: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  roomsList: {
    gap: 10,
    marginBottom: 24,
  },
  roomCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 2,
  },
  roomCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  statusBadgeBreak: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  statusBadgeWaiting: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  statusBadgeEnded: {
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    borderColor: 'rgba(148, 163, 184, 0.25)',
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
    marginRight: 5,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  memberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  memberPillText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  roomCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  roomCardTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  roomCardTagText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  roomCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  roomCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roomCodeLabel: {
    fontSize: 11.5,
    color: '#64748b',
  },
  roomCodeHighlight: {
    fontSize: 13,
    fontWeight: '800',
    color: '#00e5ff',
    letterSpacing: 1,
  },
  rejoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00e5ff',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
  },
  rejoinBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#070b14',
  },
  viewSummaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  viewSummaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  roomItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  roomItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  roomCodeBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  roomCodeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#00e5ff',
    letterSpacing: 1,
  },
  roomItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  roomItemTopic: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  infoCardsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  infoCard: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  infoCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 4,
  },
  infoCardSub: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 16,
  },
  roomTopNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  leaveRoomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  leaveRoomText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  roomCodeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeRoomCodeLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '700',
  },
  roomCodeValue: {
    color: '#00e5ff',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
  activeRoomTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 16,
  },
  timerHeroCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 20,
  },
  timerStatusLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#00e5ff',
    letterSpacing: 1,
    marginBottom: 8,
  },
  timerBigDigits: {
    fontSize: 52,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 16,
  },
  timerBtnsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  timerControlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  timerControlBtnActive: {
    backgroundColor: '#ef4444',
  },
  timerControlBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },
  endSessionBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  endSessionBtnText: {
    color: '#f87171',
    fontSize: 12.5,
    fontWeight: '800',
  },
  timerResetBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  membersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  memberAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  memberAvatarText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  memberName: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
    marginRight: 6,
  },
  hostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 6,
  },
  hostBadgeText: {
    color: '#fbbf24',
    fontSize: 9,
    fontWeight: '800',
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  chatBox: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  chatNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  chatNoticeText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  chatBubble: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chatBubbleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatUsername: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#b45309',
  },
  chatTimestamp: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94a3b8',
  },
  chatMessageText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0f172a',
    lineHeight: 20,
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
  },
  chatInputField: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#f59e0b',
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#0f172a',
    fontSize: 13.5,
  },
  chatSendBtn: {
    backgroundColor: '#f59e0b',
    borderRadius: 12,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatLockedBanner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  chatLockedText: {
    color: '#f1f5f9',
    fontSize: 12.5,
    fontWeight: '600',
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
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 6,
    marginTop: 8,
    textTransform: 'uppercase',
  },
  inputField: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#ffffff',
    fontSize: 13.5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 14,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f8fafc',
  },
  modalCreateBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 10,
  },
  modalCreateBtnGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCreateBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  // Session Summary Modal styles
  summaryModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    justifyContent: 'flex-end',
  },
  summaryModalContent: {
    backgroundColor: '#0b1120',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  summaryHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  summaryBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  summaryBadgePillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#fbbf24',
    letterSpacing: 0.5,
  },
  summaryLoadingBox: {
    paddingVertical: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryLoadingText: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 12,
    fontWeight: '600',
  },
  summaryMainTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 4,
  },
  summarySubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 18,
  },
  summaryStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  summaryStatCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  summaryStatValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#00e5ff',
    marginBottom: 2,
  },
  summaryStatLabel: {
    fontSize: 10.5,
    color: '#64748b',
    textAlign: 'center',
    fontWeight: '600',
  },
  leaderboardCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  leaderboardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  leaderboardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  participantsBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  participantsBadgeText: {
    fontSize: 10.5,
    color: '#94a3b8',
    fontWeight: '600',
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  rankBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 10,
  },
  rankBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#fbbf24',
  },
  leaderboardAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  leaderboardAvatarText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  leaderboardName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#f8fafc',
    marginRight: 6,
  },
  youBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginRight: 4,
  },
  youBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#00e5ff',
  },
  hostBadgeSm: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  hostBadgeSmText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#fbbf24',
  },
  leaderboardTimeText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#00e5ff',
  },
  shareCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  shareCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  shareCardSub: {
    fontSize: 11.5,
    color: '#64748b',
    marginBottom: 10,
    lineHeight: 16,
  },
  shareQuoteBox: {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 12,
  },
  shareQuoteText: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
  },
  shareBtnsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  whatsappBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#25D366',
    borderRadius: 10,
    paddingVertical: 10,
  },
  whatsappBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  copyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  copyBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  summaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  summaryPrimaryBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1d4ed8',
    borderRadius: 12,
    paddingVertical: 12,
  },
  summaryPrimaryBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  summarySecondaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  summarySecondaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#94a3b8',
  },

  // Quiz Battle Styles (Website Parity)
  battleBtn: {
    backgroundColor: '#f59e0b',
  },
  battleBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  breakBattleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    marginTop: 12,
    marginBottom: 4,
  },
  breakBattleBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  breakBattleIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  breakBattleTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#fbbf24',
  },
  breakBattleSub: {
    fontSize: 11.5,
    color: '#cbd5e1',
    marginTop: 2,
    lineHeight: 16,
  },
  breakBattleLaunchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f59e0b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#f59e0b',
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  breakBattleLaunchBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  liveBattleBanner: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 12,
    marginBottom: 4,
  },
  liveBattleGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 14,
  },
  liveBattleTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  liveBattleSub: {
    fontSize: 11,
    color: '#fee2e2',
    marginTop: 2,
  },
  liveBattleJoinBadge: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 10,
  },
  liveBattleJoinBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#dc2626',
  },

  // Battle Config Modal
  battleModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    padding: 16,
  },
  battleModalContent: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    maxHeight: '90%',
  },
  battleModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  battleIconHeaderBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  battleModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#ffffff',
  },
  battleTabsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  battleTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 9,
  },
  battleTabBtnActive: {
    backgroundColor: '#334155',
  },
  battleTabBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  battleTabBtnTextActive: {
    color: '#ffffff',
  },
  pickerSelectorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 4,
  },
  pickerSelectorText: {
    fontSize: 13.5,
    color: '#f8fafc',
    fontWeight: '600',
    flex: 1,
  },
  helperText: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 8,
  },
  guardrailBanner: {
    flexDirection: 'row',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    marginBottom: 14,
  },
  guardrailText: {
    fontSize: 11.5,
    color: '#fde68a',
    lineHeight: 16,
    flex: 1,
  },
  battleModalFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    alignItems: 'center',
  },
  battleCancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  battleCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94a3b8',
  },
  battleStartSubmitBtn: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  battleStartGradient: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  battleStartSubmitText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },

  // Picker Modal
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    padding: 16,
  },
  pickerModalContent: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    maxHeight: '80%',
  },
  pickerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  pickerSearchInput: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 12,
  },
  pickerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  pickerItemRowSelected: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: 8,
  },
  pickerItemText: {
    fontSize: 13,
    color: '#cbd5e1',
    fontWeight: '600',
    flex: 1,
  },
  pickerItemTextSelected: {
    color: '#fbbf24',
    fontWeight: '800',
  },

  // Active Quiz Battle Modal
  quizBattleOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    justifyContent: 'center',
    padding: 14,
  },
  quizBattleCard: {
    backgroundColor: '#1e293b',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    maxHeight: '92%',
  },
  quizQuestionView: {
    flexShrink: 1,
  },
  quizTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  quizQNumPill: {
    backgroundColor: 'rgba(29, 78, 216, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  quizQNumPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#00e5ff',
  },
  quizTimerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  quizTimerDigits: {
    fontSize: 13,
    fontWeight: '900',
    color: '#f87171',
  },
  quizProgressBarTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  quizProgressBarFill: {
    height: '100%',
    backgroundColor: '#ef4444',
    borderRadius: 6,
  },
  quizQuestionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    lineHeight: 23,
    marginBottom: 18,
  },
  quizOptionsContainer: {
    gap: 10,
    marginBottom: 20,
  },
  quizOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  quizOptionBtnSelected: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderColor: '#00e5ff',
  },
  quizOptionLetterCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  quizOptionLetterCircleSelected: {
    backgroundColor: '#00e5ff',
  },
  quizOptionLetterText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#94a3b8',
  },
  quizOptionLetterTextSelected: {
    color: '#0f172a',
  },
  quizOptionText: {
    fontSize: 13,
    color: '#e2e8f0',
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
  quizOptionTextSelected: {
    color: '#ffffff',
    fontWeight: '700',
  },
  quizBottomRow: {
    marginTop: 4,
  },
  quizNextBtn: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  quizNextBtnDisabled: {
    opacity: 0.5,
  },
  quizNextGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  quizNextBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  quizWaitingView: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  quizWaitingTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 6,
  },
  quizWaitingSub: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 18,
  },
  quizResultsView: {
    flexShrink: 1,
  },
  resultsHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
  },
  resultsSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 3,
  },
  battleLeaderboardCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 18,
  },
  battleLeaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  battleRankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  battleRank1stBadge: {
    backgroundColor: '#fbbf24',
    paddingHorizontal: 6,
    width: 44,
  },
  battleRankText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94a3b8',
  },
  battleRank1stText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0f172a',
  },
  battleMemberName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  battleScoreBadge: {
    backgroundColor: 'rgba(29, 78, 216, 0.4)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  battleScoreBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#00e5ff',
  },
  battleAccText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
  },
  battleBreakdownBox: {
    flexDirection: 'row',
    gap: 4,
  },
  rightTag: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  rightTagText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#34d399',
  },
  wrongTag: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  wrongTagText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#f87171',
  },
  analysisSection: {
    marginBottom: 16,
  },
  analysisSectionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  questionAnalysisCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 12,
  },
  questionAnalysisTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  questionAnalysisQTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#f8fafc',
    flex: 1,
    marginRight: 8,
    lineHeight: 18,
  },
  ansPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  ansPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#34d399',
  },
  analysisOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 6,
  },
  analysisOptBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  analysisOptBadgeCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10b981',
  },
  analysisOptLetter: {
    fontSize: 11,
    fontWeight: '900',
    color: '#94a3b8',
    marginRight: 4,
  },
  analysisOptLetterCorrect: {
    color: '#34d399',
  },
  analysisOptText: {
    fontSize: 11,
    color: '#cbd5e1',
    fontWeight: '600',
  },
  analysisOptTextCorrect: {
    color: '#ffffff',
    fontWeight: '800',
  },
  explanationBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    padding: 8,
    borderRadius: 8,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
  },
  explanationText: {
    fontSize: 11.5,
    color: '#fef3c7',
    lineHeight: 16,
    flex: 1,
  },
  playerResponsesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  playerResponsesLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  playerAnsPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  playerAnsPillCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  playerAnsPillWrong: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  playerAnsPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  playerAnsPillCorrectText: {
    color: '#34d399',
  },
  playerAnsPillWrongText: {
    color: '#f87171',
  },
  closeBattleBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  closeBattleBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#cbd5e1',
  },
  memberStatusBox: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    paddingHorizontal: 8,
  },
  memberStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 24,
  },
  memberStatusPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#e2e8f0',
    textAlign: 'center',
  },
});
