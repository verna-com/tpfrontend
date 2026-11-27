import { notFound } from "next/navigation";
import { ModuleRoute } from "@/components/layout/module-route";
import { navigation } from "@/lib/navigation";

export default async function ModulePlaceholderPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const path = slug.join("/");
  const known = navigation.some((group) =>
    group.items.some((item) => item.href === `/${path}`),
  );
  if (!known) notFound();
  return <ModuleRoute slug={path} />;
}
