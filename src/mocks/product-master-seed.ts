import type {
  ActivityLog,
  AttributeDefinition,
  Brand,
  Category,
  HSNCode,
  HsnDiscount,
  PriceEntry,
  PriceList,
  Product,
  ProductMasterSeedData,
  TaxRate,
  Unit,
  Variant,
} from "@/types/product-master";
import { hsnDiscountMaster } from "@/services/hsn-discount-engine";
import { branches, companies, divisions } from "./seed";

const SEED_DATE = "2026-04-01T09:00:00.000Z";
const UPDATED_DATE = "2026-06-30T16:30:00.000Z";
const EFFECTIVE_FROM = "2026-04-01";
const EFFECTIVE_TO = null;
const DEMO_TAG = "DEMO_DATA";

type DivisionId =
  | "tiles"
  | "pipes"
  | "hardware"
  | "roofing"
  | "paints"
  | "sanitary"
  | "electrical"
  | "plywood";

type UnitConversion = {
  baseUnit: string;
  alternateUnits: Array<{ unit: string; factorToBase: number }>;
};

type UnitPreset = {
  saleUnit: string;
  purchaseUnit: string;
  stockUnit: string;
  conversions: UnitConversion[];
};

/** One catalogue entry: the variant axis below rotates the shaded values. */
type DivisionSpec = {
  name: string;
  variantAxis: string;
  variantValues: string[];
  variantCount: number;
  categoryOffset: number;
};

type DivisionPlan = {
  id: DivisionId;
  brandId: string;
  taxId: string;
  hsnCode: string;
  unitPreset: UnitPreset;
  specs: DivisionSpec[];
};

const companyIds = new Set(companies.map((company) => company.id));
const branchIds = new Set(branches.map((branch) => branch.id));
const divisionIds = new Set(divisions.map((division) => division.id));

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Seed amounts are written in rupees and stored as integer paise. */
const paise = (rupees: number): number => Math.round(rupees * 100);
const markup = (cost: number, factor: number): number =>
  Math.round(cost * factor);

const getDivision = (divisionId: DivisionId) => {
  const division = divisions.find((item) => item.id === divisionId);
  if (!division) {
    throw new Error(`Missing seeded division: ${divisionId}`);
  }
  return division;
};

/**
 * PDF 1 §7 UOM codes: BOX, PCS, SQFT, SQM, MTR, KG, BAG, BDL, LTR.
 * Decimal allowed for SQFT / SQM / MTR / KG, not for PCS (PDF 1 §7).
 */
const units: Unit[] = [
  { id: "unit-box", name: "Box", symbol: "BOX", type: "pack" },
  { id: "unit-pcs", name: "Pieces", symbol: "PCS", type: "count" },
  { id: "unit-piece", name: "Piece", symbol: "PCS", type: "count" },
  { id: "unit-sqft", name: "Square Feet", symbol: "SQFT", type: "area" },
  { id: "unit-sqm", name: "Square Metre", symbol: "SQM", type: "area" },
  { id: "unit-m", name: "Metre", symbol: "MTR", type: "length" },
  { id: "unit-kg", name: "Kilogram", symbol: "KG", type: "weight" },
  { id: "unit-bag", name: "Bag", symbol: "BAG", type: "pack" },
  { id: "unit-bdl", name: "Bundle", symbol: "BDL", type: "pack" },
  { id: "unit-litre", name: "Litre", symbol: "LTR", type: "volume" },
];

