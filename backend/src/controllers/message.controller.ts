import { Response, NextFunction } from 'express';
import { MessageRepository } from '../repositories/MessageRepository';
import { ChatRepository } from '../repositories/ChatRepository';
import { AuthenticatedRequest } from '../middleware/auth';

const messageRepo = new MessageRepository();
const chatRepo = new ChatRepository();

export const getMessages = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { chatId } = req.params;
    const { limit, beforeDate } = req.query;

    const chat = await chatRepo.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    // Auth check
    const isParticipant = chat.participants.some(p => {
      const pUserId = typeof p.user === 'object' ? p.user._id : p.user;
      return pUserId.toString() === req.user!._id.toString();
    });
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized to view messages in this chat' });
    }

    const messagesLimit = limit ? parseInt(String(limit)) : 50;
    const cursor = beforeDate ? new Date(String(beforeDate)) : undefined;

    const messages = await messageRepo.getChatMessages(chatId, messagesLimit, cursor);

    // Filter out messages deleted for this specific user
    const userIdStr = req.user!._id.toString();
    const visibleMessages = messages.filter(m => !m.deletedForUsers.some(u => u.toString() === userIdStr));

    return res.status(200).json({ success: true, messages: visibleMessages });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { chatId, content, type, attachments, poll, location, replyTo, isE2EE } = req.body;
    const senderId = req.user!._id.toString();

    const chat = await chatRepo.findById(chatId);
    if (!chat) {
      return res.status(404).json({ success: false, message: 'Chat not found' });
    }

    // Verify sender
    const isParticipant = chat.participants.some(p => {
      const pUserId = typeof p.user === 'object' ? p.user._id : p.user;
      return pUserId.toString() === senderId;
    });
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const message = await messageRepo.create({
      chat: chatId as any,
      sender: senderId as any,
      content,
      type: type || 'text',
      attachments,
      poll,
      location,
      replyTo,
      isE2EE: !!isE2EE,
    });

    return res.status(201).json({ success: true, message });
  } catch (error) {
    next(error);
  }
};

export const deleteMessage = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { mode } = req.body; // 'everyone' or 'me'
    const userId = req.user!._id.toString();

    const message = await messageRepo.findById(id);
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    if (mode === 'everyone') {
      // Must be sender to delete for everyone
      const msgSenderId = typeof message.sender === 'object' ? message.sender._id : message.sender;
      if (msgSenderId.toString() !== userId) {
        return res.status(403).json({ success: false, message: 'Only the sender can delete a message for everyone' });
      }
      const updatedMessage = await messageRepo.deleteForEveryone(id);
      return res.status(200).json({ success: true, message: updatedMessage });
    } else {
      // Delete for self
      const updatedMessage = await messageRepo.deleteForUser(id, userId);
      return res.status(200).json({ success: true, message: updatedMessage });
    }
  } catch (error) {
    next(error);
  }
};

export const reactToMessage = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { emoji } = req.body;
    const userId = req.user!._id.toString();

    if (!emoji) {
      return res.status(400).json({ success: false, message: 'Emoji is required' });
    }

    const updatedMessage = await messageRepo.addReaction(id, userId, emoji);
    return res.status(200).json({ success: true, message: updatedMessage });
  } catch (error) {
    next(error);
  }
};

export const unreactMessage = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { emoji } = req.body;
    const userId = req.user!._id.toString();

    if (!emoji) {
      return res.status(400).json({ success: false, message: 'Emoji is required' });
    }

    const updatedMessage = await messageRepo.removeReaction(id, userId, emoji);
    return res.status(200).json({ success: true, message: updatedMessage });
  } catch (error) {
    next(error);
  }
};
