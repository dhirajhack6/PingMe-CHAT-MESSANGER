import { Response, NextFunction } from 'express';
import { UserRepository } from '../repositories/UserRepository';
import { AuthenticatedRequest } from '../middleware/auth';

const userRepo = new UserRepository();

export const getMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    return res.status(200).json({ success: true, user: req.user });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { displayName, bio, website, location, avatar, coverImage, pronouns, themeColor } = req.body;
    const userId = req.user!._id;

    const updatedUser = await userRepo.update(userId.toString(), {
      displayName,
      bio,
      website,
      location,
      avatar,
      coverImage,
      pronouns,
      themeColor,
    });

    return res.status(200).json({ success: true, user: updatedUser });
  } catch (error) {
    next(error);
  }
};

export const updateStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { customStatus, onlineStatus } = req.body;
    const userId = req.user!._id;

    const updateFields: any = {};
    if (customStatus !== undefined) updateFields.customStatus = customStatus;
    if (onlineStatus !== undefined) {
      updateFields.onlineStatus = onlineStatus;
      updateFields.lastSeen = new Date();
    }

    const updatedUser = await userRepo.update(userId.toString(), updateFields);
    return res.status(200).json({ success: true, user: updatedUser });
  } catch (error) {
    next(error);
  }
};

export const searchUsers = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(200).json({ success: true, users: [] });
    }

    // Exclude self and search by username/displayName
    const queryStr = String(q);
    const users = await userRepo.find({
      _id: { $ne: req.user!._id },
      $or: [
        { username: { $regex: queryStr, $options: 'i' } },
        { displayName: { $regex: queryStr, $options: 'i' } },
      ],
    });

    return res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
};
