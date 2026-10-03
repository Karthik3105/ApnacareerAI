import 'react-native-gesture-handler';
import {
  GestureHandlerRootView,
  TouchableOpacity as GHTouchableOpacity,
} from 'react-native-gesture-handler';
import * as React from 'react';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { registerRootComponent } from 'expo';

import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createDrawerNavigator, DrawerContentScrollView } from '@react-navigation/drawer';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
  AppRegistry,
  BackHandler,
  Alert,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// Native Screens powered directly by ApnaCareerAI APIs & Models
import HomeScreen from './screens/HomeScreen';
import DoubtsScreen from './screens/DoubtsScreen';
import StudyScreen from './screens/StudyScreen';
import LeaderboardScreen from './screens/LeaderboardScreen';
import CareerScreen from './screens/CareerScreen';
import JobsScreen from './screens/JobsScreen';
import ProfileScreen from './screens/ProfileScreen';
import StreakScreen from './screens/StreakScreen';
import NotesScreen from './screens/NotesScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';
import RoomsScreen from './screens/RoomsScreen';
import PyqScreen from './screens/PyqScreen';
import TimerScreen from './screens/TimerScreen';
import DocumentAnalyzeScreen from './screens/DocumentAnalyzeScreen';
import AuthModal from './components/AuthModal';
import QuizToastManager, { globalNavigationRef } from './components/QuizToastManager';
import { apiClient, UserProfile } from './services/apiClient';

const Drawer = createDrawerNavigator();

const AppTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#f8fafc',
  },
};

export interface DrawerRouteItem {
  id: string;
  name: string;
  icon: string;
}

export interface DrawerCategory {
  title: string;
  badgeCount: number;
  badgeColor: string;
  iconColor: string;
  items: DrawerRouteItem[];
}

const TOP_LEVEL_ITEMS: DrawerRouteItem[] = [
  { id: 'dashboard', name: 'Dashboard', icon: 'home-outline' },
  { id: 'doubts', name: 'Ask Doubt', icon: 'bulb-outline' },
];

const DRAWER_CATEGORIES: DrawerCategory[] = [
  {
    title: 'CAREER',
    badgeCount: 3,
    badgeColor: '#f3e8ff',
    iconColor: '#9333ea',
    items: [
      { id: 'resume', name: 'Resume Builder', icon: 'document-text-outline' },
      { id: 'jobs', name: 'Job Search', icon: 'briefcase-outline' },
      { id: 'document_analyze', name: 'Document Analyze', icon: 'cloud-upload-outline' },
      { id: 'account', name: 'My Account & Profile', icon: 'person-outline' },
    ]
  },
  {
    title: 'PRACTICE',
    badgeCount: 2,
    badgeColor: '#dcfce7',
    iconColor: '#16a34a',
    items: [
      { id: 'quiz', name: 'AI Quizzes', icon: 'help-circle-outline' },
      { id: 'pyq', name: 'PYQ Repository', icon: 'library-outline' },
      { id: 'rooms', name: 'Peer Study Rooms', icon: 'people-outline' },
    ]
  },
  {
    title: 'ENGAGE',
    badgeCount: 5,
    badgeColor: '#fef3c7',
    iconColor: '#d97706',
    items: [
      { id: 'timer', name: 'Focus Timer', icon: 'timer-outline' },
      { id: 'analytics', name: 'Progress Analytics', icon: 'bar-chart-outline' },
      { id: 'notes', name: 'My Notes', icon: 'book-outline' },
      { id: 'streak', name: 'My Streak & Rewards', icon: 'flame-outline' },
      { id: 'leaderboard', name: 'Leaderboard', icon: 'trophy-outline' },
    ]
  }
];

const DRAWER_ITEMS: DrawerRouteItem[] = [
  ...TOP_LEVEL_ITEMS,
  ...DRAWER_CATEGORIES.flatMap(c => c.items)
];

