import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MultiSelect, MultiSelectOption } from './MultiSelect'

// Mock i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('MultiSelect', () => {
  const mockOptions: MultiSelectOption[] = [
    { value: 'critical', label: 'Critical' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ]

  it('renders with placeholder', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={mockOptions}
        value={[]}
        onChange={onChange}
        placeholder="Select severity"
      />
    )
    
    const button = screen.getByLabelText('Select severity')
    expect(button).toBeDefined()
  })

  it('displays selected count when items are selected', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={mockOptions}
        value={['critical', 'high']}
        onChange={onChange}
      />
    )
    
    expect(screen.getByText('2')).toBeDefined()
  })

  it('opens dropdown when button is clicked', () => {
    const onChange = vi.fn()
    render(<MultiSelect options={mockOptions} value={[]} onChange={onChange} />)
    
    const button = screen.getByRole('button')
    fireEvent.click(button)
    
    // Check for options
    expect(screen.getByText('Critical')).toBeDefined()
    expect(screen.getByText('High')).toBeDefined()
    expect(screen.getByText('Medium')).toBeDefined()
    expect(screen.getByText('Low')).toBeDefined()
  })

  it('toggles option selection when checkbox is clicked', () => {
    const onChange = vi.fn()
    render(<MultiSelect options={mockOptions} value={[]} onChange={onChange} />)
    
    const button = screen.getByRole('button')
    fireEvent.click(button)
    
    const criticalCheckbox = screen.getByLabelText('Critical')
    fireEvent.click(criticalCheckbox)
    
    expect(onChange).toHaveBeenCalledWith(['critical'])
  })

  it('removes option when already selected option is clicked', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={mockOptions}
        value={['critical', 'high']}
        onChange={onChange}
      />
    )
    
    const button = screen.getByRole('button')
    fireEvent.click(button)
    
    const criticalCheckbox = screen.getByLabelText('Critical')
    fireEvent.click(criticalCheckbox)
    
    expect(onChange).toHaveBeenCalledWith(['high'])
  })

  it('selects all options when select all is clicked', () => {
    const onChange = vi.fn()
    render(<MultiSelect options={mockOptions} value={[]} onChange={onChange} />)
    
    const button = screen.getByRole('button')
    fireEvent.click(button)
    
    const selectAllButton = screen.getByText('common.selectAll')
    fireEvent.click(selectAllButton)
    
    expect(onChange).toHaveBeenCalledWith(['critical', 'high', 'medium', 'low'])
  })

  it('deselects all options when deselect all is clicked', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={mockOptions}
        value={['critical', 'high']}
        onChange={onChange}
      />
    )
    
    const button = screen.getByRole('button')
    fireEvent.click(button)
    
    const deselectAllButton = screen.getByText('common.deselectAll')
    fireEvent.click(deselectAllButton)
    
    expect(onChange).toHaveBeenCalledWith([])
  })

  it('closes dropdown when apply button is clicked', () => {
    const onChange = vi.fn()
    render(<MultiSelect options={mockOptions} value={[]} onChange={onChange} />)
    
    const button = screen.getByRole('button')
    fireEvent.click(button)
    
    expect(screen.getByText('Critical')).toBeDefined()
    
    const applyButton = screen.getByText('common.apply')
    fireEvent.click(applyButton)
    
    // Dropdown should be closed
    expect(screen.queryByText('Critical')).toBeNull()
  })

  it('displays "Select All" when all options are selected', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={mockOptions}
        value={['critical', 'high', 'medium', 'low']}
        onChange={onChange}
      />
    )
    
    expect(screen.getByText('common.selectAll')).toBeDefined()
  })

  it('displays single option label when only one is selected', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={mockOptions}
        value={['critical']}
        onChange={onChange}
      />
    )
    
    expect(screen.getByText('Critical')).toBeDefined()
  })

  it('displays count when multiple options are selected', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={mockOptions}
        value={['critical', 'high', 'medium']}
        onChange={onChange}
      />
    )
    
    expect(screen.getByText(/3.*common.filter/)).toBeDefined()
  })

  it('shows checkboxes as checked for selected options', () => {
    const onChange = vi.fn()
    render(
      <MultiSelect
        options={mockOptions}
        value={['critical', 'high']}
        onChange={onChange}
      />
    )
    
    const button = screen.getByRole('button')
    fireEvent.click(button)
    
    const criticalCheckbox = screen.getByLabelText('Critical') as HTMLInputElement
    const highCheckbox = screen.getByLabelText('High') as HTMLInputElement
    const mediumCheckbox = screen.getByLabelText('Medium') as HTMLInputElement
    
    expect(criticalCheckbox.checked).toBe(true)
    expect(highCheckbox.checked).toBe(true)
    expect(mediumCheckbox.checked).toBe(false)
  })

  it('applies custom className', () => {
    const onChange = vi.fn()
    const { container } = render(
      <MultiSelect
        options={mockOptions}
        value={[]}
        onChange={onChange}
        className="custom-class"
      />
    )
    
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper.className).toContain('custom-class')
  })

  it('closes dropdown when clicking outside', () => {
    const onChange = vi.fn()
    render(
      <div>
        <div data-testid="outside">Outside</div>
        <MultiSelect options={mockOptions} value={[]} onChange={onChange} />
      </div>
    )
    
    const button = screen.getByRole('button')
    fireEvent.click(button)
    
    expect(screen.getByText('Critical')).toBeDefined()
    
    const outside = screen.getByTestId('outside')
    fireEvent.mouseDown(outside)
    
    // Dropdown should be closed
    expect(screen.queryByText('Critical')).toBeNull()
  })
})
