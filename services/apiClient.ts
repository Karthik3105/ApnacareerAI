// Central API Client for https://www.apnacareerai.in
// Manages HTTP requests, session cookies, authentication, and error handling.

export const BASE_URL = 'https://www.apnacareerai.in';

export interface UserProfile {
  name: string;
  email: string;
  examTarget: string;
  isLoggedIn: boolean;
  isPremium?: boolean;
}

class ApiClient {
  private sessionCookie: string = '';
  private currentUser: UserProfile = {
    name: 'Guest Aspirant',
    email: '',
    examTarget: 'JEE',
    isLoggedIn: false,
    isPremium: false,
  };
  private authListeners: ((user: UserProfile) => void)[] = [];

  constructor() {
    // Default guest session or initial state
  }

  public getSessionCookie(): string {
    return this.sessionCookie;
  }

  public setSessionCookie(cookie: string) {
    if (!cookie) return;
    // Extract the session=... part
    const match = cookie.match(/session=[^;]+/);
    if (match) {
      this.sessionCookie = match[0];
    } else {
      this.sessionCookie = cookie;
    }
  }

  public getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  public onAuthChange(listener: (user: UserProfile) => void) {
    this.authListeners.push(listener);
    return () => {
      this.authListeners = this.authListeners.filter(l => l !== listener);
    };
  }

  private notifyAuthChange() {
    this.authListeners.forEach(l => l(this.currentUser));
  }

  // Ensure a valid session cookie exists for guest or authenticated user
  public async ensureSession(): Promise<void> {
    if (this.sessionCookie) return;
    try {
      const t = Date.now();
      const body = new URLSearchParams();
      body.append('name', 'Aspirant');
      body.append('email', `guest_${t}@apnacareerai.in`);
      body.append('password', `Guest_${t}`);
      body.append('exam_target', 'JEE');

      const res = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
        redirect: 'manual',
      });

      const setCookie = res.headers.get('set-cookie');
      if (setCookie && setCookie.includes('session=')) {
        this.setSessionCookie(setCookie);
      }
    } catch (e) {
      console.warn('Could not initialize guest session:', e);
    }
  }

  public async request(endpoint: string, options: RequestInit = {}): Promise<Response> {
    if (!this.sessionCookie && !endpoint.includes('/auth/')) {
      await this.ensureSession();
    }

    const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
    };

    if (this.sessionCookie) {
      headers['Cookie'] = this.sessionCookie;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Capture any updated session cookie from headers
    const setCookie = response.headers.get('set-cookie');
    if (setCookie && setCookie.includes('session=')) {
      this.setSessionCookie(setCookie);
    }

    return response;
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

      const setCookie = res.headers.get('set-cookie');
      if (setCookie && setCookie.includes('session=')) {
        this.setSessionCookie(setCookie);
      }

      // Check if logged in successfully
      const checkRes = await this.request('/dashboard');
      const html = await checkRes.text();

      if (html.includes('/auth/login') && !html.includes('Dashboard')) {
        return { success: false, error: 'Invalid email or password' };
      }

      // Extract username from dashboard if possible
      let name = email.split('@')[0];
      const nameMatch = html.match(/(?:Welcome(?: back)?,?|Hello|Hi)\s*([^!<\n]+)/i);
      if (nameMatch && nameMatch[1]) {
        name = nameMatch[1].trim();
      }

      this.currentUser = {
        name,
        email,
        examTarget: 'JEE',
        isLoggedIn: true,
        isPremium: html.includes('Premium') || html.includes('PREMIUM'),
      };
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
        redirect: 'manual',
      });

      const setCookie = res.headers.get('set-cookie');
      if (setCookie && setCookie.includes('session=')) {
        this.setSessionCookie(setCookie);
      }

      // Verify dashboard
      const checkRes = await this.request('/dashboard');
      const html = await checkRes.text();

      if (checkRes.status === 200 && (html.includes('Dashboard') || html.includes(name))) {
        this.currentUser = {
          name: name.trim(),
          email: email.trim(),
          examTarget,
          isLoggedIn: true,
          isPremium: false,
        };
        this.notifyAuthChange();
        return { success: true };
      }

      // Check for validation error messages in the registration html
      const errMatch = html.match(/alert-danger[^>]*>([^<]+)/i);
      const errMsg = errMatch ? errMatch[1].trim() : 'Registration failed. Please check your inputs.';
      return { success: false, error: errMsg };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error during registration' };
    }
  }

  // Auth: Logout
  public async logout(): Promise<void> {
    try {
      await this.request('/auth/logout');
    } catch (e) {}
    this.sessionCookie = '';
    this.currentUser = {
      name: 'Guest Aspirant',
      email: '',
      examTarget: 'JEE',
      isLoggedIn: false,
      isPremium: false,
    };
    this.notifyAuthChange();
  }

  // Fast check if user session is valid
  public async checkAuth(): Promise<UserProfile> {
    try {
      if (!this.sessionCookie) return this.currentUser;
      const res = await this.request('/dashboard');
      if (res.status === 200) {
        const html = await res.text();
        if (html.includes('Dashboard') && !html.includes('action="/auth/login"')) {
          let name = this.currentUser.name;
          const nameMatch = html.match(/(?:Welcome(?: back)?,?|Hello|Hi)\s*([^!<\n]+)/i);
          if (nameMatch && nameMatch[1]) {
            name = nameMatch[1].trim();
          }
          this.currentUser = {
            ...this.currentUser,
            name,
            isLoggedIn: true,
            isPremium: html.includes('Premium') || html.includes('PREMIUM'),
          };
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
