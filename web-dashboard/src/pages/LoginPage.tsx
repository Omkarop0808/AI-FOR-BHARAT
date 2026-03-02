import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

/**
 * LoginPage Component
 * 
 * Provides login form with email and password inputs.
 * Implements form validation, error display, and loading states.
 * Requirements: 1.1, 1.3
 */
export const LoginPage: React.FC = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [validationErrors, setValidationErrors] = useState<{
        email?: string;
        password?: string;
    }>({});

    /**
     * Validate form inputs
     */
    const validateForm = (): boolean => {
        const errors: { email?: string; password?: string } = {};

        // Email validation
        if (!email) {
            errors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errors.email = 'Please enter a valid email address';
        }

        // Password validation
        if (!password) {
            errors.password = 'Password is required';
        } else if (password.length < 8) {
            errors.password = 'Password must be at least 8 characters';
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    /**
     * Handle form submission
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validate form
        if (!validateForm()) {
            return;
        }

        setIsLoading(true);

        try {
            await login(email, password);
            // Redirect to dashboard on successful login
            navigate('/dashboard');
        } catch (err: any) {
            // Display user-friendly error messages
            const errorMessage = getUserFriendlyError(err);
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Convert technical errors to user-friendly messages
     */
    const getUserFriendlyError = (err: any): string => {
        const errorCode = err.code || err.name;
        
        switch (errorCode) {
            case 'UserNotFoundException':
            case 'NotAuthorizedException':
                return 'Invalid email or password. Please try again.';
            case 'UserNotConfirmedException':
                return 'Please verify your email address before logging in.';
            case 'PasswordResetRequiredException':
                return 'Password reset required. Please contact support.';
            case 'TooManyRequestsException':
                return 'Too many login attempts. Please try again later.';
            case 'NetworkError':
                return 'Network error. Please check your internet connection.';
            default:
                return err.message || 'Login failed. Please try again.';
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 px-4">
            <div className="max-w-md w-full space-y-8">
                {/* Header */}
                <div className="text-center">
                    <h1 className="text-4xl font-bold text-teal-400 mb-2">
                        CodePartner
                    </h1>
                    <h2 className="text-2xl font-semibold text-gray-200">
                        Welcome Back
                    </h2>
                    <p className="mt-2 text-gray-400">
                        Sign in to access your dashboard
                    </p>
                </div>

                {/* Login Form */}
                <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                    <div className="space-y-4">
                        {/* Email Input */}
                        <div>
                            <label
                                htmlFor="email"
                                className="block text-sm font-medium text-gray-300 mb-2"
                            >
                                Email Address
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setValidationErrors({ ...validationErrors, email: undefined });
                                }}
                                className={`
                                    appearance-none relative block w-full px-3 py-2
                                    border ${validationErrors.email ? 'border-red-500' : 'border-gray-600'}
                                    placeholder-gray-500 text-gray-200 bg-gray-800
                                    rounded-md focus:outline-none focus:ring-2
                                    focus:ring-teal-500 focus:border-transparent
                                    sm:text-sm
                                `}
                                placeholder="you@example.com"
                                disabled={isLoading}
                            />
                            {validationErrors.email && (
                                <p className="mt-1 text-sm text-red-400">
                                    {validationErrors.email}
                                </p>
                            )}
                        </div>

                        {/* Password Input */}
                        <div>
                            <label
                                htmlFor="password"
                                className="block text-sm font-medium text-gray-300 mb-2"
                            >
                                Password
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setValidationErrors({ ...validationErrors, password: undefined });
                                }}
                                className={`
                                    appearance-none relative block w-full px-3 py-2
                                    border ${validationErrors.password ? 'border-red-500' : 'border-gray-600'}
                                    placeholder-gray-500 text-gray-200 bg-gray-800
                                    rounded-md focus:outline-none focus:ring-2
                                    focus:ring-teal-500 focus:border-transparent
                                    sm:text-sm
                                `}
                                placeholder="••••••••"
                                disabled={isLoading}
                            />
                            {validationErrors.password && (
                                <p className="mt-1 text-sm text-red-400">
                                    {validationErrors.password}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="rounded-md bg-red-900 bg-opacity-50 p-4">
                            <div className="flex">
                                <div className="flex-shrink-0">
                                    <svg
                                        className="h-5 w-5 text-red-400"
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 20 20"
                                        fill="currentColor"
                                    >
                                        <path
                                            fillRule="evenodd"
                                            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                </div>
                                <div className="ml-3">
                                    <p className="text-sm text-red-200">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Submit Button */}
                    <div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className={`
                                group relative w-full flex justify-center py-2 px-4
                                border border-transparent text-sm font-medium rounded-md
                                text-white bg-teal-600 hover:bg-teal-700
                                focus:outline-none focus:ring-2 focus:ring-offset-2
                                focus:ring-teal-500 transition-colors
                                ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
                            `}
                        >
                            {isLoading ? (
                                <span className="flex items-center">
                                    <svg
                                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                    >
                                        <circle
                                            className="opacity-25"
                                            cx="12"
                                            cy="12"
                                            r="10"
                                            stroke="currentColor"
                                            strokeWidth="4"
                                        ></circle>
                                        <path
                                            className="opacity-75"
                                            fill="currentColor"
                                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                        ></path>
                                    </svg>
                                    Signing in...
                                </span>
                            ) : (
                                'Sign In'
                            )}
                        </button>
                    </div>

                    {/* Additional Links */}
                    <div className="flex items-center justify-between text-sm">
                        <a
                            href="#"
                            className="font-medium text-teal-400 hover:text-teal-300"
                            onClick={(e) => {
                                e.preventDefault();
                                // TODO: Implement forgot password
                                alert('Forgot password feature coming soon!');
                            }}
                        >
                            Forgot your password?
                        </a>
                    </div>
                </form>

                {/* Footer */}
                <div className="text-center text-sm text-gray-400">
                    <p>
                        Don't have an account?{' '}
                        <a
                            href="#"
                            className="font-medium text-teal-400 hover:text-teal-300"
                            onClick={(e) => {
                                e.preventDefault();
                                // TODO: Implement sign up
                                alert('Sign up feature coming soon!');
                            }}
                        >
                            Sign up
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
};
