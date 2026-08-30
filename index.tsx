import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';
import React, { useState, useEffect } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createDrawerNavigator, DrawerContentScrollView } from '@react-navigation/drawer';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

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

const DRAWER_ITEMS: DrawerRouteItem[] = [
  { id: 'dashboard', name: 'Dashboard', icon: 'home-outline' },
  { id: 'doubts', name: 'Ask Doubt (AI Solver)', icon: 'chatbubble-outline' },
  { id: 'quiz', name: 'AI Quizzes', icon: 'sparkles-outline' },
  { id: 'rooms', name: 'Peer Study Rooms & Battles', icon: 'people-outline' },
  { id: 'pyq', name: 'Official PYQ Repository', icon: 'library-outline' },
  { id: 'streak', name: 'My Streak & Rewards', icon: 'flame-outline' },
  { id: 'notes', name: 'Notes & Bookmarks', icon: 'bookmark-outline' },
  { id: 'analytics', name: 'Progress Analytics', icon: 'bar-chart-outline' },
  { id: 'leaderboard', name: 'All India Leaderboard', icon: 'trophy-outline' },
  { id: 'timer', name: 'Focus Timer', icon: 'timer-outline' },
  { id: 'resume', name: 'Resume Builder', icon: 'document-text-outline' },
  { id: 'jobs', name: 'Job Search', icon: 'briefcase-outline' },
  { id: 'account', name: 'My Account & Profile', icon: 'person-outline' },
];

// Custom Left Navigation Drawer Content
function CustomDrawerContent(props: any) {
  const { currentRoute, setCurrentRoute, user } = props;

  return (
    <DrawerContentScrollView {...props} style={styles.drawerScrollView}>
      {/* Profile Header in Drawer */}
      <View style={styles.drawerHeader}>
        <View style={styles.drawerAvatar}>
          <Text style={styles.drawerAvatarLetter}>
            {(user.name || 'A').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.drawerHeaderInfo}>
          <Text style={styles.drawerName} numberOfLines={1}>
            {user.name || 'Guest Aspirant'}
          </Text>
          <View style={styles.drawerBadgeRow}>
            <View style={styles.planBadge}>
              <Text style={styles.planBadgeText}>
                {user.isPremium ? 'PRO SCHOLAR' : 'FREE PLAN'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.drawerDivider} />

      {/* Navigation Links */}
      <Text style={styles.drawerSectionLabel}>APNACAREERAI SUITE</Text>
      {DRAWER_ITEMS.map((item) => {
        const isSelected = currentRoute.id === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.drawerItem, isSelected && styles.drawerItemActive]}
            onPress={() => {
              setCurrentRoute(item);
              props.navigation.closeDrawer();
            }}
            activeOpacity={0.75}
          >
            <View style={[styles.drawerIconBox, isSelected && styles.drawerIconBoxActive]}>
              <Ionicons
                name={item.icon as any}
                size={18}
                color={isSelected ? '#2563eb' : '#64748b'}
              />
            </View>
            <Text style={[styles.drawerItemText, isSelected && styles.drawerItemTextActive]}>
              {item.name}
            </Text>
          </TouchableOpacity>
        );
      })}

      <View style={styles.drawerDivider} />
      <View style={styles.drawerFooter}>
        <Text style={styles.drawerFooterText}>ApnaCareerAI v1.1.0 • Native Engine</Text>
      </View>
    </DrawerContentScrollView>
  );
}

// Main Native Container Screen
function MainContent(props: any) {
  const { currentRoute, setCurrentRoute, user, navigation } = props;
  const insets = useSafeAreaInsets();

  const handleNavigate = (routeId: string) => {
    const found = DRAWER_ITEMS.find((item) => item.id === routeId);
    if (found) {
      setCurrentRoute(found);
    } else {
      setCurrentRoute({ id: routeId, name: routeId, icon: 'apps-outline' });
    }
  };

  const handleBackToHome = () => {
    setCurrentRoute(DRAWER_ITEMS[0]);
  };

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
            onPress={handleBackToHome}
            activeOpacity={0.85}
            accessibilityLabel="Back to Dashboard"
          >
            <Ionicons name="arrow-back" size={20} color="#ffffff" />
          </TouchableOpacity>
        )}
      </View>

      {/* Screen Router */}
      <View style={styles.screenWrapper}>
        {currentRoute.id === 'dashboard' && <HomeScreen onNavigateTab={handleNavigate} userName={user.name} isPremium={user.isPremium} />}
        {currentRoute.id === 'doubts' && <DoubtsScreen />}
        {currentRoute.id === 'quiz' && <StudyScreen />}
        {currentRoute.id === 'rooms' && <RoomsScreen onNavigateTab={handleNavigate} />}
        {currentRoute.id === 'pyq' && <PyqScreen />}
        {currentRoute.id === 'streak' && <StreakScreen onNavigateTab={handleNavigate} />}
        {currentRoute.id === 'notes' && <NotesScreen />}
        {currentRoute.id === 'analytics' && <AnalyticsScreen onNavigateTab={handleNavigate} />}
        {currentRoute.id === 'leaderboard' && <LeaderboardScreen />}
        {currentRoute.id === 'timer' && <StudyScreen />}
        {currentRoute.id === 'resume' && <CareerScreen onNavigateTab={handleNavigate} />}
        {currentRoute.id === 'jobs' && <JobsScreen />}
        {currentRoute.id === 'account' && <ProfileScreen onNavigateTab={handleNavigate} />}
      </View>
    </View>
  );
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<DrawerRouteItem>(DRAWER_ITEMS[0]);
  const [currentUser, setCurrentUser] = useState<UserProfile>(apiClient.getCurrentUser());

  useEffect(() => {
    const unsub = apiClient.onAuthChange((u) => {
      setCurrentUser(u);
    });
    apiClient.checkAuth().then((u) => setCurrentUser(u));
    return unsub;
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={AppTheme}>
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
              setCurrentRoute={setCurrentRoute}
              user={currentUser}
            />
          )}
        >
          <Drawer.Screen name="Main">
            {(props) => (
              <MainContent
                {...props}
                currentRoute={currentRoute}
                setCurrentRoute={setCurrentRoute}
                user={currentUser}
              />
            )}
          </Drawer.Screen>
        </Drawer.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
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
    borderRadius: 10,
    marginBottom: 2,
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
  drawerFooter: {
    padding: 16,
    alignItems: 'center',
  },
  drawerFooterText: {
    fontSize: 11,
    color: '#64748b',
  },
});
