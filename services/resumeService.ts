import { Platform } from 'react-native';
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
  savedToDownloads: boolean;
  error?: string;
}

class ResumeService {
  /**
   * Generates an ATS resume using live ApnaCareerAI backend models (/resume/builder)
   * and saves the generated document (.docx) directly into the phone's Downloads folder.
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
      redirect: 'manual', // Prevent auto-follow to preserve manual Cookie header
    });

    let resumeId = 0;
    
    // Check if it's a redirect
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location') || '';
      const match = location.match(/\/resume\/preview\/(\d+)/);
      if (match) {
        resumeId = parseInt(match[1], 10);
      }
    } else {
      // If it returned 200 OK, parse the HTML
      const html = await res.text();
      const dlMatch = html.match(/\/resume\/download\/(\d+)/) || html.match(/\/resume\/preview\/(\d+)/);
      if (dlMatch) {
        resumeId = parseInt(dlMatch[1], 10);
      } else {
        // Check for validation errors
        const errMatch = html.match(/alert-danger[^>]*>([^<]+)/i);
        if (errMatch) {
          throw new Error(errMatch[1].trim());
        } else if (html.includes('/auth/login')) {
          throw new Error('Authentication lost. Please log in again.');
        } else {
           throw new Error('AI model could not process resume. Please ensure required fields (Name, Email, Phone) are filled.');
        }
      }
    }

    if (!resumeId) {
       throw new Error('AI model could not process resume. Please ensure required fields (Name, Email, Phone) are filled.');
    }

    // 4. Download document from /resume/download/<resumeId> to local app cache
    const downloadUrl = `${BASE_URL}/resume/download/${resumeId}`;
    const safeName = data.fullName.replace(/[^a-zA-Z0-9]/g, '_') || 'My_Resume';
    const fileNameWithoutExt = `${safeName}_ATS_Resume`;
    const fileName = `${fileNameWithoutExt}.docx`;
    const localFileUri = `${FileSystem.documentDirectory}${fileName}`;

    const sessionCookie = apiClient.getSessionCookie() || '';
    const downloadRes = await FileSystem.downloadAsync(downloadUrl, localFileUri, {
      headers: sessionCookie ? { Cookie: sessionCookie } : {},
    });

    if (downloadRes.status !== 200) {
      throw new Error(`Server returned HTTP ${downloadRes.status} when downloading resume.`);
    }

    // 5. Direct Download to Phone's Storage / Downloads folder
    let savedToDownloads = false;

    if (Platform.OS === 'android') {
      try {
        // Point to Android Downloads folder
        const downloadsFolderUri = FileSystem.StorageAccessFramework.getUriForDirectoryInRoot('Download');
        const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync(downloadsFolderUri);

        if (permissions.granted) {
          // Read downloaded binary as base64
          const base64Data = await FileSystem.readAsStringAsync(downloadRes.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });

          // Create file directly in the user's selected Downloads directory
          const createdSafUri = await FileSystem.StorageAccessFramework.createFileAsync(
            permissions.directoryUri,
            fileNameWithoutExt,
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          );

          // Write document to phone storage
          await FileSystem.StorageAccessFramework.writeAsStringAsync(createdSafUri, base64Data, {
            encoding: FileSystem.EncodingType.Base64,
          });

          savedToDownloads = true;
        }
      } catch (safErr) {
        console.warn('StorageAccessFramework direct save failed, kept in local documents:', safErr);
      }
    }

    return {
      success: true,
      resumeId,
      fileName,
      fileUri: downloadRes.uri,
      savedToDownloads,
    };
  }

  /**
   * Optional helper if user explicitly taps to share or send the downloaded resume
   */
  public async shareResume(fileUri: string): Promise<void> {
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        dialogTitle: 'Share Resume',
        UTI: 'com.microsoft.word.doc',
      });
    }
  }
}

export const resumeService = new ResumeService();
