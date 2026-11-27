"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/primitives";
import { useBranch, useCompany, useDivision } from "@/hooks/use-org-context";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";

const scopeTriggerClass =
  "bg-muted h-11 w-full border-transparent px-4 text-sm font-medium";

export function CompanySwitcher() {
  const {
    companyId,
    setCompanyId,
    company,
    group,
    groupAllowed,
    accessibleCompanies,
  } = useCompany();
  const value =
    companyId ?? (groupAllowed ? "group" : (accessibleCompanies[0]?.id ?? ""));
  return (
    <>
      <Select
        value={value}
        onValueChange={(next) => setCompanyId(next === "group" ? null : next)}
      >
        <SelectTrigger
          aria-label={messages.common.selectCompany}
          className={scopeTriggerClass}
        >
          <SelectValue placeholder={messages.common.company}>
            {company?.name ??
              (groupAllowed ? messages.common.allCompanies : group.name)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {groupAllowed ? (
            <SelectItem value="group">
              {messages.common.allCompanies}
            </SelectItem>
          ) : null}
          {accessibleCompanies.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}

export function BranchSwitcher() {
  const { branchId, branch, setBranchId, accessibleBranches } = useBranch();
  const value =
    branchId && accessibleBranches.some((branch) => branch.id === branchId)
      ? branchId
      : "all";
  return (
    <Select
      value={value}
      onValueChange={(next) => setBranchId(next === "all" ? null : next)}
    >
      <SelectTrigger
        aria-label={messages.common.selectBranch}
        className={scopeTriggerClass}
      >
        <SelectValue placeholder={messages.common.branch}>
          {branch?.name ?? messages.common.allBranches}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{messages.common.allBranches}</SelectItem>
        {accessibleBranches.map((branch) => (
          <SelectItem key={branch.id} value={branch.id}>
            {branch.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function DivisionFilter() {
  const { accessibleDivisions, divisionId, division, setDivisionId } =
    useDivision();
  return (
    <Select
      value={divisionId ?? "all"}
      onValueChange={(next) => setDivisionId(next === "all" ? null : next)}
    >
      <SelectTrigger
        aria-label={messages.common.selectDivision}
        className={scopeTriggerClass}
      >
        <SelectValue placeholder={messages.common.division}>
          {division?.name ?? messages.common.allDivisions}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{messages.common.allDivisions}</SelectItem>
        {accessibleDivisions.map((division) => (
          <SelectItem key={division.id} value={division.id}>
            {division.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Compact top-bar summary of the working scope; opens the three selectors. */
export function ScopePill() {
  const { company, group, groupAllowed } = useCompany();
  const { branch } = useBranch();
  const { division } = useDivision();
  const companyLabel =
    company?.name ?? (groupAllowed ? messages.common.allCompanies : group.name);
  const detail = [branch?.name ?? messages.common.allBranches, division?.name]
    .filter(Boolean)
    .join(" · ");
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${messages.sections.scope}: ${companyLabel}, ${detail}`}
          className="bg-card hover:bg-muted/60 hidden h-14 max-w-56 items-center gap-3 rounded-full py-2 pr-4 pl-2 text-left shadow-[var(--shadow-soft)] transition lg:flex 2xl:max-w-72"
        >
          <span className="bg-accent/10 text-accent grid size-10 shrink-0 place-items-center rounded-full">
            <icons.Building2 className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold">
              {companyLabel}
            </span>
            <span className="text-muted-foreground block truncate text-xs">
              {detail}
            </span>
          </span>
          <icons.ChevronDown
            className="text-muted-foreground size-4 shrink-0"
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3 rounded-3xl p-4">
        <div>
          <p className="text-sm font-semibold">{messages.sections.scope}</p>
          <p className="text-muted-foreground text-xs">
            {messages.sections.scopeDescription}
          </p>
        </div>
        <CompanySwitcher />
        <BranchSwitcher />
        <DivisionFilter />
      </PopoverContent>
    </Popover>
  );
}
