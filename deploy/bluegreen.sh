#!/usr/bin/env bash
# =============================================================================
# Despliegue blue/green sin downtime detrás del Nginx del host.
#
# Uso:
#   deploy/bluegreen.sh <app> <env> <env_file> <upstream>=<PORT_VAR>:<puerto_base> [...]
#
# Ejemplo:
#   deploy/bluegreen.sh barberia prod /tmp/barberia.env \
#       barberia_prod_front=FRONT_PORT:3201 barberia_prod_api=API_PORT:3202
#
# Flujo:
#   1. Lee el color activo (blue|green) de $DEPLOY_STATE_DIR/<app>-<env>.color
#   2. Levanta el color contrario en puertos 127.0.0.1:<base> (blue) o <base>+50 (green)
#      y espera a que TODOS los healthchecks estén "healthy" (docker compose --wait).
#   3. Reescribe $NGINX_UPSTREAM_DIR/<upstream>.conf hacia los puertos nuevos,
#      valida (nginx -t) y recarga Nginx (sin cortar conexiones).
#   4. Apaga el color anterior. Si algo falla antes del paso 3, el tráfico
#      sigue en el color anterior y el color nuevo se elimina (rollback).
#
# Requisitos en el EC2 (los instala setup_ec2.sh):
#   - /var/lib/deploy y /etc/nginx/upstreams escribibles por el usuario jenkins
#   - sudoers: jenkins ALL=(root) NOPASSWD: /usr/sbin/nginx -t, /usr/sbin/nginx -s reload
# =============================================================================
set -euo pipefail

if [ "$#" -lt 4 ]; then
    sed -n '2,12p' "$0"
    exit 2
fi

APP="$1"; ENV_NAME="$2"; ENV_FILE="$3"; shift 3
STATE_DIR="${DEPLOY_STATE_DIR:-/var/lib/deploy}"
UPSTREAM_DIR="${NGINX_UPSTREAM_DIR:-/etc/nginx/upstreams}"
COLOR_OFFSET="${COLOR_OFFSET:-50}"
WAIT_TIMEOUT="${WAIT_TIMEOUT:-300}"
DRAIN_SECONDS="${DRAIN_SECONDS:-15}"
NGINX_BIN="${NGINX_BIN:-/usr/sbin/nginx}"

case "$ENV_NAME" in test|prod) ;; *) echo "ERROR: ambiente inválido '$ENV_NAME'"; exit 2 ;; esac
[ -r "$ENV_FILE" ] || { echo "ERROR: no se puede leer $ENV_FILE"; exit 2; }

STATE_FILE="$STATE_DIR/$APP-$ENV_NAME.color"
CURRENT="$(cat "$STATE_FILE" 2>/dev/null || echo none)"
if [ "$CURRENT" = "blue" ]; then NEXT="green"; else NEXT="blue"; fi

# Exporta las variables de puerto para un color dado
export_ports() {
    local color="$1" offset=0 mapping var base
    [ "$color" = "green" ] && offset="$COLOR_OFFSET"
    for mapping in "${MAPPINGS[@]}"; do
        var="${mapping#*=}"; base="${var#*:}"; var="${var%%:*}"
        export "$var=$((base + offset))"
    done
}

compose() {
    docker compose -p "$APP-$ENV_NAME-$1" --env-file "$ENV_FILE" "${@:2}"
}

MAPPINGS=("$@")
NEW_PROJECT="$APP-$ENV_NAME-$NEXT"
echo ">> [$APP/$ENV_NAME] color activo: $CURRENT -> desplegando: $NEXT"

export_ports "$NEXT"
# Limpia restos de un intento previo fallido del mismo color
compose "$NEXT" down --remove-orphans >/dev/null 2>&1 || true

if ! compose "$NEXT" up -d --no-build --remove-orphans --wait --wait-timeout "$WAIT_TIMEOUT"; then
    echo "ERROR: $NEW_PROJECT no llegó a 'healthy'. Rollback: el tráfico sigue en '$CURRENT'."
    compose "$NEXT" ps || true
    compose "$NEXT" logs --tail 120 || true
    compose "$NEXT" down --remove-orphans || true
    exit 1
fi
echo ">> $NEW_PROJECT saludable"

# Respaldo de upstreams actuales para revertir si nginx -t falla
BACKUP_DIR="$(mktemp -d)"
trap 'rm -rf "$BACKUP_DIR"' EXIT
NEW_FILES=()
for mapping in "${MAPPINGS[@]}"; do
    upstream="${mapping%%=*}"
    var="${mapping#*=}"; var="${var%%:*}"
    port="${!var}"
    if [ -f "$UPSTREAM_DIR/$upstream.conf" ]; then cp "$UPSTREAM_DIR/$upstream.conf" "$BACKUP_DIR/"; else NEW_FILES+=("$UPSTREAM_DIR/$upstream.conf"); fi
    cat > "$UPSTREAM_DIR/$upstream.conf" <<EOF
# Generado por bluegreen.sh ($APP/$ENV_NAME color=$NEXT) $(date -u +%FT%TZ)
upstream $upstream {
    server 127.0.0.1:$port max_fails=3 fail_timeout=10s;
    keepalive 16;
}
EOF
    echo ">> upstream $upstream -> 127.0.0.1:$port"
done

if ! sudo -n "$NGINX_BIN" -t; then
    echo "ERROR: nginx -t falló. Restaurando upstreams anteriores."
    cp "$BACKUP_DIR"/*.conf "$UPSTREAM_DIR/" 2>/dev/null || true
    [ "${#NEW_FILES[@]}" -gt 0 ] && rm -f "${NEW_FILES[@]}"
    compose "$NEXT" down --remove-orphans || true
    exit 1
fi
sudo -n "$NGINX_BIN" -s reload
echo "$NEXT" > "$STATE_FILE"
echo ">> Nginx recargado. Tráfico de $APP/$ENV_NAME en '$NEXT'"

if [ "$CURRENT" != "none" ]; then
    echo ">> Drenando conexiones ${DRAIN_SECONDS}s y apagando '$CURRENT'"
    sleep "$DRAIN_SECONDS"
    export_ports "$CURRENT"
    compose "$CURRENT" down --remove-orphans || true
fi
echo ">> Despliegue $APP/$ENV_NAME completado ($NEXT)"
