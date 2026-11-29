import Image from "next/image";
import { cn } from "@/lib/utils";
import { messages } from "@/lib/messages";
import brandLogo from "../../../imbb,nn,ages.png";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative block size-10 shrink-0 overflow-hidden rounded-2xl",
        className,
      )}
    >
      <Image
        src={brandLogo}
        alt={messages.common.brandMarkAlt}
        fill
        sizes="(max-width: 768px) 40px, 44px"
        className="object-cover"
        priority
      />
    </span>
  );
}
