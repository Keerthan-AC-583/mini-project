import { TfidfDocument } from '../ml';

/** The post fields that go into the TF-IDF model. */
export interface IndexedPost {
  id: string;
  title: string;
  content: string;
  postType: string;
  companyName: string | null;
  jobRole: string | null;
}

/** Words added to a post so that its type is searchable ("project" finds project showcases). */
const POST_TYPE_TEXT: Record<string, string> = {
  PLACEMENT_EXPERIENCE: 'placement experience',
  INTERNSHIP_EXPERIENCE: 'internship experience',
  PROJECT_SHOWCASE: 'project showcase',
  CODING_MILESTONE: 'coding milestone',
  ACADEMIC_NOTES: 'academic notes',
  CAREER_ADVICE: 'career advice',
  CAMPUS_ANNOUNCEMENT: 'campus announcement',
  GENERAL: '',
};

/**
 * Boilerplate of the project's demo posts ("[DEMO POST] ... for UI testing. Not a real student's account.").
 * It is identical in many posts and says nothing about their topic, so it is removed before training.
 */
const DEMO_BOILERPLATE = [/\[demo post[^\]]*\]/gi, /text for ui testing\.?/gi, /not a real student'?s account\.?/gi];

export const stripBoilerplate = (text: string): string =>
  DEMO_BOILERPLATE.reduce((out, pattern) => out.replace(pattern, ' '), text);

/** Turns a post into a weighted-field document: title counts most, then company/role, post type, content. */
export function toDocument(post: IndexedPost): TfidfDocument {
  return {
    id: post.id,
    fields: [
      { text: stripBoilerplate(post.title), weight: 3 },
      { text: `${post.companyName ?? ''} ${post.jobRole ?? ''}`, weight: 2 },
      { text: POST_TYPE_TEXT[post.postType] ?? '', weight: 1 },
      { text: stripBoilerplate(post.content), weight: 1 },
    ],
  };
}
