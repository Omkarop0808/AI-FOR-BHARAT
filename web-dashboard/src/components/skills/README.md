# Skills Module

This module contains components for displaying and tracking user skill progression across multiple dimensions.

## Components

### SkillDashboard

The main component that displays an overview of all skill metrics.

**Features:**
- Fetches skill metrics from API service automatically
- Displays overview cards for 5 skill dimensions:
  - Code Quality
  - Testing
  - Architecture
  - Security
  - Performance
- Shows current level (0-100) with visual progress bar
- Displays trend indicator (improving/stable/declining) with appropriate icon and color
- Responsive grid layout (1 column on mobile, 2 on tablet, 3 on desktop)
- Handles loading, error, and empty states gracefully
- Calculates trends automatically if not provided by API
- Fully internationalized with i18n support

**Requirements:** 4.1, 4.3

**Usage:**
```tsx
import { SkillDashboard } from './components/skills';

function SkillsPage() {
  return (
    <div className="container mx-auto p-6">
      <SkillDashboard />
    </div>
  );
}
```

**Props:**
None - the component fetches data automatically using the authenticated user's ID from the AuthContext.

**API Integration:**
The component uses `apiService.getSkillMetrics(userId)` to fetch skill data. The expected response format is:

```typescript
interface SkillData {
  codeQuality: SkillMetric[];
  testing: SkillMetric[];
  architecture: SkillMetric[];
  security: SkillMetric[];
  performance: SkillMetric[];
}

interface SkillMetric {
  userId: string;
  skillArea: 'code_quality' | 'testing' | 'architecture' | 'security' | 'performance';
  level: number; // 0-100
  timestamp: string; // ISO 8601
  evidence: string[];
  trend?: 'improving' | 'stable' | 'declining';
}
```

**Trend Calculation:**
If the `trend` field is not provided by the API, the component calculates it automatically:
- Compares the latest metric with the previous one
- If difference > 2 points: "improving" (green)
- If difference < -2 points: "declining" (red)
- Otherwise: "stable" (gray)

**States:**
1. **Loading:** Shows a spinner while fetching data
2. **Error:** Displays error message with details
3. **No Data:** Shows message when no skill data is available
4. **Success:** Displays skill cards in a responsive grid

**Styling:**
- Uses Tailwind CSS for styling
- Responsive breakpoints:
  - Mobile (<768px): 1 column
  - Tablet (768-1024px): 2 columns
  - Desktop (>1024px): 3 columns
- Color scheme:
  - Improving: Green (#10b981)
  - Stable: Gray (#6b7280)
  - Declining: Red (#ef4444)
  - Progress bar: Blue (#3b82f6)

**Internationalization:**
All text is internationalized using react-i18next. Translation keys are in the `skills` namespace:
- `skills.title` - Page title
- `skills.overview` - Overview description
- `skills.codeQuality` - Code Quality label
- `skills.testing` - Testing label
- `skills.architecture` - Architecture label
- `skills.security` - Security label
- `skills.performance` - Performance label
- `skills.level` - Level label
- `skills.improving` - Improving trend text
- `skills.stable` - Stable trend text
- `skills.declining` - Declining trend text
- `skills.outOf100` - "Out of 100" text
- `skills.noData` - No data message
- `skills.errorLoading` - Error loading message

## Example

See `src/examples/SkillDashboardExample.tsx` for a complete example with documentation.

## Testing

Unit tests are available in `SkillDashboard.test.tsx` (requires Vitest setup).

The tests cover:
- Loading state display
- Successful data fetching and rendering
- Trend indicator display
- Error handling
- Empty data handling
- Trend calculation when not provided
- All five skill dimensions display

## Future Enhancements

The following components will be added in subsequent tasks:
- **SkillChart:** Line chart showing skill progression over time (Task 9.2)
- **TimeRangeSelector:** Control for selecting time periods (Task 9.2)
- **SkillCard:** Enhanced individual skill metric card with more details

## Dependencies

- React 18
- react-i18next (internationalization)
- Tailwind CSS (styling)
- API Service (data fetching)
- Auth Context (user authentication)
- Toast Context (error notifications)
