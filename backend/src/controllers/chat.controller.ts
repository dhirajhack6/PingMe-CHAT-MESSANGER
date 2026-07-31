import { Response, NextFunction } from 'express';
import { ChatRepository } from '../repositories/ChatRepository';
import { AuthenticatedRequest } from '../middleware/auth';
import { prisma } from '../config/db';
import crypto from 'crypto';

const chatRepo = new ChatRepository();

export const getChats = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const chats = await chatRepo.findChatsByUser(req.user!._id.toString());
    return res.status(200).json({ success: true, chats });
  } catch (error) {
    next(error);
  }
};

const dmCreationLocks = new Set<string>();

export const createChat = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { type, recipientId, name, description, communityId, communityName } = req.body;
    const currentUserId = req.user!._id.toString();

    // 1. DM creation logic
    if (type === 'dm') {
      if (!recipientId) {
        return res.status(400).json({ success: false, message: 'Recipient ID is required for DMs' });
      }

      const lockKey = [currentUserId, recipientId].sort().join(':');

      if (dmCreationLocks.has(lockKey)) {
        await new Promise(resolve => setTimeout(resolve, 500));
        const existingDm = await chatRepo.findDM(currentUserId, recipientId);
        if (existingDm) {
          return res.status(200).json({ success: true, chat: existingDm });
        }
      }

      dmCreationLocks.add(lockKey);

      try {
        const existingDm = await chatRepo.findDM(currentUserId, recipientId);
        if (existingDm) {
          return res.status(200).json({ success: true, chat: existingDm });
        }

        const newDm = await chatRepo.createChat({
          type: 'dm',
          participants: [
            { user: currentUserId as any, role: 'member', joinedAt: new Date() },
            { user: recipientId as any, role: 'member', joinedAt: new Date() },
          ],
        });
        return res.status(201).json({ success: true, chat: newDm });
      } finally {
        dmCreationLocks.delete(lockKey);
      }
    }

    // 2. Group / Channel / Community creation logic
    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    const inviteCode = crypto.randomBytes(4).toString('hex'); // unique code

    const newChat = await chatRepo.createChat({
      type,
      name,
      description,
      communityId,
      communityName,
      inviteCode,
      participants: [
        { user: currentUserId as any, role: 'owner', joinedAt: new Date() },
      ],
    });

    return res.status(201).json({ success: true, chat: newChat });
  } catch (error) {
    next(error);
  }
};

export const getChatDetails = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const chat = await chatRepo.findById(req.params.id);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    // Security check: is user a participant?
    const isParticipant = chat.participants.some(p => {
      const pUserId = typeof p.user === 'object' ? p.user._id : p.user;
      return pUserId.toString() === req.user!._id.toString();
    });
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this chat' });
    }

    return res.status(200).json({ success: true, chat });
  } catch (error) {
    next(error);
  }
};

export const joinGroupByInvite = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) {
      return res.status(400).json({ success: false, message: 'Invite code is required' });
    }

    const chat = await chatRepo.findByInviteCode(inviteCode);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Invalid invite code or group not found' });
    }

    // Check if user is already a participant
    const isParticipant = chat.participants.some(p => {
      const pUserId = typeof p.user === 'object' ? p.user._id : p.user;
      return pUserId.toString() === req.user!._id.toString();
    });
    if (isParticipant) {
      return res.status(200).json({ success: true, message: 'Already a member', chat });
    }

    // Add user as member
    const updatedChat = await chatRepo.addParticipant(chat._id.toString(), req.user!._id.toString());
    return res.status(200).json({ success: true, message: 'Joined successfully', chat: updatedChat });
  } catch (error) {
    next(error);
  }
};

export const clearChat = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user!._id.toString();

    const chat = await chatRepo.findById(id);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    const isParticipant = chat.participants.some(p => {
      const pUserId = typeof p.user === 'object' ? p.user._id : p.user;
      return pUserId.toString() === userId;
    });
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized to clear this chat' });
    }

    await prisma.message.deleteMany({
      where: { chatId: id }
    });

    return res.status(200).json({ success: true, message: 'Chat cleared successfully' });
  } catch (error) {
    next(error);
  }
};

export const deleteChat = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user!._id.toString();

    const chat = await chatRepo.findById(id);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    const participant = chat.participants.find(p => {
      const pUserId = typeof p.user === 'object' ? p.user._id : p.user;
      return pUserId.toString() === userId;
    });
    if (!participant) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (chat.type === 'dm') {
      await prisma.chat.delete({
        where: { id }
      });
    } else {
      if (participant.role === 'owner') {
        await prisma.chat.delete({
          where: { id }
        });
      } else {
        await chatRepo.removeParticipant(id, userId);
      }
    }

    return res.status(200).json({ success: true, message: 'Chat deleted/left successfully' });
  } catch (error) {
    next(error);
  }
};
