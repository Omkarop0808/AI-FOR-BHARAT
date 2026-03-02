# Internationalization (i18n) Implementation

This directory contains translation files for the CodePartner Web Dashboard.

## Supported Languages

- **English (en)**: Default and fallback language
- **Hindi (hi)**: हिन्दी
- **Tamil (ta)**: தமிழ்
- **Telugu (te)**: తెలుగు

## Directory Structure

```
locales/
├── en/
│   └── translation.json
├── hi/
│   └── translation.json
├── ta/
│   └── translation.json
└── te/
    └── translation.json
```

## Translation Namespaces

The translation files are organized into the following namespaces:

- **common**: Common UI elements (buttons, labels, actions)
- **auth**: Authentication-related text
- **sessions**: Coding sessions module
- **skills**: Skill progression module
- **risks**: Risk management module
- **insights**: Learning insights module
- **achievements**: Achievements module
- **settings**: Settings and preferences
- **productivity**: Productivity analytics
- **navigation**: Navigation menu items
- **errors**: Error messages
- **export**: Export functionality
- **sync**: Data synchronization
- **dateTime**: Date and time-related text

## Usage

### In Components

Use the `useLocale` hook for translations and formatting:

```typescript
import { useLocale } from '../hooks/useLocale';

function MyComponent() {
  const { t, formatDate, formatNumber } = useLocale();
  
  return (
    <div>
      <h1>{t('sessions.title')}</h1>
      <p>{formatDate(new Date())}</p>
      <p>{formatNumber(1234.56)}</p>
    </div>
  );
}
```

### Changing Language

Use the `changeLanguage` utility function:

```typescript
import { changeLanguage } from '../utils/languageDetection';

await changeLanguage('hi'); // Switch to Hindi
```

Or use the `LanguageSelector` component:

```typescript
import { LanguageSelector } from '../components/LanguageSelector';

function SettingsPage() {
  return (
    <div>
      <LanguageSelector onLanguageChange={(lang) => console.log('Language changed to:', lang)} />
    </div>
  );
}
```

## Formatting Functions

The `useLocale` hook provides locale-aware formatting functions:

- `formatDate(date, options?)`: Format dates
- `formatTime(date, options?)`: Format times
- `formatDateTime(date, options?)`: Format date and time
- `formatNumber(value, options?)`: Format numbers
- `formatDuration(seconds)`: Format duration (e.g., "2h 30m")
- `formatPercentage(value, decimals?)`: Format percentages
- `formatRelativeTime(date)`: Format relative time (e.g., "2 hours ago")

## Adding New Translations

1. Add the key to all four translation files (en, hi, ta, te)
2. Use the key in your component with the `t()` function
3. Test with all supported languages

Example:

```json
// en/translation.json
{
  "myFeature": {
    "title": "My Feature",
    "description": "This is my feature"
  }
}
```

```typescript
// In component
const { t } = useLocale();
<h1>{t('myFeature.title')}</h1>
```

## Translation Guidelines

1. **Keep keys descriptive**: Use clear, hierarchical keys (e.g., `sessions.viewDetails`)
2. **Use interpolation for dynamic values**: `"resultsCount": "{{count}} results found"`
3. **Maintain consistency**: Use the same terminology across all translations
4. **Test all languages**: Verify translations display correctly in all supported languages
5. **Fallback to English**: If a translation is missing, English will be used automatically

## Chart Labels and Legends

Chart components should use translated labels:

```typescript
const { t } = useLocale();

const chartData = {
  labels: [
    t('skills.codeQuality'),
    t('skills.testing'),
    t('skills.architecture'),
  ],
  // ...
};
```

## Date, Time, and Number Formatting

All date, time, and number formatting respects the selected locale:

```typescript
const { formatDate, formatNumber } = useLocale();

// Dates are formatted according to locale
formatDate(new Date()); // "Jan 15, 2024" (en) or "15 जन॰ 2024" (hi)

// Numbers use locale-specific formatting
formatNumber(1234.56); // "1,234.56" (en) or "1,234.56" (hi-IN)
```

## Language Detection

Language is detected in the following order:

1. User settings (from backend API)
2. localStorage (`preferredLanguage` key)
3. Default to English

The language preference is automatically saved to localStorage when changed.
