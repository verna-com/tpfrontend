import type { Division, ListParams, ListResult } from "@/types/domain";
import type {
  ActivityLog,
  AttributeDefinition,
  Brand,
  BulkPriceAdjustmentPreview,
  BulkPriceAdjustmentRequest,
  BulkPriceAdjustmentResult,
  Category,
  HSNCode,
  PriceEntry,
  PriceEntryKey,
  PriceList,
  Product,
  TaxRate,
  Unit,
  Variant,
} from "@/types/product-master";
import type {
  EntityService,
  MockServiceControls,
  ServiceScope,
} from "@/services/contracts";

export type {
  PriceEntryKey,
  PriceAdjustmentType,
  PriceRoundingOptions,
  BulkPriceAdjustmentRequest,
  PriceAdjustmentPreviewRow,
  BulkPriceAdjustmentPreview,
  BulkPriceAdjustmentResult,
} from "@/types/product-master";

export interface ProductService
  extends EntityService<Product>, MockServiceControls {}
export interface VariantService
  extends EntityService<Variant>, MockServiceControls {}
export interface CategoryService
  extends EntityService<Category>, MockServiceControls {}
export interface BrandService
  extends EntityService<Brand>, MockServiceControls {}
export interface UnitService extends EntityService<Unit>, MockServiceControls {}
export interface AttributeService
  extends EntityService<AttributeDefinition>, MockServiceControls {}
export interface TaxService
  extends EntityService<TaxRate>, MockServiceControls {}
export interface PriceListService
  extends EntityService<PriceList>, MockServiceControls {}
export interface DivisionService
  extends EntityService<Division>, MockServiceControls {}

export interface HSNService extends MockServiceControls {
  list(params: ListParams): Promise<ListResult<HSNCode>>;
  get(code: string, scope: ServiceScope): Promise<HSNCode | null>;
  create(
    data: Omit<HSNCode, "code"> & { code?: string },
    scope: ServiceScope,
  ): Promise<HSNCode>;
  update(
    code: string,
    patch: Partial<HSNCode>,
    scope: ServiceScope,
  ): Promise<HSNCode>;
  delete(code: string, scope: ServiceScope): Promise<void>;
}

export interface ActivityLogService extends MockServiceControls {
  list(params: ListParams): Promise<ListResult<ActivityLog>>;
  get(id: string, scope: ServiceScope): Promise<ActivityLog | null>;
}

export interface PriceService extends MockServiceControls {
  list(params: ListParams): Promise<ListResult<PriceEntry>>;
  get(key: PriceEntryKey, scope: ServiceScope): Promise<PriceEntry | null>;
  create(data: PriceEntry, scope: ServiceScope): Promise<PriceEntry>;
  update(
    key: PriceEntryKey,
    patch: Partial<PriceEntry>,
    scope: ServiceScope,
  ): Promise<PriceEntry>;
  delete(key: PriceEntryKey, scope: ServiceScope): Promise<void>;
  previewBulkAdjustment(
    request: BulkPriceAdjustmentRequest,
    scope: ServiceScope,
  ): Promise<BulkPriceAdjustmentPreview>;
  confirmBulkAdjustment(
    preview: BulkPriceAdjustmentPreview,
    scope: ServiceScope,
  ): Promise<BulkPriceAdjustmentResult>;
  applyBulkAdjustment(
    request: BulkPriceAdjustmentRequest,
    scope: ServiceScope,
  ): Promise<BulkPriceAdjustmentPreview>;
}
