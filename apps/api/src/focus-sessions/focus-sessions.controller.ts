import {
  Body,
  Controller,
  Get,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard.js';
import { CreateFocusSessionDto } from './dto/create-focus-session.dto.js';
import { FocusSessionsService } from './focus-sessions.service.js';

@Controller('focus-sessions')
@UseGuards(JwtAuthGuard)
export class FocusSessionsController {
  constructor(private readonly focusSessionsService: FocusSessionsService) {}

  @Post()
  record(
    @Request() req: { user: { userId: string } },
    @Body() data: CreateFocusSessionDto,
  ) {
    return this.focusSessionsService.record(req.user.userId, data);
  }

  @Get()
  findRecent(@Request() req: { user: { userId: string } }) {
    return this.focusSessionsService.findRecent(req.user.userId);
  }
}
