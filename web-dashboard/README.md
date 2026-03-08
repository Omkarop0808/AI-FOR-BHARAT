# CodePartner Web Dashboard

A comprehensive React-based web dashboard for the CodePartner AI-powered VS Code extension. This dashboard provides users with a centralized platform to view coding session history, track skill progression, analyze productivity trends, review detected risks, and manage preferences.

## Technology Stack

- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5
- **Styling**: Tailwind CSS 3
- **State Management**: React Context API
- **Data Fetching**: Axios
- **Charts**: Recharts
- **Authentication**: AWS Amplify Auth (Cognito)
- **Internationalization**: react-i18next
- **Export**: jsPDF, Papa Parse
- **Routing**: React Router DOM

## Prerequisites

- Node.js 18+ and npm/yarn
- AWS account with Cognito user pool configured
- API Gateway endpoints deployed

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update with your AWS configuration:

```bash
cp .env.example .env
```

Required environment variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_AWS_REGION` | AWS region where resources are deployed | `us-east-1` |
| `VITE_COGNITO_USER_POOL_ID` | Cognito User Pool ID (shared with VS Code extension) | `us-east-1_xxxxxxxxx` |
| `VITE_COGNITO_CLIENT_ID` | Cognito App Client ID | `xxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `VITE_API_GATEWAY_URL` | API Gateway base URL | `https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/prod` |

### 3. Run Development Server

```bash
npm run dev
```

The application will open at `http://localhost:3000`

### 4. Build for Production

```bash
npm run build
```

The production build will be in the `dist` directory.

### 5. Deploy to Production

The production build can be deployed to:
- **AWS S3 + CloudFront**: Static website hosting
- **Vercel/Netlify**: Automatic deployment from Git
- **Any static hosting service**: Upload the `dist` folder

#### AWS S3 Deployment Example:

```bash
# Build the application
npm run build

# Upload to S3 bucket
aws s3 sync dist/ s3://your-bucket-name --delete

# Invalidate CloudFront cache (if using CloudFront)
aws cloudfront create-invalidation --distribution-id YOUR_DIST_ID --paths "/*"
```

### 6. Preview Production Build

```bash
npm run preview
```

## Project Structure

