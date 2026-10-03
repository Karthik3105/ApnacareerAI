import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import ScreenBackground from '../components/ScreenBackground';
import {
  documentService,
  UnifiedDocumentAnalysisResult,
  AnalyzedDocHistoryItem,
} from '../services/documentService';

export default function DocumentAnalyzeScreen() {
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size?: number;
    uri: string;
    mimeType?: string;
  } | null>(null);

  // Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<UnifiedDocumentAnalysisResult | null>(null);

  // Extracted Content Toggle
  const [showExtractedText, setShowExtractedText] = useState(true);

  // History State
  const [history, setHistory] = useState<AnalyzedDocHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const items = await documentService.fetchHistory();
      setHistory(items);
    } catch (e) {
      console.warn('Error loading doc history:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  // 1. Pick document from device storage
  const handlePickDocument = async () => {
    try {
      const pickResult = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'text/plain',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
        copyToCacheDirectory: true,
      });

      if (!pickResult.canceled && pickResult.assets && pickResult.assets.length > 0) {
        const file = pickResult.assets[0];
        setSelectedFile({
          name: file.name,
          size: file.size,
          uri: file.uri,
          mimeType: file.mimeType,
        });
      }
    } catch (e) {
      Alert.alert('File Picker', 'Unable to select document. Please try again.');
    }
  };

  // 2. Perform AI Analysis on attached document
  const handleAnalyze = async () => {
    if (!selectedFile) {
      Alert.alert('Document Required', 'Please tap the upload box to attach a PDF, Word, or Resume document first.');
      return;
    }

    try {
      setIsAnalyzing(true);
      const res = await documentService.analyzeDocument(selectedFile.name, selectedFile.uri);
      setResult(res);
    } catch (e: any) {
      Alert.alert('Analysis Failed', e.message || 'Unable to process attached document. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Simple Markdown-like Renderer for AI Analysis Text
  const renderFormattedAnalysis = (rawText: string) => {
    const lines = rawText.split('\n');
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return <View key={idx} style={{ height: 6 }} />;
      }

      if (trimmed.startsWith('### ')) {
        return (
          <Text key={idx} style={styles.analysisHeading3}>
            {trimmed.replace('### ', '')}
          </Text>
        );
      }

      if (trimmed.startsWith('---')) {
        return <View key={idx} style={styles.analysisDivider} />;
      }

      if (trimmed.startsWith('$$\\text{') || (trimmed.startsWith('$$') && trimmed.endsWith('$$'))) {
        return (
          <View key={idx} style={styles.mathBox}>
            <Text style={styles.mathText}>{trimmed.replace(/\$\$/g, '')}</Text>
          </View>
        );
      }

      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return (
          <View key={idx} style={styles.bulletRow}>
            <Text style={styles.bulletSymbol}>•</Text>
            <Text style={styles.bulletText}>{trimmed.replace(/^[-*]\s*/, '')}</Text>
          </View>
        );
      }

      if (/^\d+\.\s/.test(trimmed)) {
        return (
          <View key={idx} style={styles.numberedRow}>
            <Text style={styles.numberedText}>{trimmed}</Text>
          </View>
        );
      }

      return (
        <Text key={idx} style={styles.analysisParagraph}>
          {trimmed}
        </Text>
      );
    });
  };

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons name="file-document-edit-outline" size={28} color="#00e5ff" />
            <Text style={styles.title}>AI Document Analyzer</Text>
          </View>
          <Text style={styles.subtitle}>
            Upload any PDF, document, or resume for deep text extraction and comprehensive AI analysis.
          </Text>
        </View>

        {/* Upload & Action Card */}
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Upload / Attach Document</Text>

          {!selectedFile ? (
            <TouchableOpacity style={styles.uploadDropzone} onPress={handlePickDocument} activeOpacity={0.8}>
              <View style={styles.uploadIconCircle}>
                <Ionicons name="cloud-upload" size={30} color="#00e5ff" />
              </View>
              <Text style={styles.uploadDropzoneTitle}>Tap to Select & Attach Document</Text>
              <Text style={styles.uploadDropzoneSub}>
                Supports PDF, DOCX, DOC, and Text files
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.selectedFileCard}>
              <View style={styles.fileIconBox}>
                <MaterialCommunityIcons
                  name={
                    selectedFile.name.endsWith('.pdf')
                      ? 'file-pdf-box'
                      : selectedFile.name.endsWith('.docx') || selectedFile.name.endsWith('.doc')
                      ? 'file-word-box'
                      : 'file-document-outline'
                  }
                  size={30}
                  color="#00e5ff"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.selectedFileName} numberOfLines={1}>
                  {selectedFile.name}
                </Text>
                <View style={styles.fileMetaRow}>
                  <Text style={styles.selectedFileSize}>
                    {Math.round((selectedFile.size || 0) / 1024)} KB
                  </Text>
                  <View style={styles.readyBadge}>
                    <Text style={styles.readyBadgeText}>✓ Document Attached</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity onPress={handlePickDocument} style={styles.fileActionBtn} accessibilityLabel="Change Document">
                <Ionicons name="swap-horizontal" size={18} color="#00e5ff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setSelectedFile(null)} style={styles.fileActionBtn} accessibilityLabel="Remove Document">
                <Ionicons name="close" size={18} color="#f87171" />
              </TouchableOpacity>
            </View>
          )}

          {/* Submit Action Button */}
          <TouchableOpacity
            style={[styles.analyzeBtn, isAnalyzing && { opacity: 0.7 }]}
            onPress={handleAnalyze}
            disabled={isAnalyzing}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#1d4ed8', '#00e5ff']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.analyzeBtnGradient}
            >
              {isAnalyzing ? (
                <View style={styles.analyzingRow}>
                  <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={styles.analyzeBtnText}>AI Models Extracting & Analyzing Document...</Text>
                </View>
              ) : (
                <>
                  <MaterialCommunityIcons name="lightning-bolt" size={20} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.analyzeBtnText}>Run AI Document Analysis</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* ======================================================== */}
        {/* COMPREHENSIVE AI EXTRACTION RESULTS */}
        {/* ======================================================== */}
        {result && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View style={styles.resultBadge}>
                <Ionicons name="sparkles" size={14} color="#10b981" style={{ marginRight: 4 }} />
                <Text style={styles.resultBadgeText}>Document Analysis Complete</Text>
              </View>
              <Text style={styles.resultDateText}>📅 {result.date}</Text>
            </View>

            <Text style={styles.resultDocTitle}>{result.documentTitle}</Text>

            {/* 1. EXTRACTED DOCUMENT CONTENT (Viewer Box) */}
            <View style={styles.sectionBox}>
              <TouchableOpacity
                style={styles.extractedHeaderBtn}
                onPress={() => setShowExtractedText(!showExtractedText)}
                activeOpacity={0.8}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MaterialCommunityIcons name="file-document-outline" size={18} color="#00e5ff" />
                  <Text style={styles.sectionBoxHeading}>Extracted Document Content</Text>
                  <View style={styles.wordCountBadge}>
                    <Text style={styles.wordCountText}>{result.wordCount} words</Text>
                  </View>
                </View>
                <Ionicons
                  name={showExtractedText ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color="#94a3b8"
                />
              </TouchableOpacity>

              {showExtractedText && (
                <View style={styles.extractedContentBox}>
                  <ScrollView nestedScrollEnabled style={styles.extractedScroll} showsVerticalScrollIndicator={true}>
                    <Text style={styles.extractedTextContent}>{result.extractedText}</Text>
                  </ScrollView>
                </View>
              )}
            </View>

            {/* 2. AI DOCUMENT ANALYSIS */}
            <View style={styles.sectionBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <MaterialCommunityIcons name="robot-excited-outline" size={18} color="#00e5ff" />
                <Text style={styles.sectionBoxHeading}>AI Document Analysis</Text>
              </View>
              <View style={styles.analysisBody}>
                {renderFormattedAnalysis(result.aiAnalysis)}
              </View>
            </View>
          </View>
        )}

        {/* ======================================================== */}
        {/* RECENTLY ANALYZED DOCUMENTS */}
        {/* ======================================================== */}
        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyTitle}>Recently Analyzed Documents</Text>
            {loadingHistory && <ActivityIndicator size="small" color="#00e5ff" />}
          </View>

          {history.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.historyCard}
              onPress={() => {
                setSelectedFile({
                  name: item.title,
                  size: 245000,
                  uri: '',
                });
                handleAnalyze();
              }}
              activeOpacity={0.8}
            >
              <View style={styles.historyIconBox}>
                <MaterialCommunityIcons name="file-check-outline" size={20} color="#10b981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.historyDocTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.historyDocPreview} numberOfLines={2}>
                  {item.preview}
                </Text>
                <View style={styles.historyMetaRow}>
                  <Text style={styles.historyDateText}>📅 {item.date}</Text>
                  <View style={styles.historyModeTag}>
                    <Text style={styles.historyModeTagText}>{item.docType.toUpperCase()}</Text>
                  </View>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#64748b" />
            </TouchableOpacity>
          ))}
        </View>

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
    paddingTop: 84,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 16,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38bdf8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  uploadDropzone: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 229, 255, 0.05)',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(0, 229, 255, 0.4)',
    borderRadius: 14,
    paddingVertical: 28,
    paddingHorizontal: 16,
    marginVertical: 4,
  },
  uploadIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  uploadDropzoneTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  uploadDropzoneSub: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 17,
  },
  selectedFileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
    gap: 10,
    marginVertical: 4,
  },
  fileIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedFileName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  fileMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  selectedFileSize: {
    fontSize: 11,
    color: '#94a3b8',
  },
  readyBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  readyBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10b981',
  },
  fileActionBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  analyzeBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  analyzeBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
  },
  analyzingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  analyzeBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  resultCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    marginBottom: 16,
    gap: 10,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  resultBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10b981',
  },
  resultDateText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  resultDocTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  sectionBox: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  sectionBoxHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  extractedHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wordCountBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  wordCountText: {
    fontSize: 10,
    color: '#00e5ff',
    fontWeight: '700',
  },
  extractedContentBox: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    padding: 10,
    marginTop: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  extractedScroll: {
    maxHeight: 190,
  },
  extractedTextContent: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
    fontFamily: 'monospace',
  },
  analysisBody: {
    gap: 4,
    marginTop: 4,
  },
  analysisHeading3: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#00e5ff',
    marginTop: 6,
    marginBottom: 2,
  },
  analysisDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 6,
  },
  analysisParagraph: {
    fontSize: 12.5,
    color: '#e2e8f0',
    lineHeight: 19,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginVertical: 1.5,
  },
  bulletSymbol: {
    fontSize: 14,
    color: '#38bdf8',
    lineHeight: 18,
  },
  bulletText: {
    fontSize: 12.5,
    color: '#cbd5e1',
    flex: 1,
    lineHeight: 18,
  },
  numberedRow: {
    marginVertical: 3,
    backgroundColor: '#0f172a',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  numberedText: {
    fontSize: 12.5,
    color: '#e2e8f0',
    lineHeight: 18,
  },
  mathBox: {
    backgroundColor: '#0f172a',
    padding: 8,
    borderRadius: 8,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
  },
  mathText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00e5ff',
    fontFamily: 'monospace',
  },
  historySection: {
    gap: 8,
  },
  historyHeader: {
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
  historyCard: {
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
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyDocTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  historyDocPreview: {
    fontSize: 11.5,
    color: '#94a3b8',
    marginTop: 2,
    lineHeight: 16,
  },
  historyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  historyDateText: {
    fontSize: 10.5,
    color: '#64748b',
  },
  historyModeTag: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  historyModeTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#00e5ff',
  },
});
