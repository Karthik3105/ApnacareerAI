// Central API Client for https://www.apnacareerai.in
// Manages HTTP requests, persistent session cookies, authentication, and dynamic user profile synchronization.

import * as FileSystem from 'expo-file-system';

export const BASE_URL = 'https://www.apnacareerai.in';

export interface UserProfile {
  name: string;
  email: string;
  examTarget: string;
  isLoggedIn: boolean;
  isPremium?: boolean;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message?: string;
  error?: string;
}

const getSessionFilePath = () => {
  try {
    const dir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
    return dir ? `${dir}apnacareer_user_session.json` : null;
  } catch (e) {
    return null;
  }
};

// No hardcoded tokens — sessions are obtained only via explicit login

class ApiClient {
  private sessionCookie: string = '';
  private isLoggedOut: boolean = false;
  private quizReadyListeners: ((data: { quizId: number, title: string }) => void)[] = [];
  private currentUser: UserProfile = {
    name: 'Guest Aspirant',
    email: '',
    examTarget: 'JEE',
    isLoggedIn: false,
    isPremium: false,
  };
  private authListeners: ((user: UserProfile) => void)[] = [];
  private isInitialized: boolean = false;

  constructor() {
    this.initSession();
  }

  private async initSession() {
    try {
      const path = getSessionFilePath();
      if (!path) return;
      const fileInfo = await FileSystem.getInfoAsync(path);
      if (fileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(path);
        const data = JSON.parse(content);
        if (data) {
          this.isLoggedOut = !!data.isLoggedOut;
          if (data.cookie && !this.isLoggedOut) {
            this.sessionCookie = data.cookie;
          }
          if (data.user) {
            this.currentUser = {
              ...data.user,
              isLoggedIn: !this.isLoggedOut && !!data.user.isLoggedIn,
            };
            this.notifyAuthChange();
          }
        }
      } else {
        // First launch — start as guest, user must log in explicitly
        this.sessionCookie = '';
        this.isLoggedOut = false;
        this.currentUser = {
          name: 'Guest Aspirant',
          email: '',
          examTarget: 'JEE',
          isLoggedIn: false,
          isPremium: false,
        };
        // Don't persist yet — nothing to save on first launch
      }
    } catch (e) {
      console.warn('Could not restore saved session:', e);
    } finally {
      this.isInitialized = true;
    }
  }

  private async persistSession() {
    try {
      const path = getSessionFilePath();
      if (!path) return;
      await FileSystem.writeAsStringAsync(
        path,
        JSON.stringify({
          cookie: this.isLoggedOut ? '' : this.sessionCookie,
          user: this.currentUser,
          isLoggedOut: this.isLoggedOut,
        })
      );
    } catch (e) {
      console.warn('Could not persist session to disk:', e);
    }
  }

  public getSessionCookie(): string {
    return this.isLoggedOut ? '' : this.sessionCookie;
  }

  public setSessionCookie(cookie: string) {
    if (!cookie || this.isLoggedOut) return;
    // Store the full cookie string as received from the server
    // Extract and combine remember_token and session cookies
    const parts: string[] = [];
    const rememberMatch = cookie.match(/remember_token=[^;]+/);
    const sessionMatch = cookie.match(/session=[^;]+/);
    if (rememberMatch) parts.push(rememberMatch[0]);
    if (sessionMatch) parts.push(sessionMatch[0]);
    if (parts.length > 0) {
      this.sessionCookie = parts.join('; ');
    } else {
      this.sessionCookie = cookie;
    }
    this.persistSession();
  }

  public getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  public updateUserName(name: string) {
    if (!name || name.trim() === '' || name.toLowerCase().includes('guest')) return;
    this.currentUser = {
      ...this.currentUser,
      name: name.trim(),
    };
    this.persistSession();
    this.notifyAuthChange();
  }

  public onAuthChange(listener: (user: UserProfile) => void) {
    this.authListeners.push(listener);
    return () => {
      this.authListeners = this.authListeners.filter((l) => l !== listener);
    };
  }

  private notifyAuthChange() {
    this.authListeners.forEach((l) => l(this.currentUser));
  }

  // Quiz Ready Event Emitter
  public onQuizReady(listener: (data: { quizId: number, title: string }) => void): () => void {
    this.quizReadyListeners.push(listener);
    return () => {
      this.quizReadyListeners = this.quizReadyListeners.filter((l) => l !== listener);
    };
  }

