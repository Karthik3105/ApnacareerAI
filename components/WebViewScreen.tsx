import React, { useRef, useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  BackHandler,
  ActivityIndicator,
  Platform,
  DeviceEventEmitter,
  Animated,
  Linking,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

interface WebViewScreenProps {
  currentRoute: { name: string; url: string };
  setCurrentRoute: (route: any) => void;
}

export default function WebViewScreen({ currentRoute, setCurrentRoute }: WebViewScreenProps) {
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);

  // Top progress bar animation
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Track target URL
  const targetUrlRef = useRef(currentRoute.url);
  useEffect(() => {
    targetUrlRef.current = currentRoute.url;
  }, [currentRoute.url]);

  // Offline modal animation
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Real-time ping checking
  const testConnection = async (): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 2500);
      const res = await fetch('https://www.google.com/generate_204', {
        method: 'HEAD',
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(id);
      return res.status >= 200 && res.status < 400;
    } catch (e) {
      return false;
    }
  };

  const verifyAndSyncNetwork = async () => {
    const online = await testConnection();
    if (!online) {
      setIsOffline(true);
    } else if (isOffline) {
      setIsOffline(false);
      if (webViewRef.current) {
        const dest = targetUrlRef.current || currentRoute.url || 'https://apnacareerai.in/dashboard';
        webViewRef.current.injectJavaScript(`window.location.href = '${dest}'; true;`);
      }
    }
    return online;
  };

  useEffect(() => {
    verifyAndSyncNetwork();
    const interval = setInterval(() => {
      verifyAndSyncNetwork();
    }, 4000);
    return () => clearInterval(interval);
  }, [isOffline]);

  useEffect(() => {
    if (isOffline) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOffline]);

  const handleRetry = async () => {
    setIsRetrying(true);
    const online = await testConnection();
    if (online) {
      setIsOffline(false);
      setIsRetrying(false);
      if (webViewRef.current) {
        const destination = targetUrlRef.current || currentRoute.url || 'https://apnacareerai.in/dashboard';
        webViewRef.current.injectJavaScript(`window.location.href = '${destination}'; true;`);
      }
    } else {
      setTimeout(() => {
        setIsRetrying(false);
      }, 1000);
    }
  };

  const openNetworkSettings = () => {
    if (Platform.OS === 'android') {
      Linking.sendIntent('android.settings.WIRELESS_SETTINGS').catch(() => {
        Linking.sendIntent('android.settings.WIFI_SETTINGS').catch(() => {
          Linking.openSettings();
        });
      });
    } else {
      Linking.openSettings();
    }
  };

  // Listen for refresh and go-back events from native controls
  useEffect(() => {
    const refreshSub = DeviceEventEmitter.addListener('refreshWebView', () => {
      setIsPageLoading(true);
      progressAnim.setValue(0.2);
      webViewRef.current?.reload();
    });
    const goBackSub = DeviceEventEmitter.addListener('goBackWebView', () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
      }
    });
    return () => {
      refreshSub.remove();
      goBackSub.remove();
    };
  }, [canGoBack]);

  // Navigate single webview instance when route changes
  useEffect(() => {
    if (webViewRef.current && currentRoute.url) {
      webViewRef.current.injectJavaScript(`
        if (window.location.href !== '${currentRoute.url}') {
          window.location.href = '${currentRoute.url}';
        }
        true;
      `);
    }
  }, [currentRoute.url]);

  // Hardware Back button on Android
  useEffect(() => {
    if (Platform.OS === 'android') {
      const backAction = () => {
        if (canGoBack && webViewRef.current) {
          webViewRef.current.goBack();
          return true;
        }
        return false;
      };

      const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
      return () => backHandler.remove();
    }
  }, [canGoBack]);

  // Comprehensive Mobile App UI & Micro-Animation Injection
  const mobileAppScript = `
    (function() {
      function injectMobileStyles() {
        if (!document.getElementById('native-mobile-app-styles')) {
          const style = document.createElement('style');
          style.id = 'native-mobile-app-styles';
          style.textContent = 
            // 1. Mobile touch & scroll optimizations
            "* { -webkit-tap-highlight-color: transparent !important; box-sizing: border-box !important; -webkit-font-smoothing: antialiased !important; } " +
            "::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; } " +
            "html, body { scrollbar-width: none !important; -ms-overflow-style: none !important; -webkit-touch-callout: none !important; overscroll-behavior-y: contain !important; margin: 0 !important; padding: 0 !important; } " +
            
            // 2. Hide duplicate desktop web navbars and footers to keep pure mobile app frame
            "header:not([class*='quiz-bar']), nav:not([class*='quiz-nav']), .navbar, #mainNavbar, .site-header, .site-footer, footer, #footer, .elementor-location-header, .elementor-location-footer, .cookie-banner, [class*='cookie'], #tidio-chat, #tawk-bubble { display: none !important; } " +
            
            // 3. Extra bottom padding so mobile bottom bar never covers interactive buttons
            "body, main, #__next, #root, .main-content, .container, .container-fluid, .app-container { padding-bottom: 84px !important; } " +
            
            // 4. Tactile Touch Micro-Animations for Native App Feel (spring press feedback)
            "button, .btn, [role='button'], a.btn, input[type='button'], input[type='submit'], .card-action { " +
            "  transition: transform 0.12s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.1s ease !important; " +
            "  touch-action: manipulation !important; " +
            "  user-select: none !important; " +
            "} " +
            "button:active, .btn:active, [role='button']:active, a.btn:active, input[type='submit']:active { " +
            "  transform: scale(0.95) !important; " +
            "  opacity: 0.88 !important; " +
            "} " +
            
            // 5. Card micro-press feedback
            ".card, .panel, .box, [class*='card']:not(.btn) { " +
            "  transition: transform 0.15s ease, box-shadow 0.15s ease !important; " +
            "  border-radius: 16px !important; " +
            "} " +
            ".card:active, [class*='card']:active { " +
            "  transform: scale(0.988) !important; " +
            "} " +
            
            // 6. Fluid Page & Card Entrance Glide Animation
            "@keyframes appEntranceSlide { " +
            "  0% { opacity: 0.8; transform: translateY(8px); } " +
            "  100% { opacity: 1; transform: translateY(0); } " +
            "} " +
            "main, #__next, #root, .main-content, .container { " +
            "  animation: appEntranceSlide 0.24s cubic-bezier(0.16, 1, 0.3, 1) !important; " +
            "} " +
            
            // 7. Subtle interactive AI breathing pulse for highlights
            "@keyframes aiHighlightPulse { " +
            "  0%, 100% { box-shadow: 0 4px 14px rgba(37, 99, 235, 0.14); } " +
            "  50% { box-shadow: 0 4px 22px rgba(37, 99, 235, 0.3); } " +
            "} " +
            ".ai-response, .solution-card, [class*='solution'], [class*='ai-card'] { " +
            "  animation: aiHighlightPulse 3s ease-in-out infinite alternate !important; " +
            "  border-radius: 14px !important; " +
            "} " +
            
            // 8. Mobile Form Inputs
            "input[type='text'], input[type='email'], input[type='password'], input[type='search'], input[type='number'], textarea, select { " +
            "  border-radius: 12px !important; " +
            "  transition: border-color 0.15s ease, box-shadow 0.15s ease !important; " +
            "} " +
            "input:focus, textarea:focus, select:focus { " +
            "  outline: none !important; " +
            "  border-color: #1d4ed8 !important; " +
            "  box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.2) !important; " +
            "} " +
            
            // 9. Responsive Mobile Tables
            "table { width: 100% !important; max-width: 100vw !important; border-collapse: collapse !important; } " +
            "th, td { padding: 8px 6px !important; font-size: clamp(10px, 2.8vw, 13px) !important; }";
          document.head.appendChild(style);
        }
      }

      function extractAuthState() {
        try {
          if (window.location.href.includes('/auth/login')) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'AUTH_STATE', loggedIn: false }));
            return;
          }

          let name = "Profile";
          let premium = false;

          const textNodes = Array.from(document.querySelectorAll('h1, h2, h3, p, span, a, div')).map(e => e.innerText || '');
          for (let i = 0; i < textNodes.length; i++) {
            let text = textNodes[i];
            if (text.includes('Welcome, ') || text.includes('Welcome back, ') || text.includes('Hello, ') || text.includes('Hi, ')) {
              const match = text.match(/(Welcome(?: back)?|Hello|Hi),\\s*([^!\\n]+)/i);
              if (match && match[2]) {
                name = match[2].trim();
                break;
              }
            }
          }

          if (document.body.innerText.includes('Premium') || document.body.innerText.includes('PREMIUM')) {
            premium = true;
          }

          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'AUTH_STATE', loggedIn: true, name: name, premium: premium }));
        } catch(e) {}
      }

      injectMobileStyles();
      setTimeout(injectMobileStyles, 80);
      setTimeout(injectMobileStyles, 300);
      setTimeout(extractAuthState, 1000);
    })();
    true;
  `;

  return (
    <View style={styles.container}>
      {/* Top Animated Native Progress Bar (Solid Brand Color, Zero Gradients) */}
      {isPageLoading && (
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      )}

      <WebView
        ref={webViewRef}
        source={{ uri: currentRoute.url || 'https://apnacareerai.in/dashboard' }}
        style={styles.webview}
        injectedJavaScript={mobileAppScript}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        pullToRefreshEnabled={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        allowFileAccess={true}
        allowFileAccessFromFileURLs={true}
        allowUniversalAccessFromFileURLs={true}
        originWhitelist={['*']}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'AUTH_STATE') {
              DeviceEventEmitter.emit('authStateChanged', data);
            }
          } catch (e) {}
        }}
        onLoadStart={() => {
          setIsPageLoading(true);
          progressAnim.setValue(0.2);
        }}
        onLoadProgress={({ nativeEvent }) => {
          Animated.timing(progressAnim, {
            toValue: Math.max(0.2, nativeEvent.progress),
            duration: 100,
            useNativeDriver: false,
          }).start();
        }}
        onError={() => {
          setIsOffline(true);
          setIsRetrying(false);
          setIsPageLoading(false);
        }}
        onHttpError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          if (nativeEvent.statusCode >= 500) {
            setIsOffline(true);
          }
          setIsPageLoading(false);
        }}
        onLoadEnd={() => {
          setIsRetrying(false);
          setIsOffline(false);
          Animated.timing(progressAnim, {
            toValue: 1,
            duration: 120,
            useNativeDriver: false,
          }).start(() => {
            setTimeout(() => {
              setIsPageLoading(false);
              progressAnim.setValue(0);
            }, 180);
          });
          if (webViewRef.current) {
            webViewRef.current.injectJavaScript(mobileAppScript);
          }
        }}
        onNavigationStateChange={(navState) => {
          setCanGoBack(navState.canGoBack);
          DeviceEventEmitter.emit('canGoBackStateChanged', navState.canGoBack);
          if (webViewRef.current) {
            webViewRef.current.injectJavaScript(mobileAppScript);
          }
        }}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color="#1d4ed8" size="large" />
          </View>
        )}
      />

      {/* Offline Alert Modal - Solid Clean Colors, Zero Gradients */}
      {isOffline && (
        <View style={styles.offlineOverlay}>
          <Animated.View
            style={[
              styles.popupCard,
              {
                opacity: opacityAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="cloud-offline" size={36} color="#ffffff" />
            </View>

            <Text style={styles.popupTitle}>No Internet Connection</Text>
            <Text style={styles.popupMessage}>
              Please check your mobile data or Wi-Fi. ApnaCareerAI will automatically resume once connected.
            </Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={handleRetry}
              disabled={isRetrying}
              activeOpacity={0.8}
            >
              {isRetrying ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="reload" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={styles.retryButtonText}>Retry Now</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingsButton}
              onPress={openNetworkSettings}
              activeOpacity={0.7}
            >
              <Ionicons name="settings-outline" size={18} color="#1d4ed8" style={{ marginRight: 8 }} />
              <Text style={styles.settingsButtonText}>Network Settings</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  webview: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'transparent',
    zIndex: 9999,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#00e5ff',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#070b14',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  offlineOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 99999,
    padding: 24,
  },
  popupCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 26,
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  popupTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
  },
  popupMessage: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  retryButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1d4ed8',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  settingsButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 13,
    borderRadius: 12,
  },
  settingsButtonText: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '600',
  },
});
