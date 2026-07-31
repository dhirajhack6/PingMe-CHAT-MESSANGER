import { IUser } from './User';

export interface IAuditLog {
  id: string;
  _id: string;
  user?: string | IUser;
  targetUser?: string | IUser;
  targetMessage?: string;
  targetChat?: string;
  action: 'ban_user' | 'unban_user' | 'suspend_user' | 'report_message' | 'delete_message' | 'suspicious_login' | 'failed_2fa' | 'admin_action';
  reason?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}
