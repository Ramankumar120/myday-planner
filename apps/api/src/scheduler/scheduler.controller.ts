import {
  Body,
  Controller,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard.js';
import { ApplyScheduleDto } from './dto/apply-schedule.dto.js';
import { SchedulePreviewDto } from './dto/schedule-preview.dto.js';
import { SchedulerService } from './scheduler.service.js';

@Controller('schedule')
@UseGuards(JwtAuthGuard)
export class SchedulerController {
  constructor(private readonly schedulerService: SchedulerService) {}

  @Post('preview')
  preview(
    @Request() req: { user: { userId: string } },
    @Body() data: SchedulePreviewDto,
  ) {
    return this.schedulerService.preview(req.user.userId, data);
  }

  @Post('apply')
  apply(
    @Request() req: { user: { userId: string } },
    @Body() data: ApplyScheduleDto,
  ) {
    return this.schedulerService.apply(req.user.userId, data);
  }
}
