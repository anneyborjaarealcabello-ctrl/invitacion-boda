#!/usr/bin/env bash
# Arranca la INVITACIÓN DE BORJA Y ANNE en este ordenador con un solo comando (Git Bash en Windows):
#
#     bash iniciar-boda.sh
#
# 1. Arranca la base de datos de desarrollo si no estaba en marcha (la misma que usa iniciar.sh).
# 2. Pone al día la base de datos de la boda (sin borrar nada).
# 3. Arranca la aplicación de la boda en http://localhost:3002 (el editor está en /admin).
# Para pararla: Ctrl+C en esta ventana. Es independiente del producto comercial (puerto 3000).
set -u
cd "$(dirname "$0")"

port_in_use() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

if [ ! -f apps/boda/.env ]; then
  echo "Falta el archivo apps/boda/.env. No se puede arrancar."
  exit 1
fi
if port_in_use 3002; then
  echo "La invitación ya está en marcha. Ábrela en Chrome: http://localhost:3002/admin"
  exit 0
fi

DB_PID=""
DEV_PID=""
cleanup() {
  trap - INT TERM EXIT
  echo
  echo "Parando la invitación…"
  [ -n "$DEV_PID" ] && kill "$DEV_PID" 2> /dev/null
  [ -n "$DB_PID" ] && kill "$DB_PID" 2> /dev/null
  echo "Listo. Todo lo que habéis hecho está guardado."
  exit 0
}
trap cleanup INT TERM EXIT

if port_in_use 5432; then
  echo "La base de datos ya estaba en marcha."
else
  echo "Arrancando la base de datos…"
  corepack pnpm db:start > /tmp/boda-db.log 2>&1 &
  DB_PID=$!
  for _ in $(seq 1 60); do
    port_in_use 5432 && break
    if ! kill -0 "$DB_PID" 2> /dev/null; then
      echo "La base de datos no ha podido arrancar. Detalle:"
      cat /tmp/boda-db.log
      exit 1
    fi
    sleep 1
  done
  sleep 2
fi

echo "Poniendo al día la base de datos de la boda…"
(cd apps/boda && npx --no-install prisma migrate deploy > /tmp/boda-migrate.log 2>&1) || { echo "Error al preparar la base de datos:"; cat /tmp/boda-migrate.log; exit 1; }

echo
echo "────────────────────────────────────────────────────────────"
echo "  Invitación de Borja y Anne. Cuando veas «Ready», abre en Chrome:"
echo "      http://localhost:3002/admin      (editor privado)"
echo "  Para parar: Ctrl+C en esta ventana."
echo "────────────────────────────────────────────────────────────"
echo
(cd apps/boda && exec npx --no-install next dev -p 3002) &
DEV_PID=$!
wait "$DEV_PID"
