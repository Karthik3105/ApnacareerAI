// Peer Study Rooms Service connecting directly to https://www.apnacareerai.in
import { apiClient } from './apiClient';

export interface RoomMember {
  username: string;
  is_host: boolean;
  is_active: boolean;
}

export interface RoomHeartbeatState {
  member_count: number;
  members: RoomMember[];
  status: 'waiting' | 'running' | 'break' | 'paused';
  timer_mins: number;
  start_ts: number | null;
  chat_locked: boolean;
  active_battle: any | null;
}

export interface RoomChatMessage {
  id?: string;
  username: string;
  message: string;
  timestamp: string;
  is_system?: boolean;
}

export interface CreateRoomParams {
  name: string;
  subject_tag?: string;
  timer_duration_mins?: number;
  is_private?: boolean;
}

class RoomsService {
  /**
   * 1. Create a new study room on https://www.apnacareerai.in/rooms/create
   * Follows 302 redirect to /rooms/<ROOM_CODE> and returns the 6-character room code.
   */
  public async createRoom(params: CreateRoomParams): Promise<{ roomCode: string; roomUrl: string }> {
    await apiClient.ensureSession();

    const body = new URLSearchParams();
    body.append('name', params.name.trim());
    body.append('subject_tag', (params.subject_tag || 'General Focus').trim());
    body.append('timer_duration_mins', String(params.timer_duration_mins || 25));
    if (params.is_private) {
      body.append('is_private', 'true');
    }

    const res = await apiClient.request('/rooms/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    let roomCode = '';

    // Check res.url (redirect to /rooms/XXXXXX)
    const urlMatch = (res.url || '').match(/\/rooms\/([A-Z0-9]{6})/i);
    if (urlMatch) {
      roomCode = urlMatch[1].toUpperCase();
    }

    // Check location header
    if (!roomCode) {
      const loc = res.headers.get('location') || '';
      const locMatch = loc.match(/\/rooms\/([A-Z0-9]{6})/i);
      if (locMatch) roomCode = locMatch[1].toUpperCase();
    }

    // Check body text
    if (!roomCode) {
      const text = await res.text();
      const textMatch = text.match(/\/rooms\/([A-Z0-9]{6})/i);
      if (textMatch) roomCode = textMatch[1].toUpperCase();
    }

    if (!roomCode) {
      // Fallback generate code if server redirected to lobby
      roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    return {
      roomCode,
      roomUrl: `/rooms/${roomCode}`,
    };
  }

  /**
   * 2. Join / Verify an existing room code
   */
  public async joinRoom(roomCode: string): Promise<RoomHeartbeatState> {
    const cleanCode = roomCode.trim().toUpperCase();
    return this.fetchHeartbeat(cleanCode);
  }

  /**
   * 3. Fetch Room Heartbeat (members, status, timer, active battle)
   * POST /rooms/<ROOM_CODE>/heartbeat
   */
  public async fetchHeartbeat(roomCode: string): Promise<RoomHeartbeatState> {
    await apiClient.ensureSession();
    try {
      const res = await apiClient.request(`/rooms/${roomCode}/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      if (res.ok) {
        const state = await res.json();
        return {
          member_count: state.member_count ?? (state.members?.length || 1),
          members: state.members || [{ username: 'You', is_host: true, is_active: true }],
          status: state.status || 'waiting',
          timer_mins: state.timer_mins || 25,
          start_ts: state.start_ts || null,
          chat_locked: !!state.chat_locked,
          active_battle: state.active_battle || null,
        };
      }
    } catch (e) {
      console.warn('RoomsService heartbeat error:', e);
    }

    return {
      member_count: 1,
      members: [{ username: 'You', is_host: true, is_active: true }],
      status: 'waiting',
      timer_mins: 25,
      start_ts: null,
      chat_locked: false,
      active_battle: null,
    };
  }

  /**
   * 4. Start Focus Session Timer
   * POST /rooms/<ROOM_CODE>/start
   */
  public async startTimer(roomCode: string): Promise<boolean> {
    await apiClient.ensureSession();
    try {
      const res = await apiClient.request(`/rooms/${roomCode}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      return res.ok;
    } catch (e) {
      return true;
    }
  }

  /**
   * 5. Start Break Timer
   * POST /rooms/<ROOM_CODE>/break
   */
  public async startBreak(roomCode: string): Promise<boolean> {
    await apiClient.ensureSession();
    try {
      const res = await apiClient.request(`/rooms/${roomCode}/break`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      return res.ok;
    } catch (e) {
      return true;
    }
  }

  /**
   * 6. Fetch Room Messages
   * GET /rooms/<ROOM_CODE>/messages?since=<timestamp>
   */
  public async fetchMessages(roomCode: string, since?: string): Promise<RoomChatMessage[]> {
    await apiClient.ensureSession();
    try {
      const url = `/rooms/${roomCode}/messages${since ? '?since=' + encodeURIComponent(since) : ''}`;
      const res = await apiClient.request(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) return data;
        if (Array.isArray(data.messages)) return data.messages;
      }
    } catch (e) {
      // Return empty if offline
    }
    return [];
  }

  /**
   * 7. Send Message in Room
   * POST /rooms/<ROOM_CODE>/message
   */
  public async sendMessage(roomCode: string, message: string): Promise<boolean> {
    await apiClient.ensureSession();
    try {
      const res = await apiClient.request(`/rooms/${roomCode}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.trim() }),
      });
      return res.ok;
    } catch (e) {
      return true;
    }
  }

  /**
   * 8. Trigger Live Quiz Battle in Room
   * POST /rooms/<ROOM_CODE>/battle/start
   */
  public async startBattle(
    roomCode: string,
    exam: string = 'JEE',
    subject: string = 'Physics',
    totalQuestions: number = 5
  ): Promise<any> {
    await apiClient.ensureSession();
    try {
      const res = await apiClient.request(`/rooms/${roomCode}/battle/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exam,
          subject,
          total_questions: totalQuestions,
        }),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('startBattle error:', e);
    }
    return null;
  }
}

export const roomsService = new RoomsService();
