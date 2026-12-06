import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SearchedPost, SmartSearchResponse } from '../types';

const apiMock = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../services/api', () => ({ api: apiMock }));

const authState = vi.hoisted(() => ({
  current: { user: null as any, login: vi.fn(), switchAccount: vi.fn() },
}));
vi.mock('../context/AuthContext', () => ({ useAuth: () => authState.current }));

// PostCard needs the whole app context; a stub is enough to test what is around it
vi.mock('../components/feed/PostCard', async () => {
  const React = await import('react');
  return { PostCard: ({ post }: any) => React.createElement('div', { 'data-testid': 'post-card' }, post.title) };
});

import { MatchBadge, describeMatch } from '../components/feed/MatchBadge';
import { SearchResultsView } from '../components/feed/SearchResultsView';
import { RelatedPosts } from '../components/feed/RelatedPosts';
import { useSmartSearch } from '../hooks/useSmartSearch';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { ToastProvider } from '../context/ToastContext';

const author: SearchedPost['author'] = {
  id: 'u1',
  fullName: 'Divya Hegde',
  headline: 'ML Engineer',
  department: 'CSE',
  graduationYear: 2022,
  role: 'SENIOR_ALUMNI',
};

const makePost = (over: Partial<SearchedPost> = {}): SearchedPost => ({
  id: 'p1',
  title: 'Machine learning internship: what I worked on',
  content: 'I trained models with scikit-learn.',
  postType: 'INTERNSHIP_EXPERIENCE',
  isVerifiedPlacementPost: false,
  mediaUrls: [],
  likesCount: 0,
  commentsCount: 0,
  isLikedByMe: false,
  isSavedByMe: false,
  createdAt: '2026-11-01T10:00:00.000Z',
  author,
  score: 0.63,
  matchedTerms: ['machine learning', 'internship'],
  ...over,
});

const makeResponse = (over: Partial<SmartSearchResponse> = {}): SmartSearchResponse => ({
  success: true,
  query: 'machine learning',
  correctedQuery: null,
  keywords: ['machine', 'learning'],
  total: 1,
  data: [makePost()],
  related: [],
  meta: { model: 'tfidf-cosine', indexedPosts: 30, fallback: false },
  ...over,
});

beforeEach(() => {
  apiMock.get.mockReset();
  apiMock.post.mockReset();
  authState.current = { user: null, login: vi.fn(), switchAccount: vi.fn() };
});

describe('MatchBadge', () => {
  it('turns a cosine similarity into a readable label', () => {
    expect(describeMatch(0.7).label).toBe('Strong match');
    expect(describeMatch(0.2).label).toBe('Good match');
    expect(describeMatch(0.08).label).toBe('Possible match');
    expect(describeMatch(0).label).toBe('Text match');
    expect(describeMatch(0.15, 'related').label).toBe('Closely related');
    expect(describeMatch(0.07, 'related').label).toBe('Related');
    expect(describeMatch(0.03, 'related').label).toBe('Loosely related');
  });

  it('shows the percentage for search results and the exact score as a tooltip', () => {
    render(<MatchBadge score={0.63} />);
    const badge = screen.getByText('Strong match · 63%');
    expect(badge).toHaveAttribute('title', expect.stringContaining('0.630'));
  });

  it('shows no percentage for related posts', () => {
    render(<MatchBadge score={0.2} kind="related" />);
    expect(screen.getByText('Closely related')).toBeInTheDocument();
  });
});

