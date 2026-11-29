"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { services } from "@/services/registry";
import type { Branch, Company, User } from "@/types/domain";

const { admin } = services;

export function useAdminCompanies() {
  return useQuery({
    queryKey: ["admin", "companies"],
    queryFn: () => admin.companies.list(),
  });
}

export function useUpdateCompany(onSuccess?: (company: Company) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Company> }) =>
      admin.companies.update(id, patch),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["admin", "companies"] });
      onSuccess?.(data);
    },
  });
}

export function useAdminBranches() {
  return useQuery({
    queryKey: ["admin", "branches"],
    queryFn: () => admin.branches.list(),
  });
}

export function useCreateBranch(onSuccess?: (branch: Branch) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Branch, "id">) => admin.branches.create(data),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["admin", "branches"] });
      onSuccess?.(data);
    },
  });
}

export function useUpdateBranch(onSuccess?: (branch: Branch) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Branch> }) =>
      admin.branches.update(id, patch),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["admin", "branches"] });
      onSuccess?.(data);
    },
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => admin.users.list(),
  });
}

export function useCreateUser(onSuccess?: (user: User) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<User, "id">) => admin.users.create(data),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["admin", "users"] });
      onSuccess?.(data);
    },
  });
}

export function useUpdateUser(onSuccess?: (user: User) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<User> }) =>
      admin.users.update(id, patch),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ["admin", "users"] });
      onSuccess?.(data);
    },
  });
}
