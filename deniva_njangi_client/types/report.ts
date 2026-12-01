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
  members: MemberStats & { active?: number };
  recentActivity: RecentActivity[];
  fundStats: (FundStat & { type?: string })[];
  pendingApprovalsCount?: number;
  njangiCyclesCount?: number;
  cashFlowTrend?: { month: string; inflows: number; outflows: number }[];
}

export interface UserLoanStats {
  count: number;
  totalCount?: number;
  totalPrincipal: number;
  totalVolume?: number;
  totalRepaid: number;
  totalOutstanding: number;
  statusCounts: LoanStatusCounts;
}

export interface AccountDetail {
  id?: string;
  accountNumber?: string;
  balance: string;
  fundId?: string;
  fundName: string;
  fundType?: string;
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
  liquidity?: number;
  loans: UserLoanStats;
  contributions: number;
  accounts: UserAccountStats;
  fundStats?: FundStat[];
  recentActivity?: RecentActivity[];
  pendingObligationsCount?: number;
  charts: {
    monthly: MonthlyContribution[];
    monthlyContribution?: MonthlyContribution[];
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
