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
  Platform,
  Modal,
  ScrollView,
  Animated,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import WebViewScreen from './components/WebViewScreen';

const Drawer = createDrawerNavigator();

const MyTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#070b14',
  },
};

export interface DrawerRouteItem {
  id?: string;
  name: string;
  url: string;
  icon: string;
  isMaterial?: boolean;
}

const BASE_URL = 'https://apnacareerai.in';

const MAIN_ITEMS: DrawerRouteItem[] = [
  { id: 'dashboard', name: 'Dashboard', url: `${BASE_URL}/dashboard`, icon: 'home-outline', isMaterial: false },
  { id: 'doubts', name: 'Ask Doubt', url: `${BASE_URL}/doubts/ask`, icon: 'chatbubble-outline', isMaterial: false },
];

const CAREER_ITEMS: DrawerRouteItem[] = [
  { id: 'resume', name: 'Resume Builder', url: `${BASE_URL}/resume/builder`, icon: 'document-text-outline', isMaterial: false },
  { id: 'jobs', name: 'Job Search', url: `${BASE_URL}/jobs/search`, icon: 'briefcase-outline', isMaterial: false },
  { id: 'cover-letter', name: 'Cover Letter AI', url: `${BASE_URL}/cover-letter/generate`, icon: 'mail-outline', isMaterial: false },
  { id: 'interview', name: 'Mock Interview', url: `${BASE_URL}/interview/prep`, icon: 'mic-outline', isMaterial: false },
  { id: 'analyze', name: 'Document Analyze', url: `${BASE_URL}/uploads/upload`, icon: 'cloud-upload-outline', isMaterial: false },
];

const PRACTICE_ITEMS: DrawerRouteItem[] = [
  { id: 'quiz', name: 'AI Quizzes', url: `${BASE_URL}/quiz/`, icon: 'help-circle-outline', isMaterial: false },
  { id: 'pyq', name: 'PYQ Repository', url: `${BASE_URL}/pyq/`, icon: 'library-outline', isMaterial: false },
];

const ENGAGE_ITEMS: DrawerRouteItem[] = [
  { id: 'timer', name: 'Focus Timer', url: `${BASE_URL}/engagement/timer`, icon: 'timer-outline', isMaterial: false },
  { id: 'countdown', name: 'Exam Countdown', url: `${BASE_URL}/engagement/exams`, icon: 'calendar-outline', isMaterial: false },
  { id: 'notes', name: 'My Notes', url: `${BASE_URL}/engagement/notes`, icon: 'journal-outline', isMaterial: false },
  { id: 'streak', name: 'My Streak', url: `${BASE_URL}/engagement/dashboard`, icon: 'flame-outline', isMaterial: false },
  { id: 'analytics', name: 'Analytics', url: `${BASE_URL}/engagement/analytics`, icon: 'analytics-outline', isMaterial: false },
];

const COMMUNITY_ITEMS: DrawerRouteItem[] = [
  { id: 'rooms', name: 'Study Rooms', url: `${BASE_URL}/engagement/rooms`, icon: 'people-outline', isMaterial: false },
  { id: 'leaderboard', name: 'Leaderboard', url: `${BASE_URL}/engagement/leaderboard`, icon: 'trophy-outline', isMaterial: false },
];

const ACCOUNT_ITEMS: DrawerRouteItem[] = [
  { id: 'account', name: 'My Account', url: `${BASE_URL}/payments/account`, icon: 'person-outline', isMaterial: false },
  { id: 'plans', name: 'Plans & Pricing', url: `${BASE_URL}/payments/plans`, icon: 'card-outline', isMaterial: false },
  { id: 'login', name: 'Login / Register', url: `${BASE_URL}/auth/login`, icon: 'log-in-outline', isMaterial: false },
];