describe('SearchResultsView', () => {
  const view = (response: SmartSearchResponse | null, extra: { loading?: boolean; error?: string | null } = {}) =>
    render(
      <SearchResultsView
        query="machine learning"
        response={response}
        loading={extra.loading ?? false}
        error={extra.error ?? null}
      />
    );

  it('shows the results with match strength, matched keywords and what the model understood', () => {
    view(makeResponse());
    expect(screen.getByText(/1 result for "machine learning"/)).toBeInTheDocument();
    expect(screen.getByText('Ranked by TF-IDF')).toBeInTheDocument();
    expect(screen.getByText('Understood as:')).toBeInTheDocument();
    expect(screen.getByTestId('post-card')).toHaveTextContent('Machine learning internship');
    expect(screen.getByText('Strong match · 63%')).toBeInTheDocument();
    expect(screen.getByText('machine learning, internship')).toBeInTheDocument();
  });

  it('tells the user when a typo was corrected', () => {
    view(makeResponse({ query: 'machne lerning', correctedQuery: 'machine learning' }));
    expect(screen.getByText(/Showing results for/)).toHaveTextContent('machine learning');
  });

  it('explains an empty result', () => {
    view(makeResponse({ data: [], related: [], total: 0 }));
    expect(screen.getByText(/No posts match/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Related posts')).not.toBeInTheDocument();
  });

  it('mentions the plain text fallback', () => {
    view(makeResponse({ meta: { model: 'tfidf-cosine', indexedPosts: 30, fallback: true }, data: [makePost({ score: 0 })] }));
    expect(screen.getByText(/contain your exact text/)).toBeInTheDocument();
    expect(screen.getByText('Text match')).toBeInTheDocument();
  });

  it('describes related posts: description, reason, author and the result they are similar to', () => {
    const long = 'Natural language processing starts with cleaning text. '.repeat(8);
    view(
      makeResponse({
        related: [
          makePost({
            id: 'r1',
            title: 'NLP basics: tokenization, stemming and TF-IDF explained',
            content: long,
            postType: 'ACADEMIC_NOTES',
            score: 0.21,
            matchedTerms: ['tf idf', 'stemming'],
            relatedTo: 'Machine learning internship: what I worked on',
          }),
        ],
      })
    );

    const section = screen.getByLabelText('Related posts');
    expect(section).toHaveTextContent('Related posts you may like');
    const card = screen.getByTestId('related-post');
    expect(card).toHaveTextContent('Academic notes');
    expect(card).toHaveTextContent('NLP basics: tokenization, stemming and TF-IDF explained');
    expect(card).toHaveTextContent('Closely related');
    expect(card).toHaveTextContent('Related because:');
    expect(card).toHaveTextContent('tf idf');
    expect(card).toHaveTextContent('By Divya Hegde');
    expect(card).toHaveTextContent('similar to "Machine learning internship: what I worked on"');

    // long descriptions are shortened and can be expanded
    expect(card.textContent).toContain('...');
    fireEvent.click(screen.getByText('Read more'));
    expect(card.textContent).not.toContain('...');
    expect(screen.getByText('Show less')).toBeInTheDocument();
  });

  it('shows errors and the loading state', () => {
    const { unmount } = view(null, { error: 'Search is not available right now.' });
    expect(screen.getByText('Search is not available right now.')).toBeInTheDocument();
    unmount();
    view(null, { loading: true });
    expect(screen.getByText(/Searching for "machine learning"/)).toBeInTheDocument();
  });
});

describe('RelatedPosts (under a post)', () => {
  it('loads and shows related posts with the topics of the post', async () => {
    apiMock.get.mockResolvedValue({
      data: {
        success: true,
        topics: ['devops cloud', 'docker'],
        data: [makePost({ id: 'r1', title: 'CI/CD pipeline with GitHub Actions', score: 0.09, matchedTerms: ['docker'] })],
      },
    });
    render(<RelatedPosts postId="p9" />);

    expect(screen.getByText('Finding related posts...')).toBeInTheDocument();
    expect(await screen.findByText('CI/CD pipeline with GitHub Actions')).toBeInTheDocument();
    expect(apiMock.get).toHaveBeenCalledWith('/posts/p9/related', { params: { limit: 4 } });
    expect(screen.getByText('Topics in this post:')).toBeInTheDocument();
    expect(screen.getByText('devops cloud')).toBeInTheDocument();
  });

  it('says so when there is nothing related yet', async () => {
    apiMock.get.mockResolvedValue({ data: { success: true, topics: [], data: [] } });
    render(<RelatedPosts postId="p9" />);
    expect(await screen.findByText(/No closely related posts yet/)).toBeInTheDocument();
  });

  it('shows the server error', async () => {
    apiMock.get.mockRejectedValue({ response: { data: { error: 'Post not found' } } });
    render(<RelatedPosts postId="gone" />);
    expect(await screen.findByText('Post not found')).toBeInTheDocument();
  });
});

describe('useSmartSearch', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const flush = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  it('does nothing for very short text', async () => {
    const { result } = renderHook(() => useSmartSearch('m'));
    await flush(1000);
    expect(result.current.active).toBe(false);
    expect(apiMock.get).not.toHaveBeenCalled();
  });

  it('waits until the user stops typing, then searches once', async () => {
    apiMock.get.mockResolvedValue({ data: makeResponse() });
    const { result, rerender } = renderHook(({ q }) => useSmartSearch(q), { initialProps: { q: 'ma' } });
    rerender({ q: 'mac' });
    rerender({ q: 'machine learning' });
    await flush(200);
    expect(apiMock.get).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(true);

    await flush(300);
    expect(apiMock.get).toHaveBeenCalledTimes(1);
    expect(apiMock.get).toHaveBeenCalledWith('/posts/search', {
      params: { q: 'machine learning', postType: undefined, limit: 10, relatedLimit: 5 },
    });
    expect(result.current.response?.data).toHaveLength(1);
    expect(result.current.loading).toBe(false);
  });

  it('passes the selected post type and ignores answers to older searches', async () => {
    let resolveFirst: (value: unknown) => void = () => {};
    apiMock.get
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce({ data: makeResponse({ query: 'sql joins', data: [makePost({ id: 'new' })] }) });

    const { result, rerender } = renderHook(({ q }) => useSmartSearch(q, 'PROJECT_SHOWCASE'), { initialProps: { q: 'docker' } });
    await flush(400); // first request is sent and is still pending
    rerender({ q: 'sql joins' });
    await flush(400); // second request is sent and answered
    expect(apiMock.get).toHaveBeenLastCalledWith('/posts/search', expect.objectContaining({ params: expect.objectContaining({ postType: 'PROJECT_SHOWCASE' }) }));
    expect(result.current.response?.query).toBe('sql joins');

    await act(async () => resolveFirst({ data: makeResponse({ query: 'docker', data: [makePost({ id: 'old' })] }) }));
    expect(result.current.response?.query).toBe('sql joins'); // the late answer is ignored
  });

  it('reports errors from the server', async () => {
    apiMock.get.mockRejectedValue({ response: { data: { error: 'Search text must be at least 2 characters' } } });
    const { result } = renderHook(() => useSmartSearch('ab'));
    await flush(400);
    expect(result.current.error).toBe('Search text must be at least 2 characters');
    expect(result.current.response).toBeNull();
  });
});

describe('HomePage: search and who can post', () => {
  const renderHome = () =>
    render(
      <MemoryRouter>
        <ToastProvider>
          <HomePage />
        </ToastProvider>
      </MemoryRouter>
    );

  beforeEach(() => {
    apiMock.get.mockImplementation(async (url: string) =>
      url === '/posts/search' ? { data: makeResponse() } : { data: { success: true, data: [] } }
    );
  });

  it('lets a senior add posts', async () => {
    authState.current.user = { id: 's1', role: 'SENIOR_ALUMNI', fullName: 'Rahul Sharma' };
    renderHome();
    expect(await screen.findByText('Senior tools')).toBeInTheDocument();
    expect(screen.getByText(/Share placement interview, internship review, or project/)).toBeInTheDocument();
    expect(screen.getByText('Add a new post')).toBeInTheDocument();
    expect(screen.queryByText('Learn from your seniors')).not.toBeInTheDocument();
  });

  it('shows students a search-and-read view without the post composer', async () => {
    authState.current.user = { id: 'u1', role: 'STUDENT', fullName: 'Priya Patel' };
    renderHome();
    expect(await screen.findByText('Learn from your seniors')).toBeInTheDocument();
    expect(screen.queryByText(/Share placement interview, internship review, or project/)).not.toBeInTheDocument();
    expect(screen.queryByText('Senior tools')).not.toBeInTheDocument();
    expect(screen.queryByText('Create a Post')).not.toBeInTheDocument();
  });

  it('asks visitors to sign in', async () => {
    renderHome();
    expect(await screen.findByText('Sign in to explore posts from seniors')).toBeInTheDocument();
    expect(screen.queryByText(/Share placement interview, internship review, or project/)).not.toBeInTheDocument();
  });

  it('replaces the feed with ML search results while the user searches, and restores it afterwards', async () => {
    authState.current.user = { id: 'u1', role: 'STUDENT', fullName: 'Priya Patel' };
    renderHome();
    const box = await screen.findByRole('searchbox', { name: 'Search posts' });

    fireEvent.change(box, { target: { value: 'machine learning' } });
    expect(await screen.findByText(/1 result for "machine learning"/, undefined, { timeout: 2000 })).toBeInTheDocument();
    expect(screen.getByTestId('post-card')).toHaveTextContent('Machine learning internship');
    expect(apiMock.get).toHaveBeenCalledWith('/posts/search', expect.objectContaining({ params: expect.objectContaining({ q: 'machine learning' }) }));

    fireEvent.click(screen.getByLabelText('Clear search'));
    await waitFor(() => expect(screen.queryByText(/1 result for/)).not.toBeInTheDocument());
  });
});

describe('LoginPage: Student login and Senior login', () => {
  const renderLogin = () =>
    render(
      <MemoryRouter>
        <ToastProvider>
          <LoginPage />
        </ToastProvider>
      </MemoryRouter>
    );

  const fill = () => {
    fireEvent.change(screen.getByPlaceholderText('name@bmsce.ac.in'), { target: { value: 'senior@bmsce.ac.in' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'secret12' } });
  };

  it('offers two logins and starts on the Student login', () => {
    renderLogin();
    expect(screen.getByRole('tab', { name: /Student login/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Senior login/ })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('button', { name: /Sign In as Student/ })).toBeInTheDocument();
  });

  it('signs a senior in through the Senior login', async () => {
    authState.current.login.mockResolvedValue(undefined);
    renderLogin();
    fireEvent.click(screen.getByRole('tab', { name: /Senior login/ }));
    expect(screen.getByText(/Seniors can add new posts/)).toBeInTheDocument();
    fill();
    fireEvent.click(screen.getByRole('button', { name: /Sign In as Senior/ }));
    await waitFor(() => expect(authState.current.login).toHaveBeenCalledWith('senior@bmsce.ac.in', 'secret12', undefined, 'SENIOR_ALUMNI'));
  });

  it('moves to the right login when the account belongs to the other one', async () => {
    authState.current.login.mockRejectedValue({
      response: { data: { wrongPortal: true, actualRole: 'SENIOR_ALUMNI', error: 'This is a Senior account. Please use the Senior login.' } },
    });
    renderLogin();
    fill();
    fireEvent.click(screen.getByRole('button', { name: /Sign In as Student/ }));

    expect(await screen.findByText('This is a Senior account. Please use the Senior login.')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Senior login/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('has a one-click Senior persona', async () => {
    authState.current.switchAccount.mockResolvedValue(undefined);
    renderLogin();
    fireEvent.click(screen.getByText('Rahul Sharma'));
    await waitFor(() => expect(authState.current.switchAccount).toHaveBeenCalledWith('SENIOR_ALUMNI'));
  });
});
