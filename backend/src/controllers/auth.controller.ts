import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config/config';
import { UserRepository } from '../repositories/UserRepository';
import { SessionRepository } from '../repositories/SessionRepository';
import logger from '../config/logger';

const sessionRepo = new SessionRepository();
import nodemailer from 'nodemailer';

const userRepo = new UserRepository();
import { validateEmail } from '../utils/emailValidator';

// Setup nodemailer transporter
const transporter = nodemailer.createTransport({
  host: config.nodemailer.host,
  port: config.nodemailer.port,
  auth: {
    user: config.nodemailer.auth.user,
    pass: config.nodemailer.auth.pass,
  },
});

const generateTokens = (userId: string, sessionId: string) => {
  const accessToken = jwt.sign({ userId, sessionId }, config.jwtSecret, {
    expiresIn: config.jwtAccessExpiration as any,
  });

  const refreshToken = jwt.sign({ userId, sessionId }, config.jwtRefreshSecret, {
    expiresIn: config.jwtRefreshExpiration as any,
  });

  return { accessToken, refreshToken };
};

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, username, displayName, password } = req.body;

    if (!email || !username || !displayName || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const emailCheck = await validateEmail(email);
    if (!emailCheck.isValid) {
      return res.status(400).json({ success: false, message: emailCheck.reason });
    }

    const existingEmail = await userRepo.findByEmail(email);
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const existingUsername = await userRepo.findByUsername(username);
    if (existingUsername) {
      return res.status(400).json({ success: false, message: 'Username already taken' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const verificationToken = jwt.sign({ email }, config.jwtSecret, { expiresIn: '1d' });

    // Node environment fallback: Auto-verify if SMTP is unconfigured for instant developer usability
    const isSmtpConfigured = !!config.nodemailer.auth.user;

    const user = await userRepo.create({
      email,
      username,
      displayName,
      password: hashedPassword,
      isVerified: !isSmtpConfigured, // auto-verify if mailer not ready
      verificationToken: isSmtpConfigured ? verificationToken : undefined,
    });

    if (isSmtpConfigured) {
      const verificationLink = `http://localhost:${config.port}/api/auth/verify?token=${verificationToken}`;
      await transporter.sendMail({
        from: config.nodemailer.from,
        to: email,
        subject: 'Verify your email address',
        html: `<p>Please verify your email address by clicking <a href="${verificationLink}">here</a>.</p>`,
      });
      logger.info(`Verification email sent to ${email}`);
    } else {
      logger.info(`SMTP not configured. User ${email} auto-verified.`);
    }

    return res.status(201).json({
      success: true,
      message: isSmtpConfigured
        ? 'Registration successful. Please check your email to verify your account.'
        : 'Registration successful. Account auto-verified (development mode).',
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await userRepo.findByEmail(email);
    if (!user || !user.password) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ success: false, message: 'Please verify your email address first' });
    }

    // Parse Device & IP details
    const deviceId = req.headers['x-device-id'] as string || 'web-default';
    const userAgent = req.headers['user-agent'] || 'Unknown User Agent';
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';

    // Invalidate existing sessions for same device if any
    await sessionRepo.deactivateSessionsForDevice(user.id, deviceId);

    // Create session placeholder
    const session = await sessionRepo.createSession({
      user: user.id,
      deviceId,
      deviceName: userAgent.substring(0, 100),
      os: 'Web App',
      browser: 'Web Browser',
      ipAddress,
      refreshToken: 'temp',
    });

    const tokens = generateTokens(user.id, session.id);
    await sessionRepo.updateRefreshToken(session.id, tokens.refreshToken);
    session.refreshToken = tokens.refreshToken;

    // Send access token cookie
    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000, // 15 mins
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
        customStatus: user.customStatus,
        onlineStatus: user.onlineStatus,
        verifiedBadge: user.verifiedBadge,
        themeColor: user.themeColor,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).send('<h1>Verification failed. Missing token.</h1>');
    }

    const decoded = jwt.verify(token as string, config.jwtSecret) as { email: string };
    const user = await userRepo.findByEmail(decoded.email);

    if (!user) {
      return res.status(400).send('<h1>Verification failed. User not found.</h1>');
    }

    await userRepo.update(user.id, {
      isVerified: true,
      verificationToken: null
    });

    return res.status(200).send('<h1>Email verified successfully. You can now log in!</h1>');
  } catch (error) {
    return res.status(400).send('<h1>Verification failed or link expired.</h1>');
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.body.refreshToken || req.cookies.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Refresh token required' });
    }

    const decoded = jwt.verify(token, config.jwtRefreshSecret) as { userId: string; sessionId: string };
    const session = await sessionRepo.findActiveSession(decoded.sessionId);

    if (!session || session.refreshToken !== token) {
      return res.status(401).json({ success: false, message: 'Invalid or revoked refresh token' });
    }

    const tokens = generateTokens(decoded.userId, decoded.sessionId);
    await sessionRepo.updateRefreshToken(session.id, tokens.refreshToken);

    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      token: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid refresh token' });
  }
};

export const logout = async (req: any, res: Response, next: NextFunction) => {
  try {
    if (req.sessionId) {
      await sessionRepo.deactivateSession(req.sessionId);
    }

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    return res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

export const getDevices = async (req: any, res: Response, next: NextFunction) => {
  try {
    const devices = await sessionRepo.findSessionsByUser(req.user.id);

    return res.status(200).json({ success: true, devices });
  } catch (error) {
    next(error);
  }
};

export const logoutFromOtherDevices = async (req: any, res: Response, next: NextFunction) => {
  try {
    await sessionRepo.deactivateOtherSessions(req.user.id, req.sessionId);

    return res.status(200).json({ success: true, message: 'Logged out from other devices successfully' });
  } catch (error) {
    next(error);
  }
};
