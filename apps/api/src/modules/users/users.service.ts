import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User } from '../../database/entities';

@Injectable()
export class UsersService {
  constructor(private dataSource: DataSource) {}

  async findById(id: string) {
    const user = await this.dataSource.getRepository(User).findOne({
      where: { id },
      relations: ['organization'],
    });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable.');
    }
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }

  async updateProfile(id: string, updates: { fullName?: string; phone?: string; commune?: string; residenceName?: string }) {
    const repo = this.dataSource.getRepository(User);
    const user = await repo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    if (updates.fullName) user.fullName = updates.fullName;
    if (updates.phone !== undefined) user.phone = updates.phone;
    if (updates.commune !== undefined) user.commune = updates.commune;
    if (updates.residenceName !== undefined) user.residenceName = updates.residenceName;

    await repo.save(user);
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }
}
