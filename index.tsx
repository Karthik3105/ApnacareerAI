import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';
import React, { useState, useEffect, useRef } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createDrawerNavigator, DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  DeviceEventEmitter,
  Linking,
  Animated,
  Platform,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import WebViewScreen from './components/WebViewScreen';

const Drawer = createDrawerNavigator();

const MyTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#0f172a',
  },
};

export interface DrawerRouteItem {
  name: string;
  url: string;
  icon: string;
  isMaterial?: boolean;
}

const MAIN_ITEMS: DrawerRouteItem[] = [
  { name: 'Dashboard', url: 'https://www.apnacareerai.in/dashboard', icon: 'home-outline', isMaterial: false },
  { name: 'Ask Doubt', url: 'https://www.apnacareerai.in/doubts/ask', icon: 'head-lightbulb-outline', isMaterial: true },
];

const CAREER_ITEMS: DrawerRouteItem[] = [
  { name: 'Resume Builder', url: 'https://www.apnacareerai.in/resume/builder', icon: 'document-text-outline', isMaterial: false },
  { name: 'Job Search', url: 'https://www.apnacareerai.in/jobs/search', icon: 'briefcase-outline', isMaterial: false },
  { name: 'Document Analyze', url: 'https://www.apnacareerai.in/uploads/upload', icon: 'cloud-upload-outline', isMaterial: false },
];

const PRACTICE_ITEMS: DrawerRouteItem[] = [
  { name: 'AI Quizzes', url: 'https://www.apnacareerai.in/quiz/', icon: 'school-outline', isMaterial: false },
  { name: 'PYQ Repository', url: 'https://www.apnacareerai.in/pyq/', icon: 'library-outline', isMaterial: false },
];

const ENGAGE_ITEMS: DrawerRouteItem[] = [
  { name: 'Focus Timer', url: 'https://www.apnacareerai.in/engagement/timer', icon: 'timer-outline', isMaterial: false },
  { name: 'Exam Countdown', url: 'https://www.apnacareerai.in/engagement/exams', icon: 'calendar-outline', isMaterial: false },
  { name: 'My Notes', url: 'https://www.apnacareerai.in/engagement/notes', icon: 'journal-outline', isMaterial: false },
  { name: 'My Streak', url: 'https://www.apnacareerai.in/engagement/dashboard', icon: 'flame-outline', isMaterial: false },
  { name: 'Analytics', url: 'https://www.apnacareerai.in/engagement/analytics', icon: 'analytics-outline', isMaterial: false },
];

const COMMUNITY_ITEMS: DrawerRouteItem[] = [
  { name: 'Peer Study Rooms', url: 'https://www.apnacareerai.in/rooms/lobby', icon: 'people-outline', isMaterial: false },
  { name: 'Leaderboard', url: 'https://www.apnacareerai.in/engagement/leaderboard', icon: 'trophy-outline', isMaterial: false },
];

const ACCOUNT_ITEMS: DrawerRouteItem[] = [
  { name: 'My Account', url: 'https://www.apnacareerai.in/payments/account', icon: 'person-outline', isMaterial: false },
  { name: 'Doubt History', url: 'https://www.apnacareerai.in/doubts/history', icon: 'time-outline', isMaterial: false },
  { name: 'My Resumes', url: 'https://www.apnacareerai.in/resume/my-resumes', icon: 'documents-outline', isMaterial: false },
];

