// Doubt Solver Service connecting to https://www.apnacareerai.in
import { apiClient } from './apiClient';

export interface DoubtSolution {
  id: number;
  question: string;
  answer: string;
  subject?: string;
  examType?: string;
  createdAt?: string;
}

export interface DoubtHistoryItem {
  id: number;
  question: string;
  subject?: string;
  date?: string;
}

class DoubtService {
  // 1. Submit a live doubt to /doubts/ask
  public async askDoubt(
    examType: string,
    subject: string,
    question: string,
    language: string = 'English'
  ): Promise<{ doubtId: number; solution?: DoubtSolution }> {
    const body = new URLSearchParams();
    body.append('exam_type', examType);
    body.append('subject', subject);
    body.append('language', language);
    body.append('question', question.trim());

    const res = await apiClient.request('/doubts/ask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const html = await res.text();
    let doubtId = 0;

    // Check res.url
    const urlMatch = (res.url || '').match(/\/doubts\/view\/(\d+)/);
    if (urlMatch) {
      doubtId = parseInt(urlMatch[1], 10);
    }

    // Check location header
    if (!doubtId) {
      const location = res.headers.get('location') || '';
      const locMatch = location.match(/\/doubts\/view\/(\d+)/);
      if (locMatch) doubtId = parseInt(locMatch[1], 10);
    }

    // Check HTML content
    if (!doubtId) {
      const htmlMatch = html.match(/\/doubts\/(?:view|export)\/(\d+)/);
      if (htmlMatch) doubtId = parseInt(htmlMatch[1], 10);
    }

    // Parse solution directly from response if present
    let solution: DoubtSolution | undefined;
    const jsonMatch = html.match(/<script\s+id="doubt-data"\s+type="application\/json">\s*([\s\S]*?)\s*<\/script>/i);
    if (jsonMatch && jsonMatch[1]) {
      try {
        const data = JSON.parse(jsonMatch[1]);
        solution = {
          id: doubtId || Date.now(),
          question: data.question || question,
          answer: data.answer || '',
          subject: data.subject || subject,
          examType: data.exam_type || examType,
        };
      } catch (e) {}
    }

    // Fallback: Extract raw HTML solution if redirect failed
    if (!solution && (html.includes('solution-content') || html.includes('markdown-body'))) {
      const aMatch = html.match(/<div[^>]*id="solution-content"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) ||
                     html.match(/<div[^>]*markdown-body[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) ||
                     html.match(/<div[^>]*class="[^"]*solution[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
      if (aMatch) {
        const extractedAns = aMatch[1].replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '').trim();
        solution = {
          id: doubtId || Date.now(),
          question: question,
          answer: extractedAns,
          subject: subject,
          examType: examType,
        };
      }
    }

    if (!doubtId && !solution) {
      if (html.toLowerCase().includes('plans & pricing') || html.toLowerCase().includes('/pricing')) {
        throw new Error('You have reached your daily doubt limit. Please upgrade your plan on ApnaCareerAI to ask more questions.');
      } else if (html.toLowerCase().includes('login') || html.toLowerCase().includes('sign in')) {
        throw new Error('Session expired. Please log in again.');
      } else {
        const alertMatch = html.match(/alert-danger[^>]*>([^<]+)/i);
        const errMsg = alertMatch ? alertMatch[1].trim() : 'AI Model could not solve this doubt. Please make the question more descriptive.';
        throw new Error(errMsg);
      }
    }

    return { doubtId: doubtId || (solution ? solution.id : 1), solution };
  }

  // 2. Fetch the solved doubt with detailed explanation and formulas
  public async fetchDoubtSolution(doubtId: number): Promise<DoubtSolution> {
    const res = await apiClient.request(`/doubts/view/${doubtId}`);
    if (!res.ok) {
      throw new Error(`Failed to load solution for doubt #${doubtId}`);
    }
    const html = await res.text();

    // The backend provides a structured JSON script: <script id="doubt-data" type="application/json">{...}</script>
    const jsonMatch = html.match(/<script\s+id="doubt-data"\s+type="application\/json">\s*([\s\S]*?)\s*<\/script>/i);
    if (jsonMatch && jsonMatch[1]) {
      try {
        const data = JSON.parse(jsonMatch[1]);
        return {
          id: doubtId,
          question: data.question || '',
          answer: data.answer || '',
          subject: data.subject,
          examType: data.exam_type,
        };
      } catch (e) {
        console.warn('Error parsing doubt-data JSON, falling back to HTML parsing:', e);
      }
    }

    // Fallback HTML extraction
    const qMatch = html.match(/<div class="card-body p-4">\s*<p class="fs-5">([\s\S]*?)<\/p>/i);
    const question = qMatch ? qMatch[1].replace(/<[^>]+>/g, '').trim() : `Doubt #${doubtId}`;

    return {
      id: doubtId,
      question,
      answer: 'Solution generated by ApnaCareerAI models.',
    };
  }

  // 3. Fetch past doubts history
  public async fetchHistory(): Promise<DoubtHistoryItem[]> {
    try {
      const res = await apiClient.request('/doubts/history');
      if (!res.ok) return [];
      const html = await res.text();

      const items: DoubtHistoryItem[] = [];
      const rows = html.matchAll(/href="\/doubts\/view\/(\d+)"[^>]*>([\s\S]*?)<\/a>/gi);
      for (const r of rows) {
        const id = parseInt(r[1], 10);
        const text = r[2].replace(/<[^>]+>/g, '').trim();
        if (id && text) {
          items.push({ id, question: text });
        }
      }
      return items;
    } catch (e) {
      return [];
    }
  }
}

export const doubtService = new DoubtService();
