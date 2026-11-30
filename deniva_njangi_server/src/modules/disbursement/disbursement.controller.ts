import { Controller, Post, Body, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DisbursementService } from './disbursement.service';
import { CreateDisbursementRuleDto } from './dto/disbursement-rule.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('DISBURSEMENTS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('disbursement-rules')
export class DisbursementController {
  constructor(private readonly disbursementService: DisbursementService) {}

  @Post()
  @ApiOperation({ summary: 'Create a disbursement rule' })
  async createRule(@Body() dto: CreateDisbursementRuleDto) {
    return this.disbursementService.createRule(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all rules for an organisation' })
  async getRules(@Query('organisationId') organisationId: string) {
    return this.disbursementService.findAllRules(organisationId);
  }
}
