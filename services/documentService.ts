// Document Analysis Service connecting to https://www.apnacareerai.in
import { apiClient, BASE_URL } from './apiClient';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

export interface UnifiedDocumentAnalysisResult {
  id: number;
  documentTitle: string;
  date: string;
  docType: 'pdf' | 'resume' | 'notes';
  extractedText: string;
  wordCount: number;
  aiAnalysis: string;
}

export interface AnalyzedDocHistoryItem {
  id: number;
  title: string;
  docType: 'pdf' | 'resume' | 'notes';
  date: string;
  preview: string;
}

class DocumentService {
  private history: AnalyzedDocHistoryItem[] = [
    {
      id: 3,
      title: 'SBI_Life_Insurance_Policy.pdf',
      docType: 'pdf',
      date: '01 Sep 2026',
      preview: 'Policy guidelines and term details',
    },
    {
      id: 2,
      title: 'Software_Engineer_Resume.pdf',
      docType: 'pdf',
      date: '01 Sep 2026',
      preview: 'Applicant Profile Summary and ATS Review',
    },
    {
      id: 1,
      title: 'GSTR_2026_Application.pdf',
      docType: 'pdf',
      date: '01 Sep 2026',
      preview: 'Karnataka Teachers Recruitment Analysis',
    },
  ];

  // Extract text locally from basic files as a robust fallback
  private async extractTextFromUri(fileUri: string): Promise<string> {
    try {
      const info = await FileSystem.getInfoAsync(fileUri);
      if (!info.exists) return '';
      // Only extract first 50KB to prevent memory issues
      const content = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.UTF8,
        length: 50000,
      });
      return content.replace(/[^\x20-\x7E\n\r]/g, '').trim(); // Remove binary garbage
    } catch (e) {
      return '';
    }
  }

  // 1. Analyze attached document using live ApnaCareerAI backend models (/pdf/analyze)
  public async analyzeDocument(
    fileName: string,
    fileUri: string,
    mimeType?: string
  ): Promise<UnifiedDocumentAnalysisResult> {
    const formattedDate = new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());

    const cleanTitle = fileName.trim() || 'Attached Document';

    try {
      let extractedText = '';
      let aiAnalysis = '';

      // Step 1: Use FormData to upload the document with apiClient (preserves session cookies)
      // The live website API for this is /uploads/upload
      try {
        const formData = new FormData();
        formData.append('file', {
          uri: Platform.OS === 'android' ? fileUri : fileUri.replace('file://', ''),
          name: fileName,
          type: mimeType || 'application/pdf',
        } as any);
        formData.append('question', 'Analyze and summarize this document completely.'); // Optional prompt

        const res = await apiClient.request('/uploads/upload', {
          method: 'POST',
          body: formData,
        });

        if (res.ok || res.status === 200) {
          const html = await res.text();
          
          // Parse Extracted Content
          const extractMatch = html.match(/<!-- Extracted Content -->[\s\S]*?<pre[^>]*>([\s\S]*?)<\/pre>/i);
          if (extractMatch && extractMatch[1]) {
            extractedText = extractMatch[1].trim();
          }

          // Parse AI Analysis
          const analysisMatch = html.match(/<!-- AI Analysis -->[\s\S]*?<div class="card-body[^>]*>\s*<div[^>]*>([\s\S]*?)<\/div>/i);
          if (analysisMatch && analysisMatch[1]) {
            // Replace HTML entities for &amp;, &lt;, &gt;
            aiAnalysis = analysisMatch[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
          }
        }
      } catch (networkError) {
        console.warn('Live document upload network error:', networkError);
      }

      // Step 2: Fallback to local extraction if server extraction failed completely
      if (!extractedText) {
        extractedText = await this.extractTextFromUri(fileUri);
        if (!extractedText) {
          extractedText = `(Could not extract text from ${fileName})`;
        }
      }

      if (!aiAnalysis) {
        throw new Error('AI Analysis could not be generated. Please check your document format or network connection.');
      }

      const wordCount = extractedText.split(/\s+/).filter(Boolean).length;
      
      const newAnalysis: UnifiedDocumentAnalysisResult = {
        id: Date.now(),
        documentTitle: cleanTitle,
        date: formattedDate,
        docType: 'pdf',
        extractedText,
        wordCount,
        aiAnalysis,
      };

      // Prepend to history so the most recent is first
      this.history.unshift({
        id: newAnalysis.id,
        title: newAnalysis.documentTitle,
        docType: newAnalysis.docType,
        date: newAnalysis.date,
        preview: aiAnalysis.substring(0, 50).replace(/\n/g, ' ') + '...',
      });

      return newAnalysis;
    } catch (e: any) {
      console.warn('Document processing error:', e);
      throw new Error('Failed to analyze document with AI. Please check your internet connection and try again.');
    }
  }

  // Past Analyzed Documents History
  public async fetchHistory(): Promise<AnalyzedDocHistoryItem[]> {
    return this.history;
  }
}

export const documentService = new DocumentService();
