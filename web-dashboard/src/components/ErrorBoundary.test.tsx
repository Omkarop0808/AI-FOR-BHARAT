import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ErrorBoundary from './ErrorBoundary'
import { I18nextProvider } from 'react-i18next'
import i18n from '../config/i18n.config'

// Component that throws an error
function BuggyComponent() {
  throw new Error('Test error')
}

// Component that works fine
function WorkingComponent() {
  return <div>Working component</div>
}

describe('ErrorBoundary', () => {
  it('renders children when there is no error', () => {
    render(
      <I18nextProvider i18n={i18n}>
        <ErrorBoundary>
          <WorkingComponent />
        </ErrorBoundary>
      </I18nextProvider>
    )

    expect(screen.getByText('Working component')).toBeInTheDocument()
  })

  it('renders error fallback when child component throws', () => {
    // Suppress console.error for this test
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <I18nextProvider i18n={i18n}>
        <ErrorBoundary>
          <BuggyComponent />
        </ErrorBoundary>
      </I18nextProvider>
    )

    // Should show error message
    expect(screen.getByText(/unexpected error/i)).toBeInTheDocument()

    // Should show retry button
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()

    // Should log error to console
    expect(consoleSpy).toHaveBeenCalled()

    consoleSpy.mockRestore()
  })

  it('calls onError callback when error occurs', () => {
    const onError = vi.fn()
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <I18nextProvider i18n={i18n}>
        <ErrorBoundary onError={onError}>
          <BuggyComponent />
        </ErrorBoundary>
      </I18nextProvider>
    )

    expect(onError).toHaveBeenCalled()
    expect(onError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        componentStack: expect.any(String),
      })
    )

    consoleSpy.mockRestore()
  })

  it('retries rendering when retry button is clicked', async () => {
    const user = userEvent.setup()
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const { rerender } = render(
      <I18nextProvider i18n={i18n}>
        <ErrorBoundary>
          <BuggyComponent />
        </ErrorBoundary>
      </I18nextProvider>
    )

    // Should show error fallback
    expect(screen.getByText(/unexpected error/i)).toBeInTheDocument()

    // Click retry button
    const retryButton = screen.getByRole('button', { name: /retry/i })
    await user.click(retryButton)

    // Error should be thrown again (since BuggyComponent always throws)
    expect(screen.getByText(/unexpected error/i)).toBeInTheDocument()

    consoleSpy.mockRestore()
  })

  it('renders custom fallback when provided', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const customFallback = <div>Custom error message</div>

    render(
      <I18nextProvider i18n={i18n}>
        <ErrorBoundary fallback={customFallback}>
          <BuggyComponent />
        </ErrorBoundary>
      </I18nextProvider>
    )

    expect(screen.getByText('Custom error message')).toBeInTheDocument()
    expect(screen.queryByText(/unexpected error/i)).not.toBeInTheDocument()

    consoleSpy.mockRestore()
  })
})