// Custom Left Navigation Drawer Content
function CustomDrawerContent(props: any) {
  const { currentRoute, onNavigate, onOpenAuth, user } = props;

  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    CAREER: true,
    PRACTICE: true,
    ENGAGE: true,
  });

  const toggleCategory = (title: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [title]: !prev[title]
    }));
  };

  return (
    <DrawerContentScrollView
      {...props}
      style={styles.drawerScrollView}
      contentContainerStyle={styles.drawerContentContainer}
      keyboardShouldPersistTaps="handled"
    >
      {/* Profile / Auth Header in Drawer */}
      {!user.isLoggedIn ? (
        <View style={styles.drawerGuestHeader}>
          <GHTouchableOpacity
            style={styles.drawerLoginBtn}
            onPress={() => {
              props.navigation.closeDrawer();
              if (onOpenAuth) onOpenAuth('login');
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="log-in-outline" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
            <Text style={styles.drawerLoginText}>Login</Text>
          </GHTouchableOpacity>

          <GHTouchableOpacity
            style={styles.drawerSignupBtn}
            onPress={() => {
              props.navigation.closeDrawer();
              if (onOpenAuth) onOpenAuth('register');
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="person-add-outline" size={18} color="#ffffff" style={{ marginRight: 8 }} />
            <Text style={styles.drawerSignupText}>Sign Up</Text>
          </GHTouchableOpacity>
        </View>
      ) : (
        <View style={styles.drawerHeader}>
          <View style={styles.drawerAvatar}>
            <Text style={styles.drawerAvatarLetter}>
              {(user.name || 'A').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.drawerHeaderInfo}>
            <View style={styles.drawerHeaderTopRow}>
              <Text style={styles.drawerName} numberOfLines={1}>
                {user.name || 'Aspirant'}
              </Text>
              {user.isPremium && (
                <View style={styles.planBadge}>
                  <Text style={styles.planBadgeText}>
                    PRO SCHOLAR
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      )}

      {user.isLoggedIn && (
        <View style={styles.drawerLinksContainer}>
          {/* Top Level Items */}
          {TOP_LEVEL_ITEMS.map((item) => {
            const isSelected = currentRoute.id === item.id;
            return (
              <GHTouchableOpacity
                key={item.id}
                style={[styles.drawerItem, isSelected && styles.drawerItemActive]}
                onPress={() => {
                  onNavigate(item);
                  props.navigation.closeDrawer();
                }}
                activeOpacity={0.75}
              >
                <View style={styles.drawerIconBox}>
                  <Ionicons
                    name={item.icon as any}
                    size={22}
                    color={isSelected ? '#00e5ff' : '#64748b'}
                  />
                </View>
                <Text style={[styles.drawerItemText, isSelected && styles.drawerItemTextActive]}>
                  {item.name}
                </Text>
              </GHTouchableOpacity>
            );
          })}

          <View style={styles.drawerDivider} />

          {/* Categories */}
          {DRAWER_CATEGORIES.map((category) => {
            const isExpanded = expandedCategories[category.title];
            return (
              <View key={category.title} style={styles.categoryContainer}>
                <GHTouchableOpacity
                  style={styles.categoryHeader}
                  onPress={() => toggleCategory(category.title)}
                  activeOpacity={0.7}
                >
                  <View style={styles.categoryHeaderLeft}>
                    <Ionicons name={category.title === 'CAREER' ? 'briefcase-outline' : category.title === 'PRACTICE' ? 'school-outline' : 'flash-outline'} size={18} color={category.iconColor} />
                    <Text style={styles.categoryTitle}>{category.title}</Text>
                    <View style={[styles.categoryCountBadge, { backgroundColor: category.badgeColor }]}>
                      <Text style={[styles.categoryCountText, { color: category.iconColor }]}>{category.badgeCount}</Text>
                    </View>
                  </View>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#64748b"
                  />
                </GHTouchableOpacity>

                {isExpanded && (
                  <View style={styles.categoryItemsList}>
                    {category.items.map((item) => {
                      const isSelected = currentRoute.id === item.id;
                      return (
                        <GHTouchableOpacity
                          key={item.id}
                          style={[styles.drawerItem, styles.drawerSubItem, isSelected && styles.drawerItemActive]}
                          onPress={() => {
                            onNavigate(item);
                            props.navigation.closeDrawer();
                          }}
                          activeOpacity={0.75}
                        >
                          <View style={styles.drawerIconBox}>
                            <Ionicons
                              name={item.icon as any}
                              size={20}
                              color={isSelected ? '#00e5ff' : '#64748b'}
                            />
                          </View>
                          <Text style={[styles.drawerItemText, isSelected && styles.drawerItemTextActive]}>
                            {item.name}
                          </Text>
                        </GHTouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Log Out Option for logged-in users */}
      {user.isLoggedIn && (
        <GHTouchableOpacity
          style={styles.drawerLogoutBtn}
          onPress={() => {
            Alert.alert('Log Out', 'Are you sure you want to log out of your account?', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Log Out',
                style: 'destructive',
                onPress: () => {
                  apiClient.logout();
                  props.navigation.closeDrawer();
                },
              },
            ]);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color="#f87171" style={{ marginRight: 8 }} />
          <Text style={styles.drawerLogoutText}>Log Out</Text>
        </GHTouchableOpacity>
      )}

      <View style={styles.drawerFooter}>
        <Text style={styles.drawerFooterText}>ApnaCareerAI v1.1.0 • Native Engine</Text>
      </View>
    </DrawerContentScrollView>
  );
}

// Main Native Container Screen
function MainContent(props: any) {
  const { currentRoute, onNavigate, onGoBack, onOpenAuth, user, navigation } = props;
  const insets = useSafeAreaInsets();

  const isHome = currentRoute.id === 'dashboard';

  return (
    <View style={styles.mainContainer}>
      {/* Floating Menu Button (Top-Left) */}
      <View style={[styles.floatingGroup, { top: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => navigation.openDrawer()}
          activeOpacity={0.85}
          accessibilityLabel="Open Menu"
        >
          <Ionicons name="menu" size={22} color="#00e5ff" />
        </TouchableOpacity>

        {/* Floating Back Button when inside a deep route */}
        {!isHome && (
          <TouchableOpacity
            style={[styles.floatingButton, styles.floatingBackButton]}
            onPress={onGoBack}
            activeOpacity={0.85}
            accessibilityLabel="Back to Previous Page"
          >
            <Ionicons name="arrow-back" size={20} color="#ffffff" />
          </TouchableOpacity>
        )}
      </View>

      {/* Screen Router */}
      <View style={styles.screenWrapper}>
        {currentRoute.id === 'dashboard' && (
          <HomeScreen
            onNavigateTab={onNavigate}
            onOpenAuth={onOpenAuth}
            userName={user.name}
            isLoggedIn={user.isLoggedIn}
            isPremium={user.isPremium}
          />
        )}
        {currentRoute.id === 'doubts' && <DoubtsScreen initialTab="ask" />}
        {currentRoute.id === 'doubts_history' && <DoubtsScreen initialTab="history" />}
        {currentRoute.id === 'document_analyze' && <DocumentAnalyzeScreen />}
        {currentRoute.id === 'quiz' && <StudyScreen />}
        {currentRoute.id === 'rooms' && <RoomsScreen onNavigateTab={onNavigate} />}
        {currentRoute.id === 'pyq' && <PyqScreen />}
        {currentRoute.id === 'streak' && <StreakScreen onNavigateTab={onNavigate} userName={user.name} />}
        {currentRoute.id === 'notes' && <NotesScreen />}
        {currentRoute.id === 'analytics' && <AnalyticsScreen onNavigateTab={onNavigate} />}
        {currentRoute.id === 'leaderboard' && <LeaderboardScreen />}
        {currentRoute.id === 'timer' && <TimerScreen onNavigateTab={onNavigate} />}
        {currentRoute.id === 'resume' && <CareerScreen onNavigateTab={onNavigate} />}
        {currentRoute.id === 'jobs' && <JobsScreen onNavigateTab={onNavigate} />}
        {currentRoute.id === 'account' && <ProfileScreen onNavigateTab={onNavigate} />}
      </View>
    </View>
  );
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<DrawerRouteItem>(DRAWER_ITEMS[0]);
  const [routeHistory, setRouteHistory] = useState<DrawerRouteItem[]>([DRAWER_ITEMS[0]]);
  const [currentUser, setCurrentUser] = useState<UserProfile>(apiClient.getCurrentUser());
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    const unsub = apiClient.onAuthChange((user) => {
      setCurrentUser(user);
      // Redirect to dashboard if logged out while on a protected screen
      if (!user.isLoggedIn) {
        setRouteHistory((prev) => {
          const current = prev[prev.length - 1];
          if (current && current.id !== 'dashboard') {
            const dashboardRoute = DRAWER_ITEMS.find((i) => i.id === 'dashboard') || DRAWER_ITEMS[0];
            setCurrentRoute(dashboardRoute);
            return [dashboardRoute];
          }
          return prev;
        });
      }
    });
    return unsub;
  }, []);

  const openAuthModal = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalVisible(true);
  }, []);

  const navigateTo = useCallback((routeOrId: DrawerRouteItem | string) => {
    let targetRoute: DrawerRouteItem;
    if (typeof routeOrId === 'string') {
      const found = DRAWER_ITEMS.find((item) => item.id === routeOrId);
      targetRoute = found || { id: routeOrId, name: routeOrId, icon: 'apps-outline' };
    } else {
      targetRoute = routeOrId;
    }

    if (!currentUser.isLoggedIn && targetRoute.id !== 'dashboard') {
      openAuthModal('login');
      return;
    }

    setCurrentRoute(targetRoute);
    setRouteHistory((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].id === targetRoute.id) return prev;
      return [...prev, targetRoute];
    });
  }, [currentUser.isLoggedIn, openAuthModal]);

  const goBack = useCallback(() => {
    if (routeHistory.length > 1) {
      const updated = [...routeHistory];
      updated.pop(); // remove current route
      const prev = updated[updated.length - 1];
      setRouteHistory(updated);
      setCurrentRoute(prev);
      return true; // handled back navigation
    } else if (currentRoute.id !== 'dashboard') {
      setCurrentRoute(DRAWER_ITEMS[0]);
      setRouteHistory([DRAWER_ITEMS[0]]);
      return true; // returned to home dashboard
    }
    return false; // let Android exit app only when on Dashboard root
  }, [routeHistory, currentRoute]);

  // Global Hardware Back Button Listener
  useEffect(() => {
    const onBackPress = () => {
      return goBack();
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [goBack]);

  useEffect(() => {
    apiClient.checkAuth().then((u) => setCurrentUser(u));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer theme={AppTheme} ref={globalNavigationRef}>
          <StatusBar style="light" backgroundColor="#070b14" />
          <Drawer.Navigator
            screenOptions={{
              headerShown: false,
              drawerType: 'front',
              drawerStyle: {
                width: 290,
                backgroundColor: '#0b1120',
              },
            }}
            drawerContent={(props) => (
              <CustomDrawerContent
                {...props}
                currentRoute={currentRoute}
                onNavigate={navigateTo}
                onOpenAuth={openAuthModal}
                user={currentUser}
              />
            )}
          >
            <Drawer.Screen name="Main">
              {(props) => (
                <MainContent
                  {...props}
                  currentRoute={currentRoute}
                  onNavigate={navigateTo}
                  onGoBack={goBack}
                  onOpenAuth={openAuthModal}
                  user={currentUser}
                />
              )}
            </Drawer.Screen>
          </Drawer.Navigator>

          {/* Global Native Auth Modal */}
          <AuthModal
            visible={authModalVisible}
            initialMode={authModalMode}
            onClose={() => setAuthModalVisible(false)}
          />
          <QuizToastManager />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

registerRootComponent(App);

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  screenWrapper: {
    flex: 1,
  },
  floatingGroup: {
    position: 'absolute',
    left: 14,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  floatingButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  floatingBackButton: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  drawerScrollView: {
    backgroundColor: '#0b1120',
  },
  drawerContentContainer: {
    paddingBottom: 70,
  },
  drawerGuestHeader: {
    padding: 16,
    paddingTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  drawerLoginBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  drawerLoginText: {
    color: '#e2e8f0',
    fontSize: 13.5,
    fontWeight: '700',
  },
  drawerSignupBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#1d4ed8',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  drawerSignupText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  drawerLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  drawerLogoutText: {
    color: '#f87171',
    fontSize: 13,
    fontWeight: '700',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 24,
  },
  drawerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#00e5ff',
  },
  drawerAvatarLetter: {
    fontSize: 18,
    fontWeight: '800',
    color: '#00e5ff',
  },
  drawerHeaderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  drawerHeaderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  drawerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  drawerBadgeRow: {
    flexDirection: 'row',
    marginTop: 3,
  },
  planBadge: {
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.4)',
  },
  planBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#00e5ff',
  },
  drawerLinksContainer: {
    paddingTop: 8,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 10,
    marginHorizontal: 16,
  },
  drawerSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    marginVertical: 6,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginHorizontal: 10,
    borderRadius: 12,
    marginBottom: 4,
  },
  drawerItemActive: {
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  drawerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  drawerIconBoxActive: {
    backgroundColor: '#1d4ed8',
  },
  drawerItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  drawerItemTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
  categoryContainer: {
    marginBottom: 6,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: '#111827',
    marginBottom: 4,
  },
  categoryHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 8,
    marginRight: 8,
    letterSpacing: 0.5,
    color: '#e2e8f0',
  },
  categoryCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
  },
  categoryCountText: {
    fontSize: 10,
    fontWeight: '800',
  },
  categoryItemsList: {
    paddingBottom: 4,
  },
  drawerSubItem: {
    paddingVertical: 8,
    paddingLeft: 20,
  },
  drawerHistoryBox: {
    marginVertical: 2,
  },
  drawerDoubtHistoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 4,
    gap: 8,
  },
  drawerDoubtDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  drawerDoubtQText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#e2e8f0',
  },
  drawerDoubtDateText: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  drawerFooter: {
    padding: 16,
    alignItems: 'center',
  },
  drawerFooterText: {
    fontSize: 11,
    color: '#64748b',
  },
});
