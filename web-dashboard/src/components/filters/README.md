# Filter Components

Reusable filtering and search components for the Web Dashboard. These components are used across multiple modules (sessions, skills, risks) for filtering data.

## Components

### SearchInput

A debounced search input component that delays onChange calls to reduce unnecessary updates.

**Features:**
- 300ms debounce delay (configurable)
- Clear button when value is not empty
- Search icon
- Accessible with ARIA labels
- Internationalized

**Props:**
```typescript
interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  debounceMs?: number  // Default: 300
  className?: string
}
```

**Usage:**
```tsx
import { SearchInput } from '@/components/filters'

<SearchInput
  value={searchTerm}
  onChange={setSearchTerm}
  placeholder="Search sessions..."
/>
```

**Requirements:** 3.1

---

### DateRangePicker

A date range picker component with preset options and custom date selection.

**Features:**
- Preset buttons (Today, Yesterday, Last Week, Last Month)
- Custom date range selection
- Clear functionality
- Dropdown interface
- Accessible with ARIA labels
- Internationalized

**Props:**
```typescript
interface DateRangePickerProps {
  value: { start: Date | null; end: Date | null }
  onChange: (range: { start: Date | null; end: Date | null }) => void
  className?: string
  minDate?: Date
  maxDate?: Date
}
```

**Usage:**
```tsx
import { DateRangePicker } from '@/components/filters'

<DateRangePicker
  value={dateRange}
  onChange={setDateRange}
/>
```

**Requirements:** 3.3

---

### MultiSelect

A multi-select dropdown component for category filtering.

**Features:**
- Multiple option selection
- Select All / Deselect All buttons
- Selected count badge
- Checkbox interface
- Click outside to close
- Accessible with ARIA labels
- Internationalized

**Props:**
```typescript
interface MultiSelectProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (selected: string[]) => void
  placeholder?: string
  className?: string
  maxHeight?: string  // Default: '300px'
}

interface MultiSelectOption {
  value: string
  label: string
}
```

**Usage:**
```tsx
import { MultiSelect } from '@/components/filters'

const severityOptions = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

<MultiSelect
  options={severityOptions}
  value={selectedSeverities}
  onChange={setSelectedSeverities}
  placeholder="Filter by severity"
/>
```

**Requirements:** 3.1, 3.3, 3.4

---

### RangeSlider

A dual-handle range slider component for numeric range filtering.

**Features:**
- Dual sliders for min/max selection
- Visual range indicator
- Value labels
- Clear functionality
- Custom value formatting
- Accessible with ARIA labels
- Internationalized

**Props:**
```typescript
interface RangeSliderProps {
  min: number
  max: number
  value: { min: number; max: number }
  onChange: (range: { min: number; max: number }) => void
  step?: number  // Default: 1
  label?: string
  formatValue?: (value: number) => string
  className?: string
}
```

**Usage:**
```tsx
import { RangeSlider } from '@/components/filters'

<RangeSlider
  min={0}
  max={180}
  value={durationRange}
  onChange={setDurationRange}
  label="Duration (minutes)"
  formatValue={(v) => `${v} min`}
/>
```

**Requirements:** 3.4

---

## Testing

Unit tests are provided for all components. To run tests:

```bash
npm test -- src/components/filters --run
```

**Note:** Requires Vitest and React Testing Library to be configured (Task 1.1).

## Styling

All components use Tailwind CSS for styling and follow the design system:
- Blue color scheme (#2563eb)
- Consistent spacing and sizing
- Hover and focus states
- Responsive design
- Accessibility compliance

## Internationalization

All components use react-i18next for translations. Required translation keys:
- `common.search`
- `common.clear`
- `common.apply`
- `common.filter`
- `common.selectAll`
- `common.deselectAll`
- `sessions.dateRange`
- `dateTime.today`
- `dateTime.yesterday`
- `dateTime.lastWeek`
- `dateTime.lastMonth`
- `dateTime.from`
- `dateTime.to`

## Accessibility

All components follow WCAG 2.1 AA guidelines:
- Keyboard navigation support
- ARIA labels and roles
- Focus indicators
- Screen reader support
- Sufficient color contrast

## Browser Support

Components are tested and supported in:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
