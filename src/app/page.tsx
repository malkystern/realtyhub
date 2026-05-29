export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/PageHeader";
import { Building2, Users, DollarSign, Wrench, TrendingUp, AlertTriangle } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";

async function getDashboardData() {
  const [
    propertyCount,
    unitStats,
    tenantCount,
    activeLeases,
    pendingPayments,
    latePayments,
    openMaintenance,
    emergencyMaintenance,
    recentPayments,
    recentMaintenance,
  ] = await Promise.all([
    prisma.property.count(),
    prisma.unit.groupBy({ by: ["status"], _count: true }),
    prisma.tenant.count(),
    prisma.lease.count({ where: { status: "ACTIVE" } }),
    prisma.rentPayment.aggregate({
      where: { status: "PENDING" },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.rentPayment.count({ where: { status: "LATE" } }),
    prisma.maintenanceRequest.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.maintenanceRequest.count({ where: { priority: "EMERGENCY", status: { not: "CLOSED" } } }),
    prisma.rentPayment.findMany({
      where: { status: "PAID" },
      orderBy: { paidDate: "desc" },
      take: 5,
      include: { lease: { include: { tenant: true, unit: { include: { property: { select: { name: true } } } } } } },
    }),
    prisma.maintenanceRequest.findMany({
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      take: 5,
      include: { unit: { include: { property: { select: { name: true } } } }, tenant: { select: { firstName: true, lastName: true } } },
    }),
  ]);

  const occupied = unitStats.find((s) => s.status === "OCCUPIED")?._count ?? 0;
  const vacant = unitStats.find((s) => s.status === "VACANT")?._count ?? 0;
  const totalUnits = unitStats.reduce((sum, s) => sum + s._count, 0);

  return {
    propertyCount, totalUnits, occupied, vacant,
    tenantCount, activeLeases,
    pendingAmount: pendingPayments._sum.amount ?? 0,
    pendingCount: pendingPayments._count,
    latePayments,
    openMaintenance, emergencyMaintenance,
    recentPayments, recentMaintenance,
  };
}

const priorityVariant = {
  LOW: "default",
  MEDIUM: "info",
  HIGH: "warning",
  EMERGENCY: "error",
} as const;

const maintenanceStatusVariant = {
  OPEN: "warning",
  IN_PROGRESS: "info",
  RESOLVED: "success",
  CLOSED: "default",
} as const;

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Welcome back — here's what's happening across your portfolio."
      />

      {/* Stats grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          href="/properties"
          icon={<Building2 className="h-5 w-5 text-blue-600" />}
          bg="bg-blue-50"
          label="Properties"
          value={String(data.propertyCount)}
          sub={`${data.totalUnits} total units · ${data.vacant} vacant`}
        />
        <StatCard
          href="/tenants"
          icon={<Users className="h-5 w-5 text-violet-600" />}
          bg="bg-violet-50"
          label="Active Tenants"
          value={String(data.tenantCount)}
          sub={`${data.activeLeases} active leases`}
        />
        <StatCard
          href="/rent"
          icon={<DollarSign className="h-5 w-5 text-emerald-600" />}
          bg="bg-emerald-50"
          label="Pending Rent"
          value={formatCurrency(data.pendingAmount)}
          sub={`${data.pendingCount} payments · ${data.latePayments} late`}
          alert={data.latePayments > 0}
        />
        <StatCard
          href="/maintenance"
          icon={<Wrench className="h-5 w-5 text-orange-600" />}
          bg="bg-orange-50"
          label="Open Maintenance"
          value={String(data.openMaintenance)}
          sub={`${data.emergencyMaintenance} emergency`}
          alert={data.emergencyMaintenance > 0}
        />
      </div>

      {/* Occupancy bar */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-gray-400" />
              Occupancy Rate
            </CardTitle>
            <span className="text-2xl font-bold text-gray-900">
              {data.totalUnits > 0 ? Math.round((data.occupied / data.totalUnits) * 100) : 0}%
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${data.totalUnits > 0 ? (data.occupied / data.totalUnits) * 100 : 0}%` }}
            />
          </div>
          <div className="mt-2 flex gap-6 text-sm text-gray-500">
            <span><span className="font-medium text-gray-900">{data.occupied}</span> occupied</span>
            <span><span className="font-medium text-gray-900">{data.vacant}</span> vacant</span>
            <span><span className="font-medium text-gray-900">{data.totalUnits}</span> total</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent payments */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Payments</CardTitle>
              <Link href="/rent" className="text-sm text-blue-600 hover:underline">View all</Link>
            </div>
          </CardHeader>
          <CardContent>
            {data.recentPayments.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-400">No recent payments</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {data.recentPayments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {p.lease.tenant.firstName} {p.lease.tenant.lastName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {p.lease.unit.property.name} · Unit {p.lease.unit.unitNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">{formatCurrency(p.amount)}</p>
                      <p className="text-xs text-gray-400">{p.paidDate ? formatDate(p.paidDate) : "—"}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Open maintenance */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                Open Requests
                {data.emergencyMaintenance > 0 && (
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                )}
              </CardTitle>
              <Link href="/maintenance" className="text-sm text-blue-600 hover:underline">View all</Link>
            </div>
          </CardHeader>
          <CardContent>
            {data.recentMaintenance.length === 0 ? (
              <p className="py-4 text-center text-sm text-gray-400">No open requests</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {data.recentMaintenance.map((m) => (
                  <div key={m.id} className="flex items-start justify-between py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{m.title}</p>
                      <p className="text-xs text-gray-500">
                        {m.unit.property.name} · Unit {m.unit.unitNumber}
                      </p>
                    </div>
                    <div className="ml-3 flex flex-col items-end gap-1">
                      <Badge variant={priorityVariant[m.priority]}>{m.priority}</Badge>
                      <Badge variant={maintenanceStatusVariant[m.status]}>{m.status.replace("_", " ")}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  href, icon, bg, label, value, sub, alert,
}: {
  href: string;
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: string;
  sub: string;
  alert?: boolean;
}) {
  return (
    <Link href={href}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className={`rounded-lg p-2.5 ${bg}`}>{icon}</div>
            {alert && <AlertTriangle className="h-4 w-4 text-red-500" />}
          </div>
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-500">{label}</p>
            <p className="mt-1 text-3xl font-bold text-gray-900">{value}</p>
            <p className="mt-1 text-xs text-gray-400">{sub}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
