import { IUser } from './User';

export interface IParticipant {
  user: string | IUser;
  role: 'owner' | 'admin' | 'moderator' | 'member';
  joinedAt: Date;
}

export interface IChat {
  id: string;
  _id: string;
  type: 'dm' | 'group' | 'channel' | 'broadcast' | 'community_channel';
  name?: string;
  avatar?: string;
  description?: string;
  communityId?: string; // For Discord-like servers
  communityName?: string;
  participants: IParticipant[];
  pinnedMessages: string[];
  archivedBy: string[];
  mutedBy: string[];
  inviteCode?: string;
  slowMode: number; // in seconds, 0 = disabled
  approvalSystem: boolean;
  joinRequests: string[];
  createdAt: Date;
  updatedAt: Date;
}
