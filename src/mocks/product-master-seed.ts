import type {
  ActivityLog,
  AttributeDefinition,
  Brand,
  Category,
  HSNCode,
  PriceEntry,
  PriceList,
  Product,
  ProductMasterSeedData,
  TaxRate,
  Unit,
  Variant,
} from "@/types/product-master";
import { branches, companies, divisions } from "./seed";

const SEED_DATE = "2026-04-01T09:00:00.000Z";
const UPDATED_DATE = "2026-06-30T16:30:00.000Z";
const EFFECTIVE_FROM = "2026-04-01";
const EFFECTIVE_TO = null;
const DEMO_TAG = "DEMO_DATA";

type DivisionId =
  | "kohler"
  | "steel"
  | "hardware"
  | "steel-cement"
  | "roofing"
  | "paints"
  | "sanitary"
  | "electrical"
  | "tiles"
  | "door-lock"
  | "modular-kitchen";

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

type DivisionPlan = {
  id: DivisionId;
  productCount: number;
  variantCount: number;
  brandId: string;
  productPrefix: string;
  taxId: string;
  hsnCode: string;
  unitPreset: UnitPreset;
  axisDefinitions: string[];
  axisValues: string[][];
};

const companyIds = new Set(companies.map((company) => company.id));
const branchIds = new Set(branches.map((branch) => branch.id));
const divisionIds = new Set(divisions.map((division) => division.id));

const asRecord = (entries: Array<[string, string]>): Record<string, string> =>
  Object.fromEntries(entries);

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

const units: Unit[] = [
  { id: "unit-pcs", name: "Pieces", symbol: "pcs", type: "count" },
  { id: "unit-piece", name: "Piece", symbol: "pc", type: "count" },
  { id: "unit-kg", name: "Kilogram", symbol: "kg", type: "weight" },
  { id: "unit-tonne", name: "Tonne", symbol: "t", type: "weight" },
  { id: "unit-mm", name: "Millimetre", symbol: "mm", type: "length" },
  { id: "unit-m", name: "Metre", symbol: "m", type: "length" },
  { id: "unit-sqft", name: "Square foot", symbol: "sq.ft", type: "area" },
  { id: "unit-sqm", name: "Square metre", symbol: "sq.m", type: "area" },
  { id: "unit-litre", name: "Litre", symbol: "L", type: "volume" },
  { id: "unit-box", name: "Box", symbol: "box", type: "pack" },
  { id: "unit-bag", name: "Bag", symbol: "bag", type: "pack" },
  { id: "unit-pack", name: "Pack", symbol: "pack", type: "pack" },
];

