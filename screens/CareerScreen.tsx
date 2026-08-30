import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenBackground from '../components/ScreenBackground';
import { resumeService } from '../services/resumeService';

const CAREER_TABS = [
  { id: 'resume', label: 'Resume Builder', icon: 'document-text-outline' },
  { id: 'jobs', label: 'Job Search', icon: 'briefcase-outline' },
  { id: 'interview', label: 'Interview Prep', icon: 'mic-outline' },
];

const JOB_ROLES = [
  {
    id: 'j-1',
    title: 'Full Stack React & Node Engineer',
    company: 'NextGen Cloud Solutions',
    location: 'Remote (India)',
    salary: '₹14L - ₹20L / yr',
    type: 'Full-Time',
    tags: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    match: '96%',
  },
  {
    id: 'j-2',
    title: 'Associate Data Scientist / AI Trainee',
    company: 'QuantAnalytix Tech',
    location: 'Bengaluru, Karnataka',
    salary: '₹10L - ₹15L / yr',
    type: 'Full-Time',
    tags: ['Python', 'PyTorch', 'SQL', 'NLP'],
    match: '92%',
  },
  {
    id: 'j-3',
    title: 'Mobile App Developer (React Native)',
    company: 'InnoApp Labs',
    location: 'Hyderabad (Hybrid)',
    salary: '₹9L - ₹16L / yr',
    type: 'Full-Time',
    tags: ['React Native', 'Expo', 'Redux', 'REST API'],
    match: '95%',
  },
  {
    id: 'j-4',
    title: 'Junior DevOps & Cloud Associate',
    company: 'InfraScale Systems',
    location: 'Pune, Maharashtra',
    salary: '₹7L - ₹12L / yr',
    type: 'Fresher Friendly',
    tags: ['Docker', 'AWS', 'Linux', 'CI/CD'],
    match: '88%',
  },
];

const INTERVIEW_QUESTIONS = [
  {
    role: 'Software Engineer',
    q: 'How does React\'s Virtual DOM reconciliation algorithm work under the hood?',
    a: 'React uses a heuristic O(n) algorithm. It compares component trees by element types and keys. When an element type changes, React destroys the old subtree. When keys match in lists, React only mutates the changed nodes instead of re-rendering the whole collection.',
  },
  {
    role: 'Software Engineer',
    q: 'Explain the difference between Optimistic Concurrency Control and Pessimistic Locking.',
    a: 'Pessimistic locking prevents conflicts by acquiring database row locks before mutations (blocking concurrent reads/writes). Optimistic concurrency control assumes conflicts are rare; it allows concurrent operations and validates a version timestamp at commit time, rolling back if a collision occurs.',
  },
  {
    role: 'Data Science',
    q: 'How do you address high variance / overfitting in gradient boosting models?',
    a: '1. Reduce tree depth (max_depth).\n2. Lower the learning rate and increase n_estimators.\n3. Apply L1/L2 regularization (alpha/lambda).\n4. Subsample rows (subsample) and columns (colsample_bytree).',
  },
];

interface CareerScreenProps {
  onNavigateTab?: (tab: string) => void;
}