// Bottom Navigation Tabs
const BOTTOM_NAV_TABS = [
  { id: 'home', name: 'Dashboard', url: `${BASE_URL}/dashboard`, icon: 'home', iconOutline: 'home-outline', label: 'Home' },
  { id: 'doubts', name: 'Ask Doubt', url: `${BASE_URL}/doubts/ask`, icon: 'chatbubble-ellipses', iconOutline: 'chatbubble-ellipses-outline', label: 'Doubts' },
  { id: 'study', name: 'AI Quizzes', url: `${BASE_URL}/quiz/`, icon: 'school', iconOutline: 'school-outline', label: 'Study' },
  { id: 'career', name: 'Resume Builder', url: `${BASE_URL}/resume/builder`, icon: 'briefcase', iconOutline: 'briefcase-outline', label: 'Career' },
  { id: 'profile', name: 'My Account', url: `${BASE_URL}/payments/account`, icon: 'person', iconOutline: 'person-outline', label: 'Profile' },
];

// Native Top Header Component
function NativeHeader({
  canGoBack,
  onOpenDrawer,
  onGoBack,
  onPressBell,
  onRefresh,
}: any) {
  const insets = useSafeAreaInsets();
  const spinAnim = useRef(new Animated.Value(0)).current;

  const handleRefresh = () => {
    Animated.timing(spinAnim, {
      toValue: 1,
      duration: 550,
      useNativeDriver: true,
    }).start(() => spinAnim.setValue(0));
    onRefresh();
  };

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.headerContainer, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 26 : 10) }]}>
      <View style={styles.headerRow}>
        {/* Left: Drawer Toggle or Back Arrow */}
        {canGoBack ? (
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={onGoBack}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={onOpenDrawer}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="menu-outline" size={24} color="#ffffff" />
          </TouchableOpacity>
        )}

        {/* Center: Brand Title with Cyan Pulse Dot */}
        <View style={styles.headerBrandRow}>
          <Text style={styles.headerTitle}>ApnaCareerAI</Text>
          <View style={styles.statusDot} />
        </View>

        {/* Right: Refresh & Notifications */}
        <View style={styles.headerRightActions}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={handleRefresh}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Ionicons name="reload" size={19} color="#cbd5e1" />
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.headerIconButton, { marginLeft: 8 }]}
            onPress={onPressBell}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="notifications-outline" size={21} color="#cbd5e1" />
            <View style={styles.bellBadge} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// Interactive Animated Tab Button with Spring Scale Touch Physics
