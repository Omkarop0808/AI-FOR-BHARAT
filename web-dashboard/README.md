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

Edit `.env` and set:
- `VITE_AWS_REGION`: Your AWS region (e.g., us-east-1)
- `VITE_COGNITO_USER_POOL_ID`: Your Cognito User Pool ID
- `VITE_COGNITO_CLIENT_ID`: Your Cognito App Client ID
- `VITE_API_GATEWAY_URL`: Your API Gateway base URL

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

### 5. Preview Production Build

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

- **Authentication**: Secure login with AWS Cognito
- **Session History**: View and filter coding sessions
- **Skill Tracking**: Visualize skill progression over time
- **Productivity Analytics**: Analyze coding patterns and trends
- **Risk Management**: Review and manage detected risks
- **Learning Insights**: Access personalized recommendations
- **Achievements**: Track milestones and accomplishments
- **Settings**: Customize preferences and language
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Multilingual**: Support for English, Hindi, Tamil, Telugu

## AWS Integration

This dashboard integrates with the existing CodePartner AWS infrastructure:

- **Authentication**: AWS Cognito (shared with VS Code extension)
- **API**: AWS API Gateway + Lambda functions
- **Data**: DynamoDB tables (sessions, skills, risks, signals, users, feedback)

## Development Guidelines

- Use TypeScript for type safety
- Follow React best practices and hooks patterns
- Use Tailwind CSS utility classes for styling
- Implement responsive design (mobile-first approach)
- Ensure accessibility (WCAG 2.1 AA compliance)
- Write clean, maintainable code with proper documentation

## License

Private - CodePartner Project
