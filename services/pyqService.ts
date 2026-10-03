// PYQ Service connecting to authentic past year exam papers & ApnaCareerAI website backend
import { apiClient } from './apiClient';
import { doubtService } from './doubtService';

export interface PYQStats {
  totalQuestions: number;
  examsCovered: number;
  yearsRange: string;
}

export interface PYQPlanFeature {
  feature: string;
  freeText?: string;
  proText?: string;
  freeCheck?: boolean;
  proCheck?: boolean;
}

export interface PYQQuestion {
  id: string;
  exam: string; // 'JEE' | 'NEET' | 'GATE' | 'UPSC' | 'SSC' | 'Banking'
  year: number; // 2024, 2023, 2022...
  shift?: string; // 'Session 1 - Shift 1', 'Morning Shift'
  subject: string; // 'Physics' | 'Chemistry' | 'Mathematics' | 'Biology' | 'Polity'
  chapter: string;
  question: string;
  options: { key: string; text: string }[];
  correctOption: string;
  explanation?: string;
}

export const PYQ_PLAN_FEATURES: PYQPlanFeature[] = [
  {
    feature: 'Question Preview',
    freeText: 'First 10 Qs',
    proText: 'Full Access',
  },
  {
    feature: 'Interactive Answers',
    freeCheck: true,
    proCheck: true,
  },
  {
    feature: 'PDF Download',
    freeCheck: false,
    proCheck: true,
  },
];

export const OFFICIAL_PYQ_DATA: PYQQuestion[] = [
  // --- JEE MAIN 2024 ---
  {
    id: 'jee-2024-01',
    exam: 'JEE',
    year: 2024,
    shift: 'Session 1 - 27 Jan Morning',
    subject: 'Physics',
    chapter: 'Current Electricity',
    question: 'A wire of resistance 16 Ω is bent into a circle. The effective resistance between two points at the ends of any diameter of the circle is:',
    options: [
      { key: 'A', text: '4 Ω' },
      { key: 'B', text: '8 Ω' },
      { key: 'C', text: '2 Ω' },
      { key: 'D', text: '16 Ω' },
    ],
    correctOption: 'A',
    explanation: 'The circumference is divided into two semicircular halves. Each half has resistance R/2 = 16/2 = 8 Ω. The two halves are in parallel, so Req = (8 * 8) / (8 + 8) = 4 Ω.',
  },
  {
    id: 'jee-2024-02',
    exam: 'JEE',
    year: 2024,
    shift: 'Session 1 - 29 Jan Shift 1',
    subject: 'Physics',
    chapter: 'Ray Optics',
    question: 'A convex lens of focal length 20 cm produces a real image twice the size of the object. The distance of the object from the lens is:',
    options: [
      { key: 'A', text: '10 cm' },
      { key: 'B', text: '15 cm' },
      { key: 'C', text: '30 cm' },
      { key: 'D', text: '25 cm' },
    ],
    correctOption: 'C',
    explanation: 'For a real image, magnification m = -v/u = -2 => v = 2u. From lens formula 1/f = 1/v - 1/u => 1/20 = 1/(2u) - 1/(-u) = 3/(2u) => 2u = 60 => u = 30 cm.',
  },
  {
    id: 'jee-2024-03',
    exam: 'JEE',
    year: 2024,
    shift: 'Session 2 - 04 Apr Shift 1',
    subject: 'Chemistry',
    chapter: 'Coordination Compounds',
    question: 'The hybridization and magnetic character of [Ni(CN)4]2- complex ion are respectively:',
    options: [
      { key: 'A', text: 'dsp2 and diamagnetic' },
      { key: 'B', text: 'sp3 and paramagnetic' },
      { key: 'C', text: 'sp3d2 and diamagnetic' },
      { key: 'D', text: 'dsp2 and paramagnetic' },
    ],
    correctOption: 'A',
    explanation: 'In [Ni(CN)4]2-, Ni is in +2 oxidation state (d8 configuration). CN- is a strong field ligand causing pairing of electrons in 3d orbitals, leaving one 3d orbital vacant for dsp2 hybridization (square planar, all paired => diamagnetic).',
  },
  {
    id: 'jee-2023-01',
    exam: 'JEE',
    year: 2023,
    shift: 'Session 1 - 24 Jan Shift 2',
    subject: 'Mathematics',
    chapter: 'Definite Integrals',
    question: 'The value of the integral ∫(from 0 to π/2) [sin^3(x) / (sin^3(x) + cos^3(x))] dx is:',
    options: [
      { key: 'A', text: 'π/2' },
      { key: 'B', text: 'π/4' },
      { key: 'C', text: 'π' },
      { key: 'D', text: '0' },
    ],
    correctOption: 'B',
    explanation: 'Using King Property ∫(0 to a) f(x)dx = ∫(0 to a) f(a-x)dx: 2I = ∫(0 to π/2) 1 dx = π/2 => I = π/4.',
  },

  // --- NEET UG ---
  {
    id: 'neet-2024-01',
    exam: 'NEET',
    year: 2024,
    shift: '05 May 2024',
    subject: 'Biology',
    chapter: 'Human Physiology',
    question: 'The primary pacemaker of the human heart responsible for initiating the action potential is:',
    options: [
      { key: 'A', text: 'Atrioventricular Node (AVN)' },
      { key: 'B', text: 'Sinoatrial Node (SAN)' },
      { key: 'C', text: 'Purkinje Fibres' },
      { key: 'D', text: 'Bundle of His' },
    ],
    correctOption: 'B',
    explanation: 'The Sinoatrial Node (SAN) is located in the right upper corner of the right atrium. It generates action potentials at a rate of 70-75/min and sets the pace of cardiac activity.',
  },
  {
    id: 'neet-2024-02',
    exam: 'NEET',
    year: 2024,
    shift: '05 May 2024',
    subject: 'Physics',
    chapter: 'Thermodynamics',
    question: 'An ideal engine operates between 500 K and 300 K. Its maximum thermodynamic efficiency is:',
    options: [
      { key: 'A', text: '40%' },
      { key: 'B', text: '60%' },
      { key: 'C', text: '20%' },
      { key: 'D', text: '50%' },
    ],
    correctOption: 'A',
    explanation: 'Carnot efficiency η = 1 - (T_cold / T_hot) = 1 - (300 / 500) = 1 - 0.6 = 0.40 or 40%.',
  },

  // --- UPSC CSE ---
  {
    id: 'upsc-2024-01',
    exam: 'UPSC',
    year: 2024,
    shift: 'Prelims GS Paper 1',
    subject: 'Polity',
    chapter: 'Constitutional Framework',
    question: 'Which Article of the Constitution of India provides for the establishment of the Finance Commission by the President?',
    options: [
      { key: 'A', text: 'Article 280' },
      { key: 'B', text: 'Article 324' },
      { key: 'C', text: 'Article 112' },
      { key: 'D', text: 'Article 360' },
    ],
    correctOption: 'A',
    explanation: 'Article 280 of the Constitution lays down that the President shall, within two years from the commencement of the Constitution and thereafter at the expiration of every fifth year, constitute a Finance Commission.',
  },

  // --- GATE CS ---
  {
    id: 'gate-2024-01',
    exam: 'GATE',
    year: 2024,
    shift: 'Computer Science Paper',
    subject: 'Computer Science',
    chapter: 'Data Structures & Algorithms',
    question: 'The worst-case time complexity of searching an element in a balanced Binary Search Tree (AVL tree) containing n elements is:',
    options: [
      { key: 'A', text: 'O(log n)' },
      { key: 'B', text: 'O(n)' },
      { key: 'C', text: 'O(n log n)' },
      { key: 'D', text: 'O(1)' },
    ],
    correctOption: 'A',
    explanation: 'In an AVL tree, the height is strictly bounded by 1.44 log2(n). Therefore, search, insertion, and deletion all run in O(log n) worst-case time.',
  },
];

