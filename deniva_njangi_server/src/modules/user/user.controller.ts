import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUserId } from '../auth/decorators/auth.decorator';
import { UserService } from './user.service';

@ApiTags('USERS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller(['users', 'user'])
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile' })
  getMe(@GetUserId() userId: string) {
    if (!userId) throw new UnauthorizedException();
    return this.userService.getMe(userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update authenticated user profile' })
  updateMe(
    @GetUserId() userId: string,
    @Body() body: { name?: string; phone?: string; avatarUrl?: string },
  ) {
    if (!userId) throw new UnauthorizedException();
    return this.userService.updateMe(userId, body);
  }

  @Post('me/change-password')
  @ApiOperation({ summary: 'Change authenticated user password' })
  changePassword(
    @GetUserId() userId: string,
    @Body() body: { currentPassword: string; newPassword: string },
  ) {
    if (!userId) throw new UnauthorizedException();
    return this.userService.changePassword(
      userId,
      body.currentPassword,
      body.newPassword,
    );
  }

  @Get('me/organisations')
  @ApiOperation({ summary: 'Get organisations user belongs to' })
  getMyOrganisations(@GetUserId() userId: string) {
    if (!userId) throw new UnauthorizedException();
    return this.userService.getMyOrganisations(userId);
  }

  @Get('me/accounts')
  @ApiOperation({ summary: 'Get user accounts optionally filtered by org' })
  getMyAccounts(
    @GetUserId() userId: string,
    @Query('organisationId') organisationId?: string,
  ) {
    if (!userId) throw new UnauthorizedException();
    return this.userService.getMyAccounts(userId, organisationId);
  }

  @Get('me/transactions')
  @ApiOperation({ summary: 'Get user transactions optionally filtered by org' })
  getMyTransactions(
    @GetUserId() userId: string,
    @Query('organisationId') organisationId?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    if (!userId) throw new UnauthorizedException();
    return this.userService.getMyTransactions(
      userId,
      organisationId,
      Number(page) || 1,
      Number(limit) || 20,
    );
  }

  @Get('me/notifications')
  @ApiOperation({ summary: 'Get authenticated user notifications' })
  getMyNotifications(
    @GetUserId() userId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    if (!userId) throw new UnauthorizedException();
    return this.userService.getMyNotifications(
      userId,
      Number(page) || 1,
      Number(limit) || 20,
    );
  }

  @Patch('me/notifications/:id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  markRead(
    @GetUserId() userId: string,
    @Param('id', ParseIntPipe) id: number,
  ) {
    if (!userId) throw new UnauthorizedException();
    return this.userService.markNotificationRead(userId, id);
  }
}
