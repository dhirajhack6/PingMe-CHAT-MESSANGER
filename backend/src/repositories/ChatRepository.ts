import { IChat } from '../models/Chat';
import { prisma } from '../config/db';
import { mapDocument } from '../utils/mapper';

const mapChat = (chat: any) => {
  if (!chat) return null;
  const mappedParticipants = chat.participants.map((p: any) => ({
    user: mapDocument(p.user),
    role: p.role,
    joinedAt: p.joinedAt,
  }));
  return mapDocument({
    ...chat,
    participants: mappedParticipants,
  });
};

export class ChatRepository {
  async findById(id: string): Promise<IChat | null> {
    const chat = await prisma.chat.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatar: true,
                onlineStatus: true,
                lastSeen: true,
              }
            }
          }
        }
      }
    });
    return mapChat(chat) as IChat | null;
  }

  async findChatsByUser(userId: string): Promise<IChat[]> {
    const chats = await prisma.chat.findMany({
      where: {
        participants: {
          some: { userId }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatar: true,
                onlineStatus: true,
                lastSeen: true,
                customStatus: true,
                pronouns: true,
                verifiedBadge: true,
              }
            }
          }
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });
    return chats.map(mapChat) as IChat[];
  }

  async findDM(userA: string, userB: string): Promise<IChat | null> {
    const chats = await prisma.chat.findFirst({
      where: {
        type: 'dm',
        AND: [
          { participants: { some: { userId: userA } } },
          { participants: { some: { userId: userB } } }
        ]
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatar: true,
                onlineStatus: true,
                lastSeen: true,
              }
            }
          }
        }
      }
    });
    return mapChat(chats) as IChat | null;
  }

  async createChat(chatData: Partial<IChat>): Promise<IChat> {
    const participantsData = chatData.participants?.map((p: any) => ({
      userId: typeof p.user === 'string' ? p.user : p.user.id || p.user._id,
      role: p.role || 'member',
      joinedAt: p.joinedAt || new Date(),
    })) || [];

    const chat = await prisma.chat.create({
      data: {
        type: chatData.type!,
        name: chatData.name || '',
        avatar: chatData.avatar || '',
        description: chatData.description || '',
        communityId: chatData.communityId,
        communityName: chatData.communityName || '',
        inviteCode: chatData.inviteCode,
        slowMode: chatData.slowMode || 0,
        approvalSystem: chatData.approvalSystem || false,
        participants: {
          create: participantsData
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatar: true,
                onlineStatus: true,
                lastSeen: true,
              }
            }
          }
        }
      }
    });
    return mapChat(chat) as IChat;
  }

  async addParticipant(chatId: string, userId: string, role: 'member' | 'moderator' | 'admin' = 'member'): Promise<IChat | null> {
    await prisma.participant.upsert({
      where: {
        chatId_userId: { chatId, userId }
      },
      create: {
        chatId,
        userId,
        role,
        joinedAt: new Date()
      },
      update: {
        role
      }
    });
    return this.findById(chatId);
  }

  async removeParticipant(chatId: string, userId: string): Promise<IChat | null> {
    await prisma.participant.deleteMany({
      where: {
        chatId,
        userId
      }
    });
    return this.findById(chatId);
  }

  async findByInviteCode(inviteCode: string): Promise<IChat | null> {
    const chat = await prisma.chat.findUnique({
      where: { inviteCode },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatar: true,
                onlineStatus: true,
                lastSeen: true,
              }
            }
          }
        }
      }
    });
    return mapChat(chat) as IChat | null;
  }
}
