import { PrismaClient, PropertyType, UnitStatus, LeaseStatus, PaymentStatus, MaintenancePriority, MaintenanceStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.maintenanceRequest.deleteMany();
  await prisma.rentPayment.deleteMany();
  await prisma.lease.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.property.deleteMany();

  // Create properties
  const oakwood = await prisma.property.create({
    data: {
      name: "Oakwood Apartments",
      address: "123 Oak Street",
      city: "Austin",
      state: "TX",
      zip: "78701",
      type: PropertyType.RESIDENTIAL,
      description: "Modern apartment complex with great amenities",
    },
  });

  const sunset = await prisma.property.create({
    data: {
      name: "Sunset Plaza",
      address: "456 Sunset Blvd",
      city: "Austin",
      state: "TX",
      zip: "78702",
      type: PropertyType.MIXED_USE,
      description: "Mixed-use development with retail and residential units",
    },
  });

  const downtown = await prisma.property.create({
    data: {
      name: "Downtown Office Center",
      address: "789 Congress Ave",
      city: "Austin",
      state: "TX",
      zip: "78703",
      type: PropertyType.COMMERCIAL,
      description: "Premium commercial office space in downtown Austin",
    },
  });

  // Create units for Oakwood
  const unit101 = await prisma.unit.create({
    data: {
      propertyId: oakwood.id,
      unitNumber: "101",
      bedrooms: 1,
      bathrooms: 1,
      sqft: 750,
      rent: 1200,
      status: UnitStatus.OCCUPIED,
    },
  });

  const unit102 = await prisma.unit.create({
    data: {
      propertyId: oakwood.id,
      unitNumber: "102",
      bedrooms: 2,
      bathrooms: 1,
      sqft: 1050,
      rent: 1600,
      status: UnitStatus.OCCUPIED,
    },
  });

  const unit201 = await prisma.unit.create({
    data: {
      propertyId: oakwood.id,
      unitNumber: "201",
      bedrooms: 2,
      bathrooms: 2,
      sqft: 1100,
      rent: 1750,
      status: UnitStatus.VACANT,
    },
  });

  const unit202 = await prisma.unit.create({
    data: {
      propertyId: oakwood.id,
      unitNumber: "202",
      bedrooms: 3,
      bathrooms: 2,
      sqft: 1400,
      rent: 2100,
      status: UnitStatus.MAINTENANCE,
    },
  });

  // Create units for Sunset Plaza
  const suiteA = await prisma.unit.create({
    data: {
      propertyId: sunset.id,
      unitNumber: "A",
      bedrooms: 0,
      bathrooms: 1,
      sqft: 800,
      rent: 2500,
      status: UnitStatus.OCCUPIED,
    },
  });

  const suite1B = await prisma.unit.create({
    data: {
      propertyId: sunset.id,
      unitNumber: "1B",
      bedrooms: 1,
      bathrooms: 1,
      sqft: 650,
      rent: 1100,
      status: UnitStatus.VACANT,
    },
  });

  // Create units for Downtown
  const office1 = await prisma.unit.create({
    data: {
      propertyId: downtown.id,
      unitNumber: "Suite 100",
      bedrooms: 0,
      bathrooms: 2,
      sqft: 2000,
      rent: 5000,
      status: UnitStatus.OCCUPIED,
    },
  });

  // Create tenants
  const alice = await prisma.tenant.create({
    data: {
      firstName: "Alice",
      lastName: "Johnson",
      email: "alice.johnson@email.com",
      phone: "512-555-0101",
      dateOfBirth: new Date("1990-04-15"),
    },
  });

  const bob = await prisma.tenant.create({
    data: {
      firstName: "Bob",
      lastName: "Martinez",
      email: "bob.martinez@email.com",
      phone: "512-555-0102",
      dateOfBirth: new Date("1985-08-22"),
    },
  });

  const carol = await prisma.tenant.create({
    data: {
      firstName: "Carol",
      lastName: "Smith",
      email: "carol.smith@email.com",
      phone: "512-555-0103",
    },
  });

  const techCorp = await prisma.tenant.create({
    data: {
      firstName: "Tech",
      lastName: "Corp LLC",
      email: "office@techcorp.com",
      phone: "512-555-0200",
    },
  });

  const david = await prisma.tenant.create({
    data: {
      firstName: "David",
      lastName: "Chen",
      email: "david.chen@email.com",
      phone: "512-555-0104",
      dateOfBirth: new Date("1992-11-30"),
    },
  });

  // Create leases
  const leaseAlice = await prisma.lease.create({
    data: {
      unitId: unit101.id,
      tenantId: alice.id,
      startDate: new Date("2024-01-01"),
      endDate: new Date("2024-12-31"),
      rentAmount: 1200,
      depositAmount: 2400,
      status: LeaseStatus.ACTIVE,
    },
  });

  const leaseBob = await prisma.lease.create({
    data: {
      unitId: unit102.id,
      tenantId: bob.id,
      startDate: new Date("2024-03-01"),
      endDate: new Date("2025-02-28"),
      rentAmount: 1600,
      depositAmount: 3200,
      status: LeaseStatus.ACTIVE,
    },
  });

  const leaseCarol = await prisma.lease.create({
    data: {
      unitId: suiteA.id,
      tenantId: carol.id,
      startDate: new Date("2024-06-01"),
      endDate: new Date("2025-05-31"),
      rentAmount: 2500,
      depositAmount: 5000,
      status: LeaseStatus.ACTIVE,
    },
  });

  const leaseTechCorp = await prisma.lease.create({
    data: {
      unitId: office1.id,
      tenantId: techCorp.id,
      startDate: new Date("2023-01-01"),
      endDate: new Date("2025-12-31"),
      rentAmount: 5000,
      depositAmount: 10000,
      status: LeaseStatus.ACTIVE,
    },
  });

  const leaseExpired = await prisma.lease.create({
    data: {
      unitId: unit201.id,
      tenantId: david.id,
      startDate: new Date("2023-01-01"),
      endDate: new Date("2023-12-31"),
      rentAmount: 1750,
      depositAmount: 3500,
      status: LeaseStatus.EXPIRED,
    },
  });

  // Create rent payments
  const now = new Date();
  const months = [0, 1, 2, 3, 4].map((i) => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - i);
    d.setDate(1);
    return d;
  });

  for (const month of months.slice(1)) {
    await prisma.rentPayment.create({
      data: {
        leaseId: leaseAlice.id,
        amount: 1200,
        dueDate: month,
        paidDate: new Date(month.getTime() + 2 * 24 * 60 * 60 * 1000),
        status: PaymentStatus.PAID,
        paymentMethod: "ACH",
      },
    });
  }
  await prisma.rentPayment.create({
    data: {
      leaseId: leaseAlice.id,
      amount: 1200,
      dueDate: months[0],
      status: PaymentStatus.PENDING,
    },
  });

  for (const month of months.slice(1)) {
    await prisma.rentPayment.create({
      data: {
        leaseId: leaseBob.id,
        amount: 1600,
        dueDate: month,
        paidDate: new Date(month.getTime() + 5 * 24 * 60 * 60 * 1000),
        status: PaymentStatus.PAID,
        paymentMethod: "Check",
      },
    });
  }
  await prisma.rentPayment.create({
    data: {
      leaseId: leaseBob.id,
      amount: 1600,
      dueDate: months[0],
      status: PaymentStatus.LATE,
    },
  });

  for (const month of months) {
    await prisma.rentPayment.create({
      data: {
        leaseId: leaseTechCorp.id,
        amount: 5000,
        dueDate: month,
        paidDate: new Date(month.getTime() + 1 * 24 * 60 * 60 * 1000),
        status: PaymentStatus.PAID,
        paymentMethod: "Wire",
      },
    });
  }

  await prisma.rentPayment.create({
    data: {
      leaseId: leaseCarol.id,
      amount: 2500,
      dueDate: months[0],
      status: PaymentStatus.PENDING,
    },
  });

  // Create maintenance requests
  await prisma.maintenanceRequest.create({
    data: {
      unitId: unit101.id,
      tenantId: alice.id,
      title: "Leaking kitchen faucet",
      description: "The kitchen faucet has been dripping constantly for 3 days.",
      priority: MaintenancePriority.MEDIUM,
      status: MaintenanceStatus.IN_PROGRESS,
      category: "Plumbing",
    },
  });

  await prisma.maintenanceRequest.create({
    data: {
      unitId: unit102.id,
      tenantId: bob.id,
      title: "HVAC not cooling properly",
      description: "Air conditioner is running but not cooling below 80°F.",
      priority: MaintenancePriority.HIGH,
      status: MaintenanceStatus.OPEN,
      category: "HVAC",
    },
  });

  await prisma.maintenanceRequest.create({
    data: {
      unitId: unit202.id,
      title: "Water damage in bathroom ceiling",
      description: "Ceiling has visible water stains and is soft to the touch.",
      priority: MaintenancePriority.EMERGENCY,
      status: MaintenanceStatus.IN_PROGRESS,
      category: "Structural",
    },
  });

  await prisma.maintenanceRequest.create({
    data: {
      unitId: office1.id,
      tenantId: techCorp.id,
      title: "Broken window blinds",
      description: "Conference room blinds are stuck and won't close.",
      priority: MaintenancePriority.LOW,
      status: MaintenanceStatus.RESOLVED,
      category: "General",
      resolvedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.maintenanceRequest.create({
    data: {
      unitId: suiteA.id,
      tenantId: carol.id,
      title: "Electrical outlet not working",
      description: "Two outlets in the living room stopped working after a storm.",
      priority: MaintenancePriority.HIGH,
      status: MaintenanceStatus.OPEN,
      category: "Electrical",
    },
  });

  console.log("Seed data created successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