/** PDF 1 §7 conversions: 1 BOX = 4 PCS; 1 BOX = 15.5 SQFT. */
const unitPresets: Record<DivisionId, UnitPreset> = {
  tiles: {
    saleUnit: "unit-box",
    purchaseUnit: "unit-box",
    stockUnit: "unit-pcs",
    conversions: [
      {
        baseUnit: "unit-pcs",
        alternateUnits: [{ unit: "unit-box", factorToBase: 4 }],
      },
      {
        baseUnit: "unit-sqft",
        alternateUnits: [
          { unit: "unit-box", factorToBase: 15.5 },
          { unit: "unit-sqm", factorToBase: 10.7639 },
        ],
      },
    ],
  },
  hardware: {
    saleUnit: "unit-pcs",
    purchaseUnit: "unit-pcs",
    stockUnit: "unit-pcs",
    conversions: [
      {
        baseUnit: "unit-pcs",
        alternateUnits: [{ unit: "unit-box", factorToBase: 100 }],
      },
    ],
  },
  pipes: {
    saleUnit: "unit-m",
    purchaseUnit: "unit-m",
    stockUnit: "unit-m",
    conversions: [
      {
        baseUnit: "unit-m",
        alternateUnits: [{ unit: "unit-bdl", factorToBase: 30 }],
      },
    ],
  },
  roofing: {
    saleUnit: "unit-m",
    purchaseUnit: "unit-m",
    stockUnit: "unit-m",
    conversions: [
      {
        baseUnit: "unit-m",
        alternateUnits: [{ unit: "unit-bdl", factorToBase: 30 }],
      },
    ],
  },
  paints: {
    saleUnit: "unit-litre",
    purchaseUnit: "unit-litre",
    stockUnit: "unit-litre",
    conversions: [
      {
        baseUnit: "unit-litre",
        alternateUnits: [{ unit: "unit-piece", factorToBase: 1 }],
      },
    ],
  },
  sanitary: {
    saleUnit: "unit-pcs",
    purchaseUnit: "unit-pcs",
    stockUnit: "unit-pcs",
    conversions: [
      {
        baseUnit: "unit-pcs",
        alternateUnits: [{ unit: "unit-piece", factorToBase: 1 }],
      },
    ],
  },
  electrical: {
    saleUnit: "unit-pcs",
    purchaseUnit: "unit-pcs",
    stockUnit: "unit-pcs",
    conversions: [
      {
        baseUnit: "unit-pcs",
        alternateUnits: [{ unit: "unit-piece", factorToBase: 1 }],
      },
    ],
  },
  plywood: {
    saleUnit: "unit-pcs",
    purchaseUnit: "unit-pcs",
    stockUnit: "unit-pcs",
    conversions: [
      {
        baseUnit: "unit-pcs",
        alternateUnits: [{ unit: "unit-piece", factorToBase: 1 }],
      },
    ],
  },
};

const taxRates: TaxRate[] = [
  {
    id: "tax-gst-0",
    name: "GST 0%",
    gstPercent: 0,
    cessPercent: 0,
    isActive: true,
  },
  {
    id: "tax-gst-5",
    name: "GST 5%",
    gstPercent: 5,
    cessPercent: 0,
    isActive: true,
  },
  {
    id: "tax-gst-12",
    name: "GST 12%",
    gstPercent: 12,
    cessPercent: 0,
    isActive: true,
  },
  {
    id: "tax-gst-18",
    name: "GST 18%",
    gstPercent: 18,
    cessPercent: 0,
    isActive: true,
  },
  {
    id: "tax-gst-28",
    name: "GST 28%",
    gstPercent: 28,
    cessPercent: 0,
    isActive: true,
  },
];

/**
 * PDF 1 §8 HSN table. Codes follow the standard building-material chapters
 * and are flagged for confirmation with the accountant before go-live.
 */
const hsnCodes: HSNCode[] = [
  {
    code: "6907",
    description: "Ceramic & vitrified tiles — confirm with accountant",
    defaultTaxId: "tax-gst-18",
  },
  {
    code: "6910",
    description: "Sanitaryware of ceramic — confirm with accountant",
    defaultTaxId: "tax-gst-18",
  },
  {
    code: "3917",
    description: "PVC/CPVC pipes, tubes and fittings — confirm with accountant",
    defaultTaxId: "tax-gst-18",
  },
  {
    code: "3208",
    description: "Paints and varnishes — confirm with accountant",
    defaultTaxId: "tax-gst-18",
  },
  {
    code: "4412",
    description: "Plywood and veneered panels — confirm with accountant",
    defaultTaxId: "tax-gst-18",
  },
  {
    code: "8536",
    description:
      "Switches, sockets and electrical apparatus — confirm with accountant",
    defaultTaxId: "tax-gst-18",
  },
  {
    code: "7210",
    description:
      "Flat-rolled coated steel (roofing sheets) — confirm with accountant",
    defaultTaxId: "tax-gst-18",
  },
  {
    code: "7318",
    description:
      "Screws, bolts and fasteners of iron/steel — confirm with accountant",
    defaultTaxId: "tax-gst-18",
  },
];

