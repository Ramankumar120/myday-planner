import { IsIn, IsOptional } from 'class-validator';

export class AnalyticsQueryDto {
  @IsOptional()
  @IsIn(['week', 'month'])
  period?: 'week' | 'month';
}
