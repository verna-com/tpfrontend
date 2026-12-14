/**
 * In-memory store for the tax, category, HSN, product and discount masters.
 * It lives in the browser tab, so the demo data resets on reload like the other
 * seeds. The rules follow the master requirements document.
 */
import type {
  DiscountRecord,
  DiscountRecordInput,
  GstRate,
  GstRateInput,
  HsnCode,
  HsnCodeInput,
  ProductCategory,
  ProductCategoryInput,
  ProductRecord,
  ProductRecordInput,
  ProductSubcategory,
  ProductSubcategoryInput,
  TileSpec,
  TileSpecInput,
  TileSpecKind,
  UomInput,
  UomRecord,
} from "@/types/product-tax-master";

const wait = () => new Promise((resolve) => setTimeout(resolve, 60));
const clone = <T>(value: T): T => structuredClone(value);

function fail(message: string): never {
  throw new Error(message);
}

const code = (value: string) => value.trim().toUpperCase();
const sameText = (one: string, other: string) =>
  one.trim().toLowerCase() === other.trim().toLowerCase();

const seedRates: GstRate[] = [
  ["GST-0", 0, "GST 0%"],
  ["GST-5", 5, "GST 5%"],
  ["GST-12", 12, "GST 12%"],
  ["GST-18", 18, "GST 18%"],
  ["GST-28", 28, "GST 28%"],
].map(([rateCode, percent, description]) => ({
  id: `gst-${rateCode}`,
  code: rateCode as string,
  percent: percent as number,
  description: description as string,
  effectiveFrom: "2026-04-01",
  effectiveTo: "",
  status: "active",
  createdAt: "2026-04-01T09:30:00.000Z",
}));

const seedCategories: ProductCategory[] = [
  ["CAT-FLR", "Floor Tiles"],
  ["CAT-WAL", "Wall Tiles"],
  ["CAT-OUT", "Outdoor Tiles"],
  ["CAT-SAN", "Sanitaryware"],
  ["CAT-ADH", "Tile Adhesives & Grouts"],
].map(([categoryCode, name]) => ({
  id: `cat-${categoryCode}`,
  code: categoryCode as string,
  name: name as string,
  status: "active" as const,
  createdAt: "2026-04-01T09:35:00.000Z",
}));

const seedSubcategories: ProductSubcategory[] = [
  ["SUB-VIT", "Vitrified Tiles", "CAT-FLR"],
  ["SUB-CER-F", "Ceramic Floor Tiles", "CAT-FLR"],
  ["SUB-PGVT", "Glazed Vitrified Tiles (GVT/PGVT)", "CAT-FLR"],
  ["SUB-CER-W", "Ceramic Wall Tiles", "CAT-WAL"],
  ["SUB-PAR", "Parking Tiles", "CAT-OUT"],
].map(([subCode, name, categoryCode]) => ({
  id: `sub-${subCode}`,
  code: subCode as string,
  name: name as string,
  categoryId: `cat-${categoryCode}`,
  status: "active" as const,
  createdAt: "2026-04-01T09:40:00.000Z",
}));

const seedHsn: HsnCode[] = [
  ["6907", "Ceramic tiles, unglazed (verify classification)", "CAT-FLR"],
  ["6908", "Glazed ceramic tiles (verify classification)", "CAT-WAL"],
  ["3214", "Tile adhesives and grouts", "CAT-ADH"],
].map(([hsn, description, categoryCode]) => ({
  id: `hsn-${hsn}`,
  code: hsn as string,
  description: description as string,
  categoryId: `cat-${categoryCode}`,
  gstRateId: "gst-GST-18",
  effectiveFrom: "2026-04-01",
  effectiveTo: "",
  status: "active" as const,
  createdAt: "2026-04-01T09:45:00.000Z",
}));

