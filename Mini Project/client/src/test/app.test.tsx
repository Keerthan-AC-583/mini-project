import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { LoginPage } from '../pages/LoginPage';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

describe('Frontend Baseline Test Suite', () => {
  it('renders a sample component correctly', () => {
    render(<div data-testid="bmsce-badge">Campus Connect BMSCE</div>);
    const badge = screen.getByTestId('bmsce-badge');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('Campus Connect BMSCE');
  });

  it('renders LoginPage without crashing', () => {
    render(
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Sign In to Campus Connect')).toBeInTheDocument();
    expect(screen.getByText('BMSCE Email Address')).toBeInTheDocument();
  });
});
