import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CreateVeterinarioDto } from '../veterinarios/dto/create-veterinario.dto.js';
import type { VetDocument } from '../veterinarios/entities/veterinario.entity.js';
import { AuthService } from './auth.service.js';
import { CurrentVet } from './decorators/current-vet.decorator.js';
import { UpdatePasswordDto } from './dto/update-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { JwtAuthGuard } from './jwt-auth/jwt-auth.guard.js';

@Controller('veterinarios')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post()
  @HttpCode(200)
  register(@Body() createVeterinarioDto: CreateVeterinarioDto) {
    return this.authService.register(createVeterinarioDto);
  }

  @Get('confirmar/:token')
  confirm(@Param('token') token: string) {
    return this.authService.confirm(token);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('olvide-password')
  @HttpCode(200)
  forgotPassword(@Body() { email }: ForgotPasswordDto) {
    return this.authService.forgotPassword(email);
  }

  @Get('olvide-password/:token')
  checkResetToken(@Param('token') token: string) {
    return this.authService.checkResetToken(token);
  }

  @Post('olvide-password/:token')
  @HttpCode(200)
  resetPassword(
    @Param('token') token: string,
    @Body() { password }: ResetPasswordDto,
  ) {
    return this.authService.resetPassword(token, password);
  }

  @Put('actualizar-password')
  @UseGuards(JwtAuthGuard)
  updatePassword(
    @CurrentVet() veterinario: VetDocument,
    @Body() updatePasswordDto: UpdatePasswordDto,
  ) {
    return this.authService.updatePassword(veterinario.id, updatePasswordDto);
  }
}
