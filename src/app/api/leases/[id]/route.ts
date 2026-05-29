import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lease = await prisma.lease.findUnique({
    where: { id },
    include: {
      tenant: true,
      unit: { include: { property: true } },
      payments: { orderBy: { dueDate: "desc" } },
    },
  });
  if (!lease) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(lease);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const lease = await prisma.lease.update({ where: { id }, data: body });
  return Response.json(lease);
}