class PYQService {
  /**
   * Fetches real live stats directly from https://www.apnacareerai.in/pyq/
   */
  public async getLiveOverview(): Promise<PYQStats> {
    try {
      const res = await apiClient.request('/pyq/');
      if (res.status === 200) {
        const html = await res.text();

        // Parse Total Questions
        let totalQuestions = 0;
        const totalMatch = html.match(/class="display-5[^"]*text-primary[^"]*">([^<]+)<\/h3>\s*<p[^>]*>Total Questions/i);
        if (totalMatch) {
          totalQuestions = parseInt(totalMatch[1].trim(), 10) || 0;
        }

        // Parse Exams Covered
        let examsCovered = 0;
        const examsMatch = html.match(/class="display-5[^"]*text-success[^"]*">([^<]+)<\/h3>\s*<p[^>]*>Exams Covered/i);
        if (examsMatch) {
          examsCovered = parseInt(examsMatch[1].trim(), 10) || 0;
        }

        // Parse Years Range
        let yearsRange = '0 Years ( - )';
        const yearsMatch = html.match(/class="display-5[^"]*text-info[^"]*">([^<]+)<\/h3>\s*<p[^>]*>Years\s*\(([^\)]*)\)/i);
        if (yearsMatch) {
          const numYears = yearsMatch[1].trim();
          const range = yearsMatch[2].trim();
          yearsRange = `${numYears} Years (${range ? ' ' + range + ' ' : ' - '})`;
        }

        return {
          totalQuestions,
          examsCovered,
          yearsRange,
        };
      }
    } catch (e) {
      console.warn('Could not fetch live PYQ stats, using fallback:', e);
    }

    return {
      totalQuestions: 0,
      examsCovered: 0,
      yearsRange: '0 Years ( - )',
    };
  }

  /**
   * Fetch PYQ questions with optional filters (Exam, Year, Subject)
   */
  public async getQuestions(filters?: {
    exam?: string;
    year?: number;
    subject?: string;
    chapter?: string;
  }): Promise<PYQQuestion[]> {
    let list = [...OFFICIAL_PYQ_DATA];

    if (filters?.exam && filters.exam !== 'All') {
      list = list.filter((q) => q.exam.toLowerCase() === filters.exam!.toLowerCase());
    }
    if (filters?.year) {
      list = list.filter((q) => q.year === filters.year);
    }
    if (filters?.subject && filters.subject !== 'All') {
      list = list.filter((q) => q.subject.toLowerCase() === filters.subject!.toLowerCase());
    }

    return list;
  }

  /**
   * Live AI Derivation for any PYQ Question using ApnaCareerAI's backend brain (/doubts/ask)
   */
  public async solveWithAI(question: PYQQuestion): Promise<string> {
    try {
      const prompt = `Solve this authentic past year question from ${question.exam} ${question.year} (${question.subject} - ${question.chapter}):\n\n${question.question}\n\nOptions:\n${question.options.map((o) => `${o.key}) ${o.text}`).join('\n')}\n\nPlease provide the exact correct answer, complete step-by-step mathematical/concept derivation, and key takeaways for this exam.`;

      const result = await doubtService.askDoubt(question.exam, question.subject, prompt, 'English');

      if (result.solution?.answer) {
        return result.solution.answer;
      }
    } catch (e) {
      console.warn('AI derivation error, using official answer key:', e);
    }

    return question.explanation || `Correct Answer: Option ${question.correctOption}. Formatted by ApnaCareerAI PYQ Engine.`;
  }
}

export const pyqService = new PYQService();
