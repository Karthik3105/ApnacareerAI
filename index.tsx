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
  Platform,
  Modal,
  ScrollView,
  Animated,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import HomeScreen from './screens/HomeScreen';
import DoubtsScreen from './screens/DoubtsScreen';
import StudyScreen from './screens/StudyScreen';
import CareerScreen from './screens/CareerScreen';
import ProfileScreen from './screens/ProfileScreen';

const Drawer = createDrawerNavigator();

const MyTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#070b14',
  },
};

export interface DrawerRouteItem {
  name: string;
  url: string;
  icon: string;
  isMaterial?: boolean;
}

const BASE_URL = 'https://apnacareerai.in';

const MAIN_ITEMS: DrawerRouteItem[] = [
  { name: 'Dashboard', url: `${BASE_URL}/dashboard`, icon: 'home-outline', isMaterial: false },
  { name: 'Ask Doubt', url: `${BASE_URL}/doubts/ask`, icon: 'chatbubble-outline', isMaterial: false },
];

const CAREER_ITEMS: DrawerRouteItem[] = [
  { name: 'Resume Builder', url: `${BASE_URL}/resume/builder`, icon: 'document-text-outline', isMaterial: false },
  { name: 'Job Search', url: `${BASE_URL}/jobs/search`, icon: 'briefcase-outline', isMaterial: false },
  { name: 'Cover Letter AI', url: `${BASE_URL}/cover-letter/generate`, icon: 'mail-outline', isMaterial: false },
  { name: 'Mock Interview', url: `${BASE_URL}/interview/prep`, icon: 'mic-outline', isMaterial: false },
  { name: 'Document Analyze', url: `${BASE_URL}/uploads/upload`, icon: 'cloud-upload-outline', isMaterial: false },
];

const PRACTICE_ITEMS: DrawerRouteItem[] = [
  { name: 'AI Quizzes', url: `${BASE_URL}/quiz/`, icon: 'school-outline', isMaterial: false },
  { name: 'PYQ Repository', url: `${BASE_URL}/pyq/`, icon: 'library-outline', isMaterial: false },
];

const ENGAGE_ITEMS: DrawerRouteItem[] = [
  { name: 'Focus Timer', url: `${BASE_URL}/engagement/timer`, icon: 'timer-outline', isMaterial: false },
  { name: 'Exam Countdown', url: `${BASE_URL}/engagement/exams`, icon: 'calendar-outline', isMaterial: false },
  { name: 'My Notes', url: `${BASE_URL}/engagement/notes`, icon: 'journal-outline', isMaterial: false },
  { name: 'National Leaderboard', url: `${BASE_URL}/engagement/leaderboard`, icon: 'trophy-outline', isMaterial: false },
];

const COMMUNITY_ITEMS: DrawerRouteItem[] = [
  { name: 'Peer Study Rooms', url: `${BASE_URL}/rooms/lobby`, icon: 'people-outline', isMaterial: false },
];

const ACCOUNT_ITEMS: DrawerRouteItem[] = [
  { name: 'My Account', url: `${BASE_URL}/payments/account`, icon: 'person-outline', isMaterial: false },
  { name: 'Pricing & Plans', url: `${BASE_URL}/payments/plans`, icon: 'card-outline', isMaterial: false },
  { name: 'Doubt History', url: `${BASE_URL}/doubts/history`, icon: 'time-outline', isMaterial: false },
  { name: 'My Resumes', url: `${BASE_URL}/resume/my-resumes`, icon: 'documents-outline', isMaterial: false },
];

// Exact 5 Tabs from user reference screenshots
const BOTTOM_NAV_TABS = [
  { id: 'home', name: 'Dashboard', url: `${BASE_URL}/dashboard`, icon: 'home', iconOutline: 'home-outline', label: 'Home' },
  { id: 'doubts', name: 'Ask Doubt', url: `${BASE_URL}/doubts/ask`, icon: 'chatbubble', iconOutline: 'chatbubble-outline', label: 'Doubts' },
  { id: 'study', name: 'AI Quizzes', url: `${BASE_URL}/quiz/`, icon: 'book', iconOutline: 'book-outline', label: 'Study' },
  { id: 'career', name: 'Resume Builder', url: `${BASE_URL}/resume/builder`, icon: 'briefcase', iconOutline: 'briefcase-outline', label: 'Career' },
  { id: 'profile', name: 'My Account', url: `${BASE_URL}/payments/account`, icon: 'person', iconOutline: 'person-outline', label: 'Profile' },
];

