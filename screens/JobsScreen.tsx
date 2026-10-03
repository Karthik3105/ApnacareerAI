import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
  BackHandler,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { jobService, LiveJob, AiMatchProfile } from '../services/jobService';

interface JobsScreenProps {
  onNavigateTab?: (tab: string) => void;
}

export default function JobsScreen({ onNavigateTab }: JobsScreenProps = {}) {
  const [activeTab, setActiveTab] = useState<'search' | 'match' | 'saved'>('search');

  // Handle hardware back: return to 'search' tab if in 'match' or 'saved'
  useEffect(() => {
    if (activeTab === 'search') return;

    const onBackPress = () => {
      setActiveTab('search');
      return true; // prevent app close/further propagation
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [activeTab]);

  // Search Inputs
  const [keyword, setKeyword] = useState('Software Engineer');
  const [location, setLocation] = useState('Bangalore');

  // Data States
  const [searchResults, setSearchResults] = useState<LiveJob[]>([]);
  const [searching, setSearching] = useState(false);

  const [aiMatchProfile, setAiMatchProfile] = useState<AiMatchProfile | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(false);

  const [savedJobs, setSavedJobs] = useState<LiveJob[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Initial Load: Run initial search and AI match
  useEffect(() => {
    handleSearch();
    // Pre-load saved jobs so bookmark statuses are instantly recognized
    jobService
      .fetchSavedJobs()
      .then((jobs) => {
        if (jobs && jobs.length > 0) {
          setSavedJobs(jobs);
        }
      })
      .catch(() => {});
  }, []);

  const handleSearch = async () => {
    try {
      setSearching(true);
      const [jobs, currentSaved] = await Promise.all([
        jobService.searchJobs(keyword, location),
        savedJobs.length > 0 ? Promise.resolve(savedJobs) : jobService.fetchSavedJobs(),
      ]);
      setSavedJobs(currentSaved);
      const savedKeys = new Set(
        currentSaved.map(
          (s) => `${s.title.toLowerCase().trim()}|${s.company.toLowerCase().trim()}`
        )
      );
      const marked = jobs.map((j) => ({
        ...j,
        isSaved:
          savedKeys.has(`${j.title.toLowerCase().trim()}|${j.company.toLowerCase().trim()}`) ||
          j.isSaved,
      }));
      setSearchResults(marked);
    } catch (e) {
      console.warn('Search jobs error:', e);
    } finally {
      setSearching(false);
    }
  };

  const handleLoadAiMatches = async () => {
    try {
      setLoadingMatch(true);
      setActiveTab('match');
      const profile = await jobService.fetchAiJobMatches();
      setAiMatchProfile(profile);
    } catch (e) {
      console.warn('Load AI match error:', e);
    } finally {
      setLoadingMatch(false);
    }
  };

  const handleLoadSavedJobs = async () => {
    try {
      setLoadingSaved(true);
      setActiveTab('saved');
      const jobs = await jobService.fetchSavedJobs();
      setSavedJobs(jobs);
    } catch (e) {
      console.warn('Load saved jobs error:', e);
    } finally {
      setLoadingSaved(false);
    }
  };

  const handleApply = (url: string) => {
    if (!url) {
      Alert.alert('No Apply Link', 'Application URL is not available for this role.');
      return;
    }
    Linking.openURL(url).catch(() => {
      Alert.alert('Unable to open link', 'Could not open the job application page.');
    });
  };

  const handleToggleSave = async (job: LiveJob) => {
    if (job.isSaved) {
      // Find savedJobId
      const targetSaved = savedJobs.find(
        (s) =>
          s.savedJobId === job.savedJobId ||
          (s.title.toLowerCase().trim() === job.title.toLowerCase().trim() &&
            s.company.toLowerCase().trim() === job.company.toLowerCase().trim())
      );
      const idToUnsave = targetSaved?.savedJobId || job.savedJobId;
      if (idToUnsave) {
        const ok = await jobService.unsaveJob(idToUnsave);
        if (ok) {
          Alert.alert('Job Removed 🗑️', `"${job.title}" removed from your saved jobs.`);
          setSavedJobs((prev) =>
            prev.filter((s) => s.savedJobId !== idToUnsave && s.id !== job.id)
          );
          setSearchResults((prev) =>
            prev.map((j) =>
              j.title.toLowerCase().trim() === job.title.toLowerCase().trim() &&
              j.company.toLowerCase().trim() === job.company.toLowerCase().trim()
                ? { ...j, isSaved: false }
                : j
            )
          );
          return;
        }
      }
      setSavedJobs((prev) =>
        prev.filter(
          (s) =>
            s.title.toLowerCase().trim() !== job.title.toLowerCase().trim() ||
            s.company.toLowerCase().trim() !== job.company.toLowerCase().trim()
        )
      );
      setSearchResults((prev) =>
        prev.map((j) =>
          j.title.toLowerCase().trim() === job.title.toLowerCase().trim() &&
          j.company.toLowerCase().trim() === job.company.toLowerCase().trim()
            ? { ...j, isSaved: false }
            : j
        )
      );
      Alert.alert('Notice', 'Job removed from saved list.');
    } else {
      const success = await jobService.saveJob(job);
      if (success) {
        Alert.alert('Job Saved! 📌', `"${job.title}" at ${job.company} has been saved to your account.`);
        const updatedSaved = await jobService.fetchSavedJobs();
        setSavedJobs(updatedSaved);
        setSearchResults((prev) =>
          prev.map((j) =>
            j.id === job.id ||
            (j.title.toLowerCase().trim() === job.title.toLowerCase().trim() &&
              j.company.toLowerCase().trim() === job.company.toLowerCase().trim())
              ? { ...j, isSaved: true }
              : j
          )
        );
      } else {
        Alert.alert('Notice', 'Job is already saved to your profile.');
      }
    }
  };

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Real-Time Job Search</Text>
          <Text style={styles.headerSub}>
            Find jobs from Adzuna, Naukri, Indeed, and match them with AI against your resume
          </Text>
        </View>

        {/* Action Bar (Matches Website Header) */}
        {activeTab !== 'search' && (
          <TouchableOpacity
            style={styles.backToSearchBtn}
            onPress={() => setActiveTab('search')}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={16} color="#00e5ff" style={{ marginRight: 6 }} />
            <Text style={styles.backToSearchText}>Back to Live Search</Text>
          </TouchableOpacity>
        )}

        {/* ==================== TAB 1: LIVE SEARCH ==================== */}
        {activeTab === 'search' && (
          <>
            {/* Search Input Box */}
            <LinearGradient
              colors={['rgba(29, 78, 216, 0.2)', 'rgba(15, 23, 42, 0.9)']}
              style={styles.searchCard}
            >
              <Text style={styles.inputLabel}>Job Title / Keywords</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="briefcase-outline" size={18} color="#64748b" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Software Engineer, React Developer, Data Analyst"
                  placeholderTextColor="#64748b"
                  value={keyword}
                  onChangeText={setKeyword}
                />
              </View>

              <Text style={styles.inputLabel}>Location</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="location-outline" size={18} color="#64748b" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Bangalore, Pune, Hyderabad, Remote"
                  placeholderTextColor="#64748b"
                  value={location}
                  onChangeText={setLocation}
                />
              </View>

              <TouchableOpacity
                style={styles.searchBtn}
                onPress={handleSearch}
                disabled={searching}
                activeOpacity={0.85}
              >
                <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.searchBtnGradient}>
                  {searching ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Ionicons name="search" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={styles.searchBtnText}>Search Jobs</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>

            {/* Match to Profile Banner */}
            <TouchableOpacity
              style={styles.matchBanner}
              onPress={handleLoadAiMatches}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="robot" size={24} color="#00e5ff" style={{ marginRight: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.matchBannerTitle}>AI Job Matcher Available</Text>
                <Text style={styles.matchBannerSub}>Rank jobs by compatibility with your ATS resume</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#00e5ff" />
            </TouchableOpacity>

            {/* Results Title */}
            <View style={styles.resultsHeaderRow}>
              <Text style={styles.resultsTitle}>
                Search Results for "{keyword}"
              </Text>
              <View style={styles.resultsBadge}>
                <Text style={styles.resultsBadgeText}>{searchResults.length} Jobs</Text>
              </View>
            </View>

            {/* Jobs List */}
            {searching ? (
              <View style={styles.centerLoading}>
                <ActivityIndicator size="large" color="#00e5ff" />
                <Text style={styles.loadingText}>Fetching live jobs from Adzuna feeds...</Text>
              </View>
            ) : searchResults.length > 0 ? (
              <View style={styles.jobsList}>
                {searchResults.map((job) => (
                  <JobCardItem
                    key={job.id}
                    job={job}
                    onApply={() => handleApply(job.applyUrl)}
                    onSave={() => handleToggleSave(job)}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.emptyBox}>
                <Ionicons name="briefcase-outline" size={44} color="#64748b" style={{ marginBottom: 10 }} />
                <Text style={styles.emptyTitle}>No Jobs Found</Text>
                <Text style={styles.emptyText}>
                  No active listings matched your search criteria. Try a different keyword or location.
                </Text>
              </View>
            )}
          </>
        )}

        {/* ==================== TAB 2: AI JOB MATCH ==================== */}
        {activeTab === 'match' && (
          <>
            {loadingMatch ? (
              <View style={styles.centerLoading}>
                <ActivityIndicator size="large" color="#00e5ff" />
                <Text style={styles.loadingText}>Running AI compatibility model against your resume...</Text>
              </View>
            ) : aiMatchProfile ? (
              <>
                {/* Profile Match Banner */}
                <LinearGradient
                  colors={['rgba(29, 78, 216, 0.3)', 'rgba(15, 23, 42, 0.95)']}
                  style={styles.aiHeroCard}
                >
                  <View style={styles.aiHeroTop}>
                    <View style={styles.resumeInfo}>
                      <Text style={styles.resumeLabel}>CANDIDATE RESUME</Text>
                      <Text style={styles.resumeName}>{aiMatchProfile.resumeName}</Text>
                      <Text style={styles.resumeTarget}>{aiMatchProfile.targetJob}</Text>
                    </View>
                    <View style={styles.scoreCircle}>
                      <Text style={styles.scoreVal}>{aiMatchProfile.overallScore}</Text>
                      <Text style={styles.scoreLabel}>AI Match</Text>
                    </View>
                  </View>

                  <View style={styles.aiReasonBox}>
                    <Ionicons name="sparkles" size={14} color="#00e5ff" style={{ marginRight: 6, marginTop: 2 }} />
                    <Text style={styles.aiReasonText}>{aiMatchProfile.aiReason}</Text>
                  </View>
                </LinearGradient>

                <View style={styles.resultsHeaderRow}>
                  <Text style={styles.resultsTitle}>Ranked Compatible Jobs</Text>
                  <View style={[styles.resultsBadge, { backgroundColor: 'rgba(16, 185, 129, 0.2)' }]}>
                    <Text style={[styles.resultsBadgeText, { color: '#34d399' }]}>
                      {aiMatchProfile.matchedJobs.length} Matched
                    </Text>
                  </View>
                </View>

                <View style={styles.jobsList}>
                  {aiMatchProfile.matchedJobs.map((job) => (
                    <JobCardItem
                      key={job.id}
                      job={job}
                      isAiMatch
                      onApply={() => handleApply(job.applyUrl)}
                      onSave={() => handleToggleSave(job)}
                    />
                  ))}
                </View>
              </>
            ) : (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No AI match profile generated yet.</Text>
              </View>
            )}
          </>
        )}

        {/* ==================== TAB 3: SAVED JOBS ==================== */}
        {activeTab === 'saved' && (
          <>
            {loadingSaved ? (
              <View style={styles.centerLoading}>
                <ActivityIndicator size="large" color="#00e5ff" />
                <Text style={styles.loadingText}>Fetching saved jobs from your account...</Text>
              </View>
            ) : savedJobs.length > 0 ? (
              <View style={styles.jobsList}>
                {savedJobs.map((job) => (
                  <JobCardItem
                    key={job.id}
                    job={job}
                    onApply={() => handleApply(job.applyUrl)}
                    onSave={() => handleToggleSave(job)}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.emptyBox}>
                <Ionicons name="bookmark-outline" size={48} color="#64748b" style={{ marginBottom: 12 }} />
                <Text style={styles.emptyTitle}>No Saved Jobs Yet</Text>
                <Text style={styles.emptyText}>
                  Jobs you bookmark from Live Search or AI Match will appear here for easy applying.
                </Text>
                <TouchableOpacity
                  style={styles.browseJobsBtn}
                  onPress={() => setActiveTab('search')}
                >
                  <Text style={styles.browseJobsBtnText}>Browse Live Jobs</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </ScreenBackground>
  );
}

// Subcomponent: Individual Job Card
function JobCardItem({
  job,
  isAiMatch,
  onApply,
  onSave,
}: {
  job: LiveJob;
  isAiMatch?: boolean;
  onApply: () => void;
  onSave: () => void;
}) {
  return (
    <View style={styles.jobCard}>
      {/* Top Meta Badges */}
      <View style={styles.jobMetaRow}>
        <View style={styles.sourceBadge}>
          <Text style={styles.sourceBadgeText}>{job.source}</Text>
        </View>
        <View style={styles.jobTypeBadge}>
          <Text style={styles.jobTypeBadgeText}>{job.jobType}</Text>
        </View>
        {isAiMatch && job.compatibilityScore && (
          <View style={styles.matchScoreBadge}>
            <Ionicons name="sparkles" size={11} color="#00e5ff" style={{ marginRight: 3 }} />
            <Text style={styles.matchScoreBadgeText}>{job.compatibilityScore} Match</Text>
          </View>
        )}
      </View>

      {/* Title & Company */}
      <Text style={styles.jobTitle}>{job.title}</Text>
      <View style={styles.companyLocationRow}>
        <Ionicons name="business-outline" size={14} color="#94a3b8" style={{ marginRight: 4 }} />
        <Text style={styles.companyText}>{job.company}</Text>
        <Text style={styles.dotSeparator}>•</Text>
        <Ionicons name="location-outline" size={14} color="#94a3b8" style={{ marginRight: 4 }} />
        <Text style={styles.locationText}>{job.location}</Text>
      </View>

      {/* AI Reason if available */}
      {isAiMatch && job.aiMatchReason && (
        <View style={styles.jobReasonBox}>
          <Text style={styles.jobReasonText}>{job.aiMatchReason}</Text>
        </View>
      )}

      {/* Description */}
      {job.description ? (
        <Text style={styles.descriptionText} numberOfLines={3}>
          {job.description}
        </Text>
      ) : null}

      {/* Action Buttons */}
      <View style={styles.jobActionsRow}>
        <TouchableOpacity
          style={[styles.saveBtn, job.isSaved && styles.savedBtn]}
          onPress={onSave}
          activeOpacity={0.8}
        >
          <Ionicons
            name={job.isSaved ? 'bookmark' : 'bookmark-outline'}
            size={16}
            color={job.isSaved ? '#00e5ff' : '#cbd5e1'}
          />
          <Text style={[styles.saveBtnText, job.isSaved && { color: '#00e5ff' }]}>
            {job.isSaved ? 'Saved' : 'Save'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.applyBtn}
          onPress={onApply}
          activeOpacity={0.85}
        >
          <LinearGradient colors={['#1d4ed8', '#00e5ff']} style={styles.applyBtnGradient}>
            <Text style={styles.applyBtnText}>Apply Now</Text>
            <Ionicons name="open-outline" size={14} color="#ffffff" style={{ marginLeft: 4 }} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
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
    marginBottom: 16,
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
  backToSearchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  backToSearchText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#00e5ff',
  },
  searchCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#cbd5e1',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 12,
  },
  textInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 13,
  },
  searchBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 4,
  },
  searchBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  searchBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  matchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
    marginBottom: 16,
  },
  matchBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  matchBannerSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  resultsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  resultsBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  resultsBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#60a5fa',
  },
  jobsList: {
    gap: 14,
  },
  jobCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  jobMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  sourceBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  sourceBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#00e5ff',
  },
  jobTypeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  jobTypeBadgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94a3b8',
  },
  matchScoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  matchScoreBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#34d399',
  },
  jobTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  companyLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  companyText: {
    fontSize: 12,
    color: '#cbd5e1',
    fontWeight: '600',
  },
  dotSeparator: {
    color: '#64748b',
    marginHorizontal: 6,
  },
  locationText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  jobReasonBox: {
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  jobReasonText: {
    fontSize: 11.5,
    color: '#93c5fd',
    fontWeight: '600',
  },
  descriptionText: {
    fontSize: 12,
    color: '#94a3b8',
    lineHeight: 18,
    marginBottom: 12,
  },
  jobActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    paddingTop: 10,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  savedBtn: {
    borderColor: 'rgba(0, 229, 255, 0.3)',
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
  },
  saveBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#cbd5e1',
    marginLeft: 5,
  },
  applyBtn: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  applyBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  applyBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  centerLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 12.5,
    color: '#94a3b8',
    marginTop: 10,
    textAlign: 'center',
  },
  aiHeroCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  aiHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  resumeInfo: {
    flex: 1,
  },
  resumeLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#60a5fa',
    letterSpacing: 1,
  },
  resumeName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 2,
  },
  resumeTarget: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 1,
  },
  scoreCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderWidth: 2,
    borderColor: '#00e5ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreVal: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ffffff',
  },
  scoreLabel: {
    fontSize: 8.5,
    color: '#00e5ff',
    fontWeight: '800',
  },
  aiReasonBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  aiReasonText: {
    flex: 1,
    fontSize: 12,
    color: '#e2e8f0',
    lineHeight: 17,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 12.5,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 20,
  },
  browseJobsBtn: {
    marginTop: 16,
    backgroundColor: '#00e5ff',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  browseJobsBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#070b14',
  },
});
