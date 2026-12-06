import { Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { postSchema, commentSchema } from '../validations';
import { AuthRequest } from '../types';
import { dataFileSync } from '../services/dataFileSyncService';
import { formatPost } from '../utils/postFormatter';
import { invalidatePostIndex } from '../services/postSearchService';

export const getPosts = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { postType, company, search, savedOnly, authorId, page = '1', limit = '10' } = req.query;

    const pageNum = parseInt(page as string, 10) || 1;
    const pageSize = parseInt(limit as string, 10) || 10;
    const skip = (pageNum - 1) * pageSize;
    const currentUserId = req.user?.userId;

    const whereClause: any = {};

    if (postType && postType !== 'ALL') {
      whereClause.postType = postType as string;
    }

    if (company) {
      whereClause.companyName = { contains: company as string };
    }

    if (authorId) {
      whereClause.authorId = authorId as string;
    }

    if (search) {
      const searchStr = String(search).toLowerCase();
      whereClause.OR = [
        { title: { contains: searchStr } },
        { content: { contains: searchStr } },
        { companyName: { contains: searchStr } },
        { jobRole: { contains: searchStr } },
      ];
    }

    if (savedOnly === 'true' && currentUserId) {
      whereClause.savedBy = {
        some: { userId: currentUserId },
      };
    }

    const [total, posts] = await Promise.all([
      prisma.post.count({ where: whereClause }),
      prisma.post.findMany({
        where: whereClause,
        include: {
          author: {
            include: { profile: true },
          },
          likes: currentUserId ? { where: { userId: currentUserId } } : false,
          savedBy: currentUserId ? { where: { userId: currentUserId } } : false,
          _count: {
            select: { comments: true, likes: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
    ]);

    const formattedPosts = posts.map(formatPost);

    res.json({
      success: true,
      data: formattedPosts,
      pagination: {
        total,
        page: pageNum,
        totalPages: Math.ceil(total / pageSize),
        limit: pageSize,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createPost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    if (req.user.role === 'STUDENT') {
      res.status(403).json({
        success: false,
        error: 'Creating community posts is restricted to alumni, coordinators, and administrators.',
      });
      return;
    }

    const validated = postSchema.parse(req.body);

    const isAdminOrCoordinator = req.user.role === 'ADMINISTRATOR' || req.user.role === 'PLACEMENT_COORDINATOR';

    // Official verification strictly reserved for coordinator/admin sign-off
    const isVerified = isAdminOrCoordinator && validated.postType === 'CAMPUS_ANNOUNCEMENT';

    const newPost = await prisma.post.create({
      data: {
        authorId: req.user.userId,
        title: validated.title,
        content: validated.content,
        postType: validated.postType,
        companyName: validated.companyName || null,
        jobRole: validated.jobRole || null,
        recruitmentYear: validated.recruitmentYear || null,
        isVerifiedPlacementPost: isVerified,
        mediaUrls: JSON.stringify(validated.mediaUrls || []),
      },
      include: {
        author: { include: { profile: true } },
      },
    });

    // The new post must be searchable (and recommendable) straight away: rebuild the TF-IDF index on next search
    invalidatePostIndex();

    // Synchronize newly created post to dataset files (posts.csv & collections)
    dataFileSync.syncNewPost({
      id: newPost.id,
      authorId: newPost.authorId,
      postType: newPost.postType,
      title: newPost.title,
      content: newPost.content,
      companyName: newPost.companyName,
      jobRole: newPost.jobRole,
      recruitmentYear: newPost.recruitmentYear,
      mediaUrls: validated.mediaUrls,
    });

    // If student shares a placement experience with company and role, sync to placement records queue
    if (newPost.postType === 'PLACEMENT_EXPERIENCE' && newPost.companyName && newPost.jobRole) {
      try {
        const pr = await prisma.placementRecord.create({
          data: {
            companyName: newPost.companyName,
            companyCategory: 'Product-Based',
            recruitmentYear: newPost.recruitmentYear || new Date().getFullYear(),
            academicYear: `${(newPost.recruitmentYear || new Date().getFullYear()) - 1}-${newPost.recruitmentYear || new Date().getFullYear()}`,
            jobRole: newPost.jobRole,
            employmentType: 'Full-Time',
            eligibleDepartments: JSON.stringify(['CSE', 'ISE']),
            dataSource: `Student Experience Post (${newPost.author?.profile?.fullName || req.user.email})`,
            verificationStatus: 'PENDING_VERIFICATION',
            auditNotes: `Submitted via community experience post: ${newPost.title}`,
          },
        });

        dataFileSync.syncPlacementRecord({
          id: pr.id,
          companyId: pr.companyId,
          companyName: pr.companyName,
          jobRole: pr.jobRole,
          companyCategory: pr.companyCategory,
          recruitmentYear: pr.recruitmentYear,
          academicYear: pr.academicYear,
          employmentType: pr.employmentType,
          eligibleDepartments: pr.eligibleDepartments,
          verificationStatus: pr.verificationStatus,
          dataSource: pr.dataSource,
        });
      } catch (prErr) {
        console.warn('[CommunityController] Could not auto-sync placement record from post:', prErr);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      post: {
        id: newPost.id,
        title: newPost.title,
        content: newPost.content,
        postType: newPost.postType,
        companyName: newPost.companyName,
        jobRole: newPost.jobRole,
        recruitmentYear: newPost.recruitmentYear,
        isVerifiedPlacementPost: newPost.isVerifiedPlacementPost,
        mediaUrls: JSON.parse(newPost.mediaUrls || '[]'),
        likesCount: 0,
        commentsCount: 0,
        isLikedByMe: false,
        isSavedByMe: false,
        createdAt: newPost.createdAt,
        author: {
          id: newPost.author.id,
          fullName: newPost.author.profile?.fullName,
          headline: newPost.author.profile?.headline,
          department: newPost.author.profile?.department,
          role: newPost.author.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deletePost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { id } = req.params;
    const post = await prisma.post.findUnique({ where: { id } });

    if (!post) {
      res.status(404).json({ success: false, error: 'Post not found' });
      return;
    }

    if (post.authorId !== req.user.userId && req.user.role !== 'ADMINISTRATOR') {
      res.status(403).json({ success: false, error: 'You are not authorized to delete this post.' });
      return;
    }

    await prisma.post.delete({ where: { id } });
    invalidatePostIndex();

    res.json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const toggleLike = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { id } = req.params;
    const userId = req.user.userId;

    const existingLike = await prisma.like.findUnique({
      where: {
        postId_userId: { postId: id, userId },
      },
    });

    if (existingLike) {
      await prisma.like.delete({
        where: { id: existingLike.id },
      });
      dataFileSync.syncLike(id, userId, false);
      const likesCount = await prisma.like.count({ where: { postId: id } });
      res.json({ success: true, liked: false, likesCount });
    } else {
      await prisma.like.create({
        data: { postId: id, userId },
      });
      dataFileSync.syncLike(id, userId, true);
      const likesCount = await prisma.like.count({ where: { postId: id } });
      res.json({ success: true, liked: true, likesCount });
    }
  } catch (error) {
    next(error);
  }
};

export const getPostComments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const comments = await prisma.comment.findMany({
      where: { postId: id },
      include: {
        author: {
          include: { profile: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const formatted = comments.map((c) => ({
      id: c.id,
      content: c.content,
      createdAt: c.createdAt,
      author: {
        id: c.author.id,
        fullName: c.author.profile?.fullName || c.author.email.split('@')[0],
        headline: c.author.profile?.headline,
        role: c.author.role,
        profilePhoto: c.author.profile?.profilePhoto,
      },
    }));

    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

export const addComment = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { id } = req.params;
    const validated = commentSchema.parse(req.body);

    const post = await prisma.post.findUnique({ where: { id } });
    if (!post) {
      res.status(404).json({ success: false, error: 'Post not found' });
      return;
    }

    const comment = await prisma.comment.create({
      data: {
        postId: id,
        authorId: req.user.userId,
        content: validated.content,
      },
      include: {
        author: { include: { profile: true } },
      },
    });

    // Sync newly created comment to dataset files
    dataFileSync.syncNewComment({
      id: comment.id,
      postId: comment.postId,
      authorId: comment.authorId,
      content: comment.content,
    });

    res.status(201).json({
      success: true,
      comment: {
        id: comment.id,
        content: comment.content,
        createdAt: comment.createdAt,
        author: {
          id: comment.author.id,
          fullName: comment.author.profile?.fullName,
          headline: comment.author.profile?.headline,
          role: comment.author.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const toggleSavePost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { id } = req.params;
    const userId = req.user.userId;

    const existing = await prisma.savedPost.findUnique({
      where: {
        postId_userId: { postId: id, userId },
      },
    });

    if (existing) {
      await prisma.savedPost.delete({ where: { id: existing.id } });
      dataFileSync.syncSavedPost(id, userId, false);
      res.json({ success: true, saved: false, message: 'Post removed from saved' });
    } else {
      await prisma.savedPost.create({
        data: { postId: id, userId },
      });
      dataFileSync.syncSavedPost(id, userId, true);
      res.json({ success: true, saved: true, message: 'Post saved to bookmarks' });
    }
  } catch (error) {
    next(error);
  }
};

export const reportPost = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { id } = req.params;
    const { reason, details } = req.body;

    if (!reason) {
      res.status(400).json({ success: false, error: 'Reason for reporting is required' });
      return;
    }

    const newReport = await prisma.report.create({
      data: {
        reporterId: req.user.userId,
        reportedPostId: id,
        reason,
        details: details || null,
        status: 'PENDING',
      },
    });

    dataFileSync.syncReport({
      id: newReport.id,
      reporterId: newReport.reporterId,
      postId: newReport.reportedPostId,
      reason: newReport.reason,
      details: newReport.details,
      status: newReport.status,
    });

    res.json({
      success: true,
      message: 'Thank you for reporting. The placement committee & moderation team will review this post.',
    });
  } catch (error) {
    next(error);
  }
};

export const getConnections = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const userId = req.user.userId;

    const [connected, pendingReceived, pendingSent] = await Promise.all([
      prisma.connection.findMany({
        where: {
          OR: [{ requesterId: userId }, { receiverId: userId }],
          status: 'ACCEPTED',
        },
        include: {
          requester: { include: { profile: true } },
          receiver: { include: { profile: true } },
        },
      }),
      prisma.connection.findMany({
        where: {
          receiverId: userId,
          status: 'PENDING',
        },
        include: {
          requester: { include: { profile: true } },
        },
      }),
      prisma.connection.findMany({
        where: {
          requesterId: userId,
          status: 'PENDING',
        },
        include: {
          receiver: { include: { profile: true } },
        },
      }),
    ]);

    const activeConnections = connected.map((c) => {
      const otherUser = c.requesterId === userId ? c.receiver : c.requester;
      return {
        connectionId: c.id,
        user: {
          id: otherUser.id,
          fullName: otherUser.profile?.fullName,
          headline: otherUser.profile?.headline,
          department: otherUser.profile?.department,
          graduationYear: otherUser.profile?.graduationYear,
          role: otherUser.role,
        },
        connectedSince: c.updatedAt,
      };
    });

    const receivedRequests = pendingReceived.map((c) => ({
      connectionId: c.id,
      user: {
        id: c.requester.id,
        fullName: c.requester.profile?.fullName,
        headline: c.requester.profile?.headline,
        department: c.requester.profile?.department,
        role: c.requester.role,
      },
      requestedAt: c.createdAt,
    }));

    res.json({
      success: true,
      data: {
        connectionsCount: activeConnections.length,
        connections: activeConnections,
        pendingReceived: receivedRequests,
        pendingSentCount: pendingSent.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const sendConnectionRequest = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { targetUserId } = req.body;
    const requesterId = req.user.userId;

    if (!targetUserId || targetUserId === requesterId) {
      res.status(400).json({ success: false, error: 'Invalid connection target' });
      return;
    }

    const existing = await prisma.connection.findFirst({
      where: {
        OR: [
          { requesterId, receiverId: targetUserId },
          { requesterId: targetUserId, receiverId: requesterId },
        ],
      },
    });

    if (existing) {
      res.status(400).json({ success: false, error: `Connection already ${existing.status.toLowerCase()}` });
      return;
    }

    const conn = await prisma.connection.create({
      data: {
        requesterId,
        receiverId: targetUserId,
        status: 'PENDING',
      },
    });

    // Synchronize newly created connection request to dataset files
    dataFileSync.syncConnection({
      id: conn.id,
      requesterId: conn.requesterId,
      receiverId: conn.receiverId,
      status: conn.status,
    });

    res.status(201).json({ success: true, message: 'Connection request sent', connectionId: conn.id });
  } catch (error) {
    next(error);
  }
};

export const respondConnectionRequest = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const { connectionId } = req.params;
    const { action } = req.body; // 'ACCEPT' or 'REJECT'

    const conn = await prisma.connection.findUnique({
      where: { id: connectionId },
    });

    if (!conn || conn.receiverId !== req.user.userId) {
      res.status(404).json({ success: false, error: 'Connection request not found or unauthorized' });
      return;
    }

    const newStatus = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
    await prisma.connection.update({
      where: { id: connectionId },
      data: { status: newStatus },
    });

    // Synchronize updated connection status to dataset files
    dataFileSync.syncConnection({
      id: conn.id,
      requesterId: conn.requesterId,
      receiverId: conn.receiverId,
      status: newStatus,
    });

    res.json({ success: true, message: action === 'ACCEPT' ? 'Connection accepted' : 'Connection ignored' });
  } catch (error) {
    next(error);
  }
};
