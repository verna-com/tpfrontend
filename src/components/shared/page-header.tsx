import Link from "next/link";
import type { ReactNode } from "react";
import { messages } from "@/lib/messages";

export interface PageBreadcrumb {
  label: string;
  href?: string;
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  breadcrumbs?: PageBreadcrumb[];
}) {
  return (
    <header className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0">
        {breadcrumbs?.length ? (
          <nav aria-label={messages.common.breadcrumb} className="mb-2">
            <ol className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
              {breadcrumbs.map((item, index) => (
                <li
                  key={`${item.label}-${index}`}
                  className="flex items-center gap-2"
                >
                  {item.href && index < breadcrumbs.length - 1 ? (
                    <Link
                      href={item.href}
                      className="hover:text-foreground transition"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      aria-current="page"
                      className="text-foreground font-medium"
                    >
                      {item.label}
                    </span>
                  )}
                  {index < breadcrumbs.length - 1 ? (
                    <span aria-hidden="true">/</span>
                  ) : null}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
        <h1 className="text-3xl font-bold tracking-[-0.03em] break-words sm:text-4xl xl:text-[2.75rem] xl:leading-[1.1]">
          {title}
        </h1>
        {description ? (
          <p className="text-muted-foreground mt-1.5 max-w-3xl text-sm sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
