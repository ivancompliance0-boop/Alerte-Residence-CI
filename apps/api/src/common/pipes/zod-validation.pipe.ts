import { PipeTransform, ArgumentMetadata, BadRequestException, Injectable } from '@nestjs/common';
import { ZodSchema, ZodError } from 'zod';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private schema?: ZodSchema<any>) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    if (!this.schema) {
      return value;
    }

    const result = this.schema.safeParse(value);
    if (!result.success) {
      const error: ZodError = result.error;
      const formattedErrors = error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));

      throw new BadRequestException({
        message: 'Données de requête non valides',
        errors: formattedErrors,
      });
    }

    return result.data;
  }
}
