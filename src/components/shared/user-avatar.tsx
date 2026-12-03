import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/** The signed-in person's photo, falling back to initials. */
export function UserAvatar({
  name,
  image,
  className,
  fallbackClassName,
}: {
  name: string;
  image?: string;
  className?: string;
  fallbackClassName?: string;
}) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

  return (
    <Avatar
      className={cn(
        "relative flex size-10 shrink-0 overflow-hidden rounded-full",
        className,
      )}
    >
      {image ? (
        <AvatarImage
          src={image}
          alt={name}
          className="size-full object-cover"
        />
      ) : null}
      <AvatarFallback
        className={cn(
          "from-accent-gradient-from to-accent-gradient-to flex size-full items-center justify-center bg-gradient-to-br text-xs font-semibold text-white",
          fallbackClassName,
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
