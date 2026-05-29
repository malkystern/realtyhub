import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");

  const requests = await prisma.maintenanceRequest.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(priority ? { priority: priority as never } : {}),
    },
    include: {
      unit: { include: { property: { select: { name: true } } } },
      tenant: { select: { firstName: true, lastName: true, email: true } },
    },
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });

  return Response.json(requests);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const request = await prisma.maintenanceRequest.create({
    data: {
      unitId: body.unitId,
      tenantId: body.tenantId || undefined,
      title: body.title,
      description: body.description,
      priority: body.priority ?? "MEDIUM",
      status: body.status ?? "OPEN",
      category: body.category,
      notes: body.notes,
    },
    include: {
      unit: { include: { property: { select: { name: true } } } },
      tenant: { select: { firstName: true, lastName: true } },
    },
  });
  return Response.json(request, { status: 201 });
}
