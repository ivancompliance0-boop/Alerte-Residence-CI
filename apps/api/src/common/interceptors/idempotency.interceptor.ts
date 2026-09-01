import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ConflictException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { DataSource } from 'typeorm';
import { IDEMPOTENT_KEY } from '../decorators';
import { IdempotencyKey } from '../../database/entities/idempotency-key.entity';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    private dataSource: DataSource,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const idempotentConfig = this.reflector.getAllAndOverride<{ ttlSeconds?: number }>(
      IDEMPOTENT_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const rawKey = request.headers['idempotency-key'] || request.body?.clientId;

    if (!idempotentConfig && !request.headers['idempotency-key']) {
      return next.handle();
    }

    if (!rawKey) {
      return next.handle();
    }

    const key = String(rawKey);
    const repo = this.dataSource.getRepository(IdempotencyKey);
    const existing = await repo.findOne({ where: { key } });

    if (existing) {
      if (existing.expiresAt < new Date()) {
        await repo.delete({ id: existing.id });
      } else {
        response.setHeader('Idempotent-Replayed', 'true');
        response.status(existing.statusCode);
        return of(existing.responseBody);
      }
    }

    const ttlSeconds = idempotentConfig?.ttlSeconds || 86400; // 24 heures par défaut
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    return next.handle().pipe(
      tap(async (responseBody) => {
        try {
          const statusCode = response.statusCode || 200;
          await repo.save(
            repo.create({
              key,
              path: request.url,
              method: request.method,
              userId: request.user?.id || null,
              statusCode,
              responseBody,
              expiresAt,
            }),
          );
        } catch (err) {
          // Si une autre requête concurrente a sauvegardé la clé entre temps, pas d'erreur bloquante
        }
      }),
    );
  }
}
