import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  UseGuards,
  Param,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FundService } from './fund.service';
import { CreateFundDto } from './dto/create-fund.dto';
import { UpdateFundDto } from './dto/update-fund.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('FUNDS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('funds')
export class FundController {
  constructor(private readonly fundService: FundService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new fund' })
  async create(@Body() createFundDto: CreateFundDto) {
    return this.fundService.create(createFundDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all funds for an organisation' })
  async findAll(@Query('organisationId') organisationId: string) {
    return this.fundService.findAll(organisationId);
  }
  @Get(':id')
  @ApiOperation({ summary: 'Get a fund by id' })
  async findOne(@Param('id') id: string) {
    return this.fundService.findById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a fund' })
  async update(@Param('id') id: string, @Body() updateFundDto: UpdateFundDto) {
    return this.fundService.update(id, updateFundDto);
  }

  @Get('accounts/:accountNumber')
  @ApiOperation({ summary: 'Get account details by account number' })
  async findAccount(@Param('accountNumber') accountNumber: string) {
    return this.fundService.findAccountByNumber(accountNumber);
  }
}
