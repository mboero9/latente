#!/bin/sh
# El manifiesto de la compilación es inmutable. Volver a calcular sólo cuando
# una noticia entre o salga de la ventana, incluso sin nuevos despliegues.
set -eu
agenda=$1
salida=$2
while :; do
  ahora=${3:-$(date +%s)}
  pausa=$(awk -F '\t' -v ahora="$ahora" -v destino="$salida.tmp" '
    NF == 1 { print $0 > destino; next }
    $1 > ahora { cambio = $1 }
    $1 <= ahora && ahora < $2 {
      if (++total <= 1000) print $3 > destino
      cambio = $2
    }
    cambio > ahora && (!proximo || cambio < proximo) { proximo = cambio }
    END { print (proximo ? proximo - ahora : 0) }
  ' "$agenda")
  mv -f "$salida.tmp" "$salida"
  # Con hora explícita se genera una sola instantánea para la verificación.
  if [ "$pausa" -eq 0 ] || [ "$#" -eq 3 ]; then exit 0; fi
  sleep "$pausa"
done