const hsnDiscounts: HsnDiscount[] = hsnDiscountMaster.map((rule) => ({
  ...rule,
}));

const priceLists: PriceList[] = [
  {
    id: "price-mrp",
    name: "MRP",
    isDefault: false,
    status: "active",
    taxInclusive: true,
  },
  {
    id: "price-retail",
    name: "Retail",
    isDefault: true,
    status: "active",
    taxInclusive: true,
  },
  {
    id: "price-dealer",
    name: "Dealer",
    isDefault: false,
    status: "active",
    taxInclusive: false,
  },
  {
    id: "price-contractor",
    name: "Contractor",
    isDefault: false,
    status: "active",
    taxInclusive: false,
  },
  {
    id: "price-project",
    name: "Project/Special",
    isDefault: false,
    status: "active",
    taxInclusive: false,
  },
];

const brandSeeds: Array<{
  id: string;
  name: string;
  divisionIds: DivisionId[];
  warranty: number;
}> = [
  {
    id: "brand-kajaria",
    name: "Kajaria",
    divisionIds: ["tiles"],
    warranty: 12,
  },
  {
    id: "brand-cera",
    name: "Cera",
    divisionIds: ["sanitary"],
    warranty: 36,
  },
  {
    id: "brand-astral",
    name: "Astral",
    divisionIds: ["pipes"],
    warranty: 24,
  },
  {
    id: "brand-asian-paints",
    name: "Asian Paints",
    divisionIds: ["paints"],
    warranty: 24,
  },
  {
    id: "brand-centuryply",
    name: "CenturyPly",
    divisionIds: ["plywood"],
    warranty: 24,
  },
  {
    id: "brand-anchor",
    name: "Anchor by Panasonic",
    divisionIds: ["electrical"],
    warranty: 24,
  },
  {
    id: "brand-jsw",
    name: "JSW Steel",
    divisionIds: ["roofing"],
    warranty: 24,
  },
  {
    id: "brand-hafele",
    name: "HAFELE",
    divisionIds: ["hardware"],
    warranty: 12,
  },
];

const brands: Brand[] = brandSeeds.map(
  (brand) =>
    ({
      id: brand.id,
      name: brand.name,
      divisionIds: brand.divisionIds,
      isAuthorizedDealer: true,
      defaultWarrantyMonths: brand.warranty,
      status: "active",
    }) as Brand,
);

/** Two root categories per division, each with a sub-category and two leaves. */
const categoryNames: Record<
  DivisionId,
  [string, string, string, string, string, string]
> = {
  tiles: [
    "Floor Tiles",
    "Wall Tiles",
    "Vitrified Tiles",
    "Ceramic Tiles",
    "Polished Vitrified",
    "Glazed Vitrified",
  ],
  sanitary: [
    "Water Closets",
    "Wash Basins",
    "One-Piece WCs",
    "Wall-Hung WCs",
    "Counter Basins",
    "Pedestal Basins",
  ],
  pipes: [
    "Pipes",
    "Fittings",
    "CPVC Pipes",
    "UPVC Pipes",
    "Couplers",
    "Elbows & Tees",
  ],
  paints: [
    "Interior Paints",
    "Exterior Paints",
    "Emulsions",
    "Weatherproof Coatings",
    "Primers",
    "Finishes",
  ],
  plywood: [
    "Plywood",
    "Boards & Panels",
    "Commercial Ply",
    "Marine Ply",
    "Block Boards",
    "MDF & HDF",
  ],
  electrical: [
    "Wiring Devices",
    "Lighting",
    "Switches & Sockets",
    "LED Fixtures",
    "MCBs",
    "Distribution Boards",
  ],
  roofing: [
    "Roofing Sheets",
    "Roof Accessories",
    "Colour-Coated Sheets",
    "Galvanised Sheets",
    "Ridge & Flashings",
    "Gutters",
  ],
  hardware: [
    "Door Hardware",
    "Fasteners",
    "Locks & Handles",
    "Screws & Anchors",
    "Hinges & Slides",
    "Bathroom Accessories",
  ],
};

const categories: Category[] = [];
const leafCategoryIds: Record<DivisionId, string[]> = {} as Record<
  DivisionId,
  string[]
