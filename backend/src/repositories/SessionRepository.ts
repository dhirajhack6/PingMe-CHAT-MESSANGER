import { ISession } from '../models/Session';
import { prisma } from '../config/db';
import { mapDocument } from '../utils/mapper';

const mapSession = (session: any) => {
  if (!session) return null;
  return mapDocument({
    ...session,
    user: session.userId
  });
};

export class SessionRepository {
  async deactivateSessionsForDevice(userId: string, deviceId: string): Promise<any> {
    return prisma.session.updateMany({
      where: { userId, deviceId, isActive: true },
      data: { isActive: false }
    });
  }

  async createSession(sessionData: any): Promise<ISession> {
    const session = await prisma.session.upsert({
      where: {
        userId_deviceId: {
          userId: sessionData.user,
          deviceId: sessionData.deviceId
        }
      },
      update: {
        deviceName: sessionData.deviceName,
        os: sessionData.os,
        browser: sessionData.browser,
        ipAddress: sessionData.ipAddress,
        refreshToken: sessionData.refreshToken,
        isActive: sessionData.isActive !== undefined ? sessionData.isActive : true,
        lastActiveAt: new Date()
      },
      create: {
        userId: sessionData.user,
        deviceId: sessionData.deviceId,
        deviceName: sessionData.deviceName,
        os: sessionData.os,
        browser: sessionData.browser,
        ipAddress: sessionData.ipAddress,
        refreshToken: sessionData.refreshToken,
        isActive: sessionData.isActive !== undefined ? sessionData.isActive : true,
      }
    });
    return mapSession(session) as ISession;
  }

  async updateRefreshToken(id: string, refreshToken: string): Promise<ISession | null> {
    const session = await prisma.session.update({
      where: { id },
      data: { refreshToken, lastActiveAt: new Date() }
    });
    return mapSession(session) as ISession | null;
  }

  async findActiveSession(id: string): Promise<ISession | null> {
    const session = await prisma.session.findFirst({
      where: { id, isActive: true }
    });
    return mapSession(session) as ISession | null;
  }

  async deactivateSession(id: string): Promise<ISession | null> {
    const session = await prisma.session.update({
      where: { id },
      data: { isActive: false }
    });
    return mapSession(session) as ISession | null;
  }

  async findSessionsByUser(userId: string): Promise<ISession[]> {
    const sessions = await prisma.session.findMany({
      where: { userId },
      orderBy: { lastActiveAt: 'desc' }
    });
    return sessions.map(mapSession) as ISession[];
  }

  async deactivateOtherSessions(userId: string, currentSessionId: string): Promise<any> {
    return prisma.session.updateMany({
      where: {
        userId,
        id: { not: currentSessionId }
      },
      data: { isActive: false }
    });
  }

  async deleteMany(filter: any): Promise<any> {
    const where: any = {};
    if (filter.deviceId) {
      where.deviceId = filter.deviceId;
    }
    return prisma.session.deleteMany({ where });
  }
}
