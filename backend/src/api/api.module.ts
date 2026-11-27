import { Module } from "@nestjs/common";
import { DocsService } from "../common/docs.service";
import { ApiService } from "./api.service";
import { ContractController } from "./contract.controller";

@Module({
  controllers: [ContractController],
  providers: [ApiService, DocsService],
  exports: [ApiService],
})
export class ApiModule {}
