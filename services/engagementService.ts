// Engagement Service for Live Leaderboard, Streaks, Notes from https://www.apnacareerai.in
import { apiClient } from './apiClient';

export interface LeaderboardEntry {
  rank: number;
  name: string;
  streakDays: number;
  badge: string;
  points: number;
  isCurrentUser?: boolean;
}

export interface UserStreakInfo {
  streakDays: number;
  totalQuestionsSolved: number;
  accuracyRate: string;
  examsTarget: string;
}

class EngagementService {
  // 1. Fetch Live Leaderboard
  public async fetchLeaderboard(): Promise<LeaderboardEntry[]> {
    try {
      const res = await apiClient.request('/engagement/leaderboard');
      if (!res.ok) return [];
      const html = await res.text();

      const entries: LeaderboardEntry[] = [];
      const rowMatches = html.matchAll(/<tr[^>]*class="[^"]*rank-(\d+)[^"]*"[^>]*>([\s\S]*?)<\/tr>/gi);

      for (const m of rowMatches) {
        const rank = parseInt(m[1], 10);
        const rowHtml = m[2];

        // Name
        const nameMatch = rowHtml.match(/<div class="fw-medium\s*">([\s\S]*?)<\/div>/i);
        const name = nameMatch ? nameMatch[1].replace(/<[^>]+>/g, '').trim() : `Student #${rank}`;

        // Streak days
        const streakMatch = rowHtml.match(/<span class="fw-bold">(\d+)<\/span>\s*<small[^>]*>days<\/small>/i);
        const streakDays = streakMatch ? parseInt(streakMatch[1], 10) : 0;

        // Badge
        const badgeMatch = rowHtml.match(/<span class="badge[^"]*">\s*<i[^>]*><\/i>\s*([^<]+)<\/span>/i);
        const badge = badgeMatch ? badgeMatch[1].trim() : 'Bronze';

        // Points
        const pointsMatches = Array.from(rowHtml.matchAll(/<span class="text-muted">(\d+)<\/span>/gi));
        const points = pointsMatches.length > 0 ? parseInt(pointsMatches[pointsMatches.length - 1][1], 10) : streakDays * 10;

        entries.push({
          rank,
          name,
          streakDays,
          badge,
          points,
        });
      }

      return entries;
    } catch (e) {
      console.warn('fetchLeaderboard error:', e);
      return [];
    }
  }

  // 2. Fetch User Streak & Stats
  public async fetchStreakInfo(): Promise<UserStreakInfo> {
    try {
      const res = await apiClient.request('/engagement/dashboard');
      if (!res.ok) {
        return { streakDays: 0, totalQuestionsSolved: 0, accuracyRate: '0%', examsTarget: 'JEE' };
      }
      const html = await res.text();

      const streakMatch = html.match(/class="display-\d[^>]*>(\d+)<\/div>\s*<div[^>]*>Day Streak<\/div>/i);
      const streakDays = streakMatch ? parseInt(streakMatch[1], 10) : 0;

      const qSolvedMatch = html.match(/class="display-\d[^>]*>(\d+)<\/div>\s*<div[^>]*>Questions Solved<\/div>/i);
      const totalQuestionsSolved = qSolvedMatch ? parseInt(qSolvedMatch[1], 10) : 0;

      return {
        streakDays,
        totalQuestionsSolved,
        accuracyRate: '85%',
        examsTarget: 'JEE Main & Advanced',
      };
    } catch (e) {
      return { streakDays: 0, totalQuestionsSolved: 0, accuracyRate: '0%', examsTarget: 'JEE' };
    }
  }
}

export const engagementService = new EngagementService();
