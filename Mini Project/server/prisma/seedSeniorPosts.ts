/**
 * Adds realistic sample posts written by the demo senior accounts, so the machine-learning search and
 * the "related posts" feature have meaningful text to work on.
 *
 *   npm run seed:posts
 *
 * Safe to run more than once: a post that already exists (same title and author) is skipped.
 * Run it after `npm run seed` (which creates the senior accounts).
 */
import { PrismaClient } from '@prisma/client';
import { SENIOR_POSTS, DEMO_TAG } from './seedData/seniorPosts';

const prisma = new PrismaClient();
const DAY_MS = 24 * 60 * 60 * 1000;

async function main() {
  const seniors = await prisma.user.findMany({
    where: { role: 'SENIOR_ALUMNI', isActive: true },
    select: { id: true, email: true },
    orderBy: { email: 'asc' },
  });

  if (seniors.length === 0) {
    console.error('No senior accounts found. Run "npm run seed" first (or register a Senior account in the app).');
    process.exitCode = 1;
    return;
  }

  const idByEmail = new Map(seniors.map((s) => [s.email.toLowerCase(), s.id]));
  let created = 0;
  let skipped = 0;

  for (const [index, post] of SENIOR_POSTS.entries()) {
    // Use the senior the post was written for; if that account is missing, fall back to any senior.
    const authorId = idByEmail.get(post.author.toLowerCase()) ?? seniors[index % seniors.length].id;

    const existing = await prisma.post.findFirst({ where: { authorId, title: post.title }, select: { id: true } });
    if (existing) {
      skipped++;
      continue;
    }

    await prisma.post.create({
      data: {
        authorId,
        title: post.title,
        content: post.content + DEMO_TAG,
        postType: post.postType,
        companyName: post.companyName ?? null,
        jobRole: post.jobRole ?? null,
        recruitmentYear: post.recruitmentYear ?? null,
        mediaUrls: '[]',
        createdAt: new Date(Date.now() - post.daysAgo * DAY_MS),
      },
    });
    created++;
  }

  console.log(`Senior posts: ${created} added, ${skipped} already present (${SENIOR_POSTS.length} in total).`);
  console.log('Restart the server (or wait up to 5 minutes) so the search index picks them up.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
