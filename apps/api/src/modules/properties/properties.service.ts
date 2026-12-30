import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Property, PropertyPhoto, Booking, PropertyBoost } from '../../database/entities';
import {
  CreatePropertyDto,
  UpdatePropertyDto,
  PublishPropertyDto,
  SearchPropertiesQueryDto,
  CreateBoostDto,
  PropertyStatus,
  BookingStatus,
  UserRole,
  AgencyRole,
  FREE_LISTING_LIMIT,
  BoostStatus,
  BOOST_PRICING,
  communesOfCity,
} from '@alerte-residence/shared';
import { StorageService } from '../storage/storage.service';
import { PlanService } from '../../common/services/plan.service';
import { PaymentsService } from '../payments/payments.service';
import { EmailService } from '../email/email.service';

@Injectable()
export class PropertiesService {
  constructor(
    private dataSource: DataSource,
    private storageService: StorageService,
    private planService: PlanService,
    private paymentsService: PaymentsService,
    private emailService: EmailService,
  ) {}

  async create(dto: CreatePropertyDto, user: any) {
    const propertyRepo = this.dataSource.getRepository(Property);

    if (user.role === UserRole.AGENCY_STAFF && user.agencyRole === AgencyRole.STAFF) {
      throw new ForbiddenException('Seul le Manager de l\'agence peut créer une nouvelle annonce.');
    }

    if (user.role !== UserRole.ADMIN) {
      const limit = this.planService.getListingLimit(user);
      const scopeWhere =
        user.role === UserRole.AGENCY_STAFF && user.organizationId
          ? { organizationId: user.organizationId }
          : { ownerId: user.id };
      const currentCount = await propertyRepo.count({ where: scopeWhere });

      if (currentCount >= limit) {
        throw new BadRequestException(
          limit === FREE_LISTING_LIMIT
            ? `Vous avez atteint la limite de ${limit} annonce(s) gratuite(s). Souscrivez à une formule Pro dans Espace Pro pour publier davantage d'annonces.`
            : `Limite de ${limit} annonce(s) atteinte pour votre formule. Passez à une formule supérieure dans Espace Pro pour en publier plus.`,
        );
      }
    }

    const { latitude, longitude } = dto.location;
    const locationGeoJson = { type: 'Point', coordinates: [longitude, latitude] };

    const property = propertyRepo.create({
      title: dto.title.trim(),
      description: dto.description.trim(),
      type: dto.type,
      status: PropertyStatus.DRAFT,
      location: locationGeoJson as any,
      addressDetails: dto.addressDetails,
      commune: dto.commune,
      bedrooms: dto.bedrooms,
      bathrooms: dto.bathrooms,
      maxGuests: dto.maxGuests,
      amenities: dto.amenities || [],
      pricePerNightCfa: dto.pricePerNightCfa,
      cleaningFeeCfa: dto.cleaningFeeCfa,
      minStayNights: dto.minStayNights,
      ownerId: user.id,
      organizationId: user.organizationId || null,
    });

    const saved = await propertyRepo.save(property);
    return this.findById(saved.id);
  }

  async update(id: string, dto: UpdatePropertyDto, user: any) {
    const propertyRepo = this.dataSource.getRepository(Property);
    const property = await this.getOwnedProperty(id, user);

    if (dto.title !== undefined) property.title = dto.title.trim();
    if (dto.description !== undefined) property.description = dto.description.trim();
    if (dto.type !== undefined) property.type = dto.type;
    if (dto.addressDetails !== undefined) property.addressDetails = dto.addressDetails;
    if (dto.commune !== undefined) property.commune = dto.commune;
    if (dto.bedrooms !== undefined) property.bedrooms = dto.bedrooms;
    if (dto.bathrooms !== undefined) property.bathrooms = dto.bathrooms;
    if (dto.maxGuests !== undefined) property.maxGuests = dto.maxGuests;
    if (dto.amenities !== undefined) property.amenities = dto.amenities;
    if (dto.pricePerNightCfa !== undefined) property.pricePerNightCfa = dto.pricePerNightCfa;
    if (dto.cleaningFeeCfa !== undefined) property.cleaningFeeCfa = dto.cleaningFeeCfa;
    if (dto.minStayNights !== undefined) property.minStayNights = dto.minStayNights;
    if (dto.location !== undefined) {
      const { latitude, longitude } = dto.location;
      property.location = { type: 'Point', coordinates: [longitude, latitude] } as any;
    }

    await propertyRepo.save(property);
    return this.findById(id);
  }

