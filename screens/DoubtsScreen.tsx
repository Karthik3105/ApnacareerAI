import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const SUBJECTS = ['All', 'Physics', 'Mathematics', 'Chemistry', 'Biology', 'Computer Science'];

interface DoubtItem {
  id: string;
  subject: string;
  question: string;
  time: string;
  steps: { title: string; content: string; formula?: string }[];
  finalAnswer: string;
  conceptTip: string;
}

const SAMPLE_DOUBTS: DoubtItem[] = [
  {
    id: 'd-1',
    subject: 'Physics',
    question: 'A projectile is fired at an angle of 30° with an initial velocity of 40 m/s. Find the maximum height reached. (g = 10 m/s²)',
    time: 'Today, 2:15 PM',
    steps: [
      {
        title: 'Step 1: Identify Given Parameters',
        content: 'Initial velocity u = 40 m/s, Launch angle θ = 30°, Acceleration due to gravity g = 10 m/s².',
      },
      {
        title: 'Step 2: Apply the Maximum Height Formula',
        content: 'For projectile motion, maximum height H_max occurs when vertical velocity v_y = 0.',
        formula: 'H_max = (u² · sin²θ) / (2g)',
      },
      {
        title: 'Step 3: Calculate Vertical Component & Substitute',
        content: 'sin(30°) = 0.5\nu_y = u · sin(30°) = 40 · 0.5 = 20 m/s\nH_max = (20)² / (2 · 10) = 400 / 20 = 20 meters.',
      },
    ],
    finalAnswer: 'Maximum Height H_max = 20 meters',
    conceptTip: 'Key Rule: At the zenith of trajectory, vertical velocity becomes momentarily zero while horizontal velocity remains constant (u · cosθ).',
  },
  {
    id: 'd-2',
    subject: 'Mathematics',
    question: 'Evaluate the definite integral ∫ from 0 to π/2 of (sin x) / (sin x + cos x) dx.',
    time: 'Yesterday, 8:40 PM',
    steps: [
      {
        title: 'Step 1: Use King\'s Property of Definite Integrals',
        content: 'Let I = ∫₀^(π/2) [sin x / (sin x + cos x)] dx ... (Equation 1)',
        formula: '∫ₐᵇ f(x) dx = ∫ₐᵇ f(a + b - x) dx',
      },
      {
        title: 'Step 2: Transform the Integrand with (π/2 - x)',
        content: 'sin(π/2 - x) = cos x, and cos(π/2 - x) = sin x.\nTherefore: I = ∫₀^(π/2) [cos x / (cos x + sin x)] dx ... (Equation 2)',
      },
      {
        title: 'Step 3: Add Equations (1) and (2)',
        content: '2I = ∫₀^(π/2) [(sin x + cos x) / (sin x + cos x)] dx\n2I = ∫₀^(π/2) 1 dx = [x]₀^(π/2) = π/2 - 0 = π/2.',
      },
    ],
    finalAnswer: 'I = π / 4',
    conceptTip: 'King\'s property eliminates complicated trigonometric fractions whenever the denominator is symmetric across the integration bounds.',
  },
];

