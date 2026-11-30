import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('loans')
export class LoanController {
  @Get()
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return {
      data: [],
      total: 0,
      page: Number(page),
      limit: Number(limit),
      totalPages: 0,
    };
  }

  @Get('organisation')
  findByOrganisation() {
    return [];
  }

  @Get('member/:memberId')
  findByMember(@Param('memberId') memberId: string) {
    return [];
  }

  @Get(':loanId')
  findOne(@Param('loanId') loanId: string) {
    return null;
  }

  @Post()
  create(@Body() body: any) {
    return body;
  }

  @Patch(':loanId')
  update(@Param('loanId') loanId: string, @Body() body: any) {
    return { id: loanId, ...body };
  }

  @Get(':loanId/repayments')
  repayments(@Param('loanId') loanId: string) {
    return [];
  }

  @Post(':loanId/approve')
  approve(@Param('loanId') loanId: string, @Body() body: any) {
    return { id: loanId, status: 'approved', ...body };
  }

  @Post(':loanId/reject')
  reject(@Param('loanId') loanId: string, @Body() body: any) {
    return { id: loanId, status: 'rejected', ...body };
  }

  @Post(':loanId/disburse')
  disburse(@Param('loanId') loanId: string) {
    return { id: loanId, status: 'disbursed' };
  }

  @Post(':loanId/repay')
  repay(@Param('loanId') loanId: string, @Body() body: any) {
    return { id: loanId, ...body };
  }
}