  async publish(id: string, user: any, dto: PublishPropertyDto) {
    const propertyRepo = this.dataSource.getRepository(Property);
    const property = await this.getOwnedProperty(id, user);

    if (property.moderatedAt) {
      throw new ForbiddenException(
        "Cette annonce a été retirée par l'équipe Alerte Résidence. Contactez-nous pour la faire rétablir.",
      );
    }

    if (!property.photos || property.photos.length === 0) {
      throw new BadRequestException('Ajoutez au moins une photo avant de publier votre annonce.');
    }

    // La déclaration de bonne foi (case cochée côté client) est déjà exigée par PublishPropertySchema
    // (déclarationAccepted doit valoir strictement true) ; on ne peut pas atteindre ce point sans elle.
    void dto;

    property.status = PropertyStatus.PUBLISHED;
    await propertyRepo.save(property);

    await this.emailService.sendPropertyPublishedEmail(user.email, user.fullName, property.title);

    return this.findById(id);
  }

  async unpublish(id: string, user: any) {
    const propertyRepo = this.dataSource.getRepository(Property);
    const property = await this.getOwnedProperty(id, user);
    property.status = PropertyStatus.SUSPENDED;
    await propertyRepo.save(property);
    return this.findById(id);
  }

  /** Supprime définitivement une annonce. Refusé si des réservations (même passées) existent, pour préserver l'historique. */
  async remove(id: string, user: any) {
    const propertyRepo = this.dataSource.getRepository(Property);
    const bookingRepo = this.dataSource.getRepository(Booking);
    const property = await this.getOwnedProperty(id, user);

    const bookingsCount = await bookingRepo.count({ where: { propertyId: property.id } });
    if (bookingsCount > 0) {
      throw new BadRequestException(
        'Cette annonce a des réservations associées et ne peut pas être supprimée. Dépubliez-la plutôt pour la retirer de la recherche.',
      );
    }

    await propertyRepo.remove(property);
    return { success: true };
  }

  /** Initie l'achat d'une mise en avant payante (boost) pour une annonce. */
  async createBoost(id: string, dto: CreateBoostDto, user: any) {
    const property = await this.getOwnedProperty(id, user);
    this.paymentsService.assertPaymentsAvailable();
    const { priceCfa, durationDays } = BOOST_PRICING[dto.tier];

    const boostRepo = this.dataSource.getRepository(PropertyBoost);
    const boost = await boostRepo.save(
      boostRepo.create({
        propertyId: property.id,
        tier: dto.tier,
        amountCfa: priceCfa,
        durationDays,
        status: BoostStatus.PENDING,
      }),
    );

    return this.paymentsService.createBoostCheckout(boost, property.title, dto.paymentMethod, dto.phoneNumber, user);
  }

  async addPhoto(id: string, file: Express.Multer.File, user: any) {
    const photoRepo = this.dataSource.getRepository(PropertyPhoto);
    const property = await this.getOwnedProperty(id, user);

    const uploaded = await this.storageService.uploadFile(file);
    const photo = await photoRepo.save(
      photoRepo.create({
        propertyId: property.id,
        url: uploaded.url,
        thumbnailUrl: null,
        filename: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        displayOrder: property.photos?.length || 0,
      }),
    );

    return photo;
  }

  async myProperties(user: any) {
    const propertyRepo = this.dataSource.getRepository(Property);
    const query = propertyRepo.createQueryBuilder('p').leftJoinAndSelect('p.photos', 'photos');

    if (user.role === UserRole.AGENCY_STAFF && user.organizationId) {
      query.where('p.organizationId = :orgId', { orgId: user.organizationId });
    } else {
      query.where('p.ownerId = :ownerId', { ownerId: user.id });
    }

    query.orderBy('p.createdAt', 'DESC');
    const properties = await query.getMany();
    return Promise.all(properties.map((p) => this.formatPropertyResponse(p)));
  }

