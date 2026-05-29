import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const leaseId = searchParams.get("leaseId");

  const payments = await prisma.rentPayment.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(leaseId ? { leaseId } : {}),
    },
    include: {
      lease: {
        include: {
          tenant: true,
          unit: { include: { property: { select: { name: true } } } },
        },
      },
    },
    orderBy: { dueDate: "desc" },
  });

  return Response.json(payments);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const payment = await prisma.rentPayment.create({
    data: {
      leaseId: body.leaseId,
      amount: Number(body.amount),
      dueDate: new Date(body.dueDate),
      paidDate: body.paidDate ? new Date(body.paidDate) : undefined,
      status: body.status ?? "PENDING",
      paymentMethod: body.paymentMethod,
      notes: body.notes,
    },
    include: {
      lease: { include: { tenant: true, unit: { include: { property: { select: { name: true } } } } } },
    },
  });
  return Response.json(payment, { status: 201 });
}