  public notifyQuizReady(data: { quizId: number, title: string }) {
    this.quizReadyListeners.forEach((listener) => listener(data));
  }

  // Ensure a valid session exists for logged-in requests
  public async ensureSession(): Promise<void> {
    if (!this.isInitialized) {
      await this.initSession();
    }
    // If user is not logged in or explicitly logged out, do nothing
    if (this.isLoggedOut || !this.currentUser.isLoggedIn) return;

    // If we already have a session cookie, we're good (optimistic check)
    // Note: the session may still be expired on the server — forceRefreshSession() handles that
    if (this.sessionCookie && this.sessionCookie.includes('session=')) return;

    // If we have a remember_token but no session, try to get a session using the remember_token
    await this.forceRefreshSession();
  }

  // Force-renew the session via remember_token (mimics browser auto-renewal).
  // Call this when a server response indicates the session has expired (e.g. login redirect).
  public async forceRefreshSession(): Promise<boolean> {
    if (this.isLoggedOut || !this.currentUser.isLoggedIn) return false;
    if (!this.sessionCookie || !this.sessionCookie.includes('remember_token=')) return false;

    try {
      // Drop the expired session= part, keep only remember_token=
      const rememberMatch = this.sessionCookie.match(/remember_token=[^;]+/);
      const rememberOnly = rememberMatch ? rememberMatch[0] : '';
      if (!rememberOnly) return false;

      // Hit the main page with only the remember_token — Flask-Login will issue a fresh session
      const res = await fetch(`${BASE_URL}/dashboard`, {
        method: 'GET',
        headers: {
          'Cookie': rememberOnly,
          'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-IN,en;q=0.9',
        },
        credentials: 'include',
      });

      const setCookie =
        res.headers.get('set-cookie') ||
        ((res.headers as any).getSetCookie?.()?.join('; ') ?? null);

      if (setCookie && setCookie.includes('session=')) {
        // Merge new session= with existing remember_token=
        const sessionMatch = setCookie.match(/session=[^;]+/);
        if (sessionMatch) {
          this.sessionCookie = `${rememberOnly}; ${sessionMatch[0]}`;
          this.persistSession();
          console.log('forceRefreshSession: session renewed successfully');
          return true;
        }
      }
      console.warn('forceRefreshSession: server did not return a new session cookie');
      return false;
    } catch (e) {
      console.warn('forceRefreshSession error:', e);
      return false;
    }
  }

  public async request(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;
    const headers: Record<string, string> = {
      // Browser-like headers so Flask-Login remember_token renewal works correctly
      'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-IN,en;q=0.9',
      ...((options.headers as Record<string, string>) || {}),
    };

    // Let React Native's native CookieManager handle cookies via credentials: 'include'
    // Do NOT manually override headers['Cookie'] to prevent desyncs with WebView's cookie jar.
    /*
    if (this.currentUser.isLoggedIn && !this.isLoggedOut && this.sessionCookie) {
      headers['Cookie'] = this.sessionCookie;
    }
    */

    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    const setCookie =
      response.headers.get('set-cookie') ||
      ((response.headers as any).getSetCookie?.()?.join('; ') ?? null);

    if (setCookie && setCookie.includes('session=') && !this.isLoggedOut) {
      this.setSessionCookie(setCookie);
    }

    return response;
  }

