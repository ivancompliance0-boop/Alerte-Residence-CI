import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuditLog } from '../../database/entities';

export interface LogAuditParams {
  action: string;
  entityName: string;
  entityId?: string | null;
  userId?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  ipAddress?: string | null;
  details?: Record<string, any> | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private dataSource: DataSource) {}

  async log(params: LogAuditParams): Promise<void> {
    try {
      const repo = this.dataSource.getRepository(AuditLog);
      await repo.save(repo.create(params));
    } catch (err: any) {
      // La journalisation d'audit ne doit jamais bloquer l'opération métier
      this.logger.error(`Failed to write audit log for action ${params.action}: ${err.message}`);
    }
  }
}
