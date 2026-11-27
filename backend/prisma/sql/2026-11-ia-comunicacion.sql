-- AlterTable
ALTER TABLE "Actividad" ADD COLUMN     "peso" DOUBLE PRECISION NOT NULL DEFAULT 1,
ADD COLUMN     "rubrica" JSONB;

-- AlterTable
ALTER TABLE "Entrega" ADD COLUMN     "analisisIA" JSONB,
ADD COLUMN     "calificadoEn" TIMESTAMP(3),
ADD COLUMN     "calificadoPorIA" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "fechaEntrega" TIMESTAMP(3),
ADD COLUMN     "retroalimentacion" TEXT;

-- CreateTable
CREATE TABLE "MensajeDirecto" (
    "id" SERIAL NOT NULL,
    "texto" TEXT NOT NULL,
    "leido" BOOLEAN NOT NULL DEFAULT false,
    "remitenteId" INTEGER NOT NULL,
    "destinatarioId" INTEGER NOT NULL,
    "materiaId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MensajeDirecto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Anuncio" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "importante" BOOLEAN NOT NULL DEFAULT false,
    "materiaId" INTEGER NOT NULL,
    "autorId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Anuncio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecursoDocente" (
    "id" SERIAL NOT NULL,
    "tipo" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "contenido" TEXT NOT NULL,
    "datos" JSONB,
    "profesorId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecursoDocente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConversacionIA" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "contexto" TEXT NOT NULL DEFAULT 'general',
    "mensajes" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConversacionIA_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MensajeDirecto_remitenteId_destinatarioId_idx" ON "MensajeDirecto"("remitenteId", "destinatarioId");

-- CreateIndex
CREATE UNIQUE INDEX "ConversacionIA_userId_contexto_key" ON "ConversacionIA"("userId", "contexto");

-- AddForeignKey
ALTER TABLE "MensajeDirecto" ADD CONSTRAINT "MensajeDirecto_remitenteId_fkey" FOREIGN KEY ("remitenteId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensajeDirecto" ADD CONSTRAINT "MensajeDirecto_destinatarioId_fkey" FOREIGN KEY ("destinatarioId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensajeDirecto" ADD CONSTRAINT "MensajeDirecto_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Anuncio" ADD CONSTRAINT "Anuncio_materiaId_fkey" FOREIGN KEY ("materiaId") REFERENCES "Materia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Anuncio" ADD CONSTRAINT "Anuncio_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecursoDocente" ADD CONSTRAINT "RecursoDocente_profesorId_fkey" FOREIGN KEY ("profesorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConversacionIA" ADD CONSTRAINT "ConversacionIA_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

