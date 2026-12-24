-- CreateTable
CREATE TABLE "Look" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL DEFAULT '',
    "modelAlt" TEXT NOT NULL DEFAULT '',
    "photo" BYTEA,
    "width" INTEGER NOT NULL DEFAULT 600,
    "height" INTEGER NOT NULL DEFAULT 1200,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Look_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LookPin" (
    "id" TEXT NOT NULL,
    "lookId" TEXT NOT NULL,
    "n" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "productId" TEXT,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "cropX" DOUBLE PRECISION NOT NULL,
    "cropY" DOUBLE PRECISION NOT NULL,
    "cropW" DOUBLE PRECISION NOT NULL,
    "cropH" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "LookPin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Look_isActive_sortOrder_idx" ON "Look"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "LookPin_lookId_idx" ON "LookPin"("lookId");

-- AddForeignKey
ALTER TABLE "LookPin" ADD CONSTRAINT "LookPin_lookId_fkey" FOREIGN KEY ("lookId") REFERENCES "Look"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LookPin" ADD CONSTRAINT "LookPin_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

