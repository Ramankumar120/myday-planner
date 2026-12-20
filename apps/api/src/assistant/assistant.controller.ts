import {
  Body,
  Controller,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard.js';
import { AiPlanRequestDto } from './dto/ai-plan-request.dto.js';
import { AssistantService } from './assistant.service.js';

@Controller('assistant')
@UseGuards(JwtAuthGuard)
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('preview')
  preview(
    @Request() req: { user: { userId: string } },
    @Body() data: AiPlanRequestDto,
  ) {
    return this.assistantService.preview(req.user.userId, data.prompt);
  }
}
