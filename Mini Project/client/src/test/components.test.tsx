import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { EmptyState } from '../components/common/EmptyState';
import { PostSkeleton, CardSkeleton } from '../components/common/LoadingSkeleton';

// Throwing test component
const ProblemChild: React.FC<{ shouldThrow?: boolean }> = ({ shouldThrow }) => {
  if (shouldThrow) {
    throw new Error('Simulation of unexpected UI crash');
  }
  return <div>Component running normally</div>;
};

describe('Frontend Component & Error Boundary Suite', () => {
  it('renders children safely when no error is thrown', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>
    );
    expect(screen.getByText('Component running normally')).toBeInTheDocument();
  });

  it('catches runtime errors and renders the friendly recovery UI', () => {
    // Suppress console.error for expected test error
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went unexpected')).toBeInTheDocument();
    expect(screen.getByText('Reload Page')).toBeInTheDocument();
    expect(screen.getByText('Go to Feed')).toBeInTheDocument();

    spy.mockRestore();
  });

  it('renders EmptyState with custom title, message and action button', () => {
    render(
      <EmptyState
        title="No Results Found"
        description="Try adjusting your search criteria."
        actionText="Try Again"
        onAction={() => {}}
      />
    );

    expect(screen.getByText('No Results Found')).toBeInTheDocument();
    expect(screen.getByText('Try adjusting your search criteria.')).toBeInTheDocument();
    expect(screen.getByText('Try Again')).toBeInTheDocument();
  });

  it('renders shimmer loading skeletons cleanly without crash', () => {
    const { container: postContainer } = render(<PostSkeleton />);
    expect(postContainer.firstChild).toHaveClass('animate-pulse');

    const { container: cardContainer } = render(<CardSkeleton />);
    expect(cardContainer.firstChild).toHaveClass('animate-pulse');
  });
});
