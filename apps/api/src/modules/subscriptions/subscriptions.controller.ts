import { Controller, Get } from '@nestjs/common';
import { SubscriptionsService } from './subscriptions.service';
import { CurrentUser } from '../../common/decorators';

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('me')
  async getMySubscription(@CurrentUser() user: any) {
    return this.subscriptionsService.getMySubscription(user);
  }

  @Get('entitlement')
  async getEntitlement(@CurrentUser() user: any) {
    return this.subscriptionsService.getEntitlementStatus(user);
  }
}
