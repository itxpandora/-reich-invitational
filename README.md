# Torneo Web

Sitio del Reich Invitational con panel administrativo. Permite gestionar equipos, subir sus escudos, asignar roles a jugadores, editar sus perfiles, modificar calendario y resultados, administrar playoffs y puntos, y sincronizar perfiles desde Riot API.

Link: https://reich-invitational.duckdns.org/index.html

## Ubuntu y Docker Compose

Se necesita Docker Engine y Docker Compose. Node.js se instala dentro de la imagen.

El proyecto ejecuta tres servicios en un mismo proyecto Compose: la web, el actualizador de DuckDNS y Caddy para HTTPS. Configura el token de DuckDNS en `duckdns.env` (no se incluye en el ZIP):

```bash
cd ~/torneo-docker/torneo-web
read -rsp "Token DuckDNS: " DUCKDNS_TOKEN; printf '\n'
printf 'TOKEN=%s\n' "$DUCKDNS_TOKEN" > duckdns.env
unset DUCKDNS_TOKEN
chmod 600 duckdns.env
printf 'PUID=%s\nPGID=%s\n' "$(id -u)" "$(id -g)" > .env
sudo docker compose up -d --build
```

En el router, reenvía TCP 80 y TCP 443 a la IP local del servidor Ubuntu. La dirección pública es `https://reich-invitational.duckdns.org`; el panel está en `/admin.html`.

Comprueba los servicios con `sudo docker compose ps`. Para detenerlos usa `sudo docker compose down`; los datos y certificados persisten en las carpetas y volúmenes de Docker.

## Datos y fotos

El torneo se guarda en `persist-data/data.json`. Los escudos que se suben desde el panel quedan en `persist-data/team-logos`, dentro del mismo almacenamiento persistente. Al cambiar un escudo, la web guarda la imagen y actualiza el torneo automáticamente. Se aceptan PNG, JPG y WebP de hasta 5 MB.

Para respaldar los datos y las imágenes:

```bash
cp -a persist-data "$HOME/torneo-persist-data-backup"
```

## Panel

En **Equipos y jugadores**, elige una foto o escudo desde tu dispositivo; se sube y queda guardado automáticamente. El resto de cambios se guarda con **Guardar cambios**.

En **Tabla de posiciones**, asigna puntos manualmente. La tabla pública se ordena de mayor a menor y resalta al equipo que va primero. En **Partidos** y **Playoffs**, carga marcadores para destacar ganadores. En cada perfil de jugador puedes editar rango, división, puntos de liga, ícono y maestrías.

En **Playoffs**, el cuadro de ganadores desemboca en la final real. La loser bracket muestra el cruce de perdedores de semifinales y una final de perdedores; su ganador avanza a la final real. Al cargar marcadores, los espacios `Ganador SF 1`, `Perdedor SF 1`, `Ganador Final`, `Ganador LB 1` y `Ganador LB 2` se resuelven con los resultados.

En **Equipos y jugadores**, asigna **TOP, JG, MID, ADC o SUPP** desde el perfil de cada integrante. La página pública ordena las tarjetas de izquierda a derecha por rol y muestra debajo del botón de League of Graphs el emblema de posición del cliente de League of Legends.

## Riot API

En **Riot API**, pega tu clave `RGAPI-...`, selecciona el servidor y pulsa **Conectar clave**. La clave se conserva solo en la memoria del servidor; tras reiniciarlo debes conectarla otra vez.
