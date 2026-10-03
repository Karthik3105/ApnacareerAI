import React, { useState, useEffect } from 'react';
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
  BackHandler,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { engagementService, NoteItem } from '../services/engagementService';

const COLOR_OPTIONS = [
  '#1e293b', // Slate / Dark
  '#172554', // Navy Blue
  '#064e3b', // Emerald Green
  '#701a75', // Purple
  '#78350f', // Amber / Bronze
];

const TAG_FILTERS = ['All', 'Physics', 'Chemistry', 'Mathematics', 'Formulas', 'General'];

const getCardBgColor = (col?: string) => {
  if (!col) return '#1e293b';
  const c = col.trim().toLowerCase();
  if (
    c === '#ffffff' ||
    c === '#fff' ||
    c === 'white' ||
    c === '#f8fafc' ||
    c === '#f1f5f9' ||
    c === '#e2e8f0' ||
    c.startsWith('#f') ||
    c.startsWith('#e') ||
    c.includes('255, 255, 255') ||
    c === 'transparent'
  ) {
    return '#1e293b';
  }
  return col;
};

export default function NotesScreen() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState('All');

  // Modal State for New Note
  const [modalVisible, setModalVisible] = useState(false);

  // Dismiss modal on back press
  useEffect(() => {
    if (!modalVisible) return;

    const onBackPress = () => {
      setModalVisible(false);
      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [modalVisible]);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('Physics, Formulas');
  const [newColor, setNewColor] = useState('#1e293b');
  const [savingNote, setSavingNote] = useState(false);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const fetched = await engagementService.fetchNotes();
      setNotes(fetched);
    } catch (e) {
      console.warn('Failed to load notes:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  const handleCreateNote = async () => {
    if (!newContent.trim()) {
      Alert.alert('Content Required', 'Please enter some study notes or formulas.');
      return;
    }

    try {
      setSavingNote(true);
      const created = await engagementService.createNote({
        title: newTitle.trim() || 'Quick Study Note',
        content: newContent.trim(),
        tags: newTags.trim() || 'General',
        color: newColor,
      });

      setNotes((prev) => [created, ...prev]);
      setModalVisible(false);
      setNewTitle('');
      setNewContent('');
      Alert.alert('Note Saved! 📝', 'Your note has been synced to your ApnaCareerAI account.');
    } catch (e: any) {
      Alert.alert('Save Notice', e.message || 'Failed to save note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleTogglePin = async (id: number) => {
    try {
      const isPinned = await engagementService.togglePinNote(id);
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isPinned } : n))
      );
    } catch (e) {
      console.warn('Failed to toggle pin:', e);
    }
  };

  const handleDeleteNote = (id: number) => {
    Alert.alert('Delete Note', 'Are you sure you want to remove this study note?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await engagementService.deleteNote(id);
            setNotes((prev) => prev.filter((n) => n.id !== id));
          } catch (e) {
            console.warn('Failed to delete note:', e);
          }
        },
      },
    ]);
  };

  const filteredNotes = notes.filter((n) => {
    const matchesQuery =
      searchQuery === '' ||
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.tags.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTag =
      activeTag === 'All' ||
      n.tags.toLowerCase().includes(activeTag.toLowerCase());

    return matchesQuery && matchesTag;
  });

  // Sort pinned first
  const sortedNotes = [...filteredNotes].sort((a, b) => {
    if (a.isPinned === b.isPinned) return 0;
    return a.isPinned ? -1 : 1;
  });

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Notes & Bookmarks</Text>
            <Text style={styles.headerSub}>Saved formulas, quick concepts, and study notes</Text>
          </View>

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#1d4ed8', '#00e5ff']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.addBtnGradient}
            >
              <Ionicons name="add" size={20} color="#ffffff" />
              <Text style={styles.addBtnText}>New Note</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#64748b" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes, formulas, or tags..."
            placeholderTextColor="#64748b"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>

        {/* Tag Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tagFiltersRow}
        >
          {TAG_FILTERS.map((tag) => (
            <TouchableOpacity
              key={tag}
              style={[styles.tagPill, activeTag === tag && styles.tagPillActive]}
              onPress={() => setActiveTag(tag)}
            >
              <Text style={[styles.tagPillText, activeTag === tag && styles.tagPillTextActive]}>
                {tag}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Notes Content */}
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#00e5ff" />
            <Text style={styles.loadingText}>Fetching your saved notes...</Text>
          </View>
        ) : sortedNotes.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={48} color="#64748b" style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No Notes Found</Text>
            <Text style={styles.emptySub}>
              {searchQuery
                ? 'No notes match your search criteria.'
                : 'Create your first study note, formula revision, or bookmarks!'}
            </Text>
            <TouchableOpacity
              style={styles.emptyAddBtn}
              onPress={() => setModalVisible(true)}
            >
              <Text style={styles.emptyAddBtnText}>+ Create a Note</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.notesList}>
            {sortedNotes.map((note) => (
              <View
                key={note.id}
                style={[
                  styles.noteCard,
                  { backgroundColor: getCardBgColor(note.color) },
                  note.isPinned && styles.noteCardPinned,
                ]}
              >
                {/* Note Top Bar */}
                <View style={styles.noteTopBar}>
                  <Text style={styles.noteTitle} numberOfLines={1}>
                    {note.title}
                  </Text>
                  <View style={styles.noteActions}>
                    <TouchableOpacity
                      style={styles.noteActionIcon}
                      onPress={() => handleTogglePin(note.id)}
                    >
                      <Ionicons
                        name={note.isPinned ? 'pin' : 'pin-outline'}
                        size={18}
                        color={note.isPinned ? '#fbbf24' : '#94a3b8'}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.noteActionIcon}
                      onPress={() => handleDeleteNote(note.id)}
                    >
                      <Ionicons name="trash-outline" size={17} color="#f87171" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Note Body */}
                <Text style={styles.noteContentText}>{note.content}</Text>

                {/* Note Footer: Tags */}
                <View style={styles.noteFooter}>
                  <View style={styles.tagsWrapper}>
                    {note.tags
                      .split(',')
                      .map((t) => t.trim())
                      .filter((t) => t.length > 0)
                      .map((tagText, idx) => (
                        <View key={idx} style={styles.noteTagBadge}>
                          <Text style={styles.noteTagBadgeText}>#{tagText}</Text>
                        </View>
                      ))}
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* CREATE NEW NOTE MODAL */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Study Note</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Title</Text>
            <TextInput
              style={styles.inputField}
              placeholder="e.g. Modern Physics Formulas"
              placeholderTextColor="#64748b"
              value={newTitle}
              onChangeText={setNewTitle}
            />

            <Text style={styles.inputLabel}>Content / Notes</Text>
            <TextInput
              style={[styles.inputField, { height: 100, textAlignVertical: 'top' }]}
              placeholder="Write formulas, definitions, key tips..."
              placeholderTextColor="#64748b"
              multiline
              value={newContent}
              onChangeText={setNewContent}
            />

            <Text style={styles.inputLabel}>Tags (comma-separated)</Text>
            <TextInput
              style={styles.inputField}
              placeholder="Physics, Optics, JEE 2026"
              placeholderTextColor="#64748b"
              value={newTags}
              onChangeText={setNewTags}
            />

            {/* Color Palette */}
            <Text style={styles.inputLabel}>Card Color</Text>
            <View style={styles.colorRow}>
              {COLOR_OPTIONS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    newColor === c && styles.colorDotActive,
                  ]}
                  onPress={() => setNewColor(c)}
                />
              ))}
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleCreateNote}
              disabled={savingNote}
            >
              <LinearGradient
                colors={['#1d4ed8', '#00e5ff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.saveBtnGradient}
              >
                {savingNote ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Note to Account</Text>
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
    paddingTop: 84,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  },
  addBtn: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  addBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13.5,
  },
  tagFiltersRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tagPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  tagPillActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#00e5ff',
  },
  tagPillText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  tagPillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 12,
  },
  emptyCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.7)',
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  emptyAddBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#1d4ed8',
  },
  emptyAddBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  notesList: {
    gap: 12,
  },
  noteCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  noteCardPinned: {
    borderColor: 'rgba(251, 191, 36, 0.5)',
  },
  noteTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    flex: 1,
    marginRight: 8,
  },
  noteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteActionIcon: {
    padding: 4,
  },
  noteContentText: {
    fontSize: 13,
    color: '#e2e8f0',
    lineHeight: 20,
    marginBottom: 12,
  },
  noteFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 10,
  },
  tagsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  noteTagBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  noteTagBadgeText: {
    fontSize: 10.5,
    color: '#38bdf8',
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
    marginTop: 10,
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
  colorRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 8,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorDotActive: {
    borderColor: '#00e5ff',
    transform: [{ scale: 1.15 }],
  },
  saveBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 18,
    marginBottom: 10,
  },
  saveBtnGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
