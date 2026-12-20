import { IsString, MaxLength, MinLength, Matches } from 'class-validator';

export class AiPlanRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  @Matches(/\S/)
  prompt!: string;
}
