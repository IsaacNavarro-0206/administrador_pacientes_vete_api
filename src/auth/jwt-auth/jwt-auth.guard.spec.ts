import { ForbiddenException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  const guard = new JwtAuthGuard();

  it('responds 403 when there is no vet', () => {
    expect(() => guard.handleRequest(null, false)).toThrow(ForbiddenException);
  });

  it('returns the authenticated vet', () => {
    const vet = { id: '1' };
    expect(guard.handleRequest(null, vet)).toBe(vet);
  });
});
