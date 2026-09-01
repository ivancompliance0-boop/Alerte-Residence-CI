import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';

@Injectable()
export class TaskQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TaskQueueService.name);
  private queue: Queue | null = null;
  private worker: Worker | null = null;
  private redisClient: IORedis | null = null;
  private isRedisMode = false;

  async onModuleInit() {
    const redisUrl = process.env.REDIS_URL;
    if (redisUrl) {
      try {
        this.redisClient = new IORedis(redisUrl, { maxRetriesPerRequest: null });
        this.queue = new Queue('alerte-residence-tasks', { connection: this.redisClient });
        this.worker = new Worker(
          'alerte-residence-tasks',
          async (job: Job) => {
            await this.processJob(job.name, job.data);
          },
          { connection: this.redisClient },
        );
        this.isRedisMode = true;
        this.logger.log('TaskQueue initialized in Redis / BullMQ mode.');
      } catch (err: any) {
        this.logger.warn(`Failed to connect to Redis (${err.message}). Falling back to in-process mode.`);
        this.isRedisMode = false;
      }
    } else {
      this.logger.log('No REDIS_URL provided. TaskQueue operating in in-process mode.');
    }
  }

  async onModuleDestroy() {
    if (this.worker) await this.worker.close();
    if (this.queue) await this.queue.close();
    if (this.redisClient) await this.redisClient.quit();
  }

  async enqueueTask(name: string, data: any): Promise<void> {
    if (this.isRedisMode && this.queue) {
      await this.queue.add(name, data, { attempts: 3, backoff: { type: 'exponential', delay: 2000 } });
    } else {
      // Exécution asynchrone en-process
      setImmediate(async () => {
        try {
          await this.processJob(name, data);
        } catch (err: any) {
          this.logger.error(`In-process task ${name} failed: ${err.message}`);
        }
      });
    }
  }

  private async processJob(name: string, data: any): Promise<void> {
    this.logger.log(`Processing background task: ${name}`);
    switch (name) {
      case 'notifications.dispatch':
        // Logique de dispatch e-mail / SMS
        break;
      case 'reports.auto_triage':
        // Logique de tri automatique
        break;
      default:
        this.logger.debug(`Task ${name} executed with data: ${JSON.stringify(data)}`);
    }
  }
}
