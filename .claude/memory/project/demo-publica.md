# La demostracion es publica: se entra sin cuenta (0014)

**Decidido:** 2026-12-04, a pedido del usuario: compartio el enlace de la demo con una
comision y les pidio usuario y contrasena. "Dejemos eso liberado."

- La demo sigue siendo una escuela comun, con la misma RLS. **Nada se abre para `anon`
  sobre las tablas.** Quien visita entra con la SESION de una cuenta sintetica.
- `/demostracion` (publica) lista las vistas y cada boton entra. Las vistas son dato:
  `app.cuentas_demo`, que solo escribe el seed. Hoy: administrador master, gestion,
  secretaria, maestro de 3°, familia, comision de economia.
- `entrar_a_demo(slug, papel)` es la unica funcion que `anon` puede llamar y que entrega
  una credencial: le pone una clave NUEVA a la cuenta y la devuelve al servidor, que
  inicia la sesion. Sin clave guardada, sin variable de entorno, sin service_role. Cada
  entrada invalida la anterior, asi que si un visitante cambia la clave se arregla sola.
  (Mi razonamiento: una clave secreta no protegeria mas que el boton, que es publico.)
- **Una cuenta de demostracion no sale de su escuela**: trigger `membresias_cuenta_demo`.
  Sin el, aceptar la invitacion de una familia real con la sesion de la demo dejaria a esa
  familia a la vista de cualquiera. Tampoco puede crear una escuela.
- **Ninguna cuenta real pertenece a la demo.** Antes la duena era la cuenta del usuario;
  la administracion de una escuela ve los correos de sus miembros, y la demo ahora es
  publica. El usuario entra por los botones, como todos.
- El enlace `/demo` sin sesion va a `/login`, que reconoce el destino y manda a
  `/demostracion`. Con la sesion de otra cuenta, lo hace `cargarEscuela` en vez del 404.
- Dentro de la demo se muestra un aviso ("todo es inventado" + cambiar de vista). Sale de
  `app_metadata.demo` en el token: lo escribe `entrar_a_demo`, el usuario no puede.

**Limites conocidos:** lo que un visitante cambia lo ven los demas, hasta volver a correr
`supabase/seed/demo.sql`. La entrada no se audita (no hay persona a quien atribuirla).

**How to apply:** una vista nueva = una fila en `app.cuentas_demo` desde el seed, nunca
una constante en el codigo. Cuando produccion pase a un proyecto propio de la escuela,
ahi no se carga el seed y `/demostracion` dice sola que no hay demostracion.
Relacionado: [[aislamiento-rls]], [[rpc-en-public-no-en-app]], [[invitaciones-por-enlace]].
