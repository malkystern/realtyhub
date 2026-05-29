import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: {
      leases: {
        include: {
          unit: { include: { property: true } },
          payments: { orderBy: { dueDate: "desc" }, take: 12 },
        },
        orderBy: { startDate: "desc" },
      },
      maintenanceRequests: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  if (!tenant) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(tenant);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const tenant = await prisma.tenant.update({ where: { id }, data: body });
  return Response.json(tenant);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.tenant.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
