import { Module } from '@nestjs/common';
import { NjangiService } from './njangi.service';
import { NjangiController } from './njangi.controller';

@Module({
  providers: [NjangiService],
  controllers: [NjangiController],
  exports: [NjangiService],
})
export class NjangiModule {}
