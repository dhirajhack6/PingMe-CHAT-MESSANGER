import { IUser } from './User';

export interface ISession {
  id: string;
  _id: string;
  user: string | IUser;
  deviceId: string;
  deviceName: string;
  os: string;
  browser: string;
  ipAddress: string;
  lastActiveAt: Date;
  refreshToken: string;
  pushSubscription?: {
    endpoint: string;
    keys: {
      p256dh: string;
      auth: string;
    };
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
