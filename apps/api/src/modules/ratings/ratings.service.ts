import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Rating } from '../../database/entities';
import { CreateRatingDto, ModerateRatingDto, BookingStatus, RatingStatus } from '@alerte-residence/shared';
import { BookingsService } from '../bookings/bookings.service';

@Injectable()
export class RatingsService {
  constructor(
    private dataSource: DataSource,
    private bookingsService: BookingsService,
  ) {}

  /** Note de satisfaction déposée par le voyageur sur une réservation terminée — une seule par réservation. */
  async create(bookingId: string, dto: CreateRatingDto, user: any) {
    const booking = await this.bookingsService.getVisibleBooking(bookingId, user);

    if (booking.guestUserId !== user.id) {
      throw new ForbiddenException('Seul le voyageur de cette réservation peut la noter.');
    }
    if (booking.status !== BookingStatus.COMPLETED) {
      throw new BadRequestException('Vous ne pouvez noter qu\'un séjour terminé.');
    }

    const ratingRepo = this.dataSource.getRepository(Rating);
    const existing = await ratingRepo.findOne({ where: { bookingId } });
    if (existing) {
      throw new BadRequestException('Vous avez déjà noté ce séjour.');
    }

    const saved = await ratingRepo.save(
      ratingRepo.create({
        bookingId,
        propertyId: booking.propertyId,
        authorId: user.id,
        score: dto.score,
        comment: dto.comment?.trim() || null,
        status: RatingStatus.PENDING,
      }),
    );

    return this.format(saved);
  }

  /** Notes approuvées d'une annonce, publiques, avec la moyenne. */
  async listForProperty(propertyId: string) {
    const ratingRepo = this.dataSource.getRepository(Rating);
    const ratings = await ratingRepo.find({
      where: { propertyId, status: RatingStatus.APPROVED },
      relations: ['author'],
      order: { createdAt: 'DESC' },
    });

    const average = ratings.length > 0 ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length : null;

    return {
      average: average !== null ? Math.round(average * 10) / 10 : null,
      count: ratings.length,
      items: ratings.map((r) => ({
        id: r.id,
        score: r.score,
        comment: r.comment,
        authorName: r.author?.fullName,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  /** Notes en attente de modération — administrateur uniquement. */
  async listPending() {
    const ratingRepo = this.dataSource.getRepository(Rating);
    const ratings = await ratingRepo.find({
      where: { status: RatingStatus.PENDING },
      relations: ['author', 'property'],
      order: { createdAt: 'ASC' },
    });

    return ratings.map((r) => ({
      id: r.id,
      score: r.score,
      comment: r.comment,
      authorName: r.author?.fullName,
      propertyTitle: r.property?.title,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async moderate(id: string, dto: ModerateRatingDto, admin: any) {
    const ratingRepo = this.dataSource.getRepository(Rating);
    const rating = await ratingRepo.findOne({ where: { id } });
    if (!rating) {
      throw new NotFoundException('Note introuvable.');
    }

    rating.status = dto.status;
    rating.moderatedBy = admin.id;
    rating.moderatedAt = new Date();
    await ratingRepo.save(rating);

    return this.format(rating);
  }

  private format(r: Rating) {
    return {
      id: r.id,
      bookingId: r.bookingId,
      propertyId: r.propertyId,
      score: r.score,
      comment: r.comment,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    };
  }
}
