import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class AuthOrganisationDto {
  @ApiProperty({
    example: 'my-club',
    description: 'The unique slug of the organisation',
  })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiProperty({
    example: '1234',
    description: 'The passcode of the organisation',
  })
  @IsString()
  @IsNotEmpty()
  passcode: string;
}
