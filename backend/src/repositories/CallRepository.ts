import { ICall } from '../models/Call';
import { prisma } from '../config/db';
import { mapDocument } from '../utils/mapper';

const mapCall = (call: any) => {
  if (!call) return null;
  return mapDocument({
    ...call,
    host: call.host ? mapDocument(call.host) : call.hostId
  });
};

export class CallRepository {
  async createCall(callData: any): Promise<ICall> {
    const call = await prisma.call.create({
      data: {
        chatId: callData.chat,
        hostId: callData.host,
        participants: callData.participants || [],
        type: callData.type || 'voice',
        status: callData.status || 'ringing',
        startedAt: callData.startedAt || new Date(),
      }
    });
    return mapCall(call) as ICall;
  }

  async findById(id: string): Promise<ICall | null> {
    const call = await prisma.call.findUnique({
      where: { id }
    });
    return mapCall(call) as ICall | null;
  }

  async updateCall(id: string, updateData: any): Promise<ICall | null> {
    const data: any = {};
    if (updateData.status) {
      data.status = updateData.status;
      if (updateData.status === 'ended') {
        data.endedAt = new Date();
      }
    }
    if (updateData.participants) {
      data.participants = updateData.participants;
    }
    const updated = await prisma.call.update({
      where: { id },
      data
    });
    return mapCall(updated) as ICall | null;
  }

  async getCallHistory(userId: string): Promise<ICall[]> {
    const calls = await prisma.call.findMany({
      include: {
        host: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true
          }
        }
      },
      orderBy: {
        startedAt: 'desc'
      }
    });

    const filtered = calls.filter((c: any) => {
      if (c.hostId === userId) return true;
      const parts = (c.participants as any[]) || [];
      return parts.some(p => {
        const pUserId = typeof p.user === 'string' ? p.user : p.user?.id || p.user?._id;
        return pUserId === userId;
      });
    });

    const allUserIds = new Set<string>();
    filtered.forEach((c: any) => {
      const parts = (c.participants as any[]) || [];
      parts.forEach(p => {
        const pUserId = typeof p.user === 'string' ? p.user : p.user?.id || p.user?._id;
        if (pUserId) allUserIds.add(pUserId);
      });
    });

    const users = await prisma.user.findMany({
      where: {
        id: { in: Array.from(allUserIds) }
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatar: true
      }
    });

    const userMap = new Map(users.map(u => [u.id, u]));

    const populated = filtered.map((c: any) => {
      const parts = (c.participants as any[]) || [];
      const populatedParticipants = parts.map(p => {
        const userIdStr = typeof p.user === 'string' ? p.user : p.user?.id || p.user?._id;
        const userObj = userMap.get(userIdStr) || p.user;
        return {
          ...p,
          user: mapDocument(userObj)
        };
      });
      return {
        ...c,
        participants: populatedParticipants
      };
    });

    return populated.map(mapCall) as ICall[];
  }
}
