import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenBackground from '../components/ScreenBackground';
import { engagementService, LeaderboardEntry } from '../services/engagementService';
import { apiClient } from '../services/apiClient';
import { WebView } from 'react-native-webview';

export default function LeaderboardScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(apiClient.getCurrentUser().isLoggedIn);

  const [retryCount, setRetryCount] = useState(0);

  const loadData = useCallback(async (isRefresh = false) => {
    const user = apiClient.getCurrentUser();
    setIsLoggedIn(user.isLoggedIn);
    if (!user.isLoggedIn) {
      setLoading(false);
      setRefreshing(false);
      setLeaderboard([]);
      return;
    }
    if (!isRefresh) setLoading(true);
    try {
      // Use getCachedLeaderboard so all screens share one fetch;
      // stale cache is preserved on network hiccups
      const entries = await engagementService.getCachedLeaderboard();
      setLeaderboard(entries && entries.length > 0 ? entries : []);
    } catch (e) {
      console.warn('Error loading leaderboard:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Re-check when auth state changes (e.g. user logs in)
    const unsub = apiClient.onAuthChange((user) => {
      setIsLoggedIn(user.isLoggedIn);
      if (user.isLoggedIn) {
        engagementService.clearLeaderboardCache();
        loadData();
      } else {
        setLeaderboard([]);
      }
    });
    return unsub;
  }, [loadData]);

  // Auto-retry once after 2s if logged in but leaderboard came back empty
  // (handles session refresh delay on first open)
  useEffect(() => {
    if (!loading && isLoggedIn && leaderboard.length === 0 && retryCount === 0) {
      const timer = setTimeout(() => {
        setRetryCount(1);
        engagementService.clearLeaderboardCache();
        loadData(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [loading, isLoggedIn, leaderboard.length, retryCount, loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    setRetryCount(0);
    // Clear cache so pull-to-refresh always fetches fresh data
    engagementService.clearLeaderboardCache();
    loadData(true);
  };

  const topThree = leaderboard.slice(0, 3);
  const remaining = leaderboard.slice(3);

  return (
    <ScreenBackground style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#00e5ff']} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Leaderboard</Text>
          <Text style={styles.subtitle}>Real-time rankings powered by ApnaCareerAI</Text>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Fetching live rankings...</Text>
          </View>
        ) : !isLoggedIn ? (
          <View style={styles.centerBox}>
            <Ionicons name="lock-closed-outline" size={54} color="#94a3b8" />
            <Text style={styles.emptyText}>Login to view the Leaderboard</Text>
            <Text style={styles.emptySubText}>
              Sign in to see real-time national rankings and your position.
            </Text>
          </View>
        ) : leaderboard.length === 0 ? (
          <View style={styles.centerBox}>
            <Ionicons name="trophy-outline" size={54} color="#94a3b8" />
            <Text style={styles.emptyText}>No rankings available right now.</Text>
            <TouchableOpacity style={styles.refreshBtn} onPress={() => loadData()}>
              <Text style={styles.refreshBtnText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Podium (Top 3) */}
            {topThree.length > 0 && (
              <View style={styles.podiumContainer}>
                {topThree.map((item, idx) => {
                  const colors = ['#f59e0b', '#94a3b8', '#b45309'];
                  const medalIcons = ['trophy', 'medal', 'ribbon'] as const;
                  return (
                    <View key={item.rank} style={[styles.podiumCard, idx === 0 && styles.podiumCardFirst]}>
                      <View style={[styles.medalBadge, { backgroundColor: colors[idx] }]}>
                        <Ionicons name={medalIcons[idx]} size={18} color="#ffffff" />
                      </View>
                      <Text style={styles.podiumRank}>#{item.rank}</Text>
                      <Text style={styles.podiumName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View style={styles.streakBadge}>
                        <Ionicons name="flame" size={14} color="#ea580c" />
                        <Text style={styles.streakText}>{item.streakDays}d</Text>
                      </View>
                      <Text style={styles.pointsText}>{item.points} pts</Text>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Responsive Table Card */}
            <View style={styles.tableCard}>
              <View style={styles.tableHeader}>
                <Text style={[styles.th, { width: '12%', textAlign: 'center' }]}>Rank</Text>
                <Text style={[styles.th, { width: '42%' }]}>Student</Text>
                <Text style={[styles.th, { width: '24%', textAlign: 'center' }]}>Streak</Text>
                <Text style={[styles.th, { width: '22%', textAlign: 'center' }]}>Points</Text>
              </View>

              {remaining.map((item) => (
                <View key={item.rank} style={styles.tableRow}>
                  <View style={[styles.td, { width: '12%', alignItems: 'center' }]}>
                    <View style={styles.rankCircle}>
                      <Text style={styles.rankNumber}>{item.rank}</Text>
                    </View>
                  </View>

                  <View style={[styles.td, { width: '42%' }]}>
                    <Text style={styles.studentName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.badgeLabel}>{item.badge}</Text>
                  </View>

                  <View style={[styles.td, { width: '24%', alignItems: 'center' }]}>
                    <View style={styles.rowStreak}>
                      <Ionicons name="flame" size={13} color="#ea580c" />
                      <Text style={styles.streakCount}>{item.streakDays} days</Text>
                    </View>
                  </View>

                  <View style={[styles.td, { width: '22%', alignItems: 'center' }]}>
                    <Text style={styles.rowPoints}>{item.points}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Hidden WebView for 100% reliable cookie-synced data scraping */}
      {isLoggedIn && (
        <View style={{ width: 0, height: 0, opacity: 0, overflow: 'hidden' }}>
          <WebView
            source={{ uri: 'https://www.apnacareerai.in/engagement/leaderboard' }}
            sharedCookiesEnabled={true}
            thirdPartyCookiesEnabled={true}
            javaScriptEnabled={true}
            onMessage={(event) => {
              try {
                const data = JSON.parse(event.nativeEvent.data);
                if (data.type === 'LEADERBOARD_DATA' && data.entries && data.entries.length > 0) {
                  engagementService.setCachedLeaderboard(data.entries);
                  setLeaderboard(data.entries);
                  setLoading(false);
                  setRefreshing(false);
                }
              } catch (e) {}
            }}
            injectedJavaScript={`
              (function() {
                setTimeout(function() {
                  const entries = [];
                  const trs = document.querySelectorAll('tbody tr');
                  const curName = '${apiClient.getCurrentUser().name?.trim().toLowerCase() || ''}';
                  
                  trs.forEach((tr, i) => {
                    const tds = Array.from(tr.querySelectorAll('td')).map(td => td.innerText.trim());
                    if (tds.length >= 4) {
                      const rank = parseInt(tds[0], 10) || (i + 1);
                      const name = (tds[1] || '').replace(/\\s*You\\s*/gi, '').trim() || ('Aspirant #' + rank);
                      const streakMatch = tds[2].match(/(\\d+)/);
                      const streakDays = streakMatch ? parseInt(streakMatch[1], 10) : 0;
                      const badge = tds[3] || (rank <= 3 ? 'Gold' : rank <= 10 ? 'Silver' : 'Bronze');
                      const points = tds[4] ? parseInt(tds[4], 10) : streakDays * 10;
                      
                      const isCurrentUser = tr.className.includes('current-user-row') || 
                                            tr.className.includes('bg-primary') ||
                                            tr.innerHTML.includes('>You<') ||
                                            (!!curName && curName !== 'aspirant' && name.toLowerCase() === curName.toLowerCase());
                      
                      entries.push({ rank, name, streakDays, badge, points, isCurrentUser });
                    }
                  });
                  window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'LEADERBOARD_DATA', entries: entries }));
                }, 1000); // Wait for potential dynamic rendering
              })();
              true;
            `}
          />
        </View>
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 84, // Leave ample room for floating drawer button
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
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
  },
  centerBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#94a3b8',
    fontSize: 14,
  },
  emptyText: {
    marginTop: 12,
    color: '#94a3b8',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySubText: {
    marginTop: 8,
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  refreshBtn: {
    marginTop: 16,
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  refreshBtnText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  podiumContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 20,
    gap: 8,
  },
  podiumCard: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  podiumCardFirst: {
    borderColor: '#f59e0b',
    borderWidth: 2,
    paddingVertical: 16,
    transform: [{ translateY: -6 }],
  },
  medalBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  podiumRank: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  podiumName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 2,
    textAlign: 'center',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(234, 88, 12, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 6,
  },
  streakText: {
    fontSize: 11,
    color: '#fb923c',
    fontWeight: '600',
    marginLeft: 2,
  },
  pointsText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#00e5ff',
    marginTop: 4,
  },
  tableCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  th: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  td: {
    justifyContent: 'center',
  },
  rankCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#cbd5e1',
  },
  studentName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#f8fafc',
  },
  badgeLabel: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 1,
  },
  rowStreak: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakCount: {
    fontSize: 12,
    color: '#cbd5e1',
    marginLeft: 3,
  },
  rowPoints: {
    fontSize: 13,
    fontWeight: '700',
    color: '#00e5ff',
  },
});
