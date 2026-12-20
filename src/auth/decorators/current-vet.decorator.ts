import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { VetDocument } from '../../veterinarios/entities/veterinario.entity.js';

// Vet authenticated by JwtAuthGuard
export const CurrentVet = createParamDecorator(
  (_data: unknown, context: ExecutionContext): VetDocument =>
    context.switchToHttp().getRequest<{ user: VetDocument }>().user,
);