>;

for (const division of divisions) {
  const divisionId = division.id as DivisionId;
  const names = categoryNames[divisionId];
  const rootA = `cat-${divisionId}-01`;
  const rootB = `cat-${divisionId}-02`;
  const subA = `cat-${divisionId}-11`;
  const subB = `cat-${divisionId}-12`;
  const leafA = `cat-${divisionId}-21`;
  const leafB = `cat-${divisionId}-22`;
  categories.push(
    {
      id: rootA,
      name: names[0],
      slug: slugify(names[0]),
      parentId: null,
      divisionId,
      sortOrder: 1,
      status: "active",
    } as Category,
    {
      id: rootB,
      name: names[1],
      slug: slugify(names[1]),
      parentId: null,
      divisionId,
      sortOrder: 2,
      status: "active",
    } as Category,
    {
      id: subA,
      name: names[2],
      slug: slugify(names[2]),
      parentId: rootA,
      divisionId,
      sortOrder: 1,
      status: "active",
    } as Category,
    {
      id: subB,
      name: names[3],
      slug: slugify(names[3]),
      parentId: rootB,
      divisionId,
      sortOrder: 2,
      status: "active",
    } as Category,
    {
      id: leafA,
      name: names[4],
      slug: slugify(names[4]),
      parentId: subA,
      divisionId,
      sortOrder: 1,
      status: "active",
    } as Category,
    {
      id: leafB,
      name: names[5],
      slug: slugify(names[5]),
      parentId: subB,
      divisionId,
      sortOrder: 2,
      status: "active",
    } as Category,
  );
  leafCategoryIds[divisionId] = [leafA, leafB];
}

/** The variant axis per division, matching the PDF product fields (shade, size, colour…). */
const attributeSeeds: Array<{
  id: string;
  name: string;
  type: "text" | "number" | "select" | "multiselect" | "colour";
  options: string[];
  unit: string;
  divisionIds: DivisionId[];
  isVariantAxis: boolean;
}> = [
  {
    id: "attr-tile-shade",
    name: "Shade/colour",
    type: "colour",
    options: ["Grey", "Beige", "Ivory", "Slate"],
    unit: "",
    divisionIds: ["tiles"],
    isVariantAxis: true,
  },
  {
    id: "attr-pipe-diameter",
    name: "Diameter",
    type: "select",
    options: ["15mm", "20mm", "25mm", "40mm", "50mm", "75mm"],
    unit: "mm",
    divisionIds: ["pipes"],
    isVariantAxis: true,
  },
  {
    id: "attr-paint-pack",
    name: "Pack size",
    type: "number",
    options: ["1", "4", "10"],
    unit: "L",
    divisionIds: ["paints"],
    isVariantAxis: true,
  },
  {
    id: "attr-ply-thickness",
    name: "Thickness",
    type: "number",
    options: ["6", "8", "12", "18", "19", "32"],
    unit: "mm",
    divisionIds: ["plywood"],
    isVariantAxis: true,
  },
  {
    id: "attr-elec-rating",
    name: "Rating",
    type: "select",
    options: ["6A", "16A", "32A", "9W", "12W", "18W"],
    unit: "",
    divisionIds: ["electrical"],
    isVariantAxis: true,
  },
  {
    id: "attr-roof-coating",
    name: "Coating",
    type: "select",
    options: ["Colour-Coated", "Galvanised", "AZ Coated"],
    unit: "",
    divisionIds: ["roofing"],
    isVariantAxis: true,
  },
  {
    id: "attr-hw-finish",
    name: "Finish",
    type: "select",
    options: ["Bright", "Satin", "Black"],
    unit: "",
    divisionIds: ["hardware"],
    isVariantAxis: true,
  },
  {
    id: "attr-sani-colour",
    name: "Colour",
    type: "colour",
    options: ["White", "Ivory"],
    unit: "",
    divisionIds: ["sanitary"],
    isVariantAxis: true,
  },
];

const attributeDefinitions: AttributeDefinition[] = attributeSeeds.map(
  (attribute) => ({ ...attribute }) as AttributeDefinition,
);