  async search(filters: SearchPropertiesQueryDto) {
    const propertyRepo = this.dataSource.getRepository(Property);
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const query = propertyRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.photos', 'photos')
      .where('p.status = :status', { status: PropertyStatus.PUBLISHED });

    if (filters.commune) {
      query.andWhere('LOWER(p.commune) = LOWER(:commune)', { commune: filters.commune });
    } else if (filters.city) {
      // Une ville couvre plusieurs communes (Abidjan) ou une seule (Bouaké, San-Pédro…)
      const communes = communesOfCity(filters.city).map((name) => name.toLowerCase());
      query.andWhere('LOWER(p.commune) IN (:...communes)', { communes });
    }

    if (filters.type) {
      query.andWhere('p.type = :type', { type: filters.type });
    }

    if (filters.guests) {
      query.andWhere('p.maxGuests >= :guests', { guests: filters.guests });
    }

    if (filters.minPrice !== undefined) {
      query.andWhere('p.pricePerNightCfa >= :minPrice', { minPrice: filters.minPrice });
    }

    if (filters.maxPrice !== undefined) {
      query.andWhere('p.pricePerNightCfa <= :maxPrice', { maxPrice: filters.maxPrice });
    }

    if (filters.bbox) {
      const parts = filters.bbox.split(',').map((v) => parseFloat(v.trim()));
      if (parts.length === 4 && !parts.some(isNaN)) {
        const [minLng, minLat, maxLng, maxLat] = parts;
        query.andWhere(
          'p.location && ST_MakeEnvelope(:minLng, :minLat, :maxLng, :maxLat, 4326)',
          { minLng, minLat, maxLng, maxLat },
        );
      }
    }

    // Exclusion des biens indisponibles sur la période demandée. Seule une réservation acceptée par
    // l'hôte occupe les dates : une simple demande en attente ne bloque pas le calendrier.
    if (filters.checkIn && filters.checkOut) {
      query.andWhere(
        `NOT EXISTS (
          SELECT 1 FROM bookings b
          WHERE b."propertyId" = p.id
          AND b.status = 'confirmed'
          AND b."checkInDate" < :checkOut
          AND b."checkOutDate" > :checkIn
        )`,
        { checkIn: filters.checkIn, checkOut: filters.checkOut },
      );
    }

    const countQuery = query.clone();

    // Mise en avant payante (boost) : les annonces boostées actives remontent en tête
    const boostExists = `EXISTS (
      SELECT 1 FROM property_boosts pb
      WHERE pb."propertyId" = p.id AND pb.status = 'active' AND pb."endsAt" > now()
    )`;
    query
      .addSelect(boostExists, 'isboosted')
      .orderBy('isboosted', 'DESC')
      .addOrderBy('p.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const [{ entities, raw }, total] = await Promise.all([query.getRawAndEntities(), countQuery.getCount()]);
    const formatted = await Promise.all(
      entities.map((p, i) => this.formatPropertyResponse(p, raw[i]?.isboosted === true)),
    );

    return {
      items: formatted,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string) {
    const propertyRepo = this.dataSource.getRepository(Property);
    const property = await propertyRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.photos', 'photos')
      .leftJoinAndSelect('p.owner', 'owner')
      .where('p.id = :id', { id })
      .getOne();

    if (!property) {
      throw new NotFoundException('Annonce introuvable.');
    }

    return this.formatPropertyResponse(property);
  }

  /**
   * Fiche consultée depuis le site : une annonce retirée par l'équipe n'existe plus pour le public.
   * Seuls son hôte, son agence et l'équipe la voient encore (pour la corriger ou la rétablir).
   */
  async findVisibleById(id: string, viewer?: { id: string; role: UserRole; organizationId?: string | null } | null) {
    const property = await this.dataSource.getRepository(Property).findOne({ where: { id } });
    if (property?.moderatedAt) {
      const isOwner = !!viewer && property.ownerId === viewer.id;
      const isSameAgency =
        !!viewer && viewer.role === UserRole.AGENCY_STAFF && !!viewer.organizationId && property.organizationId === viewer.organizationId;
      const isAdmin = viewer?.role === UserRole.ADMIN;
      if (!isOwner && !isSameAgency && !isAdmin) {
        throw new NotFoundException('Annonce introuvable.');
      }
    }
    return this.findById(id);
  }

  /**
   * Les dates sont-elles déjà attribuées à une réservation confirmée de ce bien ?
   * Une demande en attente n'occupe pas les dates : seule l'acceptation par l'hôte les attribue.
   */
  async hasOverlappingBooking(
    propertyId: string,
    checkInDate: string,
    checkOutDate: string,
    excludeBookingId?: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const bookingRepo = (manager ?? this.dataSource).getRepository(Booking);
    const query = bookingRepo
      .createQueryBuilder('b')
      .where('b.propertyId = :propertyId', { propertyId })
      .andWhere('b.status = :confirmed', { confirmed: BookingStatus.CONFIRMED })
      .andWhere('b.checkInDate < :checkOutDate', { checkOutDate })
      .andWhere('b.checkOutDate > :checkInDate', { checkInDate });

    if (excludeBookingId) {
      query.andWhere('b.id != :excludeBookingId', { excludeBookingId });
    }

    return !!(await query.getOne());
  }

  private async getOwnedProperty(id: string, user: any): Promise<Property> {
    const propertyRepo = this.dataSource.getRepository(Property);
    const property = await propertyRepo.findOne({ where: { id }, relations: ['photos'] });
    if (!property) {
      throw new NotFoundException('Annonce introuvable.');
    }

    const isOwner = property.ownerId === user.id;
    const isSameAgency = user.role === UserRole.AGENCY_STAFF && user.organizationId && property.organizationId === user.organizationId;
    const isAdmin = user.role === UserRole.ADMIN;

    if (!isOwner && !isSameAgency && !isAdmin) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à gérer cette annonce.');
    }

    return property;
  }

  private async formatPropertyResponse(property: Property, isBoosted = false) {
    let lat = 5.3484;
    let lng = -4.0270;

    if (property.location && typeof property.location === 'object' && (property.location as any).coordinates) {
      const coords = (property.location as any).coordinates;
      lng = coords[0];
      lat = coords[1];
    } else {
      const propertyRepo = this.dataSource.getRepository(Property);
      const raw = await propertyRepo
        .createQueryBuilder('p')
        .select('ST_AsGeoJSON(p.location)', 'geojson')
        .where('p.id = :id', { id: property.id })
        .getRawOne();
      if (raw?.geojson) {
        try {
          const parsed = JSON.parse(raw.geojson);
          lng = parsed.coordinates[0];
          lat = parsed.coordinates[1];
        } catch (e) {}
      }
    }

    return {
      id: property.id,
      title: property.title,
      description: property.description,
      type: property.type,
      status: property.status,
      moderatedAt: property.moderatedAt ? property.moderatedAt.toISOString() : null,
      moderationReason: property.moderatedAt ? property.moderationReason ?? null : null,
      location: {
        latitude: lat,
        longitude: lng,
        address: property.addressDetails,
        commune: property.commune,
      },
      addressDetails: property.addressDetails,
      commune: property.commune,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      maxGuests: property.maxGuests,
      amenities: property.amenities,
      pricePerNightCfa: property.pricePerNightCfa,
      cleaningFeeCfa: property.cleaningFeeCfa,
      minStayNights: property.minStayNights,
      trustScore: property.trustScore,
      isBoosted,
      ownerId: property.ownerId,
      organizationId: property.organizationId,
      photos: (property.photos || [])
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((photo) => ({
          id: photo.id,
          url: photo.url,
          thumbnailUrl: photo.thumbnailUrl,
          filename: photo.filename,
          mimeType: photo.mimeType,
          sizeBytes: photo.sizeBytes,
        })),
      createdAt: property.createdAt.toISOString(),
      updatedAt: property.updatedAt.toISOString(),
    };
  }
}
