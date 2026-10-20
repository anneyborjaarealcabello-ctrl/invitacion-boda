#!/usr/bin/env bash
# Arranca la aplicación en local con UN solo comando (Git Bash en Windows):
#
#     bash iniciar.sh
#
# 1. Arranca la base de datos de desarrollo (PostgreSQL embebido, solo en este PC).
# 2. Aplica las migraciones pendientes y los datos ficticios de desarrollo.
# 3. Arranca la aplicación en http://localhost:3000 (modo desarrollo).
# Para parar TODO: pulsa Ctrl+C en esta ventana.
set -u
cd "$(dirname "$0")"

# Algunas tareas del proyecto llaman a `pnpm` por su nombre (p. ej. `db:start`). Si pnpm solo está
# disponible a través de corepack, se crea un acceso temporal (fuera del proyecto) que lo redirige.
if ! command -v pnpm > /dev/null 2>&1; then
  SHIM_DIR="$(cygpath -u "${TMP:-/tmp}")/invitaciones-pnpm"
  mkdir -p "$SHIM_DIR"
  printf '@corepack pnpm %%*\r\n' > "$SHIM_DIR/pnpm.cmd"
  printf '#!/usr/bin/env bash\nexec corepack pnpm "$@"\n' > "$SHIM_DIR/pnpm"
  chmod +x "$SHIM_DIR/pnpm"
  export PATH="$SHIM_DIR:$PATH"
fi

pnpm_() { corepack pnpm "$@"; }
port_in_use() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }
stop_all() {
  # 1. Base de datos: parada ordenada con la herramienta oficial de PostgreSQL
  local pgctl
  pgctl="$(ls node_modules/.pnpm/@embedded-postgres+windows-x64*/node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe 2> /dev/null | head -1)"
  if [ -n "$pgctl" ] && [ -f packages/db/.dev-pgdata/postmaster.pid ]; then
    "$pgctl" stop -D packages/db/.dev-pgdata -m fast -w > /dev/null 2>&1
  fi
  # 2. Lo que quede abierto (aplicación, base de datos): solo procesos node/postgres de ESTA carpeta.
  #    En Windows, pnpm lanza los procesos a través de cmd.exe y Ctrl+C no siempre llega a todos.
  INV_DIR="$(cygpath -w "$PWD")" powershell.exe -NoProfile -NonInteractive -Command \
    "Get-CimInstance Win32_Process | Where-Object { \$_.Name -in 'node.exe','postgres.exe' -and \$_.CommandLine -and \$_.CommandLine.Contains(\$env:INV_DIR) } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force -ErrorAction SilentlyContinue }" \
    > /dev/null 2>&1
}

if [ ! -f .env ]; then
  echo "Falta el archivo .env en la carpeta del proyecto. No se puede arrancar."
  exit 1
fi
if port_in_use 3000; then
  echo "El puerto 3000 ya está en uso: ¿hay otra ventana con la aplicación abierta? Ciérrala y vuelve a intentarlo."
  exit 1
fi

DB_PID=""
DEV_PID=""
cleanup() {
  trap - INT TERM EXIT
  echo
  echo "Parando la aplicación y la base de datos…"
  stop_all
  [ -n "$DEV_PID" ] && kill "$DEV_PID" 2> /dev/null
  [ -n "$DB_PID" ] && kill "$DB_PID" 2> /dev/null
  echo "Listo. Ya puedes cerrar esta ventana."
  exit 0
}
trap cleanup INT TERM EXIT

if port_in_use 5432; then
  echo "La base de datos ya estaba en marcha."
else
  echo "Arrancando la base de datos…"
  pnpm_ db:start > /tmp/invitaciones-db.log 2>&1 &
  DB_PID=$!
  for _ in $(seq 1 60); do
    port_in_use 5432 && break
    if ! kill -0 "$DB_PID" 2> /dev/null; then
      echo "La base de datos no ha podido arrancar. Detalle:"
      cat /tmp/invitaciones-db.log
      exit 1
    fi
    sleep 1
  done
  sleep 2
fi

echo "Preparando los datos de prueba…"
pnpm_ --filter @inv/db migrate:deploy > /tmp/invitaciones-migrate.log 2>&1 || { echo "Error en las migraciones:"; cat /tmp/invitaciones-migrate.log; exit 1; }
pnpm_ db:seed > /tmp/invitaciones-seed.log 2>&1 || { echo "Error al cargar los datos de prueba:"; cat /tmp/invitaciones-seed.log; exit 1; }

echo
echo "────────────────────────────────────────────────────────────"
echo "  Arrancando la aplicación. Cuando veas «Ready», abre en Chrome:"
echo "      http://localhost:3000"
echo "  Para parar todo: Ctrl+C en esta ventana."
echo "────────────────────────────────────────────────────────────"
echo
(cd apps/web && exec corepack pnpm dev) &
DEV_PID=$!
wait "$DEV_PID"
