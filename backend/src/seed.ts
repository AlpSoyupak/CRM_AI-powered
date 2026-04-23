import bcrypt from 'bcryptjs';
import { prisma } from './lib/prisma';

async function seed() {
  const adminExists = await prisma.user.findUnique({ where: { email: 'admin@crm.local' } });
  if (adminExists) {
    console.log('Seed already applied, skipping.');
    await prisma.$disconnect();
    return;
  }

  const hashed = await bcrypt.hash('Admin1234!', 12);
  await prisma.user.create({
    data: {
      email: 'admin@crm.local',
      password: hashed,
      name: 'System Admin',
      role: 'ADMIN',
    },
  });

  const client1 = await prisma.client.create({
    data: {
      clientName: 'Smith Family',
      paymentStatus: 'PARTIALLY_PAID',
      amountPaid: 45000,
      totalContractValue: 120000,
    },
  });

  const client2 = await prisma.client.create({
    data: {
      clientName: 'Johnson Residence',
      paymentStatus: 'OVERDUE',
      amountPaid: 20000,
      totalContractValue: 85000,
    },
  });

  const client3 = await prisma.client.create({
    data: {
      clientName: 'Williams Build',
      paymentStatus: 'PAID',
      amountPaid: 195000,
      totalContractValue: 195000,
    },
  });

  const p1 = await prisma.project.create({
    data: {
      projectName: 'Smith Family Extension',
      clientId: client1.id,
      stage: 'CONSTRUCTION',
      completionPercent: 65,
      blockers: 'Waiting on structural engineer sign-off',
      timelineRisk: 'AT_RISK',
    },
  });

  const p2 = await prisma.project.create({
    data: {
      projectName: 'Johnson New Build',
      clientId: client2.id,
      stage: 'DA',
      completionPercent: 25,
      blockers: 'Council approval pending 45 days',
      timelineRisk: 'CRITICAL',
    },
  });

  await prisma.project.create({
    data: {
      projectName: 'Williams Renovation',
      clientId: client3.id,
      stage: 'SNAGGING',
      completionPercent: 92,
      blockers: null,
      timelineRisk: 'ON_TRACK',
    },
  });

  await prisma.alert.createMany({
    data: [
      { projectId: p1.id, alertType: 'MISSING_APPROVAL', severity: 'HIGH', message: 'Structural sign-off delayed 3 weeks' },
      { projectId: p2.id, alertType: 'UNPAID_INVOICE', severity: 'HIGH', message: 'Invoice #2024-089 overdue 30 days' },
      { projectId: p2.id, alertType: 'MISSING_APPROVAL', severity: 'MEDIUM', message: 'DA approval pending >45 days' },
    ],
  });

  console.log('Seed complete. Default admin: admin@crm.local / Admin1234!');
  await prisma.$disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
