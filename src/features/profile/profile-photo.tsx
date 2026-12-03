"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/primitives";
import { icons } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { ProfileImageError, profileImageFromFile } from "@/lib/profile-image";
import { useAppStore } from "@/store/use-app-store";
import type { User } from "@/types/domain";

function photoErrorMessage(error: unknown) {
  if (!(error instanceof ProfileImageError)) {
    return messages.profile.photoReadError;
  }
  if (error.code === "unsupported") return messages.profile.photoTypeError;
  if (error.code === "too-large") return messages.profile.photoSizeError;
  return messages.profile.photoReadError;
}

/** Upload, replace or remove the signed-in user's local profile photo. */
export function ProfilePhotoActions({ user }: { user: User }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const image = useAppStore((state) => state.profileImages[user.id]);
  const setProfileImage = useAppStore((state) => state.setProfileImage);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    try {
      const nextImage = await profileImageFromFile(file);
      setProfileImage(user.id, nextImage);
      toast.success(messages.profile.photoUpdated);
    } catch (error) {
      toast.error(photoErrorMessage(error));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={processing}
          onClick={() => inputRef.current?.click()}
        >
          <icons.Upload className="size-3.5" aria-hidden="true" />
          {processing
            ? messages.profile.photoProcessing
            : image
              ? messages.profile.changePhoto
              : messages.profile.uploadPhoto}
        </Button>
        {image ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={processing}
            onClick={() => {
              setProfileImage(user.id, null);
              toast.success(messages.profile.photoRemoved);
            }}
          >
            <icons.Trash2 className="size-3.5" aria-hidden="true" />
            {messages.profile.removePhoto}
          </Button>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={messages.profile.uploadPhoto}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void upload(file);
          }}
        />
      </div>
      <p className="text-muted-foreground text-xs" aria-live="polite">
        {messages.profile.photoHint}
      </p>
    </div>
  );
}
