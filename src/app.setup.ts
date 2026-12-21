import {
  BadRequestException,
  type INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpExceptionFilter } from './common/http-exception.filter.js';

export function configureApp(app: INestApplication): void {
  app.enableCors({
    origin: app.get(ConfigService).getOrThrow<string>('FRONTEND_URL'),
  });

  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      // The frontend expects errors shaped as { msg }
      exceptionFactory: (errors) =>
        new BadRequestException({
          msg: errors
            .flatMap((error) => Object.values(error.constraints ?? {}))
            .join(', '),
        }),
    }),
  );
}
