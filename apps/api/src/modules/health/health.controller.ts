import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Public } from '../../common/decorators';

@Controller('health')
export class HealthController {
  constructor(private dataSource: DataSource) {}

  @Public()
  @Get()
  async checkHealth() {
    let dbStatus = false;
    let postgisVersion = 'unknown';

    try {
      const isConnected = this.dataSource.isInitialized;
      if (isConnected) {
        const result = await this.dataSource.query('SELECT PostGIS_Full_Version() as version;');
        dbStatus = true;
        postgisVersion = result?.[0]?.version ? String(result[0].version).slice(0, 50) : '3.x';
      }
    } catch (e: any) {
      dbStatus = false;
      postgisVersion = `error: ${e.message}`;
    }

    return {
      status: 'ok',
      service: 'Alerte Résidence CI API',
      timestamp: new Date().toISOString(),
      database: dbStatus,
      postgis: postgisVersion,
      environment: process.env.NODE_ENV || 'development',
      storageDriver: process.env.STORAGE_DRIVER || 'local',
      paymentDriver: process.env.PAYMENT_DRIVER || 'mock',
    };
  }
}
