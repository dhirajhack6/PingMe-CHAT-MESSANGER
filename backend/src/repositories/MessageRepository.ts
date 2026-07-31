import { IMessage } from '../models/Message';
import { prisma } from '../config/db';
import { Prisma } from '@prisma/client';
import { mapDocument } from '../utils/mapper';

const mapMessage = (msg: any): any => {
  if (!msg) return null;
  const mapped = {
    ...msg,
    chat: msg.chatId,
    sender: msg.sender ? mapDocument(msg.sender) : msg.senderId,
    replyTo: msg.replyTo ? mapMessage(msg.replyTo) : (msg.replyToId || undefined),
  };
  return mapDocument(mapped);
};

export class MessageRepository {
  async create(messageData: Partial<IMessage>): Promise<IMessage> {
    const senderId = (typeof messageData.sender === 'string'
      ? messageData.sender
      : messageData.sender?.id || messageData.sender?._id) as string;

    const replyToId = (typeof messageData.replyTo === 'string'
      ? messageData.replyTo
      : messageData.replyTo?.id || messageData.replyTo?._id) as string | undefined;

    const msg = await prisma.message.create({
      data: {
        chatId: messageData.chat as string,
        senderId,
        content: messageData.content || '',
        type: messageData.type || 'text',
        attachments: (messageData.attachments as any) || [],
        poll: (messageData.poll as any) || undefined,
        location: (messageData.location as any) || undefined,
        reactions: (messageData.reactions as any) || [],
        replyToId: replyToId || undefined,
        forwarded: messageData.forwarded || false,
        edited: messageData.edited || false,
        editHistory: (messageData.editHistory as any) || [],
        readReceipts: (messageData.readReceipts as any) || [],
        isE2EE: messageData.isE2EE || false,
        encryptionKeyFingerprint: messageData.encryptionKeyFingerprint || null,
        deletedForEveryone: messageData.deletedForEveryone || false,
        deletedForUsers: (messageData.deletedForUsers as any) || [],
        disappearingAfter: messageData.disappearingAfter || 0,
        selfDestructAt: messageData.selfDestructAt || null,
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            verifiedBadge: true
          }
        }
      }
    });
    return mapMessage(msg) as IMessage;
  }

  async findById(id: string): Promise<IMessage | null> {
    const msg = await prisma.message.findUnique({
      where: { id },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            verifiedBadge: true
          }
        },
        replyTo: {
          include: {
            sender: {
              select: {
                id: true,
                username: true,
                displayName: true
              }
            }
          }
        }
      }
    });
    return mapMessage(msg) as IMessage | null;
  }

  async getChatMessages(chatId: string, limit: number = 50, beforeDate?: Date): Promise<IMessage[]> {
    const where: any = { chatId };
    if (beforeDate) {
      where.createdAt = { lt: beforeDate };
    }
    const messages = await prisma.message.findMany({
      where,
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            verifiedBadge: true
          }
        },
        replyTo: {
          include: {
            sender: {
              select: {
                id: true,
                username: true,
                displayName: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
    return messages.map(mapMessage) as IMessage[];
  }

  async updateReadReceipt(messageId: string, userId: string, status: 'delivered' | 'read'): Promise<IMessage | null> {
    const message = await prisma.message.findUnique({
      where: { id: messageId }
    });
    if (!message) return null;

    const receipts = (message.readReceipts as any[]) || [];
    const index = receipts.findIndex(r => r.user === userId || r.user?._id === userId || r.user?.id === userId);

    if (index > -1) {
      if (receipts[index].status === 'read' && status === 'delivered') {
        const unchanged = await prisma.message.findUnique({
          where: { id: messageId },
          include: {
            sender: { select: { id: true, username: true, displayName: true, avatar: true, verifiedBadge: true } }
          }
        });
        return mapMessage(unchanged) as IMessage | null;
      }
      receipts[index].status = status;
      receipts[index].updatedAt = new Date().toISOString();
    } else {
      receipts.push({
        user: userId,
        status,
        updatedAt: new Date().toISOString()
      });
    }

    const updated = await prisma.message.update({
      where: { id: messageId },
      data: {
        readReceipts: receipts
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            verifiedBadge: true
          }
        }
      }
    });
    return mapMessage(updated) as IMessage | null;
  }

  async addReaction(messageId: string, userId: string, emoji: string): Promise<IMessage | null> {
    const message = await prisma.message.findUnique({
      where: { id: messageId }
    });
    if (!message) return null;

    const reactions = (message.reactions as any[]) || [];
    const existing = reactions.find(r => r.emoji === emoji);

    if (existing) {
      if (!existing.users.includes(userId)) {
        existing.users.push(userId);
      }
    } else {
      reactions.push({
        emoji,
        users: [userId]
      });
    }

    const updated = await prisma.message.update({
      where: { id: messageId },
      data: { reactions },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            verifiedBadge: true
          }
        }
      }
    });
    return mapMessage(updated) as IMessage | null;
  }

  async removeReaction(messageId: string, userId: string, emoji: string): Promise<IMessage | null> {
    const message = await prisma.message.findUnique({
      where: { id: messageId }
    });
    if (!message) return null;

    let reactions = (message.reactions as any[]) || [];
    const rx = reactions.find(r => r.emoji === emoji);
    if (rx) {
      rx.users = rx.users.filter((u: string) => u !== userId);
      if (rx.users.length === 0) {
        reactions = reactions.filter(r => r.emoji !== emoji);
      }
    }

    const updated = await prisma.message.update({
      where: { id: messageId },
      data: { reactions },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            verifiedBadge: true
          }
        }
      }
    });
    return mapMessage(updated) as IMessage | null;
  }

  async deleteForEveryone(messageId: string): Promise<IMessage | null> {
    const updated = await prisma.message.update({
      where: { id: messageId },
      data: {
        deletedForEveryone: true,
        content: 'This message was deleted.',
        type: 'text',
        attachments: [],
        poll: Prisma.JsonNull,
        location: Prisma.JsonNull
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            verifiedBadge: true
          }
        }
      }
    });
    return mapMessage(updated) as IMessage | null;
  }

  async deleteForUser(messageId: string, userId: string): Promise<IMessage | null> {
    const message = await prisma.message.findUnique({
      where: { id: messageId }
    });
    if (!message) return null;

    const deletedList = (message.deletedForUsers as string[]) || [];
    if (!deletedList.includes(userId)) {
      deletedList.push(userId);
    }

    const updated = await prisma.message.update({
      where: { id: messageId },
      data: {
        deletedForUsers: deletedList
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            verifiedBadge: true
          }
        }
      }
    });
    return mapMessage(updated) as IMessage | null;
  }
}
