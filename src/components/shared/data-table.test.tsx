import { render as renderBase, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ColumnDef } from "@tanstack/react-table";
import { describe, expect, it, vi } from "vitest";
import {
  columns as columnSpecs,
  moneyColumn,
} from "@/components/shared/columns";
import { DataTable } from "@/components/shared/data-table";
import { TooltipProvider } from "@/components/ui/primitives";
import { downloadCsv } from "@/lib/csv";
import { messages } from "@/lib/messages";

vi.mock("@/lib/csv", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/csv")>()),
  downloadCsv: vi.fn(),
}));

const render = (ui: React.ReactElement) =>
  renderBase(ui, { wrapper: TooltipProvider });

type Row = { sku: string; name: string; rate: number };
const rows: Row[] = [
  { sku: "TL-600", name: "Vitrified tile", rate: 450 },
  { sku: "TL-300", name: "Wall tile", rate: 220 },
  { sku: "CM-53", name: "Cement OPC 53", rate: 395 },
];
const columns: ColumnDef<Row>[] = [
  { accessorKey: "sku", header: "SKU" },
  { accessorKey: "name", header: "Name" },
  { accessorKey: "rate", header: "Rate" },
];

describe("DataTable", () => {
  it("renders rows and filters them with the search box", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} data={rows} />);
    expect(screen.getByText("Cement OPC 53")).toBeInTheDocument();

    await user.type(
      screen.getByRole("textbox", { name: messages.table.searchAria }),
      "tile",
    );
    expect(screen.queryByText("Cement OPC 53")).not.toBeInTheDocument();
    expect(screen.getByText("Wall tile")).toBeInTheDocument();
  });

  it("exports the filtered rows with plain column headings", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} data={rows} />);
    await user.type(
      screen.getByRole("textbox", { name: messages.table.searchAria }),
      "tile",
    );
    await user.click(
      screen.getByRole("button", { name: messages.common.exportCsv }),
    );

    expect(downloadCsv).toHaveBeenCalledWith("tpgroup-export.csv", [
      ["SKU", "Name", "Rate"],
      ["TL-600", "Vitrified tile", 450],
      ["TL-300", "Wall tile", 220],
    ]);
  });

  it("exports money columns in rupees and skips columns marked not exportable", async () => {
    const user = userEvent.setup();
    type Priced = { sku: string; price: number; cost: number };
    const priced: ColumnDef<Priced>[] = [
      { accessorKey: "sku", header: "SKU" },
      { accessorKey: "price", header: "Price", meta: { money: true } },
      { accessorKey: "cost", header: "Cost", meta: { exportable: false } },
    ];
    render(
      <DataTable
        columns={priced}
        data={[{ sku: "TL-600", price: 45050, cost: 30000 }]}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: messages.common.exportCsv }),
    );
    expect(downloadCsv).toHaveBeenLastCalledWith("tpgroup-export.csv", [
      ["SKU", "Price"],
      ["TL-600", 450.5],
    ]);
  });

  it("hands rows to a custom export handler when provided", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    render(<DataTable columns={columns} data={rows} onExport={onExport} />);
    await user.click(
      screen.getByRole("button", { name: messages.common.exportCsv }),
    );
    expect(onExport).toHaveBeenCalledWith(rows);
  });

  it("renders only the rows in view on long pages", () => {
    // happy-dom has no layout: give the scroll area a real height.
    const height = vi
      .spyOn(HTMLElement.prototype, "clientHeight", "get")
      .mockReturnValue(600);
    const many = Array.from({ length: 500 }, (_, index) => ({
      sku: `SKU-${index}`,
      name: `Item ${index}`,
      rate: index,
    }));
    render(<DataTable columns={columns} data={many} initialPageSize={250} />);
    const table = screen.getByRole("table");
    expect(table).toHaveAttribute("aria-rowcount", "251");
    expect(screen.getByText("Item 0")).toBeInTheDocument();
    expect(screen.queryByText("Item 249")).not.toBeInTheDocument();
    const rendered = table.querySelectorAll("tbody tr[aria-rowindex]").length;
    expect(rendered).toBeGreaterThan(0);
    expect(rendered).toBeLessThan(60);
    height.mockRestore();
  });

  it("hands search, sort and paging to the server in manual mode", async () => {
    const user = userEvent.setup();
    const onGlobalFilterChange = vi.fn();
    const onPageChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={rows}
        total={120}
        page={1}
        pageSize={25}
        manualPagination
        manualFiltering
        manualSorting
        onGlobalFilterChange={onGlobalFilterChange}
        onPageChange={onPageChange}
      />,
    );
    // The server already filtered: every row it sent stays on screen.
    expect(
      screen.queryByRole("button", { name: messages.common.filters }),
    ).not.toBeInTheDocument();
    await user.type(
      screen.getByRole("textbox", { name: messages.table.searchAria }),
      "x",
    );
    expect(onGlobalFilterChange).toHaveBeenLastCalledWith("x");
    expect(screen.getByText("Cement OPC 53")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: messages.common.nextPage }),
    );
    expect(onPageChange).toHaveBeenLastCalledWith(2, 25);
  });
});

describe("column specs", () => {
  it("turns [key, header] pairs into columns and keeps full definitions", () => {
    type Bill = { billNo: string; totals: { grandTotal: number } };
    const specs = columnSpecs<Bill>(
      ["billNo", "Bill"],
      moneyColumn("totals.grandTotal", "Total"),
    );
    expect(specs).toEqual([
      { accessorKey: "billNo", header: "Bill" },
      {
        accessorKey: "totals.grandTotal",
        header: "Total",
        meta: { money: true },
      },
    ]);
  });
});
