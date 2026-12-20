import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const priorities = ['LOW', 'MEDIUM', 'HIGH'] as const;
const alarmSounds = ['gentle', 'chime', 'bell', 'none'] as const;

export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  @Matches(/\S/)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string | null;

  @IsOptional()
  @IsIn(priorities)
  priority?: (typeof priorities)[number];

  @IsOptional()
  @IsBoolean()
  completed?: boolean;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string | null;

  @IsOptional()
  @IsDateString()
  dueAt?: string | null;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(480)
  estimatedDurationMinutes?: number;

  @IsOptional()
  @IsBoolean()
  alarmEnabled?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  reminderMinutesBefore?: number;

  @IsOptional()
  @IsIn(alarmSounds)
  alarmSound?: (typeof alarmSounds)[number];
}
