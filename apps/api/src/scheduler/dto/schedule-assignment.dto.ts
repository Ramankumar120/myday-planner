import { IsDateString, IsUUID } from 'class-validator';

export class ScheduleAssignmentDto {
  @IsUUID()
  taskId!: string;

  @IsDateString()
  scheduledAt!: string;
}
