import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { conflict, notFound } from "./problem";

/**
 * Generic document store over DocRow. One row per contract resource entity:
 * `data` holds the exact JSON the API serves (parity with the mock seed),
 * while the scalar columns drive scope/filter/ordering queries.
 */
@Injectable()
export class DocsService {
  constructor(private readonly prisma: PrismaService) {}

  async all(resource: string): Promise<Record<string, unknown>[]> {
    const rows = await this.prisma.docRow.findMany({
      where: { resource },
      orderBy: { seq: "asc" },
    });
    return rows.map((row) => row.data as Record<string, unknown>);
  }

  async byKey(
    resource: string,
    key: string,
  ): Promise<Record<string, unknown> | null> {
    const row = await this.prisma.docRow.findUnique({
      where: { resource_key: { resource, key } },
    });
    return (row?.data as Record<string, unknown>) ?? null;
  }

  async put(
    resource: string,
    key: string,
    data: Record<string, unknown>,
    columns: {
      companyId?: string | null;
      branchId?: string | null;
      divisionId?: string | null;
      status?: string | null;
    },
    opts: { prepend?: boolean } = {},
  ): Promise<Record<string, unknown>> {
    const existing = await this.prisma.docRow.findUnique({
      where: { resource_key: { resource, key } },
    });
    if (existing) {
      await this.prisma.docRow.update({
        where: { id: existing.id },
        data: {
          data: data as object,
          companyId: columns.companyId ?? null,
          branchId: columns.branchId ?? null,
          divisionId: columns.divisionId ?? null,
          status: columns.status ?? null,
        },
      });
    } else {
      const seq = opts.prepend
        ? await this.minSeq(resource).then((min) => min - 1)
        : await this.maxSeq(resource).then((max) => max + 1);
      await this.prisma.docRow.create({
        data: {
          resource,
          key,
          data: data as object,
          companyId: columns.companyId ?? null,
          branchId: columns.branchId ?? null,
          divisionId: columns.divisionId ?? null,
          status: columns.status ?? null,
          seq,
        },
      });
    }
    return data;
  }

  async requireKey(resource: string, key: string) {
    const row = await this.byKey(resource, key);
    if (!row) throw notFound("Record not found in the current organization scope.");
    return row;
  }

  async remove(resource: string, key: string): Promise<void> {
    await this.prisma.docRow
      .delete({ where: { resource_key: { resource, key } } })
      .catch(() => {
        throw notFound("Record not found in the current organization scope.");
      });
  }

  async assertAbsent(resource: string, key: string, message: string) {
    if (await this.byKey(resource, key)) throw conflict(message);
  }

  private async maxSeq(resource: string): Promise<number> {
    const row = await this.prisma.docRow.findFirst({
      where: { resource },
      orderBy: { seq: "desc" },
      select: { seq: true },
    });
    return row?.seq ?? 0;
  }

  private async minSeq(resource: string): Promise<number> {
    const row = await this.prisma.docRow.findFirst({
      where: { resource },
      orderBy: { seq: "asc" },
      select: { seq: true },
    });
    return row?.seq ?? 1;
  }
}
