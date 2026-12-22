-- CreateEnum
CREATE TYPE "Estado" AS ENUM ('BORRADOR', 'PUBLICADA');

-- CreateEnum
CREATE TYPE "TipoArchivo" AS ENUM ('FOTO', 'AUDIO');

-- CreateEnum
CREATE TYPE "Autor" AS ENUM ('INVITADO', 'NOVIOS');

-- CreateTable
CREATE TABLE "Invitacion" (
    "id" TEXT NOT NULL DEFAULT 'boda',
    "contenido" JSONB NOT NULL,
    "estado" "Estado" NOT NULL DEFAULT 'BORRADOR',
    "confirmacionesAbiertas" BOOLEAN NOT NULL DEFAULT true,
    "publicadaEn" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "actualizadaEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invitacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Admin" (
    "id" TEXT NOT NULL,
    "usuario" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sesion" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "expira" TIMESTAMP(3) NOT NULL,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Archivo" (
    "id" TEXT NOT NULL,
    "tipo" "TipoArchivo" NOT NULL,
    "clave" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "ancho" INTEGER,
    "alto" INTEGER,
    "nombreOriginal" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Archivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Grupo" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "maxAdultos" INTEGER NOT NULL DEFAULT 0,
    "maxNinos" INTEGER NOT NULL DEFAULT 0,
    "telefono" TEXT,
    "notas" TEXT,
    "enviadoEn" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Grupo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Persona" (
    "id" TEXT NOT NULL,
    "grupoId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nino" BOOLEAN NOT NULL DEFAULT false,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "anadidaPorInvitado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Persona_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Respuesta" (
    "id" TEXT NOT NULL,
    "grupoId" TEXT NOT NULL,
    "autobusIdaPlazas" INTEGER NOT NULL DEFAULT 0,
    "paradaIda" TEXT,
    "autobusVueltaPlazas" INTEGER NOT NULL DEFAULT 0,
    "paradaVuelta" TEXT,
    "comentariosEnc" TEXT,
    "cancion" TEXT,
    "extra" JSONB,
    "consentimientoSalud" BOOLEAN NOT NULL DEFAULT false,
    "consentimientoEn" TIMESTAMP(3),
    "ediciones" INTEGER NOT NULL DEFAULT 1,
    "ipHash" TEXT,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadaEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Respuesta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RespuestaPersona" (
    "id" TEXT NOT NULL,
    "respuestaId" TEXT NOT NULL,
    "personaId" TEXT NOT NULL,
    "asiste" BOOLEAN NOT NULL,
    "menu" TEXT,
    "alergiasEnc" TEXT,
    "intoleranciasEnc" TEXT,
    "necesidadesEnc" TEXT,

    CONSTRAINT "RespuestaPersona_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Historial" (
    "id" TEXT NOT NULL,
    "grupoId" TEXT NOT NULL,
    "autor" "Autor" NOT NULL,
    "resumen" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Historial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Admin_usuario_key" ON "Admin"("usuario");

-- CreateIndex
CREATE INDEX "Sesion_adminId_idx" ON "Sesion"("adminId");

-- CreateIndex
CREATE UNIQUE INDEX "Archivo_clave_key" ON "Archivo"("clave");

-- CreateIndex
CREATE UNIQUE INDEX "Grupo_token_key" ON "Grupo"("token");

-- CreateIndex
CREATE INDEX "Persona_grupoId_idx" ON "Persona"("grupoId");

-- CreateIndex
CREATE UNIQUE INDEX "Respuesta_grupoId_key" ON "Respuesta"("grupoId");

-- CreateIndex
CREATE UNIQUE INDEX "RespuestaPersona_personaId_key" ON "RespuestaPersona"("personaId");

-- CreateIndex
CREATE INDEX "RespuestaPersona_respuestaId_idx" ON "RespuestaPersona"("respuestaId");

-- CreateIndex
CREATE INDEX "Historial_grupoId_idx" ON "Historial"("grupoId");

-- AddForeignKey
ALTER TABLE "Sesion" ADD CONSTRAINT "Sesion_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Persona" ADD CONSTRAINT "Persona_grupoId_fkey" FOREIGN KEY ("grupoId") REFERENCES "Grupo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Respuesta" ADD CONSTRAINT "Respuesta_grupoId_fkey" FOREIGN KEY ("grupoId") REFERENCES "Grupo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RespuestaPersona" ADD CONSTRAINT "RespuestaPersona_respuestaId_fkey" FOREIGN KEY ("respuestaId") REFERENCES "Respuesta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RespuestaPersona" ADD CONSTRAINT "RespuestaPersona_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES "Persona"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Historial" ADD CONSTRAINT "Historial_grupoId_fkey" FOREIGN KEY ("grupoId") REFERENCES "Grupo"("id") ON DELETE CASCADE ON UPDATE CASCADE;
