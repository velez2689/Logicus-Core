import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-company' },
    update: {},
    create: {
      name: 'Demo Company',
      slug: 'demo-company',
      schemaName: 'tenant_demo',
      plan: 'enterprise',
      status: 'active',
      settings: {
        companyInfo: {
          address: '123 Main St, San Francisco, CA 94105',
          phone: '+1 (555) 123-4567',
          email: 'contact@democompany.com',
        },
        features: {
          finance: true,
          inventory: true,
          crm: true,
          hr: true,
        },
      },
    },
  });

  console.log('✅ Created tenant:', tenant.name);

  // Create system roles
  const adminRole = await prisma.role.upsert({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: 'Administrator',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'Administrator',
      description: 'Full system access',
      isSystem: true,
      permissions: [
        { resource: 'USER', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'MANAGE'] },
        { resource: 'ROLE', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'MANAGE'] },
        { resource: 'TENANT', actions: ['READ', 'UPDATE', 'MANAGE'] },
        { resource: 'AUDIT_LOG', actions: ['READ'] },
        { resource: 'INVOICE', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'MANAGE'] },
        { resource: 'CUSTOMER', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'MANAGE'] },
        { resource: 'PRODUCT', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'MANAGE'] },
        { resource: 'ORDER', actions: ['CREATE', 'READ', 'UPDATE', 'DELETE', 'MANAGE'] },
      ],
    },
  });

  const managerRole = await prisma.role.upsert({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: 'Manager',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'Manager',
      description: 'Department manager access',
      isSystem: true,
      permissions: [
        { resource: 'USER', actions: ['READ'] },
        { resource: 'ROLE', actions: ['READ'] },
        { resource: 'INVOICE', actions: ['CREATE', 'READ', 'UPDATE'] },
        { resource: 'CUSTOMER', actions: ['CREATE', 'READ', 'UPDATE'] },
        { resource: 'PRODUCT', actions: ['READ'] },
        { resource: 'ORDER', actions: ['CREATE', 'READ', 'UPDATE'] },
      ],
    },
  });

  const userRole = await prisma.role.upsert({
    where: {
      tenantId_name: {
        tenantId: tenant.id,
        name: 'User',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'User',
      description: 'Standard user access',
      isSystem: true,
      permissions: [
        { resource: 'USER', actions: ['READ'] },
        { resource: 'INVOICE', actions: ['READ'] },
        { resource: 'CUSTOMER', actions: ['READ'] },
        { resource: 'PRODUCT', actions: ['READ'] },
        { resource: 'ORDER', actions: ['READ'] },
      ],
    },
  });

  console.log('✅ Created roles:', adminRole.name, managerRole.name, userRole.name);

  // Create demo users
  const passwordHash = await bcrypt.hash('Password123!', 12);

  const adminUser = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: 'admin@democompany.com',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'admin@democompany.com',
      passwordHash,
      firstName: 'Admin',
      lastName: 'User',
      isActive: true,
      emailVerified: true,
      mfaEnabled: false,
    },
  });

  const managerUser = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: 'manager@democompany.com',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'manager@democompany.com',
      passwordHash,
      firstName: 'Manager',
      lastName: 'User',
      isActive: true,
      emailVerified: true,
      mfaEnabled: false,
    },
  });

  const standardUser = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: 'user@democompany.com',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'user@democompany.com',
      passwordHash,
      firstName: 'Standard',
      lastName: 'User',
      isActive: true,
      emailVerified: true,
      mfaEnabled: false,
    },
  });

  console.log('✅ Created users:', adminUser.email, managerUser.email, standardUser.email);

  // Assign roles to users
  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: adminUser.id,
        roleId: adminRole.id,
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: adminRole.id,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: managerUser.id,
        roleId: managerRole.id,
      },
    },
    update: {},
    create: {
      userId: managerUser.id,
      roleId: managerRole.id,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: standardUser.id,
        roleId: userRole.id,
      },
    },
    update: {},
    create: {
      userId: standardUser.id,
      roleId: userRole.id,
    },
  });

  console.log('✅ Assigned roles to users');

  // Create audit log entry for seeding
  await prisma.auditLog.create({
    data: {
      tenantId: tenant.id,
      userId: adminUser.id,
      action: 'SEED_DATABASE',
      resourceType: 'SYSTEM',
      resourceId: 'seed-script',
      changes: {
        tenantsCreated: 1,
        usersCreated: 3,
        rolesCreated: 3,
      },
      ipAddress: '127.0.0.1',
      userAgent: 'prisma-seed-script',
    },
  });

  console.log('✅ Created audit log entry');

  console.log('\n🎉 Database seeding complete!\n');
  console.log('Demo Credentials:');
  console.log('─────────────────────────────────────');
  console.log('Admin:    admin@democompany.com / Password123!');
  console.log('Manager:  manager@democompany.com / Password123!');
  console.log('User:     user@democompany.com / Password123!');
  console.log('─────────────────────────────────────\n');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