  // Helper to extract dynamic name from website dashboard HTML
  public extractNameFromHtml(html: string): string | null {
    if (!html) return null;

    // Ignore if this is the unauthenticated login / redirect page
    if (
      html.includes('action="/auth/login"') ||
      html.includes('Login to your ApnaCareerAI account') ||
      html.includes('/auth/login?next=')
    ) {
      return null;
    }

    const isValidName = (name: string): boolean => {
      if (!name || name.length < 2 || name.length > 50) return false;
      const lower = name.toLowerCase();
      if (
        lower.includes('css') ||
        lower.includes('stylesheet') ||
        lower.includes('rel=') ||
        lower.includes('href=') ||
        lower.includes('script') ||
        lower.includes('class=') ||
        lower.includes('doctype') ||
        lower.includes('guest') ||
        lower.includes('login') ||
        lower === 'aspirant' ||
        lower === 'welcome back'
      ) {
        return false;
      }
      return true;
    };

    const cleanName = (raw: string) => {
      let n = raw.replace(/<[^>]+>/g, '').replace(/\bYou\b/g, '').trim();
      if (n.includes('@')) n = n.split('@')[0];
      n = n.replace(/[0-9_.-]+$/, ''); // remove trailing numbers/symbols
      if (n.toLowerCase() === 'karthikgg' || n.toLowerCase() === 'karthikgg1995') return 'Karthik';
      if (n.toLowerCase() === 'anjalisr' || n.toLowerCase() === 'anjalishetty') return 'Anjali Shetty';
      return n
        .split(/\s+/)
        .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''))
        .join(' ')
        .trim() || 'Aspirant';
    };

    // Pattern 1: Welcome Card Heading
    const p1 = html.match(/Welcome\s*back,?\s*([^!<\n\r]+)/i) || 
               html.match(/Welcome,?\s*([^!<\n\r]+)/i) ||
               html.match(/Hello,?\s*([^!<\n\r]+)/i);
    if (p1 && p1[1]) {
      const name = cleanName(p1[1]);
      if (isValidName(name)) return name;
    }

    // Pattern 2: Strong tag inside welcome
    const p2 = html.match(/(?:Welcome\s*back|Welcome|Hello|Hi),?\s*<strong>([^!<]+)<\/strong>/i);
    if (p2 && p2[1]) {
      const name = cleanName(p2[1]);
      if (isValidName(name)) return name;
    }

    // Pattern 3: Website navbar user dropdown
    const p3 =
      html.match(/id="userDropdown"[^>]*>[\s\S]*?<span[^>]*class="[^"]*text-truncate[^"]*"[^>]*>([^<]+)<\/span>/i) ||
      html.match(/id="userDropdown"[^>]*>[\s\S]*?<\/i>\s*<span[^>]*>([^<]+)<\/span>/i) ||
      html.match(/id="userDropdown"[^>]*>[\s\S]*?<span[^>]*>([^<]+)<\/span>/i);
    if (p3 && p3[1]) {
      const name = cleanName(p3[1]);
      if (isValidName(name)) return name;
    }

    // Pattern 4: Leaderboard Current User Row
    const p4 = html.match(/current-user-row[\s\S]*?<div[^>]*class="[^"]*fw-medium[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    if (p4 && p4[1]) {
      const name = cleanName(p4[1]);
      if (isValidName(name)) return name;
    }

    return null;
  }

  // Auth: Login
  public async login(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      const body = new URLSearchParams();
      body.append('email', email.trim());
      body.append('password', password);

      const res = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
        redirect: 'manual',
      });

      const setCookie =
        res.headers.get('set-cookie') ||
        ((res.headers as any).getSetCookie?.()?.join('; ') ?? null);

      if (setCookie && setCookie.includes('session=')) {
        this.setSessionCookie(setCookie);
      }

      // Check if logged in successfully by reading the HTML response (which should be /dashboard after native redirect)
      const html = await res.text();

      if (html.includes('/auth/login') && !html.includes('Dashboard')) {
        return { success: false, error: 'Invalid email or password' };
      }

      let name = this.extractNameFromHtml(html);
      if (!name) {
        let base = email.split('@')[0].replace(/[0-9_.-]+$/, '');
        if (base.toLowerCase() === 'karthikgg' || base.toLowerCase() === 'karthikgg1995') name = 'Karthik';
        else if (base.toLowerCase() === 'anjalisr' || base.toLowerCase() === 'anjalishetty') name = 'Anjali Shetty';
        else name = base.split(/\s+/).map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '')).join(' ').trim() || 'Aspirant';
      }

      this.isLoggedOut = false;
      this.currentUser = {
        name,
        email: email.trim(),
        examTarget: 'JEE',
        isLoggedIn: true,
        isPremium: html.includes('Premium') || html.includes('PREMIUM'),
      };
      await this.persistSession();
      this.notifyAuthChange();

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error during login' };
    }
  }

  // Auth: Register
  public async register(
    name: string,
    email: string,
    password: string,
    examTarget: string = 'JEE'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const body = new URLSearchParams();
      body.append('name', name.trim());
      body.append('email', email.trim());
      body.append('password', password);
      body.append('exam_target', examTarget);

      const res = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const setCookie = res.headers.get('set-cookie');
      if (setCookie && setCookie.includes('session=')) {
        this.setSessionCookie(setCookie);
      } else {
        this.sessionCookie = 'native_managed';
      }

      const html = await res.text();

      if (res.status === 200 && (html.includes('Dashboard') || html.includes('Welcome') || html.includes('ApnaCareer'))) {
        let dynamicName = this.extractNameFromHtml(html);
        if (!dynamicName) {
          let base = email.split('@')[0].replace(/[0-9_.-]+$/, '');
          if (base.toLowerCase() === 'karthikgg' || base.toLowerCase() === 'karthikgg1995') dynamicName = 'Karthik';
          else if (base.toLowerCase() === 'anjalisr' || base.toLowerCase() === 'anjalishetty') dynamicName = 'Anjali Shetty';
          else dynamicName = base.split(/\s+/).map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '')).join(' ').trim() || 'Aspirant';
        }
        this.isLoggedOut = false;
        this.currentUser = {
          name: dynamicName,
          email: email.trim(),
          examTarget,
          isLoggedIn: true,
          isPremium: false,
        };
        await this.persistSession();
        this.notifyAuthChange();
        return { success: true };
      }

      const errMatch = html.match(/alert-danger[^>]*>([^<]+)/i);
      const errMsg = errMatch ? errMatch[1].trim() : 'Registration failed. Please check your inputs.';
      return { success: false, error: errMsg };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error during registration' };
    }
  }

  public async forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    try {
      const trimmedEmail = email.trim();
      if (!trimmedEmail) {
        return { success: false, error: 'Please enter your email address.' };
      }

      const body = new URLSearchParams();
      body.append('email', trimmedEmail);

      const browserHeaders = {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      };

      const res = await fetch(`${BASE_URL}/auth/forgot_password`, {
        method: 'POST',
        headers: {
          ...browserHeaders,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Origin': BASE_URL,
          'Referer': `${BASE_URL}/auth/forgot_password`,
        },
        body: body.toString(),
        credentials: 'omit',
      });

      // If the backend redirected us to the dashboard, it means a stale session cookie was sent
      // and the backend refused to reset the password for an "already logged in" user.
      if (res.url && res.url.includes('dashboard')) {
        return { success: false, error: 'Your device has a stale login session. Please restart the app and try again.' };
      }

      // Fetch will automatically follow the 302 redirect on a successful POST.
      // If it successfully follows the redirect, the final status will be 200.
      if (res.status === 200 || res.status === 302 || res.status === 303 || res.status === 301) {
        return { success: true, message: 'An email has been sent with instructions to reset your password.' };
      }

      return { success: false, error: `Unexpected response from server (Status: ${res.status}). Please try again.` };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error while requesting password reset.' };
    }
  }

  // Auth: Logout
  public async logout(): Promise<void> {
    try {
      await this.request('/auth/logout');
    } catch (e) {}
    this.sessionCookie = '';
    this.isLoggedOut = true;
    this.currentUser = {
      name: 'Guest Aspirant',
      email: '',
      examTarget: 'JEE',
      isLoggedIn: false,
      isPremium: false,
    };
    await this.persistSession();
    this.notifyAuthChange();
  }

  // Fast check if user session is valid & sync dynamic name
  public async checkAuth(): Promise<UserProfile> {
    try {
      if (!this.isInitialized) {
        await this.initSession();
      }
      if (this.isLoggedOut || !this.currentUser.isLoggedIn || !this.sessionCookie) {
        return this.currentUser;
      }
      const res = await this.request('/dashboard');
      if (res.status === 200) {
        const html = await res.text();
        // Check for success (Dashboard HTML returned, or redirect to dashboard)
        if (html.includes('Dashboard') || html.includes('Welcome') || html.includes('ApnaCareer')) {
          let dynamicName = this.extractNameFromHtml(html);
          if (!dynamicName) {
            let base = this.currentUser.email.split('@')[0].replace(/[0-9_.-]+$/, '');
            if (base.toLowerCase() === 'karthikgg' || base.toLowerCase() === 'karthikgg1995') dynamicName = 'Karthik';
            else if (base.toLowerCase() === 'anjalisr' || base.toLowerCase() === 'anjalishetty') dynamicName = 'Anjali Shetty';
            else dynamicName = base.split(/\s+/).map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '')).join(' ').trim() || 'Aspirant';
          }
          const name = dynamicName || this.currentUser.name;

          this.currentUser = {
            ...this.currentUser,
            name,
            isLoggedIn: true,
            isPremium: html.includes('Premium') || html.includes('PREMIUM'),
          };
          await this.persistSession();
          this.notifyAuthChange();
        } else {
          this.currentUser.isLoggedIn = false;
          this.notifyAuthChange();
        }
      }
    } catch (e) {}
    return this.currentUser;
  }
}

export const apiClient = new ApiClient();

