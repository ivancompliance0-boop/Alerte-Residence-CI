import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export const IDEMPOTENT_KEY = 'idempotent';
export const Idempotent = (options: { ttlSeconds?: number } = {}) =>
  SetMetadata(IDEMPOTENT_KEY, { ttlSeconds: options.ttlSeconds || 86400 });

export * from './current-user.decorator';