const unitPresets: Record<DivisionId, UnitPreset> = {
  tiles: {
    saleUnit: "unit-box",
    purchaseUnit: "unit-box",
    stockUnit: "unit-pcs",
    conversions: [
      {
        baseUnit: "unit-pcs",
        alternateUnits: [{ unit: "unit-box", factorToBase: 8 }],
      },
      {
        baseUnit: "unit-sqft",
        alternateUnits: [{ unit: "unit-box", factorToBase: 10.5 }],
      },
      {
        baseUnit: "unit-sqm",
        alternateUnits: [{ unit: "unit-box", factorToBase: 0.97548 }],
      },
    ],
  },
  steel: {
    saleUnit: "unit-kg",
    purchaseUnit: "unit-tonne",
    stockUnit: "unit-kg",
    conversions: [
      {
        baseUnit: "unit-kg",
        alternateUnits: [
          { unit: "unit-tonne", factorToBase: 1000 },
          { unit: "unit-piece", factorToBase: 6.2 },
        ],
      },
    ],
  },
  hardware: {
    saleUnit: "unit-piece",
    purchaseUnit: "unit-pcs",
    stockUnit: "unit-piece",
    conversions: [
      {
        baseUnit: "unit-piece",
        alternateUnits: [{ unit: "unit-pcs", factorToBase: 1 }],
      },
    ],
  },
  "steel-cement": {
    saleUnit: "unit-bag",
    purchaseUnit: "unit-bag",
    stockUnit: "unit-kg",
    conversions: [
      {
        baseUnit: "unit-kg",
        alternateUnits: [{ unit: "unit-bag", factorToBase: 50 }],
      },
    ],
  },
  roofing: {
    saleUnit: "unit-piece",
    purchaseUnit: "unit-piece",
    stockUnit: "unit-piece",
    conversions: [
      {
        baseUnit: "unit-piece",
        alternateUnits: [{ unit: "unit-pcs", factorToBase: 1 }],
      },
    ],
  },
  paints: {
    saleUnit: "unit-pack",
    purchaseUnit: "unit-pack",
    stockUnit: "unit-litre",
    conversions: [
      {
        baseUnit: "unit-litre",
        alternateUnits: [
          { unit: "unit-pack", factorToBase: 4 },
          { unit: "unit-litre", factorToBase: 1 },
        ],
      },
    ],
  },
  sanitary: {
    saleUnit: "unit-piece",
    purchaseUnit: "unit-piece",
    stockUnit: "unit-piece",
    conversions: [
      {
        baseUnit: "unit-piece",
        alternateUnits: [{ unit: "unit-pcs", factorToBase: 1 }],
      },
    ],
  },
  kohler: {
    saleUnit: "unit-piece",
    purchaseUnit: "unit-piece",
    stockUnit: "unit-piece",
    conversions: [
      {
        baseUnit: "unit-piece",
        alternateUnits: [{ unit: "unit-pcs", factorToBase: 1 }],
      },
    ],
  },
  electrical: {
    saleUnit: "unit-piece",
    purchaseUnit: "unit-piece",
    stockUnit: "unit-piece",
    conversions: [
      {
        baseUnit: "unit-piece",
        alternateUnits: [{ unit: "unit-pcs", factorToBase: 1 }],
      },
    ],
  },
  "door-lock": {
    saleUnit: "unit-piece",
    purchaseUnit: "unit-piece",
    stockUnit: "unit-piece",
    conversions: [
      {
        baseUnit: "unit-piece",
        alternateUnits: [{ unit: "unit-pcs", factorToBase: 1 }],
      },
    ],
  },
  "modular-kitchen": {
    saleUnit: "unit-piece",
    purchaseUnit: "unit-piece",
    stockUnit: "unit-piece",
    conversions: [
      {
        baseUnit: "unit-piece",
        alternateUnits: [{ unit: "unit-pcs", factorToBase: 1 }],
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

const hsnCodes: HSNCode[] = [
  {
    code: "DEMO-HSN-001",
    description: "Synthetic demo code for construction materials",
    defaultTaxId: "tax-gst-5",
  },
  {
    code: "DEMO-HSN-002",
    description: "Synthetic demo code for surface finishes",
    defaultTaxId: "tax-gst-12",
  },
  {
    code: "DEMO-HSN-003",
    description: "Synthetic demo code for fittings and fixtures",
    defaultTaxId: "tax-gst-18",
  },
  {
    code: "DEMO-HSN-004",
    description: "Synthetic demo code for electrical goods",
    defaultTaxId: "tax-gst-28",
  },
  {
    code: "DEMO-HSN-005",
    description: "Synthetic demo code for exempt sample items",
    defaultTaxId: "tax-gst-0",
  },
];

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
  { id: "brand-kohler", name: "Kohler", divisionIds: ["kohler"], warranty: 60 },
  {
    id: "brand-arcforge",
    name: "Arcforge",
    divisionIds: ["steel"],
    warranty: 12,
  },
  {
    id: "brand-boltcraft",
    name: "Boltcraft",
    divisionIds: ["hardware"],
    warranty: 12,
  },
  {
    id: "brand-stoneharbor",
    name: "Stoneharbor",
    divisionIds: ["steel-cement"],
    warranty: 12,
  },
  {
    id: "brand-rainstead",
    name: "Rainstead",
    divisionIds: ["roofing"],
    warranty: 24,
  },
  {
    id: "brand-colourloom",
    name: "Colourloom",
    divisionIds: ["paints"],
    warranty: 24,
  },
  {
    id: "brand-aquarise",
    name: "Aquarise",
    divisionIds: ["sanitary"],
    warranty: 36,
  },
  {
    id: "brand-lumicrest",
    name: "Lumicrest",
    divisionIds: ["electrical"],
    warranty: 24,
  },
  {
    id: "brand-pixelterra",
    name: "Pixelterra",
    divisionIds: ["tiles"],
    warranty: 12,
  },
  {
    id: "brand-lockmere",
    name: "Lockmere",
    divisionIds: ["door-lock"],
    warranty: 24,
  },
  {
    id: "brand-cabinetryx",
    name: "CabinetryX",
    divisionIds: ["modular-kitchen"],
    warranty: 24,
  },
];

const brands: Brand[] = brandSeeds.map(
  (brand) =>
    ({
      id: brand.id,
      name: brand.name,
      divisionIds: brand.divisionIds,
      isAuthorizedDealer: brand.id === "brand-kohler",
      defaultWarrantyMonths: brand.warranty,
      status: "active",
    }) as Brand,
);

const categoryNames: Record<
  DivisionId,
  [string, string, string, string, string, string]
> = {
  tiles: [
    "Floor Tiles",
    "Wall Tiles",
    "Indoor Surfaces",
    "Outdoor Surfaces",
    "Porcelain Range",
    "Ceramic Range",
  ],
  hardware: [
    "Fasteners",
    "Hand Tools",
    "Fixing Systems",
    "Workshop Tools",
    "Anchor Range",
    "Driver Range",
  ],
  kohler: [
    "Bathroom Fixtures",
    "Washroom Accessories",
    "Basin Collections",
    "Toilet Collections",
    "Sample Basins",
    "Sample Toilets",
  ],
  steel: [
    "Steel Sections",
    "Reinforcement",
    "Structural Profiles",
    "Bar Products",
    "Round Bars",
    "Flat Bars",
  ],
  "steel-cement": [
    "Cement",
    "Binding Materials",
    "Bagged Cement",
    "Repair Mixes",
    "OPC Range",
    "PPC Range",
  ],
  roofing: [
    "Roof Sheets",
    "Structural Roofing",
    "Profile Sheets",
    "Roof Accessories",
    "Coated Sheets",
    "Plain Sheets",
  ],
  paints: [
    "Decorative Paint",
    "Protective Coatings",
    "Interior Finish",
    "Exterior Finish",
    "Emulsion Range",
    "Primer Range",
  ],
  sanitary: [
    "Sanitaryware",
    "Bath Accessories",
    "Wash Basins",
    "Cisterns",
    "Counter Basins",
    "Wall Cisterns",
  ],
  electrical: [
    "Lighting",
    "Wiring Devices",
    "LED Fixtures",
    "Switchgear",
    "Downlights",
    "Modular Switches",
  ],
  "door-lock": [
    "Door Hardware",
    "Security Fittings",
    "Mortise Locks",
    "Cylindrical Locks",
    "Entry Series",
    "Privacy Series",
  ],
  "modular-kitchen": [
    "Kitchen Modules",
    "Storage Systems",
    "Base Modules",
    "Wall Modules",
    "Drawer Modules",
    "Shelf Modules",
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
    id: "attr-tile-size",
    name: "Size mm",
    type: "select",
    options: ["300x300", "600x600", "600x1200"],
    unit: "mm",
    divisionIds: ["tiles"],
    isVariantAxis: true,
  },
  {
    id: "attr-tile-finish",
    name: "Finish",
    type: "select",
    options: ["Matt", "Gloss", "Grip"],
    unit: "",
    divisionIds: ["tiles"],
    isVariantAxis: true,
  },
  {
    id: "attr-tile-shade",
    name: "Shade/colour",
    type: "colour",
    options: ["Sand", "Cloud", "Slate"],
    unit: "",
    divisionIds: ["tiles"],
    isVariantAxis: true,
  },
  {
    id: "attr-tile-surface",
    name: "Surface",
    type: "select",
    options: ["Indoor", "Outdoor", "Bathroom"],
    unit: "",
    divisionIds: ["tiles"],
    isVariantAxis: false,
  },
  {
    id: "attr-tile-thickness",
    name: "Thickness",
    type: "number",
    options: ["8", "10", "12"],
    unit: "mm",
    divisionIds: ["tiles"],
    isVariantAxis: false,
  },
  {
    id: "attr-tile-pieces",
    name: "Pieces per box",
    type: "number",
    options: ["4", "6", "8"],
    unit: "pcs",
    divisionIds: ["tiles"],
    isVariantAxis: false,
  },
  {
    id: "attr-tile-coverage",
    name: "Coverage per box",
    type: "number",
    options: ["8.5", "10.5", "12.0"],
    unit: "sq.ft",
    divisionIds: ["tiles"],
    isVariantAxis: false,
  },
  {
    id: "attr-tile-series",
    name: "Design series",
    type: "text",
    options: [],
    unit: "",
    divisionIds: ["tiles"],
    isVariantAxis: false,
  },
  {
    id: "attr-steel-grade",
    name: "Grade",
    type: "select",
    options: ["Fe 500", "Fe 550", "SS 304"],
    unit: "",
    divisionIds: ["steel", "steel-cement"],
    isVariantAxis: true,
  },
  {
    id: "attr-steel-diameter",
    name: "Diameter",
    type: "number",
    options: ["8", "10", "12", "16"],
    unit: "mm",
    divisionIds: ["steel"],
    isVariantAxis: true,
  },
  {
    id: "attr-steel-thickness",
    name: "Thickness",
    type: "number",
    options: ["2", "3", "5"],
    unit: "mm",
    divisionIds: ["steel"],
    isVariantAxis: false,
  },
  {
    id: "attr-steel-length",
    name: "Length",
    type: "number",
    options: ["6", "9", "12"],
    unit: "m",
    divisionIds: ["steel"],
    isVariantAxis: false,
  },
  {
    id: "attr-steel-weight",
    name: "Weight per piece",
    type: "number",
    options: ["6.2", "9.5", "14.8"],
    unit: "kg",
    divisionIds: ["steel"],
    isVariantAxis: false,
  },
  {
    id: "attr-cement-grade",
    name: "OPC/PPC grade",
    type: "select",
    options: ["OPC 43", "OPC 53", "PPC"],
    unit: "",
    divisionIds: ["steel-cement"],
    isVariantAxis: true,
  },
  {
    id: "attr-cement-bag-weight",
    name: "Bag weight",
    type: "number",
    options: ["50"],
    unit: "kg",
    divisionIds: ["steel-cement"],
    isVariantAxis: false,
  },
  {
    id: "attr-roof-thickness",
    name: "Sheet thickness",
    type: "number",
    options: ["0.35", "0.45", "0.50"],
    unit: "mm",
    divisionIds: ["roofing"],
    isVariantAxis: true,
  },
  {
    id: "attr-roof-length",
    name: "Length",
    type: "number",
    options: ["2.4", "3.0", "3.6"],
    unit: "m",
    divisionIds: ["roofing"],
    isVariantAxis: false,
  },
  {
    id: "attr-roof-coating",
    name: "Coating",
    type: "select",
    options: ["AZ Coated", "Colour Coated", "Galvanised"],
    unit: "",
    divisionIds: ["roofing"],
    isVariantAxis: true,
  },
  {
    id: "attr-roof-colour",
    name: "Colour",
    type: "colour",
    options: ["Terracotta", "Mist", "Graphite"],
    unit: "",
    divisionIds: ["roofing"],
    isVariantAxis: true,
  },
  {
    id: "attr-paint-shade",
    name: "Shade code",
    type: "text",
    options: ["CL-101", "CL-202", "CL-303"],
    unit: "",
    divisionIds: ["paints"],
    isVariantAxis: true,
  },
  {
    id: "attr-paint-base",
    name: "Base",
    type: "select",
    options: ["A Base", "B Base", "C Base"],
    unit: "",
    divisionIds: ["paints"],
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
    id: "attr-paint-finish",
    name: "Finish",
    type: "select",
    options: ["Matt", "Sheen", "Gloss"],
    unit: "",
    divisionIds: ["paints"],
    isVariantAxis: false,
  },
  {
    id: "attr-sanitary-collection",
    name: "Collection",
    type: "select",
    options: ["Arc", "Contour", "Harbour"],
    unit: "",
    divisionIds: ["sanitary", "kohler"],
    isVariantAxis: true,
  },
  {
    id: "attr-sanitary-model",
    name: "Dummy model number",
    type: "text",
    options: ["SAMPLE-01", "SAMPLE-02", "SAMPLE-03"],
    unit: "",
    divisionIds: ["sanitary", "kohler"],
    isVariantAxis: true,
  },
  {
    id: "attr-sanitary-colour",
    name: "Colour",
    type: "colour",
    options: ["White", "Biscuit", "Stone"],
    unit: "",
    divisionIds: ["sanitary", "kohler"],
    isVariantAxis: true,
  },
  {
    id: "attr-sanitary-warranty",
    name: "Warranty",
    type: "number",
    options: ["24", "36", "60"],
    unit: "months",
    divisionIds: ["sanitary", "kohler"],
    isVariantAxis: false,
  },
  {
    id: "attr-electrical-wattage",
    name: "Wattage",
    type: "number",
    options: ["9", "12", "18"],
    unit: "W",
    divisionIds: ["electrical"],
    isVariantAxis: true,
  },
  {
    id: "attr-electrical-voltage",
    name: "Voltage",
    type: "number",
    options: ["12", "24", "230"],
    unit: "V",
    divisionIds: ["electrical"],
    isVariantAxis: false,
  },
  {
    id: "attr-electrical-temperature",
    name: "Colour temperature",
    type: "select",
    options: ["3000K", "4000K", "6500K"],
    unit: "K",
    divisionIds: ["electrical"],
    isVariantAxis: true,
  },
  {
    id: "attr-electrical-warranty",
    name: "Warranty",
    type: "number",
    options: ["12", "24", "36"],
    unit: "months",
    divisionIds: ["electrical"],
    isVariantAxis: false,
  },
  {
    id: "attr-hardware-material",
    name: "Material",
    type: "select",
    options: ["Zinc", "Brass", "Nylon"],
    unit: "",
    divisionIds: ["hardware"],
    isVariantAxis: true,
  },
  {
    id: "attr-hardware-size",
    name: "Size",
    type: "select",
    options: ["M6", "M8", "M10"],
    unit: "",
    divisionIds: ["hardware"],
    isVariantAxis: true,
  },
  {
    id: "attr-hardware-finish",
    name: "Finish",
    type: "select",
    options: ["Bright", "Black", "Satin"],
    unit: "",
    divisionIds: ["hardware"],
    isVariantAxis: true,
  },
  {
    id: "attr-lock-type",
    name: "Type",
    type: "select",
    options: ["Mortise", "Rim", "Cylinder"],
    unit: "",
    divisionIds: ["door-lock"],
    isVariantAxis: true,
  },
  {
    id: "attr-lock-finish",
    name: "Finish",
    type: "select",
    options: ["Satin", "Chrome", "Matte Black"],
    unit: "",
    divisionIds: ["door-lock"],
    isVariantAxis: true,
  },
  {
    id: "attr-lock-handle",
    name: "Handle style",
    type: "select",
    options: ["Lever", "Knob", "Pull"],
    unit: "",
    divisionIds: ["door-lock"],
    isVariantAxis: false,
  },
  {
    id: "attr-kitchen-module",
    name: "Module type",
    type: "select",
    options: ["Base", "Wall", "Tall"],
    unit: "",
    divisionIds: ["modular-kitchen"],
    isVariantAxis: true,
  },
  {
    id: "attr-kitchen-material",
    name: "Material",
    type: "select",
    options: ["Laminate", "Acrylic", "Veneer"],
    unit: "",
    divisionIds: ["modular-kitchen"],
    isVariantAxis: true,
  },
  {
    id: "attr-kitchen-dimensions",
    name: "Dimensions",
    type: "text",
    options: ["600x560x720", "800x560x720", "900x560x720"],
    unit: "mm",
    divisionIds: ["modular-kitchen"],
    isVariantAxis: true,
  },
];

const attributeDefinitions: AttributeDefinition[] = attributeSeeds.map(
  (attribute) => ({ ...attribute }) as AttributeDefinition,
);

const plans: DivisionPlan[] = [
  {
    id: "tiles",
    productCount: 70,
    variantCount: 5,
    brandId: "brand-pixelterra",
    productPrefix: "Tile",
    taxId: "tax-gst-12",
    hsnCode: "DEMO-HSN-002",
    unitPreset: unitPresets.tiles,
    axisDefinitions: ["attr-tile-size", "attr-tile-finish", "attr-tile-shade"],
    axisValues: [
      ["300x300", "600x600", "600x1200"],
      ["Matt", "Gloss", "Grip"],
      ["Sand", "Cloud", "Slate"],
    ],
  },
  {
    id: "hardware",
    productCount: 70,
    variantCount: 5,
    brandId: "brand-boltcraft",
    productPrefix: "Hardware",
    taxId: "tax-gst-18",
    hsnCode: "DEMO-HSN-003",
    unitPreset: unitPresets.hardware,
    axisDefinitions: [
      "attr-hardware-material",
      "attr-hardware-size",
      "attr-hardware-finish",
    ],
    axisValues: [
      ["Zinc", "Brass", "Nylon"],
      ["M6", "M8", "M10"],
      ["Bright", "Black", "Satin"],
    ],
  },
  {
    id: "kohler",
    productCount: 52,
    variantCount: 2,
    brandId: "brand-kohler",
    productPrefix: "Kohler Sample",
    taxId: "tax-gst-18",
    hsnCode: "DEMO-HSN-003",
    unitPreset: unitPresets.kohler,
    axisDefinitions: ["attr-sanitary-collection", "attr-sanitary-colour"],
    axisValues: [
      ["Arc", "Contour", "Harbour"],
      ["White", "Biscuit", "Stone"],
    ],
  },
  {
    id: "steel",
    productCount: 52,
    variantCount: 2,
    brandId: "brand-arcforge",
    productPrefix: "Steel",
    taxId: "tax-gst-18",
    hsnCode: "DEMO-HSN-001",
    unitPreset: unitPresets.steel,
    axisDefinitions: ["attr-steel-grade", "attr-steel-diameter"],
    axisValues: [
      ["Fe 500", "Fe 550", "SS 304"],
      ["8", "10", "12", "16"],
    ],
  },
  {
    id: "steel-cement",
    productCount: 52,
    variantCount: 2,
    brandId: "brand-stoneharbor",
    productPrefix: "Cement",
    taxId: "tax-gst-5",
    hsnCode: "DEMO-HSN-001",
    unitPreset: unitPresets["steel-cement"],
    axisDefinitions: ["attr-cement-grade", "attr-cement-bag-weight"],
    axisValues: [["OPC 43", "OPC 53", "PPC"], ["50"]],
  },
  {
    id: "roofing",
    productCount: 51,
    variantCount: 2,
    brandId: "brand-rainstead",
    productPrefix: "Roofing",
    taxId: "tax-gst-12",
    hsnCode: "DEMO-HSN-001",
    unitPreset: unitPresets.roofing,
    axisDefinitions: ["attr-roof-coating", "attr-roof-colour"],
    axisValues: [
      ["AZ Coated", "Colour Coated", "Galvanised"],
      ["Terracotta", "Mist", "Graphite"],
    ],
  },
  {
    id: "paints",
    productCount: 51,
    variantCount: 2,
    brandId: "brand-colourloom",
    productPrefix: "Paint",
    taxId: "tax-gst-18",
    hsnCode: "DEMO-HSN-002",
    unitPreset: unitPresets.paints,
    axisDefinitions: ["attr-paint-shade", "attr-paint-base"],
    axisValues: [
      ["CL-101", "CL-202", "CL-303"],
      ["A Base", "B Base", "C Base"],
    ],
  },
  {
    id: "sanitary",
    productCount: 51,
    variantCount: 2,
    brandId: "brand-aquarise",
    productPrefix: "Sanitary",
    taxId: "tax-gst-18",
    hsnCode: "DEMO-HSN-003",
    unitPreset: unitPresets.sanitary,
    axisDefinitions: ["attr-sanitary-collection", "attr-sanitary-colour"],
    axisValues: [
      ["Arc", "Contour", "Harbour"],
      ["White", "Biscuit", "Stone"],
    ],
  },
  {
    id: "electrical",
    productCount: 51,
    variantCount: 2,
    brandId: "brand-lumicrest",
    productPrefix: "Electrical",
    taxId: "tax-gst-28",
    hsnCode: "DEMO-HSN-004",
    unitPreset: unitPresets.electrical,
    axisDefinitions: ["attr-electrical-wattage", "attr-electrical-temperature"],
    axisValues: [
      ["9", "12", "18"],
      ["3000K", "4000K", "6500K"],
    ],
  },
  {
    id: "door-lock",
    productCount: 50,
    variantCount: 2,
    brandId: "brand-lockmere",
    productPrefix: "Door Lock",
    taxId: "tax-gst-18",
    hsnCode: "DEMO-HSN-003",
    unitPreset: unitPresets["door-lock"],
    axisDefinitions: ["attr-lock-type", "attr-lock-finish"],
    axisValues: [
      ["Mortise", "Rim", "Cylinder"],
      ["Satin", "Chrome", "Matte Black"],
    ],
  },
  {
    id: "modular-kitchen",
    productCount: 50,
    variantCount: 2,
    brandId: "brand-cabinetryx",
    productPrefix: "Kitchen Module",
    taxId: "tax-gst-18",
    hsnCode: "DEMO-HSN-003",
    unitPreset: unitPresets["modular-kitchen"],
    axisDefinitions: ["attr-kitchen-module", "attr-kitchen-material"],
    axisValues: [
      ["Base", "Wall", "Tall"],
      ["Laminate", "Acrylic", "Veneer"],
    ],
  },
];

const makeProduct = (
  plan: DivisionPlan,
  index: number,
  categoryId: string,
): Product => {
  const division = getDivision(plan.id);
  const catalogScope = division.sharedAcrossGroup ? "group" : "company";
  const ownerCompanyId = division.sharedAcrossGroup
    ? null
    : (division.companyId ?? "company-retail");
  if (ownerCompanyId !== null && !companyIds.has(ownerCompanyId)) {
    throw new Error(`Missing seeded company: ${ownerCompanyId}`);
  }
  for (const branchId of division.branchIds) {
    if (!branchIds.has(branchId)) {
      throw new Error(`Missing seeded branch: ${branchId}`);
    }
  }
  const productId = `prod-${plan.id}-${String(index + 1).padStart(3, "0")}`;
  const isDraft = index % 23 === 0;
  return {
    id: productId,
    name: `${plan.productPrefix} ${String(index + 1).padStart(2, "0")}`,
    description: `Synthetic ${division.name} catalogue item ${String(index + 1).padStart(2, "0")} for deterministic demo workflows.`,
    divisionId: plan.id,
    categoryId,
    brandId: plan.brandId,
    productType: "variant",
    catalogScope,
    ownerCompanyId,
    availableBranchIds: [...division.branchIds],
    status: isDraft ? "draft" : "active",
    images: [],
    documents: [],
    tags: [DEMO_TAG, division.slug],
    hsnCode: plan.hsnCode,
    taxId: plan.taxId,
    trackBatch: plan.id === "paints" || plan.id === "steel-cement",
    trackSerial: plan.id === "electrical" || plan.id === "door-lock",
    warrantyMonths: plan.id === "kohler" ? 60 : 24,
    saleUnit: plan.unitPreset.saleUnit,
    purchaseUnit: plan.unitPreset.purchaseUnit,
    stockUnit: plan.unitPreset.stockUnit,
    unitConversions: plan.unitPreset.conversions,
    createdAt: SEED_DATE,
    updatedAt: UPDATED_DATE,
  } as Product;
};

const makeAttributeValues = (
  plan: DivisionPlan,
  variantIndex: number,
): Record<string, string> => {
  const values: Array<[string, string]> = [];
  plan.axisDefinitions.forEach((attributeId, axisIndex) => {
    const axis = plan.axisValues[axisIndex] ?? [];
    const value = axis[(variantIndex + axisIndex) % axis.length] ?? "Sample";
    values.push([attributeId, value]);
  });
  if (plan.id === "kohler") {
    values.push([
      "attr-sanitary-model",
      `Kohler Sample Basin ${String(variantIndex + 1).padStart(2, "0")}`,
    ]);
  }
  return asRecord(values);
};

const makeVariant = (
  plan: DivisionPlan,
  product: Product,
  productIndex: number,
  variantIndex: number,
): Variant => {
  const variantId = `var-${plan.id}-${String(productIndex + 1).padStart(3, "0")}-${String(variantIndex + 1).padStart(2, "0")}`;
  const baseCost = 180 + ((productIndex * 37 + variantIndex * 83) % 4200);
  const costPrice = paise(baseCost);
  const saleUnit = plan.unitPreset.saleUnit;
  return {
    id: variantId,
    productId: product.id,
    sku: `${plan.id.toUpperCase().replace(/-/g, "")}-${String(productIndex + 1).padStart(3, "0")}-${String(variantIndex + 1).padStart(2, "0")}`,
    barcode: `890700${String(productIndex + 1).padStart(4, "0")}${String(variantIndex + 1).padStart(2, "0")}`,
    attributeValues: makeAttributeValues(plan, variantIndex),
    unitOverrides: {
      saleUnit,
      purchaseUnit: plan.unitPreset.purchaseUnit,
      stockUnit: plan.unitPreset.stockUnit,
    },
    images: [],
    status:
      variantIndex === 0 && product.status === "draft" ? "draft" : "active",
    stockSettings: Object.fromEntries(
      product.availableBranchIds.map((branchId) => [
        branchId,
        { reorderLevel: 12 + variantIndex, minStock: 4 + variantIndex },
      ]),
    ) as Record<string, { reorderLevel: number; minStock: number }>,
    costPrice,
  } as Variant;
};

const products: Product[] = [];
const variants: Variant[] = [];
const priceEntries: PriceEntry[] = [];

for (const plan of plans) {
  if (!divisionIds.has(plan.id)) {
    throw new Error(`Missing seeded division: ${plan.id}`);
  }
  for (
    let productIndex = 0;
    productIndex < plan.productCount;
    productIndex += 1
  ) {
    const categoryId = leafCategoryIds[plan.id]?.[productIndex % 2];
    if (!categoryId) {
      throw new Error(`Missing leaf category for ${plan.id}`);
    }
    const product = makeProduct(plan, productIndex, categoryId);
    products.push(product);
    for (
      let variantIndex = 0;
      variantIndex < plan.variantCount;
      variantIndex += 1
    ) {
      const variant = makeVariant(plan, product, productIndex, variantIndex);
      variants.push(variant);
      const costPrice = variant.costPrice;
      const retailPrice = markup(costPrice, 1.55);
      const dealerPrice = markup(costPrice, 1.32);
      const contractorPrice = markup(costPrice, 1.2);
      const mrpPrice = markup(costPrice, 1.8);
      const projectPrice = markup(costPrice, 1.12);
      const entries: Array<[string, number, string]> = [
        ["price-mrp", mrpPrice, "Synthetic MRP benchmark"],
        ["price-retail", retailPrice, "Synthetic retail list price"],
        ["price-dealer", dealerPrice, "Synthetic dealer tier price"],
        [
          "price-contractor",
          contractorPrice,
          "Synthetic contractor tier price",
        ],
        ["price-project", projectPrice, "Synthetic project negotiation floor"],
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
  }
}

products.push({
  id: "prod-demo-incomplete-price-hsn",
  name: "Draft — missing price and HSN",
  description:
    "Synthetic draft record reserved for catalog data-quality demos.",
  divisionId: "tiles",
  categoryId: leafCategoryIds.tiles?.[0] ?? "cat-tiles-21",
  brandId: "brand-pixelterra",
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
    products,
    variants,
    priceLists,
    priceEntries,
    activityLogs,
  }) as ProductMasterSeedData;

export const productMasterSeed: ProductMasterSeedData =
  createProductMasterSeedData();
