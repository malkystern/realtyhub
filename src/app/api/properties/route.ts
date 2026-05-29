import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { PropertyType } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") as PropertyType | null;

  const properties = await prisma.property.findMany({
    where: type ? { type } : undefined,
    include: {
      units: { select: { id: true, unitNumber: true, status: true, rent: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return Response.json(properties);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const property = await prisma.property.create({
    data: {
      name: body.name,
      address: body.address,
      city: body.city,
      state: body.state,
      zip: body.zip,
      type: body.type,
      description: body.description,
    },
  });
  return Response.json(property, { status: 201 });
}
