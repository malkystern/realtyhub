import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const propertyId = searchParams.get("propertyId");

  const units = await prisma.unit.findMany({
    where: propertyId ? { propertyId } : undefined,
    include: { property: { select: { name: true } } },
    orderBy: [{ propertyId: "asc" }, { unitNumber: "asc" }],
  });

  return Response.json(units);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const unit = await prisma.unit.create({
    data: {
      propertyId: body.propertyId,
      unitNumber: body.unitNumber,
      bedrooms: Number(body.bedrooms),
      bathrooms: Number(body.bathrooms),
      sqft: Number(body.sqft),
      rent: Number(body.rent),
      status: body.status ?? "VACANT",
    },
    include: { property: { select: { name: true } } },
  });
  return Response.json(unit, { status: 201 });
}
