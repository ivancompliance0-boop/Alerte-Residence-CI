import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { CinetPayGateway } from './gateways/cinetpay.gateway';
import { MockGateway } from './gateways/mock.gateway';

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService, CinetPayGateway, MockGateway],
  exports: [PaymentsService],
})
export class PaymentsModule {}
