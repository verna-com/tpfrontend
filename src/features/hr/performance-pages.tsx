"use client";

import { useState, type FormEvent } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import { ListScreen, useServerTable } from "@/components/shared/module-screen";
import {
  WorkflowDialog,
  WorkflowField,
  WorkflowFormActions,
  workflowInputClass,
  workflowSelectClass,
} from "@/components/shared/workflow-form";
import { usePermission } from "@/components/shared/can";
import {
  Detail,
  DetailList,
  HrStatGrid,
  ProgressBar,
  StatusCell,
} from "@/features/hr/hr-shared";
import { useHrAppraisals, useReviewAppraisal } from "@/hooks/use-hr";
import { formatINR } from "@/lib/formatters";
import type { PerformanceAppraisal } from "@/types/employee-management";

export function PerformancePage() {
  const table = useServerTable();
  const query = useHrAppraisals(table.options);
  const reviewAppraisal = useReviewAppraisal();
  const canAppraise = usePermission("performance:appraise");
  const [selected, setSelected] = useState<PerformanceAppraisal | null>(null);
  const [rating, setRating] = useState("4");
  const [increment, setIncrement] = useState("0");
  const [promotion, setPromotion] = useState(false);
  const [comments, setComments] = useState("");

  const rows = query.data?.rows ?? [];
  const completed = rows.filter(
    (appraisal) => appraisal.status === "completed",
  );
  const averageRating = completed.length
    ? (
        completed.reduce(
          (sum, appraisal) => sum + (appraisal.finalRating ?? 0),
          0,
        ) / completed.length
      ).toFixed(1)
    : "—";

  const tableColumns: ColumnDef<PerformanceAppraisal>[] = [
    { accessorKey: "employeeCode", header: "Code" },
    { accessorKey: "employeeName", header: "Employee" },
    { accessorKey: "designation", header: "Designation" },
    { accessorKey: "department", header: "Department" },
    { accessorKey: "appraisalPeriod", header: "Period" },
    {
      accessorKey: "selfRating",
      header: "Self",
      cell: ({ row }) => row.original.selfRating ?? "—",
    },
    {
      accessorKey: "managerRating",
      header: "Manager",
      cell: ({ row }) => row.original.managerRating ?? "—",
    },
    {
      accessorKey: "finalRating",
      header: "Final",
      cell: ({ row }) => row.original.finalRating ?? "—",
    },
    {
      accessorKey: "salaryIncrementPercent",
      header: "Increment",
      cell: ({ row }) =>
        row.original.salaryIncrementPercent !== undefined
          ? `${row.original.salaryIncrementPercent}%`
          : "—",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusCell value={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      meta: { exportable: false },
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSelected(row.original);
              setRating(String(row.original.managerRating ?? 4));
              setIncrement(String(row.original.salaryIncrementPercent ?? 0));
              setPromotion(row.original.promotionRecommended ?? false);
              setComments(row.original.managerComments ?? "");
            }}
          >
            {row.original.status === "completed" ? "View" : "Review"}
          </Button>
        </div>
      ),
    },
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    reviewAppraisal.mutate(
      {
        id: selected.id,
        input: {
          rating: Number(rating),
          incrementPercent: Number(increment),
          comments,
          promotionRecommended: promotion,
        },
      },
      {
        onSuccess: () => {
          toast.success("Appraisal completed");
          setSelected(null);
        },
        onError: (error) =>
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not complete appraisal",
          ),
      },
    );
  }

  const readOnly = selected?.status === "completed";

  return (
    <>
      <ListScreen
        title="Performance"
        description="Half-yearly goals, ratings, increment recommendations and promotions."
        query={query}
        table={table}
        columns={tableColumns}
      >
        <HrStatGrid
          items={[
            { label: "Appraisals", value: query.data?.total ?? 0 },
            { label: "Completed", value: completed.length },
            {
              label: "In review",
              value: rows.filter((appraisal) =>
                ["manager-review", "self-submitted", "normalization"].includes(
                  appraisal.status,
                ),
              ).length,
            },
            { label: "Average final rating", value: averageRating },
          ]}
        />
      </ListScreen>

      <WorkflowDialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={
          selected
            ? `${selected.employeeName} · ${selected.appraisalPeriod}`
            : "Appraisal"
        }
        description={
          selected
            ? `${selected.designation} · ${selected.department} · manager ${selected.managerName}`
            : undefined
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="space-y-3">
              {selected.goals.map((goal) => (
                <div key={goal.goalId} className="rounded-2xl border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{goal.description}</p>
                    <span className="text-muted-foreground text-xs">
                      Weightage {goal.weightage}%
                    </span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={goal.achievement} />
                  </div>
                </div>
              ))}
            </div>

            <DetailList>
              <Detail label="Self rating">
                {selected.selfRating ?? "Not submitted"}
              </Detail>
              <Detail label="Manager rating">
                {selected.managerRating ?? "Pending"}
              </Detail>
              <Detail label="Final rating">
                {selected.finalRating ?? "Pending"}
              </Detail>
              <Detail label="Bonus">
                {selected.bonusAmount
                  ? formatINR(selected.bonusAmount)
                  : "Not recommended"}
              </Detail>
              <Detail label="Manager comments">
                {selected.managerComments}
              </Detail>
              <Detail label="Status">
                <StatusCell value={selected.status} />
              </Detail>
            </DetailList>

            {readOnly ? (
              <p className="text-muted-foreground text-sm">
                This appraisal is complete and locked.
              </p>
            ) : canAppraise ? (
              <form className="space-y-4" onSubmit={submit}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <WorkflowField
                    label="Final rating (1–5)"
                    htmlFor="apr-rating"
                  >
                    <select
                      id="apr-rating"
                      className={workflowSelectClass}
                      value={rating}
                      onChange={(event) => setRating(event.target.value)}
                    >
                      <option value="1">1 · Needs improvement</option>
                      <option value="2">2 · Partly meets</option>
                      <option value="3">3 · Meets expectations</option>
                      <option value="4">4 · Exceeds expectations</option>
                      <option value="5">5 · Outstanding</option>
                    </select>
                  </WorkflowField>
                  <WorkflowField label="Increment (%)" htmlFor="apr-increment">
                    <input
                      id="apr-increment"
                      type="number"
                      min="0"
                      max="50"
                      step="0.5"
                      className={workflowInputClass}
                      value={increment}
                      onChange={(event) => setIncrement(event.target.value)}
                    />
                  </WorkflowField>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={promotion}
                    onChange={(event) => setPromotion(event.target.checked)}
                  />
                  Recommend for promotion
                </label>
                <WorkflowField label="Manager comments" htmlFor="apr-comments">
                  <textarea
                    id="apr-comments"
                    className={`${workflowInputClass} h-24 py-2`}
                    value={comments}
                    onChange={(event) => setComments(event.target.value)}
                  />
                </WorkflowField>
                <WorkflowFormActions
                  pending={reviewAppraisal.isPending}
                  submitLabel="Complete appraisal"
                  onCancel={() => setSelected(null)}
                />
              </form>
            ) : (
              <p className="text-muted-foreground text-sm">
                You can view this appraisal but not complete the review.
              </p>
            )}
          </div>
        ) : null}
      </WorkflowDialog>
    </>
  );
}
