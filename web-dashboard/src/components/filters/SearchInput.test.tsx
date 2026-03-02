import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SearchInput } from './SearchInput'

// Mock i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('SearchInput', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders with placeholder', () => {
    const onChange = vi.fn()
    render(<SearchInput value="" onChange={onChange} placeholder="Search sessions" />)
    
    const input = screen.getByPlaceholderText('Search sessions')
    expect(input).toBeDefined()
  })

  it('displays the current value', () => {
    const onChange = vi.fn()
    render(<SearchInput value="test query" onChange={onChange} />)
    
    const input = screen.getByDisplayValue('test query')
    expect(input).toBeDefined()
  })

  it('debounces onChange calls by 300ms', async () => {
    const onChange = vi.fn()
    render(<SearchInput value="" onChange={onChange} debounceMs={300} />)
    
    const input = screen.getByRole('textbox')
    
    // Type multiple characters quickly
    fireEvent.change(input, { target: { value: 't' } })
    fireEvent.change(input, { target: { value: 'te' } })
    fireEvent.change(input, { target: { value: 'tes' } })
    fireEvent.change(input, { target: { value: 'test' } })
    
    // onChange should not be called immediately
    expect(onChange).not.toHaveBeenCalled()
    
    // Fast-forward time by 300ms
    vi.advanceTimersByTime(300)
    
    // Now onChange should be called once with the final value
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith('test')
    })
  })

  it('shows clear button when value is not empty', () => {
    const onChange = vi.fn()
    render(<SearchInput value="test" onChange={onChange} />)
    
    const clearButton = screen.getByLabelText('common.clear')
    expect(clearButton).toBeDefined()
  })

  it('does not show clear button when value is empty', () => {
    const onChange = vi.fn()
    render(<SearchInput value="" onChange={onChange} />)
    
    const clearButton = screen.queryByLabelText('common.clear')
    expect(clearButton).toBeNull()
  })

  it('clears the input when clear button is clicked', async () => {
    const onChange = vi.fn()
    render(<SearchInput value="test" onChange={onChange} />)
    
    const clearButton = screen.getByLabelText('common.clear')
    fireEvent.click(clearButton)
    
    // onChange should be called immediately with empty string
    expect(onChange).toHaveBeenCalledWith('')
  })

  it('updates local value when prop value changes', () => {
    const onChange = vi.fn()
    const { rerender } = render(<SearchInput value="initial" onChange={onChange} />)
    
    expect(screen.getByDisplayValue('initial')).toBeDefined()
    
    rerender(<SearchInput value="updated" onChange={onChange} />)
    
    expect(screen.getByDisplayValue('updated')).toBeDefined()
  })

  it('applies custom className', () => {
    const onChange = vi.fn()
    const { container } = render(
      <SearchInput value="" onChange={onChange} className="custom-class" />
    )
    
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper.className).toContain('custom-class')
  })

  it('uses custom debounce time', async () => {
    const onChange = vi.fn()
    render(<SearchInput value="" onChange={onChange} debounceMs={500} />)
    
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'test' } })
    
    // Should not be called after 300ms
    vi.advanceTimersByTime(300)
    expect(onChange).not.toHaveBeenCalled()
    
    // Should be called after 500ms
    vi.advanceTimersByTime(200)
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith('test')
    })
  })

  it('cancels pending debounce when component unmounts', () => {
    const onChange = vi.fn()
    const { unmount } = render(<SearchInput value="" onChange={onChange} />)
    
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'test' } })
    
    // Unmount before debounce completes
    unmount()
    
    // Fast-forward time
    vi.advanceTimersByTime(300)
    
    // onChange should not be called
    expect(onChange).not.toHaveBeenCalled()
  })
})
