export const POST_TYPE_LABELS: Record<string, string> = {
  PLACEMENT_EXPERIENCE: 'Placement experience',
  INTERNSHIP_EXPERIENCE: 'Internship experience',
  PROJECT_SHOWCASE: 'Project showcase',
  CODING_MILESTONE: 'Coding milestone',
  ACADEMIC_NOTES: 'Academic notes',
  CAREER_ADVICE: 'Career advice',
  CAMPUS_ANNOUNCEMENT: 'Campus announcement',
  GENERAL: 'General',
};

export const postTypeLabel = (postType: string): string => POST_TYPE_LABELS[postType] ?? 'Post';