// Native Top App Bar with pulse and spring animations: ≡ ApnaCareerAI 🔔
function NativeHeader({
  canGoBack,
  onOpenDrawer,
  onGoBack,
  onPressBell,
}: any) {
  const insets = useSafeAreaInsets();
  const bellScale = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const menuScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.35, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const handlePressBell = () => {
    Animated.sequence([
      Animated.timing(bellScale, { toValue: 0.8, duration: 90, useNativeDriver: true }),
      Animated.spring(bellScale, { toValue: 1, friction: 3, tension: 120, useNativeDriver: true }),
    ]).start();
    onPressBell();
  };

  const handlePressMenu = () => {
    Animated.sequence([
      Animated.timing(menuScale, { toValue: 0.85, duration: 90, useNativeDriver: true }),
      Animated.spring(menuScale, { toValue: 1, friction: 3, tension: 120, useNativeDriver: true }),
    ]).start();
    onOpenDrawer();
  };

  return (
    <View style={[styles.headerContainer, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 0) }]}>
      <View style={styles.headerContent}>
        {/* Left: Hamburger menu ≡ or Back */}
        <View style={styles.headerLeft}>
          {canGoBack ? (
            <View style={styles.headerButtonGroup}>
              <TouchableOpacity
                onPress={onGoBack}
                style={styles.headerIconButton}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="arrow-back" size={24} color="#ffffff" />
              </TouchableOpacity>
              <Animated.View style={{ transform: [{ scale: menuScale }] }}>
                <TouchableOpacity
                  onPress={handlePressMenu}
                  style={[styles.headerIconButton, { marginLeft: 6 }]}
                  activeOpacity={0.7}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Ionicons name="menu-outline" size={24} color="#94a3b8" />
                </TouchableOpacity>
              </Animated.View>
            </View>
          ) : (
            <Animated.View style={{ transform: [{ scale: menuScale }] }}>
              <TouchableOpacity
                onPress={handlePressMenu}
                style={styles.headerIconButton}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="menu-outline" size={26} color="#ffffff" />
              </TouchableOpacity>
            </Animated.View>
          )}
        </View>

        {/* Center: ApnaCareerAI Brand Title with Pulsing Neon Dot */}
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitleText}>ApnaCareerAI</Text>
          <Animated.View style={[styles.headerPulseDot, { transform: [{ scale: pulseAnim }] }]} />
        </View>

        {/* Right: Notification Bell 🔔 with Badge Pulse */}
        <View style={styles.headerRight}>
          <Animated.View style={{ transform: [{ scale: bellScale }] }}>
            <TouchableOpacity
              onPress={handlePressBell}
              style={styles.headerIconButton}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="notifications-outline" size={23} color="#ffffff" />
              <Animated.View style={[styles.bellNotificationBadge, { transform: [{ scale: pulseAnim }] }]} />
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