export default function CareerScreen({ onNavigateTab }: CareerScreenProps = {}) {
  const [activeTab, setActiveTab] = useState('resume');

  // Resume Form States
  const [fullName, setFullName] = useState('Karthik Kumar');
  const [email, setEmail] = useState('karthik@example.com');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [targetRole, setTargetRole] = useState('Senior Software Engineer');
  const [summary, setSummary] = useState('Results-driven Software Engineer with expertise in modern React Native architectures, scalable microservices, and high-performance cross-platform mobile apps.');
  const [skills, setSkills] = useState('React Native, TypeScript, Node.js, Python, PostgreSQL, AWS, Docker');
  const [experience, setExperience] = useState('Built mission-critical mobile platforms with 99.9% uptime, reduced app bundle size by 35%, and engineered real-time AI solver workflows.');
  const [education, setEducation] = useState('B.Tech in Computer Science & Engineering, 8.6 CGPA');
  const [projects, setProjects] = useState('ApnaCareerAI Mobile: Scalable native app with real-time AI solver and test engine.');
  const [certifications, setCertifications] = useState('AWS Certified Solutions Architect, Full Stack Cloud Engineer');
  const [templateId, setTemplateId] = useState('1');
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');

  // Job Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedMap, setAppliedMap] = useState<{ [id: string]: boolean }>({});

  const handleApply = (job: typeof JOB_ROLES[0]) => {
    setAppliedMap((prev) => ({ ...prev, [job.id]: true }));
    Alert.alert('Application Sent! 🚀', `Your ATS resume (Match ${job.match}) was forwarded to ${job.company}.`);
  };

  const handleDownloadResume = async () => {
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      Alert.alert('Details Required', 'Please enter your Full Name, Email, and Phone number to export your resume.');
      return;
    }

    try {
      setIsExporting(true);
      setExportMessage('AI Model is formatting ATS resume...');

      const result = await resumeService.generateAndSaveResume({
        fullName,
        email,
        phone,
        targetJob: targetRole,
        education,
        experience,
        skills,
        certifications,
        projects,
        summary,
        templateId,
      });

      if (result.savedToDownloads) {
        Alert.alert(
          'Resume Downloaded! 📥',
          `"${result.fileName}" has been downloaded directly into your phone's Downloads folder.\n\nYou can access and open it anytime from your device's Files / Downloads app.`
        );
      } else {
        Alert.alert(
          'Resume Downloaded! 📥',
          `"${result.fileName}" is downloaded and saved to your device.`,
          [
            { text: 'Done' },
            {
              text: 'Open / Send Copy',
              onPress: () => resumeService.shareResume(result.fileUri),
            },
          ]
        );
      }
    } catch (e: any) {
      console.warn('Resume export error:', e);
      Alert.alert(
        'Export Notice',
        e.message || 'Unable to generate resume right now. Please check your network and try again.'
      );
    } finally {
      setIsExporting(false);
      setExportMessage('');
    }
  };

  const filteredJobs = JOB_ROLES.filter(
    (j) =>
      j.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      j.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Top Segment Switcher */}
      <View style={styles.segmentBar}>
        {CAREER_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={[styles.segmentButton, active && styles.segmentButtonActive]}
              activeOpacity={0.8}
            >
              <Ionicons
                name={tab.icon as any}
                size={16}
                color={active ? '#ffffff' : '#94a3b8'}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.segmentButtonText, active && styles.segmentButtonTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* TAB 1: ATS RESUME BUILDER */}
      {activeTab === 'resume' && (
        <View style={styles.tabContent}>
          {/* ATS Score Gauge Card */}
          <LinearGradient colors={['#111827', '#0f172a']} style={styles.scoreCard}>
            <View style={styles.scoreHeader}>
              <View>
                <Text style={styles.scoreCardTitle}>ATS Compatibility Score</Text>
                <Text style={styles.scoreCardSub}>Executive & Technical Roles</Text>
              </View>
              <View style={styles.scoreGaugeCircle}>
                <Text style={styles.scoreGaugeText}>94%</Text>
              </View>
            </View>
            <View style={styles.scoreFactorsRow}>
              <View style={styles.scoreFactor}>
                <Ionicons name="checkmark-circle" size={14} color="#10b981" />
                <Text style={styles.scoreFactorText}>Quantified Impact</Text>
              </View>
              <View style={styles.scoreFactor}>
                <Ionicons name="checkmark-circle" size={14} color="#10b981" />
                <Text style={styles.scoreFactorText}>Keywords Match</Text>
              </View>
              <View style={styles.scoreFactor}>
                <Ionicons name="checkmark-circle" size={14} color="#10b981" />
                <Text style={styles.scoreFactorText}>Single Column ATS</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Form Fields */}
          <View style={styles.formContainer}>
            <Text style={styles.formSectionTitle}>Personal Information</Text>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                style={styles.fieldInput}
                value={fullName}
                onChangeText={setFullName}
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.rowFields}>
              <View style={[styles.fieldGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.fieldLabel}>Email</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  placeholderTextColor="#64748b"
                />
              </View>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Phone</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholderTextColor="#64748b"
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Target Role</Text>
              <TextInput
                style={styles.fieldInput}
                value={targetRole}
                onChangeText={setTargetRole}
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Executive Professional Summary</Text>
              <TextInput
                style={[styles.fieldInput, styles.fieldTextArea]}
                value={summary}
                onChangeText={setSummary}
                multiline
                numberOfLines={3}
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Core Skills (Comma-separated)</Text>
              <TextInput
                style={styles.fieldInput}
                value={skills}
                onChangeText={setSkills}
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Work Experience & Achievements</Text>
              <TextInput
                style={[styles.fieldInput, styles.fieldTextArea]}
                value={experience}
                onChangeText={setExperience}
                multiline
                numberOfLines={3}
                placeholderTextColor="#64748b"
              />
            </View>

            {/* Template Selector */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>ATS Template Style</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
                {[
                  { id: '1', name: 'Classic ATS' },
                  { id: '2', name: 'Modern Tech' },
                  { id: '3', name: 'Executive' },
                  { id: '4', name: 'Minimalist' },
                  { id: '5', name: 'Creative' },
                ].map((tpl) => (
                  <TouchableOpacity
                    key={tpl.id}
                    style={[
                      styles.templateChip,
                      templateId === tpl.id && styles.templateChipActive,
                    ]}
                    onPress={() => setTemplateId(tpl.id)}
                  >
                    <Text
                      style={[
                        styles.templateChipText,
                        templateId === tpl.id && styles.templateChipTextActive,
                      ]}
                    >
                      {tpl.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Education & Academic Qualifications</Text>
              <TextInput
                style={[styles.fieldInput, styles.fieldTextArea]}
                value={education}
                onChangeText={setEducation}
                multiline
                numberOfLines={2}
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Key Projects & Deliverables</Text>
              <TextInput
                style={[styles.fieldInput, styles.fieldTextArea]}
                value={projects}
                onChangeText={setProjects}
                multiline
                numberOfLines={2}
                placeholderTextColor="#64748b"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Certifications & Badges</Text>
              <TextInput
                style={styles.fieldInput}
                value={certifications}
                onChangeText={setCertifications}
                placeholderTextColor="#64748b"
              />
            </View>

            {/* Download Button */}
            <TouchableOpacity
              style={[styles.exportButton, isExporting && { opacity: 0.85 }]}
              onPress={handleDownloadResume}
              disabled={isExporting}
            >
              <LinearGradient colors={['#1d4ed8', '#00e5ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.exportGradient}>
                {isExporting ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 8 }} />
                    <Text style={styles.exportButtonText}>{exportMessage || 'AI Model is formatting...'}</Text>
                  </View>
                ) : (
                  <>
                    <Ionicons name="download-outline" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.exportButtonText}>Download ATS Resume (Save to Phone)</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* TAB 2: JOB SEARCH */}
      {activeTab === 'jobs' && (
        <View style={styles.tabContent}>
          {/* Search Box */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search role, skills, or company..."
              placeholderTextColor="#64748b"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Job Results */}
          <Text style={styles.sectionHeader}>
            Recommended Opportunities ({filteredJobs.length})
          </Text>

          <View style={styles.jobsList}>
            {filteredJobs.map((job) => {
              const applied = appliedMap[job.id];
              return (
                <View key={job.id} style={styles.jobCard}>
                  <View style={styles.jobTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.jobRoleTitle}>{job.title}</Text>
                      <Text style={styles.jobCompanySub}>{job.company}</Text>
                    </View>
                    <View style={styles.matchBadge}>
                      <Text style={styles.matchBadgeText}>{job.match} ATS</Text>
                    </View>
                  </View>

                  <View style={styles.jobDetailsRow}>
                    <View style={styles.jobMetaItem}>
                      <Ionicons name="location-outline" size={13} color="#94a3b8" />
                      <Text style={styles.jobMetaText}>{job.location}</Text>
                    </View>
                    <View style={styles.jobMetaItem}>
                      <Ionicons name="cash-outline" size={13} color="#10b981" />
                      <Text style={[styles.jobMetaText, { color: '#10b981', fontWeight: '700' }]}>
                        {job.salary}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.jobSkillsRow}>
                    {job.tags.map((tag) => (
                      <View key={tag} style={styles.skillTag}>
                        <Text style={styles.skillTagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>

                  <TouchableOpacity
                    style={[styles.applyBtn, applied && styles.appliedBtn]}
                    disabled={applied}
                    onPress={() => handleApply(job)}
                  >
                    <Text style={styles.applyBtnText}>
                      {applied ? 'Applied Successfully ✓' : '1-Click Quick Apply'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* TAB 3: INTERVIEW PREP */}
      {activeTab === 'interview' && (
        <View style={styles.tabContent}>
          <Text style={styles.sectionHeader}>AI Mock Interview Prep</Text>
          <Text style={styles.sectionSub}>Top questions asked at Tier-1 companies with AI model answers</Text>

          <View style={styles.interviewList}>
            {INTERVIEW_QUESTIONS.map((item, idx) => (
              <View key={idx} style={styles.interviewCard}>
                <View style={styles.interviewRoleBadge}>
                  <Text style={styles.interviewRoleText}>{item.role}</Text>
                </View>
                <Text style={styles.interviewQText}>Q: {item.q}</Text>
                <View style={styles.interviewAnswerBox}>
                  <Text style={styles.interviewAnswerHeader}>AI Model Answer:</Text>
                  <Text style={styles.interviewAnswerText}>{item.a}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={{ height: 32 }} />
      </ScrollView>
    </ScreenBackground>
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
  segmentBar: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
  },
  segmentButtonActive: {
    backgroundColor: '#1d4ed8',
  },
  segmentButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
  },
  segmentButtonTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  tabContent: {
    flex: 1,
  },
  scoreCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.2)',
    marginBottom: 20,
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  scoreCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  scoreCardSub: {
    fontSize: 11.5,
    color: '#94a3b8',
    marginTop: 2,
  },
  scoreGaugeCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderWidth: 2,
    borderColor: '#00e5ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreGaugeText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#00e5ff',
  },
  scoreFactorsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    paddingTop: 10,
  },
  scoreFactor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scoreFactorText: {
    fontSize: 10.5,
    color: '#cbd5e1',
  },
  formContainer: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  formSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 14,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  rowFields: {
    flexDirection: 'row',
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: 6,
  },
  fieldInput: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#f8fafc',
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  fieldTextArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  templateChip: {
    backgroundColor: '#0a0f1d',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  templateChipActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.3)',
    borderColor: '#00e5ff',
  },
  templateChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  templateChipTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  exportButton: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 8,
  },
  exportGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  exportButtonText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    color: '#f8fafc',
    fontSize: 13,
  },
  sectionHeader: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 6,
  },
  sectionSub: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 16,
  },
  jobsList: {
    gap: 12,
  },
  jobCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  jobTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  jobRoleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f8fafc',
  },
  jobCompanySub: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  matchBadge: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  matchBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#00e5ff',
  },
  jobDetailsRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 10,
  },
  jobMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  jobMetaText: {
    fontSize: 11.5,
    color: '#cbd5e1',
  },
  jobSkillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  skillTag: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  skillTagText: {
    fontSize: 10.5,
    color: '#94a3b8',
  },
  applyBtn: {
    backgroundColor: '#1d4ed8',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  appliedBtn: {
    backgroundColor: '#059669',
  },
  applyBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  interviewList: {
    gap: 12,
  },
  interviewCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  interviewRoleBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  interviewRoleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#38bdf8',
  },
  interviewQText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#f8fafc',
    lineHeight: 19,
    marginBottom: 10,
  },
  interviewAnswerBox: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#00e5ff',
  },
  interviewAnswerHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#00e5ff',
    marginBottom: 4,
  },
  interviewAnswerText: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
  },
});
