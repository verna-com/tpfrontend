"use client";
import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQueryScope } from "@/hooks/use-query-scope";
import type { Scope, WriteOptions } from "@/services/ports";

interface Submission<V> {
  payload: V;
  scope: Scope;
  idempotencyKey: string;
}

interface IdempotentMutationOptions<T, V> {
  invalidate?: string[];
  onSuccess?: (data: T, payload: V) => void;
}

function newIdempotencyKey() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `tpone-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

/**
 * A workflow submission owns one idempotency key until it succeeds. Retrying
 * reuses the same payload, organization scope and key; a new edit/submission
 * gets a new key. The ref also blocks a double click before React re-renders.
 */
export function useIdempotentMutation<T, V>(
  operation: string,
  run: (payload: V, scope: Scope, options: WriteOptions) => Promise<T>,
  options: IdempotentMutationOptions<T, V> = {},
) {
  const { scope, key } = useQueryScope();
  const client = useQueryClient();
  const pending = useRef(false);
  const [submission, setSubmission] = useState<Submission<V> | null>(null);
  const mutation = useMutation({
    mutationKey: ["workflow", operation, ...key],
    mutationFn: (value: Submission<V>) =>
      run(value.payload, value.scope, { idempotencyKey: value.idempotencyKey }),
    onSuccess: (data, value) => {
      pending.current = false;
      setSubmission(null);
      options.onSuccess?.(data, value.payload);
      for (const root of options.invalidate ?? [])
        void client.invalidateQueries({ queryKey: [root] });
    },
    onError: () => {
      pending.current = false;
    },
  });

  function mutate(payload: V, scopeOverride?: Scope) {
    if (pending.current) return;
    pending.current = true;
    const value: Submission<V> = {
      payload,
      scope: { ...(scopeOverride ?? scope) },
      idempotencyKey: newIdempotencyKey(),
    };
    setSubmission(value);
    mutation.mutate(value);
  }

  function retry() {
    if (!submission || pending.current) return;
    pending.current = true;
    mutation.mutate(submission);
  }

  return {
    ...mutation,
    mutate,
    retry,
    idempotencyKey: submission?.idempotencyKey,
  };
}
