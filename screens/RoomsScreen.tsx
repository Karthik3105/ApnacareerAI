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
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import {
  roomsService,
  RoomHeartbeatState,
  RoomChatMessage,
} from '../services/roomsService';

interface RoomsScreenProps {
  onNavigateTab?: (tabId: string) => void;
}

export default function RoomsScreen({ onNavigateTab }: RoomsScreenProps = {}) {
  // Navigation inside Rooms: 'lobby' or 'room'
  const [currentView, setCurrentView] = useState<'lobby' | 'room'>('lobby');
  const [activeRoomCode, setActiveRoomCode] = useState<string>('426DAY');
  const [roomName, setRoomName] = useState('JEE Physics Champions');

  // Lobby States
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [createModalVisible, setCreateModalVisible] = useState(false);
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
  const timerIntervalRef = useRef<any>(null);

  // Chat States
  const [messages, setMessages] = useState<RoomChatMessage[]>([
    { username: 'System', message: 'Welcome to the peer study room! Tap Start Timer to begin deep work.', timestamp: 'Just now', is_system: true },
  ]);
  const [chatInput, setChatInput] = useState('');

  // 1. Polling Heartbeat when in active room
  useEffect(() => {
    let interval: any = null;
    if (currentView === 'room' && activeRoomCode) {
      const poll = async () => {
        try {
          const state = await roomsService.fetchHeartbeat(activeRoomCode);
          setRoomState(state);
        } catch (e) {
          // ignore error
        }
      };
      poll();
      interval = setInterval(poll, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentView, activeRoomCode]);

  // 2. Timer Tick
  useEffect(() => {
    if (isTimerRunning) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            setIsTimerRunning(false);
            Alert.alert('Study Sprint Complete! 🏆', 'Great focus! Take a 5-minute break.');
            return 25 * 60;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isTimerRunning]);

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
      setTimerSeconds((parseInt(newDurationMins, 10) || 25) * 60);
      setCreateModalVisible(false);
      setCurrentView('room');
      Alert.alert('Room Created! 🚀', `Room Code: ${res.roomCode}\nShare this code with your friends to study together.`);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Unable to create room.');
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinByCode = async () => {
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length !== 6) {
      Alert.alert('Invalid Code', 'Please enter a valid 6-character room code.');
      return;
    }

    setActiveRoomCode(code);
    setRoomName(`Study Room (${code})`);
    setCurrentView('room');
    setJoinCodeInput('');
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const msgText = chatInput.trim();
    setChatInput('');

    const newMsg: RoomChatMessage = {
      username: 'You',
      message: msgText,
      timestamp: 'Now',
    };
    setMessages((prev) => [...prev, newMsg]);

    await roomsService.sendMessage(activeRoomCode, msgText);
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

          {/* RECENT / ACTIVE ROOMS */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Active Study Rooms</Text>
          </View>

          <View style={styles.roomsList}>
            <TouchableOpacity
              style={styles.roomItem}
              onPress={() => {
                setActiveRoomCode('426DAY');
                setRoomName('JEE Physics Champions');
                setCurrentView('room');
              }}
            >
              <View style={styles.roomItemLeft}>
                <View style={styles.roomCodeBadge}>
                  <Text style={styles.roomCodeBadgeText}>426DAY</Text>
                </View>
                <View style={{ marginLeft: 12 }}>
                  <Text style={styles.roomItemName}>JEE Physics Champions</Text>
                  <Text style={styles.roomItemTopic}>Electromagnetism & Circuits • 25m Timer</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#00e5ff" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.roomItem}
              onPress={() => {
                setActiveRoomCode('991NEET');
                setRoomName('NEET Biology Sprint');
                setCurrentView('room');
              }}
            >
              <View style={styles.roomItemLeft}>
                <View style={[styles.roomCodeBadge, { borderColor: '#10b981' }]}>
                  <Text style={[styles.roomCodeBadgeText, { color: '#10b981' }]}>NEET24</Text>
                </View>
                <View style={{ marginLeft: 12 }}>
                  <Text style={styles.roomItemName}>NEET Biology Sprint</Text>
                  <Text style={styles.roomItemTopic}>Human Physiology • 30m Timer</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#00e5ff" />
            </TouchableOpacity>
          </View>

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
              <Text style={styles.roomCodeLabel}>CODE: </Text>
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
              {isTimerRunning ? '🔥 DEEP FOCUS IN PROGRESS' : 'PAUSED - READY TO SPRINT'}
            </Text>
            <Text style={styles.timerBigDigits}>{formatTimer(timerSeconds)}</Text>

            <View style={styles.timerBtnsRow}>
              <TouchableOpacity
                style={[styles.timerControlBtn, isTimerRunning && styles.timerControlBtnActive]}
                onPress={() => {
                  setIsTimerRunning(!isTimerRunning);
                  if (!isTimerRunning) roomsService.startTimer(activeRoomCode);
                }}
              >
                <Ionicons name={isTimerRunning ? 'pause' : 'play'} size={20} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.timerControlBtnText}>{isTimerRunning ? 'Pause' : 'Start Focus'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.timerResetBtn}
                onPress={() => {
                  setIsTimerRunning(false);
                  setTimerSeconds(25 * 60);
                }}
              >
                <Ionicons name="refresh" size={18} color="#00e5ff" />
              </TouchableOpacity>
            </View>
          </LinearGradient>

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

          {/* Live Room Chat */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Study Chat & Questions</Text>
          </View>
          <View style={styles.chatBox}>
            <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
              {messages.map((msg, i) => (
                <View key={i} style={styles.chatBubble}>
                  <Text style={styles.chatUsername}>{msg.username}:</Text>
                  <Text style={styles.chatMessageText}>{msg.message}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.chatInputRow}>
              <TextInput
                style={styles.chatInputField}
                placeholder="Ask peers or share notes..."
                placeholderTextColor="#64748b"
                value={chatInput}
                onChangeText={setChatInput}
              />
              <TouchableOpacity style={styles.chatSendBtn} onPress={handleSendMessage}>
                <Ionicons name="send" size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      )}

      {/* CREATE ROOM MODAL */}
      <Modal visible={createModalVisible} animationType="slide" transparent>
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
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  roomsList: {
    gap: 10,
    marginBottom: 24,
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
  roomCodeLabel: {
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
    gap: 12,
  },
  timerControlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 12,
  },
  timerControlBtnActive: {
    backgroundColor: '#ef4444',
  },
  timerControlBtnText: {
    color: '#ffffff',
    fontSize: 13,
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
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  chatBubble: {
    marginBottom: 8,
  },
  chatUsername: {
    fontSize: 11,
    fontWeight: '700',
    color: '#00e5ff',
  },
  chatMessageText: {
    fontSize: 12.5,
    color: '#e2e8f0',
    marginTop: 1,
  },
  chatInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 10,
  },
  chatInputField: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#ffffff',
    fontSize: 12.5,
  },
  chatSendBtn: {
    backgroundColor: '#1d4ed8',
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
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
});