const seedProducts: ProductRecord[] = [
  {
    id: "product-tpg-tl-001",
    code: "TPG-TL-001",
    name: "Premium Floor Tile",
    categoryId: "cat-CAT-FLR",
    subcategoryId: "sub-SUB-VIT",
    hsnId: "hsn-6907",
    brand: "TP Tiles",
    productType: "Finished Goods",
    description: "Premium glossy vitrified floor tile",
    barcode: "8901234567890",
    status: "active",
    tileMaterial: "Vitrified",
    tileSize: "600 × 600 mm",
    tileLength: "600 mm",
    tileWidth: "600 mm",
    tileThickness: "9 mm",
    surfaceFinish: "Glossy",
    design: "Marble",
    colour: "White",
    shape: "Square",
    grade: "Grade A",
    usage: "Floor",
    edgeType: "Rectified",
    baseUnit: "PCS",
    purchaseUnit: "BOX",
    salesUnit: "BOX",
    conversionFactor: 4,
    piecesPerBox: 4,
    sqftPerBox: 15.5,
    sqmPerBox: 1.44,
    boxesPerPallet: 40,
    grossWeight: 28,
    netWeight: 27,
    packagingType: "Carton Box",
    createdAt: "2026-04-02T09:30:00.000Z",
  },
  {
    id: "product-tpg-wl-001",
    code: "TPG-WL-001",
    name: "Glossy Wall Tile",
    categoryId: "cat-CAT-WAL",
    subcategoryId: "sub-SUB-CER-W",
    hsnId: "hsn-6908",
    brand: "TP Tiles",
    productType: "Finished Goods",
    description: "Glossy ceramic wall tile",
    barcode: "8901234567906",
    status: "active",
    tileMaterial: "Ceramic",
    tileSize: "300 × 600 mm",
    tileLength: "300 mm",
    tileWidth: "600 mm",
    tileThickness: "8 mm",
    surfaceFinish: "Glossy",
    design: "Wooden",
    colour: "Grey",
    shape: "Rectangle",
    grade: "Grade A",
    usage: "Wall",
    edgeType: "Non-Rectified",
    baseUnit: "PCS",
    purchaseUnit: "BOX",
    salesUnit: "BOX",
    conversionFactor: 6,
    piecesPerBox: 6,
    sqftPerBox: 11.6,
    sqmPerBox: 1.08,
    boxesPerPallet: 48,
    grossWeight: 22,
    netWeight: 21,
    packagingType: "Carton Box",
    createdAt: "2026-04-02T09:35:00.000Z",
  },
];

const seedDiscounts: DiscountRecord[] = [
  {
    id: "disc-DISC-FLR-JAN27",
    code: "DISC-FLR-JAN27",
    name: "Floor Tiles New Year Offer",
    categoryId: "cat-CAT-FLR",
    percent: 10,
    fromDate: "2027-01-01",
    toDate: "2027-01-31",
    status: "active",
    createdAt: "2026-12-01T09:30:00.000Z",
  },
  {
    id: "disc-DISC-WAL-JAN27",
    code: "DISC-WAL-JAN27",
    name: "Wall Tiles Offer",
    categoryId: "cat-CAT-WAL",
    percent: 5,
    fromDate: "2027-01-01",
    toDate: "2027-01-15",
    status: "active",
    createdAt: "2026-12-01T09:35:00.000Z",
  },
];

/** Tile specification values, one list per product field (requirement 5.2). */
const tileSpecSeed: [TileSpecKind, string[]][] = [
  ["material", ["Ceramic", "Vitrified", "Porcelain"]],
  ["size", ["600 × 600 mm", "300 × 600 mm", "800 × 800 mm"]],
  ["length", ["300 mm", "600 mm", "800 mm"]],
  ["width", ["300 mm", "600 mm", "800 mm"]],
  ["thickness", ["8 mm", "9 mm", "10 mm"]],
  ["surfaceFinish", ["Glossy", "Matte", "Satin", "Textured"]],
  ["design", ["Marble", "Wooden", "Stone"]],
  ["colour", ["White", "Grey", "Brown", "Beige"]],
  ["shape", ["Square", "Rectangle"]],
  ["grade", ["Grade A", "Grade B"]],
  ["usage", ["Floor", "Wall", "Outdoor"]],
  ["edgeType", ["Rectified", "Non-Rectified"]],
];

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const seedTileSpecs: TileSpec[] = tileSpecSeed.flatMap(([kind, values]) =>
  values.map((value) => ({
    id: `spec-${kind}-${slug(value)}`,
    kind,
    value,
    status: "active" as const,
    createdAt: "2026-04-01T09:50:00.000Z",
  })),
);

