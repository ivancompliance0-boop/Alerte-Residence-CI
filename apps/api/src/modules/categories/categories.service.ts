import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Category } from '../../database/entities';

@Injectable()
export class CategoriesService {
  constructor(private dataSource: DataSource) {}

  async findAll() {
    return this.dataSource.getRepository(Category).find({
      where: { isActive: true },
      order: { displayOrder: 'ASC', name: 'ASC' },
    });
  }
}
