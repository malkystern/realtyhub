import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      units: {
        include: {
          leases: {
            where: { status: "ACTIVE" },
            include: { tenant: true },
            take: 1,
          },
        },
        orderBy: { unitNumber: "asc" },
      },
    },
  });
  if (!property) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(property);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const property = await prisma.property.update({ where: { id }, data: body });
  return Response.json(property);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.property.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
