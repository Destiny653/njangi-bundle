import {
  Controller,
  Get,
  UseGuards,
  UnauthorizedException,
  Query,
  Patch,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { NotificationService } from './notification.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUserId, GetOrgId } from '../auth/decorators/auth.decorator';

@ApiTags('NOTIFICATIONS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get('user')
  @ApiOperation({ summary: 'Get notifications for the authenticated user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getUserNotifications(
    @GetUserId() userId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    if (!userId) {
      throw new UnauthorizedException('User context required');
    }
    return this.notificationService.findByUser(
      userId,
      Number(page),
      Number(limit),
    );
  }

  @Get('org')
  @ApiOperation({
    summary: 'Get notifications for the authenticated organization',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getOrgNotifications(
    @GetOrgId() orgId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    if (!orgId) {
      throw new UnauthorizedException('Organization context required');
    }
    return this.notificationService.findByOrganisation(
      orgId,
      Number(page),
      Number(limit),
    );
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async markAsRead(@Param('id', ParseIntPipe) id: number) {
    return this.notificationService.markAsRead(id);
  }
}
