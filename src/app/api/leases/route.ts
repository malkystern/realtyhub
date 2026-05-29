import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const tenantId = searchParams.get("tenantId");
  const unitId = searchParams.get("unitId");

  const leases = await prisma.lease.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(tenantId ? { tenantId } : {}),
      ...(unitId ? { unitId } : {}),
    },
    include: {
      tenant: true,
      unit: { include: { property: { select: { name: true, city: true } } } },
    },
    orderBy: { startDate: "desc" },
  });

  return Response.json(leases);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const lease = await prisma.lease.create({
    data: {
      unitId: body.unitId,
      tenantId: body.tenantId,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      rentAmount: Number(body.rentAmount),
      depositAmount: Number(body.depositAmount),
      status: body.status ?? "ACTIVE",
      notes: body.notes,
    },
    include: {
      tenant: true,
      unit: { include: { property: { select: { name: true } } } },
    },
  });

  // Update unit status to OCCUPIED
  await prisma.unit.update({
    where: { id: body.unitId },
    data: { status: "OCCUPIED" },
  });

  return Response.json(lease, { status: 201 });
}
