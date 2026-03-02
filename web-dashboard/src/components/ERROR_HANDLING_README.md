# Error Handling Components

This directory contains error handling and user feedback components for the Web Dashboard.

## Components

### ErrorBoundary

A React error boundary component that catches JavaScript errors in child components and displays a fallback UI.

**Features:**
- Catches React errors in child component tree
- Displays user-friendly error message
- Provides retry button for recoverable errors (Requirement 14.3)
- Logs errors to console for debugging (Requirement 14.4)
- Shows detailed error info in development mode
- Includes help link for additional guidance (Requirement 14.7)

**Usage:**

```tsx
import ErrorBoundary from './components/ErrorBoundary'

function App() {
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // Optional: Send error to logging service
        console.error('Error caught:', error, errorInfo)
      }}
    >
      <YourComponent />
    </ErrorBoundary>
  )
}
```

**Custom Fallback:**

```tsx
<ErrorBoundary
  fallback={
    <div>
      <h1>Something went wrong</h1>
      <button onClick={() => window.location.reload()}>
        Reload Page
      </button>
    </div>
  }
>
  <YourComponent />
</ErrorBoundary>
```

### Toast

A toast notification component for displaying success, error, warning, and info messages.

**Features:**
- Four types: success, error, warning, info
- Auto-dismiss for success messages after 3 seconds (Requirement 14.6)
- Manual dismiss for error messages
- Optional action button for retry functionality (Requirement 14.3)
- Smooth slide-in/slide-out animations
- Accessible with ARIA attributes
- Customizable position

**Usage with Context:**

```tsx
import { useToastContext } from './contexts/ToastContext'

function MyComponent() {
  const toast = useToastContext()

  const handleSuccess = () => {
    // Auto-dismisses after 3 seconds
    toast.success('Operation completed successfully!')
  }

  const handleError = () => {
    // Stays visible until manually dismissed
    toast.error('Network error occurred', {
      duration: 0, // Don't auto-dismiss
      action: {
        label: 'Retry',
        onClick: () => {
          // Retry logic here
          console.log('Retrying...')
        }
      }
    })
  }

  const handleWarning = () => {
    toast.warning('This is a warning')
  }

  const handleInfo = () => {
    toast.info('This is informational')
  }

  return (
    <div>
      <button onClick={handleSuccess}>Success</button>
      <button onClick={handleError}>Error</button>
      <button onClick={handleWarning}>Warning</button>
      <button onClick={handleInfo}>Info</button>
    </div>
  )
}
```

**Direct Usage (without context):**

```tsx
import { useToast } from './hooks/useToast'
import { ToastContainer } from './components/Toast'

function MyComponent() {
  const { messages, removeToast, success, error } = useToast()

  return (
    <div>
      <button onClick={() => success('Success!')}>
        Show Success
      </button>
      <button onClick={() => error('Error!')}>
        Show Error
      </button>
      
      <ToastContainer 
        messages={messages} 
        onClose={removeToast}
        position="top-right"
      />
    </div>
  )
}
```

## Setup

### 1. Wrap your app with ToastProvider

```tsx
import { ToastProvider } from './contexts/ToastContext'

function App() {
  return (
    <ToastProvider position="top-right">
      <YourApp />
    </ToastProvider>
  )
}
```

### 2. Wrap components with ErrorBoundary

```tsx
import ErrorBoundary from './components/ErrorBoundary'

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <YourApp />
      </ToastProvider>
    </ErrorBoundary>
  )
}
```

## Toast Positions

Available positions for ToastContainer:
- `top-right` (default)
- `top-left`
- `top-center`
- `bottom-right`
- `bottom-left`
- `bottom-center`

## Requirements Validation

### Requirement 14.1: User-Friendly Error Messages
- ✅ ErrorBoundary displays user-friendly error messages
- ✅ Toast component shows clear, actionable messages
- ✅ No raw error codes or stack traces shown to users (only in dev mode)

### Requirement 14.3: Retry Buttons for Recoverable Errors
- ✅ ErrorBoundary includes retry button in fallback UI
- ✅ Toast supports optional action button for retry functionality
- ✅ Both components handle retry logic appropriately

### Requirement 14.5: Success Confirmation Messages
- ✅ Toast component displays success messages
- ✅ Success messages are visually distinct (green color)

### Requirement 14.6: Auto-Dismiss Success Messages
- ✅ Success messages auto-dismiss after 3 seconds
- ✅ Configurable duration for other message types
- ✅ Smooth fade-out animation

## Examples

See `src/examples/ErrorHandlingExample.tsx` for a complete working example demonstrating:
- All toast types (success, error, warning, info)
- ErrorBoundary with retry functionality
- Integration with i18n for multilingual support
- Best practices for error handling

## Testing

To test the components:

1. Run the example:
```bash
npm run dev
```

2. Navigate to the error handling example page

3. Test toast notifications:
   - Click "Show Success" - should auto-dismiss after 3 seconds
   - Click "Show Error" - should stay visible with retry button
   - Click "Show Warning" - should display warning message
   - Click "Show Info" - should display info message

4. Test ErrorBoundary:
   - Click "Trigger Error" - should catch error and show fallback UI
   - Click "Retry" in fallback UI - should attempt to re-render component
   - Check browser console - should see error logged

## Accessibility

Both components follow accessibility best practices:

- **ErrorBoundary:**
  - Semantic HTML structure
  - Keyboard accessible retry button
  - Focus management

- **Toast:**
  - ARIA live regions for screen reader announcements
  - `aria-live="assertive"` for errors
  - `aria-live="polite"` for other messages
  - Keyboard accessible close buttons
  - Sufficient color contrast

## Styling

Components use Tailwind CSS for styling. Customize by:

1. Modifying Tailwind classes in component files
2. Extending Tailwind config for custom colors
3. Overriding CSS animations in `index.css`

## Integration with API Service

Example of using toast with API calls:

```tsx
import { useToastContext } from './contexts/ToastContext'
import { apiService } from './services/api.service'

function MyComponent() {
  const toast = useToastContext()

  const fetchData = async () => {
    try {
      const data = await apiService.getSessions()
      toast.success('Data loaded successfully!')
      return data
    } catch (error) {
      toast.error('Failed to load data', {
        action: {
          label: 'Retry',
          onClick: fetchData
        }
      })
    }
  }

  return <button onClick={fetchData}>Load Data</button>
}
```

## Best Practices

1. **Use ErrorBoundary at strategic points:**
   - Wrap entire app for global error catching
   - Wrap individual features for isolated error handling
   - Provide custom fallbacks for critical sections

2. **Toast message guidelines:**
   - Keep messages concise and actionable
   - Use success for confirmations
   - Use error for failures with retry option
   - Use warning for potential issues
   - Use info for neutral notifications

3. **Error logging:**
   - Always log errors to console in development
   - Consider sending errors to logging service in production
   - Include relevant context (user ID, action, timestamp)

4. **Accessibility:**
   - Ensure sufficient color contrast
   - Provide keyboard navigation
   - Use appropriate ARIA attributes
   - Test with screen readers

## Troubleshooting

**Toast not appearing:**
- Ensure ToastProvider wraps your component
- Check z-index conflicts with other elements
- Verify toast position is not off-screen

**ErrorBoundary not catching errors:**
- ErrorBoundary only catches errors in child components
- Does not catch errors in event handlers (use try-catch)
- Does not catch errors in async code (use try-catch)
- Does not catch errors in the ErrorBoundary itself

**Animations not working:**
- Ensure CSS animations are defined in `index.css`
- Check for CSS conflicts
- Verify Tailwind CSS is properly configured
