import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { RangeSlider } from './RangeSlider'

// Mock i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('RangeSlider', () => {
  it('renders with min and max values', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 0, max: 100 }}
        onChange={onChange}
      />
    )
    
    expect(screen.getAllByText('0')).toBeDefined()
    expect(screen.getAllByText('100')).toBeDefined()
  })

  it('displays current range values', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 20, max: 80 }}
        onChange={onChange}
      />
    )
    
    expect(screen.getAllByText('20')).toBeDefined()
    expect(screen.getAllByText('80')).toBeDefined()
  })

  it('displays label when provided', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 0, max: 100 }}
        onChange={onChange}
        label="Duration (minutes)"
      />
    )
    
    expect(screen.getByText('Duration (minutes)')).toBeDefined()
  })

  it('calls onChange when min slider is moved', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 0, max: 100 }}
        onChange={onChange}
      />
    )
    
    const sliders = screen.getAllByRole('slider')
    const minSlider = sliders[0]
    
    fireEvent.change(minSlider, { target: { value: '30' } })
    
    expect(onChange).toHaveBeenCalledWith({ min: 30, max: 100 })
  })

  it('calls onChange when max slider is moved', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 0, max: 100 }}
        onChange={onChange}
      />
    )
    
    const sliders = screen.getAllByRole('slider')
    const maxSlider = sliders[1]
    
    fireEvent.change(maxSlider, { target: { value: '70' } })
    
    expect(onChange).toHaveBeenCalledWith({ min: 0, max: 70 })
  })

  it('prevents min from exceeding max', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 20, max: 50 }}
        onChange={onChange}
      />
    )
    
    const sliders = screen.getAllByRole('slider')
    const minSlider = sliders[0]
    
    // Try to set min to 80 (which is > max of 50)
    fireEvent.change(minSlider, { target: { value: '80' } })
    
    // Min should be capped at max
    expect(onChange).toHaveBeenCalledWith({ min: 50, max: 50 })
  })

  it('prevents max from going below min', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 50, max: 80 }}
        onChange={onChange}
      />
    )
    
    const sliders = screen.getAllByRole('slider')
    const maxSlider = sliders[1]
    
    // Try to set max to 20 (which is < min of 50)
    fireEvent.change(maxSlider, { target: { value: '20' } })
    
    // Max should be capped at min
    expect(onChange).toHaveBeenCalledWith({ min: 50, max: 50 })
  })

  it('shows clear button when values differ from defaults', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 20, max: 80 }}
        onChange={onChange}
      />
    )
    
    expect(screen.getByText('common.clear')).toBeDefined()
  })

  it('does not show clear button when values are at defaults', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 0, max: 100 }}
        onChange={onChange}
      />
    )
    
    expect(screen.queryByText('common.clear')).toBeNull()
  })

  it('resets to default values when clear is clicked', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 20, max: 80 }}
        onChange={onChange}
      />
    )
    
    const clearButton = screen.getByText('common.clear')
    fireEvent.click(clearButton)
    
    expect(onChange).toHaveBeenCalledWith({ min: 0, max: 100 })
  })

  it('formats values using custom formatter', () => {
    const onChange = vi.fn()
    const formatValue = (v: number) => `${v} min`
    
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 20, max: 80 }}
        onChange={onChange}
        formatValue={formatValue}
      />
    )
    
    expect(screen.getAllByText('20 min')).toBeDefined()
    expect(screen.getAllByText('80 min')).toBeDefined()
  })

  it('uses custom step value', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 0, max: 100 }}
        onChange={onChange}
        step={5}
      />
    )
    
    const sliders = screen.getAllByRole('slider')
    const minSlider = sliders[0] as HTMLInputElement
    
    expect(minSlider.step).toBe('5')
  })

  it('updates local value when prop value changes', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 20, max: 80 }}
        onChange={onChange}
      />
    )
    
    expect(screen.getAllByText('20')).toBeDefined()
    
    rerender(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 30, max: 70 }}
        onChange={onChange}
      />
    )
    
    expect(screen.getAllByText('30')).toBeDefined()
    expect(screen.getAllByText('70')).toBeDefined()
  })

  it('applies custom className', () => {
    const onChange = vi.fn()
    const { container } = render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 0, max: 100 }}
        onChange={onChange}
        className="custom-class"
      />
    )
    
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper.className).toContain('custom-class')
  })

  it('has accessible labels for sliders', () => {
    const onChange = vi.fn()
    render(
      <RangeSlider
        min={0}
        max={100}
        value={{ min: 0, max: 100 }}
        onChange={onChange}
        label="Duration"
      />
    )
    
    expect(screen.getByLabelText('Duration minimum')).toBeDefined()
    expect(screen.getByLabelText('Duration maximum')).toBeDefined()
  })
})
