import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const unit = await prisma.unit.findUnique({
    where: { id },
    include: {
      property: true,
      leases: { include: { tenant: true }, orderBy: { startDate: "desc" } },
      maintenanceRequests: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!unit) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(unit);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const unit = await prisma.unit.update({ where: { id }, data: body });
  return Response.json(unit);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.unit.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
