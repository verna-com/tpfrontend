import type { ProductValues } from "@/types/product-master.schemas";
import type {
  ProductDocumentAsset,
  ProductMediaAsset,
} from "@/types/product-master";

export const emptyProduct = (): ProductValues => {
  const now = new Date().toISOString();
  return {
    id: `product-draft-${Date.now()}`,
    name: "",
    description: "",
    divisionId: "",
    categoryId: "",
    brandId: "",
    productType: "standard",
    catalogScope: "company",
    ownerCompanyId: null,
    availableBranchIds: [],
    status: "draft",
    images: [],
    documents: [],
    tags: [],
    hsnCode: "",
    taxId: "",
    trackBatch: false,
    trackSerial: false,
    warrantyMonths: 0,
    createdAt: now,
    updatedAt: now,
    unitConversions: [],
    saleUnit: "",
    purchaseUnit: "",
    stockUnit: "",
    subcategoryId: "",
    tileMaterial: "",
    tileSize: "",
    tileLength: "",
    tileWidth: "",
    tileThickness: "",
    surfaceFinish: "",
    design: "",
    colour: "",
    shape: "",
    grade: "",
    usage: "",
    edgeType: "",
    conversionFactor: 1,
    piecesPerBox: 0,
    sqftPerBox: 0,
    sqmPerBox: 0,
    boxesPerPallet: 0,
    grossWeight: 0,
    netWeight: 0,
    packagingType: "",
  };
};

function asAssetRows(
  value: string,
  kind: "image" | "document",
): ProductMediaAsset[] | ProductDocumentAsset[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) =>
      kind === "image"
        ? { id: `image-${index}-${line}`, url: line, sortOrder: index }
        : {
            id: `document-${index}-${line}`,
            name: line.split("/").pop() ?? line,
            url: line,
          },
    );
}

/** The media tab's free-text fields as product fields. */
export interface AssetText {
  imageText: string;
  documentText: string;
  tagText: string;
}

export function assetFields({ imageText, documentText, tagText }: AssetText): {
  images: ProductMediaAsset[];
  documents: ProductDocumentAsset[];
  tags: string[];
} {
  return {
    images: asAssetRows(imageText, "image") as ProductMediaAsset[],
    documents: asAssetRows(documentText, "document") as ProductDocumentAsset[],
    tags: tagText
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  };
}

/** The same lines and separators {@link assetFields} reads back. */
export function assetText(values: {
  images: readonly { url: string }[];
  documents: readonly { url: string }[];
  tags: readonly string[];
}): AssetText {
  return {
    imageText: values.images.map((item) => item.url).join("\n"),
    documentText: values.documents.map((item) => item.url).join("\n"),
    tagText: values.tags.join(", "),
  };
}

export function errorMessage(
  errors: Record<string, { message?: string }>,
  name: string,
): string | null {
  return errors[name]?.message ?? null;
}
