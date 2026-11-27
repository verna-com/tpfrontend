import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadCsv, escapeCsvCell, toCsv } from "@/lib/csv";

describe("escapeCsvCell", () => {
  it("quotes values and doubles embedded quotes", () => {
    expect(escapeCsvCell('12" tile')).toBe('"12"" tile"');
    expect(escapeCsvCell(null)).toBe('""');
    expect(escapeCsvCell(42)).toBe('"42"');
  });

  it("neutralises spreadsheet formulas", () => {
    expect(escapeCsvCell('=HYPERLINK("http://x")')).toBe(
      '"\'=HYPERLINK(""http://x"")"',
    );
    expect(escapeCsvCell("+91 98470")).toBe('"\'+91 98470"');
    expect(escapeCsvCell("@SUM(A1)")).toBe('"\'@SUM(A1)"');
  });

  it("leaves negative numbers alone", () => {
    expect(escapeCsvCell("-120.50")).toBe('"-120.50"');
    expect(escapeCsvCell(-5)).toBe('"-5"');
  });
});

describe("toCsv", () => {
  it("joins cells with commas and rows with CRLF", () => {
    expect(
      toCsv([
        ["SKU", "Rate"],
        ["T-1", 450],
      ]),
    ).toBe('"SKU","Rate"\r\n"T-1","450"');
  });
});

describe("downloadCsv", () => {
  afterEach(() => vi.useRealTimers());

  it("prefixes a UTF-8 BOM and revokes the URL after the click", async () => {
    vi.useFakeTimers();
    let blob: Blob | undefined;
    const create = vi
      .spyOn(URL, "createObjectURL")
      .mockImplementation((value) => {
        blob = value as Blob;
        return "blob:test";
      });
    const revoke = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    downloadCsv("prices.csv", [["Item", "₹"]]);

    expect(create).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revoke).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith("blob:test");
    const bytes = new Uint8Array(await blob!.arrayBuffer());
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  });
});
