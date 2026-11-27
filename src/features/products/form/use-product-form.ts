"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import {
  useCreateProduct,
  useProduct,
  useUpdateProduct,
} from "@/hooks/use-product-master";
import {
  useBranch,
  useCompany,
  useDivision,
  useEffectiveDemoUser,
} from "@/hooks/use-org-context";
import { messages } from "@/lib/messages";
import {
  productSchema,
  type ProductValues,
} from "@/types/product-master.schemas";
import type { Product } from "@/types/product-master";
import { useAppStore } from "@/store/use-app-store";
import {
  assetFields,
  assetText,
  emptyProduct,
  type AssetText,
} from "@/features/products/form/defaults";

/**
 * Form state, draft autosave and saving for the product form. Everything here
 * lives above the tabs, so switching tabs never loses a value.
 */
export function useProductForm({
  productId,
  product: suppliedProduct,
}: {
  productId?: string;
  product?: Product | null;
}) {
  const router = useRouter();
  const productQuery = useProduct(productId ?? null);
  const product = suppliedProduct ?? productQuery.data ?? null;
  const mode = product ? "edit" : "create";
  const { user } = useEffectiveDemoUser();
  const { company } = useCompany();
  const { branchId } = useBranch();
  const { divisionId } = useDivision();
  const setProductDraft = useAppStore((state) => state.setProductDraft);
  const clearProductDraft = useAppStore((state) => state.clearProductDraft);
  const productDrafts = useAppStore((state) => state.productDrafts);
  const hydrated = useAppStore((state) => state.hydrated);
  const [restored, setRestored] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [text, setText] = useState<AssetText>({
    imageText: "",
    documentText: "",
    tagText: "",
  });
  const [saveError, setSaveError] = useState<string | null>(null);

  const draftKey = useMemo(
    () =>
      [
        "product",
        mode,
        product?.id ?? "new",
        user?.id ?? "anonymous",
        company?.id ?? "group",
        branchId ?? "all-branches",
        divisionId ?? "all-divisions",
      ].join(":"),
    [branchId, company?.id, divisionId, mode, product?.id, user?.id],
  );
  const defaults = useMemo(
    () => (product ? product : emptyProduct()),
    [product],
  );
  const form = useForm<ProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: defaults,
    mode: "onBlur",
  });
  const { control, formState, reset, setError } = form;
  const watchedFormValues = useWatch({ control });
  const watchedDivisionId = useWatch({ control, name: "divisionId" }) ?? "";
  const watchedScope = useWatch({ control, name: "catalogScope" }) ?? "company";
  const watchedConversions =
    useWatch({ control, name: "unitConversions" }) ?? [];
  const watchedStatus = useWatch({ control, name: "status" }) ?? "draft";
  const watchedBrandId = useWatch({ control, name: "brandId" });

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  useEffect(() => {
    if (!hydrated || restored || !defaults) return;
    const draft = productDrafts[draftKey];
    const restoredText = assetText({
      images: draft?.images ?? defaults.images,
      documents: draft?.documents ?? defaults.documents,
      tags: draft?.tags ?? defaults.tags,
    });
    if (draft) {
      reset({ ...defaults, ...draft });
    } else {
      reset(defaults);
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setText(restoredText);
      setRestored(true);
    });
    return () => {
      cancelled = true;
    };
  }, [defaults, draftKey, hydrated, productDrafts, reset, restored]);

  useEffect(() => {
    if (!restored) return;
    const draft: Partial<Product> = {
      ...(watchedFormValues as ProductValues),
      ...assetFields(text),
    };
    setProductDraft(draftKey, draft);
  }, [draftKey, restored, setProductDraft, text, watchedFormValues]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (formState.isDirty) {
        event.preventDefault();
        event.returnValue = messages.productMaster.unsavedChanges;
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [formState.isDirty]);

  function updateText(patch: Partial<AssetText>): void {
    setText((current) => ({ ...current, ...patch }));
  }

  function leavePage(): void {
    if (
      formState.isDirty &&
      !window.confirm(messages.productMaster.unsavedChanges)
    )
      return;
    clearProductDraft(draftKey);
    router.push("/products");
  }

  function applyExternalFields(values: ProductValues): ProductValues {
    return {
      ...values,
      ...assetFields(text),
      updatedAt: new Date().toISOString(),
      ownerCompanyId:
        values.catalogScope === "group" ? null : values.ownerCompanyId,
    };
  }

  async function save(
    values: ProductValues,
    status: ProductValues["status"],
  ): Promise<void> {
    setSaveError(null);
    const next = applyExternalFields({ ...values, status });
    const parsed = productSchema.safeParse(next);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string")
          setError(field as keyof ProductValues, { message: issue.message });
      }
      setActiveTab(status === "active" ? "tax" : "basic");
      return;
    }
    try {
      if (mode === "edit" && product) {
        await updateProduct.mutateAsync({ id: product.id, patch: parsed.data });
      } else {
        const payload = { ...parsed.data };
        Reflect.deleteProperty(payload, "id");
        const created = await createProduct.mutateAsync(payload);
        clearProductDraft(draftKey);
        router.replace(`/products/${created.id}/edit`);
      }
      if (status === "active" || mode === "edit") clearProductDraft(draftKey);
      reset(parsed.data);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : messages.common.unavailable,
      );
    }
  }

  return {
    form,
    product,
    mode,
    watched: {
      divisionId: watchedDivisionId,
      catalogScope: watchedScope,
      unitConversions: watchedConversions,
      status: watchedStatus,
      brandId: watchedBrandId,
    },
    activeTab,
    setActiveTab,
    text,
    updateText,
    saveError,
    saving: createProduct.isPending || updateProduct.isPending,
    save,
    leavePage,
  };
}
