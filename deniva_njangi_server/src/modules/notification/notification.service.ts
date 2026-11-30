import {
  Injectable,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import { NotificationRepository } from './notification.repository';

@Injectable()
export class NotificationService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
  ) {}

  async findByUser(userId: string, page: number = 1, limit: number = 10) {
    try {
      return await this.notificationRepository.findByUser(userId, page, limit);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async findByOrganisation(
    organisationId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      return await this.notificationRepository.findByOrganisation(
        organisationId,
        page,
        limit,
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async markAsRead(id: number) {
    try {
      return await this.notificationRepository.markAsRead(id);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }
  async create(data: any) {
    try {
      return await this.notificationRepository.create(data);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }
}
