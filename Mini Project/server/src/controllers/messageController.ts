import { Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { AuthRequest } from '../types';
import { messageSchema } from '../validations';

export const getConversations = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const userId = req.user.userId;

    // Fetch all ACCEPTED connections for this user
    const connections = await prisma.connection.findMany({
      where: {
        OR: [{ requesterId: userId }, { receiverId: userId }],
        status: 'ACCEPTED',
      },
      include: {
        requester: { include: { profile: true } },
        receiver: { include: { profile: true } },
      },
    });

    const conversationList = await Promise.all(
      connections.map(async (conn) => {
        const otherUser = conn.requesterId === userId ? conn.receiver : conn.requester;

        // Fetch latest message between the two
        const lastMessage = await prisma.message.findFirst({
          where: {
            OR: [
              { senderId: userId, receiverId: otherUser.id },
              { senderId: otherUser.id, receiverId: userId },
            ],
          },
          orderBy: { createdAt: 'desc' },
        });

        // Count unread messages from otherUser to current user
        const unreadCount = await prisma.message.count({
          where: {
            senderId: otherUser.id,
            receiverId: userId,
            isRead: false,
          },
        });

        return {
          user: {
            id: otherUser.id,
            fullName: otherUser.profile?.fullName || otherUser.email.split('@')[0],
            headline: otherUser.profile?.headline || 'BMSCE Member',
            department: otherUser.profile?.department,
            currentSemester: otherUser.profile?.currentSemester,
            graduationYear: otherUser.profile?.graduationYear,
            role: otherUser.role,
            profilePhoto: otherUser.profile?.profilePhoto,
          },
          lastMessage: lastMessage
            ? {
                id: lastMessage.id,
                content: lastMessage.content,
                createdAt: lastMessage.createdAt,
                isSender: lastMessage.senderId === userId,
                isRead: lastMessage.isRead,
              }
            : null,
          unreadCount,
          connectedSince: conn.updatedAt,
        };
      })
    );

    // Sort by latest message, then by connected date
    conversationList.sort((a, b) => {
      const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : new Date(a.connectedSince).getTime();
      const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : new Date(b.connectedSince).getTime();
      return timeB - timeA;
    });

    res.json({ success: true, data: conversationList });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const userId = req.user.userId;
    const { targetUserId } = req.params;

    // Check target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: { profile: true },
    });

    if (!targetUser) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Check connection status
    const connection = await prisma.connection.findFirst({
      where: {
        OR: [
          { requesterId: userId, receiverId: targetUserId },
          { requesterId: targetUserId, receiverId: userId },
        ],
      },
    });

    const isConnected = connection?.status === 'ACCEPTED';
    const isPending = connection?.status === 'PENDING';
    const isRequester = connection?.requesterId === userId;

    if (!isConnected) {
      res.json({
        success: true,
        isConnected: false,
        isPending,
        isRequester,
        targetUser: {
          id: targetUser.id,
          fullName: targetUser.profile?.fullName,
          headline: targetUser.profile?.headline,
          department: targetUser.profile?.department,
          role: targetUser.role,
        },
        notice: isPending
          ? 'Connection request is currently pending. 1-to-1 messaging is enabled once the recipient accepts your request.'
          : 'You must connect with this user and have your connection accepted before messaging.',
        messages: [],
      });
      return;
    }

    // Fetch message history
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: userId },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });

    // Mark unread messages sent by target user as read
    await prisma.message.updateMany({
      where: {
        senderId: targetUserId,
        receiverId: userId,
        isRead: false,
      },
      data: { isRead: true },
    });

    res.json({
      success: true,
      isConnected: true,
      targetUser: {
        id: targetUser.id,
        fullName: targetUser.profile?.fullName,
        headline: targetUser.profile?.headline,
        department: targetUser.profile?.department,
        currentSemester: targetUser.profile?.currentSemester,
        role: targetUser.role,
      },
      messages: messages.map((m) => ({
        id: m.id,
        content: m.content,
        senderId: m.senderId,
        receiverId: m.receiverId,
        isSender: m.senderId === userId,
        isRead: m.isRead,
        createdAt: m.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const userId = req.user.userId;
    const { targetUserId } = req.params;
    const validated = messageSchema.parse(req.body);

    if (targetUserId === userId) {
      res.status(400).json({ success: false, error: 'Cannot send messages to yourself' });
      return;
    }

    // Enforce prompt rule:
    // "add one to one message platfom when juniaros connect with seniour only connect is accept from sineror"
    const connection = await prisma.connection.findFirst({
      where: {
        OR: [
          { requesterId: userId, receiverId: targetUserId },
          { requesterId: targetUserId, receiverId: userId },
        ],
      },
    });

    if (!connection || connection.status !== 'ACCEPTED') {
      res.status(403).json({
        success: false,
        error: 'Permission Denied: 1-to-1 messaging is only permitted after your connection request has been accepted by the recipient.',
      });
      return;
    }

    const newMessage = await prisma.message.create({
      data: {
        senderId: userId,
        receiverId: targetUserId,
        content: validated.content,
      },
    });

    res.status(201).json({
      success: true,
      message: {
        id: newMessage.id,
        content: newMessage.content,
        senderId: newMessage.senderId,
        receiverId: newMessage.receiverId,
        isSender: true,
        isRead: false,
        createdAt: newMessage.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
