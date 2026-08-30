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
  { id: 'leaderboard', name: 'All India Leaderboard', icon: 'trophy-outline' },
  { id: 'pyq', name: 'PYQ Repository', icon: 'library-outline' },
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
  const { currentRoute, setCurrentRoute, user } = props;
  const insets = useSafeAreaInsets();

  const handleNavigate = (routeId: string) => {
    const found = DRAWER_ITEMS.find((item) => item.id === routeId);
    if (found) {
      setCurrentRoute(found);
    } else {
      setCurrentRoute({ id: routeId, name: routeId, icon: 'apps-outline' });
    }
  };

  const isHome = currentRoute.id === 'dashboard';

  // Render the native screen corresponding to the selected route
  const renderScreen = () => {
    switch (currentRoute.id) {
      case 'dashboard':
        return (
          <HomeScreen
            onNavigateTab={handleNavigate}
            userName={user.name}
            isPremium={user.isPremium}
          />
        );
      case 'doubts':
        return <DoubtsScreen />;
      case 'quiz':
      case 'pyq':
      case 'timer':
        return <StudyScreen />;
      case 'leaderboard':
        return <LeaderboardScreen />;
      case 'resume':
        return <CareerScreen onNavigateTab={handleNavigate} />;
      case 'jobs':
        return <JobsScreen />;
      case 'account':
        return <ProfileScreen onNavigateTab={handleNavigate} />;
      default:
        return (
          <HomeScreen
            onNavigateTab={handleNavigate}
            userName={user.name}
            isPremium={user.isPremium}
          />
        );
    }
  };

  return (
    <View style={styles.mainContainer}>
      {/* Floating Menu Button (Top Left) - No toolbar across screen */}
      <View style={[styles.floatingGroup, { top: Math.max(insets.top + 8, 16) }]}>
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => props.navigation.openDrawer()}
          activeOpacity={0.8}
        >
          <Ionicons name="menu" size={22} color="#ffffff" />
        </TouchableOpacity>

        {/* Back to Home button when browsing other screens */}
        {!isHome && (
          <TouchableOpacity
            style={[styles.floatingButton, styles.floatingBackButton]}
            onPress={() => handleNavigate('dashboard')}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color="#2563eb" />
          </TouchableOpacity>
        )}
      </View>

      {/* Screen View */}
      <View style={styles.screenWrapper}>{renderScreen()}</View>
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
        <StatusBar style="dark" backgroundColor="#f8fafc" />
        <Drawer.Navigator
          screenOptions={{
            headerShown: false,
            drawerType: 'front',
            drawerStyle: {
              width: 290,
              backgroundColor: '#ffffff',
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
    backgroundColor: '#f8fafc',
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  floatingBackButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  drawerScrollView: {
    backgroundColor: '#ffffff',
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
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#2563eb',
  },
  drawerAvatarLetter: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2563eb',
  },
  drawerHeaderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  drawerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  drawerBadgeRow: {
    flexDirection: 'row',
    marginTop: 3,
  },
  planBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  planBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#2563eb',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 10,
    marginHorizontal: 16,
  },
  drawerSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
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
    backgroundColor: '#eff6ff',
  },
  drawerIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  drawerIconBoxActive: {
    backgroundColor: '#dbeafe',
  },
  drawerItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  drawerItemTextActive: {
    color: '#2563eb',
    fontWeight: '700',
  },
  drawerFooter: {
    padding: 16,
    alignItems: 'center',
  },
  drawerFooterText: {
    fontSize: 11,
    color: '#94a3b8',
  },
});
