export interface IUser {
  id: string;
  _id: string;
  email: string;
  username: string;
  displayName: string;
  password?: string;
  avatar?: string;
  coverImage?: string;
  bio?: string;
  website?: string;
  location?: string;
  socialLinks?: {
    twitter?: string;
    github?: string;
    website?: string;
  };
  customStatus?: string;
  onlineStatus: 'online' | 'offline' | 'idle' | 'away' | 'busy' | 'invisible';
  lastSeen: Date;
  themeColor?: string;
  pronouns?: string;
  verifiedBadge: boolean;
  isVerified: boolean;
  verificationToken?: string;
  twoFactorSecret?: string;
  isTwoFactorEnabled: boolean;
  biometricPublicKeys?: Array<{ credentialId: string; publicKey: string }>;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  privacySettings: {
    whoCanSeeLastSeen: 'everyone' | 'contacts' | 'nobody';
    whoCanSeeProfilePhoto: 'everyone' | 'contacts' | 'nobody';
    whoCanSeeStatus: 'everyone' | 'contacts' | 'nobody';
    whoCanAddMeToGroups: 'everyone' | 'contacts';
  };
  blockedUsers: string[] | IUser[];
  createdAt: Date;
  updatedAt: Date;
}
