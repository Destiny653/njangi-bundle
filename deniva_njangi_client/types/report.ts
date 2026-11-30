export interface LoanStatusCounts {
  pending: number;
  active: number;
  completed: number;
  defaulted: number;
  rejected: number;
}

export interface LoanStats {
  totalCount: number;
  totalVolume: number;
  totalOutstanding: number;
  statusCounts: LoanStatusCounts;
}

export interface MemberStats {
  total: number;
}

export interface RecentActivity {
  id: string;
  amount: string;
  type: string;
  status: string;
  date: string;
  description: string | null;
  memberName: string | { name?: string };
  memberAvatar: string | null | { url?: string };
}

export interface FundStat {
  id: string;
  name: string;
  balance: number;
  contributions: number;
}

export interface DashboardMetrics {
  liquidity: number;
  loans: LoanStats;
  contributions: number;
  members: MemberStats;
  recentActivity: RecentActivity[];
  fundStats: FundStat[];
}

export interface UserLoanStats {
  count: number;
  totalPrincipal: number;
  totalRepaid: number;
  totalOutstanding: number;
  statusCounts: LoanStatusCounts;
}

export interface AccountDetail {
  balance: string;
  fundName: string;
}

export interface UserAccountStats {
  totalBalance: number;
  detail: AccountDetail[];
}

export interface MonthlyContribution {
  month: string;
  contributions: number;
}

export interface UserDashboardMetrics {
  loans: UserLoanStats;
  contributions: number;
  accounts: UserAccountStats;
  charts: {
    monthly: MonthlyContribution[];
  };
}

export type ReportType = 'transaction' | 'loan' | 'contribution' | 'member';

export interface GenerateReportPayload {
  type: ReportType;
  startDate?: string;
  endDate?: string;
  fundId?: string;
  memberId?: string;
}

export interface ReportGenerationResponse {
  id: string;
  url: string;
  status: 'pending' | 'completed' | 'failed';
}
