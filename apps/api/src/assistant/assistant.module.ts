import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';

@Module({
  imports: [ConfigModule, PrismaModule],
  controllers: [AssistantController],
  providers: [AssistantService],
})
export class AssistantModule {}
