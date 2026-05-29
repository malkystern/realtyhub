import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const payment = await prisma.rentPayment.update({
    where: { id },
    data: {
      ...body,
      paidDate: body.paidDate ? new Date(body.paidDate) : undefined,
    },
    include: {
      lease: { include: { tenant: true } },
    },
  });
  return Response.json(payment);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.rentPayment.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
