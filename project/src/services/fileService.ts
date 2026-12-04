import type { ReportCategory } from '@/types';

export const MAX_FILE_SIZE_MB = 10;

export const ACCEPTED_TYPES = ['application/pdf', 'image/png', 'image/jpg', 'image/jpeg'];

export const ACCEPTED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];

export const CATEGORIES: ReportCategory[] = [
  'Blood Test',
  'Urine Test',
  'MRI Scan',
  'CT Scan',
  'X-Ray',
  'Ultrasound',
  'General Report',
];

export function validateFile(file: File): string | null {
  const ext = '.' + file.name.split('.').pop()?.toLowerCase();
  if (!ACCEPTED_EXTENSIONS.includes(ext)) {
    return `"${file.name}" is not supported. Please upload a PDF, PNG, JPG or JPEG file.`;
  }
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    return `"${file.name}" is larger than ${MAX_FILE_SIZE_MB} MB. Please upload a smaller file.`;
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getFileKind(name: string): 'pdf' | 'image' {
  return name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image';
}

export function formatDateTime(date: Date): string {
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function makeId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
