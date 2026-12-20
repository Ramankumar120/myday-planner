import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { FocusSessionsController } from './focus-sessions.controller.js';
import { FocusSessionsService } from './focus-sessions.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [FocusSessionsController],
  providers: [FocusSessionsService],
})
export class FocusSessionsModule {}
