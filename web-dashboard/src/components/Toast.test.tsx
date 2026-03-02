import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastContainer, ToastMessage } from './Toast'
import { I18nextProvider } from 'react-i18next'
import i18n from '../config/i18n.config'

describe('ToastContainer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders toast messages', () => {
    const messages: ToastMessage[] = [
      {
        id: '1',
        type: 'success',
        message: 'Success message',
      },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={vi.fn()} />
      </I18nextProvider>
    )

    expect(screen.getByText('Success message')).toBeInTheDocument()
  })

  it('renders multiple toast messages', () => {
    const messages: ToastMessage[] = [
      { id: '1', type: 'success', message: 'Success message' },
      { id: '2', type: 'error', message: 'Error message' },
      { id: '3', type: 'warning', message: 'Warning message' },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={vi.fn()} />
      </I18nextProvider>
    )

    expect(screen.getByText('Success message')).toBeInTheDocument()
    expect(screen.getByText('Error message')).toBeInTheDocument()
    expect(screen.getByText('Warning message')).toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup({ delay: null })
    const onClose = vi.fn()
    const messages: ToastMessage[] = [
      { id: '1', type: 'success', message: 'Success message' },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={onClose} />
      </I18nextProvider>
    )

    const closeButton = screen.getByLabelText(/close/i)
    await user.click(closeButton)

    // Wait for animation
    vi.advanceTimersByTime(300)

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith('1')
    })
  })

  it('auto-dismisses success messages after 3 seconds', async () => {
    const onClose = vi.fn()
    const messages: ToastMessage[] = [
      { id: '1', type: 'success', message: 'Success message' },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={onClose} />
      </I18nextProvider>
    )

    expect(screen.getByText('Success message')).toBeInTheDocument()

    // Fast-forward time by 3 seconds
    vi.advanceTimersByTime(3000)

    // Wait for animation
    vi.advanceTimersByTime(300)

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith('1')
    })
  })

  it('does not auto-dismiss error messages', async () => {
    const onClose = vi.fn()
    const messages: ToastMessage[] = [
      { id: '1', type: 'error', message: 'Error message' },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={onClose} />
      </I18nextProvider>
    )

    expect(screen.getByText('Error message')).toBeInTheDocument()

    // Fast-forward time by 5 seconds
    vi.advanceTimersByTime(5000)

    // Error message should still be visible
    expect(screen.getByText('Error message')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('renders action button when provided', () => {
    const action = {
      label: 'Retry',
      onClick: vi.fn(),
    }
    const messages: ToastMessage[] = [
      {
        id: '1',
        type: 'error',
        message: 'Error message',
        action,
      },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={vi.fn()} />
      </I18nextProvider>
    )

    expect(screen.getByText('Retry')).toBeInTheDocument()
  })

  it('calls action onClick when action button is clicked', async () => {
    const user = userEvent.setup({ delay: null })
    const onClick = vi.fn()
    const action = {
      label: 'Retry',
      onClick,
    }
    const messages: ToastMessage[] = [
      {
        id: '1',
        type: 'error',
        message: 'Error message',
        action,
      },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={vi.fn()} />
      </I18nextProvider>
    )

    const actionButton = screen.getByText('Retry')
    await user.click(actionButton)

    expect(onClick).toHaveBeenCalled()
  })

  it('respects custom duration for success messages', async () => {
    const onClose = vi.fn()
    const messages: ToastMessage[] = [
      {
        id: '1',
        type: 'success',
        message: 'Success message',
        duration: 5000, // 5 seconds
      },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={onClose} />
      </I18nextProvider>
    )

    // Fast-forward by 3 seconds (default duration)
    vi.advanceTimersByTime(3000)
    expect(onClose).not.toHaveBeenCalled()

    // Fast-forward by 2 more seconds (total 5 seconds)
    vi.advanceTimersByTime(2000)

    // Wait for animation
    vi.advanceTimersByTime(300)

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith('1')
    })
  })

  it('does not auto-dismiss when duration is 0', async () => {
    const onClose = vi.fn()
    const messages: ToastMessage[] = [
      {
        id: '1',
        type: 'success',
        message: 'Success message',
        duration: 0,
      },
    ]

    render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={onClose} />
      </I18nextProvider>
    )

    // Fast-forward by 10 seconds
    vi.advanceTimersByTime(10000)

    // Should not auto-dismiss
    expect(screen.getByText('Success message')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('applies correct styling for different toast types', () => {
    const messages: ToastMessage[] = [
      { id: '1', type: 'success', message: 'Success' },
      { id: '2', type: 'error', message: 'Error' },
      { id: '3', type: 'warning', message: 'Warning' },
      { id: '4', type: 'info', message: 'Info' },
    ]

    const { container } = render(
      <I18nextProvider i18n={i18n}>
        <ToastContainer messages={messages} onClose={vi.fn()} />
      </I18nextProvider>
    )

    // Check that different background colors are applied
    expect(container.querySelector('.bg-green-50')).toBeInTheDocument()
    expect(container.querySelector('.bg-red-50')).toBeInTheDocument()
    expect(container.querySelector('.bg-yellow-50')).toBeInTheDocument()
    expect(container.querySelector('.bg-blue-50')).toBeInTheDocument()
  })
})