/** Units of measurement and packaging types (requirement 5.3). */
const seedUoms: UomRecord[] = [
  ["unit", "PCS", "Pieces", "Individual tile count"],
  ["unit", "BOX", "Box", "Purchase, packing or sales unit"],
  ["unit", "SQFT", "Square feet", "Tile coverage / sales quantity"],
  ["unit", "SQM", "Square metres", "Tile coverage / sales quantity"],
  ["unit", "PALLET", "Pallet", "Warehouse and transport packaging"],
  ["unit", "KG", "Kilogram", "Weight"],
  [
    "packaging",
    "PKG-CARTON",
    "Carton Box",
    "Corrugated carton used to pack tiles",
  ],
  ["packaging", "PKG-PALLET", "Pallet pack", "Tiles shipped on a pallet"],
  ["packaging", "PKG-BAG", "Bag", "Bagged grout or adhesive"],
  ["packaging", "PKG-LOOSE", "Loose", "Loose tiles with no pack"],
].map(([kind, uomCode, name, meaning]) => ({
  id: `uom-${uomCode}`,
  kind: kind as UomRecord["kind"],
  code: uomCode as string,
  name: name as string,
  meaning: meaning as string,
  status: "active" as const,
  createdAt: "2026-04-01T09:55:00.000Z",
}));

/** The product field that each tile specification value fills. */
const tileSpecField: Record<TileSpecKind, keyof ProductRecord> = {
  material: "tileMaterial",
  size: "tileSize",
  length: "tileLength",
  width: "tileWidth",
  thickness: "tileThickness",
  surfaceFinish: "surfaceFinish",
  design: "design",
  colour: "colour",
  shape: "shape",
  grade: "grade",
  usage: "usage",
  edgeType: "edgeType",
};

let rates = seedRates;
let categories = seedCategories;
let subcategories = seedSubcategories;
let hsnCodes = seedHsn;
let products = seedProducts;
let discounts = seedDiscounts;
let tileSpecs = seedTileSpecs;
let uoms = seedUoms;
let nextId = 1;

const stamp = (prefix: string) => `${prefix}-${Date.now()}-${nextId++}`;
const now = () => new Date().toISOString();

/** Dates are ISO text, so a simple string compare orders them. */
function checkDates(from: string, to: string, label: string) {
  if (!from) fail(`${label} date is required`);
  if (to && to < from) fail("The end date must be on or after the start date");
}

/** Saves a new record or replaces the record with the same id. */
function upsert<T extends { id: string; createdAt: string }>(
  list: T[],
  input: T,
  id: string | undefined,
): T[] {
  if (!id) return [...list, input];
  if (!list.some((row) => row.id === id)) fail("Record not found");
  return list.map((row) =>
    row.id === id ? { ...input, createdAt: row.createdAt } : row,
  );
}

const activeRate = (id: string) =>
  rates.find((row) => row.id === id && row.status === "active");
const activeCategory = (id: string) =>
  categories.find((row) => row.id === id && row.status === "active");

