import type {
  CompanyProfile,
  InterCompanyRelationship,
  InterCompanyTransaction,
  UserScope,
} from "@/types/group";
export function resolveScope(
  scope: UserScope,
  userId: string,
  requestedCompanyIds?: string[],
) {
  const access = scope.userId === userId ? scope.companyAccess : [];
  const allowed = access.filter(
    (x) =>
      !requestedCompanyIds?.length || requestedCompanyIds.includes(x.companyId),
  );
  return {
    companyIds: allowed.map((x) => x.companyId),
    branchIds: allowed.flatMap((x) => x.branchIds),
    divisionIds: allowed.flatMap((x) => x.divisionIds),
    canViewGroup: allowed.some((x) => x.canViewGroup),
  };
}
export function priceTransfer(
  cost: number,
  rule: InterCompanyRelationship["pricingRule"],
  priceList = cost,
) {
  if (rule.basis === "at-cost") return cost;
  if (rule.basis === "cost-plus-percent")
    return Math.round((cost * (100 + (rule.markupPercent ?? 0))) / 100);
  if (rule.basis === "price-list") return priceList;
  return priceList;
}
export function calculateTax(
  amount: number,
  mode: InterCompanyRelationship["taxTreatment"]["mode"],
  sameState: boolean,
  rate = 18,
) {
  if (mode === "non-supply") return { cgst: 0, sgst: 0, igst: 0, total: 0 };
  const tax = Math.round((amount * rate) / 100);
  return sameState
    ? {
        cgst: Math.floor(tax / 2),
        sgst: tax - Math.floor(tax / 2),
        igst: 0,
        total: tax,
      }
    : { cgst: 0, sgst: 0, igst: tax, total: tax };
}
export function netPair(
  transactions: InterCompanyTransaction[],
  from: string,
  to: string,
  eliminate = true,
) {
  return transactions
    .filter((x) => !eliminate || x.status !== "cancelled")
    .reduce(
      (sum, x) =>
        sum +
        (x.fromCompanyId === from && x.toCompanyId === to
          ? x.totalAmount - x.settledAmount
          : x.fromCompanyId === to && x.toCompanyId === from
            ? -(x.totalAmount - x.settledAmount)
            : 0),
      0,
    );
}
export function eliminateTransactions(
  transactions: InterCompanyTransaction[],
  eliminate: boolean,
) {
  return eliminate
    ? transactions.filter(
        (x) => x.type !== "SALE_PURCHASE" && x.status !== "settled",
      )
    : transactions;
}
export function reconcilePair(
  transactions: InterCompanyTransaction[],
  from: string,
  to: string,
) {
  const a = transactions
    .filter((x) => x.fromCompanyId === from && x.toCompanyId === to)
    .reduce((s, x) => s + x.settledAmount, 0);
  const b = transactions
    .filter((x) => x.fromCompanyId === to && x.toCompanyId === from)
    .reduce((s, x) => s + x.settledAmount, 0);
  return { fromBalance: a, toBalance: b, difference: a - b, balanced: a === b };
}
export function aggregateByCompany(
  transactions: InterCompanyTransaction[],
  companies: CompanyProfile[],
  eliminate = true,
) {
  const source = eliminateTransactions(transactions, eliminate);
  return companies.map((company) => ({
    companyId: company.id,
    total: source
      .filter((x) => x.fromCompanyId === company.id)
      .reduce((s, x) => s + x.totalAmount, 0),
  }));
}
