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
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function WebViewScreen({ currentRoute, setCurrentRoute }: any) {
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [actualUrl, setActualUrl] = useState(currentRoute.url);
  const [isOffline, setIsOffline] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);

  // Top progress bar animation
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Store the target URL so retrying loads the intended page
  const targetUrlRef = useRef(currentRoute.url);
  useEffect(() => {
    targetUrlRef.current = currentRoute.url;
  }, [currentRoute.url]);

  // Animations for popup
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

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

  // Heartbeat network check (runs every 3 seconds)
  useEffect(() => {
    verifyAndSyncNetwork();
    const interval = setInterval(() => {
      verifyAndSyncNetwork();
    }, 3000);
    return () => clearInterval(interval);
  }, [isOffline]);

  // Pulse animation for offline icon
  useEffect(() => {
    let pulseLoop: Animated.CompositeAnimation | null = null;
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
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();

      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.22,
            duration: 850,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 850,
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.85,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }

    return () => {
      if (pulseLoop) pulseLoop.stop();
    };
  }, [isOffline]);

  const handleRetry = async () => {
    setIsRetrying(true);
    const online = await testConnection();
    if (online) {
      setIsOffline(false);
      setIsRetrying(false);
      if (webViewRef.current) {
        const destination = targetUrlRef.current || currentRoute.url || 'https://www.apnacareerai.in/dashboard';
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

  // When currentRoute changes, navigate
  useEffect(() => {
    if (webViewRef.current) {
      setIsPageLoading(true);
      progressAnim.setValue(0.2);
      webViewRef.current.injectJavaScript(`window.location.href = '${currentRoute.url}'; true;`);
    }
  }, [currentRoute.url]);

  // JavaScript to hide the top navigation, footers, inject responsive & mobile styles, extract auth state
  const hideHeaderScript = `
    (function() {
      function injectMobileAppStyles() {
        if (!document.getElementById('mobile-native-app-styles')) {
          const style = document.createElement('style');
          style.id = 'mobile-native-app-styles';
          style.textContent = 
            "* { -webkit-tap-highlight-color: transparent !important; box-sizing: border-box !important; } " +
            "::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; } " +
            "html, body { background-color: #070b14 !important; color: #f8fafc !important; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important; scrollbar-width: none !important; -ms-overflow-style: none !important; -webkit-touch-callout: none !important; overscroll-behavior-y: contain !important; margin: 0 !important; padding: 0 !important; width: 100% !important; } " +
            "main, #__next, #root, .main-content, .app-container, .container-fluid, .content-wrapper, .site-content { background-color: #070b14 !important; color: #f8fafc !important; width: 100% !important; max-width: 100% !important; padding: 12px 14px 28px 14px !important; } " +
            "h1, h2, h3, h4, h5, h6, .h1, .h2, .h3, .h4, .h5, .h6 { color: #f8fafc !important; font-weight: 700 !important; letter-spacing: -0.2px !important; } " +
            "p, label, li { color: #cbd5e1 !important; line-height: 1.5 !important; } " +
            "small, .text-muted, .text-secondary { color: #94a3b8 !important; } " +
            "div[class*='card'], .card, [class*='streak'], [class*='badge-card'], [class*='stat-card'], [class*='exam-card'], [class*='bg-light'], [class*='bg-white'] { background-color: #111827 !important; color: #f8fafc !important; border: 1px solid rgba(255, 255, 255, 0.08) !important; } " +
            "[style*='background: #fff'], [style*='background:#fff'], [style*='background: white'], [style*='background-color: #fff'], [style*='background-color:#fff'], [style*='background-color: white'], [style*='background: rgb(2'], [style*='background-color: rgb(2'], [style*='background: #f'], [style*='background-color: #f'], [style*='background: #e'], [style*='background-color: #e'] { background-color: #111827 !important; background-image: none !important; color: #f8fafc !important; border-color: rgba(255, 255, 255, 0.1) !important; } " +
            ".card, .panel, .box, [class*='card']:not(.btn), [class*='panel'] { background-color: #111827 !important; border: 1px solid rgba(255, 255, 255, 0.08) !important; border-radius: 16px !important; color: #f8fafc !important; box-shadow: 0 4px 14px rgba(0,0,0,0.3) !important; } " +
            ".ai-response, .solution-card, [class*='solution'], [class*='answer'], [class*='ai-card'] { border-left: 3px solid #00e5ff !important; background-color: #0f172a !important; border-radius: 14px !important; } " +
            "pre, code, .formula-box, .math-block, [class*='formula'] { background-color: #070b14 !important; border: 1px solid #1e293b !important; border-radius: 10px !important; color: #38bdf8 !important; } " +
            "button.btn-primary, .btn-primary, button[type='submit']:not([class*='search']) { background-color: #1d4ed8 !important; border: none !important; color: #ffffff !important; border-radius: 24px !important; font-weight: 700 !important; box-shadow: 0 4px 12px rgba(29, 78, 216, 0.4) !important; } " +
            ".btn-secondary, .btn-outline, .btn-outline-primary, .btn-outline-secondary { background-color: transparent !important; border: 1px solid #334155 !important; color: #f8fafc !important; border-radius: 24px !important; } " +
            ".badge, .tag, .pill, [class*='badge-'], [class*='pill'] { background-color: #1e293b !important; border: 1px solid rgba(255, 255, 255, 0.1) !important; color: #f8fafc !important; border-radius: 20px !important; } " +
            "input[type='text'], input[type='email'], input[type='password'], input[type='search'], input[type='number'], textarea, select { background-color: #0f172a !important; border: 1px solid #1e293b !important; color: #f8fafc !important; border-radius: 12px !important; } " +
            "input::placeholder, textarea::placeholder { color: #64748b !important; } " +
            "progress, .progress, [class*='progress-bar'] { background-color: #1e293b !important; border-radius: 8px !important; height: 8px !important; } " +
            "[class*='progress-fill'], [class*='bar-fill'] { background: linear-gradient(90deg, #1d4ed8, #00e5ff) !important; border-radius: 8px !important; } " +
            "table, .table { background-color: #111827 !important; color: #f8fafc !important; } " +
            "th { background-color: #0f172a !important; color: #38bdf8 !important; border-bottom: 1px solid #1e293b !important; } " +
            "td { border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important; color: #cbd5e1 !important; } " +
            "button, .btn, [role='button'], a.btn, input[type='button'], input[type='submit'] { transition: transform 0.15s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.15s ease, opacity 0.15s ease !important; -webkit-user-select: none !important; user-select: none !important; } " +
            "button:active, .btn:active, [role='button']:active, a.btn:active { transform: scale(0.95) !important; opacity: 0.9 !important; box-shadow: 0 2px 8px rgba(29, 78, 216, 0.3) !important; } " +
            ".card:active, [class*='card']:active { transform: scale(0.985) !important; transition: transform 0.15s ease !important; } " +
            "input:focus, textarea:focus, select:focus { border-color: #00e5ff !important; box-shadow: 0 0 10px rgba(0, 229, 255, 0.25) !important; outline: none !important; transition: border-color 0.2s ease, box-shadow 0.2s ease !important; } " +
            "footer, .footer, #footer, .site-footer, .elementor-location-footer, [class*='footer']:not(.modal-footer), [id*='footer'], .cookie-banner, [class*='cookie'], #tidio-chat, #tawk-bubble, .chat-widget { display: none !important; } " +
            "@keyframes mobileAppEntrance { 0% { opacity: 0.85; transform: translateY(6px); } 100% { opacity: 1; transform: translateY(0); } } " +
            "@keyframes cyanAIPulse { 0%, 100% { box-shadow: 0 4px 14px rgba(0, 229, 255, 0.12); border-left-color: #00e5ff !important; } 50% { box-shadow: 0 4px 22px rgba(0, 229, 255, 0.3); border-left-color: #38bdf8 !important; } } " +
            "@keyframes streakGlow { 0%, 100% { transform: scale(1); filter: drop-shadow(0 0 4px rgba(245, 158, 11, 0.4)); } 50% { transform: scale(1.12); filter: drop-shadow(0 0 10px rgba(245, 158, 11, 0.85)); } } " +
            ".ai-response, .solution-card, [class*='solution'], [class*='ai-card'] { animation: cyanAIPulse 3.5s ease-in-out infinite alternate !important; } " +
            "[class*='streak'] i, [class*='streak'] svg, .bi-fire, [class*='fire'] { display: inline-block !important; animation: streakGlow 2.2s ease-in-out infinite !important; } " +
            "main, #__next, #root, .main-content, .app-container { animation: mobileAppEntrance 0.22s cubic-bezier(0.16, 1, 0.3, 1) !important; }";
          document.head.appendChild(style);
        }
      }

      function convertLightCardsToDark() {
        try {
          const elements = document.querySelectorAll('div, section, p, span, a');
          elements.forEach(el => {
            const bg = window.getComputedStyle(el).backgroundColor;
            if (bg && bg.startsWith('rgb')) {
              const rgb = bg.match(/\\d+/g);
              if (rgb && rgb.length >= 3) {
                const r = parseInt(rgb[0], 10);
                const g = parseInt(rgb[1], 10);
                const b = parseInt(rgb[2], 10);
                const a = rgb.length >= 4 ? parseFloat(rgb[3]) : 1;
                if (a > 0.4 && r > 160 && g > 160 && b > 140) {
                  el.style.setProperty('background-color', '#111827', 'important');
                  el.style.setProperty('color', '#f8fafc', 'important');
                }
              }
            }
          });
        } catch(e) {}
      }

      function injectResponsiveTables() {
        if (!document.getElementById('mobile-table-styles')) {
          const style = document.createElement('style');
          style.id = 'mobile-table-styles';
          style.textContent = 
            "table { width: 100% !important; max-width: 100vw !important; table-layout: fixed !important; border-collapse: collapse !important; } " +
            "th, td { padding: 4px 2px !important; font-size: clamp(9px, 2.4vw, 11px) !important; word-break: break-word !important; vertical-align: middle !important; overflow: hidden !important; text-overflow: ellipsis !important; } " +
            "th:nth-child(1), td:nth-child(1) { width: 10% !important; text-align: center !important; } " +
            "td:nth-child(1) * { font-size: 11px !important; } " +
            "th:nth-child(2), td:nth-child(2) { width: 33% !important; white-space: nowrap !important; text-align: left !important; } " +
            "th:nth-child(3), td:nth-child(3) { width: 22% !important; text-align: center !important; } " +
            "th:nth-child(4), td:nth-child(4) { width: 22% !important; text-align: center !important; } " +
            "th:nth-child(5), td:nth-child(5) { width: 13% !important; text-align: center !important; } " +
            "td:nth-child(4) * { font-size: 9px !important; font-weight: normal !important; letter-spacing: 0 !important; } " +
            "td:nth-child(4) span { padding: 2px 4px !important; border-radius: 4px !important; } " +
            "td:nth-child(4) img, td:nth-child(4) svg { width: 10px !important; height: 10px !important; max-width: 10px !important; display: inline-block !important; } " +
            ".table-responsive, .wdt-table-wrapper, figure.wp-block-table { overflow-x: hidden !important; width: 100% !important; max-width: 100vw !important; display: block !important; }";
          document.head.appendChild(style);
        }
      }

      function hideHeaders() {
        try {
          const selectors = ['header', 'nav:not([class*="quiz"])', '.navbar', '.header', '#header', '.elementor-location-header', '.site-header', 'footer', '.footer', '#footer', '.site-footer', '.elementor-location-footer', '[class*="footer"]:not(.modal-footer)', '[id*="footer"]'];
          selectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
              if(el) el.style.setProperty('display', 'none', 'important');
            });
          });
        } catch(e) {}
      }

      function checkAuth() {
        try {
          const url = window.location.href;
          
          if (url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/signup') || url.includes('/auth/reset_password')) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'AUTH_STATE', loggedIn: false, name: 'Profile', premium: false }));
            return;
          }

          let name = "Profile";
          let premium = false;
          let hasWelcomeGreeting = false;

          const textNodes = Array.from(document.querySelectorAll('h1, h2, h3, h4, p, span, a, div')).map(e => e.innerText || '');
          for (let i = 0; i < textNodes.length; i++) {
             let text = textNodes[i];
             if (text.includes('Welcome, ') || text.includes('Welcome back, ') || text.includes('Hello, ') || text.includes('Hi, ')) {
                const match = text.match(/(Welcome(?: back)?|Hello|Hi),\\s*([^!\\n]+)/i);
                if (match && match[2] && match[2].trim().length < 30) {
                   name = match[2].trim();
                   hasWelcomeGreeting = true;
                   break;
                }
             }
          }

          if (document.body.innerText.includes('Premium') || document.body.innerText.includes('PREMIUM')) {
             premium = true;
          }

          const hasLogout = !!document.querySelector('a[href*="/auth/logout"]') || 
                            Array.from(document.querySelectorAll('a, button, span')).some(el => {
                              const t = (el.innerText || '').trim().toLowerCase();
                              return t === 'logout' || t === 'log out' || t === 'sign out';
                            });

          const hasLoginBtn = !!document.querySelector('a[href*="/auth/login"], a[href*="/auth/register"]') ||
                              Array.from(document.querySelectorAll('a, button')).some(el => {
                                const t = (el.innerText || '').trim().toLowerCase();
                                return t === 'login' || t === 'sign in' || t === 'sign up' || t === 'get started';
                              });

          let isLoggedIn = false;
          if (hasLogout || hasWelcomeGreeting) {
            isLoggedIn = true;
          } else if (url.includes('/dashboard') || url.includes('/payments/account') || url.includes('/resume/my-resumes')) {
            isLoggedIn = true;
          } else if (hasLoginBtn) {
            isLoggedIn = false;
          }

          window.ReactNativeWebView.postMessage(JSON.stringify({ 
            type: 'AUTH_STATE', 
            loggedIn: isLoggedIn, 
            name: name, 
            premium: premium 
          }));
        } catch(e) {}
      }

      function fixBadgesHeader() {
        try {
          const allHeadings = document.querySelectorAll('h1, h2, h3, h4, h5, h6, span, div, p');
          allHeadings.forEach(el => {
            const txt = (el.innerText || '').trim();
            const lower = txt.toLowerCase();
            if (
              txt === 'Your Badges' || (txt.startsWith('Your Badges') && txt.length < 20) ||
              txt === 'Top Streaks' || (txt.startsWith('Top Streaks') && txt.length < 20) ||
              lower.includes("week's activity") || lower.includes("week’s activity") || lower.includes("weeks activity") ||
              txt === 'Quick Actions' || (txt.startsWith('Quick Actions') && txt.length < 20)
            ) {
              el.style.setProperty('font-size', '14px', 'important');
            }
          });

          const allTextEls = document.querySelectorAll('span, div, p, label');
          allTextEls.forEach(el => {
            const txt = (el.innerText || '').trim();
            if (txt.includes('Auto-refresh') || txt.includes('auto-refresh')) {
              el.style.setProperty('font-size', '12px', 'important');
              el.style.setProperty('white-space', 'nowrap', 'important');
              el.style.setProperty('word-break', 'keep-all', 'important');
              el.style.setProperty('margin-top', '8px', 'important');

              const parent = el.parentElement;
              if (parent && parent.tagName !== 'BODY') {
                parent.style.setProperty('display', 'flex', 'important');
                parent.style.setProperty('flex-direction', 'column', 'important');
                parent.style.setProperty('align-items', 'stretch', 'important');
                parent.style.setProperty('justify-content', 'flex-start', 'important');
                parent.style.setProperty('width', '100%', 'important');
              }
            }
          });

          // Force subject tags to stack vertically ONLY on Doubt History page
          const isDoubtHistory = window.location.href.includes('/doubts/history') || !!document.querySelector('.doubt-history, [data-page="doubt-history"]');
          if (isDoubtHistory) {
            const badgeTexts = ['jee', 'gate', 'physics', 'english', 'technical subject', 'maths', 'chemistry', 'biology', 'science'];
            const allElements = document.querySelectorAll('.table span, .table div, .table p, .card span, .card div, .card p');
            allElements.forEach(el => {
                const txt = (el.innerText || '').trim().toLowerCase();
                if (badgeTexts.includes(txt)) {
                    let parent = el.parentElement;
                    if (parent && parent.tagName !== 'BODY') {
                        const compStyle = window.getComputedStyle(parent);
                        if (compStyle.display === 'flex' && compStyle.flexDirection === 'row') {
                            parent.style.setProperty('flex-direction', 'column', 'important');
                            parent.style.setProperty('align-items', 'flex-start', 'important');
                            parent.style.setProperty('gap', '6px', 'important');
                            parent.style.setProperty('width', '100%', 'important');
                        }
                    }
                }
            });
          }

          // Un-squish Dates
          const allElements = document.querySelectorAll('span, div, p');
          allElements.forEach(el => {
              const txt = (el.innerText || '').trim();
              if (txt.includes('202') && (txt.includes('AM') || txt.includes('PM')) && txt.length > 10 && txt.length < 30) {
                  el.style.setProperty('white-space', 'nowrap', 'important');
                  el.style.setProperty('font-size', '11px', 'important');
              }
          });

          // Move View and Delete buttons to the BOTTOM next to the "Solved" text
          const viewButtons = Array.from(document.querySelectorAll('button, a')).filter(el => {
              const txt = (el.innerText || '').trim().toLowerCase();
              return txt === 'view' || txt.includes('view');
          });
          
          viewButtons.forEach(btn => {
              if (btn.getAttribute('data-moved')) return;
              
              // Find the container for View and Delete
              let childToMove = btn;
              let p = btn.parentElement;
              if (p && p.tagName !== 'BODY') {
                  const style = window.getComputedStyle(p);
                  if (style.display === 'flex' && !p.innerText.includes('202')) {
                      childToMove = p;
                  }
              }
              
              // Find the main top row holding tags, date, buttons
              let mainRow = btn.parentElement;
              for(let i=0; i<4; i++) {
                  if (mainRow && mainRow.tagName !== 'BODY') {
                      const style = window.getComputedStyle(mainRow);
                      if (style.display === 'flex' && style.flexDirection === 'row' && mainRow.innerText.includes('202')) {
                          break;
                      }
                      mainRow = mainRow.parentElement;
                  }
              }
              
              if (mainRow && childToMove) {
                  // The "Solved" text is located in a row BELOW the mainRow.
                  // Scan the siblings that come AFTER the mainRow to find it!
                  let solvedEl = null;
                  let sibling = mainRow.nextElementSibling;
                  while (sibling) {
                      const txt = (sibling.innerText || '').toLowerCase();
                      if (txt.includes('solved') || txt.includes('pending')) {
                          // Found the sibling containing the status text
                          const spans = sibling.querySelectorAll('span, p, div');
                          for (let j = 0; j < spans.length; j++) {
                              const spanTxt = (spans[j].innerText || '').trim().toLowerCase();
                              if ((spanTxt === 'solved' || spanTxt === 'pending' || spanTxt.includes('solved')) && spans[j].innerText.length < 20) {
                                  solvedEl = spans[j];
                                  break;
                              }
                          }
                          if (!solvedEl && (txt.trim() === 'solved' || txt.trim() === 'pending')) {
                              solvedEl = sibling;
                          }
                          break;
                      }
                      sibling = sibling.nextElementSibling;
                  }
                  
                  if (solvedEl) {
                      btn.setAttribute('data-moved', 'true');
                      
                      let solvedRow = solvedEl.parentElement;
                      if (solvedRow) {
                          solvedRow.style.setProperty('display', 'flex', 'important');
                          solvedRow.style.setProperty('flex-direction', 'row', 'important');
                          solvedRow.style.setProperty('justify-content', 'space-between', 'important');
                          solvedRow.style.setProperty('align-items', 'center', 'important');
                          solvedRow.style.setProperty('width', '100%', 'important');
                          
                          childToMove.style.setProperty('display', 'flex', 'important');
                          childToMove.style.setProperty('flex-direction', 'row', 'important');
                          childToMove.style.setProperty('gap', '10px', 'important');
                          childToMove.style.setProperty('align-items', 'center', 'important');
                          
                          solvedRow.appendChild(childToMove);
                      }
                  }
              }
          });
        } catch(e) {}
      }

      function fixExamCountdownButton() {
        try {
          const allButtons = document.querySelectorAll('button, a, div[role="button"]');
          allButtons.forEach(btn => {
            const txt = (btn.innerText || '').trim().toLowerCase();
            if (txt.includes('back to streak')) {
              btn.style.setProperty('width', '100%', 'important');
              btn.style.setProperty('display', 'block', 'important');
              btn.style.setProperty('text-align', 'center', 'important');
              btn.style.setProperty('padding', '12px 16px', 'important');
              btn.style.setProperty('margin', '16px auto', 'important');
              btn.style.setProperty('border-radius', '8px', 'important');
              btn.style.setProperty('box-sizing', 'border-box', 'important');
              btn.style.setProperty('max-width', '100%', 'important');
              
              const compStyle = window.getComputedStyle(btn);
              if (compStyle.display === 'flex' || compStyle.display === 'inline-flex') {
                  btn.style.setProperty('display', 'flex', 'important');
                  btn.style.setProperty('justify-content', 'center', 'important');
                  btn.style.setProperty('align-items', 'center', 'important');
              }
            }
          });
        } catch(e) {}
      }

      function fixSelectSubjectsMatchParent() {
        try {
          const subjectKeywords = [
            'current affairs', 'english language', 'legal reasoning', 'logical reasoning',
            'quantitative techniques', 'legal aptitude', 'quantitative aptitude', 'quant',
            'reading comprehension', 'verbal ability', 'data interpretation', 'varc', 'dilr',
            'physics', 'chemistry', 'mathematics', 'maths', 'math', 'biology', 'botany', 'zoology',
            'general science', 'science', 'computer science', 'history', 'geography', 'polity',
            'economics', 'general knowledge', 'gk', 'general awareness', 'reasoning', 'aptitude'
          ];

          const allElements = document.querySelectorAll('div, label, button, a');
          allElements.forEach(el => {
            if (el.closest('nav, header, footer, #mainNavbar, #pageLoader, script, style, select')) return;

            const t = (el.innerText || '').trim().toLowerCase();
            if (
              t.length > 0 && t.length < 50 &&
              subjectKeywords.some(k => t === k || t.startsWith(k + ' ') || t.endsWith(' ' + k)) &&
              !t.startsWith('select') && !t.startsWith('choose') && !t.startsWith('exam')
            ) {
              let card = el;
              if (el.parentElement && (el.parentElement.classList.contains('card') || el.parentElement.classList.contains('subject-card') || el.parentElement.classList.contains('btn') || el.parentElement.tagName === 'LABEL')) {
                card = el.parentElement;
              }

              card.style.setProperty('width', '100%', 'important');
              card.style.setProperty('max-width', '100%', 'important');
              card.style.setProperty('box-sizing', 'border-box', 'important');
              card.style.setProperty('display', 'flex', 'important');
              card.style.setProperty('flex-direction', 'column', 'important');
              card.style.setProperty('align-items', 'center', 'important');
              card.style.setProperty('justify-content', 'center', 'important');
              card.style.setProperty('text-align', 'center', 'important');

              const parent = card.parentElement;
              if (parent && parent.tagName !== 'BODY') {
                parent.style.setProperty('width', '100%', 'important');
                parent.style.setProperty('align-items', 'stretch', 'important');
              }
            }
          });
        } catch(e) {}
      }

      hideHeaders();
      checkAuth();
      injectMobileAppStyles();
      convertLightCardsToDark();
      injectResponsiveTables();
      fixBadgesHeader();
      fixExamCountdownButton();
      fixSelectSubjectsMatchParent();
      
      try {
        const observer = new MutationObserver(function() {
          injectMobileAppStyles();
          convertLightCardsToDark();
          injectResponsiveTables();
          fixBadgesHeader();
          fixExamCountdownButton();
          fixSelectSubjectsMatchParent();
        });
        if (document.body) {
          observer.observe(document.body, { childList: true, subtree: true });
        }
      } catch(e) {}

      // Re-run on user interactions (e.g. changing Exam Type dropdown)
      try {
        document.addEventListener('change', function() {
          setTimeout(fixSelectSubjectsMatchParent, 50);
          setTimeout(fixSelectSubjectsMatchParent, 200);
        });
        document.addEventListener('click', function() {
          setTimeout(fixSelectSubjectsMatchParent, 100);
        });
      } catch(e) {}

      setTimeout(hideHeaders, 100);
      setTimeout(checkAuth, 300);
      setTimeout(checkAuth, 1200);
      setTimeout(injectMobileAppStyles, 400);
      setTimeout(injectResponsiveTables, 2000);
      setTimeout(fixBadgesHeader, 2000);
      setTimeout(fixExamCountdownButton, 2000);
      setTimeout(fixSelectSubjectsMatchParent, 50);
      setTimeout(fixSelectSubjectsMatchParent, 150);
      setTimeout(fixSelectSubjectsMatchParent, 300);
      setTimeout(fixSelectSubjectsMatchParent, 600);
      setTimeout(fixSelectSubjectsMatchParent, 1200);
      setTimeout(fixSelectSubjectsMatchParent, 2000);
    })();
    true;
  `;

  useEffect(() => {
    if (Platform.OS === 'android') {
      const backAction = () => {
        if (canGoBack && webViewRef.current && !isOffline) {
          webViewRef.current.goBack();
          return true;
        }
        return false;
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction,
      );

      return () => backHandler.remove();
    }
  }, [canGoBack, isOffline]);

  return (
    <View style={styles.container}>
      {/* Top Animated Native Loading Progress Bar */}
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
          >
            <LinearGradient
              colors={['#2563eb', '#38bdf8', '#818cf8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFillObject}
            />
          </Animated.View>
        </View>
      )}

      <WebView
        ref={webViewRef}
        source={{ uri: currentRoute.url }}
        style={styles.webview}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        cacheEnabled={false}
        cacheMode="LOAD_NO_CACHE"
        injectedJavaScript={hideHeaderScript}
        pullToRefreshEnabled={true}
        onLoadStart={() => {
          setIsPageLoading(true);
          progressAnim.setValue(0.15);
        }}
        onLoadProgress={({ nativeEvent }) => {
          Animated.timing(progressAnim, {
            toValue: Math.max(0.15, nativeEvent.progress),
            duration: 120,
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
          if (nativeEvent.statusCode >= 500 || nativeEvent.statusCode === 0) {
            setIsOffline(true);
          }
          setIsPageLoading(false);
        }}
        onLoadEnd={(syntheticEvent) => {
          const url = syntheticEvent.nativeEvent.url || '';
          const isErrorUrl = url.includes('chromewebdata') || url.includes('chrome-error') || url.startsWith('data:');
          
          setIsRetrying(false);

          if (!isErrorUrl && (url.startsWith('https://') || url.startsWith('http://'))) {
            setIsOffline(false);
            webViewRef.current?.injectJavaScript(hideHeaderScript);
          }

          Animated.timing(progressAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: false,
          }).start(() => {
            setTimeout(() => {
              setIsPageLoading(false);
              progressAnim.setValue(0);
            }, 250);
          });
        }}
        onNavigationStateChange={(navState) => {
          const url = navState.url || '';
          const isErrorUrl = url.includes('chromewebdata') || url.includes('chrome-error') || url.startsWith('data:');

          if (!isErrorUrl && (url.startsWith('https://') || url.startsWith('http://'))) {
            setCanGoBack(navState.canGoBack);
            setActualUrl(url);
            DeviceEventEmitter.emit('canGoBackStateChanged', navState.canGoBack);

            if (currentRoute.name === 'Logout' && !url.includes('/auth/logout')) {
              setCurrentRoute({
                name: url.includes('/auth/login') ? 'Login' : 'Dashboard',
                url: url,
                icon: 'home-outline',
                isMaterial: false,
              });
            }
          }
        }}
        renderError={() => (
          <View style={styles.errorBackground} />
        )}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'AUTH_STATE') {
              DeviceEventEmitter.emit('authStateChanged', data);
            }
          } catch(e) {}
        }}
        renderLoading={() => (
          <ActivityIndicator color="#60a5fa" size="large" style={styles.loading} />
        )}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />

      {/* Persistent Animated Offline Overlay */}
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
            {/* Animated Pulsing Wifi-Off Icon */}
            <View style={styles.iconPulseWrapper}>
              <Animated.View
                style={[
                  styles.pulseRing,
                  {
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              />
              <View style={styles.iconCircle}>
                <MaterialCommunityIcons name="wifi-off" size={42} color="#ffffff" />
              </View>
            </View>

            {/* Title & Description */}
            <Text style={styles.popupTitle}>No Internet Connection</Text>
            <Text style={styles.popupMessage}>
              Please turn on your Mobile Data or Wi-Fi to continue using ApnaCareerAI.
            </Text>

            {/* Action Buttons */}
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.retryButton}
                activeOpacity={0.8}
                onPress={handleRetry}
                disabled={isRetrying}
              >
                {isRetrying ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="refresh-outline" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                    <Text style={styles.retryButtonText}>Try Again</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.settingsButton}
                activeOpacity={0.75}
                onPress={openNetworkSettings}
              >
                <Ionicons name="settings-outline" size={18} color="#2563eb" style={{ marginRight: 6 }} />
                <Text style={styles.settingsButtonText}>Turn on Wi-Fi / Settings</Text>
              </TouchableOpacity>
            </View>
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
  loading: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -18,
    marginTop: -18,
  },
  errorBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#070b14',
  },
  offlineOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 999999,
    elevation: 100,
  },
  popupCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.4,
    shadowRadius: 28,
    elevation: 30,
  },
  iconPulseWrapper: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  pulseRing: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: 'rgba(239, 68, 68, 0.22)',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 8,
  },
  popupTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 10,
    textAlign: 'center',
  },
  popupMessage: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 26,
    paddingHorizontal: 8,
  },
  buttonRow: {
    width: '100%',
  },
  retryButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 15,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  settingsButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eff6ff',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  settingsButtonText: {
    color: '#2563eb',
    fontSize: 15,
    fontWeight: '600',
  },
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: 99999,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
  },
});
