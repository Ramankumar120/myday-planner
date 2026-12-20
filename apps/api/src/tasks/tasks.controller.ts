
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';

import { TasksService } from './tasks.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  // Create Task
  @Post()
  create(
    @Request() req: { user: { userId: string } },
    @Body() data: CreateTaskDto,
  ) {
    return this.tasksService.create(req.user.userId, data);
  }

  // Get All Tasks
  @Get()
  findAll(@Request() req: { user: { userId: string } }) {
    return this.tasksService.findAll(req.user.userId);
  }

  // Update Task
  @Patch(':id')
  update(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
    @Body() data: UpdateTaskDto,
  ) {
    return this.tasksService.update(req.user.userId, id, data);
  }

  // Delete Task
  @Delete(':id')
  remove(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ) {
    return this.tasksService.remove(req.user.userId, id);
  }
}
