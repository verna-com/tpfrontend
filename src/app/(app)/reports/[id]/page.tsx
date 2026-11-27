import { ReportViewer } from "@/features/reports/report-pages";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <ReportViewer id={(await params).id} />;
}
