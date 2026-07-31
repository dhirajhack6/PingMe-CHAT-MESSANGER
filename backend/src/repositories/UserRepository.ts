import { IUser } from '../models/User';
import { prisma } from '../config/db';
import { mapDocument } from '../utils/mapper';

export class UserRepository {
  async findById(id: string): Promise<IUser | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        blockedUsers: true,
      }
    });
    return mapDocument(user) as IUser | null;
  }

  async findByEmail(email: string): Promise<IUser | null> {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        blockedUsers: true,
      }
    });
    return mapDocument(user) as IUser | null;
  }

  async findByUsername(username: string): Promise<IUser | null> {
    const user = await prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      include: {
        blockedUsers: true,
      }
    });
    return mapDocument(user) as IUser | null;
  }

  async findByVerificationToken(token: string): Promise<IUser | null> {
    const user = await prisma.user.findFirst({
      where: { verificationToken: token },
      include: {
        blockedUsers: true,
      }
    });
    return mapDocument(user) as IUser | null;
  }

  async create(userData: Partial<IUser>): Promise<IUser> {
    const user = await prisma.user.create({
      data: {
        email: userData.email!.toLowerCase(),
        username: userData.username!.toLowerCase(),
        displayName: userData.displayName!,
        password: userData.password,
        avatar: userData.avatar || '',
        coverImage: userData.coverImage || '',
        bio: userData.bio || '',
        website: userData.website || '',
        location: userData.location || '',
        socialLinks: userData.socialLinks || { twitter: '', github: '', website: '' },
        customStatus: userData.customStatus || '',
        onlineStatus: userData.onlineStatus || 'offline',
        lastSeen: userData.lastSeen || new Date(),
        themeColor: userData.themeColor || '#8b5cf6',
        pronouns: userData.pronouns || '',
        verifiedBadge: userData.verifiedBadge || false,
        isVerified: userData.isVerified || false,
        verificationToken: userData.verificationToken,
        twoFactorSecret: userData.twoFactorSecret,
        isTwoFactorEnabled: userData.isTwoFactorEnabled || false,
        biometricPublicKeys: userData.biometricPublicKeys || [],
        resetPasswordToken: userData.resetPasswordToken,
        resetPasswordExpires: userData.resetPasswordExpires,
        privacySettings: userData.privacySettings || {
          whoCanSeeLastSeen: 'everyone',
          whoCanSeeProfilePhoto: 'everyone',
          whoCanSeeStatus: 'everyone',
          whoCanAddMeToGroups: 'everyone'
        },
      }
    });
    return mapDocument(user) as IUser;
  }

  async update(id: string, updateData: any): Promise<IUser | null> {
    const data: any = {};
    const simpleFields = [
      'email', 'username', 'displayName', 'password', 'avatar', 'coverImage',
      'bio', 'website', 'location', 'socialLinks', 'customStatus', 'onlineStatus',
      'lastSeen', 'themeColor', 'pronouns', 'verifiedBadge', 'isVerified',
      'verificationToken', 'twoFactorSecret', 'isTwoFactorEnabled', 'biometricPublicKeys',
      'resetPasswordToken', 'resetPasswordExpires', 'privacySettings'
    ];

    for (const key of simpleFields) {
      if (updateData[key] !== undefined) {
        data[key] = updateData[key];
      }
    }

    if (updateData.$set) {
      Object.assign(data, updateData.$set);
    }

    for (const key in updateData) {
      if (key.includes('.')) {
        const parts = key.split('.');
        const parentKey = parts[0];
        if (parentKey === 'privacySettings') {
          const currentUser = await prisma.user.findUnique({ where: { id } });
          if (currentUser) {
            const currentPrivacy = (currentUser.privacySettings as any) || {};
            currentPrivacy[parts[1]] = updateData[key];
            data.privacySettings = currentPrivacy;
          }
        }
      }
    }

    let blockedUsersAction: any = undefined;
    if (updateData.blockedUsers) {
      blockedUsersAction = {
        set: updateData.blockedUsers.map((uid: string) => ({ id: uid }))
      };
    } else if (updateData.$addToSet && updateData.$addToSet.blockedUsers) {
      blockedUsersAction = {
        connect: { id: updateData.$addToSet.blockedUsers }
      };
    } else if (updateData.$pull && updateData.$pull.blockedUsers) {
      blockedUsersAction = {
        disconnect: { id: updateData.$pull.blockedUsers }
      };
    }

    if (blockedUsersAction) {
      data.blockedUsers = blockedUsersAction;
    }

    if (data.email) data.email = data.email.toLowerCase();
    if (data.username) data.username = data.username.toLowerCase();

    if (updateData.$unset) {
      for (const k in updateData.$unset) {
        data[k] = null;
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      include: {
        blockedUsers: true,
      }
    });

    return mapDocument(updated) as IUser | null;
  }

  async updateStatus(id: string, status: IUser['onlineStatus']): Promise<IUser | null> {
    const updated = await prisma.user.update({
      where: { id },
      data: {
        onlineStatus: status,
        lastSeen: new Date()
      },
      include: {
        blockedUsers: true,
      }
    });
    return mapDocument(updated) as IUser | null;
  }

  async find(filter: any): Promise<IUser[]> {
    const where: any = {};
    if (filter._id && filter._id.$ne) {
      where.id = { not: filter._id.$ne };
    } else if (filter._id) {
      where.id = filter._id;
    }
    if (filter.id) {
      where.id = filter.id;
    }

    if (filter.$or) {
      where.OR = filter.$or.map((o: any) => {
        const cond: any = {};
        for (const k in o) {
          if (o[k].$regex) {
            cond[k] = { contains: o[k].$regex, mode: 'insensitive' };
          } else {
            cond[k] = o[k];
          }
        }
        return cond;
      });
    }

    const users = await prisma.user.findMany({
      where,
      include: {
        blockedUsers: true,
      }
    });
    return mapDocument(users) as IUser[];
  }
}
