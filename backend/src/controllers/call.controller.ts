import { Response, NextFunction } from 'express';
import { CallRepository } from '../repositories/CallRepository';
import { AuthenticatedRequest } from '../middleware/auth';

const callRepo = new CallRepository();

export const startCallLog = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { chatId, targetUserId, type } = req.body;
    const currentUserId = req.user!._id.toString();

    const newCall = await callRepo.createCall({
      chat: chatId || undefined,
      host: currentUserId,
      participants: [
        { user: currentUserId, status: 'connected', joinedAt: new Date() },
        { user: targetUserId, status: 'ringing' },
      ],
      type: type || 'voice',
      status: 'ringing',
      startedAt: new Date(),
    });

    return res.status(201).json({ success: true, call: newCall });
  } catch (error) {
    next(error);
  }
};

export const updateCallLog = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { status, participantStatus, userId } = req.body; // status: 'ongoing' | 'ended' | 'missed'

    const call = await callRepo.findById(id);
    if (!call) {
      return res.status(404).json({ success: false, message: 'Call log not found' });
    }

    let updatedStatus = call.status;
    if (status) {
      updatedStatus = status;
    }

    const participants = [...call.participants];
    if (participantStatus && userId) {
      const participant = participants.find(p => {
        const pUserId = typeof p.user === 'string' ? p.user : p.user?.id || p.user?._id;
        return pUserId === userId;
      });
      if (participant) {
        participant.status = participantStatus;
        if (participantStatus === 'connected') {
          participant.joinedAt = new Date();
        } else if (participantStatus === 'disconnected') {
          participant.leftAt = new Date();
        }
      }
    }

    const updatedCall = await callRepo.updateCall(id, {
      status: updatedStatus,
      participants
    });

    return res.status(200).json({ success: true, call: updatedCall });
  } catch (error) {
    next(error);
  }
};

export const getCallHistory = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const history = await callRepo.getCallHistory(req.user!._id.toString());
    return res.status(200).json({ success: true, history });
  } catch (error) {
    next(error);
  }
};
