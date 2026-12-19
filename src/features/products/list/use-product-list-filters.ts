"use client";

import { useMemo, useState } from "react";
import type { SortingState } from "@tanstack/react-table";
import type { StatusFilter } from "@/features/products/list/product-rows";
import type { ListOptions } from "@/hooks/use-query-scope";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

/** Filters, search, sort and paging for the product list query. */
export function useProductListFilters() {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [divisionId, setDivisionId] = useState("all");
  const [categoryId, setCategoryId] = useState("all");
  const [brandId, setBrandId] = useState("all");
  const [tracking, setTracking] = useState("all");
  const [priceListId, setPriceListId] = useState("all");
  const [missingData, setMissingData] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sorting, setSorting] = useState<SortingState>([]);

  const filters = useMemo(
    () => ({
      ...(status !== "all" ? { status } : {}),
      ...(divisionId !== "all" ? { divisionId } : {}),
      ...(categoryId !== "all" ? { categoryId } : {}),
      ...(brandId !== "all" ? { brandId } : {}),
      ...(tracking !== "all" ? { tracking } : {}),
      ...(priceListId !== "all" ? { priceListId } : {}),
      ...(missingData !== "all" ? { missingData: true } : {}),
    }),
    [
      brandId,
      categoryId,
      divisionId,
      missingData,
      priceListId,
      status,
      tracking,
    ],
  );
  const sort = sorting[0] ? { id: sorting[0].id, desc: sorting[0].desc } : null;
  // Wait for typing to pause before asking the server for a new result set.
  const settledSearch = useDebouncedValue(search.trim());
  const query: ListOptions = {
    page,
    pageSize,
    search: settledSearch,
    sort,
    filters,
  };

  return {
    query,
    status,
    divisionId,
    categoryId,
    brandId,
    tracking,
    priceListId,
    missingData,
    search,
    page,
    pageSize,
    sorting,
    setStatus: (value: StatusFilter) => {
      setStatus(value);
      setPage(1);
    },
    toggleDivision: (id: string) => {
      setDivisionId(divisionId === id ? "all" : id);
      setPage(1);
    },
    setCategoryId: (value: string) => {
      setCategoryId(value);
      setPage(1);
    },
    setBrandId: (value: string) => {
      setBrandId(value);
      setPage(1);
    },
    // These three have always kept the current page.
    setTracking,
    setPriceListId,
    setMissingData,
    setSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
    setSorting: (value: SortingState) => {
      setSorting(value);
      setPage(1);
    },
    onPageChange: (nextPage: number, nextPageSize: number) => {
      setPage(nextPage);
      setPageSize(nextPageSize);
    },
  };
}

export type ProductListFilters = ReturnType<typeof useProductListFilters>;
