import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { DateRangePicker } from './DateRangePicker'

// Mock i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('DateRangePicker', () => {
  it('renders with default state', () => {
    const onChange = vi.fn()
    render(<DateRangePicker value={{ start: null, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    expect(button).toBeDefined()
  })

  it('displays selected date range', () => {
    const onChange = vi.fn()
    const start = new Date('2024-01-01')
    const end = new Date('2024-01-31')
    
    render(<DateRangePicker value={{ start, end }} onChange={onChange} />)
    
    expect(screen.getByText(/2024-01-01.*2024-01-31/)).toBeDefined()
  })

  it('opens dropdown when button is clicked', () => {
    const onChange = vi.fn()
    render(<DateRangePicker value={{ start: null, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    // Check for preset buttons
    expect(screen.getByText('dateTime.today')).toBeDefined()
    expect(screen.getByText('dateTime.yesterday')).toBeDefined()
    expect(screen.getByText('dateTime.lastWeek')).toBeDefined()
    expect(screen.getByText('dateTime.lastMonth')).toBeDefined()
  })

  it('closes dropdown when apply button is clicked', () => {
    const onChange = vi.fn()
    render(<DateRangePicker value={{ start: null, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    const applyButton = screen.getByText('common.apply')
    fireEvent.click(applyButton)
    
    // Dropdown should be closed (preset buttons not visible)
    expect(screen.queryByText('dateTime.today')).toBeNull()
  })

  it('calls onChange when start date is selected', () => {
    const onChange = vi.fn()
    render(<DateRangePicker value={{ start: null, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    const startInput = screen.getByLabelText('dateTime.from')
    fireEvent.change(startInput, { target: { value: '2024-01-01' } })
    
    expect(onChange).toHaveBeenCalledWith({
      start: new Date('2024-01-01'),
      end: null,
    })
  })

  it('calls onChange when end date is selected', () => {
    const onChange = vi.fn()
    const start = new Date('2024-01-01')
    
    render(<DateRangePicker value={{ start, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    const endInput = screen.getByLabelText('dateTime.to')
    fireEvent.change(endInput, { target: { value: '2024-01-31' } })
    
    expect(onChange).toHaveBeenCalledWith({
      start,
      end: new Date('2024-01-31'),
    })
  })

  it('clears date range when clear button is clicked', () => {
    const onChange = vi.fn()
    const start = new Date('2024-01-01')
    const end = new Date('2024-01-31')
    
    render(<DateRangePicker value={{ start, end }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    const clearButton = screen.getByText('common.clear')
    fireEvent.click(clearButton)
    
    expect(onChange).toHaveBeenCalledWith({ start: null, end: null })
  })

  it('sets today preset correctly', () => {
    const onChange = vi.fn()
    render(<DateRangePicker value={{ start: null, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    const todayButton = screen.getByText('dateTime.today')
    fireEvent.click(todayButton)
    
    expect(onChange).toHaveBeenCalled()
    const call = onChange.mock.calls[0][0]
    expect(call.start).toBeInstanceOf(Date)
    expect(call.end).toBeInstanceOf(Date)
    
    // Both should be today
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    expect(call.start?.getTime()).toBe(today.getTime())
    expect(call.end?.getTime()).toBe(today.getTime())
  })

  it('sets yesterday preset correctly', () => {
    const onChange = vi.fn()
    render(<DateRangePicker value={{ start: null, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    const yesterdayButton = screen.getByText('dateTime.yesterday')
    fireEvent.click(yesterdayButton)
    
    expect(onChange).toHaveBeenCalled()
    const call = onChange.mock.calls[0][0]
    
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    yesterday.setHours(0, 0, 0, 0)
    
    expect(call.start?.getTime()).toBe(yesterday.getTime())
    expect(call.end?.getTime()).toBe(yesterday.getTime())
  })

  it('sets last week preset correctly', () => {
    const onChange = vi.fn()
    render(<DateRangePicker value={{ start: null, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    const lastWeekButton = screen.getByText('dateTime.lastWeek')
    fireEvent.click(lastWeekButton)
    
    expect(onChange).toHaveBeenCalled()
    const call = onChange.mock.calls[0][0]
    
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const weekAgo = new Date(today)
    weekAgo.setDate(weekAgo.getDate() - 7)
    
    expect(call.start?.getTime()).toBe(weekAgo.getTime())
    expect(call.end?.getTime()).toBe(today.getTime())
  })

  it('sets last month preset correctly', () => {
    const onChange = vi.fn()
    render(<DateRangePicker value={{ start: null, end: null }} onChange={onChange} />)
    
    const button = screen.getByLabelText('sessions.dateRange')
    fireEvent.click(button)
    
    const lastMonthButton = screen.getByText('dateTime.lastMonth')
    fireEvent.click(lastMonthButton)
    
    expect(onChange).toHaveBeenCalled()
    const call = onChange.mock.calls[0][0]
    
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const monthAgo = new Date(today)
    monthAgo.setMonth(monthAgo.getMonth() - 1)
    
    expect(call.start?.getTime()).toBe(monthAgo.getTime())
    expect(call.end?.getTime()).toBe(today.getTime())
  })

  it('applies custom className', () => {
    const onChange = vi.fn()
    const { container } = render(
      <DateRangePicker
        value={{ start: null, end: null }}
        onChange={onChange}
        className="custom-class"
      />
    )
    
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper.className).toContain('custom-class')
  })
})
