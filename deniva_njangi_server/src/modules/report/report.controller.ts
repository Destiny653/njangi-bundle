import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetOrgId } from '../auth/decorators/auth.decorator';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportController {
  @Get('dashboard/organisation')
  getOrganisationDashboard(@GetOrgId() orgId: string) {
    return {
      liquidity: 0,
      loans: {
        totalCount: 0,
        totalVolume: 0,
        totalOutstanding: 0,
        statusCounts: {
          pending: 0,
          active: 0,
          completed: 0,
          defaulted: 0,
          rejected: 0,
        },
      },
      contributions: 0,
      members: { total: 0 },
      recentActivity: [],
      fundStats: [],
    };
  }

  @Get('dashboard/member')
  getMemberDashboard(@Query('orgId') orgId: string) {
    return {
      loans: {
        count: 0,
        totalPrincipal: 0,
        totalRepaid: 0,
        totalOutstanding: 0,
        statusCounts: {
          pending: 0,
          active: 0,
          completed: 0,
          defaulted: 0,
          rejected: 0,
        },
      },
      contributions: 0,
      accounts: { totalBalance: 0, detail: [] },
      charts: { monthlyContribution: [] },
    };
  }

  @Post('generate/me')
  generateReport(@GetOrgId() orgId: string) {
    return {
      id: orgId,
      url: '',
      status: 'pending',
    };
  }
}
