import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class CreateFocusSessionDto {
  @IsUUID()
  id!: string;

  @IsInt()
  @Min(1)
  @Max(180)
  durationMinutes!: number;

  @IsOptional()
  @IsUUID()
  taskId?: string;
}
