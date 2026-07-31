import { IUser } from './User';

export interface ICallParticipant {
  user: string | IUser;
  joinedAt?: Date;
  leftAt?: Date;
  status: 'ringing' | 'connected' | 'missed' | 'disconnected';
}

export interface ICall {
  id: string;
  _id: string;
  chat?: string;
  host: string | IUser;
  participants: ICallParticipant[];
  type: 'voice' | 'video';
  status: 'ringing' | 'ongoing' | 'ended' | 'missed';
  startedAt: Date;
  endedAt?: Date;
  recordingUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}
