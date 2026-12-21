import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Vet, VetSchema } from './entities/vet.entity.js';
import { VetsController } from './vets.controller.js';
import { VetsService } from './vets.service.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: Vet.name, schema: VetSchema }])],
  controllers: [VetsController],
  providers: [VetsService],
  exports: [VetsService],
})
export class VetsModule {}
