/**
 * Turns a post row (loaded with its author, counts and the current user's like/save state)
 * into the JSON shape the client expects. Shared by the feed, the smart search and the
 * related-posts endpoint so every endpoint returns identical post objects.
 */
export interface FormattablePost {
  id: string;
  title: string;
  content: string;
  postType: string;
  companyName: string | null;
  jobRole: string | null;
  recruitmentYear: number | null;
  isVerifiedPlacementPost: boolean;
  mediaUrls: string | null;
  createdAt: Date;
  likes?: unknown;
  savedBy?: unknown;
  _count: { likes: number; comments: number };
  author: {
    id: string;
    email: string;
    role: string;
    profile: {
      fullName: string;
      headline: string | null;
      department: string | null;
      currentSemester: number | null;
      graduationYear: number | null;
      profilePhoto: string | null;
    } | null;
  };
}

export function formatPost(p: FormattablePost) {
  return {
    id: p.id,
    title: p.title,
    content: p.content,
    postType: p.postType,
    companyName: p.companyName,
    jobRole: p.jobRole,
    recruitmentYear: p.recruitmentYear,
    isVerifiedPlacementPost: p.isVerifiedPlacementPost, // unverified by default unless coordinator verified
    mediaUrls: JSON.parse(p.mediaUrls || '[]'),
    likesCount: p._count.likes,
    commentsCount: p._count.comments,
    isLikedByMe: Array.isArray(p.likes) && p.likes.length > 0,
    isSavedByMe: Array.isArray(p.savedBy) && p.savedBy.length > 0,
    createdAt: p.createdAt,
    author: {
      id: p.author.id,
      fullName: p.author.profile?.fullName || p.author.email.split('@')[0],
      headline: p.author.profile?.headline || 'BMSCE Student',
      department: p.author.profile?.department,
      currentSemester: p.author.profile?.currentSemester,
      graduationYear: p.author.profile?.graduationYear,
      role: p.author.role,
      profilePhoto: p.author.profile?.profilePhoto,
    },
  };
}

export type FormattedPost = ReturnType<typeof formatPost>;