export const productTaxMasterService = {
  listGstRates: async (): Promise<GstRate[]> => {
    await wait();
    return clone(rates);
  },

  saveGstRate: async (input: GstRateInput): Promise<GstRate> => {
    await wait();
    const rateCode = code(input.code);
    if (!rateCode) fail("GST rate code is required");
    if (!input.description.trim()) fail("Rate description is required");
    if (
      !Number.isFinite(input.percent) ||
      input.percent < 0 ||
      input.percent > 100
    )
      fail("GST rate must be between 0 and 100");
    if (
      rates.some((row) => row.id !== input.id && sameText(row.code, rateCode))
    )
      fail(`GST rate code ${rateCode} already exists`);
    checkDates(input.effectiveFrom, input.effectiveTo, "Effective from");

    const { id, ...fields } = input;
    const record: GstRate = {
      ...fields,
      code: rateCode,
      id: id ?? stamp("gst"),
      createdAt: now(),
    };
    rates = upsert(rates, record, id);
    return clone(rates.find((row) => row.id === record.id)!);
  },

  removeGstRate: async (id: string): Promise<void> => {
    await wait();
    if (hsnCodes.some((row) => row.gstRateId === id))
      fail("This rate is used by an HSN code");
    rates = rates.filter((row) => row.id !== id);
  },

  listCategories: async (): Promise<ProductCategory[]> => {
    await wait();
    return clone(categories);
  },

  saveCategory: async (
    input: ProductCategoryInput,
  ): Promise<ProductCategory> => {
    await wait();
    const categoryCode = code(input.code);
    if (!categoryCode) fail("Category code is required");
    if (!input.name.trim()) fail("Category name is required");
    if (
      categories.some(
        (row) => row.id !== input.id && sameText(row.code, categoryCode),
      )
    )
      fail(`Category code ${categoryCode} already exists`);
    if (
      categories.some(
        (row) => row.id !== input.id && sameText(row.name, input.name),
      )
    )
      fail(`Category name ${input.name.trim()} already exists`);

    const { id, ...fields } = input;
    const record: ProductCategory = {
      ...fields,
      code: categoryCode,
      id: id ?? stamp("cat"),
      createdAt: now(),
    };
    if (id && record.status === "inactive") {
      if (
        subcategories.some(
          (row) => row.categoryId === id && row.status === "active",
        )
      )
        fail("Mark the subcategories of this category inactive first");
      if (
        discounts.some(
          (row) => row.categoryId === id && row.status === "active",
        )
      )
        fail("Mark the discounts of this category inactive first");
    }
    categories = upsert(categories, record, id);
    return clone(categories.find((row) => row.id === record.id)!);
  },

  removeCategory: async (id: string): Promise<void> => {
    await wait();
    if (subcategories.some((row) => row.categoryId === id))
      fail("This category has subcategories");
    if (products.some((row) => row.categoryId === id))
      fail("This category is used by a product");
    categories = categories.filter((row) => row.id !== id);
  },

  listSubcategories: async (): Promise<ProductSubcategory[]> => {
    await wait();
    return clone(subcategories);
  },

  saveSubcategory: async (
    input: ProductSubcategoryInput,
  ): Promise<ProductSubcategory> => {
    await wait();
    const subCode = code(input.code);
    if (!subCode) fail("Subcategory code is required");
    if (!input.name.trim()) fail("Subcategory name is required");
    if (!categories.some((row) => row.id === input.categoryId))
      fail("Select the product category of this subcategory");
    if (!input.id && !activeCategory(input.categoryId))
      fail("Select an active product category");
    if (
      subcategories.some(
        (row) => row.id !== input.id && sameText(row.code, subCode),
      )
    )
      fail(`Subcategory code ${subCode} already exists`);
    if (
      subcategories.some(
        (row) =>
          row.id !== input.id &&
          row.categoryId === input.categoryId &&
          sameText(row.name, input.name),
      )
    )
      fail(
        `Subcategory name ${input.name.trim()} already exists in this category`,
      );

    const { id, ...fields } = input;
    const record: ProductSubcategory = {
      ...fields,
      code: subCode,
      id: id ?? stamp("sub"),
      createdAt: now(),
    };
    subcategories = upsert(subcategories, record, id);
    return clone(subcategories.find((row) => row.id === record.id)!);
  },

  removeSubcategory: async (id: string): Promise<void> => {
    await wait();
    if (products.some((row) => row.subcategoryId === id))
      fail("This subcategory is used by a product");
    subcategories = subcategories.filter((row) => row.id !== id);
  },

  listHsnCodes: async (): Promise<HsnCode[]> => {
    await wait();
    return clone(hsnCodes);
  },

  saveHsnCode: async (input: HsnCodeInput): Promise<HsnCode> => {
    await wait();
    const hsnCode = input.code.trim();
    if (!hsnCode) fail("HSN code is required");
    if (!input.description.trim()) fail("HSN description is required");
    if (!input.gstRateId) fail("Select a GST rate for this HSN code");
    if (!input.id && !activeRate(input.gstRateId))
      fail("Select an active GST rate");
    if (
      input.categoryId &&
      !categories.some((row) => row.id === input.categoryId)
    )
      fail("Select a product category from the master");
    if (
      hsnCodes.some((row) => row.id !== input.id && sameText(row.code, hsnCode))
    )
      fail(`HSN code ${hsnCode} already exists`);
    checkDates(input.effectiveFrom, input.effectiveTo, "Effective from");

    const { id, ...fields } = input;
    const record: HsnCode = {
      ...fields,
      code: hsnCode,
      id: id ?? stamp("hsn"),
      createdAt: now(),
    };
    hsnCodes = upsert(hsnCodes, record, id);
    return clone(hsnCodes.find((row) => row.id === record.id)!);
  },

  removeHsnCode: async (id: string): Promise<void> => {
    await wait();
    if (products.some((row) => row.hsnId === id))
      fail("This HSN code is used by a product");
    hsnCodes = hsnCodes.filter((row) => row.id !== id);
  },

  listProducts: async (): Promise<ProductRecord[]> => {
    await wait();
    return clone(products);
  },

  saveProduct: async (input: ProductRecordInput): Promise<ProductRecord> => {
    await wait();
    const productCode = code(input.code);
    if (!productCode) fail("Product code is required");
    if (!input.name.trim()) fail("Product name is required");
    if (!categories.some((row) => row.id === input.categoryId))
      fail("Select the product category");
    const subcategory = subcategories.find(
      (row) => row.id === input.subcategoryId,
    );
    if (!subcategory) fail("Select the product subcategory");
    if (subcategory.categoryId !== input.categoryId)
      fail("That subcategory belongs to another category");
    if (!input.hsnId) fail("Select the HSN code");
    if (!input.id) {
      if (!activeCategory(input.categoryId)) fail("Select an active category");
      if (subcategory.status !== "active") fail("Select an active subcategory");
      if (
        !hsnCodes.some(
          (row) => row.id === input.hsnId && row.status === "active",
        )
      )
        fail("Select an active HSN code");
    }
    if (
      products.some(
        (row) => row.id !== input.id && sameText(row.code, productCode),
      )
    )
      fail(`Product code ${productCode} already exists`);

    const { id, ...fields } = input;
    const record: ProductRecord = {
      ...fields,
      code: productCode,
      id: id ?? stamp("product"),
      createdAt: now(),
    };
    products = upsert(products, record, id);
    return clone(products.find((row) => row.id === record.id)!);
  },

  removeProduct: async (id: string): Promise<void> => {
    await wait();
    products = products.filter((row) => row.id !== id);
  },

  listTileSpecs: async (): Promise<TileSpec[]> => {
    await wait();
    return clone(tileSpecs);
  },

  saveTileSpec: async (input: TileSpecInput): Promise<TileSpec> => {
    await wait();
    if (!tileSpecField[input.kind]) fail("Select the tile field");
    const value = input.value.trim();
    if (!value) fail("Specification value is required");
    if (
      tileSpecs.some(
        (row) =>
          row.id !== input.id &&
          row.kind === input.kind &&
          sameText(row.value, value),
      )
    )
      fail(`Value ${value} already exists for this tile field`);

    const { id, ...fields } = input;
    const record: TileSpec = {
      ...fields,
      value,
      id: id ?? stamp("spec"),
      createdAt: now(),
    };
    tileSpecs = upsert(tileSpecs, record, id);
    return clone(tileSpecs.find((row) => row.id === record.id)!);
  },

  removeTileSpec: async (id: string): Promise<void> => {
    await wait();
    const spec = tileSpecs.find((row) => row.id === id);
    if (!spec) fail("Record not found");
    const field = tileSpecField[spec.kind];
    if (products.some((row) => sameText(String(row[field] ?? ""), spec.value)))
      fail("This value is used by a product");
    tileSpecs = tileSpecs.filter((row) => row.id !== id);
  },

  listUoms: async (): Promise<UomRecord[]> => {
    await wait();
    return clone(uoms);
  },

  saveUom: async (input: UomInput): Promise<UomRecord> => {
    await wait();
    const uomCode = code(input.code);
    if (!uomCode) fail("Unit code is required");
    if (!input.name.trim()) fail("Unit name is required");
    if (input.kind !== "unit" && input.kind !== "packaging")
      fail("Select the kind of record");
    if (uoms.some((row) => row.id !== input.id && sameText(row.code, uomCode)))
      fail(`Code ${uomCode} already exists`);
    if (
      uoms.some(
        (row) =>
          row.id !== input.id &&
          row.kind === input.kind &&
          sameText(row.name, input.name),
      )
    )
      fail(`Name ${input.name.trim()} already exists`);

    const { id, ...fields } = input;
    const record: UomRecord = {
      ...fields,
      code: uomCode,
      id: id ?? stamp("uom"),
      createdAt: now(),
    };
    uoms = upsert(uoms, record, id);
    return clone(uoms.find((row) => row.id === record.id)!);
  },

  removeUom: async (id: string): Promise<void> => {
    await wait();
    const uom = uoms.find((row) => row.id === id);
    if (!uom) fail("Record not found");
    const used = products.some((row) =>
      uom.kind === "unit"
        ? [row.baseUnit, row.purchaseUnit, row.salesUnit].some((unit) =>
            sameText(unit, uom.code),
          )
        : sameText(row.packagingType, uom.name),
    );
    if (used) fail("This record is used by a product");
    uoms = uoms.filter((row) => row.id !== id);
  },

  listDiscounts: async (): Promise<DiscountRecord[]> => {
    await wait();
    return clone(discounts);
  },

  saveDiscount: async (input: DiscountRecordInput): Promise<DiscountRecord> => {
    await wait();
    const discountCode = code(input.code);
    if (!discountCode) fail("Discount code is required");
    if (!input.name.trim()) fail("Discount name is required");
    if (!categories.some((row) => row.id === input.categoryId))
      fail("Select the product category of this discount");
    if (!input.id && !activeCategory(input.categoryId))
      fail("Select an active product category");
    if (
      !Number.isFinite(input.percent) ||
      input.percent <= 0 ||
      input.percent > 100
    )
      fail("Discount must be greater than 0 and not more than 100");
    checkDates(input.fromDate, input.toDate, "From");
    if (
      discounts.some(
        (row) => row.id !== input.id && sameText(row.code, discountCode),
      )
    )
      fail(`Discount code ${discountCode} already exists`);

    if (input.status === "active") {
      const overlap = discounts.find(
        (row) =>
          row.id !== input.id &&
          row.status === "active" &&
          row.categoryId === input.categoryId &&
          row.fromDate <= input.toDate &&
          input.fromDate <= row.toDate,
      );
      if (overlap)
        fail(
          `${overlap.code} already covers ${overlap.fromDate} to ${overlap.toDate} for this category`,
        );
    }

    const { id, ...fields } = input;
    const record: DiscountRecord = {
      ...fields,
      code: discountCode,
      id: id ?? stamp("disc"),
      createdAt: now(),
    };
    discounts = upsert(discounts, record, id);
    return clone(discounts.find((row) => row.id === record.id)!);
  },

  removeDiscount: async (id: string): Promise<void> => {
    await wait();
    discounts = discounts.filter((row) => row.id !== id);
  },
};
