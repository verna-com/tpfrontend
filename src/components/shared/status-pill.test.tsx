import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderCellValue } from "@/components/shared/cell-value";
import { humanize, statusTone } from "@/components/shared/status-pill";

describe("statusTone", () => {
  it.each([
    ["paid", "success"],
    ["unpaid", "danger"],
    ["partially-paid", "warning"],
    ["partially-delivered", "warning"],
    ["active", "success"],
    ["inactive", "danger"],
    ["overdue", "danger"],
    ["pending-approval", "warning"],
    ["posted", "success"],
    ["something-else", "neutral"],
  ])("%s → %s", (status, tone) => {
    expect(statusTone(status)).toBe(tone);
  });

  it("turns codes into words", () => {
    expect(humanize("partially-delivered")).toBe("Partially delivered");
    expect(humanize("in_progress")).toBe("In progress");
  });
});

describe("renderCellValue", () => {
  it("renders status columns as a pill with the word", () => {
    render(<>{renderCellValue("paymentStatus", "overdue")}</>);
    expect(screen.getByText("Overdue")).toBeInTheDocument();
  });

  it("formats ISO dates and empty values", () => {
    expect(renderCellValue("createdAt", "2026-10-23T00:00:00.000Z")).toMatch(
      /23 Oct 2026/,
    );
    expect(renderCellValue("dueDate", "2026-11-05")).toBe("5 Nov 2026");
    expect(renderCellValue("note", "")).toBe("—");
    expect(renderCellValue("qty", 12500)).toBe("12,500");
  });
});
