import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");

  const tenants = await prisma.tenant.findMany({
    where: q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      leases: {
        where: { status: "ACTIVE" },
        include: { unit: { include: { property: { select: { name: true } } } } },
      },
    },
    orderBy: { lastName: "asc" },
  });

  return Response.json(tenants);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const tenant = await prisma.tenant.create({
    data: {
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      phone: body.phone,
      dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
    },
  });
  return Response.json(tenant, { status: 201 });
}
