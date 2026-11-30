import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import { MemberRepository } from './member.repository';
import { CreateMemberDto, UpdateMemberDto } from './dto/member.dto';
import { UserRepository } from '../user/user.repository';

@Injectable()
export class MemberService {
  constructor(
    private readonly memberRepository: MemberRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async create(organisationId: string, createMemberDto: CreateMemberDto) {
    try {
      let userId = createMemberDto.userId;

      // If userId is not provided, try to find or create user
      if (!userId) {
        if (!createMemberDto.email && !createMemberDto.phone) {
          throw new BadRequestException(
            'If userId is not provided, email or phone is required',
          );
        }

        // Try finding by email
        if (createMemberDto.email) {
          const existingUser = await this.userRepository.findByEmail(
            createMemberDto.email,
          );
          if (existingUser) {
            userId = existingUser.id;
          }
        }

        // Try finding by phone if still not found
        if (!userId && createMemberDto.phone) {
          const existingUser = await this.userRepository.findByPhone(
            createMemberDto.phone,
          );
          if (existingUser) {
            userId = existingUser.id;
          }
        }

        // If still not found, create new user
        if (!userId) {
          if (!createMemberDto.name) {
            throw new BadRequestException(
              'Name is required when creating a new user',
            );
          }

          // Generate a unique code (simple implementation)
          const code =
            Math.random().toString(36).substring(2, 10) +
            Date.now().toString(36);

          const newUser = await this.userRepository.create({
            name: createMemberDto.name,
            email: createMemberDto.email || null,
            phone: createMemberDto.phone || null,
            code: code,
            isVerified: false,
          });
          userId = newUser.id;
        }
      }

      // Check if user is already a member
      const existing = await this.memberRepository.findMemberInOrganisation(
        userId,
        organisationId,
      );

      if (existing) {
        throw new ConflictException(
          'User is already a member of this organisation',
        );
      }

      return await this.memberRepository.create({
        userId: userId,
        organisationId,
        role: createMemberDto.role || 'member',
        alias: createMemberDto.alias || createMemberDto.name, // Use name as alias if not provided
        status: 'active',
      });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async findAll(organisationId: string) {
    try {
      return await this.memberRepository.findByOrganisation(organisationId);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async findOne(id: string, organisationId: string) {
    try {
      const member = await this.memberRepository.findById(id);

      if (!member) {
        throw new NotFoundException('Member not found');
      }

      if (member.organisationId !== organisationId) {
        throw new BadRequestException(
          'Member does not belong to this organisation',
        );
      }

      return member;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async update(
    id: string,
    organisationId: string,
    updateMemberDto: UpdateMemberDto,
  ) {
    try {
      const member = await this.findOne(id, organisationId);
      return await this.memberRepository.update(member.id, updateMemberDto);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async updatePermissions(id: string, organisationId: string, role: string) {
    try {
      const member = await this.findOne(id, organisationId);
      return await this.memberRepository.update(member.id, { role });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async updateStatus(id: string, organisationId: string, status: string) {
    try {
      const member = await this.findOne(id, organisationId);
      return await this.memberRepository.update(member.id, { status });
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  async remove(id: string, organisationId: string) {
    try {
      const member = await this.findOne(id, organisationId);
      await this.memberRepository.remove(member.id);
      return { message: 'Member removed successfully' };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }
}
