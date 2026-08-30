// Quiz Service for AI-generated quizzes on https://www.apnacareerai.in
import { apiClient, BASE_URL } from './apiClient';

export interface QuizQuestion {
  id: number;
  prompt: string;
  options: string[];
}

export interface QuizTakeData {
  quizId: number;
  title: string;
  totalQuestions: number;
  timeLimitSeconds: number;
  questions: QuizQuestion[];
}

export interface QuizResultData {
  quizId: number;
  score: number;
  total: number;
  percentage: string;
  correctAnswers: number;
  incorrectAnswers: number;
  unanswered: number;
  timeTaken: string;
  reviewItems: {
    questionNumber: number;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation?: string;
  }[];
}

export interface CreateQuizParams {
  title: string;
  examType: string;
  subjects: string[];
  chapters?: string[];
  difficulty: 'basic' | 'moderate' | 'advanced';
  timerMode?: 'user' | 'system';
  totalQuestions: number;
  timeMinutes: number;
  mcq?: boolean;
  shortAnswer?: boolean;
}

class QuizService {
  // 1. Fetch available subjects for an exam from the AI backend
  public async fetchSubjects(examType: string): Promise<string[]> {
    try {
      const res = await apiClient.request(`/quiz/api/subjects/${encodeURIComponent(examType)}`);
      if (!res.ok) throw new Error(`Failed to load subjects for ${examType}`);
      const data = await res.json();
      const subjects = (data.subjects || [])
        .map((s: any) => String(s || '').trim())
        .filter((s: string) => s.length > 0);
      return Array.from(new Set(subjects));
    } catch (e) {
      console.warn('fetchSubjects error, returning defaults:', e);
      return ['Physics', 'Chemistry', 'Mathematics'];
    }
  }

  // 2. Fetch available chapters for a subject & exam
  public async fetchChapters(subject: string, examType: string): Promise<string[]> {
    try {
      const res = await apiClient.request(
        `/quiz/api/chapters/${encodeURIComponent(subject)}?exam_code=${encodeURIComponent(examType)}`
      );
      if (!res.ok) throw new Error(`Failed to load chapters for ${subject}`);
      const data = await res.json();
      const chapters = (data.chapters || [])
        .map((c: any) => String(c || '').trim())
        .filter((c: string) => c.length > 0);
      return Array.from(new Set(chapters));
    } catch (e) {
      return [`${subject} - Chapter 1`, `${subject} - Chapter 2`, `${subject} - Comprehensive`];
    }
  }

