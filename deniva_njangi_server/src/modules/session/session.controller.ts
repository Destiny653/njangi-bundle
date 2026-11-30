import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Param,
  Delete,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SessionService } from './session.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AssignBeneficiaryDto } from './dto/assign-beneficiary.dto';

@ApiTags('SESSIONS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sessions')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Post('generate')
  @ApiOperation({ summary: 'Generate all sessions for a Njangi cycle' })
  async generate(@Body() body: { organisationId: string; startDate: string }) {
    return this.sessionService.generateCycle(
      body.organisationId,
      body.startDate,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all sessions for an organisation' })
  async findAll(
    @Query('organisationId') organisationId: string,
    @Query('duration') duration?: string,
  ) {
    return this.sessionService.findAll(organisationId, duration);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single session with its contributors' })
  async findOne(@Param('id') id: string) {
    return this.sessionService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update session (e.g. choose beneficiary)' })
  async update(@Param('id') id: string, @Body() data: any) {
    return await this.sessionService.update(id, data);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a session' })
  async remove(@Param('id') id: string) {
    return await this.sessionService.remove(id);
  }

  @Post(':id/assign-beneficiary')
  @ApiOperation({
    summary: 'Assign beneficiary to session and optional calculate payout',
  })
  async assignBeneficiary(
    @Param('id') id: string,
    @Body() data: AssignBeneficiaryDto,
  ) {
    return this.sessionService.assignBeneficiary(id, data);
  }

  @Patch(':id/start')
  @ApiOperation({ summary: 'Start a session (change status to ongoing)' })
  async start(@Param('id') id: string) {
    return this.sessionService.startSession(id);
  }

  @Patch(':id/complete')
  @ApiOperation({ summary: 'Complete a session (change status to completed)' })
  async complete(@Param('id') id: string) {
    return this.sessionService.completeSession(id);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a session' })
  async cancel(@Param('id') id: string) {
    return this.sessionService.cancelSession(id);
  }
}