```
web-dashboard/
├── src/
│   ├── components/     # Reusable UI components
│   ├── contexts/       # React context providers
│   ├── hooks/          # Custom React hooks
│   ├── pages/          # Page components
│   ├── services/       # API and service layer
│   ├── types/          # TypeScript type definitions
│   ├── utils/          # Utility functions
│   ├── App.tsx         # Main application component
│   ├── main.tsx        # Application entry point
│   └── index.css       # Global styles with Tailwind
├── public/             # Static assets
├── index.html          # HTML template
├── vite.config.ts      # Vite configuration
├── tailwind.config.js  # Tailwind CSS configuration
├── tsconfig.json       # TypeScript configuration
└── package.json        # Dependencies and scripts
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

## Features

### Core Features

- **🔐 Authentication**: Secure login with AWS Cognito (shared with VS Code extension)
- **📝 Session History**: View, search, and filter coding sessions with detailed metrics
- **🎯 Skill Tracking**: Visualize skill progression across multiple dimensions over time
- **📈 Productivity Analytics**: Analyze coding patterns, trends, and peak productivity periods
- **⚠️ Risk Management**: Review and manage detected production risks by severity
- **💡 Learning Insights**: Access personalized learning recommendations and resources
- **🏆 Achievements**: Track milestones and celebrate accomplishments
- **⚙️ Settings**: Customize language, timezone, notifications, and visualization preferences

### Technical Features

- **📱 Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **🌍 Multilingual**: Full support for English, Hindi, Tamil, and Telugu
- **♿ Accessible**: WCAG 2.1 AA compliant with keyboard navigation and screen reader support
- **🔒 Secure**: Session timeout, input validation, CSP headers, HTTPS-only
- **⚡ Performance**: Code splitting, lazy loading, caching, optimized bundle size
- **🔄 Real-time Sync**: Automatic data synchronization with backend (30-second polling)
- **📊 Data Export**: Export reports in PDF or CSV format with charts and metadata
- **🎨 Customizable**: User preferences for charts, colors, and dashboard metrics

## AWS Integration

This dashboard integrates with the existing CodePartner AWS infrastructure:

### Authentication
- **AWS Cognito**: User authentication and session management
- **Shared User Pool**: Same Cognito user pool as VS Code extension
- **Session Tokens**: Stored securely in sessionStorage (not localStorage)
- **Auto Logout**: 60-minute inactivity timeout with 5-minute warning

### API Integration
- **AWS API Gateway**: RESTful API endpoints
- **Lambda Functions**: Backend processing
  - `session_analyzer`: Session data and retrospectives
  - `adaptive_mentor`: Skill metrics and progression
  - `production_predictor`: Risk detection and analysis
  - `signal_detector`: Progressive signals
  - `feedback`: User feedback collection

### Data Storage
- **DynamoDB Tables**:
  - `sessions`: Coding session records
  - `skills`: Skill progression metrics
  - `risks`: Detected production risks
  - `signals`: Progressive feedback signals
  - `users`: User profiles and settings
  - `feedback`: User feedback data

### Security
- **HTTPS Only**: All API communication over HTTPS
- **Token Authentication**: JWT tokens in request headers
- **CSP Headers**: Content Security Policy for XSS prevention
- **Input Validation**: All user inputs sanitized and validated

## Development Guidelines

### Code Style
- Use TypeScript for type safety
- Follow React best practices and hooks patterns
- Use functional components with hooks (no class components)
- Implement proper error boundaries
- Use Tailwind CSS utility classes for styling
- Follow mobile-first responsive design approach

### Component Structure
- Keep components small and focused (single responsibility)
- Use composition over inheritance
- Extract reusable logic into custom hooks
- Co-locate related files (component + test + styles)
- Use TypeScript interfaces for props and state

### State Management
- Use React Context for global state (auth, sync, toast)
- Use local state for component-specific data
- Implement proper loading and error states
- Cache API responses to reduce backend load

### Accessibility
- Ensure WCAG 2.1 AA compliance
- Add ARIA labels to interactive elements
- Maintain logical tab order
- Support keyboard navigation
- Provide text alternatives for visual content
- Test with screen readers

### Performance
- Implement code splitting with React.lazy
- Use React.memo for expensive components
- Optimize re-renders with useMemo and useCallback
- Lazy load images and charts
- Monitor bundle size and Lighthouse scores

### Testing
- Write unit tests for utilities and services
- Write component tests with React Testing Library
- Test accessibility with axe-core
- Test responsive layouts at key breakpoints
- Test keyboard navigation flows

### Security
- Validate and sanitize all user inputs
- Never store sensitive data in localStorage
- Use sessionStorage for tokens
- Implement CSP headers
- Follow OWASP security guidelines

## Troubleshooting

### Common Issues

**Issue**: "Failed to load settings" or API errors
- **Solution**: Check that environment variables are set correctly in `.env`
- Verify API Gateway URL is accessible
- Check Cognito configuration matches extension

**Issue**: Authentication fails
- **Solution**: Ensure Cognito User Pool ID and Client ID are correct
- Verify user exists in Cognito (create via VS Code extension first)
- Check AWS region matches Cognito region

**Issue**: Charts not displaying
- **Solution**: Ensure data is being returned from API
- Check browser console for errors
- Verify Recharts is installed correctly

**Issue**: Build fails
- **Solution**: Delete `node_modules` and `package-lock.json`, then run `npm install`
- Check Node.js version (requires 18+)
- Verify all dependencies are compatible

**Issue**: Session timeout not working
- **Solution**: Check that user activity events are being tracked
- Verify timeout values in `useSessionTimeout.ts`
- Check browser console for errors

## Contributing

1. Create a feature branch from `main`
2. Make your changes following the development guidelines
3. Write tests for new functionality
4. Run linting and formatting: `npm run lint && npm run format`
5. Build and test: `npm run build && npm run preview`
6. Submit a pull request with clear description

## Support

For issues or questions:
- Check the troubleshooting section above
- Review the AWS integration documentation
- Check browser console for error messages
- Verify environment variables are set correctly

## License

Private - CodePartner Project
