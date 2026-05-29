import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const request = await prisma.maintenanceRequest.findUnique({
    where: { id },
    include: {
      unit: { include: { property: true } },
      tenant: true,
    },
  });
  if (!request) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(request);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  const data: Record<string, unknown> = { ...body };
  if (body.status === "RESOLVED" && !body.resolvedAt) {
    data.resolvedAt = new Date();
  }

  const request = await prisma.maintenanceRequest.update({ where: { id }, data });
  return Response.json(request);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.maintenanceRequest.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
