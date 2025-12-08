-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "shared";

-- CreateTable tenants
CREATE TABLE "shared"."tenants" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "schema_name" VARCHAR(63) NOT NULL,
    "plan" TEXT NOT NULL DEFAULT 'starter',
    "status" TEXT NOT NULL DEFAULT 'active',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable users
CREATE TABLE "shared"."users" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
    "mfa_secret" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "last_login_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable roles
CREATE TABLE "shared"."roles" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "permissions" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable user_roles
CREATE TABLE "shared"."user_roles" (
    "user_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assigned_by" TEXT,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable audit_logs
CREATE TABLE "shared"."audit_logs" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "user_id" TEXT,
    "action" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "resource_id" TEXT,
    "changes" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable sessions
CREATE TABLE "shared"."sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "refresh_token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "tenant_id" TEXT NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex on tenants
CREATE UNIQUE INDEX "tenants_slug_key" ON "shared"."tenants"("slug");

-- CreateIndex on users
CREATE UNIQUE INDEX "users_tenant_id_email_key" ON "shared"."users"("tenant_id", "email");
CREATE INDEX "users_tenant_id_email_idx" ON "shared"."users"("tenant_id", "email");
CREATE INDEX "users_email_idx" ON "shared"."users"("email");

-- CreateIndex on roles
CREATE UNIQUE INDEX "roles_tenant_id_name_key" ON "shared"."roles"("tenant_id", "name");
CREATE INDEX "roles_tenant_id_idx" ON "shared"."roles"("tenant_id");

-- CreateIndex on user_roles
CREATE INDEX "user_roles_user_id_idx" ON "shared"."user_roles"("user_id");
CREATE INDEX "user_roles_role_id_idx" ON "shared"."user_roles"("role_id");

-- CreateIndex on audit_logs
CREATE INDEX "audit_logs_tenant_id_created_at_idx" ON "shared"."audit_logs"("tenant_id", "created_at" DESC);
CREATE INDEX "audit_logs_user_id_idx" ON "shared"."audit_logs"("user_id");
CREATE INDEX "audit_logs_resource_type_resource_id_idx" ON "shared"."audit_logs"("resource_type", "resource_id");

-- CreateIndex on sessions
CREATE INDEX "sessions_user_id_expires_at_idx" ON "shared"."sessions"("user_id", "expires_at");
CREATE INDEX "sessions_refresh_token_hash_idx" ON "shared"."sessions"("refresh_token_hash");

-- AddForeignKey users -> tenants
ALTER TABLE "shared"."users" ADD CONSTRAINT "users_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "shared"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey roles -> tenants
ALTER TABLE "shared"."roles" ADD CONSTRAINT "roles_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "shared"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey user_roles -> users
ALTER TABLE "shared"."user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "shared"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey user_roles -> roles
ALTER TABLE "shared"."user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "shared"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey audit_logs -> tenants
ALTER TABLE "shared"."audit_logs" ADD CONSTRAINT "audit_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "shared"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey audit_logs -> users
ALTER TABLE "shared"."audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "shared"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey sessions -> users
ALTER TABLE "shared"."sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "shared"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey sessions -> tenants
ALTER TABLE "shared"."sessions" ADD CONSTRAINT "sessions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "shared"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