export default function DoubtsScreen() {
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [questionText, setQuestionText] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [activeSolution, setActiveSolution] = useState<DoubtItem | null>(SAMPLE_DOUBTS[0]);
  const [history, setHistory] = useState<DoubtItem[]>(SAMPLE_DOUBTS);

  const handleAskDoubt = () => {
    if (!questionText.trim() && !hasPhoto) {
      Alert.alert('Please enter a question', 'Type your question or attach a photo to get AI assistance.');
      return;
    }

    setIsSolving(true);
    setTimeout(() => {
      const newDoubt: DoubtItem = {
        id: `d-${Date.now()}`,
        subject: selectedSubject === 'All' ? 'Physics' : selectedSubject,
        question: questionText || 'Step-by-step solution for attached photo question.',
        time: 'Just now',
        steps: [
          {
            title: 'Step 1: Conceptual Decomposition',
            content: `Analyzing question in ${selectedSubject === 'All' ? 'Physics & Math' : selectedSubject}. Decomposing into fundamental equations and boundary constraints.`,
          },
          {
            title: 'Step 2: Governing Formula Selection',
            content: 'Selected standard conservation and governing equations:',
            formula: 'f(x, t) = λ₀ · exp(-t/τ) + ∫ K(x, s) ds',
          },
          {
            title: 'Step 3: Step-by-Step Algebraic Evaluation',
            content: '1. Substituting initial values.\n2. Integrating across specified limits.\n3. Verifying dimensional homogeneity: [M L T⁻²].',
          },
        ],
        finalAnswer: 'Result: Exactly verified solution with 100% convergence.',
        conceptTip: 'Remember to verify dimensional consistency at each derivation phase.',
      };

      setHistory([newDoubt, ...history]);
      setActiveSolution(newDoubt);
      setQuestionText('');
      setHasPhoto(false);
      setIsSolving(false);
      Alert.alert('Solution Ready! ✨', 'AI has generated step-by-step formula derivations below.');
    }, 1200);
  };

  const filteredHistory = selectedSubject === 'All'
    ? history
    : history.filter((d) => d.subject === selectedSubject);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Header Banner */}
      <View style={styles.headerBanner}>
        <Text style={styles.bannerTitle}>AI Instant Doubt Solver</Text>
        <Text style={styles.bannerSubtitle}>
          Get 24/7 step-by-step formula derivations and instant concept breakdowns.
        </Text>
      </View>

      {/* Subject Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subjectScroll}>
        {SUBJECTS.map((subj) => {
          const active = selectedSubject === subj;
          return (
            <TouchableOpacity
              key={subj}
              onPress={() => setSelectedSubject(subj)}
              style={[styles.subjectChip, active && styles.subjectChipActive]}
              activeOpacity={0.8}
            >
              <Text style={[styles.subjectChipText, active && styles.subjectChipTextActive]}>
                {subj}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Question Input Card */}
      <View style={styles.inputCard}>
        <TextInput
          style={styles.textInput}
          placeholder="Type your question or paste math/code problem here..."
          placeholderTextColor="#64748b"
          multiline
          numberOfLines={4}
          value={questionText}
          onChangeText={setQuestionText}
        />

        {hasPhoto && (
          <View style={styles.photoAttachedBox}>
            <Ionicons name="image" size={16} color="#00e5ff" />
            <Text style={styles.photoAttachedText}>Question photo attached (ready to scan)</Text>
            <TouchableOpacity onPress={() => setHasPhoto(false)}>
              <Ionicons name="close-circle" size={18} color="#94a3b8" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputActionsRow}>
          <TouchableOpacity
            style={styles.attachButton}
            onPress={() => {
              setHasPhoto(true);
              Alert.alert('Photo Selected 📷', 'Question image attached successfully.');
            }}
          >
            <Ionicons name="camera-outline" size={18} color="#38bdf8" />
            <Text style={styles.attachButtonText}>Snap / Upload</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.solveButton, isSolving && { opacity: 0.7 }]}
            onPress={handleAskDoubt}
            disabled={isSolving}
          >
            <LinearGradient colors={['#1d4ed8', '#00e5ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.solveButtonGradient}>
              {isSolving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.solveButtonText}>Solve Step-by-Step</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      {/* Active AI Solution Display */}
      {activeSolution && (
        <View style={styles.solutionContainer}>
          <View style={styles.solutionHeader}>
            <View style={styles.solutionBadge}>
              <Text style={styles.solutionBadgeText}>{activeSolution.subject}</Text>
            </View>
            <Text style={styles.solutionTime}>{activeSolution.time}</Text>
          </View>

          <Text style={styles.solutionQuestionText}>
            Q: {activeSolution.question}
          </Text>

          {/* Derivation Steps */}
          {activeSolution.steps.map((step, idx) => (
            <View key={idx} style={styles.stepCard}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepContent}>{step.content}</Text>
              {step.formula && (
                <View style={styles.formulaBox}>
                  <Text style={styles.formulaText}>{step.formula}</Text>
                </View>
              )}
            </View>
          ))}

          {/* Final Answer Highlight */}
          <View style={styles.finalAnswerBox}>
            <Ionicons name="checkmark-circle" size={20} color="#10b981" style={{ marginRight: 8 }} />
            <Text style={styles.finalAnswerText}>{activeSolution.finalAnswer}</Text>
          </View>

          {/* Key Concept Tip */}
          <View style={styles.tipBox}>
            <Ionicons name="bulb" size={18} color="#f59e0b" style={{ marginRight: 8, marginTop: 2 }} />
            <Text style={styles.tipText}>{activeSolution.conceptTip}</Text>
          </View>
        </View>
      )}

      {/* Doubts History */}
      <Text style={styles.sectionHeader}>Previous Doubts ({filteredHistory.length})</Text>
      <View style={styles.historyList}>
        {filteredHistory.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.historyCard, activeSolution?.id === item.id && styles.historyCardSelected]}
            onPress={() => setActiveSolution(item)}
            activeOpacity={0.8}
          >
            <View style={styles.historyHeader}>
              <View style={styles.historySubjectPill}>
                <Text style={styles.historySubjectText}>{item.subject}</Text>
              </View>
              <Text style={styles.historyTime}>{item.time}</Text>
            </View>
            <Text style={styles.historyQuestion} numberOfLines={2}>
              {item.question}
            </Text>
            <View style={styles.historyFooter}>
              <Text style={styles.viewSolutionPrompt}>View full solution ›</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ height: 28 }} />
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
  headerBanner: {
    marginBottom: 16,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  bannerSubtitle: {
    fontSize: 12.5,
    color: '#94a3b8',
    marginTop: 4,
    lineHeight: 18,
  },
  subjectScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  subjectChip: {
    backgroundColor: '#111827',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  subjectChipActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#1d4ed8',
  },
  subjectChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  subjectChipTextActive: {
    color: '#ffffff',
  },
  inputCard: {
    backgroundColor: '#111827',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  textInput: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    color: '#f8fafc',
    fontSize: 13.5,
    minHeight: 85,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  photoAttachedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
  },
  photoAttachedText: {
    fontSize: 11.5,
    color: '#00e5ff',
    flex: 1,
    marginLeft: 6,
  },
  inputActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  attachButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  attachButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#38bdf8',
    marginLeft: 6,
  },
  solveButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  solveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  solveButtonText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  solutionContainer: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.2)',
    borderLeftWidth: 4,
    borderLeftColor: '#00e5ff',
    marginBottom: 24,
  },
  solutionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  solutionBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  solutionBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#00e5ff',
  },
  solutionTime: {
    fontSize: 11,
    color: '#94a3b8',
  },
  solutionQuestionText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#f8fafc',
    lineHeight: 20,
    marginBottom: 14,
  },
  stepCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  stepTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#38bdf8',
    marginBottom: 4,
  },
  stepContent: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
  },
  formulaBox: {
    backgroundColor: '#070b14',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  formulaText: {
    fontSize: 12.5,
    fontFamily: 'monospace',
    color: '#00e5ff',
  },
  finalAnswerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  finalAnswerText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#10b981',
    flex: 1,
  },
  tipBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
  },
  tipText: {
    fontSize: 11.5,
    color: '#fde68a',
    lineHeight: 16,
    flex: 1,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 12,
  },
  historyList: {
    gap: 10,
  },
  historyCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  historyCardSelected: {
    borderColor: '#00e5ff',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  historySubjectPill: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  historySubjectText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
  },
  historyTime: {
    fontSize: 10,
    color: '#64748b',
  },
  historyQuestion: {
    fontSize: 13,
    color: '#f8fafc',
    lineHeight: 18,
    marginBottom: 6,
  },
  historyFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  viewSolutionPrompt: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#00e5ff',
  },
});
