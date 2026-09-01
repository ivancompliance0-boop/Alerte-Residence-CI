import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Organization } from '../../database/entities';

@Injectable()
export class OrganizationsService {
  constructor(private dataSource: DataSource) {}

  async findAll() {
    return this.dataSource.getRepository(Organization).find({
      order: { name: 'ASC' },
      select: ['id', 'name', 'sector', 'type', 'commune', 'contactEmail'],
    });
  }

  async findById(id: string) {
    return this.dataSource.getRepository(Organization).findOne({
      where: { id },
    });
  }
}
