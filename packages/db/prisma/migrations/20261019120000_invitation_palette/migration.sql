-- Paleta elegida dentro de la composición (Fase 2). Presentación: fuera del doc (RF-03).
-- Se añade con valor temporal para no romper filas existentes y se rellena con la primera
-- paleta de cada plantilla del catálogo provisional (D-6).
ALTER TABLE "Invitation" ADD COLUMN "paletteId" TEXT NOT NULL DEFAULT '';

UPDATE "Invitation" SET "paletteId" = CASE "templateId"
  WHEN 'dev-aurora' THEN 'rosa'
  WHEN 'dev-litoral' THEN 'mar'
  WHEN 'dev-salvia' THEN 'salvia'
  WHEN 'dev-noche' THEN 'azul'
  ELSE 'default'
END
WHERE "paletteId" = '';

ALTER TABLE "Invitation" ALTER COLUMN "paletteId" DROP DEFAULT;
