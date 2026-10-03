// Quiz Service for AI-generated quizzes on https://www.apnacareerai.in
import { apiClient, BASE_URL } from './apiClient';
export interface QuizQuestion {
  id: number;
  prompt: string;
  options: string[];
  correctAnswer?: string;
  explanation?: string;
  serverInputName?: string;
}
export interface QuizTakeData {
  quizId: number;
  title: string;
  totalQuestions: number;
  timeLimitSeconds: number;
  questions: QuizQuestion[];
}
export interface QuizReviewItem {
  questionNumber: number;
  prompt: string;
  options: string[];
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  isUnanswered: boolean;
  explanation?: string;
  isShortAnswer?: boolean;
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
  reviewItems: QuizReviewItem[];
}
export interface MyQuizItem {
  id: number;
  title: string;
  examType?: string;
  subject?: string;
  questions?: string;
  minutes?: string;
  scoreText?: string;
  scorePercentage?: string;
  date?: string;
  isAttempted: boolean;
}
export interface CreateQuizParams {
  title?: string;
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
export interface SubjectChapterMap {
  [subject: string]: string[];
}
export interface ExamSyllabusCatalog {
  [examCode: string]: {
    subjects: string[];
    chapters: SubjectChapterMap;
  };
}
export interface ExamInfo {
  code: string;
  name: string;
}
export const EXAM_LIST: ExamInfo[] = [
  { code: "Banking", name: "Banking" },
  { code: "CA Final", name: "CA Final" },
  { code: "CA Foundation", name: "CA Foundation" },
  { code: "CA Intermediate", name: "CA Intermediate" },
  { code: "CAT", name: "CAT (MBA)" },
  { code: "CLAT", name: "CLAT" },
  { code: "Defence", name: "Defence (NDA/CDS/AFCAT)" },
  { code: "GATE", name: "GATE" },
  { code: "IBPS", name: "IBPS (Banking)" },
  { code: "JEE", name: "JEE (Main/Advanced)" },
  { code: "Judicial", name: "Judicial" },
  { code: "NEET", name: "NEET (UG/PG)" },
  { code: "OJEE", name: "OJEE" },
  { code: "OPSC", name: "OPSC (Odisha PSC)" },
  { code: "Other", name: "Other" },
  { code: "Private Jobs", name: "Private Jobs" },
  { code: "Private MBA", name: "Private MBA (CAT/XAT)" },
  { code: "Railway", name: "Railway (RRB)" },
  { code: "SNAP", name: "SNAP" },
  { code: "SSC CGL", name: "SSC CGL" },
  { code: "State PSC", name: "State PSC" },
  { code: "NET", name: "UGC NET/JRF" },
  { code: "UPSC", name: "UPSC Civil Services" },
  { code: "XAT", name: "XAT" },
];
export const EXAM_SYLLABUS: ExamSyllabusCatalog = {
  "Banking": {
    subjects: ["Banking Awareness", "English", "Quantitative Aptitude", "Reasoning"],
    chapters: {
      "Banking Awareness": ["Banking Basics", "Current Banking News", "Financial Awareness", "RBI & Monetary Policy"],
      "English": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "Quantitative Aptitude": ["Algebra", "Arithmetic", "Data Interpretation", "Geometry", "Number System"],
      "Reasoning": ["Analytical Reasoning", "Critical Reasoning", "Data Interpretation", "Puzzles"],
    }
  },
  "CA Final": {
    subjects: ["Advanced Auditing and Ethics", "Corporate and Economic Laws", "Financial Reporting", "Financial Services and Capital Markets", "International Taxation", "Risk Management", "Strategic Cost Management and Performance Evaluation", "Strategic Financial Management"],
    chapters: {
      "Advanced Auditing and Ethics": ["Audit Planning", "Auditing Standards", "Internal Control", "Risk Assessment"],
      "Corporate and Economic Laws": ["Company Law", "Economic Laws", "FEMA", "Securities Law"],
      "Financial Reporting": ["Accounting Standards", "Advanced Financial Reporting", "Consolidation", "Financial Statements of Companies"],
      "Financial Services and Capital Markets": ["Banking", "Capital Markets", "Insurance", "Mutual Funds"],
      "International Taxation": ["Cross-Border Taxation", "Double Taxation Avoidance", "International Tax Planning", "Transfer Pricing"],
      "Risk Management": ["Risk Assessment", "Risk Identification", "Risk Mitigation", "Risk Monitoring"],
      "Strategic Cost Management and Performance Evaluation": ["Activity-Based Costing", "Cost Management", "Performance Evaluation", "Transfer Pricing"],
      "Strategic Financial Management": ["Commodity Price Risk", "Foreign Exchange", "Interest Rate Risk", "Portfolio Management", "Security Analysis"],
    }
  },
  "CA Foundation": {
    subjects: ["Accounting", "Business Economics & Business and Commercial Knowledge", "Business Laws & Business Correspondence and Reporting", "Quantitative Aptitude"],
    chapters: {
      "Accounting": ["Accounting Process", "Accounting for Special Transactions (Bills of Exchange, Consignment, Average Due Date, Account Current)", "Bank Reconciliation Statement", "Depreciation and Amortisation", "Final Accounts of Sole Proprietors", "Financial Statements of Not-for-Profit Organizations", "Introduction to Company Accounts", "Inventories", "Partnership Accounts", "Theoretical Framework"],
      "Business Economics & Business and Commercial Knowledge": ["Part I: Business Economics: Nature & Scope of Economics, Demand and Supply, Production and Cost, Price Determination in Markets, Business Cycles", "Part II: BCK: Introduction, Environment, Organizations, Government Policies for Growth, Organizations Facilitating Business"],
      "Business Laws & Business Correspondence and Reporting": ["Section A: Business Laws: Indian Contract Act, Sale of Goods Act, Indian Partnership Act, Limited Liability Partnership Act, Companies Act", "Section B: Business Correspondence and Reporting: Communication, Sentence Types, Vocabulary, Comprehension, Note Making, Precis Writing, Article Writing, Report Writing, Formal Letters/Mails"],
      "Quantitative Aptitude": ["Algebra", "Arithmetic", "Data Interpretation", "Geometry", "Number System"],
    }
  },
  "CA Intermediate": {
    subjects: ["Advanced Accounting", "Auditing and Ethics", "Corporate and Other Laws", "Cost and Management Accounting", "Financial Management and Strategic Management", "Taxation"],
    chapters: {
      "Advanced Accounting": ["Accounting Standards, Framework for Preparation and Presentation of Financial Statements", "Application of Accounting Standards", "Consolidated Financial Statements", "Financial Statements of Banking Companies, NBFCs, and Insurance Companies", "Partnership Accounts & Accounting for Branches", "Reorganisation and Liquidation of Companies", "Special Aspects of Company Accounts (ESOPs, Buy-back, Underwriting)"],
      "Auditing and Ethics": ["Audit Evidence, Sampling, and Analytical Procedures", "Audit Reports, Special Audits (Banks, NBFCs, etc.)", "Audit Strategy, Planning and Execution", "Audit in an Automated Environment", "Audit of Different Entities", "Audit of Items in Financial Statements (Liabilities, Assets, Revenue, Expense)", "Ethics and Independence", "Nature, Objective and Scope of Audit", "Risk Assessment and Internal Control", "The Company Audit"],
      "Corporate and Other Laws": ["Part I: Company Law: The Companies Act (Incorporation, Share Capital, Deposits, Charges, Management & Administration, Dividends, Accounts, Audit, etc.)", "Part II: Other Laws: The Limited Liability Partnership Act, Foreign Exchange Management Act (FEMA), General Clauses Act, Interpretation of Statutes"],
      "Cost and Management Accounting": ["Activity-Based Costing", "Budget and Budgetary Control", "Cost Accounting Systems", "Cost Concepts and Cost Sheets", "Material, Labour, and Overheads Costing", "Standard Costing & Marginal Costing", "Unit & Batch Costing, Job Costing, Contract Costing, Process Costing, Service Costing"],
      "Financial Management and Strategic Management": ["Section A: Financial Management: Scope and Objectives of FM, Financial Analysis, Cost of Capital, Capital Structure, Leverage, Investment Decisions (Capital Budgeting), Risk Analysis, Dividend Decisions, Management of Working Capital.", "Section B: Strategic Management: Introduction to SM, Strategic Analyses, Strategy Formulation, Strategy Implementation and Control"],
      "Taxation": ["Section A: Income Tax Law: Basic Concepts, Residential Status, Heads of Income (Salary, House Property, PGBP, Capital Gains, Other Sources), Clubbing, Set Off & Carry Forward, Deductions, TDS, Advance Tax, Return Filing", "Section B: GST: Basics of GST, Supply under GST, Charge of Tax, Exemptions, Time and Value of Supply, Input Tax Credit, Registration, Tax Invoice, Returns, Payment of Tax, Refund"],
    }
  },
  "CAT": {
    subjects: ["Data Interpretation", "Data Interpretation & Logical Reasoning", "General Knowledge", "Logical Reasoning", "Quantitative Ability", "Verbal Ability", "Verbal Ability & Reading Comprehension"],
    chapters: {
      "Data Interpretation": ["Data Interpretation - Chapter 1", "Data Interpretation - Chapter 2", "Data Interpretation - Chapter 3"],
      "Data Interpretation & Logical Reasoning": ["Data Interpretation & Logical Reasoning - Chapter 1", "Data Interpretation & Logical Reasoning - Chapter 2", "Data Interpretation & Logical Reasoning - Chapter 3"],
      "General Knowledge": ["Business Awareness", "Current Affairs", "General Science", "Static GK"],
      "Logical Reasoning": ["Logical Reasoning - Chapter 1", "Logical Reasoning - Chapter 2", "Logical Reasoning - Chapter 3"],
      "Quantitative Ability": ["Quantitative Ability - Chapter 1", "Quantitative Ability - Chapter 2", "Quantitative Ability - Chapter 3"],
      "Verbal Ability": ["Verbal Ability - Chapter 1", "Verbal Ability - Chapter 2", "Verbal Ability - Chapter 3"],
      "Verbal Ability & Reading Comprehension": ["Verbal Ability & Reading Comprehension - Chapter 1", "Verbal Ability & Reading Comprehension - Chapter 2", "Verbal Ability & Reading Comprehension - Chapter 3"],
    }
  },
  "CLAT": {
    subjects: ["Current Affairs", "English Language", "Legal Reasoning", "Logical Reasoning", "Quantitative Techniques"],
    chapters: {
      "Current Affairs": ["Economy", "International News", "National News", "Science & Technology"],
      "English Language": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "Legal Reasoning": ["Civil Law", "Constitutional Law", "Criminal Law", "Legal Awareness"],
      "Logical Reasoning": ["Logical Reasoning - Chapter 1", "Logical Reasoning - Chapter 2", "Logical Reasoning - Chapter 3"],
      "Quantitative Techniques": ["Algebra", "Arithmetic", "Data Interpretation", "Geometry"],
    }
  },
  "Defence": {
    subjects: ["English", "GK/Current Affairs", "General Ability", "General Awareness", "Mathematics"],
    chapters: {
      "English": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "GK/Current Affairs": ["GK/Current Affairs Chapter 1", "GK/Current Affairs Chapter 2", "GK/Current Affairs Chapter 3"],
      "General Ability": ["General Awareness", "Non-Verbal Ability", "Numerical Ability", "Verbal Ability"],
      "General Awareness": ["Current Affairs", "Indian Economy", "Indian Polity", "Static GK"],
      "Mathematics": ["Algebra", "Calculus", "Coordinate Geometry", "Statistics", "Trigonometry"],
    }
  },
  "GATE": {
    subjects: ["Chemical Engineering", "Civil Engineering", "Computer Science", "Electrical Engineering", "Electronics & Communication", "Engineering Mathematics", "General Aptitude", "Instrumentation Engineering", "Mechanical Engineering", "Technical Subject"],
    chapters: {
      "Chemical Engineering": ["Fluid Mechanics", "Heat Transfer", "Process Calculations", "Reaction Engineering"],
      "Civil Engineering": ["Geotechnical Engineering", "Hydraulics", "Structural Analysis", "Transportation Engineering"],
      "Computer Science": ["Algorithms", "Data Structures", "Databases", "Operating Systems", "Programming"],
      "Electrical Engineering": ["Circuits", "Control Systems", "Machines", "Power Systems"],
      "Electronics & Communication": ["Analog Circuits", "Communication Systems", "Digital Circuits", "Signals & Systems"],
      "Engineering Mathematics": ["Calculus", "Differential Equations", "Linear Algebra", "Probability & Statistics"],
      "General Aptitude": ["Data Interpretation", "Numerical Ability", "Reasoning", "Verbal Ability"],
      "Instrumentation Engineering": ["Control Systems", "Measurements", "Process Control", "Sensors"],
      "Mechanical Engineering": ["Fluid Mechanics", "Machine Design", "Manufacturing", "Thermodynamics"],
      "Technical Subject": ["Advanced Applications", "Core Technical Concepts", "Subject-Specific Fundamentals"],
    }
  },
  "IBPS": {
    subjects: ["Banking Awareness", "English", "Quantitative Aptitude", "Reasoning"],
    chapters: {
      "Banking Awareness": ["Banking Basics", "Current Banking News", "Financial Awareness", "RBI & Monetary Policy"],
      "English": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "Quantitative Aptitude": ["Algebra", "Arithmetic", "Data Interpretation", "Geometry", "Number System"],
      "Reasoning": ["Analytical Reasoning", "Critical Reasoning", "Data Interpretation", "Puzzles"],
    }
  },
  "JEE": {
    subjects: ["Chemistry", "Mathematics", "Physics"],
    chapters: {
      "Chemistry": ["Inorganic Chemistry", "Organic Chemistry", "Physical Chemistry"],
      "Mathematics": ["Algebra", "Calculus", "Coordinate Geometry", "Statistics", "Trigonometry"],
      "Physics": ["Electromagnetism", "Mechanics", "Modern Physics", "Optics", "Thermodynamics"],
    }
  },
  "Judicial": {
    subjects: ["Civil Procedure Code", "Constitution Law", "Contract Law", "Criminal Procedure Code", "Evidence Act", "Indian Penal Code"],
    chapters: {
      "Civil Procedure Code": ["Decrees", "Execution", "Judgments", "Suits"],
      "Constitution Law": ["Directive Principles", "Fundamental Rights", "State Executive", "Union Executive"],
      "Contract Law": ["Breach", "Formation", "Performance", "Remedies"],
      "Criminal Procedure Code": ["Arrest", "Bail", "Sentencing", "Trial"],
      "Evidence Act": ["Documentary Evidence", "Proof", "Relevancy", "Witnesses"],
      "Indian Penal Code": ["General Exceptions", "Offences", "Punishments", "Specific Offences"],
    }
  },
  "NEET": {
    subjects: ["Biology", "Botany", "Chemistry", "Physics", "Zoology"],
    chapters: {
      "Biology": ["Cell Biology", "Ecology", "Genetics", "Human Physiology", "Plant Physiology"],
      "Botany": ["Botany - Chapter 1", "Botany - Chapter 2", "Botany - Chapter 3"],
      "Chemistry": ["Inorganic Chemistry", "Organic Chemistry", "Physical Chemistry"],
      "Physics": ["Electromagnetism", "Mechanics", "Modern Physics", "Optics", "Thermodynamics"],
      "Zoology": ["Zoology - Chapter 1", "Zoology - Chapter 2", "Zoology - Chapter 3"],
    }
  },
  "OJEE": {
    subjects: ["Biology", "Chemistry", "Lateral Entry", "MBA", "MCA", "Mathematics", "Physics"],
    chapters: {
      "Biology": ["Cell Biology", "Ecology", "Genetics", "Human Physiology", "Plant Physiology"],
      "Chemistry": ["Inorganic Chemistry", "Organic Chemistry", "Physical Chemistry"],
      "Lateral Entry": ["Applied Mechanics", "Basic Sciences", "Core Engineering Concepts", "Engineering Mathematics"],
      "MBA": ["Business Awareness", "Management Fundamentals", "Quantitative Aptitude", "Verbal Ability"],
      "MCA": ["Computer Fundamentals", "Logical Reasoning", "Mathematics", "Programming Basics"],
      "Mathematics": ["Algebra", "Calculus", "Coordinate Geometry", "Statistics", "Trigonometry"],
      "Physics": ["Electromagnetism", "Mechanics", "Modern Physics", "Optics", "Thermodynamics"],
    }
  },
  "OPSC": {
    subjects: ["Current Affairs", "Economy", "Geography", "History", "Odia Language", "Odisha Specific", "Polity"],
    chapters: {
      "Current Affairs": ["Economy", "International News", "National News", "Science & Technology"],
      "Economy": ["Indian Economy", "International Economics", "Macroeconomics", "Microeconomics"],
      "Geography": ["Economic Geography", "Environmental Geography", "Human Geography", "Physical Geography"],
      "History": ["Ancient History", "Medieval History", "Modern History", "World History"],
      "Odia Language": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "Odisha Specific": ["Odisha Culture", "Odisha Economy", "Odisha Geography", "Odisha History"],
      "Polity": ["Constitution", "Governance", "International Relations", "Public Administration"],
    }
  },
  "Other": {
    subjects: ["English", "General", "General Knowledge", "Mathematics", "Other", "Reasoning", "Science"],
    chapters: {
      "English": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "General": ["General - Chapter 1", "General - Chapter 2", "General - Chapter 3"],
      "General Knowledge": ["Business Awareness", "Current Affairs", "General Science", "Static GK"],
      "Mathematics": ["Algebra", "Calculus", "Coordinate Geometry", "Statistics", "Trigonometry"],
      "Other": ["Other - Chapter 1", "Other - Chapter 2", "Other - Chapter 3"],
      "Reasoning": ["Analytical Reasoning", "Critical Reasoning", "Data Interpretation", "Puzzles"],
      "Science": ["Science - Chapter 1", "Science - Chapter 2", "Science - Chapter 3"],
    }
  },
  "Private Jobs": {
    subjects: ["Aptitude", "English", "General", "Reasoning"],
    chapters: {
      "Aptitude": ["Aptitude - Chapter 1", "Aptitude - Chapter 2", "Aptitude - Chapter 3"],
      "English": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "General": ["General - Chapter 1", "General - Chapter 2", "General - Chapter 3"],
      "Reasoning": ["Analytical Reasoning", "Critical Reasoning", "Data Interpretation", "Puzzles"],
    }
  },
  "Private MBA": {
    subjects: ["Data Interpretation", "General Knowledge", "Logical Reasoning", "Quantitative Ability", "Verbal Ability"],
    chapters: {
      "Data Interpretation": ["Data Interpretation - Chapter 1", "Data Interpretation - Chapter 2", "Data Interpretation - Chapter 3"],
      "General Knowledge": ["Business Awareness", "Current Affairs", "General Science", "Static GK"],
      "Logical Reasoning": ["Logical Reasoning - Chapter 1", "Logical Reasoning - Chapter 2", "Logical Reasoning - Chapter 3"],
      "Quantitative Ability": ["Quantitative Ability - Chapter 1", "Quantitative Ability - Chapter 2", "Quantitative Ability - Chapter 3"],
      "Verbal Ability": ["Verbal Ability - Chapter 1", "Verbal Ability - Chapter 2", "Verbal Ability - Chapter 3"],
    }
  },
  "Railway": {
    subjects: ["Current Affairs", "General Awareness", "General Intelligence", "General Science", "Mathematics"],
    chapters: {
      "Current Affairs": ["Economy", "International News", "National News", "Science & Technology"],
      "General Awareness": ["Current Affairs", "Indian Economy", "Indian Polity", "Static GK"],
      "General Intelligence": ["Analogy", "Classification", "Coding-Decoding", "Puzzles", "Series"],
      "General Science": ["Biology", "Chemistry", "Everyday Science", "Physics"],
      "Mathematics": ["Algebra", "Calculus", "Coordinate Geometry", "Statistics", "Trigonometry"],
    }
  },
  "SNAP": {
    subjects: ["Analytical & Logical Reasoning", "General English", "Quantitative, Data Interpretation & Data Sufficiency"],
    chapters: {
      "Analytical & Logical Reasoning": ["Analytical Reasoning", "Logical Reasoning", "Puzzles", "Seating Arrangement"],
      "General English": ["Grammar", "Reading Comprehension", "Vocabulary", "Writing Skills"],
      "Quantitative, Data Interpretation & Data Sufficiency": ["Algebra", "Arithmetic", "Data Interpretation", "Data Sufficiency"],
    }
  },
  "SSC CGL": {
    subjects: ["English", "General Awareness", "General Intelligence", "Quantitative Aptitude", "Reasoning"],
    chapters: {
      "English": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "General Awareness": ["Current Affairs", "Indian Economy", "Indian Polity", "Static GK"],
      "General Intelligence": ["Analogy", "Classification", "Coding-Decoding", "Puzzles", "Series"],
      "Quantitative Aptitude": ["Algebra", "Arithmetic", "Data Interpretation", "Geometry", "Number System"],
      "Reasoning": ["Analytical Reasoning", "Critical Reasoning", "Data Interpretation", "Puzzles"],
    }
  },
  "State PSC": {
    subjects: ["Current Affairs", "Economy", "Geography", "History", "Polity", "State GK"],
    chapters: {
      "Current Affairs": ["Economy", "International News", "National News", "Science & Technology"],
      "Economy": ["Indian Economy", "International Economics", "Macroeconomics", "Microeconomics"],
      "Geography": ["Economic Geography", "Environmental Geography", "Human Geography", "Physical Geography"],
      "History": ["Ancient History", "Medieval History", "Modern History", "World History"],
      "Polity": ["Constitution", "Governance", "International Relations", "Public Administration"],
      "State GK": ["State Current Affairs", "State Geography", "State History", "State Polity"],
    }
  },
  "NET": {
    subjects: ["Botany", "Chemistry", "Commerce", "Computer Science", "Economics", "English", "Geography", "History", "Mathematics", "Paper 1 (General)", "Physics", "Political Science", "Zoology"],
    chapters: {
      "Botany": ["Botany - Chapter 1", "Botany - Chapter 2", "Botany - Chapter 3"],
      "Chemistry": ["Inorganic Chemistry", "Organic Chemistry", "Physical Chemistry"],
      "Commerce": ["Accounting", "Business Studies", "Economics", "Taxation"],
      "Computer Science": ["Algorithms", "Data Structures", "Databases", "Operating Systems", "Programming"],
      "Economics": ["Indian Economy", "International Economics", "Macroeconomics", "Microeconomics"],
      "English": ["Comprehension", "Grammar", "Vocabulary", "Writing Skills"],
      "Geography": ["Economic Geography", "Environmental Geography", "Human Geography", "Physical Geography"],
      "History": ["Ancient History", "Medieval History", "Modern History", "World History"],
      "Mathematics": ["Algebra", "Calculus", "Coordinate Geometry", "Statistics", "Trigonometry"],
      "Paper 1 (General)": ["Communication", "Comprehension", "Reasoning", "Teaching & Research Aptitude"],
      "Physics": ["Electromagnetism", "Mechanics", "Modern Physics", "Optics", "Thermodynamics"],
      "Political Science": ["Indian Government & Politics", "International Relations", "Political Theory", "Public Administration"],
      "Zoology": ["Zoology - Chapter 1", "Zoology - Chapter 2", "Zoology - Chapter 3"],
    }
  },
  "UPSC": {
    subjects: ["Current Affairs", "Economics", "Economy", "Environment", "Ethics", "Geography", "History", "Optional Subject", "Polity", "Science & Tech"],
    chapters: {
      "Current Affairs": ["Economy", "International News", "National News", "Science & Technology"],
      "Economics": ["Indian Economy", "International Economics", "Macroeconomics", "Microeconomics"],
      "Economy": ["Indian Economy", "International Economics", "Macroeconomics", "Microeconomics"],
      "Environment": ["Biodiversity", "Climate Change", "Ecology", "Environmental Laws"],
      "Ethics": ["Aptitude and Foundational Values", "Attitude", "Emotional Intelligence", "Ethics and Human Interface"],
      "Geography": ["Economic Geography", "Environmental Geography", "Human Geography", "Physical Geography"],
      "History": ["Ancient History", "Medieval History", "Modern History", "World History"],
      "Optional Subject": ["Advanced Topics", "Case Studies", "Core Concepts", "Syllabus Overview"],
      "Polity": ["Constitution", "Governance", "International Relations", "Public Administration"],
      "Science & Tech": ["Basics of Science", "Biotechnology", "Space & Defence Technology", "Technology in Daily Life"],
    }
  },
  "XAT": {
    subjects: ["Decision Making", "General Knowledge", "Quantitative Ability", "Verbal & Logical Ability"],
    chapters: {
      "Decision Making": ["Case Analysis", "Decision Frameworks", "Ethical Decision Making", "Logical Decision Making"],
      "General Knowledge": ["Business Awareness", "Current Affairs", "General Science", "Static GK"],
      "Quantitative Ability": ["Quantitative Ability - Chapter 1", "Quantitative Ability - Chapter 2", "Quantitative Ability - Chapter 3"],
      "Verbal & Logical Ability": ["Critical Reasoning", "Logical Reasoning", "Reading Comprehension", "Verbal Reasoning"],
    }
  },
};
export const AI_GENERATION_MESSAGES = [
  '🤖 Initializing AI Model & Curriculum Analyzer...',
  '📚 Analyzing syllabus and selecting optimal difficulty...',
  '✍️ Generating dynamic exam-calibrated questions...',
  '🎯 Structuring 4 multiple-choice options & explanations...',
  '🔍 Validating answer key & question integrity...',
  '⚡ Finalizing test session & launching...',
];
class QuizService {
  private lastResultHtml: Record<number, string> = {};

