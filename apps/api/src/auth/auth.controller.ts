
import {
  Body,
  Controller,
  Post,
  Get,
  UseGuards,
  Request,
} from '@nestjs/common';

import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth/jwt-auth.guard.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // User Registration
  @Post('register')
  register(@Body() data: RegisterDto) {
    return this.authService.register(data);
  }

  // User Login
  @Post('login')
  login(@Body() data: LoginDto) {
    return this.authService.login(data);
  }

  // Protected User Profile
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(
    @Request()
    req: { user: { userId: string; email: string } },
  ) {
    return this.authService.getProfile(req.user.userId);
  }
}
