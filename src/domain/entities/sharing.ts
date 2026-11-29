import type { Task } from './task';

export interface SharedAccess { server: string; shareId: string; token: string }
export type ShareRole = 'owner' | 'editor' | 'viewer';
export interface SharedMember { id: string; name: string; role: ShareRole; email?: string; revoked?: boolean }
export interface SharedComment { id: string; taskId?: string; text: string; actorId: string; actorName: string; at: string }
export interface SharedHistory { id: string; taskId?: string; actorId: string; actorName: string; at: string; action: string; details: Record<string, unknown> }
export interface SharedList {
  notifications?: { id: string; memberId: string; taskId: string; text: string; at: string }[];
  id: string; title: string; revision: number; tasks: Task[]; members: SharedMember[];
  currentMember: SharedMember; comments: SharedComment[]; history: SharedHistory[];
}
export interface ShareSummary { id: string; title: string; revision: number }
