import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Report, Attachment, StatusHistory, User } from '../../database/entities';
import {
  CreateReportDto,
  ReportStatus,
  ReportSeverity,
  UserRole,
  findNearestCommune,
} from '@alerte-residence/shared';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ReportsService {
  constructor(
    private dataSource: DataSource,
    private auditService: AuditService,
  ) {}

  async create(dto: CreateReportDto, user?: any, ipAddress?: string) {
    const reportRepo = this.dataSource.getRepository(Report);
    const attachmentRepo = this.dataSource.getRepository(Attachment);
    const historyRepo = this.dataSource.getRepository(StatusHistory);

    // Si un clientId est fourni, vérifier s'il existe déjà (idempotence)
    if (dto.clientId) {
      const existing = await reportRepo.findOne({
        where: { clientId: dto.clientId },
        relations: ['attachments', 'statusHistory'],
      });
      if (existing) {
        return this.formatReportResponse(existing);
      }
    }

    const { latitude, longitude } = dto.location;
    const commune = dto.commune || findNearestCommune(latitude, longitude);

    // Détection de doublons géographiques avec PostGIS (rayon 75m, fenêtre 72h)
    const seventyTwoHoursAgo = new Date(Date.now() - 72 * 60 * 60 * 1000);
    const duplicateCandidate = await reportRepo
      .createQueryBuilder('r')
      .where('r.category = :category', { category: dto.category })
      .andWhere('r.status NOT IN (:...closedStatuses)', {
        closedStatuses: [ReportStatus.REJECTED, ReportStatus.CLOSED],
      })
      .andWhere('r.submittedAt >= :seventyTwoHoursAgo', { seventyTwoHoursAgo })
      .andWhere(
        'ST_DWithin(r.location::geography, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, :radiusMeters)',
        { lng: longitude, lat: latitude, radiusMeters: 75 },
      )
      .getOne();

    const isDuplicate = !!duplicateCandidate;
    const duplicateOfReportId = duplicateCandidate ? duplicateCandidate.id : null;

    // Calcul du délai SLA initial
    const slaHours = this.getSlaHoursBySeverity(dto.severity || ReportSeverity.MEDIUM);
    const slaDeadline = new Date(Date.now() + slaHours * 3600 * 1000);

    // Créer le point spatial WKT PostGIS
    const locationWkt = `SRID=4326;POINT(${longitude} ${latitude})`;

    const report = reportRepo.create({
      clientId: dto.clientId || null,
      title: dto.title.trim(),
      description: dto.description.trim(),
      category: dto.category,
      severity: dto.severity || ReportSeverity.MEDIUM,
      status: ReportStatus.SUBMITTED,
      location: locationWkt as any,
      addressDetails: dto.addressDetails,
      commune,
      residenceName: dto.residenceName,
      userId: user?.id || null,
      suspectedDuplicate: isDuplicate,
      duplicateOfReportId,
      slaDeadline,
    });

    const savedReport = await reportRepo.save(report);

    // Sauvegarder les pièces jointes
    if (dto.attachments && dto.attachments.length > 0) {
      for (const att of dto.attachments) {
        await attachmentRepo.save(
          attachmentRepo.create({
            reportId: savedReport.id,
            url: att.url,
            filename: att.filename,
            mimeType: att.mimeType,
            sizeBytes: att.sizeBytes,
          }),
        );
      }
    }

    // Historique initial
    await historyRepo.save(
      historyRepo.create({
        reportId: savedReport.id,
        fromStatus: null,
        toStatus: ReportStatus.SUBMITTED,
        actorId: user?.id || null,
        actorName: user?.fullName || 'Citoyen (Anonyme/En ligne)',
        actorRole: user?.role || UserRole.CITIZEN,
        comment: isDuplicate
          ? 'Signalement créé. Doublon suspecté détecté dans un rayon de 75 mètres.'
          : 'Signalement créé et transmis pour qualification.',
      }),
    );

    await this.auditService.log({
      action: 'REPORT_CREATED',
      entityName: 'Report',
      entityId: savedReport.id,
      userId: user?.id || null,
      userRole: user?.role || UserRole.CITIZEN,
      ipAddress,
      details: {
        category: savedReport.category,
        commune: savedReport.commune,
        suspectedDuplicate: isDuplicate,
      },
    });

    return this.findById(savedReport.id);
  }

  async findById(id: string) {
    const reportRepo = this.dataSource.getRepository(Report);
    const report = await reportRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.attachments', 'att')
      .leftJoinAndSelect('r.statusHistory', 'hist')
      .leftJoinAndSelect('r.assignedOrganization', 'org')
      .leftJoinAndSelect('r.user', 'u')
      .where('r.id = :id', { id })
      .addSelect('ST_AsGeoJSON(r.location)', 'geojson')
      .orderBy('hist.createdAt', 'ASC')
      .getOne();

    if (!report) {
      throw new NotFoundException('Signalement introuvable.');
    }

    // Récupérer le GeoJSON extrait
    const raw = await reportRepo
      .createQueryBuilder('r')
      .select('ST_AsGeoJSON(r.location)', 'geojson')
      .where('r.id = :id', { id })
      .getRawOne();

    return this.formatReportResponse(report, raw?.geojson);
  }

  async list(filters: {
    userId?: string;
    organizationId?: string;
    commune?: string;
    category?: string;
    status?: string;
    severity?: string;
    bbox?: string; // minLng,minLat,maxLng,maxLat
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(filters.page || 1, 1);
    const limit = Math.min(filters.limit || 20, 100);
    const skip = (page - 1) * limit;

    const query = this.dataSource
      .getRepository(Report)
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.attachments', 'att')
      .leftJoinAndSelect('r.assignedOrganization', 'org');

    if (filters.userId) {
      query.andWhere('r.userId = :userId', { userId: filters.userId });
    }

    if (filters.organizationId) {
      query.andWhere('r.assignedOrganizationId = :orgId', { orgId: filters.organizationId });
    }

    if (filters.commune) {
      query.andWhere('LOWER(r.commune) = LOWER(:commune)', { commune: filters.commune });
    }

    if (filters.category) {
      query.andWhere('r.category = :category', { category: filters.category });
    }

    if (filters.status) {
      query.andWhere('r.status = :status', { status: filters.status });
    }

    if (filters.severity) {
      query.andWhere('r.severity = :severity', { severity: filters.severity });
    }

    if (filters.search) {
      query.andWhere(
        '(LOWER(r.title) LIKE :search OR LOWER(r.description) LIKE :search OR LOWER(r.residenceName) LIKE :search)',
        { search: `%${filters.search.toLowerCase()}%` },
      );
    }

    if (filters.bbox) {
      const parts = filters.bbox.split(',').map((v) => parseFloat(v.trim()));
      if (parts.length === 4 && !parts.some(isNaN)) {
        const [minLng, minLat, maxLng, maxLat] = parts;
        query.andWhere(
          'r.location && ST_MakeEnvelope(:minLng, :minLat, :maxLng, :maxLat, 4326)',
          { minLng, minLat, maxLng, maxLat },
        );
      }
    }

    query.orderBy('r.submittedAt', 'DESC');
    query.skip(skip).take(limit);

    const [items, total] = await query.getManyAndCount();

    // Extraire les GeoJSON pour chaque résultat
    const formatted = await Promise.all(
      items.map(async (item) => {
        const raw = await this.dataSource
          .getRepository(Report)
          .createQueryBuilder('r')
          .select('ST_AsGeoJSON(r.location)', 'geojson')
          .where('r.id = :id', { id: item.id })
          .getRawOne();
        return this.formatReportResponse(item, raw?.geojson);
      }),
    );

    return {
      items: formatted,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private formatReportResponse(report: Report, geojsonStr?: string) {
    let lat = 5.3484;
    let lng = -4.0270;

    if (geojsonStr) {
      try {
        const parsed = JSON.parse(geojsonStr);
        if (parsed.coordinates && parsed.coordinates.length >= 2) {
          lng = parsed.coordinates[0];
          lat = parsed.coordinates[1];
        }
      } catch (e) {}
    } else if (report.location && typeof report.location === 'object' && (report.location as any).coordinates) {
      const coords = (report.location as any).coordinates;
      lng = coords[0];
      lat = coords[1];
    }

    return {
      id: report.id,
      clientId: report.clientId,
      title: report.title,
      description: report.description,
      category: report.category,
      severity: report.severity,
      status: report.status,
      location: {
        latitude: lat,
        longitude: lng,
        address: report.addressDetails,
        commune: report.commune,
        neighborhood: report.residenceName,
      },
      addressDetails: report.addressDetails,
      commune: report.commune,
      residenceName: report.residenceName,
      userId: report.userId,
      assignedOrganizationId: report.assignedOrganizationId,
      assignedOrganization: report.assignedOrganization ? {
        id: report.assignedOrganization.id,
        name: report.assignedOrganization.name,
        sector: report.assignedOrganization.sector,
      } : null,
      assignedUserId: report.assignedUserId,
      suspectedDuplicate: report.suspectedDuplicate,
      duplicateOfReportId: report.duplicateOfReportId,
      rejectionReason: report.rejectionReason,
      resolutionNotes: report.resolutionNotes,
      slaDeadline: report.slaDeadline ? report.slaDeadline.toISOString() : null,
      slaEscalated: report.slaEscalated,
      slaEscalationLevel: report.slaEscalationLevel,
      submittedAt: report.submittedAt.toISOString(),
      updatedAt: report.updatedAt.toISOString(),
      resolvedAt: report.resolvedAt ? report.resolvedAt.toISOString() : null,
      closedAt: report.closedAt ? report.closedAt.toISOString() : null,
      attachments: (report.attachments || []).map((a) => ({
        id: a.id,
        url: a.url,
        thumbnailUrl: a.thumbnailUrl,
        filename: a.filename,
        mimeType: a.mimeType,
        sizeBytes: a.sizeBytes,
      })),
      statusHistory: (report.statusHistory || []).map((h) => ({
        id: h.id,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        actorId: h.actorId,
        actorName: h.actorName,
        actorRole: h.actorRole,
        comment: h.comment,
        createdAt: h.createdAt.toISOString(),
      })),
    };
  }

  private getSlaHoursBySeverity(severity: ReportSeverity): number {
    switch (severity) {
      case ReportSeverity.CRITICAL:
        return 4; // 4 heures
      case ReportSeverity.HIGH:
        return 24; // 24 heures
      case ReportSeverity.MEDIUM:
        return 72; // 72 heures (3 jours)
      case ReportSeverity.LOW:
      default:
        return 168; // 7 jours
    }
  }
}