function AnimatedTabButton({
  tab,
  isActive,
  onPress,
}: {
  tab: any;
  isActive: boolean;
  onPress: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.88,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  return (
    <TouchableOpacity
      style={styles.tabButton}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.85}
    >
      <Animated.View
        style={[
          styles.tabItemContent,
          isActive && styles.activeTabPill,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Ionicons
          name={isActive ? tab.icon : tab.iconOutline}
          size={20}
          color={isActive ? '#ffffff' : '#94a3b8'}
        />
        <Text style={[styles.tabLabel, isActive && styles.activeTabLabel]}>
          {tab.label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

// Native Bottom Navigation Bar Component
function NativeBottomBar({ currentRoute, onSelectTab }: any) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bottomBarContainer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.bottomBarRow}>
        {BOTTOM_NAV_TABS.map((tab) => {
          const isActive =
            currentRoute.id === tab.id ||
            currentRoute.name === tab.name ||
            currentRoute.url === tab.url;

          return (
            <AnimatedTabButton
              key={tab.id}
              tab={tab}
              isActive={isActive}
              onPress={() => onSelectTab(tab)}
            />
          );
        })}
      </View>
    </View>
  );
}

// Notification Bottom Sheet Modal
function NotificationModal({ visible, onClose, onNavigateTab }: any) {
  const notifications = [
    {
      id: '1',
      title: '🎯 Daily AI Quiz Ready',
      time: '10m ago',
      desc: 'Take your personalized 10-minute challenge to maintain your 5-day streak!',
      actionText: 'Take Quiz',
      tab: BOTTOM_NAV_TABS[2],
    },
    {
      id: '2',
      title: '⚡ Doubt Resolved',
      time: '1h ago',
      desc: 'Your JEE Physics question has a new step-by-step formula solution.',
      actionText: 'View Doubt',
      tab: BOTTOM_NAV_TABS[1],
    },
    {
      id: '3',
      title: '💼 Resume Score: 92%',
      time: 'Yesterday',
      desc: 'Your ATS score improved by +14 points with AI keyword suggestions.',
      actionText: 'Open Builder',
      tab: BOTTOM_NAV_TABS[3],
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        <View style={styles.notificationSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Notifications</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 380 }}>
            {notifications.map((item) => (
              <View key={item.id} style={styles.notifCard}>
                <View style={styles.notifHeader}>
                  <Text style={styles.notifTitle}>{item.title}</Text>
                  <Text style={styles.notifTime}>{item.time}</Text>
                </View>
                <Text style={styles.notifDesc}>{item.desc}</Text>
                <TouchableOpacity
                  style={styles.notifActionBtn}
                  onPress={() => {
                    onClose();
                    onNavigateTab(item.tab);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.notifActionText}>{item.actionText} →</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Side Drawer Navigation Content
function CustomDrawerContent(props: any) {
  const { currentRoute, setCurrentRoute, isLoggedIn, userName, isPremium } = props;
  const [isCareerOpen, setIsCareerOpen] = useState(true);
  const [isPracticeOpen, setIsPracticeOpen] = useState(true);
  const [isEngageOpen, setIsEngageOpen] = useState(false);

  const renderSectionItem = (item: DrawerRouteItem) => {
    const isFocused = currentRoute.url === item.url || currentRoute.name === item.name;
    return (
      <TouchableOpacity
        key={item.name}
        style={[styles.drawerItemRow, isFocused && styles.drawerItemRowActive]}
        onPress={() => {
          setCurrentRoute(item);
          props.navigation.closeDrawer();
        }}
        activeOpacity={0.75}
      >
        <Ionicons
          name={item.icon as any}
          size={19}
          color={isFocused ? '#00e5ff' : '#94a3b8'}
          style={{ width: 24 }}
        />
        <Text style={[styles.drawerItemText, isFocused && styles.drawerItemTextActive]}>
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <DrawerContentScrollView {...props} style={styles.drawerScrollView}>
      {/* Profile Header */}
      <View style={styles.drawerProfileHeader}>
        <View style={styles.drawerAvatar}>
          <Text style={styles.avatarLetter}>{userName.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.drawerUserName}>{userName}</Text>
          <Text style={styles.drawerUserBadge}>{isPremium ? 'PRO MEMBER' : 'FREE PLAN'}</Text>
        </View>
      </View>

      <View style={styles.drawerDivider} />

      {/* Main Section */}
      <Text style={styles.drawerSectionLabel}>MAIN</Text>
      {MAIN_ITEMS.map(renderSectionItem)}

      <View style={styles.drawerDivider} />

      {/* Career Section */}
      <TouchableOpacity
        style={styles.drawerAccordionHeader}
        onPress={() => setIsCareerOpen(!isCareerOpen)}
      >
        <Text style={styles.drawerSectionLabel}>CAREER</Text>
        <Ionicons
          name={isCareerOpen ? 'chevron-up' : 'chevron-down'}
          size={16}
          color="#64748b"
        />
      </TouchableOpacity>
      {isCareerOpen && CAREER_ITEMS.map(renderSectionItem)}

      <View style={styles.drawerDivider} />

      {/* Practice Section */}
      <TouchableOpacity
        style={styles.drawerAccordionHeader}
        onPress={() => setIsPracticeOpen(!isPracticeOpen)}
      >
        <Text style={styles.drawerSectionLabel}>PRACTICE</Text>
        <Ionicons
          name={isPracticeOpen ? 'chevron-up' : 'chevron-down'}
          size={16}
          color="#64748b"
        />
      </TouchableOpacity>
      {isPracticeOpen && PRACTICE_ITEMS.map(renderSectionItem)}

      <View style={styles.drawerDivider} />

      {/* Engage Section */}
      <TouchableOpacity
        style={styles.drawerAccordionHeader}
        onPress={() => setIsEngageOpen(!isEngageOpen)}
      >
        <Text style={styles.drawerSectionLabel}>ENGAGE & TOOLS</Text>
        <Ionicons
          name={isEngageOpen ? 'chevron-up' : 'chevron-down'}
          size={16}
          color="#64748b"
        />
      </TouchableOpacity>
      {isEngageOpen && ENGAGE_ITEMS.map(renderSectionItem)}

      <View style={styles.drawerDivider} />

      {/* Account Section */}
      <Text style={styles.drawerSectionLabel}>ACCOUNT</Text>
      {ACCOUNT_ITEMS.map(renderSectionItem)}
    </DrawerContentScrollView>
  );
}

// Main App Container Screen
function MainScreen(props: any) {
  const { currentRoute, setCurrentRoute, isLoggedIn, userName, isPremium } = props;
  const [bellModalVisible, setBellModalVisible] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('canGoBackStateChanged', (state: boolean) => {
      setCanGoBack(state);
    });
    return () => sub.remove();
  }, []);

  const handleGoBack = () => {
    if (canGoBack) {
      DeviceEventEmitter.emit('goBackWebView');
    } else {
      setCurrentRoute(BOTTOM_NAV_TABS[0]);
    }
  };

  const handleRefresh = () => {
    DeviceEventEmitter.emit('refreshWebView');
  };

  return (
    <View style={styles.screenContainer}>
      {/* Native App Top Header */}
      <NativeHeader
        canGoBack={canGoBack}
        onOpenDrawer={() => props.navigation.openDrawer()}
        onGoBack={handleGoBack}
        onPressBell={() => setBellModalVisible(true)}
        onRefresh={handleRefresh}
      />

      {/* WebView Screen (Loads real live platform with micro-animations) */}
      <View style={styles.contentWrapper}>
        <WebViewScreen
          currentRoute={currentRoute}
          setCurrentRoute={setCurrentRoute}
        />
      </View>

      {/* Native Bottom App Navigation Bar */}
      <NativeBottomBar
        currentRoute={currentRoute}
        onSelectTab={(tab: any) => setCurrentRoute(tab)}
      />

      {/* Slide-in Notifications Sheet */}
      <NotificationModal
        visible={bellModalVisible}
        onClose={() => setBellModalVisible(false)}
        onNavigateTab={(tab: any) => setCurrentRoute(tab)}
      />
    </View>
  );
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<DrawerRouteItem>(BOTTOM_NAV_TABS[0]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('Profile');
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('authStateChanged', (data) => {
      setIsLoggedIn(data.loggedIn);
      if (data.name) setUserName(data.name);
      if (data.premium !== undefined) setIsPremium(data.premium);
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={MyTheme}>
        <StatusBar style="light" backgroundColor="#070b14" />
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
              backgroundColor: '#070b14',
              width: 290,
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
    backgroundColor: '#070b14',
  },
  headerContainer: {
    backgroundColor: '#070b14',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  headerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#00e5ff',
    marginLeft: 6,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#ef4444',
  },
  contentWrapper: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  bottomBarContainer: {
    backgroundColor: '#0b0f19',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  bottomBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 14,
  },
  activeTabPill: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 12,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
    marginTop: 2,
  },
  activeTabLabel: {
    color: '#ffffff',
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  notificationSheet: {
    backgroundColor: '#111827',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#334155',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  notifCard: {
    backgroundColor: '#070b14',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  notifTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  notifTime: {
    color: '#64748b',
    fontSize: 11,
  },
  notifDesc: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },
  notifActionBtn: {
    alignSelf: 'flex-start',
  },
  notifActionText: {
    color: '#00e5ff',
    fontSize: 12,
    fontWeight: '700',
  },
  drawerScrollView: {
    backgroundColor: '#070b14',
    paddingHorizontal: 12,
  },
  drawerProfileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 6,
  },
  drawerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  drawerUserName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  drawerUserBadge: {
    color: '#00e5ff',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: '#1e293b',
    marginVertical: 10,
  },
  drawerSectionLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
    marginLeft: 6,
  },
  drawerAccordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 6,
  },
  drawerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 2,
  },
  drawerItemRowActive: {
    backgroundColor: '#111827',
  },
  drawerItemText: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 8,
  },
  drawerItemTextActive: {
    color: '#00e5ff',
    fontWeight: '700',
  },
});
