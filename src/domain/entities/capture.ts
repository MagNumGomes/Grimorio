export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  sha256: string;
  kind: 'document' | 'image' | 'audio';
  createdAt: string;
  durationSeconds?: number;
}
export interface CaptureProposal {
  original: string; title: string; dueDate?: string; dueTime?: string;
  subtasks: string[]; explanation: string; warnings: string[];
}
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_TASK_ATTACHMENTS = 20;
export const ATTACHMENT_TYPES: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'], 'image/png': ['png'], 'image/webp': ['webp'], 'image/gif': ['gif'], 'image/heic': ['heic'],
  'application/pdf': ['pdf'], 'text/csv': ['csv'], 'application/vnd.ms-excel': ['xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'], 'application/vnd.oasis.opendocument.spreadsheet': ['ods'],
  'audio/mp4': ['m4a', 'mp4'], 'audio/mpeg': ['mp3'], 'audio/wav': ['wav'], 'audio/webm': ['webm'], 'audio/ogg': ['ogg'], 'audio/aac': ['aac'],
};
