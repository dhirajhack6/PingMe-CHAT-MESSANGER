import { IUser } from './User';

export interface IReaction {
  emoji: string;
  users: string[];
}

export interface IPollOption {
  text: string;
  votes: string[];
}

export interface IPoll {
  question: string;
  options: IPollOption[];
  multipleAnswers: boolean;
}

export interface ILocation {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface IFileAttachment {
  url: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface IReadReceipt {
  user: string | IUser;
  status: 'sent' | 'delivered' | 'read';
  updatedAt: Date;
}

export interface IEditLog {
  content: string;
  editedAt: Date;
}

export interface IMessage {
  id: string;
  _id: string;
  chat: string;
  sender: string | IUser;
  content: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'voice' | 'file' | 'poll' | 'location' | 'call';
  attachments: IFileAttachment[];
  poll?: IPoll;
  location?: ILocation;
  reactions: IReaction[];
  replyTo?: string | IMessage;
  forwarded: boolean;
  edited: boolean;
  editHistory: IEditLog[];
  readReceipts: IReadReceipt[];
  isE2EE: boolean;
  encryptionKeyFingerprint?: string;
  deletedForEveryone: boolean;
  deletedForUsers: string[];
  disappearingAfter?: number; // In seconds, 0 = disabled
  selfDestructAt?: Date; // calculated timestamp
  createdAt: Date;
  updatedAt: Date;
}
