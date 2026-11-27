"use client";

import { StatCard } from "@/components/shared/stat-card";
import {
  FeedList,
  HomeGrid,
  HomeHeader,
  Panel,
  QuickActions,
  StatRow,
} from "@/features/home/home-widgets";
import { useDashboardSnapshot } from "@/hooks/use-erp-queries";
import { useBranch, useCompany, useDivision } from "@/hooks/use-org-context";
import { useReportDefinitions } from "@/hooks/use-reporting";
import { messages } from "@/lib/messages";
import { h, money } from "@/features/home/roles/home-kit";

export function ViewerHome() {
  const { company } = useCompany();
  const { branch } = useBranch();
  const { division } = useDivision();
  const snapshot = useDashboardSnapshot(
    company?.id ?? null,
    branch?.id ?? null,
    division?.id ?? null,
  );
  const reports = useReportDefinitions();
  return (
    <>
      <HomeHeader subtitle={h.viewerSubtitle} />
      <StatRow>
        <StatCard
          featured
          label={messages.dashboard.todaySales}
          value={snapshot.data ? money(snapshot.data.sales) : "—"}
          delta="Read-only"
          detail="current scope"
          icon="ArrowUpRight"
        />
      </StatRow>
      <HomeGrid>
        <Panel
          title={h.sharedReports}
          description={h.sharedReportsDescription}
          href="/reports"
          className="xl:col-span-2"
        >
          <FeedList
            items={reports.map((report) => ({
              key: report.id,
              icon: "BarChart3",
              title: report.name,
              meta: report.description,
              href: `/reports/${report.id}`,
            }))}
            max={6}
          />
        </Panel>
        <Panel title={h.quickActions}>
          <QuickActions
            actions={[
              {
                label: h.browseProducts,
                href: "/products",
                icon: "Package",
                primary: true,
              },
              {
                label: messages.pages.catalogue,
                href: "/reports",
                icon: "BarChart3",
              },
            ]}
          />
        </Panel>
      </HomeGrid>
    </>
  );
}
