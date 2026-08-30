import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { apiClient, BASE_URL } from './apiClient';

export interface ResumeData {
  fullName: string;
  email: string;
  phone: string;
  address?: string;
  education: string;
  experience: string;
  skills: string;
  certifications?: string;
  projects?: string;
  targetJob?: string;
  targetExam?: string;
  summary?: string;
  templateId?: string; // '1' | '2' | '3' | '4' | '5'
  colorScheme?: string; // 'blue' | 'green' | 'purple' | 'slate'
}

export interface GeneratedResumeResult {
  success: boolean;
  resumeId: number;
  fileName: string;
  fileUri: string;
  error?: string;
}

class ResumeService {
  /**
   * Generates an ATS resume using live ApnaCareerAI backend models (/resume/builder)
   * and saves the generated document (.docx) directly into phone storage.
   */
  public async generateAndSaveResume(data: ResumeData): Promise<GeneratedResumeResult> {
    await apiClient.ensureSession();

    const body = new URLSearchParams();
    body.append('full_name', data.fullName.trim());
    body.append('email', data.email.trim());
    body.append('phone', data.phone.trim());
    body.append('address', (data.address || 'Bengaluru, India').trim());
    body.append('education', (data.education || 'B.Tech in Computer Science & Engineering').trim());
    body.append('experience', (data.experience || 'Software Developer').trim());
    body.append('skills', (data.skills || 'React Native, TypeScript, Node.js, Python').trim());
    body.append('certifications', (data.certifications || 'Certified Cloud Practitioner').trim());
    body.append('projects', (data.projects || 'ApnaCareerAI Mobile App Platform').trim());
    body.append('target_job', (data.targetJob || 'Software Engineer').trim());
    body.append('target_exam', data.targetExam || 'JEE');
    body.append('summary', (data.summary || '').trim());
    body.append('template_id', data.templateId || '1');
    body.append('color_scheme', data.colorScheme || 'blue');

    const res = await apiClient.request('/resume/builder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const html = await res.text();
    let resumeId = 0;

    // 1. Check res.url (when fetch follows redirect to /resume/preview/<id>)
    const urlMatch = (res.url || '').match(/\/resume\/preview\/(\d+)/);
    if (urlMatch) {
      resumeId = parseInt(urlMatch[1], 10);
    }

    // 2. Check HTML content for download or preview link
    if (!resumeId) {
      const dlMatch = html.match(/\/resume\/download\/(\d+)/) || html.match(/\/resume\/preview\/(\d+)/);
      if (dlMatch) {
        resumeId = parseInt(dlMatch[1], 10);
      }
    }

    // 3. Check for validation errors if no resumeId
    if (!resumeId) {
      const errMatch = html.match(/alert-danger[^>]*>([^<]+)/i);
      const errMsg = errMatch
        ? errMatch[1].trim()
        : 'AI model could not process resume. Please ensure required fields (Name, Email, Phone) are filled.';
      throw new Error(errMsg);
    }

    // 4. Download document from /resume/download/<resumeId>
    const downloadUrl = `${BASE_URL}/resume/download/${resumeId}`;
    const safeName = data.fullName.replace(/[^a-zA-Z0-9]/g, '_') || 'My_Resume';
    const fileName = `${safeName}_ATS_Resume.docx`;
    const fileUri = `${FileSystem.documentDirectory}${fileName}`;

    const sessionCookie = apiClient.getSessionCookie() || '';
    const downloadRes = await FileSystem.downloadAsync(downloadUrl, fileUri, {
      headers: sessionCookie ? { Cookie: sessionCookie } : {},
    });

    if (downloadRes.status !== 200) {
      throw new Error(`Server returned HTTP ${downloadRes.status} when downloading resume.`);
    }

    // 5. Open native phone save / share prompt so user can save in Files / Downloads
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(downloadRes.uri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        dialogTitle: 'Save / Export ATS Resume to Phone',
        UTI: 'com.microsoft.word.doc',
      });
    }

    return {
      success: true,
      resumeId,
      fileName,
      fileUri: downloadRes.uri,
    };
  }
}

export const resumeService = new ResumeService();
