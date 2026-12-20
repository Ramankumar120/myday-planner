import {
  IsDateString,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

export class SchedulePreviewDto {
  @IsDateString()
  availableFrom!: string;

  @IsDateString()
  availableUntil!: string;

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(240)
  breakEveryMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  breakDurationMinutes?: number;
}