// Bottom navigation items for high-frequency mobile access
const BOTTOM_NAV_TABS = [
  { id: 'home', name: 'Dashboard', url: 'https://www.apnacareerai.in/dashboard', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
  { id: 'quiz', name: 'AI Quizzes', url: 'https://www.apnacareerai.in/quiz/', icon: 'school', iconOutline: 'school-outline', label: 'Quizzes' },
  { id: 'doubt', name: 'Ask Doubt', url: 'https://www.apnacareerai.in/doubts/ask', icon: 'chatbubbles', iconOutline: 'chatbubbles-outline', label: 'Ask AI', isCenter: true },
  { id: 'streak', name: 'My Streak', url: 'https://www.apnacareerai.in/engagement/dashboard', icon: 'flame', iconOutline: 'flame-outline', label: 'Streak', isStreak: true },
  { id: 'menu', name: 'Menu', url: '', icon: 'grid', iconOutline: 'grid-outline', label: 'Menu', isMenu: true },
];

// Native Top App Bar Component
function NativeHeader({
  currentRoute,
  canGoBack,
  onOpenDrawer,
  onGoBack,
  onRefresh,
  isLoggedIn,
  userName,
  isPremium,
  onNavigateProfile,
}: any) {
  const insets = useSafeAreaInsets();
  const spinAnim = useRef(new Animated.Value(0)).current;

  const handleRefreshPress = () => {
    Animated.timing(spinAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start(() => spinAnim.setValue(0));
    onRefresh();
  };

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.headerContainer, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 0) }]}>
      <View style={styles.headerContent}>
        {/* Left Section: Back or Menu */}
        <View style={styles.headerLeft}>
          {canGoBack ? (
            <View style={styles.headerButtonGroup}>
              <TouchableOpacity
                onPress={onGoBack}
                style={styles.headerIconButton}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="arrow-back" size={22} color="#f8fafc" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onOpenDrawer}
                style={[styles.headerIconButton, { marginLeft: 4 }]}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="menu-outline" size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={onOpenDrawer}
              style={styles.headerIconButton}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="menu-outline" size={24} color="#f8fafc" />
            </TouchableOpacity>
          )}
        </View>

        {/* Center Section: App Brand & Current Section */}
        <View style={styles.headerCenter}>
          <View style={styles.headerTitleRow}>
            <LinearGradient
              colors={['#3b82f6', '#8b5cf6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoBadge}
            >
              <Ionicons name="sparkles" size={12} color="#ffffff" />
            </LinearGradient>
            <Text style={styles.headerTitleText} numberOfLines={1}>ApnaCareerAI</Text>
          </View>
          <Text style={styles.headerSubtitleText} numberOfLines={1}>
            {currentRoute?.name || 'Dashboard'}
          </Text>
        </View>

        {/* Right Section: Refresh & Profile Action */}
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={handleRefreshPress}
            style={styles.headerIconButton}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Ionicons name="refresh-outline" size={20} color="#cbd5e1" />
            </Animated.View>
          </TouchableOpacity>

          {isLoggedIn ? (
            <TouchableOpacity
              onPress={onNavigateProfile}
              style={styles.avatarButton}
              activeOpacity={0.75}
            >
              <LinearGradient
                colors={isPremium ? ['#f59e0b', '#d97706'] : ['#2563eb', '#1d4ed8']}
                style={styles.avatarGradient}
              >
                <Text style={styles.avatarText}>
                  {userName ? userName.charAt(0).toUpperCase() : 'U'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={onNavigateProfile}
              style={styles.signInButton}
              activeOpacity={0.8}
            >
              <Text style={styles.signInButtonText}>Login</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

// Native Bottom Navigation Bar Component
function NativeBottomBar({ currentRoute, onSelectTab, onOpenMenu }: any) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bottomBarContainer, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      {BOTTOM_NAV_TABS.map((tab) => {
        const isMenu = tab.isMenu;
        const isCenter = tab.isCenter;
        const isStreak = tab.isStreak;
        const isActive = !isMenu && (currentRoute.name === tab.name || currentRoute.url === tab.url);

        const handlePress = () => {
          if (isMenu) {
            onOpenMenu();
          } else {
            onSelectTab(tab);
          }
        };

        if (isCenter) {
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={handlePress}
              activeOpacity={0.85}
              style={styles.centerTabWrapper}
            >
              <LinearGradient
                colors={isActive ? ['#1d4ed8', '#2563eb', '#3b82f6'] : ['#2563eb', '#3b82f6', '#60a5fa']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.centerTabPill}
              >
                <Ionicons name="chatbubbles" size={18} color="#ffffff" />
                <Text style={styles.centerTabText}>{tab.label}</Text>
              </LinearGradient>
            </TouchableOpacity>
          );
        }

        const iconColor = isActive
          ? (isStreak ? '#f59e0b' : '#38bdf8')
          : '#64748b';

        return (
          <TouchableOpacity
            key={tab.id}
            onPress={handlePress}
            activeOpacity={0.7}
            style={styles.bottomTabItem}
          >
            <View style={[styles.tabIconWrapper, isActive && styles.tabIconWrapperActive]}>
              <Ionicons
                name={(isActive ? tab.icon : tab.iconOutline) as any}
                size={20}
                color={iconColor}
              />
            </View>
            <Text
              style={[
                styles.bottomTabLabel,
                isActive && (isStreak ? styles.bottomTabLabelStreak : styles.bottomTabLabelActive),
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// Drawer Content Component
function CustomDrawerContent(props: any) {
  const { currentRoute, setCurrentRoute, isLoggedIn, userName, isPremium } = props;
  const [isCareerExpanded, setIsCareerExpanded] = useState(true);
  const [isPracticeExpanded, setIsPracticeExpanded] = useState(true);
  const [isEngageExpanded, setIsEngageExpanded] = useState(true);
  const [isCommunityExpanded, setIsCommunityExpanded] = useState(true);

  const renderItem = (item: DrawerRouteItem, isSubItem: boolean = false) => (
    <View key={item.name} style={isSubItem ? styles.subItemWrapper : undefined}>
      <DrawerItem
        label={item.name}
        icon={({ color, size }) =>
          item.isMaterial ? (
            <MaterialCommunityIcons name={item.icon as any} size={size} color={color} />
          ) : (
            <Ionicons name={item.icon as any} size={size} color={color} />
          )
        }
        focused={currentRoute.name === item.name}
        onPress={() => {
          setCurrentRoute({ ...item });
          props.navigation.closeDrawer();
        }}
        inactiveTintColor="#334155"
        activeTintColor="#2563eb"
        activeBackgroundColor="#eff6ff"
        labelStyle={{ fontSize: 14, fontWeight: '600' }}
      />
    </View>
  );

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.drawerScrollView}>
      {isLoggedIn ? (
        <>
          {/* User Profile Header Card */}
          <LinearGradient
            colors={['#1e293b', '#0f172a']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.drawerProfileCard}
          >
            <View style={styles.profileAvatarWrapper}>
              <LinearGradient
                colors={isPremium ? ['#f59e0b', '#b45309'] : ['#3b82f6', '#1d4ed8']}
                style={styles.profileAvatar}
              >
                <Text style={styles.profileAvatarText}>
                  {userName ? userName.charAt(0).toUpperCase() : 'U'}
                </Text>
              </LinearGradient>
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>{userName}</Text>
              <View style={styles.badgeRow}>
                {isPremium ? (
                  <View style={styles.premiumPill}>
                    <Ionicons name="star" size={10} color="#000" style={{ marginRight: 3 }} />
                    <Text style={styles.premiumPillText}>PREMIUM</Text>
                  </View>
                ) : (
                  <View style={styles.studentPill}>
                    <Text style={styles.studentPillText}>ASPIRANT</Text>
                  </View>
                )}
              </View>
            </View>
          </LinearGradient>

          <View style={styles.drawerSeparator} />

          {/* Main Navigation Items */}
          {MAIN_ITEMS.map((item) => renderItem(item))}

          {/* Career Section */}
          <View style={styles.sectionContainer}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => setIsCareerExpanded(!isCareerExpanded)}
              activeOpacity={0.7}
            >
              <View style={styles.sectionTitleRow}>
                <Ionicons name="briefcase-outline" size={18} color="#8b5cf6" />
                <Text style={styles.sectionHeaderText}>CAREER</Text>
                <View style={styles.badgePurple}>
                  <Text style={styles.badgePurpleText}>{CAREER_ITEMS.length}</Text>
                </View>
              </View>
              <Ionicons
                name={isCareerExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
                size={18}
                color="#64748b"
              />
            </TouchableOpacity>

            {isCareerExpanded && (
              <View style={styles.sectionItemsContainer}>
                {CAREER_ITEMS.map((item) => renderItem(item, true))}
              </View>
            )}
          </View>

          {/* Practice Section */}
          <View style={styles.sectionContainer}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => setIsPracticeExpanded(!isPracticeExpanded)}
              activeOpacity={0.7}
            >
              <View style={styles.sectionTitleRow}>
                <Ionicons name="school-outline" size={18} color="#10b981" />
                <Text style={styles.sectionHeaderText}>PRACTICE</Text>
                <View style={styles.badgeGreen}>
                  <Text style={styles.badgeGreenText}>{PRACTICE_ITEMS.length}</Text>
                </View>
              </View>
              <Ionicons
                name={isPracticeExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
                size={18}
                color="#64748b"
              />
            </TouchableOpacity>

            {isPracticeExpanded && (
              <View style={styles.sectionItemsContainer}>
                {PRACTICE_ITEMS.map((item) => renderItem(item, true))}
              </View>
            )}
          </View>

          {/* Engage Section */}
          <View style={styles.sectionContainer}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => setIsEngageExpanded(!isEngageExpanded)}
              activeOpacity={0.7}
            >
              <View style={styles.sectionTitleRow}>
                <Ionicons name="flash-outline" size={18} color="#d97706" />
                <Text style={styles.sectionHeaderText}>ENGAGE</Text>
                <View style={styles.badgeOrange}>
                  <Text style={styles.badgeOrangeText}>{ENGAGE_ITEMS.length}</Text>
                </View>
              </View>
              <Ionicons
                name={isEngageExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
                size={18}
                color="#64748b"
              />
            </TouchableOpacity>

            {isEngageExpanded && (
              <View style={styles.sectionItemsContainer}>
                {ENGAGE_ITEMS.map((item) => renderItem(item, true))}
              </View>
            )}
          </View>

          {/* Community Section */}
          <View style={styles.sectionContainer}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => setIsCommunityExpanded(!isCommunityExpanded)}
              activeOpacity={0.7}
            >
              <View style={styles.sectionTitleRow}>
                <Ionicons name="people-circle-outline" size={18} color="#0284c7" />
                <Text style={styles.sectionHeaderText}>COMMUNITY</Text>
                <View style={styles.badgeBlue}>
                  <Text style={styles.badgeBlueText}>NEW</Text>
                </View>
              </View>
              <Ionicons
                name={isCommunityExpanded ? 'chevron-up-outline' : 'chevron-down-outline'}
                size={18}
                color="#64748b"
              />
            </TouchableOpacity>

            {isCommunityExpanded && (
              <View style={styles.sectionItemsContainer}>
                {COMMUNITY_ITEMS.map((item) => renderItem(item, true))}
              </View>
            )}
          </View>

          {/* Account Section Divider */}
          <View style={styles.divider} />

          {ACCOUNT_ITEMS.map((item) => renderItem(item))}

          {/* Logout Button */}
          <DrawerItem
            label="Logout"
            icon={({ color, size }) => <Ionicons name="log-out-outline" size={size} color={color} />}
            onPress={() => {
              setCurrentRoute({
                name: 'Logout',
                url: 'https://www.apnacareerai.in/auth/logout?t=' + Date.now(),
                icon: 'log-out-outline',
                isMaterial: false,
              });
              props.navigation.closeDrawer();
            }}
            inactiveTintColor="#ef4444"
            activeTintColor="#dc2626"
            focused={currentRoute.name === 'Logout'}
          />

          {/* Footer Branding */}
          <View style={styles.drawerFooter}>
            <View style={styles.drawerFooterRow}>
              <Ionicons name="shield-checkmark-outline" size={14} color="#64748b" />
              <Text style={styles.drawerFooterText}>ApnaCareerAI v1.1.0</Text>
            </View>
            <Text style={styles.drawerFooterSub}>Powered by Advanced AI</Text>
          </View>
        </>
      ) : (
        <>
          {/* Guest Header Card */}
          <LinearGradient
            colors={['#1e293b', '#0f172a']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.guestProfileCard}
          >
            <View style={styles.guestLockBadge}>
              <Ionicons name="lock-closed" size={20} color="#ffffff" />
            </View>
            <View style={styles.guestTextContainer}>
              <Text style={styles.guestTitle}>ApnaCareerAI</Text>
              <Text style={styles.guestSubtitle}>Sign in to unlock all exam tools</Text>
            </View>
          </LinearGradient>

          <View style={styles.drawerSeparator} />

          {/* 1. Login Option */}
          <DrawerItem
            label="Login"
            icon={({ color, size }) => <Ionicons name="log-in-outline" size={24} color="#1e293b" />}
            focused={currentRoute.name === 'Login'}
            onPress={() => {
              setCurrentRoute({
                name: 'Login',
                url: 'https://www.apnacareerai.in/auth/login',
                icon: 'log-in-outline',
                isMaterial: false,
              });
              props.navigation.closeDrawer();
            }}
            inactiveTintColor="#1e293b"
            activeTintColor="#2563eb"
            activeBackgroundColor="#eff6ff"
            labelStyle={{ fontWeight: '700', fontSize: 16 }}
          />

          {/* 2. Sign Up Button */}
          <TouchableOpacity
            style={styles.signUpButtonContainer}
            activeOpacity={0.85}
            onPress={() => {
              setCurrentRoute({
                name: 'Sign Up',
                url: 'https://www.apnacareerai.in/auth/register',
                icon: 'person-add-outline',
                isMaterial: false,
              });
              props.navigation.closeDrawer();
            }}
          >
            <Text style={styles.signUpButtonText}>Sign Up</Text>
          </TouchableOpacity>
        </>
      )}
    </DrawerContentScrollView>
  );
}

// Main App Screen containing Native Header, WebView, and Native Bottom Bar
function MainScreen(props: any) {
  const { currentRoute, setCurrentRoute, isLoggedIn, userName, isPremium } = props;
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('canGoBackStateChanged', (state: boolean) => {
      setCanGoBack(state);
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={styles.screenContainer}>
      <NativeHeader
        currentRoute={currentRoute}
        canGoBack={canGoBack}
        onOpenDrawer={() => props.navigation.openDrawer()}
        onGoBack={() => DeviceEventEmitter.emit('goBackWebView')}
        onRefresh={() => DeviceEventEmitter.emit('refreshWebView')}
        isLoggedIn={isLoggedIn}
        userName={userName}
        isPremium={isPremium}
        onNavigateProfile={() => {
          if (isLoggedIn) {
            setCurrentRoute(ACCOUNT_ITEMS[0]);
          } else {
            setCurrentRoute({
              name: 'Login',
              url: 'https://www.apnacareerai.in/auth/login',
              icon: 'log-in-outline',
              isMaterial: false,
            });
          }
        }}
      />

      <View style={styles.webviewWrapper}>
        <WebViewScreen currentRoute={currentRoute} setCurrentRoute={setCurrentRoute} />
      </View>

      <NativeBottomBar
        currentRoute={currentRoute}
        onSelectTab={(tab: any) => {
          if (currentRoute.name === tab.name) {
            DeviceEventEmitter.emit('refreshWebView');
          } else {
            setCurrentRoute(tab);
          }
        }}
        onOpenMenu={() => props.navigation.openDrawer()}
      />
    </View>
  );
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<DrawerRouteItem>(MAIN_ITEMS[0]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('Profile');
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    const handleDeepLink = (url: string | null) => {
      if (!url) return;
      if (url.includes('reset_password') || url.includes('/auth/')) {
        let cleanUrl = url;
        if (cleanUrl.startsWith('com.karth.mybackup://')) {
          cleanUrl = cleanUrl.replace('com.karth.mybackup://', 'https://www.apnacareerai.in/');
        }
        if (cleanUrl.startsWith('https://apnacareerai.in')) {
          cleanUrl = cleanUrl.replace('https://apnacareerai.in', 'https://www.apnacareerai.in');
        } else if (cleanUrl.startsWith('http://apnacareerai.in')) {
          cleanUrl = cleanUrl.replace('http://apnacareerai.in', 'https://www.apnacareerai.in');
        }

        setCurrentRoute({
          name: cleanUrl.includes('reset_password') ? 'Reset Password' : 'Login',
          url: cleanUrl,
          icon: cleanUrl.includes('reset_password') ? 'key-outline' : 'person-outline',
          isMaterial: false,
        });
      }
    };

    Linking.getInitialURL().then(handleDeepLink);
    const linkingSub = Linking.addEventListener('url', (event) => handleDeepLink(event.url));

    const sub = DeviceEventEmitter.addListener('authStateChanged', (data) => {
      setIsLoggedIn(data.loggedIn);
      if (data.name) setUserName(data.name);
      if (data.premium !== undefined) setIsPremium(data.premium);
    });

    return () => {
      linkingSub.remove();
      sub.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={MyTheme}>
        <StatusBar style="light" backgroundColor="#0f172a" />
        <Drawer.Navigator
          drawerContent={(props) => (
            <CustomDrawerContent
              {...props}
              currentRoute={currentRoute}
              setCurrentRoute={setCurrentRoute}
              isLoggedIn={isLoggedIn}
              userName={userName}
              isPremium={isPremium}
            />
          )}
          screenOptions={{
            headerShown: false,
            drawerStyle: {
              backgroundColor: '#ffffff',
              width: 295,
            },
          }}
        >
          <Drawer.Screen name="Main">
            {(props) => (
              <MainScreen
                {...props}
                currentRoute={currentRoute}
                setCurrentRoute={setCurrentRoute}
                isLoggedIn={isLoggedIn}
                userName={userName}
                isPremium={isPremium}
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
  screenContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  webviewWrapper: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  // Native App Header
  headerContainer: {
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    zIndex: 100,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  headerContent: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 44,
  },
  headerButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoBadge: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  headerTitleText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f8fafc',
    letterSpacing: 0.3,
  },
  headerSubtitleText: {
    fontSize: 11,
    color: '#38bdf8',
    fontWeight: '600',
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 44,
    justifyContent: 'flex-end',
    gap: 8,
  },
  avatarButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
  },
  avatarGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  signInButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  signInButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },

  // Native Bottom Navigation Bar
  bottomBarContainer: {
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 6,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  bottomTabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    paddingHorizontal: 8,
    minWidth: 54,
  },
  tabIconWrapper: {
    width: 32,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrapperActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
  },
  bottomTabLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  bottomTabLabelActive: {
    color: '#38bdf8',
    fontWeight: '700',
  },
  bottomTabLabelStreak: {
    color: '#f59e0b',
    fontWeight: '700',
  },
  centerTabWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 2,
  },
  centerTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 20,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 6,
  },
  centerTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
    marginLeft: 5,
  },

  // Drawer Styling
  drawerScrollView: {
    paddingTop: 0,
  },
  drawerProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 10,
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  profileAvatarWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  profileAvatar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  profileInfo: {
    marginLeft: 12,
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f59e0b',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  premiumPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#000000',
  },
  studentPill: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  studentPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#60a5fa',
  },
  drawerSeparator: {
    height: 8,
  },
  sectionContainer: {
    marginTop: 6,
    marginBottom: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    paddingVertical: 9,
    paddingHorizontal: 14,
    marginHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  badgeOrange: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgeOrangeText: {
    color: '#d97706',
    fontSize: 10,
    fontWeight: 'bold',
  },
  badgePurple: {
    backgroundColor: '#f3e8ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgePurpleText: {
    color: '#8b5cf6',
    fontSize: 10,
    fontWeight: 'bold',
  },
  badgeGreen: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgeGreenText: {
    color: '#059669',
    fontSize: 10,
    fontWeight: 'bold',
  },
  badgeBlue: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgeBlueText: {
    color: '#0284c7',
    fontSize: 10,
    fontWeight: 'bold',
  },
  sectionItemsContainer: {
    marginTop: 2,
  },
  subItemWrapper: {
    paddingLeft: 8,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginTop: 8,
    paddingTop: 8,
    marginHorizontal: 10,
  },
  drawerFooter: {
    marginTop: 16,
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  drawerFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  drawerFooterText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginLeft: 4,
  },
  drawerFooterSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
  },
  guestProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 10,
    marginTop: 12,
    borderRadius: 14,
  },
  guestLockBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  guestTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  guestSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  signUpButtonContainer: {
    backgroundColor: '#2563eb',
    paddingVertical: 13,
    paddingHorizontal: 20,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  signUpButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
