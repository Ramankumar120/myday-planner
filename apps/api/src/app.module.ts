import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { FocusSessionsModule } from './focus-sessions/focus-sessions.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { SchedulerModule } from './scheduler/scheduler.module.js';
import { HealthController } from './health/health.controller.js';
import { validateEnvironment } from './config/environment.js';
import { AssistantModule } from './assistant/assistant.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    PrismaModule,
    AuthModule,
    TasksModule,
    FocusSessionsModule,
    AnalyticsModule,
    SchedulerModule,
    AssistantModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