const plans: DivisionPlan[] = [
  {
    id: "tiles",
    brandId: "brand-kajaria",
    taxId: "tax-gst-18",
    hsnCode: "6907",
    unitPreset: unitPresets.tiles,
    specs: [
      {
        name: "Kajaria Vitrified Tile 600x600 Gloss",
        variantAxis: "attr-tile-shade",
        variantValues: ["Grey", "Beige", "Ivory"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Kajaria Vitrified Tile 600x600 Matt",
        variantAxis: "attr-tile-shade",
        variantValues: ["Grey", "Beige", "Slate"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Kajaria Vitrified Tile 600x1200 Gloss",
        variantAxis: "attr-tile-shade",
        variantValues: ["Grey", "Ivory"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Kajaria Vitrified Tile 800x800 Polished",
        variantAxis: "attr-tile-shade",
        variantValues: ["Grey", "Beige"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Kajaria Porcelain Tile 600x600 Grip",
        variantAxis: "attr-tile-shade",
        variantValues: ["Slate", "Grey"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Kajaria Ceramic Wall Tile 300x600 Gloss",
        variantAxis: "attr-tile-shade",
        variantValues: ["Ivory", "Beige"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Kajaria Ceramic Floor Tile 300x300 Matt",
        variantAxis: "attr-tile-shade",
        variantValues: ["Grey", "Ivory"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Kajaria Bathroom Wall Tile 300x450 Gloss",
        variantAxis: "attr-tile-shade",
        variantValues: ["Ivory", "Beige"],
        variantCount: 2,
        categoryOffset: 1,
      },
    ],
  },
  {
    id: "sanitary",
    brandId: "brand-cera",
    taxId: "tax-gst-18",
    hsnCode: "6910",
    unitPreset: unitPresets.sanitary,
    specs: [
      {
        name: "Cera One-Piece WC",
        variantAxis: "attr-sani-colour",
        variantValues: ["White", "Ivory"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Cera Wall-Hung WC",
        variantAxis: "attr-sani-colour",
        variantValues: ["White", "Ivory"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Cera Concealed Cistern",
        variantAxis: "attr-sani-colour",
        variantValues: ["White", "Ivory"],
        variantCount: 1,
        categoryOffset: 0,
      },
      {
        name: "Cera Counter-Top Wash Basin 600mm",
        variantAxis: "attr-sani-colour",
        variantValues: ["White", "Ivory"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Cera Pedestal Wash Basin",
        variantAxis: "attr-sani-colour",
        variantValues: ["White", "Ivory"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Cera Corner Wash Basin",
        variantAxis: "attr-sani-colour",
        variantValues: ["White", "Ivory"],
        variantCount: 1,
        categoryOffset: 1,
      },
    ],
  },
  {
    id: "pipes",
    brandId: "brand-astral",
    taxId: "tax-gst-18",
    hsnCode: "3917",
    unitPreset: unitPresets.pipes,
    specs: [
      {
        name: "Astral CPVC Pipe SDR 11",
        variantAxis: "attr-pipe-diameter",
        variantValues: ["15mm", "20mm", "25mm"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Astral UPVC Pipe SWR",
        variantAxis: "attr-pipe-diameter",
        variantValues: ["40mm", "50mm", "75mm"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Astral CPVC Coupler",
        variantAxis: "attr-pipe-diameter",
        variantValues: ["15mm", "20mm", "25mm"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Astral CPVC Elbow 90°",
        variantAxis: "attr-pipe-diameter",
        variantValues: ["15mm", "20mm", "25mm"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Astral CPVC Tee",
        variantAxis: "attr-pipe-diameter",
        variantValues: ["15mm", "20mm", "25mm"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Astral CPVC Ball Valve",
        variantAxis: "attr-pipe-diameter",
        variantValues: ["15mm", "20mm"],
        variantCount: 2,
        categoryOffset: 1,
      },
    ],
  },
  {
    id: "paints",
    brandId: "brand-asian-paints",
    taxId: "tax-gst-18",
    hsnCode: "3208",
    unitPreset: unitPresets.paints,
    specs: [
      {
        name: "Asian Paints Royale Luxury Emulsion",
        variantAxis: "attr-paint-pack",
        variantValues: ["1", "4", "10"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Asian Paints Tractor Emulsion",
        variantAxis: "attr-paint-pack",
        variantValues: ["4", "10"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Asian Paints Royale Shyne",
        variantAxis: "attr-paint-pack",
        variantValues: ["1", "4"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Asian Paints Apex Ultima Weatherproof",
        variantAxis: "attr-paint-pack",
        variantValues: ["4", "10"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Asian Paints Apex Weatherproof",
        variantAxis: "attr-paint-pack",
        variantValues: ["4", "10"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Asian Paints Decoprime Wall Primer",
        variantAxis: "attr-paint-pack",
        variantValues: ["4", "10"],
        variantCount: 2,
        categoryOffset: 0,
      },
    ],
  },
  {
    id: "plywood",
    brandId: "brand-centuryply",
    taxId: "tax-gst-18",
    hsnCode: "4412",
    unitPreset: unitPresets.plywood,
    specs: [
      {
        name: "CenturyPly Commercial Plywood",
        variantAxis: "attr-ply-thickness",
        variantValues: ["6", "12", "18"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "CenturyPly Marine Grade Plywood",
        variantAxis: "attr-ply-thickness",
        variantValues: ["12", "18"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "CenturyPly Boiling Waterproof Ply",
        variantAxis: "attr-ply-thickness",
        variantValues: ["18", "19"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "CenturyPly Block Board",
        variantAxis: "attr-ply-thickness",
        variantValues: ["18", "19"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "CenturyPly MDF Board",
        variantAxis: "attr-ply-thickness",
        variantValues: ["8", "12"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "CenturyPly Shuttering Ply",
        variantAxis: "attr-ply-thickness",
        variantValues: ["12", "18"],
        variantCount: 2,
        categoryOffset: 1,
      },
    ],
  },
  {
    id: "electrical",
    brandId: "brand-anchor",
    taxId: "tax-gst-18",
    hsnCode: "8536",
    unitPreset: unitPresets.electrical,
    specs: [
      {
        name: "Anchor Roma Modular Switch",
        variantAxis: "attr-elec-rating",
        variantValues: ["6A", "16A"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Anchor Roma Socket",
        variantAxis: "attr-elec-rating",
        variantValues: ["6A", "16A"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Anchor MCB Single Pole",
        variantAxis: "attr-elec-rating",
        variantValues: ["16A", "32A"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "Anchor LED Panel Light",
        variantAxis: "attr-elec-rating",
        variantValues: ["9W", "12W", "18W"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Anchor LED Downlight",
        variantAxis: "attr-elec-rating",
        variantValues: ["9W", "12W"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "Anchor LED Bulb",
        variantAxis: "attr-elec-rating",
        variantValues: ["9W", "12W"],
        variantCount: 2,
        categoryOffset: 1,
      },
    ],
  },
  {
    id: "roofing",
    brandId: "brand-jsw",
    taxId: "tax-gst-18",
    hsnCode: "7210",
    unitPreset: unitPresets.roofing,
    specs: [
      {
        name: "JSW Colour-Coated Roofing Sheet",
        variantAxis: "attr-roof-coating",
        variantValues: ["Colour-Coated"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "JSW Galvanised Roofing Sheet",
        variantAxis: "attr-roof-coating",
        variantValues: ["Galvanised"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "JSW Profile Sheet 3m",
        variantAxis: "attr-roof-coating",
        variantValues: ["Colour-Coated", "Galvanised"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "JSW Ridge Sheet",
        variantAxis: "attr-roof-coating",
        variantValues: ["Colour-Coated", "Galvanised"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "JSW Eave Flashing",
        variantAxis: "attr-roof-coating",
        variantValues: ["Colour-Coated", "Galvanised"],
        variantCount: 1,
        categoryOffset: 1,
      },
      {
        name: "JSW Gutter Profile",
        variantAxis: "attr-roof-coating",
        variantValues: ["Galvanised"],
        variantCount: 2,
        categoryOffset: 1,
      },
    ],
  },
  {
    id: "hardware",
    brandId: "brand-hafele",
    taxId: "tax-gst-18",
    hsnCode: "7318",
    unitPreset: unitPresets.hardware,
    specs: [
      {
        name: "HAFELE Mortise Door Lock",
        variantAxis: "attr-hw-finish",
        variantValues: ["Satin", "Bright"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "HAFELE Cylindrical Lock",
        variantAxis: "attr-hw-finish",
        variantValues: ["Satin", "Bright"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "HAFELE Door Handle",
        variantAxis: "attr-hw-finish",
        variantValues: ["Satin", "Black"],
        variantCount: 2,
        categoryOffset: 0,
      },
      {
        name: "HAFELE Cabinet Hinge",
        variantAxis: "attr-hw-finish",
        variantValues: ["Satin", "Bright"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "HAFELE Drawer Channel 450mm",
        variantAxis: "attr-hw-finish",
        variantValues: ["Satin"],
        variantCount: 2,
        categoryOffset: 1,
      },
      {
        name: "HAFELE Tower Bolt",
        variantAxis: "attr-hw-finish",
        variantValues: ["Satin", "Bright"],
        variantCount: 2,
        categoryOffset: 1,
      },
    ],
  },
];

const makeProduct = (
  plan: DivisionPlan,
  specIndex: number,
  categoryId: string,
): Product => {
  const division = getDivision(plan.id);
  const catalogScope = division.sharedAcrossGroup ? "group" : "company";
  const ownerCompanyId = division.sharedAcrossGroup
    ? null
    : (division.companyId ?? "company-tp");
  if (ownerCompanyId !== null && !companyIds.has(ownerCompanyId)) {
    throw new Error(`Missing seeded company: ${ownerCompanyId}`);
  }
  for (const branchId of division.branchIds) {
    if (!branchIds.has(branchId)) {
      throw new Error(`Missing seeded branch: ${branchId}`);
    }
  }
  const productId = `prod-${plan.id}-${String(specIndex + 1).padStart(3, "0")}`;
  return {
    id: productId,
    name: plan.specs[specIndex]!.name,
    description: `${division.name} · ${division.code} range for TP Group demo workflows.`,
    divisionId: plan.id,
    categoryId,
    brandId: plan.brandId,
    productType: "variant",
    catalogScope,
    ownerCompanyId,
    availableBranchIds: [...division.branchIds],
    status: "active",
    images: [],
    documents: [],
    tags: [DEMO_TAG, division.slug],
    hsnCode: plan.hsnCode,
    taxId: plan.taxId,
    // PDF 2 §4 keeps shade/lot batches for tiles (and paint shades); serials are cut.
    trackBatch: plan.id === "tiles" || plan.id === "paints",
    trackSerial: false,
    warrantyMonths: 24,
    saleUnit: plan.unitPreset.saleUnit,
    purchaseUnit: plan.unitPreset.purchaseUnit,
    stockUnit: plan.unitPreset.stockUnit,
    unitConversions: plan.unitPreset.conversions,
    createdAt: SEED_DATE,
    updatedAt: UPDATED_DATE,
  } as Product;
};

const makeVariant = (
  plan: DivisionPlan,
  product: Product,
  planIndex: number,
  specIndex: number,
  variantIndex: number,
): Variant => {
  const spec = plan.specs[specIndex]!;
  const variantId = `var-${plan.id}-${String(specIndex + 1).padStart(3, "0")}-${String(variantIndex + 1).padStart(2, "0")}`;
  const baseCost = 180 + ((specIndex * 137 + variantIndex * 83) % 4200);
  const costPrice = paise(baseCost);
  const saleUnit = plan.unitPreset.saleUnit;
  const division = getDivision(plan.id);
  return {
    id: variantId,
    productId: product.id,
    sku: `${division.code}-${String(specIndex + 1).padStart(3, "0")}-${String(variantIndex + 1).padStart(2, "0")}`,
    barcode: `890700${String(planIndex + 1).padStart(3, "0")}${String(specIndex + 1).padStart(3, "0")}${String(variantIndex + 1).padStart(2, "0")}`,
    attributeValues: {
      [spec.variantAxis]:
        spec.variantValues[variantIndex] ?? spec.variantValues[0]!,
    },
    unitOverrides: {
      saleUnit,
      purchaseUnit: plan.unitPreset.purchaseUnit,
      stockUnit: plan.unitPreset.stockUnit,
    },
    images: [],
    status: "active",
    stockSettings: Object.fromEntries(
      product.availableBranchIds.map((branchId) => [
        branchId,
        { reorderLevel: 10 + variantIndex, minStock: 2 + variantIndex },
      ]),
    ) as Record<string, { reorderLevel: number; minStock: number }>,
    costPrice,
  } as Variant;
};

const products: Product[] = [];
const variants: Variant[] = [];
const priceEntries: PriceEntry[] = [];

for (const [planIndex, plan] of plans.entries()) {
  if (!divisionIds.has(plan.id)) {
    throw new Error(`Missing seeded division: ${plan.id}`);
  }
  plan.specs.forEach((spec, specIndex) => {
    const categoryId = leafCategoryIds[plan.id]?.[spec.categoryOffset];
    if (!categoryId) {
      throw new Error(`Missing leaf category for ${plan.id}`);
    }
    const product = makeProduct(plan, specIndex, categoryId);
    products.push(product);
    for (
      let variantIndex = 0;
      variantIndex < spec.variantCount;
      variantIndex += 1
    ) {
      const variant = makeVariant(
        plan,
        product,
        planIndex,
        specIndex,
        variantIndex,
      );
      variants.push(variant);
      const costPrice = variant.costPrice;
      const retailPrice = markup(costPrice, 1.55);
      const dealerPrice = markup(costPrice, 1.32);
      const contractorPrice = markup(costPrice, 1.2);
      const mrpPrice = markup(costPrice, 1.8);
      const projectPrice = markup(costPrice, 1.12);
      const entries: Array<[string, number, string]> = [
        ["price-mrp", mrpPrice, "MRP benchmark"],
        ["price-retail", retailPrice, "Retail list price"],
        ["price-dealer", dealerPrice, "Dealer tier price"],
        ["price-contractor", contractorPrice, "Contractor tier price"],
        ["price-project", projectPrice, "Project negotiation floor"],
      ];
      entries.forEach(([priceListId, price, reason]) => {
        priceEntries.push({
          variantId: variant.id,
          priceListId,
          unit: plan.unitPreset.saleUnit,
          price,
          effectiveFrom: EFFECTIVE_FROM,
          effectiveTo: EFFECTIVE_TO,
          changedBy: "user-01",
          reason,
        } as PriceEntry);
      });
    }
  });
}

products.push({
  id: "prod-demo-incomplete-price-hsn",
  name: "Draft — awaiting HSN and price",
  description: "Draft record reserved for catalog data-quality demos.",
  divisionId: "tiles",
  categoryId: leafCategoryIds.tiles?.[0] ?? "cat-tiles-21",
  brandId: "brand-kajaria",
  productType: "variant",
  catalogScope: "group",
  ownerCompanyId: null,
  availableBranchIds: [...getDivision("tiles").branchIds],
  status: "draft",
  images: [],
  documents: [],
  tags: [DEMO_TAG, "NEEDS_DATA"],
  hsnCode: "",
  taxId: "",
  trackBatch: false,
  trackSerial: false,
  warrantyMonths: 12,
  saleUnit: unitPresets.tiles.saleUnit,
  purchaseUnit: unitPresets.tiles.purchaseUnit,
  stockUnit: unitPresets.tiles.stockUnit,
  unitConversions: unitPresets.tiles.conversions,
  createdAt: SEED_DATE,
  updatedAt: UPDATED_DATE,
});

const activityLogs: ActivityLog[] = products.slice(0, 24).map(
  (product, index) =>
    ({
      id: `activity-product-${String(index + 1).padStart(3, "0")}`,
      productId: product.id,
      action:
        index % 3 === 0
          ? "created"
          : index % 3 === 1
            ? "updated"
            : "status_changed",
      actor: index % 2 === 0 ? "user-01" : "user-02",
      details:
        index % 3 === 0
          ? "Demo product created"
          : index % 3 === 1
            ? "Demo product details updated"
            : "Demo product status reviewed",
      timestamp: SEED_DATE,
    }) as ActivityLog,
);

export const createProductMasterSeedData = (): ProductMasterSeedData =>
  ({
    categories,
    brands,
    units,
    attributes: attributeDefinitions,
    taxRates,
    hsnCodes,
    hsnDiscounts,
    products,
    variants,
    priceLists,
    priceEntries,
    activityLogs,
  }) as ProductMasterSeedData;

export const productMasterSeed: ProductMasterSeedData =
  createProductMasterSeedData();
