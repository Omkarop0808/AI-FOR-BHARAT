import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { SkillDashboard } from './SkillDashboard';
import { apiService } from '../../services/api.service';
import { SkillData } from '../../types';

// Mock dependencies
vi.mock('../../services/api.service');
vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { userId: 'test-user-123' },
    isAuthenticated: true,
    isLoading: false,
  }),
}));
vi.mock('../../hooks/useToast', () => ({
  useToast: () => ({
    showToast: vi.fn(),
  }),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('SkillDashboard', () => {
  const mockSkillData: SkillData = {
    codeQuality: [
      {
        userId: 'test-user-123',
        skillArea: 'code_quality',
        level: 75,
        timestamp: '2024-01-15T10:00:00Z',
        evidence: ['Clean code practices'],
        trend: 'improving',
      },
    ],
    testing: [
      {
        userId: 'test-user-123',
        skillArea: 'testing',
        level: 60,
        timestamp: '2024-01-15T10:00:00Z',
        evidence: ['Unit tests written'],
        trend: 'stable',
      },
    ],
    architecture: [
      {
        userId: 'test-user-123',
        skillArea: 'architecture',
        level: 50,
        timestamp: '2024-01-15T10:00:00Z',
        evidence: ['Design patterns used'],
        trend: 'declining',
      },
    ],
    security: [
      {
        userId: 'test-user-123',
        skillArea: 'security',
        level: 80,
        timestamp: '2024-01-15T10:00:00Z',
        evidence: ['Security best practices'],
        trend: 'improving',
      },
    ],
    performance: [
      {
        userId: 'test-user-123',
        skillArea: 'performance',
        level: 70,
        timestamp: '2024-01-15T10:00:00Z',
        evidence: ['Performance optimizations'],
        trend: 'stable',
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(apiService.getSkillMetrics).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<SkillDashboard />);
    expect(screen.getByText('common.loading')).toBeInTheDocument();
  });

  it('fetches and displays skill metrics', async () => {
    vi.mocked(apiService.getSkillMetrics).mockResolvedValue(mockSkillData);

    render(<SkillDashboard />);

    await waitFor(() => {
      expect(screen.getByText('skills.title')).toBeInTheDocument();
    });

    // Check that all skill areas are displayed
    expect(screen.getByText('skills.codeQuality')).toBeInTheDocument();
    expect(screen.getByText('skills.testing')).toBeInTheDocument();
    expect(screen.getByText('skills.architecture')).toBeInTheDocument();
    expect(screen.getByText('skills.security')).toBeInTheDocument();
    expect(screen.getByText('skills.performance')).toBeInTheDocument();

    // Check that levels are displayed
    expect(screen.getByText('75')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();
    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getByText('80')).toBeInTheDocument();
    expect(screen.getByText('70')).toBeInTheDocument();
  });

  it('displays trend indicators correctly', async () => {
    vi.mocked(apiService.getSkillMetrics).mockResolvedValue(mockSkillData);

    render(<SkillDashboard />);

    await waitFor(() => {
      expect(screen.getByText('skills.title')).toBeInTheDocument();
    });

    // Check for trend text (should appear multiple times)
    const improvingElements = screen.getAllByText('skills.improving');
    expect(improvingElements.length).toBeGreaterThan(0);

    const stableElements = screen.getAllByText('skills.stable');
    expect(stableElements.length).toBeGreaterThan(0);

    const decliningElements = screen.getAllByText('skills.declining');
    expect(decliningElements.length).toBeGreaterThan(0);
  });

  it('handles API errors gracefully', async () => {
    const errorMessage = 'Failed to fetch skill metrics';
    vi.mocked(apiService.getSkillMetrics).mockRejectedValue(new Error(errorMessage));

    render(<SkillDashboard />);

    await waitFor(() => {
      expect(screen.getByText('skills.errorLoading')).toBeInTheDocument();
    });
  });

  it('displays no data message when skill data is empty', async () => {
    vi.mocked(apiService.getSkillMetrics).mockResolvedValue({
      codeQuality: [],
      testing: [],
      architecture: [],
      security: [],
      performance: [],
    });

    render(<SkillDashboard />);

    await waitFor(() => {
      expect(screen.getByText('skills.noData')).toBeInTheDocument();
    });
  });

  it('calculates trend when not provided in data', async () => {
    const dataWithoutTrend: SkillData = {
      codeQuality: [
        {
          userId: 'test-user-123',
          skillArea: 'code_quality',
          level: 70,
          timestamp: '2024-01-10T10:00:00Z',
          evidence: [],
        },
        {
          userId: 'test-user-123',
          skillArea: 'code_quality',
          level: 75,
          timestamp: '2024-01-15T10:00:00Z',
          evidence: [],
        },
      ],
      testing: [],
      architecture: [],
      security: [],
      performance: [],
    };

    vi.mocked(apiService.getSkillMetrics).mockResolvedValue(dataWithoutTrend);

    render(<SkillDashboard />);

    await waitFor(() => {
      expect(screen.getByText('skills.title')).toBeInTheDocument();
    });

    // Should calculate improving trend (75 - 70 = 5, which is > 2 threshold)
    expect(screen.getByText('skills.improving')).toBeInTheDocument();
  });

  it('displays all five skill dimensions', async () => {
    vi.mocked(apiService.getSkillMetrics).mockResolvedValue(mockSkillData);

    render(<SkillDashboard />);

    await waitFor(() => {
      expect(screen.getByText('skills.title')).toBeInTheDocument();
    });

    // Verify all required dimensions are present (Requirements 4.3)
    expect(screen.getByText('skills.codeQuality')).toBeInTheDocument();
    expect(screen.getByText('skills.testing')).toBeInTheDocument();
    expect(screen.getByText('skills.architecture')).toBeInTheDocument();
    
    // These two are additional dimensions beyond the minimum requirement
    expect(screen.getByText('skills.security')).toBeInTheDocument();
    expect(screen.getByText('skills.performance')).toBeInTheDocument();
  });
});