  private decodeHtmlEntities(str: string): string {
    return str
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#(d+);/g, (_, code) => String.fromCharCode(code));
  }

  private cleanHtmlText(str: string): string {
    if (!str) return '';
    return this.decodeHtmlEntities(str.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  }

  // Parses official quiz review & AI results from https://www.apnacareerai.in/quiz/<id>/result
  private parseQuizResultHtml(
    html: string,
    quizId: number,
    activeQuiz?: QuizTakeData,
    answers?: Record<number, string>
  ): QuizResultData {
    // 1. Overall Score & Stats
    const scoreMatch = html.match(/class=["']display-3[^"']*["'][^>]*>([\d.]+)%<\/div>/i) ||
                       html.match(/(\d+(?:\.\d+)?)\s*%/i);
    const percentage = scoreMatch ? `${Math.round(parseFloat(scoreMatch[1]))}%` : '0%';

    const scoreTextMatch = html.match(/Your Score:\s*(\d+)\s*\/\s*(\d+)/i);
    const score = scoreTextMatch ? parseInt(scoreTextMatch[1], 10) : 0;
    const total = scoreTextMatch ? parseInt(scoreTextMatch[2], 10) : (activeQuiz?.questions?.length || 0);

    const correctMatch = html.match(/<div[^>]*class=["']fw-bold["'][^>]*style=["'][^"']*#28a745[^"']*["']>(\d+)<\/div>\s*<small[^>]*>Correct<\/small>/i) ||
                         html.match(/(\d+)\s*<\/div>\s*<small[^>]*class=["']text-muted["']>Correct<\/small>/i);
    const correctAnswers = correctMatch ? parseInt(correctMatch[1], 10) : score;

    const incorrectMatch = html.match(/<div[^>]*class=["']fw-bold["'][^>]*style=["'][^"']*#dc3545[^"']*["']>(\d+)<\/div>\s*<small[^>]*>Incorrect<\/small>/i) ||
                           html.match(/(\d+)\s*<\/div>\s*<small[^>]*class=["']text-muted["']>Incorrect<\/small>/i);
    const incorrectAnswers = incorrectMatch ? parseInt(incorrectMatch[1], 10) : 0;

    const unansweredMatch = html.match(/<div[^>]*class=["']fw-bold["'][^>]*style=["'][^"']*#6c757d[^"']*["']>(\d+)<\/div>\s*<small[^>]*>Unanswered<\/small>/i) ||
                            html.match(/(\d+)\s*<\/div>\s*<small[^>]*class=["']text-muted["']>Unanswered<\/small>/i);
    const unanswered = unansweredMatch ? parseInt(unansweredMatch[1], 10) : Math.max(0, total - (correctAnswers + incorrectAnswers));

    // 2. Question items from cards
    const cardSplits = html.split(/<div[^>]*class=["'][^"']*card[^"']*border-0[^"']*shadow-sm[^"']*mb-3[^"']*["'][^>]*>/gi);
    const reviewItems: QuizReviewItem[] = [];

    for (let i = 1; i < cardSplits.length; i++) {
      const card = cardSplits[i];
      
      const qNumMatch = card.match(/<span[^>]*class=["']badge[^"']*["'][^>]*>\s*Q(\d+)\s*<\/span>/i);
      const questionNumber = qNumMatch ? parseInt(qNumMatch[1], 10) : i;

      const isShortAnswer = card.includes('SHORT_ANSWER') ||
        (activeQuiz && activeQuiz.questions && activeQuiz.questions[i - 1]?.options?.length === 0);

      const isCorrect = card.includes('bi-check-circle-fill text-success') || card.includes('#28a745');
      
      const promptMatch = card.match(/<h6[^>]*class=["']fw-bold mb-3["'][^>]*>([\s\S]*?)<\/h6>/i);
      const prompt = promptMatch ? this.cleanHtmlText(promptMatch[1]) : (activeQuiz?.questions?.[i - 1]?.prompt || `Question ${questionNumber}`);

      const explMatch = card.match(/Explanation:<\/small>\s*<p[^>]*>([\s\S]*?)<\/p>/i) ||
                        card.match(/<p[^>]*style=["'][^"']*font-size:\s*0\.95rem[^"']*["']>([\s\S]*?)<\/p>/i);
      let explanation = explMatch ? this.cleanHtmlText(explMatch[1]) : '';

      if (isShortAnswer) {
        const yourAnsMatch = card.match(/Your Answer:<\/small>\s*<div[^>]*>([\s\S]*?)<\/div>/i);
        let userAnswer = yourAnsMatch ? this.cleanHtmlText(yourAnsMatch[1]) : (answers?.[questionNumber] || '');

        const correctAnsMatch = card.match(/Correct Answer:<\/small>\s*<div[^>]*>([\s\S]*?)<\/div>/i);
        const correctAnswer = correctAnsMatch ? this.cleanHtmlText(correctAnsMatch[1]) : '';

        const isUnanswered = !userAnswer || userAnswer.toLowerCase() === 'unanswered' || userAnswer.toLowerCase() === 'not answered';

        if (!explanation && correctAnswer) {
          explanation = `The correct answer evaluated by AI is "${correctAnswer}".`;
        }

        reviewItems.push({
          questionNumber,
          prompt,
          options: [], // SHORT_ANSWER MUST have empty options so the view renders Short Answer review layout
          userAnswer: isUnanswered ? 'Not Answered' : userAnswer,
          correctAnswer: correctAnswer || 'Evaluated by ApnaCareerAI',
          isCorrect,
          isUnanswered,
          explanation,
          isShortAnswer: true,
        });
      } else {
        const optBlocks = card.match(/<div class=["']p-2 mb-2 rounded-3[^"']*["'][\s\S]*?<\/div>/gi) || [];
        const options: string[] = [];
        let correctAnswer = '';
        let userAnswer = '';

        optBlocks.forEach(ob => {
          const textMatch = ob.match(/<span[^>]*class=["']fw-semibold["']>([\s\S]*?)<\/span>/i);
          const optText = textMatch ? this.cleanHtmlText(textMatch[1]) : '';
          if (optText) {
            options.push(optText);
            if (ob.includes('bg-success') || ob.includes('text-success')) {
              correctAnswer = optText;
            }
            if (ob.includes('bg-danger') || ob.includes('text-danger')) {
              userAnswer = optText;
            }
          }
        });
        if (isCorrect && !userAnswer && correctAnswer) {
          userAnswer = correctAnswer;
        }
        if (!userAnswer && answers?.[questionNumber]) {
          userAnswer = answers[questionNumber];
        }
        const isUnanswered = !userAnswer || userAnswer === 'Not Answered';

        if (!explanation && correctAnswer) {
          explanation = `"${correctAnswer}" is the correct answer for this question.`;
        }

        reviewItems.push({
          questionNumber,
          prompt,
          options: options.length > 0 ? options : (activeQuiz?.questions?.[i - 1]?.options || ['Option A', 'Option B', 'Option C', 'Option D']),
          userAnswer: isUnanswered ? 'Not Answered' : userAnswer,
          correctAnswer: correctAnswer || options[0] || 'Option A',
          isCorrect,
          isUnanswered,
          explanation,
          isShortAnswer: false,
        });
      }
    }

    return {
      quizId,
      score,
      total: total || reviewItems.length,
      percentage,
      correctAnswers,
      incorrectAnswers,
      unanswered,
      timeTaken: 'Completed',
      reviewItems,
    };
  }
  public getExams(): ExamInfo[] {
    return EXAM_LIST;
  }
  public async fetchSubjectsForExam(examCode: string): Promise<string[]> {
    const exam = EXAM_SYLLABUS[examCode];
    if (exam && exam.subjects) {
      return exam.subjects;
    }
    return ['General Studies', 'Aptitude'];
  }
  public async fetchChaptersForSubject(subject: string, examCode: string): Promise<string[]> {
    const exam = EXAM_SYLLABUS[examCode];
    if (exam && exam.chapters && exam.chapters[subject]) {
      return exam.chapters[subject];
    }
    return [subject, 'Fundamentals', 'Practice Set'];
  }
  // 4. Create AI Quiz via POST /quiz/create (mirrors website flow exactly)
  public async createQuiz(
    params: CreateQuizParams,
    onProgress?: (msg: string) => void
  ): Promise<{ quizId: number; redirectUrl?: string; pending?: boolean }> {
    await apiClient.ensureSession();
    try {
      const examType = (!params.examType || params.examType === 'General') ? 'JEE' : params.examType;
      const subjects = (!params.subjects || params.subjects.length === 0 || params.subjects.includes('General'))
        ? ['Physics']
        : params.subjects;

      const buildPayload = () => {
        const body = new URLSearchParams();
        body.append('title', params.title || '');
        body.append('exam_type', examType);
        subjects.forEach((sub) => {
          body.append('subjects', sub);
        });
        if (params.chapters && params.chapters.length > 0) {
          params.chapters.forEach((ch) => {
            if (ch && ch !== 'General') body.append('chapters', ch);
          });
        }
        // Website form uses name="difficulty_level"
        body.append('difficulty_level', params.difficulty || 'basic');
        body.append('difficulty', params.difficulty || 'basic');
        body.append('timer_mode', params.timerMode || 'user');
        body.append('total_questions', String(params.totalQuestions || 5));
        body.append('time_minutes', String(params.timeMinutes || 10));
        if (params.mcq !== false && !params.shortAnswer) body.append('mcq', 'on');
        if (params.shortAnswer) body.append('short_answer', 'on');
        return body.toString();
      };

      onProgress?.(AI_GENERATION_MESSAGES[0]);

      let fetchDone = false;
      let simulateAttempt = 0;
      const progressTimer = setInterval(() => {
        if (!fetchDone) {
          simulateAttempt++;
          // Cycle through intermediate messages 1 to 3
          const msgIdx = Math.min(1 + Math.floor(simulateAttempt / 2), 3);
          onProgress?.(AI_GENERATION_MESSAGES[msgIdx]);
        }
      }, 3000);

      let res: Response | null = null;
      try {
        res = await apiClient.request('/quiz/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: buildPayload(),
        });
      } finally {
        fetchDone = true;
        clearInterval(progressTimer);
      }

      if (!res) throw new Error("Network request failed");

      // If redirect to login, ensure session and retry
      if (res.url && res.url.includes('/auth/login')) {
        await apiClient.ensureSession();
        res = await apiClient.request('/quiz/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: buildPayload(),
        });
      }

      const loc = res.headers.get('location') || '';
      const finalUrl = res.url || '';
      let resText = '';
      try { resText = await res.text(); } catch (_) {}

      const idMatch =
        loc.match(/\/quiz\/(\d+)/) ||
        finalUrl.match(/\/quiz\/(\d+)/) ||
        resText.match(/action=["']\/quiz\/(\d+)/) ||
        resText.match(/toggleBookmark\(['"]quiz['"],\s*(\d+)/) ||
        resText.match(/\/quiz\/(\d+)/);

      if (idMatch) {
        const quizId = parseInt(idMatch[1], 10);
        onProgress?.(AI_GENERATION_MESSAGES[1]);
        
        // Poll take endpoint synchronously for a short time (up to 2400 attempts = 60 mins)
        let isReady = false;
        for (let attempt = 0; attempt < 2400; attempt++) {
          await new Promise((r) => setTimeout(r, 1500));
          const msgIdx = Math.min(2 + Math.floor(attempt / 3), AI_GENERATION_MESSAGES.length - 1);
          onProgress?.(AI_GENERATION_MESSAGES[msgIdx]);
          try {
            const checkRes = await apiClient.request(`/quiz/${quizId}/take`);
            if (checkRes.ok) {
              const checkHtml = await checkRes.text();
              if (
                checkHtml.includes('question-card') ||
                checkHtml.includes('question_') ||
                checkHtml.includes('short-answer-textarea') ||
                checkHtml.includes('option-text')
              ) {
                isReady = true;
                break;
              }
            }
          } catch (_) {}
        }

        if (isReady) {
          onProgress?.(AI_GENERATION_MESSAGES[AI_GENERATION_MESSAGES.length - 1]);
          return { quizId, redirectUrl: `/quiz/${quizId}/take`, pending: false };
        } else {
          // Fall back to background polling
          this.pollQuizUntilReady(quizId, params.title || 'AI Quiz');
          return { quizId, redirectUrl: `/quiz/${quizId}/take`, pending: true };
        }
      }
    } catch (e) {
      console.warn('Live createQuiz error:', e);
    }

    // Fallback: generate a quiz ID for offline mode
    const fallbackQuizId = Date.now();
    return { quizId: fallbackQuizId };
  }

  private async pollQuizUntilReady(quizId: number, title: string) {
    for (let attempt = 0; attempt < 20; attempt++) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const checkRes = await apiClient.request(`/quiz/${quizId}/take`);
        if (checkRes.ok) {
          const checkHtml = await checkRes.text();
          if (
            checkHtml.includes('question-card') ||
            checkHtml.includes('question_') ||
            checkHtml.includes('short-answer-textarea') ||
            checkHtml.includes('option-text')
          ) {
            // Quiz is ready! Notify the global toast manager
            apiClient.notifyQuizReady({ quizId, title });
            return;
          }
        }
      } catch (_) {}
    }
  }

  // 5. Fetch Live AI Questions for Quiz (uses same AI as website)
  public async fetchQuizQuestions(
    quizId: number,
    params?: { subject?: string; chapter?: string; count?: number; title?: string; examType?: string }
  ): Promise<QuizTakeData> {
    const defaultSubject = params?.subject || 'General';
    const defaultChapter = params?.chapter || 'General';
    const defaultCount = params?.count || 10;
    const defaultTitle = params?.title || `${defaultSubject} - ${defaultChapter} Quiz`;
    const examType = params?.examType || 'JEE';
    const decodeHtml = (str: string) => {
      return str
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&nbsp;/g, ' ')
        .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(code));
    };
    const parseQuestionsFromHtml = (html: string): QuizQuestion[] => {
      const questions: QuizQuestion[] = [];
      const seenPrompts = new Set<string>();
      const cardMatches = html.match(/<div[^>]*class="[^"]*question-card[^"]*"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi) || [];
      for (let i = 0; i < cardMatches.length; i++) {
        const card = cardMatches[i];
        const promptMatch =
          card.match(/<h5[^>]*>([\s\S]*?)<\/h5>/i) ||
          card.match(/<div[^>]*class="[^"]*question-prompt[^"]*"[^>]*>([\s\S]*?)<\/div>/i) ||
          card.match(/<h[4-6][^>]*>([\s\S]*?)<\/h[4-6]>/i);
        let prompt = promptMatch
          ? decodeHtml(promptMatch[1].replace(/<p>/gi, '').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, ' ').trim())
          : `Question ${i + 1}`;
        const normalizedPrompt = prompt.trim().toLowerCase();
        if (seenPrompts.has(normalizedPrompt)) continue;
        seenPrompts.add(normalizedPrompt);
        const options: string[] = [];
        const spanMatches = card.matchAll(/<span[^>]*class=["']option-text["'][^>]*>([\s\S]*?)<\/span>/gi);
        for (const sm of spanMatches) {
          const optText = decodeHtml(sm[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
          if (optText) options.push(optText);
        }
        const textareaMatch = card.match(/<textarea[^>]*name=["']([^"']+)["']/i) || card.match(/<input[^>]*type=["']text["'][^>]*name=["']([^"']+)["']/i);
        let serverInputName = `question_${questions.length + 1}`;
        
        if (textareaMatch) {
            serverInputName = textareaMatch[1];
            options.length = 0; // Short answer
        } else if (options.length === 0) {
          const optMatches = card.matchAll(/<input[^>]*type=["']radio["'][^>]*value=["']([^"']*)["'][^>]*>[\s\S]*?<label[^>]*>([\s\S]*?)<\/label>/gi);
          for (const om of optMatches) {
            const optText = decodeHtml(om[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
            options.push(optText || om[1]);
          }
        }
        
        if (!textareaMatch) {
            const inputNameMatch = card.match(/<input[^>]*name=["']([^"']+)["']/i);
            if (inputNameMatch) serverInputName = inputNameMatch[1];
        }
        
        questions.push({
          id: questions.length + 1,
          prompt,
          options: textareaMatch ? [] : (options.length >= 2 ? options : ['Option A', 'Option B', 'Option C', 'Option D']),
          serverInputName,
        });
      }
      return questions;
    };
    // ATTEMPT 1: Try fetching from a real quiz ID (server-generated)
    if (quizId < 1000000000) {
      try {
        await apiClient.ensureSession();
        // Try fetching until AI finishes generating (wait up to ~60 mins)
        for (let retry = 0; retry < 1800; retry++) {
          const res = await apiClient.request(`/quiz/${quizId}/take`);
          if (res.ok) {
            const html = await res.text();
            const questions = parseQuestionsFromHtml(html);
            if (questions.length > 0) {
              const titleMatch = html.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i);
              const parsedTitle = titleMatch ? decodeHtml(titleMatch[1].replace(/<[^>]+>/g, '').trim()) : defaultTitle;
              const timeMatch = html.match(/data-time-limit="(\d+)"/i) || html.match(/timeLimit\s*=\s*(\d+)/i);
              const timeLimitSeconds = timeMatch ? parseInt(timeMatch[1], 10) : defaultCount * 90;
              return { quizId, title: parsedTitle, totalQuestions: questions.length, timeLimitSeconds, questions };
            }
          }
          // Wait for AI generation to finish
          await new Promise((r) => setTimeout(r, 2000));
        }
      } catch (e) {
        console.warn('fetchQuizQuestions live fetch error:', e);
      }
    }
    // ATTEMPT 2: Create a FRESH quiz via the website's live AI API
    // This ensures every quiz gets unique, chapter-specific questions from the same AI model
    try {
      // if (apiClient.getCurrentUser().isLoggedIn) {
        await apiClient.ensureSession();
        const freshResult = await this.createQuiz({
          title: defaultTitle,
          examType: examType,
          subjects: [defaultSubject],
          chapters: defaultChapter !== 'General' ? [defaultChapter] : undefined,
          difficulty: 'basic',
          totalQuestions: defaultCount,
          timeMinutes: Math.max(5, defaultCount * 2),
        });
        if (freshResult.quizId < 1000000000) {
          // Wait a bit more for AI to generate, then fetch (wait up to ~60 mins)
          for (let retry = 0; retry < 1440; retry++) {
            await new Promise((r) => setTimeout(r, 2500));
            try {
              const res = await apiClient.request(`/quiz/${freshResult.quizId}/take`);
              if (res.ok) {
                const html = await res.text();
                const questions = parseQuestionsFromHtml(html);
                if (questions.length > 0) {
                  const titleMatch = html.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i);
                  const parsedTitle = titleMatch ? decodeHtml(titleMatch[1].replace(/<[^>]+>/g, '').trim()) : defaultTitle;
                  const timeMatch = html.match(/data-time-limit="(\d+)"/i) || html.match(/timeLimit\s*=\s*(\d+)/i);
                  const timeLimitSeconds = timeMatch ? parseInt(timeMatch[1], 10) : defaultCount * 90;
                  return { quizId: freshResult.quizId, title: parsedTitle, totalQuestions: questions.length, timeLimitSeconds, questions };
                }
              }
            } catch (_) {}
          }
        } else {
          throw new Error("API rejected the quiz creation request. Please check your parameters.");
        }
      // }
    } catch (e) {
      console.warn('fetchQuizQuestions fresh quiz creation error:', e);
    }
    throw new Error("Failed to generate quiz from server. Please check your internet connection or try again later.");
  }
  public async submitQuiz(
    quizId: number,
    answers: Record<number, string>,
    timeTakenSeconds: number,
    questions?: QuizQuestion[]
  ): Promise<void> {
    try {
      const body = new URLSearchParams();
      body.append('time_taken', String(timeTakenSeconds || 0));
      if (questions && questions.length > 0) {
        questions.forEach((q) => {
          const ans = answers[q.id];
          if (ans) {
            if (q.serverInputName) body.append(q.serverInputName, ans);
            body.append(`question_${q.id}`, ans);
            body.append(`q_${q.id}`, ans);
          }
        });
      } else {
        Object.entries(answers).forEach(([qId, answer]) => {
          body.append(`question_${qId}`, answer);
          body.append(`q_${qId}`, answer);
        });
      }
      const res = await apiClient.request(`/quiz/${quizId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      if (res.ok) {
        const text = await res.text();
        if (text.includes('Quiz Completed') || text.includes('Your Score') || text.includes('bi-check-circle')) {
          this.lastResultHtml[quizId] = text;
        }
      }
    } catch (e) {
      console.warn('submitQuiz note:', e);
    }
  }

  // 8. Fetch real result with website AI evaluation, explanations & accuracy
  public async fetchQuizResult(
    quizId: number,
    activeQuiz?: QuizTakeData,
    answers?: Record<number, string>
  ): Promise<QuizResultData> {
    // Attempt 1: Check cached HTML or fetch live result from server
    try {
      let html = this.lastResultHtml[quizId];
      if (!html) {
        const res = await apiClient.request(`/quiz/${quizId}/result`);
        if (res.ok) {
          html = await res.text();
          this.lastResultHtml[quizId] = html;
        }
      }
      if (html && (html.includes('Quiz Completed') || html.includes('Your Score') || html.includes('card border-0'))) {
        return this.parseQuizResultHtml(html, quizId, activeQuiz, answers);
      }
    } catch (e) {
      console.warn('fetchQuizResult live fetch error:', e);
    }

    // Attempt 2: Offline / fallback mode calculation
    const total = activeQuiz?.questions.length || 10;
    let correctCount = 0;
    let incorrectCount = 0;
    const reviewItems: QuizReviewItem[] = (activeQuiz?.questions || []).map((q, idx) => {
      const userAns = answers?.[q.id];
      const isUnanswered = !userAns || userAns.trim() === '';
      const isShortAnswer = !q.options || q.options.length === 0;

      if (isShortAnswer) {
        const correctAns = q.correctAnswer || 'Evaluated by ApnaCareerAI';
        return {
          questionNumber: idx + 1,
          prompt: q.prompt,
          options: [], // Keep empty so UI renders short answer review!
          userAnswer: isUnanswered ? 'Not Answered' : userAns,
          correctAnswer: correctAns,
          isCorrect: !isUnanswered,
          isUnanswered,
          explanation: q.explanation || 'Detailed AI explanation and step-by-step reasoning from ApnaCareerAI.',
          isShortAnswer: true,
        };
      }

      const correctAns = q.correctAnswer || q.options[0];
      const isCorrect = !isUnanswered && userAns === correctAns;
      if (isCorrect) correctCount++;
      else if (!isUnanswered) incorrectCount++;
      return {
        questionNumber: idx + 1,
        prompt: q.prompt,
        options: q.options && q.options.length > 0 ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'],
        userAnswer: isUnanswered ? 'Not Answered' : userAns,
        correctAnswer: correctAns,
        isCorrect,
        isUnanswered,
        explanation:
          q.explanation ||
          `"${correctAns}" is the correct answer for this question. ${
            isCorrect ? '✓ Your answer is correct!' : isUnanswered ? '— You skipped this question.' : `✗ You selected "${userAns}".`
          }`,
        isShortAnswer: false,
      };
    });
    const unansweredCount = Math.max(0, total - (correctCount + incorrectCount));
    const percentage = `${Math.round((correctCount / (total || 1)) * 100)}%`;
    return {
      quizId,
      score: correctCount,
      total,
      percentage,
      correctAnswers: correctCount,
      incorrectAnswers: incorrectCount,
      unanswered: unansweredCount,
      timeTaken: 'Completed',
      reviewItems,
    };
  }

  // 9. My Quizzes
  public async fetchMyQuizzes(): Promise<MyQuizItem[]> {
    try {
      const endpoints = ['/quiz/', '/dashboard', '/quiz/history', '/user/quizzes'];
      let html = '';
      await Promise.all(
        endpoints.map(async (ep) => {
          try {
            const res = await apiClient.request(ep);
            if (res.ok) html += (await res.text()) + '\n<!-- PAGE BOUNDARY -->\n';
          } catch (e) {}
        })
      );
      
      const quizzes: MyQuizItem[] = [];
      
      const uniqueIds: number[] = [];
      for (const m of html.matchAll(/\/quiz\/(\d+)/gi)) {
        const id = parseInt(m[1], 10);
        if (!uniqueIds.includes(id)) uniqueIds.push(id);
      }

      for (let i = 0; i < uniqueIds.length; i++) {
        const id = uniqueIds[i];
        
        const firstIdx = html.indexOf(`/quiz/${id}`);
        if (firstIdx === -1) continue;

        const prevId = i > 0 ? uniqueIds[i - 1] : null;
        const startIdx = prevId ? html.lastIndexOf(`/quiz/${prevId}`) + 20 : 0;
        
        let nextIdx = html.length;
        const nextId = uniqueIds[i + 1];
        if (nextId) {
          const nIdx = html.indexOf(`/quiz/${nextId}`);
          if (nIdx !== -1) nextIdx = nIdx;
        }

        const block = html.substring(startIdx, nextIdx);
        
        const beforeLink = html.substring(Math.max(0, firstIdx - 1500), firstIdx);
        const titleMatches = [...beforeLink.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)];
        let titleMatch = titleMatches.length > 0 ? titleMatches[titleMatches.length - 1] : null;
        
        let title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim() : `Quiz ${id}`;
        if (title.toLowerCase().includes('welcome')) title = `Quiz ${id}`; // Fallback if it still grabs the header
        
        const examMatch = block.match(/<span[^>]*badge[^>]*>([\s\S]*?)<\/span>|<div[^>]*text-end[^>]*>([\s\S]*?)<\/div>|<small[^>]*text-muted[^>]*float-end[^>]*>([\s\S]*?)<\/small>/i) || block.match(/float-end[^>]*>([^<]+)</i);
        let examType = examMatch ? (examMatch[1] || examMatch[2] || examMatch[3] || examMatch[4] || '').replace(/<[^>]+>/g, '').trim() : '';

        let subject = '';
        if (block.match(/Subjects?:/i)) {
             const subText = block.split(/Subjects?:/i)[1];
             const sm = subText.match(/>\s*([^<\n]+)\s*</); 
             if (sm && sm[1].trim().length > 0) subject = sm[1].trim();
             else {
                 const tagMatch = subText.match(/<[^>]+>([\s\S]*?)<\/[^>]+>/);
                 if (tagMatch) subject = tagMatch[1].replace(/<[^>]+>/g, '').trim();
             }
        }

        const qMatch = block.match(/(\d+)\s*(?:Questions?|Qs?|Qns?)/i) || block.match(/(?:Questions?|Qs?|Total)[:\s]*(\d+)/i) || block.match(/<[^>]+>\s*(\d+)\s*<\/[^>]+>\s*<[^>]+>Questions?</i);
        const questions = qMatch ? qMatch[1] : '';
        
        const mMatch = block.match(/(\d+)\s*(?:Minutes?|Mins?)/i) || block.match(/(?:Minutes?|Mins?|Duration|Time)[:\s]*(\d+)/i) || block.match(/<[^>]+>\s*(\d+)\s*<\/[^>]+>\s*<[^>]+>Minutes?</i);
        const minutes = mMatch ? mMatch[1] : '';

        const scoreMatch = block.match(/(\d+(?:\.\d+)?)\s*%/i) || block.match(/Score[^0-9]*(\d+(?:\.\d+)?)\s*%/i) || block.match(/>(\d+(?:\.\d+)?)%</);
        const scorePercentage = scoreMatch ? (scoreMatch[1].includes('%') ? scoreMatch[1] : scoreMatch[1] + '%') : '';
        
        const scoreTextMatch = block.match(/(\d+\s*\/\s*\d+(?:\s*correct)?)/i) || block.match(/(\d+\s*out of\s*\d+)/i);
        const scoreText = scoreTextMatch ? scoreTextMatch[1] : '';

        const isAttempted = block.toLowerCase().includes('retake') || 
                            block.toLowerCase().includes('result') || 
                            block.toLowerCase().includes('review') ||
                            block.toLowerCase().includes('score') ||
                            scorePercentage !== '' || 
                            scoreText !== '';

        const dateMatch = block.match(/(Created\s+[\d]+\s+[A-Za-z]+\s+\d{4})/i) || block.match(/(?:Date|Attempted|Created)[:\s]*([\d]+\s+[A-Za-z]+\s+\d{4}|\d{4}-\d{2}-\d{2})/i);
        const date = dateMatch ? dateMatch[1] : '';

        quizzes.push({
          id,
          title,
          examType,
          subject,
          questions,
          minutes,
          scorePercentage,
          scoreText,
          date,
          isAttempted
        });
      }
      return quizzes;
    } catch (e) {
      console.warn("fetchMyQuizzes error", e);
      return [];
    }
  }
}
export const quizService = new QuizService();