  // 3. Create a new AI Quiz
  public async createQuiz(params: CreateQuizParams): Promise<{ quizId: number }> {
    const body = new URLSearchParams();
    body.append('title', params.title || `${params.examType} Practice Quiz`);
    body.append('exam_type', params.examType);

    params.subjects.forEach((subj) => {
      body.append('subjects', subj);
    });

    if (params.chapters && params.chapters.length > 0) {
      params.chapters.forEach((chap) => {
        body.append('chapters', chap);
      });
    }

    body.append('difficulty_level', params.difficulty || 'moderate');
    body.append('timer_mode', params.timerMode || 'user');
    body.append('total_questions', String(params.totalQuestions || 10));
    body.append('time_minutes', String(params.timeMinutes || 15));
    if (params.mcq !== false) body.append('mcq', 'on');
    if (params.shortAnswer) body.append('short_answer', 'on');

    const res = await apiClient.request('/quiz/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const html = await res.text();
    let quizId = 0;

    // 1. Check res.url (when fetch follows redirect to /quiz/<id>/generating)
    const urlMatch = (res.url || '').match(/\/quiz\/(\d+)/);
    if (urlMatch) {
      quizId = parseInt(urlMatch[1], 10);
    }

    // 2. Check location header
    if (!quizId) {
      const location = res.headers.get('location') || '';
      const match = location.match(/\/quiz\/(\d+)/);
      if (match) quizId = parseInt(match[1], 10);
    }

    // 3. Check HTML content
    if (!quizId) {
      const textMatch = html.match(/\/quiz\/(\d+)\/(?:status|take|generating)/);
      if (textMatch) {
        quizId = parseInt(textMatch[1], 10);
      }
    }

    if (!quizId) {
      throw new Error('Unable to start AI quiz generation. Please ensure you are logged in.');
    }

    return { quizId };
  }

  // 4. Poll Quiz Status until AI generation is ready
  public async pollQuizStatus(
    quizId: number,
    onProgress?: (status: string) => void
  ): Promise<{ ready: boolean; redirectUrl?: string }> {
    const maxAttempts = 40; // 40 * 2.5s = 100 seconds max
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await apiClient.request(`/quiz/${quizId}/status`);
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'ready') {
            return { ready: true, redirectUrl: data.redirect_url };
          } else if (data.status === 'error') {
            throw new Error('AI Model could not generate questions for this topic. Please try another subject.');
          }
          if (onProgress) {
            onProgress(data.status || 'generating');
          }
        }
      } catch (e: any) {
        if (e.message && e.message.includes('AI Model')) throw e;
      }
      await new Promise((r) => setTimeout(r, 2500));
    }
    throw new Error('AI Quiz generation timed out. Please retry in a moment.');
  }

  // 5. Fetch actual AI-generated questions from /quiz/<id>/take
  public async fetchQuizQuestions(quizId: number): Promise<QuizTakeData> {
    const res = await apiClient.request(`/quiz/${quizId}/take`);
    if (!res.ok) {
      throw new Error(`Failed to load quiz #${quizId}`);
    }
    const html = await res.text();

    // Extract title
    const titleMatch = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : `Quiz #${quizId}`;

    // Extract timer
    let timeLimitSeconds = 600;
    const timeMatch = html.match(/const\s+totalTime\s*=\s*(\d+)\s*\*\s*60/i);
    if (timeMatch) {
      timeLimitSeconds = parseInt(timeMatch[1], 10) * 60;
    }

    // Extract question cards
    const questions: QuizQuestion[] = [];
    const questionChunks = html.split(/<div[^>]*class="[^"]*question-card[^"]*"[^>]*>/gi);

    for (let i = 1; i < questionChunks.length; i++) {
      const chunk = questionChunks[i];
      // Prompt
      const promptMatch = chunk.match(/<h5[^>]*>([\s\S]*?)<\/h5>/i);
      let prompt = promptMatch ? promptMatch[1].replace(/<[^>]+>/g, '').trim() : `Question ${i}`;
      prompt = prompt.replace(/^\d+\.\s*/, '');

      // Question ID
      const qIdMatch = chunk.match(/name="question_(\d+)"/i);
      const qId = qIdMatch ? parseInt(qIdMatch[1], 10) : i;

      // Options
      const options: string[] = [];
      const optionMatches = chunk.matchAll(
        /<label class="option-label"[^>]*>[\s\S]*?<input[^>]*value="([^"]+)"[\s\S]*?<span class="option-text">([\s\S]*?)<\/span>/gi
      );
      for (const m of optionMatches) {
        const val = m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        options.push(val);
      }

      questions.push({ id: qId, prompt, options });
    }

    return {
      quizId,
      title,
      totalQuestions: questions.length,
      timeLimitSeconds,
      questions,
    };
  }

  // 6. Submit answers to /quiz/<id>/submit
  public async submitQuiz(
    quizId: number,
    answers: Record<number, string>,
    timeTakenSeconds: number
  ): Promise<void> {
    const body = new URLSearchParams();
    body.append('time_taken', String(timeTakenSeconds));

    Object.entries(answers).forEach(([qId, answer]) => {
      body.append(`question_${qId}`, answer);
    });

    await apiClient.request(`/quiz/${quizId}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
  }

  // 7. Fetch full results & analysis from /quiz/<id>/result
  public async fetchQuizResult(quizId: number): Promise<QuizResultData> {
    const res = await apiClient.request(`/quiz/${quizId}/result`);
    const html = await res.text();

    const scoreMatch = html.match(/Your Score:\s*(\d+)\s*\/\s*(\d+)/i);
    const score = scoreMatch ? parseInt(scoreMatch[1], 10) : 0;
    const total = scoreMatch ? parseInt(scoreMatch[2], 10) : 0;

    const percentMatch = html.match(/class="display-\d[^>]*>(\d+%)<\/div>/i);
    const percentage = percentMatch ? percentMatch[1] : `${Math.round((score / (total || 1)) * 100)}%`;

    // Correct vs Incorrect count
    const correctMatch = html.match(/class="fw-bold"[^>]*color:\s*#28a745[^>]*>(\d+)<\/div>/i);
    const correctAnswers = correctMatch ? parseInt(correctMatch[1], 10) : score;

    const incorrectMatch = html.match(/class="fw-bold"[^>]*color:\s*#dc3545[^>]*>(\d+)<\/div>/i);
    const incorrectAnswers = incorrectMatch ? parseInt(incorrectMatch[1], 10) : total - score;

    const unanswered = Math.max(0, total - (correctAnswers + incorrectAnswers));

    return {
      quizId,
      score,
      total,
      percentage,
      correctAnswers,
      incorrectAnswers,
      unanswered,
      timeTaken: 'Completed',
      reviewItems: [],
    };
  }

  // 8. Fetch list of created quizzes
  public async fetchMyQuizzes(): Promise<{ id: number; title: string; date?: string; score?: string }[]> {
    try {
      const res = await apiClient.request('/quiz/');
      const html = await res.text();
      const quizzes: { id: number; title: string; date?: string; score?: string }[] = [];

      const matches = html.matchAll(/href="\/quiz\/(\d+)\/take"[^>]*>[\s\S]*?<h5[^>]*>([^<]+)<\/h5>/gi);
      for (const m of matches) {
        quizzes.push({
          id: parseInt(m[1], 10),
          title: m[2].trim(),
        });
      }
      return quizzes;
    } catch (e) {
      return [];
    }
  }
}

export const quizService = new QuizService();