// Interactive Animated Tab Item with Spring Scaling Physics
function AnimatedTabButton({ tab, active, onPress }: any) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.84, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 3.5, tension: 120, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={[styles.tabButtonWrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        style={[styles.bottomTabItem, active && styles.bottomTabItemActive]}
      >
        <Ionicons
          name={(active ? tab.icon : tab.iconOutline) as any}
          size={20}
          color={active ? '#ffffff' : '#94a3b8'}
        />
        <Text style={[styles.bottomTabLabel, active && styles.bottomTabLabelActive]}>
          {tab.label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// Native Bottom Navigation Bar matching screenshot 1:1 with blue filled pill active tab
function NativeBottomBar({ currentRoute, onSelectTab }: any) {
  const insets = useSafeAreaInsets();

  const isTabActive = (tab: any) => {
    const url = currentRoute.url || '';
    const name = currentRoute.name || '';

    if (tab.id === 'home') {
      return url.endsWith('apnacareerai.in/') || url.includes('/dashboard') || name === 'Dashboard';
    }
    if (tab.id === 'doubts') {
      return url.includes('/doubts') || name === 'Ask Doubt' || name === 'Doubt History';
    }
    if (tab.id === 'study') {
      return url.includes('/quiz') || url.includes('/pyq') || url.includes('/engagement') || url.includes('/rooms') || name === 'AI Quizzes' || name === 'PYQ Repository';
    }
    if (tab.id === 'career') {
      return url.includes('/resume') || url.includes('/jobs') || url.includes('/uploads') || url.includes('/cover-letter') || url.includes('/interview') || name === 'Resume Builder' || name === 'Job Search';
    }
    if (tab.id === 'profile') {
      return url.includes('/payments') || url.includes('/account') || url.includes('/auth') || name === 'My Account' || name === 'Login';
    }
    return false;
  };

  return (
    <View style={[styles.bottomBarContainer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {BOTTOM_NAV_TABS.map((tab) => {
        const active = isTabActive(tab);
        return (
          <AnimatedTabButton
            key={tab.id}
            tab={tab}
            active={active}
            onPress={() => {
              if (active) {
                DeviceEventEmitter.emit('refreshWebView');
              } else {
                onSelectTab(tab);
              }
            }}
          />
        );
      })}
    </View>
  );
}

// Notification Sheet Modal with Spring Slide-In Animation
function NotificationModal({ visible, onClose, onNavigateTab }: any) {
  const slideAnim = useRef(new Animated.Value(300)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, friction: 6, tension: 70, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      slideAnim.setValue(300);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent={true} animationType="none" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Animated.View style={[styles.modalCard, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderTitleRow}>
              <Ionicons name="notifications" size={20} color="#00e5ff" style={{ marginRight: 8 }} />
              <Text style={styles.modalTitle}>Notifications</Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={22} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            <TouchableOpacity
              style={styles.notificationItem}
              activeOpacity={0.7}
              onPress={() => {
                onClose();
                onNavigateTab(BOTTOM_NAV_TABS[1]); // Doubts
              }}
            >
              <View style={styles.notifIconCircle}>
                <Ionicons name="sparkles" size={16} color="#00e5ff" />
              </View>
              <View style={styles.notifContent}>
                <Text style={styles.notifTitle}>AI Physics & Math Tutor</Text>
                <Text style={styles.notifMessage}>Step-by-step solutions with formulas ready for your doubts.</Text>
                <Text style={styles.notifTime}>Just now</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.notificationItem}
              activeOpacity={0.7}
              onPress={() => {
                onClose();
                onNavigateTab(BOTTOM_NAV_TABS[2]); // Study
              }}
            >
              <View style={[styles.notifIconCircle, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                <Ionicons name="flame" size={16} color="#f59e0b" />
              </View>
              <View style={styles.notifContent}>
                <Text style={styles.notifTitle}>Daily Streak Goal</Text>
                <Text style={styles.notifMessage}>Keep your streak going! Take today's customized AI quiz.</Text>
                <Text style={styles.notifTime}>Today</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.notificationItem}
              activeOpacity={0.7}
              onPress={() => {
                onClose();
                onNavigateTab(BOTTOM_NAV_TABS[3]); // Career
              }}
            >
              <View style={[styles.notifIconCircle, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                <Ionicons name="document-text" size={16} color="#3b82f6" />
              </View>
              <View style={styles.notifContent}>
                <Text style={styles.notifTitle}>Resume ATS Match Score</Text>
                <Text style={styles.notifMessage}>Your resume is optimized for executive & engineering roles.</Text>
                <Text style={styles.notifTime}>1d ago</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>

          <TouchableOpacity style={styles.modalCloseButton} activeOpacity={0.8} onPress={onClose}>
            <Text style={styles.modalCloseButtonText}>Done</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

// Drawer Content Component styled in Executive Midnight Theme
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
        icon={({ size }) =>
          item.isMaterial ? (
            <MaterialCommunityIcons
              name={item.icon as any}
              size={size}
              color={currentRoute.name === item.name ? '#00e5ff' : '#94a3b8'}
            />
          ) : (
            <Ionicons
              name={item.icon as any}
              size={size}
              color={currentRoute.name === item.name ? '#00e5ff' : '#94a3b8'}
            />
          )
        }
        focused={currentRoute.name === item.name}
        onPress={() => {
          setCurrentRoute({ ...item });
          props.navigation.closeDrawer();
        }}
        inactiveTintColor="#cbd5e1"
        activeTintColor="#00e5ff"
        activeBackgroundColor="rgba(0, 229, 255, 0.1)"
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
            colors={['#131b2e', '#0b0f19']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.drawerProfileCard}
          >
            <View style={styles.profileAvatarWrapper}>
              <LinearGradient
                colors={isPremium ? ['#f59e0b', '#b45309'] : ['#2563eb', '#1d4ed8']}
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
                <Ionicons name="school-outline" size={18} color="#00e5ff" />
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
                <Ionicons name="flash-outline" size={18} color="#f59e0b" />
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
                <Ionicons name="people-circle-outline" size={18} color="#38bdf8" />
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
            icon={({ size }) => <Ionicons name="log-out-outline" size={size} color="#ef4444" />}
            onPress={() => {
              setCurrentRoute({
                name: 'Logout',
                url: `${BASE_URL}/auth/logout?t=${Date.now()}`,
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
            colors={['#131b2e', '#0b0f19']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.guestProfileCard}
          >
            <View style={styles.guestLockBadge}>
              <Ionicons name="lock-closed" size={20} color="#00e5ff" />
            </View>
            <View style={styles.guestTextContainer}>
              <Text style={styles.guestTitle}>ApnaCareerAI</Text>
              <Text style={styles.guestSubtitle}>Sign in to unlock all exam tools</Text>
            </View>
          </LinearGradient>

          <View style={styles.drawerSeparator} />

          {/* Login Option */}
          <DrawerItem
            label="Login"
            icon={({ size }) => <Ionicons name="log-in-outline" size={size} color="#f8fafc" />}
            focused={currentRoute.name === 'Login'}
            onPress={() => {
              setCurrentRoute({
                name: 'Login',
                url: `${BASE_URL}/auth/login`,
                icon: 'log-in-outline',
                isMaterial: false,
              });
              props.navigation.closeDrawer();
            }}
            inactiveTintColor="#f8fafc"
            activeTintColor="#00e5ff"
            activeBackgroundColor="rgba(0, 229, 255, 0.1)"
            labelStyle={{ fontWeight: '700', fontSize: 16 }}
          />

          {/* Sign Up Button */}
          <TouchableOpacity
            style={styles.signUpButtonContainer}
            activeOpacity={0.85}
            onPress={() => {
              setCurrentRoute({
                name: 'Sign Up',
                url: `${BASE_URL}/auth/register`,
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

// Main App Screen containing Native Header, Pure Native Screens, and Native Bottom Bar
function MainScreen(props: any) {
  const {
    currentRoute,
    setCurrentRoute,
    isLoggedIn,
    userName,
    isPremium,
    setIsLoggedIn,
    setUserName,
    setIsPremium,
  } = props;
  const [bellModalVisible, setBellModalVisible] = useState(false);

  const isHome = currentRoute.id === 'home' || currentRoute.name === 'Dashboard';
  const canGoBack = !isHome;

  const handleGoBack = () => {
    setCurrentRoute(BOTTOM_NAV_TABS[0]);
  };

  const handleNavigateTab = (tab: any) => {
    setCurrentRoute(tab);
  };

  const renderActiveScreen = () => {
    const id = currentRoute.id || '';
    const name = currentRoute.name || '';

    if (id === 'doubts' || name.includes('Doubt')) {
      return <DoubtsScreen />;
    }
    if (
      id === 'study' ||
      name.includes('Quiz') ||
      name.includes('PYQ') ||
      name.includes('Timer') ||
      name.includes('Countdown') ||
      name.includes('Notes') ||
      name.includes('Leaderboard') ||
      name.includes('Rooms')
    ) {
      return <StudyScreen />;
    }
    if (
      id === 'career' ||
      name.includes('Resume') ||
      name.includes('Job') ||
      name.includes('Cover') ||
      name.includes('Interview') ||
      name.includes('Analyze')
    ) {
      return <CareerScreen />;
    }
    if (
      id === 'profile' ||
      name.includes('Account') ||
      name.includes('Plan') ||
      name.includes('Login') ||
      name.includes('Sign')
    ) {
      return (
        <ProfileScreen
          isLoggedIn={isLoggedIn}
          userName={userName}
          isPremium={isPremium}
          onUpdateAuth={(loggedIn: boolean, newName: string, newPremium: boolean) => {
            if (setIsLoggedIn) setIsLoggedIn(loggedIn);
            if (setUserName) setUserName(newName);
            if (setIsPremium) setIsPremium(newPremium);
          }}
        />
      );
    }

    // Default to HomeScreen
    return (
      <HomeScreen
        onNavigateTab={(tabId: string) => {
          const tab = BOTTOM_NAV_TABS.find((t) => t.id === tabId);
          if (tab) setCurrentRoute(tab);
        }}
        userName={userName}
        isPremium={isPremium}
      />
    );
  };

  return (
    <View style={styles.screenContainer}>
      <NativeHeader
        canGoBack={canGoBack}
        onOpenDrawer={() => props.navigation.openDrawer()}
        onGoBack={handleGoBack}
        onPressBell={() => setBellModalVisible(true)}
      />

      <View style={styles.contentWrapper}>
        {renderActiveScreen()}
      </View>

      <NativeBottomBar
        currentRoute={currentRoute}
        onSelectTab={handleNavigateTab}
      />

      <NotificationModal
        visible={bellModalVisible}
        onClose={() => setBellModalVisible(false)}
        onNavigateTab={handleNavigateTab}
      />
    </View>
  );
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<DrawerRouteItem>(BOTTOM_NAV_TABS[0]);
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [userName, setUserName] = useState('Karthik');
  const [isPremium, setIsPremium] = useState(true);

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
                setIsLoggedIn={setIsLoggedIn}
                setUserName={setUserName}
                setIsPremium={setIsPremium}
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
  contentWrapper: {
    flex: 1,
    backgroundColor: '#070b14',
  },

  // Native App Header matching screenshot: ≡ ApnaCareerAI 🔔
  headerContainer: {
    backgroundColor: '#070b14',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    zIndex: 100,
  },
  headerContent: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 48,
  },
  headerButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  headerPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00e5ff',
    marginLeft: 6,
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 48,
    justifyContent: 'flex-end',
  },
  bellNotificationBadge: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00e5ff',
    borderWidth: 1.5,
    borderColor: '#070b14',
  },

  // Native Bottom Navigation Bar matching screenshot: 5 tabs with blue filled pill on active tab
  bottomBarContainer: {
    backgroundColor: '#070b14',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.07)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
  },
  tabButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomTabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 12,
    minWidth: 54,
    borderRadius: 14,
  },
  bottomTabItemActive: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 16,
    shadowColor: '#1d4ed8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.45,
    shadowRadius: 6,
    elevation: 6,
  },
  bottomTabLabel: {
    fontSize: 10.5,
    fontWeight: '500',
    color: '#94a3b8',
    marginTop: 3,
  },
  bottomTabLabelActive: {
    color: '#ffffff',
    fontWeight: '700',
  },

  // Notification Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#0f172a',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
  },
  modalBody: {
    marginTop: 10,
  },
  notificationItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  notifIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notifContent: {
    flex: 1,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f8fafc',
  },
  notifMessage: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
    lineHeight: 17,
  },
  notifTime: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 4,
  },
  modalCloseButton: {
    backgroundColor: '#1d4ed8',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  modalCloseButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },

  // Drawer Styling
  drawerScrollView: {
    paddingTop: 0,
    backgroundColor: '#070b14',
  },
  drawerProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 10,
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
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
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  studentPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#00e5ff',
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
    backgroundColor: '#111827',
    paddingVertical: 9,
    paddingHorizontal: 14,
    marginHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#cbd5e1',
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  badgeOrange: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgeOrangeText: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: 'bold',
  },
  badgePurple: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgePurpleText: {
    color: '#a78bfa',
    fontSize: 10,
    fontWeight: 'bold',
  },
  badgeGreen: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgeGreenText: {
    color: '#00e5ff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  badgeBlue: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  badgeBlueText: {
    color: '#38bdf8',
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
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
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
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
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
    color: '#475569',
    marginTop: 2,
  },
  guestProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 10,
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  guestLockBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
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
    backgroundColor: '#1d4ed8',
    paddingVertical: 13,
    paddingHorizontal: 20,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1d4ed8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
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
