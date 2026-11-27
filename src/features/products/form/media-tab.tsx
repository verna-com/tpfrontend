"use client";

import type { AssetText } from "@/features/products/form/defaults";
import { messages } from "@/lib/messages";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
} from "@/components/ui/primitives";

export function MediaTab({
  value,
  onChange,
}: {
  value: AssetText;
  onChange: (patch: Partial<AssetText>) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.productMaster.mediaAndDocuments}</CardTitle>
        <CardDescription>
          {messages.productMaster.productImages}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <label className="space-y-2 text-sm font-medium">
          <span>{messages.productMaster.productImages}</span>
          <Textarea
            value={value.imageText}
            onChange={(event) => onChange({ imageText: event.target.value })}
            placeholder="https://…"
          />
        </label>
        <label className="space-y-2 text-sm font-medium">
          <span>{messages.productMaster.productDocuments}</span>
          <Textarea
            value={value.documentText}
            onChange={(event) => onChange({ documentText: event.target.value })}
            placeholder="https://…"
          />
        </label>
        <label className="space-y-2 text-sm font-medium">
          <span>{messages.productMaster.tags}</span>
          <Input
            value={value.tagText}
            onChange={(event) => onChange({ tagText: event.target.value })}
            placeholder={messages.productMaster.tags}
          />
        </label>
      </CardContent>
    </Card>
  );
}
