export type ReportCategory =
  | 'Blood Test'
  | 'Urine Test'
  | 'MRI Scan'
  | 'CT Scan'
  | 'X-Ray'
  | 'Ultrasound'
  | 'General Report';

export type AnalysisStatus = 'pending' | 'analysing' | 'analysed';

export interface UploadedReport {
  id: string;
  name: string;
  size: number;
  type: string;
  category: ReportCategory;
  uploadedAt: Date;
  status: AnalysisStatus;
  previewUrl?: string;
  analysis?: ReportAnalysis;
}

export interface Finding {
  name: string;
  value: string;
  range: string;
  status: 'normal' | 'high' | 'low' | 'attention';
}

export interface ReportAnalysis {
  reportType: string;
  summary: string;
  findings: Finding[];
  normalResults: string[];
  toDiscuss: string[];
  terminology: { term: string; meaning: string }[];
  nextSteps: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  time: Date;
  structured?: StructuredAIResponse;
}

export interface StructuredAIResponse {
  summary: string;
  findings: { label: string; value: string; badge?: string; badgeTone?: 'good' | 'warn' | 'bad' }[];
  normalResults: string[];
  toDiscuss: string[];
  terminology: { term: string; meaning: string }[];
  nextSteps: string[];
}

export interface Conversation {
  id: string;
  title: string;
  lastMessage: string;
  updatedAt: Date;
  reportId?: string;
  messages: ChatMessage[];
}
