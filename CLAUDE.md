# Programación Cajeros — notas para Claude

App web (PWA) de la programación mensual de turnos de los **cajeros**. Todo está en
`index.html` (HTML + CSS + JS, sin build). Los turnos oficiales de cada mes están en Firebase
(`turnos_cajeros`, un doc por mes) y solo los ven los registrados; lo compartido en vivo va por Firebase.
Ya no hay `<mes>-<año>.json` ni semillas con datos en el HTML: **nunca subir datos de empleados
al repo** (es público; el historial viejo todavía los tiene hasta pasarlo a privado).

## Regla de oro: hay una app gemela
Esta app tiene una gemela casi idéntica para los **jefes**: `Cuadraditos-VP/progjefes`.
**Casi todo cambio va en las dos.** Si la sesión no tiene el otro repo, agregalo con
`add_repo` y aplicá el mismo cambio. Las diferencias reales están más abajo.
**Y hay una tercera:** desde el 4/12/2026 **Máquinas** (`Cuadraditos-VP/maquinas`) es una copia de Jefes (otro Firebase,
colecciones `*_maquinas`, llaves del celular `maq…`, recuadros INSPECTORES/ASISTENTES). Lo que se cambie acá va también
allá; sus diferencias están en el `CLAUDE.md` de ese repo.

## Cómo trabaja el dueño (Guillermo, admin)
- Habla en español rioplatense y no es programador: respuestas cortas y claras, sin jerga.
- Pide cambios por chat; se implementan, se prueban y se publican.
- **Publicar** = commit en la rama de trabajo → PR → fusionar a `main`. Confirmar con
  Guillermo antes de fusionar (suele alcanzar con que responda "dale"). GitHub Pages sirve
  `main`; los celulares toman la versión nueva al abrir la app o con la recarga automática
  cada 20 minutos.
- **Cambios visuales dudosos**: mostrarle antes una captura (Playwright) y esperar su OK.
- **Cambios que necesitan reglas nuevas de Firebase**: NO fusionar hasta que él las pegue.
  Pedirle sus reglas actuales y devolvérselas completas con el bloque nuevo (prefiere no
  editarlas él). Después se puede verificar desde afuera con la API REST (usuario anónimo).

## Antes de publicar: correr las pruebas
**Según el cambio** (acordado con Guillermo, 23/12):
- **Texto, colores o adornos** (no toca cómo funciona nada): solo la **prueba corta**, `node pruebas/corta.js` (unos segundos: la app abre en
  celular y PC, sin errores, y deja capturas), más mirar que lo cambiado se vea bien.
- **Turnos, pedidos, publicar, claves, mensajes, o ante la duda**: la completa (unos 12 minutos):
```
node pruebas/correr.js
```
Abre varios "celulares" con un Firebase falso compartido (`pruebas/firebase-falso.js` +
`pruebas/backend.js`, que aplica las mismas reglas de escritura y de **lectura** que Firebase,
con un mes de gente inventada — nunca datos reales en las pruebas) y recorre: registro por legajo y
datos protegidos, Cambios (pedido con varias opciones, respuestas, acuerdo, avisos), fila propia publicada vs.
filas ajenas privadas, descarte del admin con aviso, celda del franco ofrecido y que no haya
errores de JavaScript. Si agregás algo importante, sumale una prueba (y copiala a la gemela).
`pruebas/` es igual en las dos apps: mantenelo igual.

## Conceptos de la app
- **Datos protegidos**: los turnos (nombres, legajos, licencias) están en Firebase y solo los leen
  los celulares registrados y el admin (lo mismo `pedidos_*` y `propios_*`). Quien no se registró
  ve un cartel y "¿Quién sos?". Registrado = su doc en `yo_cajeros` apunta a un legajo reservado a su
  uid en `legajos_cajeros`, o a una invitación usada por su uid (`inv-<código>`).
- **¿Quién sos?**: cada celular escribe su **legajo** una vez (`localStorage` `cajYo`); la app busca
  el nombre en `padron_cajeros/{legajo}` (Firebase deja leer de a un legajo, no la lista) y lo
  reserva en `legajos_cajeros` (un celular por legajo). Solo el admin lo puede cambiar (él ve la lista).
- **Pedir que le pasen el legajo**: si un celular pierde su registro (Android o iPhone borraron los datos de
  la página: es otra llave anónima de Firebase) y su legajo sigue reservado al celular viejo, en vez de quedar
  trabado manda un pedido (su doc de `yo_*` con `pide: legajo`, sin `id`: no queda registrado; `pedirPaso`) y
  espera mirando la reserva (`esperarPaso`). El admin lo ve arriba en Celulares (`pasosDocs`, `renderPasos`):
  "Pasar a este celular" borra la reserva y el registro viejo, y el celular nuevo se reserva solo (`pasarLegajo`);
  "No" borra el pedido. Al pasarlo se borra también el pedido (si no, reaparecía) y el admin lo ve en gris
  "Ya se lo pasaste" (`localStorage` `<PROP_PREF>Pasados`) hasta que ese celular abre la app y se registra. Además la app le pide al navegador que no borre sus datos (`navigator.storage.persist`).
- **Clave personal** (a pedido de Guillermo): cada usuario con legajo elige una clave de **4 números** y con legajo + clave
  entra en todos los aparatos que quiera, a la vez. Por dentro es una cuenta de Firebase Auth (correo/contraseña, correo inventado
  `l<legajo>[-v]@cajeros.example.com`, contraseña `vp<clave>-<legajo>`) que se le pega a la llave anónima con `linkWithCredential`:
  el uid no cambia, así que las reglas y el registro siguen iguales (`esCelular`, `esCuentaClave`, `tengoClave`).
  Los registrados la eligen una sola vez, obligatoria, al abrir (`revisarClave` → `abrirClave`/`guardarClave`, cuadro `claveOverlay`
  sin Cancelar). `cuentas_cajeros/{legajo} = {uid, v}` dice que ese legajo tiene clave. En otro aparato, "¿Quién sos?" con un legajo que
  tiene clave pide la clave (`cuentaDeLegajo`, `entrarConClave`, `signInWithEmailAndPassword`); "Me olvidé la clave" manda el pedido de
  pasar el legajo de siempre. Si el admin libera o pasa el legajo, los aparatos con la cuenta vieja salen (`signOut`) y el nuevo elige
  otra clave (cuenta nueva con `v` + 1). Si Firebase no tiene activado correo/contraseña, no la pide (`claveSaltear`).
  En Celulares, 🔑 = tiene clave (`clave` en su `yo_*`) y arriba "🔑 N de M ya tienen clave" (`celularesClave`, sin invitados). Cada persona = una línea (mismo uid en todos sus aparatos).
  Reglas y paso en la consola: `REGLAS-FIREBASE-CLAVE.md`. Pruebas: `__CUENTAS` en el Firebase falso.
- **iPhone**: Safari y la app instalada en el inicio no comparten nada (para Firebase son dos
  celulares). En Safari de iPhone "¿Quién sos?" explica que primero instalen la app (o "Prefiero
  usarla solo en Safari"); un link de invitación abierto en Safari no se gasta y muestra el código,
  que se escribe en la app con "Tengo un código de invitación". En Celulares, "(app)" = instalada.
  No usar `alert`/`confirm` después de esperar a Firebase (en iPhone a veces no aparecen).
  **Pasar de Safari a la app** (sin el admin): en Safari registrado, Cambios → "📲 Pasar a la app" (`abrirPase`) saca un
  código de 6 cifras que vale 10 min (`pases_cajeros`); en la app se escribe con "Tengo un código de invitación" (`usarPase`):
  toma la reserva del legajo con `pase`, borra el `yo_*` de Safari y Safari se libera solo (`vigilarPase`/`paseHecho`).
  Reglas: `REGLAS-FIREBASE-PASES.md`.
- **Legajos sin programación** (a pedido de Guillermo, para los de la División): en Celulares, "＋ Agregar legajo (sin programación)"
  (`btnAgregarLeg`, `extrasList`, `startExtras`/`renderExtras`) agrega legajo + nombre a `padron_*` con `extra: true`. Entran con legajo y
  clave como cualquiera (desde cualquier aparato o usuario de Windows), sin fila en la grilla, y el admin los hace División con 👑.
  En Cambios no les aparece "¿Quién sos?" (antes sí, porque no los encontraba en la grilla; 15/12).
  "Quitar" borra el doc del padrón (si está en la programación, solo le saca `extra`). No necesita reglas nuevas.
  La lista muestra arriba solo los que **todavía no entraron**; los que ya entraron van escondidos detrás de "Ya entraron: N · ver"
  (`extrasVerEntraron`, a pedido de Guillermo: le parecían pendientes y los quitaba). Ojo: si se quita uno que ya entró, sus aparatos
  siguen andando pero desde uno nuevo "¿Quién sos?" dice que el legajo no existe (caso Guille D): hay que volver a agregarlo.
- **Externos**: entran con un link de invitación del admin (Celulares → Invitar, colección
  `invitados_cajeros`). No reservan legajo, no tienen fila propia (no publican ni piden cambios).
  El código de la invitación es de 3 cifras (`codigoInvitacionLibre`, no repite uno existente; a pedido de Guillermo;
  en cajeros, las de Control VP siguen con el código largo).
  `EXTERNOS` en `index.html` quedó vacío (Valeria pasó a invitación).
  **Ven solo lo oficial** (a pedido de Guillermo, 31/12, por Caja Central; `soloOficial`, dentro de `veCambiosAjenos`): la inicial más lo avalado por la
  División o el admin, esto último en verde. No ven lo que cada uno cargó en su fila, ni los acordados sin avalar, ni los pedidos (en Cambios se lo
  explica). El invitado que es de la División sigue igual, con su vista D. Es lo que muestra la app: las reglas de Firebase no cambiaron. Prueba: `node pruebas/invitado.js`.
- **Fila propia vs. ajena**: cada uno cambia solo **su propia fila** (desde el 17/12; el admin y la División, cualquiera). Solo
  lo de **su propia fila** se publica para todos (colección `propios_cajeros`, doc
  `<mes>_<legajo>`, días como `d0`, `d1`…). (Antes del 17/12 lo de filas ajenas quedaba solo en ese celular.)
  Lo publicado por el usuario manda sobre lo oficial; el admin puede descartarlo y al usuario
  le llega un aviso.
  El admin y la División no tienen botón Descartar ni cartel al tocar (a pedido de Guillermo, 4/12): cambian a mano y con ⬆ Publicar lo suyo
  reemplaza lo del dueño (`choquesConPropios` → `descartarPropio`, le llega el aviso). Volverlo al turno oficial (elegirlo o Restaurar)
  también cuenta como cambio si el dueño publicó otra cosa (`turnosAPublicar`, `restoreShift`) para la División. **Al admin no** (a pedido de
  Guillermo, 29/12; el cartel decía "3 turnos cambiados: F → F"): lo que queda igual a lo oficial no cuenta en ⬆ Publicar (`volverSinPublicar`)
  y al cerrar el cuadro vuelve a ver lo que publicó el dueño (`soltarVueltasSinPublicar`). Para sacar lo del dueño: Restaurar y el ⬆ Publicar
  del mismo cuadro del turno. Excepción: si es la mitad de un cambio entre dos, cuentan los dos.
- **Pedirle el cambio a un compañero** (a pedido de Guillermo, 17/12): un usuario común ya no cambia la fila de otro. Al tocar el turno
  de un compañero (`openShiftPicker` → `openDirigido`, si `filaAjenaBloqueada`) le pide ese turno y le da el suyo ("¿Pedirle a X su N del 20?
  Vos le das tu T" → `pedirDirigido`). Va a `pedidos_*` con id `<mes>_<legajo>_<día>_a<legajo del otro>`, como un pedido con
  `para = {id, name, tiene}` (`esDirigido`, `dirPendiente`). **Lo ve solo el otro**: no va al banco ni se cuenta; en la grilla el que pidió ve ★
  en el turno del otro (`dirSaliente`) y el otro ve en verde el del que pidió (`dirEntrante`, `dirClase` en `propClase`). Al otro le llega el aviso
  (tipo `q`, "Responder") y el cartel naranja fijo ("te pide un cambio", `dirParaMi`); el cuadro (`dirOverlay`, `abrirDirDoc`) tiene **Acepto**
  (`aceptarDirigido`: queda un acordado como los del banco, con `dirigido: true`, Nº, Acordados, ticket y vista D; `guardarAcuerdo` con
  `r.dirigido` revisa que siga en pie) y **No, gracias** (`noDirigido`: queda `no = {t}` y al que pidió le llega "no aceptó"; puede pedir de nuevo).
  **Se le abre directo** (a pedido de Guillermo, 18/12): al que le piden, al abrir la app se le abre directo el cuadro "Te pide tu… / Te da su…"
  (en `revisarAvisosVentana`, si hay un aviso `q` nuevo y no hay otra ventana abierta), sin pasar por Novedades con "Responder". Si hay varios,
  de a uno (al cerrar uno, `closeDir` vuelve a revisar). Si lo cierra sin responder no se le vuelve a abrir solo: le queda el cartel naranja.
  Al que pidió le llega "X aceptó tu pedido". Puede tener a la vez un pedido en el banco y pedidos a compañeros el mismo día: el primero que se
  cierra gana y los otros se caen solos (`acuerdoTapaPedido`; `pedidoColgado` mira también el lado del otro con `ladoColgado`, y lo borra el
  celular de cualquiera de los dos o el admin). Al otro que se le cayó le llega "Ya no está el pedido de X" (`dirAvisosIdos`, `localStorage`
  `<PROP_PREF>DirVistos:<legajo>`). No deja pedir: día pasado o gris, licencia (o lo que no se cambia), mismo turno, acordado sin avalar ese
  día, o si el otro no tiene la app (su legajo no está reservado en `legajos_*`). Si el que pide cambia a mano su turno de ese día, sus pedidos
  a compañeros se quitan (`quitarDirigidosDe`). Lo que cada uno tenía cargado de antes en filas ajenas se suelta al saber que no es de la
  División (`soltarEditsAjenos`, desde `startDivision`). Invitados y legajos sin programación (no División) no cambian nada.
  No necesita reglas nuevas (`pedidos_*` ya lo escriben los registrados).
  **Pedirle un franco** (a pedido de Guillermo, 30/12): si el turno del compañero es F, hay que darle a cambio al menos un franco propio (obligatorio, como en el
  banco: antes el otro perdía el franco). En el cuadro se marcan uno o varios de los que le sirven a él (días de ese mes en que trabaja, sin pasar y sin cambio por avalar;
  `francosParaDar`); si no hay ninguno, no se puede pedir. El pedido lleva `francos`; el otro elige uno (`abrirDirFranco`, `dirFrancosSirven`) y queda un solo acordado
  `tipo: "franco"` con `dia2` y `cubre`, igual que los del banco. Los pedidos de F de antes (sin `francos`) se aceptan como antes. Prueba: `node pruebas/franco.js`.
  **El admin los ve mientras esperan respuesta** (a pedido de Guillermo, 18/12): en la vista A y en la D (no en CJ), los dos turnos de un pedido
  a un compañero sin responder llevan borde violeta punteado, sin flechitas (`dirAdmEn` → clase `dir-adm` en `propClase`). Al tocarlo, "Ana le pide a Bruno:
  Le pide su TE / Le da su E · Esperando que Bruno responda", con Cerrar y ✎ Cambiar a mano (`verDirAdm`, reusa `dirOverlay`). Solo el admin (ni la División).
  Si hay varios pedidos en ese casillero, el cuadro los muestra todos, uno debajo del otro ("2 pedidos entre compañeros", el más viejo primero;
  a pedido de Guillermo, 21/12; antes mostraba solo el primero y decía "Hay 2 pedidos en este casillero").
  **Lista de pedidos entre compañeros** (a pedido de Guillermo, 21/12): ☰ del admin → "⇄ Pedidos entre compañeros (N)" (`btnDirList`, `dirListOverlay`,
  `dirListItems`, `renderDirList`): todos los del mes, el más reciente arriba, con Esperando / Aceptó · Nº / No aceptó / Ya no vale y las horas.
  Para eso los que dijeron que no ya no se borran (`pedidoColgado` devuelve false si tiene `no`), al volver a pedir lo mismo el "no" de antes
  queda en `antes` (hasta 10) y el acordado guarda `pidio` (hora del pedido) y `antes`. No necesita reglas nuevas.
  Cada renglón tiene un 🗑 (a pedido de Guillermo, 21/12) que solo lo saca de la lista: anota `dlOc: 1` en el doc (o `oc: 1` en ese "no" de `antes`); el pedido no cambia.
  **Cartel de la novedad** (solo cajeros, a pedido de Guillermo, 17/12): al abrir la app, a los cajeros comunes con fila (no admin, no División,
  no invitados) les sale una vez "Novedad: cambios con un compañero" con el ejemplo "Te pido tu TE / Te doy mi E" y **Entendido**
  (`novedadDirigido`, `novDirOverlay`, `localStorage` `<PROP_PREF>NovedadDirigido`; se llama desde `startDivision` cuando ya se sabe que no es División).
  Ocupa toda la pantalla y dice que el banco sigue como siempre. El admin la ve cuando quiere en ☰ → "👁 Ver la última novedad" (`btnVerNovedad`, `ULTIMA_NOVEDAD`).
  **Ese botón queda para las próximas novedades** (a pedido de Guillermo): cada cartel de novedad nuevo para los cajeros se conecta ahí cambiando `ULTIMA_NOVEDAD`.
- **Cambios** (pedidos de cambio de turno, `pedidos_cajeros`): quien pide da su turno de ese
  día y marca lo que **acepta** (`acepta`: uno o varios turnos, `"*"` = cualquiera, o `F`
  ofreciendo sus francos en `francos`). Otros responden "Me sirve"; quien pidió confirma y
  queda un acuerdo (`estado: "acordado"`). Cada celular publica solo su propia fila del acuerdo, pero todos
  ven las dos filas apenas se confirma (`aplicarAcuerdosATodos`, dentro de `aplicarPropios`; si después se publicó otra cosa
  en lo oficial, manda lo oficial; lo que el dueño publicó antes del acuerdo no lo tapa).
  Si después del acuerdo el dueño vuelve a su turno de antes (igual a lo oficial, o con Restaurar), igual se publica
  en su `propios_*` para tapar el acuerdo (`acuerdoCeldasDe` en `syncPropios`; caso Nemaric/Paz).
  `syncPropios` espera a tener los pedidos (`pedListo`). Si publicar (propios o CJ) falla, no lo da por hecho (vuelve a ámbar)
  y reintenta a los 30 s (`REINTENTO_MS`); al volver a la app o a internet manda lo pendiente (`reenviarPendientes`).
  Las pruebas pueden demorar una colección (`localStorage` `__demora`) o hacer fallar escrituras (`__fallar`).
  **Pedido quitado y conexión dormida** (caso Paz): en el iPhone la conexión en vivo con Firebase a veces se duerme y no avisa
  que un pedido se quitó. Al volver a la app (tras >5 s afuera), al volver internet o al abrir Cambios se reconecta
  (`refrescarConexion`: disableNetwork/enableNetwork). Al abrir un pedido se lo pide al servidor (`verificarPedido`); "Me sirve" y
  confirmar van con transacción que revisa que el pedido siga en pie y el otro siga interesado (`guardarAcuerdo`); si no,
  se saca del celular y avisa con un cartelito (`pedidoYaNoEsta`).
  Se ven en el **banco de cambios**: el botón Cambios abre un cuadro (fondo oscuro) con el
  almanaque del mes; cada día muestra cuántas propuestas hay, tu turno, borde verde si alguna te
  sirve y ★ si tenés pedido. Al tocar el día se listan sus propuestas ("Da N · busca/acepta …";
  el día del franco ofrecido dice "busca F el N"); cada una abre el cuadro del pedido
  (`openPedido`), y "＋ Pedir cambio el N" carga uno propio.
  **Franco ofrecido: qué trabaja ese día** (a pedido de Guillermo, 8/12): el pedido no guarda qué turno acepta hacer el día del franco que da;
  el cuadro del pedido lo dice: "Ese día acepta trabajar cualquier turno" (y "esos días acepta/aceptás cualquier turno"). Vale también para los pedidos viejos.
  **Franco ofrecido que ya pasó** (a pedido de Guillermo, 11/12): ese día ya no se ofrece (ni en el banco ni en la grilla; `francosVigentes`, `pedidoDe`
  devuelve una copia sin los pasados). Si el pedido solo buscaba franco y ya pasaron todos los que ofrecía, desaparece entero (`pedidoVencido`).
  **Turnos que se ofrecen al pedir** (a pedido de Guillermo, 13/12): en "Acepto a cambio" van solo los turnos que alguien tiene programados ese día
  (`delDia` en `openPedido`; lo mismo en Autorizar con "Cualquiera" y en Cambio de palabra, `turnosDelDia`), F siempre, y al final **14F** (se guarda como C/A, `PED_14F`; titila 2 veces al abrir el cuadro, `ped-titila`; "Cualquiera" no lo
  incluye, `aceptaTurno`). Un pedido que busca **solo 14F**: en la vista D lleva la rayita naranja más gruesa (`prop-14f`) que titila 2 veces cada vez que se abre la app (`titila14F`);
  a los usuarios comunes no les aparece (ni en la grilla ni en el banco; `propuestaEn`), salvo al que lo pidió.
  **Coincidencias al pedir** (a pedido de Guillermo, 28/12): si al marcar en "Acepto a cambio" un turno ya hay quien da ese turno ese día y acepta el tuyo, no se carga
  el pedido: sale "¡Ya hay alguien que busca lo tuyo!" con todos los que coinciden (el que pidió primero, arriba), cada uno con **Me sirve**, y Cancelar (`coincidenCon`,
  `abrirCoincide`, `coincideOverlay`). **No hay "cargar igual"** (Guillermo: o agarra ese o cancela). Los que ya respondió no cuentan: si el otro no confirma, puede cargar el suyo.
  Si dos pedidos ya cargados coinciden y ninguno respondió, les avisa a los dos en Novedades (tipo `co`, "Ver su pedido", en `calcAvisos`). Los avisos push no lo mandan. No necesita reglas nuevas.
  **Propuestas en la grilla** (vista A y D, `propClase`/`propuestaEn`): en la celda del que ofrece (o del franco ofrecido)
  va una rayita abajo: **verde + borde verde** = te sirve (`prop-sirve`), **gris** = no te sirve (`prop`), **★** = tu propio pedido
  (`prop-mio`). Hoy y lo pasado, nada. Tocar la celda de otro abre el pedido (con "✎ Cambiar a mano"). El admin y la División
  (en D, reemplaza a la esquinita celeste de antes) ven todas en gris.
  **Pedido y cambio a mano** (a pedido de Guillermo): si el dueño cambia a mano su propio turno de un día en el que tiene un
  pedido sin cerrar (elegir otro turno, borrar o Restaurar en el cuadro del turno), el pedido se quita solo y le sale un cartelito
  (`quitarPedidoAlCambiar`). Los acordados, autorizados y rechazados no se tocan.
  **Pedido colgado** (caso Sattler, cambió con una versión vieja): si el dueño publicó en su fila un turno de ese día distinto de lo que
  ofrecía y **después** de pedir (`propios_*.t` > `t` del pedido), el pedido cuenta como vencido para todos (`pedidoColgado`, dentro de
  `pedidoVencido`) y el celular del dueño o el admin lo borra de Firebase (`limpiarColgados`, desde `rebuildPedidos`).
  **Pedido tapado por otro cambio** (caso Sanchez Toti/Aguiar, 4/12): si el dueño tenía un pedido de un día y **después** cerró otro
  cambio ese mismo día (respondió "Me sirve" al pedido de otro y se confirmó, o uno de palabra/autorizado), su pedido también cuenta
  como colgado y se borra (`acuerdoTapaPedido`, dentro de `pedidoColgado`).
  **Pedido viejo tras un cambio en lo oficial** (caso Rivero, 8/12): si la División o el admin le cambiaron en lo oficial el turno de ese día
  **después** de que pidió (`publicadoPor`/`changedAt` > `t` del pedido) y ya no tiene lo que ofrecía, también cuenta como colgado (`oficialCambioDespues`).
  Ese lo borra solo el celular del dueño (no el admin), que antes se anota el aviso "Se quitó tu pedido del N (dabas X): cambiaron tu turno
  en la programación oficial y ahora tenés Y" (`anotarPedidoQuitado`, `localStorage` `<PROP_PREF>PedQuitados:<legajo>`, en `calcAvisos`).
  En el cuadro del pedido, la División y el admin ven "Turno inicial: X · en lo oficial: Y. Lo cambió Fulano (fecha)" (`ped-origen`).
  Los cambios vencen el mismo día: hoy y los días pasados quedan grises en el banco (`diaPasado`),
  y los pedidos sin acordar de hoy desaparecen (`pedidoVencido`). El banco arranca en mañana.
  Excepción: la División y el admin sí pueden tocar hoy en el banco (para un cambio de palabra).
  "Acordados" y "Celulares" (admin) y "¿Quién sos?" están arriba de ese cuadro.
  El banco tiene el borde de arriba siempre en el mismo lugar (5vh) y crece para abajo (`#bancoOverlay`, a pedido de Guillermo, 3/12).
  En la PC, con el banco abierto (y nada encima), las flechitas del teclado mueven el día elegido: ← → un día, ↑ ↓ una semana,
  salteando los grises (a pedido de Guillermo, 8/12; keydown después del click de `#bancoCal`).
- **Escape** (en la PC) cierra la ventana de más arriba haciendo clic en su × (`button[id^=close]` o `.close-btn` visible; a pedido de
  Guillermo, 3/12). Las que no tienen × (elegir la clave, quién usa la PC) no se cierran.
  Con una charla abierta (☰ → ✉ Mensajes), Escape vuelve a "Todas las charlas" (`.msg-volver`) y recién otro Escape cierra (a pedido de Guillermo, 10/12).
  Los botones ✉ y compartir del almanaque también son `.close-btn` (por el estilo) pero no cuentan (`:not(.share-btn)`; antes Escape abría los mensajes, 7/12).
- **Un cartel por vez** (a pedido de Guillermo, 22/12; un compañero nuevo los vio todos seguidos): cada vez que se abre la app sale como mucho uno
  de: elegir la clave, la novedad de cambios con un compañero, "Avisos en el celular" y el recordatorio del logo (`window.__cartelYa`). Los otros salen las próximas veces.
- **Fiestas 2026** (solo cajeros, a pedido de Guillermo, 23/12): bloque aparte al final de `index.html` (antes de la firma del autor), con hora de Argentina fija.
  Adorno solo en los celulares (≤760px o táctil) hasta el 2/1/2027 a las 11:00: guirnalda debajo de los botones (`#guirnalda`) y gorrito en el chalequito (`.gorrito`), clase `fiestas` en el body; las luces titilan 5 veces al abrir. **A la División no le aparece nada** (`esDiv`, `divSabida`). El saludo lleva el nombre de pila solo si está cargado ("APELLIDO, NOMBRE"); si no, "¡Feliz Navidad!".
  Saludo de Navidad (`navidadOverlay`, `verNavidad`) desde el 23/12 (Guillermo lo adelantó; iba a ser el 24 a las 10:00) al 25/12 a las 23:59, a los cajeros y al admin (también en la PC), una vez por aparato (`localStorage` `<PROP_PREF>Navidad2026`; hasta que lo cierran con el botón o tocando en cualquier parte):
  arbolito de turnos y "Cambio Nº 25: Nochebuena → Navidad" (sin "Avalado por Papá Noel": lo sacó Guillermo). Cuenta como el cartel de esa apertura. El admin lo ve antes en ☰ → "👁 Ver la última novedad".
  Después del 2/1 no hace nada y se puede borrar el bloque (y volver a apuntar `ULTIMA_NOVEDAD`).
- **Saludo de Feliz 2027** (solo cajeros, a pedido de Guillermo, 25/12): bloque aparte después del de Fiestas (`anioOverlay`, `verAnio`): dibujo al atardecer de la vuelta al mundo
  del parque, el edificio azul del casino (sin nombre ni pantalla, a pedido de Guillermo, 26/12), el río con un catamarán que entra navegando y fuegos artificiales, y "Cambio Nº 2027: Año viejo → Año nuevo". Del 30/12 a las 21:00 (Guillermo lo adelantó el 30/12; iba a ser el 31 a las 10:00) al 1/1 a las 23:59, a los mismos que el de Navidad (a la División no), una vez por aparato
  (`<PROP_PREF>Anio2027`). Tiene prioridad sobre el anuncio de enero (ese sale la próxima vez que abren). El admin lo ve antes en ☰ → "👁 Ver el saludo de Feliz 2027".
  Usa `fiestasEsDiv` del bloque de Fiestas: después del 2/1 se borran juntos.
- **Anuncio de enero 2027** (solo cajeros, a pedido de Guillermo, 25/12): bloque aparte al final de `index.html` (`eneroOverlay`, `verEnero`), que empieza con una película del Delta de Tigre a pantalla completa
  (a pedido de Guillermo, 26/12; 14 s: la lancha navega 6 s, despacio y entera a la vista, hasta que amarra; solo CSS, `enVideo`; no se puede saltar, ni con Escape, a pedido de Guillermo): llega la lancha colectiva, un marinero le entrega la programación a un cajero que la
  levanta y la lancha se va. Al terminar (`terminar`), la hoja vuela a su lugar, con los turnos de enero de cada uno (`ponerTurnos`; el admin ve unos de ejemplo), y recién ahí aparecen los textos y botones.
  En pantallas altas se ve más cerca y la cámara acompaña (`encuadre`, `--pan`). Con "reducir movimiento" va directo al anuncio.
  Sale solo cuando enero está subido con ↑ JSON (`MES_DATA["2027-01"]`), a los cajeros que figuran en ese mes (no al admin, la División ni invitados), una vez por aparato
  (`localStorage` `<PROP_PREF>Enero2027`) y hasta el 15/1. Invita a pedir cambios en el banco o a un compañero; botones "Ver mis turnos de enero" (abre su almanaque) e "Ir al banco de cambios".
  Cuenta como el cartel de esa apertura. El admin lo ve antes en ☰ → "👁 Ver la última novedad". Después del 15/1 se puede borrar el bloque.
  **Sale apenas se abre la app** (a pedido de Guillermo, 27/12; con mala señal salía recién cuando ya estaban tocando enero): para saber si es de la División usa lo que recuerda
  el aparato (`fiestasEsDiv`, del bloque de Fiestas: no borrar ese bloque antes que este) en vez de esperar a Firebase. Volver a la app tras 30 min sin usarla cuenta como
  abrirla de nuevo para "un cartel por vez" (`__cartelYa = 0` en `revisarUso`). Del 30/12 a las 21:00 al 1/1 le deja el lugar a Feliz 2027 (`anioToca`).
- **Cartel "Pedíselo directo"** (solo cajeros, a pedido de Guillermo, 28/12): bloque aparte al final de `index.html` (`directoOverlay`, `verDirecto`), con una imagen fija
  de cómo pedirle el cambio a un compañero, igual a la app: la grilla y el cuadro "Te pido tu / Te doy mi" (Guillermo no quiso la animación: no se parecía a la app).
  En la grilla va **el nombre de cada uno con sus turnos de verdad** de los próximos días (`misDias`); "OTRO CAJERO" y "TU COMPAÑERO" son inventados. Si el aparato no tiene
  sus turnos, dice "VOS" con turnos inventados y EJEMPLO en naranja. **Sale en el momento de abrir la app** (el de enero a muchos les salió recién al tocar enero): decide solo con lo que recuerda el aparato
  (`fiestasEsDiv`, del bloque de Fiestas: no borrarlo antes que este), sin esperar a Firebase ni a ningún mes. Si la persona ya tocó algo (`window.__tocoApp`) o fue una recarga
  automática, no aparece en el medio: queda para la próxima vez que abra. Una vez por aparato (`<PROP_PREF>Directo2027`), del 7/1 a las 8:00 (fecha que eligió Guillermo) al 31/1; no a la División, al admin ni a invitados.
  Le dejan el lugar Feliz 2027 y el anuncio de enero si todavía no los vio (`anioToca`, `eneroToca`). El admin lo ve en ☰ → "👁 Ver la última novedad".
  **Todo cartel nuevo tiene que salir así, al instante de abrir.**
- **Avisos** ("Novedades de tus cambios"): interesados en tu pedido, confirmación, pedido
  cerrado con otro, admin lo pasó a lo oficial, admin descartó tu cambio.
  **La División cambió tu turno** (a pedido de Guillermo, 3/12): cuando la División publica a mano un turno de alguien
  (`publicadoPor` sin `a` ni `adm`), al dueño le llega "La División cambió tu turno del N: ahora tenés X" (en `calcAvisos`,
  solo lo publicado desde el 3/12/2026: `AVISO_DIV_MANO_DESDE`). Un aviso por celda (el último).
  **Recordatorio de cambio sin avalar** (a pedido de Guillermo, 18/12): a los dos de un acordado que la División todavía no avaló les llega,
  48 h y otra vez 24 h antes del día del cambio, "⏰ Tu cambio Nº N del X con Y todavía no está avalado por la División. Comunicate a la brevedad."
  (`faltaAvalar`, avisos `s48:`/`s24:` en `calcAvisos`; los avisos se revisan cada 10 min para que aparezca aunque no cambie nada en Firebase).
  Si alguien respondió "Me sirve" a tu pedido y falta confirmar, queda un cartel naranja fijo abajo (`avisoFijo`,
  `actualizarAvisoFijo`) que abre el pedido (`abrirMiPedido`); en Android vibra. Notificaciones push: **ahora sí** (a pedido de Guillermo, 18/12; antes no las quería), ver "Avisos en el celular".
- **Avisos en el celular (notificaciones push)** (a pedido de Guillermo, 18/12; cajeros y jefes (jefes desde el 18/12, proyecto programacionjefes); **máquinas no**): suenan aunque la app esté
  cerrada cuando un compañero te pide un cambio, te aceptan el pedido (o alguien responde "Me sirve" al tuyo, o te confirman el cambio)
  y cuando falta avalar un cambio (48 y 24 h antes). La persona los activa con un toque: cartel "Avisos en el celular" una vez al abrir
  (`revisarPush`, `pushOverlay`, `localStorage` `cajPropNovedadPush`; el cartel no menciona el aviso del aval de la División, a pedido de Guillermo, pero se manda igual) o Cambios → "🔔 Activar avisos" (`btnPush`, `activarPush`). El celular guarda su token de
  Firebase Cloud Messaging en `push_cajeros/{uid}_{n}` con su legajo (`pushRegistrar`, se renueva cada semana; el SDK de messaging se carga
  solo al usarlo). Sin `PUSH_VAPID` (la clave web de Cloud Messaging) no aparece nada. iPhone: solo con la app instalada (iOS 16.4+).
  El aviso lo muestra `sw.js` (`push`, `notificationclick` abre la app). Los manda `functions/` (Cloud Functions, plan Blaze, proyecto programacioncajeros-a7420):
  `avisosPedidos` (al cambiar un `pedidos_*`; textos en `functions/avisos.js`, se prueban con `node functions/probar.js`) y `recordatorioAvalar`
  (cada hora; marca lo mandado en `push_enviados_*`). Antes de mandar mira que el `yo_*` de ese uid siga siendo de ese legajo (si no, borra el token).
  Se sube con `bash functions/subir.sh` en Cloud Shell (pone la región de la base en `functions/region.json`). Reglas: `REGLAS-FIREBASE-AVISOS.md`.
  **También suena al avalar, rechazar o anular** (a pedido de Guillermo, 31/12): a los dos (o a uno, si se autorizó sin contraparte), con el turno en que queda o el motivo,
  sin decir quién fue (punto 4 de `alCambiar`). Los cambios de palabra, al cargarlos, no.
  **Y lo cambiado a mano o con doble clic** por el admin o la División (a pedido de Guillermo, 31/12): `avisosTurnos` mira `publicadoPor` del doc oficial del mes (`alPublicar`); un aviso por persona
  con todos sus días ("Ahora el vie 4/12 tenés F, el sáb 5/12 tenés E"; si se había adelantado, "Tu cambio fue confirmado"). Días pasados y meses recién subidos, no.
  Por única vez, `avisarAvalados` (en `functions/index.js`, corre con el recordatorio de cada hora) avisa lo avalado desde 6 h antes del 31/12 a las 0:35 (`AVALADOS_DESDE`);
  la marca `<pedido>_av` en `push_enviados_*` evita avisar dos veces el mismo aval. Después del 4/1 se puede borrar.
  Si se cambia un texto de Novedades de esos avisos, cambiarlo también en `functions/avisos.js` y volver a subir.
  **Numerito en el ícono de la app** (a pedido de Guillermo, 19/12): las novedades sin ver (el globito rojo de Cambios) van al ícono con
  `navigator.setAppBadge` (en iPhone, número con la app instalada y avisos permitidos; en Android, según el celular, un puntito). La app lo pone
  al cambiar `data-n` de `#btnPedidos` y lo guarda en IndexedDB (`avisoNum-<app>`); `sw.js` le suma 1 por cada aviso que llega con la app cerrada (`sumarNumero`).
  También suma los mensajes sin leer de las charlas (`data-ni` de `#btnChats`, sin los del administrador, que ya van en las novedades).
  **Avisos de mensajes** (a pedido de Guillermo, 19/12): `avisosChats` (charla nueva: al compañero; a la División, a todos los de la División con
  legajo que no estén en etapa 1) y `avisosMensajes` (el administrador te escribió o te contestó). Muestran el texto cortado a 120 letras
  (`alChat`, `alMensaje` en `functions/avisos.js`). Los mensajes al administrador no le avisan (no tiene avisos).
- **CJ** (vista del admin): los cambios que manda cada celular (colección `cj_cajeros`),
  incluidos los de filas ajenas. También suma lo publicado en `propios_*` (aunque ese celular no haya
  mandado nada). Un celular no manda a CJ hasta tener los turnos del mes (si no, lo borraría).
  Al tocar una celda marcada en CJ se abre un cuadro con **de dónde vino** cada dato (qué celular lo
  mandó, según `yo_*`, o si lo publicó el dueño en su fila) y cuándo (`abrirInfoCj`).
  El mismo cambio (turno y hora iguales) mandado por varios registros viejos del celular sale una sola vez, y si es lo que publicó el dueño, solo
  "lo publicó en su fila" (a pedido de Guillermo, 24/12; `fuentesCj`; no borra nada de Firebase).
  Desde ese cuadro, **Pasar a lo oficial** publica solo esa celda (`pasarCjAOficial`).
  En CJ se distinguen (`CJ_MARKS` = "propio"/"ajeno"): esquinita azul = lo cambió el dueño en su fila (ya lo ven
  todos); borde violeta + esquinita violeta = lo cambió otro celular en una fila ajena (solo en ese celular).
- Al abrir, la app muestra el inicio de la grilla principal (ni el grupo propio ni el almanaque:
  `ABRIR_ALMANAQUE_AL_INICIO = false`).
  Tras la recarga automática de 20 min vuelve a donde estaba (`recargaAutomatica` / `volverAPosicion`).
  Si no (al abrir), la grilla se corre para dejar **hoy en el medio** y esa columna titila dos veces (`centrarHoyEnGrilla`, `hoy-col`).
  También al volver a la app tras 30 min sin usarla, si no hay ninguna ventana abierta (`centrarAlVolver`, desde `revisarUso`).
  En el almanaque individual, hoy tiene borde verde y titila dos veces solo al abrirlo (`hoy-cal`, `hoy-titila`).
  **Bloques en el almanaque** (a pedido de Guillermo, 7/12): LIC, LAO y los demás `BLOCK_CODES`, y los días grises (24, 25, 31),
  van en bloque como en la grilla: los días seguidos de la misma semana se unen y el nombre va solo en el primero de cada renglón;
  el día gris no tiene turno ni se toca (`calBloques`, clases `cb-izq`/`cb-der`/`cal-cerrado`; también en la imagen de compartir).
  Los días del 26 en adelante ya **no** van punteados (era la marca `ot-next` del período de horas extra; se sacó a pedido de Guillermo, 7/12).
- **Mensaje al administrador** (a pedido de Guillermo, 3/12): en el almanaque propio, el ✉ a la izquierda de compartir (`btnMsgCal`)
  abre `mensajeOverlay` (`abrirMensajes`): su charla con el admin y un cuadro para escribir (`enviarMensaje`). Va a `mensajes_cajeros`
  (doc `<legajo>_<hora>`: `id`, `name`, `uid`, `txt`, `t`, `mes`); cada uno lee solo los de su legajo (`where("id", "==", …)`, `startMensajes`).
  Al admin le llega cada mensaje sin contestar en sus novedades ("Contestar") y los ve todos en ☰ → ✉ Mensajes (`btnMensajesAdm`);
  contesta (`resp = {txt, t}`, `contestarMensaje`) o borra. La respuesta le llega al empleado como aviso (tipo `m`).
  El admin también le escribe primero a alguien: en el almanaque de cualquiera ve el ✉, que abre la charla con esa persona
  (`abrirMensajes(para)`, `msgPara`, `enviarMensajeAdmin`; a pedido de Guillermo, en lugar de un "Mensaje nuevo" con buscador). En ☰ → ✉ Mensajes
  cada persona tiene **su charla** (como WhatsApp, a pedido de Guillermo, 10/12): una fila por persona, la más reciente arriba, con globito rojo de los sin contestar (`renderCharlasAdm`, `charlasAdm`); al tocarla se abre su charla para contestar o escribir, con "‹ Todas las charlas" para volver (`volverACharlas`); **Globitos como WhatsApp** (a pedido de Guillermo, 10/12; `globito`, clases `msg-globo`/`msg-suya`/`msg-mia`): en todas las charlas lo del otro va a la izquierda en gris y lo propio a la derecha en bordó clarito, sin contorno; cada mensaje y su respuesta son globitos aparte, por hora. El admin contesta con el cuadro de abajo: si hay mensajes sin contestar, la respuesta va en el último y los anteriores quedan contestados con `resp.mismo` (no se repite ni avisa dos veces; `contestarPendientes`); si no, sale como mensaje suyo (`de: "admin"`). "Contestar" en las novedades abre la charla de esa persona. Doc con `de: "admin"`, sin `uid`;
  al empleado le llega "El administrador te escribió", no cuenta como "sin contestar".
  Reglas: `REGLAS-FIREBASE-MENSAJES.md`. El Firebase falso de las pruebas ahora recibe el filtro de la consulta (`filtro` en `__fbCanRead`).
  **Visto, como WhatsApp** (a pedido de Guillermo, 20/12): en todas las charlas (admin, compañeros, División), lo que mandó uno lleva ✓ gris (enviado) o ✓✓ verde (lo vio; tocándolo dice cuándo, `ponerTildes`). El que recibe, con la charla a la vista,
  anota en el doc `visto` (en `mensajes_*`, `vistoResp` = vio la respuesta del admin; `marcarVisto`). El admin mirando los de la División no anota.
  Lo de antes del 20/12 que no se volvió a abrir queda con ✓. Reglas: `REGLAS-FIREBASE-MENSAJES.md` (sección Visto).
  **Al admin, lo ya leído no le marca nada** (a pedido de Guillermo, 20/12): un mensaje con `visto` no le avisa en Novedades, ni suma en el
  número de la charla ni en "✉ Mensajes (N sin leer)", ni va remarcado, aunque no lo haya contestado (`sinLeer`; contestar desde abajo sigue usando `sinResp`).
  **Charlas entre compañeros** (a pedido de Guillermo, 3/12): para el usuario, el ✉ ya no está en su propio almanaque sino en el de cada
  compañero y abre la charla con él (`abrirChat`, `renderChat`, `enviarChat`). Arriba, 💬 (`btnChats`, globito de no leídos) abre la lista
  (`chatsOverlay`, `renderChats`): "✉ Administrador" fija arriba (abre `abrirMensajes(null)`) y las charlas, la más reciente primero.
  Van a `chats_*` (`de`, `deName`, `para`, `paraName`, `uid`, `txt`, `t`, `mes`); las leen **solo los dos, ni el admin** (a pedido de Guillermo).
  Avisan solo con el globito y vibrando en Android, no en Novedades. Leído = `localStorage` `<PROP_PREF>ChatVisto:<legajo|admin>`.
  **El 💬 de arriba está escondido por ahora** (a pedido de Guillermo, 3/12: "después vemos"; `MOSTRAR_CHATS_ARRIBA = false`). Las charlas siguen desde el ✉ del almanaque de cada compañero.
  **En cajeros, el logo (chalequito) hace de 💬** (a pedido de Guillermo, 3/12; `LOGO_CHATS`, `#logoChats`): tocarlo abre la lista (Administrador + charlas) y lleva el puntito rojo de no leídos. Mantenerlo apretado 3 s sigue siendo la firma del autor (`dataset.largo` evita que abra). En jefes el logo (saco y corbata) hace lo mismo desde el 4/12, pero sin el globito de la novedad. Desde el 5/12 también le aparece a la División (antes no, a pedido de Guillermo del 3/12). La primera vez sale un globito oscuro debajo del logo con la novedad y "Entendido" (`novedadLogo`, `#logoNovedad`; una sola vez por celular: `localStorage` `<PROP_PREF>NovedadLogo`; espera a que no haya ventanas abiertas). El 8/12 (a pedido de Guillermo) se cambió por un recordatorio ("¡Recordá! Tocando el chalequito podés escribirle a un compañero, a la División o al administrador…"; a la División, otro texto) con llave nueva `NovedadLogo2`, así sale otra vez a todos. A la División en etapa 1 no le sale (le sale al pasar a la 2).
  **Mensajes a la División** (a pedido de Guillermo, 5/12): en la lista del logo, debajo de "✉ Administrador", está fija "✉ División"
  (no para los de la División). Va a `chats_*` con `para: "division"` y lo ven **todos los de la División desde la etapa 2, el admin no**
  (`DIV_CHAT`, `veoChatsDivision`, `syncChatsDiv`, `divChatDocs`). La División tiene el logo con su puntito y en la lista ve "📨 Nombre"
  por cada uno que le escribió (`divCharlas`, `noLeidosDiv`, leído = `ChatVisto:div:<legajo>`); contesta como "División"
  (`de: "division"`, `por`/`porName` = quién fue, no se muestra). Reglas: `esDivisionMensajes` en las reglas de `chats_*`.
  **El admin los ve, solo para mirar** (a pedido de Guillermo, 5/12): ☰ → "📨 Mensajes a la División" (`btnMensajesDivAdm`, `abrirChats(true)`,
  `chatsAdmDiv`, `adminVeChatsDiv`, `soloVer` en `abrirChat`): ve la lista y cada charla, con quién de la División contestó; sin cuadro para
  escribir, sin puntito ni vibración. Reglas: `allow read: if esAdmin()` con `para`/`de` == "division" (no ve las charlas entre compañeros).
- **Turno inicial en el cuadro del turno** (a pedido de Guillermo, 3/12): si el día tocado está cambiado respecto de la programación
  inicial, arriba dice "Turno inicial: X · ahora: Y" (`shiftIni`, compara `INITIAL_CODES` con `codesFor`).
  En la vista D, si la celda está en verde (publicada), abajo agrega "Avalado por …" (`avaladoPor`, de `publicadoPor`; a pedido de
  Guillermo, 4/12): "el administrador", o el nombre de quién de la División (lo ven la División y el admin: ya no hay PC compartida, cada uno es División con su legajo).
- **Historia del casillero en la vista D** (a pedido de Guillermo, 12/12): `publicadoPor` guarda solo la última publicación de cada
  casillero, así que el cuadro del turno en D mostraba solo el último aval. Ahora cada publicación suma un renglón en `histCeldas`
  del doc del mes (`histCeldas["legajo:día"] = [{c, d (el de antes), n, t, a?, adm?}]`, hasta 30; `sumarHistCelda`, en `publicarCeldas`
  y en lo que publica el admin con `histCeldasAdmin`; al volver a subir el mes se conserva). En D, el cuadro del turno muestra
  corta, una línea por cambio ("7/12, 17:41 MD VALE P"; a pedido de Guillermo, sin título, sin "Ahora" ni aclaraciones; `historiaCelda`; renglones alternados gris claro / gris oscuro, el inicial y el último con el color de su turno y los del medio ocultos: se despliegan con la flechita ▾ del renglón inicial, `hist-mas`): "Inicial X", cada cambio del banco (Nº, con quién, quién lo pasó a lo oficial o "falta
  avalar", rechazos con motivo, autorizados, de palabra) y cada publicación a mano, con fecha y "X → Y", y al final "Ahora". De lo
  publicado antes del 12/12 solo se sabe el último (lo aclara abajo). Desde el 14/12 cada renglón va en tres partes: fecha, turno (todos alineados uno debajo del otro, arriba si el renglón
  ocupa dos) y quién, a la derecha; en los cambios con un compañero (acordados, de palabra, doble clic) va entre paréntesis el turno en que
  quedó él (`otroC`). **Un solo cuadro en D** (a pedido de Guillermo, 14/12): un casillero con un acuerdo ya no abre Acordados sino el cuadro
  del turno (`abrirCeldaD` → `openShiftPicker`); debajo del renglón del acuerdo van sus botones (🖨 Ticket, Rechazar, Pasar a lo oficial;
  `ponerBotonesAcuerdo`, `.hist-acu`) y, si está sin avalar, no se ofrecen turnos ("primero rechazá el cambio acordado", `bloqueadoAcu`). Si las reglas todavía no dejan escribir `histCeldas`, la División
  publica igual sin la historia (`publicarCeldas` reintenta sin ella).
  **Intercambio con doble clic = "Cambió con X · lo avaló Y"** (a pedido de Guillermo, 12/12): el intercambio de dos filas filtradas
  recuerda con quién cambió cada casillero (`intercGuardar`, `localStorage` `<PROP_PREF>Interc:<mes>`; en la División también en el
  borrador, `con`/`conName` en `e[...]` vía `INTERC_PEND` en `borrTurno`). Vale mientras los dos casilleros sigan como quedaron
  (`intercDe`); cambiarlos a mano lo borra. Al publicar (⬆ Publicar de la División o del admin, o el del cuadro del turno) la entrada de
  `histCeldas` lleva `con`/`conName` y el 📜 Historial dice "Cambio entre A y B el N: …" (`lineasTurnos`, también en `textoTurnosAdmin`).
- **Menos carteles al avalar** (a pedido de Guillermo, 6/12): "Pasar a lo oficial" y "Autorizar" preguntan corto ("¿Pasar a lo oficial?" / "¿Autorizar a X?"
  con los turnos) y no muestran cartelito al terminar (el botón pasa a "En lo oficial ✓"). En Acordados, a la División no se le repite
  "Lo pasó a lo oficial la División" (al admin sí, con el nombre). El cartel amarillo "para todos, tocá ⬆ Publicar" del cuadro del turno
  a la División solo le sale en un casillero cambiado a mano sin publicar (ámbar; `alcanceDe(pi, di)`).
- **Ticket y ⬆ Publicar en el cuadro del turno** (a pedido de Guillermo, 6/12): cuando el admin o la División (etapa 2+) cambian un turno a mano,
  el cuadro no se cierra solo: arriba, en lugar del cartel, quedan **🖨 Ticket** (ticket individual, una sola persona: "Tenía: X · Ahora: Y",
  `imprimirTicketCelda`, `a.manual` en `ticketHtml`; la División desde la etapa 3) y **⬆ Publicar** (solo esa celda a lo oficial, con `publicarCeldas`;
  después el cuadro se cierra). `celdaParaPublicar`, `cerrarOSeguirShift`, `publicarCeldaDesdeCuadro`. Los empleados siguen como siempre.
- En el cuadro del turno de **su propia fila** ya no sale el cartel "Tu fila: este cambio lo ven todos" (a pedido de Guillermo, 4/12;
  `oculto` en `alcanceDe`). Tampoco el de "Fila de otro: este cambio lo ves solo vos" (4/12).
- **Pedido con interesados** (a pedido de Guillermo, 6/12): si el dueño abre su pedido y ya alguien respondió "Me sirve", el cuadro
  muestra solo los interesados con Confirmar y Quitar pedido, sin la grilla de lo que acepta (confundía: ya lo había elegido; `openPedido`).
- **Vista de un día en la PC** (a pedido de Guillermo, 6/12): al tocar un día (la vista con "Ver mes"), en pantallas anchas (≥760px) la lista
  se reparte en las columnas que hagan falta para verla entera sin bajar, hasta las que entren a lo ancho (`repartirDia`, clase `dia-cols`,
  columnas extra `.dia-extra`; se rehace al cambiar el tamaño de la ventana). En el celular sigue en una sola columna.
  **Programados por turno** (a pedido de Guillermo, 12/12): a la derecha de las columnas, un cuadrito "Programados" con cuántos hay
  en cada turno ese día (con su color), "Trabajan" = el total, y en gris los que no trabajan (`ponerResumenDia`, `#diaResumen`, clase
  `con-resumen`; lo pone `repartirDia`). Solo en la PC (≥760px). Con el filtro Tarde / Noche cuenta solo lo filtrado.
  **📜 Cambios del día** (solo cajeros por ahora, a pedido de Guillermo, 12/12): en esa vista, en la PC (≥760px) y solo para el admin y la
  División, un botón en la barra abre `cambiosDiaOverlay` con un renglón por cambio de ese día, en el orden en que pasaron (el primero arriba; antes del 15/12 iba el más reciente arriba): fecha · tipo (Nº del
  acordado, autorizado, de palabra, cambio con doble clic, a mano) · quién lo avaló, y debajo cada persona con "X → Y" (en dos columnas: los cambios quedan alineados uno encima del otro, a pedido de Guillermo, 13/12). Un cambio entre dos va
  en un solo renglón (`abrirCambiosDia`: pedidos + `histCeldas`, los intercambios se juntan por `con`; clase `ve-cambios-dia` en el body).
  Lo publicado sin `con` (antes del 12/12 o cargado a mano de a uno) también se junta si lo publicó la misma persona, con hasta 2 min de diferencia
  y con los turnos cruzados (X → Y y Y → X): sale como un solo "Cambio" (a pedido de Guillermo, 15/12).
  El turno de antes va en gris y el de ahora con su color (14/12). Con ese cuadro abierto, las flechitas ← → del teclado pasan al día anterior / siguiente y el cuadro se rehace (a pedido de Guillermo, 14/12).
  Desde el 15/12 (a pedido de Guillermo): sin fecha, hora ni tipo; quién lo publicó va a la derecha, alineado y a media altura del grupo
  ("falta avalar" en fucsia, "rechazado · X" en rojo; `cd-por`), y el cuadro mide lo justo. **Ctrl + H** (admin y División) lo abre con el día
  elegido o, si no hay, con hoy (el 1 si se mira otro mes), encima de la grilla del mes sin pasar a la vista de un día (`cdDia`; ← → cambian
  solo el cuadro); otro Ctrl + H lo cierra.
  **Avalar desde ahí** (a pedido de Guillermo, 22/12): al lado de "falta avalar" hay un botón **Avalar** (admin y División desde la etapa 2;
  `cd-avalar`), que hace lo mismo que "Pasar a lo oficial" de Acordados (`oficializarAcuerdo`); el cuadro sigue abierto y se actualiza.
  **Anular lo avalado** (a pedido de Guillermo, 31/12): en "📜 Cambios del día", al lado de quién lo avaló hay un botón **Anular** (admin y División desde la
  etapa 2; `cd-anular`, `sePuedeAnular`, `anularAvalado`) en los acordados pasados a lo oficial, los de palabra y los autorizados. Pide el motivo, lo oficial vuelve
  a lo de antes (`vueltasDeAnular`: la `d` de `histCeldas`; si no se sabe, lo que dio cada uno; suma un renglón con `a: 4`), se sacan los propios iguales y a los dos les
  llega "La División anuló tu cambio…, que estaba avalado" (si fue el admin, "Se anuló…"); al admin, quién fue. Queda `estado: "rechazado"` con
  `rechazo = {motivo, por, t, anulado: 1, era}` (`esAnulado`, `estadoAntesDeAnular`) y en Acordados "✗ Anulado". No deja si después se volvió a cambiar alguno de
  esos turnos o si alguno ya acordó otro cambio con ese turno (dice por qué). No necesita reglas nuevas.
  **También lo hecho a mano o con doble clic** (a pedido de Guillermo, 31/12), solo desde "Cambios del día": como no tiene pedido, al anularlo se crea uno ya
  anulado en `pedidos_*` (`pedidoDeMano`, id `mano_…`, `mano: 1`, `ts` = cuándo se publicó cada casillero; `manoAnulada` saca el renglón original).
  El mismo botón está en Acordados (`botonAnular`, `bt-anular`) y en el cuadro del turno de la vista D, debajo de su renglón (`ponerBotonesAcuerdo`).
  **Doble clic con un franco de por medio** (a pedido de Guillermo, 31/12): si uno trabaja y el otro tiene F, el que se queda con el franco le da uno de los suyos.
  En el cartel del cambio sale "¿Qué franco le da X a Y?" con los días en que X tiene F e Y trabaja (`francosInterc`; los pasados no, salvo que el cambio sea de un día
  pasado) y "Ninguno". Elegir un día lo cambia en el momento (`elegirFrancoInterc`), y ⬆ Publicar no sale sin elegir. Se publican los dos días juntos, el 🖨 Ticket lleva
  los dos, y otro doble clic para deshacer vuelve también el franco (`deshacerFrancoInterc`, si no se publicó ni se recargó). "Anular" reconoce los dos días por la misma
  hora de publicación y los turnos al revés, y anula los dos (`pedidoDeMano` con `tipo: "franco"`).
  **Tu cambio fue confirmado** (a pedido de Guillermo, 31/12): si el dueño se había adelantado y ya tenía cargado en su fila ese mismo turno, al publicarlo el admin o la
  División queda `ya: 1` en `publicadoPor` (`yaLoTenia`) y le llega "✅ Tu cambio del N fue confirmado: tenés X" en lugar de "Cambiaron tu turno".
  **Doble clic solo en la D** (a pedido de Guillermo, 31/12): en la A se ve lo que cada uno cargó en su fila y, si los dos se habían adelantado, el doble clic lo daba vuelta
  y descartaba lo de los dos (caso Ventriglia). En la A sale un cartelito que manda a la D.
  **Filtro Tarde / Noche** (solo cajeros, a pedido de Guillermo, 9/12): en esa vista, en la PC (≥760px), la barra de arriba tiene
  Tarde · Noche (`#diaFiltro`, `FILTRO_DIA`, `filtroDia`; desde el 13/12 el botón activo dice "Todos" y al tocarlo vuelve a todos): Tarde = MD, MS, T3, T, TE, IN (intermedia, desde enero 2027, sin horas extra); Noche = N, E, E1, X. Se mantiene al pasar de
  día con las flechitas. En el celular no aparece ni filtra. Jefes y máquinas tienen otros turnos: si lo piden, va con sus propias listas.
- **Compartir el almanaque** (a pedido de Guillermo, 13/12): solo el propio; el admin, el de cualquiera; la División, no (`btnShareCal`).
  **"Ver mes"** solo en el celular: en la PC (≥760px con mouse) no se ve y del día se sale con Escape.
- **Pedir cambio desde el cuadro del turno**: al tocar un turno propio (no pasado, no LIC) aparece arriba "⇄ Pedir cambio el N"
  (o "Ver mi pedido…"), que abre `openPedido` de ese día (`shiftPedir`).
  Ese cuadro, el almanaque individual y el banco de cambios se cierran arrastrándolos con el dedo hacia arriba (`deslizarParaCerrar(overlayId, cerrar)`,
  más de 70 px; si es más alto que la pantalla, solo desde el título; soltar sobre un turno/día no lo elige). Para que no
  "chispee": se mueve con requestAnimationFrame, el fondo oscuro se aclara a la par y no se toca la opacidad del cuadro.
- Arriba: solo el selector de mes (el título solo si hay un único mes) y un botón con el
  apellido del usuario (`btnMiAlmanaque`) que abre su almanaque; el admin y la División no lo ven (a pedido de Guillermo, 5/12).
- **Globito de acordados sin resolver** (a pedido de Guillermo, 5/12): al admin y a la División (desde la etapa 2), el botón
  Cambios lleva arriba a la izquierda un globito fucsia con cuántos cambios acordados del mes faltan pasar a lo oficial o
  rechazar (`data-acu` en `updatePedidosBar`; los `pasado` que no quedaron en lo oficial también cuentan). El rojo de la
  derecha sigue siendo el de las novedades.
- **Buscador de nombres** (solo cajeros, a pedido de Guillermo): arriba a la izquierda, en la fila del título y sobre la
  columna de legajos y nombres del primer recuadro (`ubicar` lo alinea con esa columna). Solo en pantallas anchas (PC, ≥760px; en el celular no entra) y solo si hay gente en la grilla.
  Busca por nombre o legajo (sin importar acentos); con Enter o tocando el resultado lleva a esa fila y la resalta en amarillo.
- **Filtrar nombres** (solo cajeros, a pedido de Guillermo, 12/12): arriba a la derecha, dos casilleros ("Filtrar nombre 1" y "Filtrar nombre 2",
  `#filtrador`, `filtroNom1`/`filtroNom2`): se elige una o dos personas (como en el buscador) y la grilla del mes muestra solo sus filas
  (y esconde los recuadros sin ninguna), para comparar un cambio entre los dos. ✕ violeta (`filtroNomX`) o Escape (en el casillero o, sin
  ventanas abiertas, en cualquier lado) vuelve a todos. Su borde derecho coincide con el final de la grilla (`ubicarFiltro`).
  Si son de grupos distintos, van **juntos en un solo recuadro**, sin el nombre del grupo (a pedido de Guillermo, 12/12): `juntar` pasa las filas
  al recuadro del primero; al cambiar o sacar el filtro se redibuja la grilla (`rearmar` → `refreshAfterEdit`).
  **Doble clic = intercambiar** (a pedido de Guillermo, 12/12): con dos filtrados, doble clic en un turno de cualquiera de los dos cambia
  los turnos de ese día entre ellos (`intercambiar`, con `saveEdit` como un cambio a mano: ámbar; la propia fila se publica sola). El clic
  simple espera 260 ms por si llega el segundo y después abre el cuadro del turno como siempre (clic que se vuelve a mandar con `__pasar`).
  Respeta `puedeEditar` (licencias) y, para admin/División, los acuerdos sin avalar (`acuerdosPendientesEn`).
  Si el intercambio deja una celda igual a lo que mostraba sin cambios en ese aparato (`base`: lo de antes del primer intercambio, o lo
  publicado por el dueño, el acuerdo o lo oficial), se borra el cambio en vez de guardarlo (`poner` → `removeEdit`). Caso Itatí (12/12): había
  publicado E en su fila; ida y vuelta dejaba "E" por publicar y el admin la habría pasado a lo oficial.
  **Cartel con ⬆ Publicar** (a pedido de Guillermo, 14/12): al admin y a la División (etapa 2+), tras el doble clic sale un cuadro con el cambio
  ("X → Y" de los dos, como en 📜 Cambios del día) y ⬆ Publicar / Más tarde (`ofrecerPublicarInterc`, `intercOverlay`): publica solo esas dos celdas
  (`publicarCeldas`, con `con` para la historia y el historial). Si el intercambio no deja nada por publicar (ida y vuelta), sale el cartelito de siempre.
  **🖨 Ticket del intercambio** (a pedido de Guillermo, 16/12; la División desde la etapa 3): ese cartel también tiene 🖨 Ticket, que imprime **un solo ticket** con los dos
  ("ARES N → T" y "PEREZ T → N") y la firma de los dos (`imprimirTicketInterc`). Si se toca Más tarde, el 🖨 Ticket del cuadro del turno de cualquiera de los dos
  imprime ese mismo ticket de a dos (`imprimirTicketCelda` usa `intercDe`). Ya publicado, no hay ticket (igual que los cambios a mano).
  Guarda los legajos, no el número de fila (una regla de estilo que se rehace con cada dibujo de `#groupCards`). Solo PC (≥760px) y vista del mes.
- Copia de los meses en el celular (cajeros `cajTurnos:<mes>`, jefes `ctFb:<mes>`) para abrir al
  instante y sin internet; solo en registrados/admin y se borra si el admin libera el celular.
- Colores de celdas: ámbar = cambio solo en este celular; azul = publicado. **El usuario común ve el azul solo en su
  propia fila** (lo que publicó él o le cambió el admin/División); en las demás ve el turno nuevo sin marca (a pedido de
  Guillermo, para no ensuciar la grilla). El ámbar sí en cualquier fila. El admin ve todo como siempre (`cellMark`).
  En su propia fila, lo que oficializó el admin o la División (igual a lo oficial pero distinto de la inicial) va con
  esquinita **verde** (`ofi` → clase `oficial`) y lo que publicó él, azul (a pedido de Guillermo, para distinguirlos).
  **El admin** en la vista A lo ve igual en todas las filas: verde = oficial, azul = lo cambió el dueño (a pedido de Guillermo, 29/11).
  **Lo oficial que cambió la División o el admin lo ven todos en verde en todas las filas** (a pedido de Guillermo, 3/12; igual
  que en jefes), aunque lo hayan vuelto a lo de la inicial (`publicadoPor`, `ppMesActual` en `cellMark`). El ⬆ Publicar del admin
  y "Pasar a lo oficial" de CJ anotan `publicadoPor[k] = {n: "admin", t, adm: 1}` (`publicadoPorAdmin`; antes lo borraban).
  Al empleado le llega "Cambiaron tu turno del N: ahora tenés X", sin decir quién fue (a pedido de Guillermo, 30/12; antes no le llegaba nada;
  `AVISO_ADM_MANO_DESDE`, clave `am:`). No sale si por lo mismo ya le llega "Se descartó tu cambio" o "Se quitó tu pedido". Y lo que el admin autoriza
  o carga de palabra ya no dice "Ya está en la programación oficial" (lo de la División sí).
  **Sacar la marquita verde** (a pedido de Guillermo, 6/12; caso Ortiz, LAO cambiado sin querer y vuelto): si lo oficial quedó igual a la inicial
  pero con `publicadoPor`, al admin le sale en el cuadro del turno "Sacar la marquita verde" (`marcaVerdeSobrante`, `sacarMarcaVerde`: borra esa
  clave de `publicadoPor` con una transacción y lo anota en el historial).
- **Colores fijos** (a pedido de Guillermo): la app se ve igual con el celular en modo claro u oscuro
  (`<meta name="color-scheme" content="only light">` y `color-scheme: only light` en `:root`), para que Chrome/Samsung no la oscurezcan.
- **Nube del iPhone**: el iPhone nuevo pone un difuminado debajo de la hora que tapaba los botones de arriba. En
  iPhone/iPad el encabezado baja 44px (`ios-nube`, con `ES_IOS`). Ya se probó cambiar `viewport-fit`/`status-bar-style`
  en jefes y quedó peor (se volvió atrás): no tocar eso, que obliga a reinstalar la app.
- **El admin publica cambios de turnos** (ej. acordados de palabra) con ⬆ Publicar: pasan a lo oficial
  (`turnosAPublicar`), con `changedAt["legajo:día"]` = cuándo. Si en esa celda el dueño había publicado otra
  cosa en su fila, avisa y la descarta (`choquesConPropios` → `descartarPropio`, al dueño le llega aviso): manda
  lo del admin. Si después el dueño la vuelve a cambiar, al admin le llega un aviso (`avisosAdmin`, avisos con
  clave "admin"). Siguen en azul para todos porque se comparan con la inicial.
  En cada celular, lo que tenía cargado en esa celda **antes** de la publicación del admin se borra y pasa a ver
  lo del admin (`soltarEditsPisados`, compara la hora del cambio con `changedAt`); si lo cambia después, se respeta.
  **La pregunta de ⬆ Publicar dice cuáles son** (a pedido de Guillermo, 23/12; había cambiado un turno sin querer y solo decía "1 turno cambiado"):
  un renglón por turno, "• Fulano el 12: T → N" (hasta 15). Con Cancelar no se publica nada; para deshacerlo, Restaurar en ese casillero.
- **Admin en el celular** (pantalla ≤1000px o táctil, a pedido de Guillermo): Celulares sale de Cambios y queda arriba
  como 📱 (`btnCelTop`, con globito rojo de nuevos/piden entrar), y Cambios pasa a ser ⇄. En la PC sigue como antes.
- **Botón de admin (muñequito)**: solo aparece en dispositivos donde ya se entró como admin
  (`localStorage` `vpFueAdmin`). En cualquier otro se entra manteniendo apretado **Cambios** 3 segundos y soltando.
- Vistas del admin (botón arriba a la izquierda): **A** (lo que ven todos, editable) → **I** (la programación
  inicial del mes, solo lectura) → **CJ**. La vista "O" (oficial) se sacó a pedido de Guillermo.
  Al recargar la página, el admin sigue en la vista en que estaba (A, I, CJ o D; `localStorage` `<PROP_PREF>VistaAdm`, a pedido de Guillermo, 15/12).
- **Menú del admin (☰)**: Fer, Colores, los JSON y ⬆ Publicar están en la ventana del botón ☰, en el celular y
  en la PC (`menuAdmin`; muestra el número de cosas por publicar). En jefes es igual (Bajar, JSON, Colores, Publicar).
  El botón "Copiar" se sacó a pedido de Guillermo.
- **División** (rol intermedio entre el admin y los usuarios): el admin la marca en Celulares con la coronita 👑 al lado de Liberar (violeta = es División;
  colección `division_cajeros/{legajo o inv-código}`; `soyDivision()`, clase `is-division`). Puede: **autorizar pedidos sin
  contraparte** (en el cuadro del pedido, "Autorizar …": pasa a lo oficial y el pedido queda `estado: "autorizado"` con `por`;
  al que pidió le llega "Autorizado por la División — Nombre"), **pasar acordados a lo oficial** (Acordados → "Pasar a lo
  oficial", queda `pasado` + `pasadoPor`) y **publicar los turnos que cambia a mano** de cualquiera con su ⬆ Publicar
  (`btnPublicarDiv`, a pedido de Guillermo se volvió a poner; queda en `publicadoPor` sin `a`).
  **Cambio de palabra** (botón violeta "＋ Cambio de palabra el N" en el día del banco, `abrirPalabra`): elige empleado y
  con quién cambia (intercambian el turno de ese día; queda `estado: "acordado"`, `palabra: true`, `pasado`) o "Nadie"
  (sin contraparte: elige el turno; queda `estado: "autorizado"`, `palabra: true`). Va a lo oficial y les llega aviso.
  En ese cuadro hay **🖨 Ticket** (a pedido de Guillermo, 16/12; la División desde la etapa 3, `ticketPalabra`): imprime el ticket **antes** de
  pasarlo a lo oficial, sin leyenda, con la firma de los dos (o de uno, con "Nadie"). Ya pasado, el ticket está en Acordados.
  Todo eso usa `publicarCeldas` (transacción: solo cambia esas celdas sobre lo último de Firebase y anota
  `publicadoPor["legajo:día"] = {n, t, a}`, a: 1 autorizó / 2 acuerdo / 3 de palabra); al admin le llega aviso de lo que hizo (lo publicado junto va en un solo aviso: un acordado avalado = "Vale D pasó a lo oficial el cambio Nº N del X entre A y B", a pedido de Guillermo, 8/12; igual en el historial). No toca Celulares, invitaciones,
  colores ni meses. Reglas: `REGLAS-FIREBASE-DIVISION.md`. El admin también puede autorizar (a los demás les dice solo "Avalado").
  **Colores y feriados** (a pedido de Guillermo): la División tiene arriba un menú ☰ (`btnDivMenu`, `divMenuOverlay`) con Feriados y Colores (`btnFeriadosDiv`,
  `btnColoresDiv`, `puedeColores()`), igual que el admin; su ⬆ Publicar los cuenta y los publica en la colección `cajeros`
  (queda en el historial). Reglas: `REGLAS-FIREBASE-DIVISION.md`.
  **Número de cambio** (a pedido de Guillermo, 5/12; también en jefes y máquinas): cada cambio que acuerdan dos compañeros lleva un
  número correlativo (Nº 1, 2, 3…, `num` en el pedido) para presentarlo en la División. El contador está en `pedidos_cajeros/numerador`
  (`{n, t}`, sin `mes`: no aparece en las consultas; las reglas de `pedidos_*` ya lo dejan escribir, no hizo falta tocarlas) y se suma en
  la misma transacción que guarda el acuerdo (`guardarAcuerdo`, `siguienteNumero`). Los acordados sin número (de antes, o cerrados con
  una versión vieja) lo reciben solos en el orden en que se acordaron (`numerarAcuerdos`, desde el celular del admin, la División o uno
  de los dos). Los de palabra y los autorizados no llevan número (`llevaNumero`). Se ve en: el cartelito al confirmar, el aviso
  "Tu cambio del N con X es el Nº …" (`nro:`), el banco, el cuadro del turno ("Cambio Nº …", `numeroDeCelda`), Acordados (con
  buscador "Buscar Nº de cambio", `acuBuscarNum`; si es de otro mes dice cuál) y el ticket ("CAMBIO Nº …").
  **Ticket** (Acordados → "🖨 Ticket", División y admin; `imprimirTicket`): imprime UN solo ticket chico (ticketera 80 mm)
  con el cambio y lugar para la firma de los dos empleados; cualquiera de ellos se lo presenta firmado a la División, que recién
  ahí lo pasa a lo oficial (la app no controla la firma). Sin copias para los empleados: les alcanza el aviso de la app.
  **Cómo se ve el ticket** (a pedido de Guillermo, 14/12; desde el 15/12 también en jefes y máquinas): "Programación Cajeros", "Cambio de turno", el **Nº** bien grande (`tk-num`),
  el día completo ("MA 22 de diciembre 2026") y una línea por persona ("ARES N → T", sin legajo); un acordado sin avalar no lleva leyenda; sin "Cerrado", sin la fecha de impresión y sin "Presentar a la División"; al imprimir, el papel corta después de la última firma (`body.imprimiendo-ticket` sin flex ni alto), con 14 mm para firmar arriba de cada raya y 6 mm de sobrante abajo (a pedido de Guillermo, 15/12).
  **Cómo se ve Acordados** (a pedido de Guillermo, 14/12): cada persona con "X → Y": el de antes en gris, el de ahora en su color y con borde oscuro (, `chipA`/`gridA`
  en `renderAcuerdos`); arriba "Falta resolver" (borde fucsia, "Falta avalar") y abajo "Resueltos" (verde = en lo oficial o autorizado,
  rojo = rechazado; `grupo`), plegados detrás de la flechita "▸ Resueltos (N)" (`acuVerResueltos`; con el buscador de Nº o abierto desde
  una celda se ven siempre). Los turnos de "Programados" (vista de un día) y de "📜 Cambios del día" también llevan el borde oscuro.
  **Rechazar** (Acordados, División y admin, solo si no está en lo oficial; `rechazarAcuerdo`): pide el motivo, el pedido queda
  `estado: "rechazado"` con `rechazo = {motivo, por, t, adm?}`, se sacan los propios de esas celdas y cada celular de los dos
  vuelve a lo oficial (`deshacerRechazados`). A los dos les llega el aviso con el motivo; al admin, si fue la División.
  Queda en Acordados en gris; ese día se puede volver a pedir.
  **Eliminar** (solo el admin) aparece solo cuando el cambio ya está en lo oficial (y en los rechazados y autorizados): a pedido de
  Guillermo (5/12), porque antes de avalarlo se confundía con Rechazar y el cambio quedaba en el limbo (cargado en los dos celulares,
  sin acuerdo para avalar). Eliminar solo saca el cambio de la lista; para decir que no, Rechazar.
  **Vista D** (de la División): la División arranca en D y su botón de vistas pasa a I y vuelve (no ve la A, a pedido
  de Guillermo); el admin ve
  A → I → CJ → D. D (`viewMode = "division"`) muestra **la programación inicial más los cambios cerrados en el banco
  de cambios** (acordados, autorizados y de palabra), en el orden en que se cerraron, los **pedidos del banco que nadie
  acordó todavía** (esquinita celeste, `dped`: el turno no cambia; tocarla abre el pedido para verlo o autorizarlo, con
  "✎ Cambiar a mano"), y encima **lo que se cambió a mano en
  ese mismo celular** (ámbar) (`marcasCerrados` → `D_CODES`, `D_MARKS`, `D_KEYS`). También muestra en verde **todo lo oficial que quedó distinto de la inicial** (lo publicado por la División, por el
  admin o al volver a subir el mes; a pedido de Guillermo, caso Aguiar). (`D_OCULTAR_VIEJO`, por mes, quedó vacío: la de
  noviembre 2026, que ocultaba lo publicado antes del 27/11 3:20, se sacó a pedido de Guillermo el 5/12 porque la D no mostraba
  cambios oficiales que las horas extra sí contaban, caso Rojas.) **Esquinita fucsia** = acordado sin avalar (antes naranja; a pedido de Guillermo, 3/12, para no confundirlo con el ámbar).
  El admin, en la vista **A**, también ve en fucsia los acuerdos sin avalar (`cellMark` → `dacu` con `ACU_CELDAS`); los usuarios comunes no:
  así el azul le queda solo para lo que cada uno cambió a mano en su fila. NO muestra lo que los demás usuarios
  cambiaron a mano (propios, CJ) mientras no pase a lo oficial. (Se probó mostrarlo
  el 2/12 y Guillermo pidió que no: **no ponerlo**; en jefes se sacó el 31/12.) Esquinita fucsia = acordado entre los dos (falta
  avalarlo), verde = avalado (pasado a lo oficial, autorizado, de palabra o publicado a mano por la División). En D se
  cambian turnos a mano igual que en A (ámbar hasta que la División toca ⬆ Publicar; ahí pasan a verde); tocar una celda de un cambio acordado abre Acordados filtrado a ese
  cambio (`abrirCeldaD`, `acuFiltro`, con "Ver todos") para pasarlo a lo oficial, imprimir el
  ticket o rechazarlo. **Un acuerdo sin avalar no se cambia a mano** (a pedido de Guillermo, 4/12): ni el admin ni la División
  (en cualquier vista) pueden cambiar a mano ese casillero; tocarlo abre el acuerdo y hay que rechazarlo primero
  (`acuerdosPendientesEn`, al principio de `openShiftPicker`; sin botón "✎ Cambiar a mano" en Acordados).
  **Turno no oficial en un acuerdo** (a pedido de Guillermo, 4/12; caso Sanchez Toti): si alguno de los dos dio un turno que no es
  su oficial (lo cargó por su cuenta, ej. un cambio de palabra sin avalar), Acordados y el ticket lo avisan en naranja
  ("En lo oficial X tiene MS el 7: la T la cargó por su cuenta"; `noOficialesDeAcuerdo`, `textoNoOficial`).
  **Varios usuarios en la PC de la División** (a pedido de Guillermo): el admin carga en Celulares (👥 al lado de la coronita)
  los empleados del área con nombre, legajo opcional y una clave **provisoria** de 4 a 6 números (`ops` dentro del doc de
  `division_*`, con una huella SHA-256 de la clave, nunca la clave; `abrirOps`). La primera vez que entra con la provisoria
  elige su **clave secreta** (`abrirNuevaClave("primera")`, `guardarNuevaClave`), que la PC guarda en `claves_*/{id PC}_{k}`
  (vale si su `v` es igual a `ops[k].v`). Desde 👤 → "🔑 Cambiar mi clave" la cambia (pide la de ahora). Si se la olvida,
  el admin toca "Clave nueva" (provisoria nueva: cambia `ops[k].v`, borra la elegida y le cierra la sesión). Si hay usuarios cargados, la PC muestra "¿Quién está usando la PC?"
  (`opOverlay`, `revisarOperador`, `entrarOp`; 5 claves mal = 30 s de espera) y todo sale a nombre de quien entró
  (`nombreAutorizante` → `opActual`); arriba un botón 👤 Apellido abre "Cambiar mi clave" y "Cerrar sesión". Se cierra sola a los 15 min sin tocar la PC
  (`OP_INACTIVO_MS`; se guarda en `localStorage` para sobrevivir la recarga automática). Sin usuarios cargados funciona como antes.
  **Historial** (`historial_*`, `regDiv`): entra, sale, se cerró sola, autorizó, pasó a lo oficial, de palabra, rechazó,
  publicó a mano, imprimió ticket. Cada renglón tiene un 🗑 para borrarlo (`hist-borrar`; a pedido de Guillermo, 8/12, para sacar los de prueba). Solo lo lee el admin (Celulares → "📜 Historial (División y vos)", filtro por persona).
  **También anota lo del admin** (a pedido de Guillermo, 6/12): sale como "Administrador" (`adm: 1`, sin PC): su ⬆ Publicar (turnos, colores,
  feriados; `textoTurnosAdmin`), lo que pasa desde CJ, autorizar, pasar a lo oficial, rechazar, cambio de palabra y ticket. Lo ve solo él.
  Reglas: `REGLAS-FIREBASE-HISTORIAL.md`.
  **Quién de la División fue lo ve solo el admin** (a pedido de Guillermo): a los empleados y a la misma División, en avisos,
  banco, Acordados y ticket, les dice solo "la División" (`nomDivVisible`, `laDivision`, `textoAutorizado`, `textoRechazo`).
  **Lo que avaló el administrador lo sabe solo él** (a pedido de Guillermo, 22/12; `soloAdm`): al empleado le llega "✅ Tu cambio del N con X fue
  avalado" (o "Avalado: tu pedido…"), y a la División no le figura quién fue (cuadro del turno, Cambios del día, Acordados, pedido). El ticket tampoco
  lo nombra, ni impreso por el admin. Los descartes y los rechazos tampoco ("Se descartó tu cambio…", "Se rechazó tu cambio…", 30/12; en Acordados, a los demás les dice solo "Rechazado").
  El nombre igual se guarda en Firebase (`por`, `pasadoPor`, `rechazo.por`, `publicadoPor`, historial).
  **Etapas** (a pedido de Guillermo, para arrancar de a poco): el admin elige en Celulares, en la fila de la División, el botón
  "Etapa N" (cada toque avanza 1 → 2 → 3; campo `etapa` en `division_*`, sin campo = 3). 1 (de práctica): D e I, cambiar a mano,
  Feriados y Colores, **sin ⬆ Publicar** (queda solo en esa PC) y sin Cambios (ni banco ni acuerdos sin avalar en D). Sí ve las rayitas de
  los pedidos sin acordar y al tocarlas el pedido, solo para mirar (sin Autorizar ni Me sirve; `soloVer` en `openPedido`, a pedido
  de Guillermo); tocar cualquier otra celda la cambia a mano. 2: + ⬆ Publicar y Cambios (banco, Acordados, Pasar a lo oficial, Rechazar, Autorizar, Cambio de palabra). 3: + 🖨 Ticket. Solo esconde
  cosas en la PC de la División (`etapaDiv`, `divSinCambios`, `divSinTicket`, clase `div-sin-cambios`); admin y usuarios ven todo.
  **Borrador compartido** (a pedido de Guillermo): lo que la División cambia y no publicó (turnos en ámbar, feriados y colores) no queda solo en la PC:
  va a `borrador_cajeros/{mes}` (`e["<legajo>_<día>"] = {c, n, t}`, `fer`, `col`, `let`) y lo ven al instante todos los de la División en
  cualquier aparato (`startBorrador`, `aplicarBorrador`, `borrTurno`, `borrFeriados`, `borrColores`; enganchado en `saveEdit`/`removeEdit`/`saveFeriados`/`saveColorOverrides`).
  En el cuadro del turno dice "✎ Lo cambió Nombre (fecha)" (`shiftBorr`, `borrQuien`). ⬆ Publicar lo saca del borrador (`borrSacar`).
  **Cambios sin publicar al abrir** (a pedido de Guillermo, 20/12): al abrir la app (o volver tras 30 min sin usarla), si la División (etapa 2+)
  tiene cosas sin publicar (lo mismo que cuenta su ⬆ Publicar, incluido lo que dejó otro de la División en el borrador), le sale
  "Tenés N cambios sin publicar. ¿Querés publicarlos ahora?" con ⬆ Publicar ahora (toca ⬆ Publicar, que muestra el detalle) y Más tarde
  (`revisarSinPublicar`, `sinPubOverlay`). "⬆ Publicar ahora" publica directo, sin la confirmación de ⬆ Publicar (`pubSinPreguntar`; a pedido de Guillermo, 20/12). Una vez por apertura; la recarga automática no cuenta (`esRecargaAuto`).
  **También con la app siempre abierta** (a pedido de Guillermo, 30/12; varios de la División dejaban cambios sin publicar: en la PC no cierran la app y el
  cartel no salía): a los 5 min del último cambio sin publicar y, tras Más tarde o ×, a los 30 min (`sinPubReloj`, `sinPubAnotar`, `sinPubLuego`,
  `localStorage` `<PROP_PREF>SinPub:<legajo>`; no tapa otra ventana). Mira **del mes vigente en adelante** (los que ya pasaron no; `sinPubMeses`, `sinPubDe`) y dice
  de qué mes es. "⬆ Publicar ahora" publica todos esos meses y vuelve al que estaba mirando (`publicarSinPub`). Prueba: `node pruebas/sinpub.js` (1 min; también la corre `correr.js`). Máquinas no tiene este cartel.
  **Solo cuenta lo que dejó esa persona** (`contarMiosSinPublicar`, `esMioBorr`): cada entrada del borrador lleva el autor (`n`, `l` = legajo,
  `o` = usuario de la PC; `borrAutor`); los colores lo llevan adentro de `col` como `_porN`/`_porL` (las reglas no dejan otro campo;
  `borrPorCol`, `sinPorCol`, `autorCol`). Si además hay cosas de otro, el cartel aclara que al publicar también salen.
  **El admin lo ve** en ☰ → "✎ Sin publicar de la División (N)" (`btnBorrAdm`, `borrAdmOverlay`, `vigilarBorrAdm`, `borrAdmGrupos`):
  por persona de la División, cuántos y cuáles (día, quién, X → Y; colores, feriados), del mes que está mirando.
  Cada turno tiene su **⬆ Publicar** (a pedido de Guillermo, 24/12; `publicarBorrAdm`: solo esa celda, sin ir a CJ, y la saca del borrador con
  `borrAdmSacar`; colores y feriados no). Lo que ya está en lo oficial o se publicó después por otro lado (ej. desde CJ) no se cuenta (antes seguía en la lista).
  Lo que una PC tenía sin publicar de antes se sube la primera vez. El admin no lo usa. Reglas: `REGLAS-FIREBASE-BORRADOR.md`.
  **El admin también pasa acordados a lo oficial** desde Acordados ("Pasar a lo oficial", misma `oficializarAcuerdo`, sin `pasadoPor`).
  Antes tenía "Ya lo pasé", que solo marcaba `pasado` sin tocar lo oficial (caso Nemaric/Paz: en la D se veía avalado y a los dos
  les seguía en azul). Si un acuerdo quedó `pasado` sin estar en lo oficial (`acuerdoEnOficial`), el botón vuelve a aparecer.
  Pero si después se volvió a publicar ese casillero (otro cambio avalado el mismo día, `changedAt`/`publicadoPor` posterior al acuerdo),
  sigue resuelto: antes volvía a "Falta avalar" y "Pasar a lo oficial" habría deshecho el cambio de después (a pedido de Guillermo, 21/12).
  **Lo avalado NO queda trabado** (a pedido de Guillermo, se sacó la traba): el dueño puede cambiar su turno, pedir
  cambio y responder "Me sirve" con las reglas de siempre, y la app no le menciona a la División.
  **Horas extra** (solo cajeros): en el almanaque de cada uno las ve esa persona, el admin y la División (`renderOtSummary`,
  a pedido de Guillermo). En la vista D, "con cambios" sale de lo que muestra la grilla D (`codesInMonth` modo `"division"` →
  `D_CODES`), no de lo que cada uno cambió en su fila.
- **Uso de la app** (en Celulares, solo el admin): cada celular registrado suma 1 en su doc de `yo_*` (`ab`, y `ult` =
  última vez, y `disp` = aparato al día, para ver "(app)" aunque se haya registrado antes) al abrir la app o al volver a ella tras 30 min sin usarla (`contarApertura`); la recarga automática
  no cuenta (`sessionStorage` `recargaAuto`) y el admin no suma. "Sin usarla" se mide con la última vez que se la vio
  en pantalla (`localStorage` `<PROP_PREF>EnUsoHasta`, se renueva cada 30 s mientras se ve; `revisarUso` al volver, al
  tomar foco y en ese reloj): así cuenta aunque la recarga automática haya pasado con la app guardada o el iPhone la haya
  congelado sin avisar que se guardaba (antes se perdían esos usos, caso Tevez). Arriba de la lista, un resumen: cuántos la abrieron
  hoy, en 7 y en 30 días, y el total de aperturas. Cuenta desde el 8/11/2026. Sirve para los números del concurso.
  Está oculto hasta que el admin toca "📊 Ver uso de la app" (se muestra para todos a la vez) y **siempre arranca oculto** al
  abrir Celulares. Ese toque marca el momento: los que abrieron la app desde la vez anterior que miró van **arriba y en verde**
  con "+N usos" (`usosNuevos`; lo ya visto se guarda en `localStorage` `<PROP_PREF>UsoVisto` al tocar 📊 y al cerrar);
  la próxima vez vuelven a su lugar (orden alfabético).
  **Ctrl + U** (en la PC, solo el admin; a pedido de Guillermo, 14/12): abre Celulares directo con el uso a la vista (como tocar 📊).
  **Los usos viajan** (caso Sanchez, a pedido de Guillermo): al "Pasar a este celular" el admin no borra el pedido sino que le saca
  `pide` y le suma el `ab` del celular viejo (`pasarLegajo`; los `yo_*` sin `id` ni `pide` no se listan); con "📲 Pasar a la app" van
  en el código (`pases_*.ab`, `miAb`, `sumarUsosTraidos`). El admin los corrige a mano con ✎ (`cel-ab-edit`). Reglas: `REGLAS-FIREBASE-USOS.md`.
- **Festejo de los 100 y 250 usos** (a pedido de Guillermo; en jefes también desde el 1/12): a los **250** sale lo mismo más fuegos artificiales y agradece la colaboración (`FESTEJOS`, `fuegosArtificiales`; si debe los dos, sale solo el de 250 y da por visto el de 100; el ✎ del admin anota en `festOtra` cuál puede volver a salir: 100 o 250, `true` = 100). cuando el `ab` de su doc de `yo_*` llega a 100, ese celular muestra una lluvia de estrellas y "¡Felicitaciones, Nombre!" (`revisarFestejo100`, `festejar`, `#festejo`). Una sola vez por legajo en ese celular (`localStorage` `<PROP_PREF>Festejo100:<legajo>`, se anota recién al tocar el botón; la recarga automática espera si está abierto). Si el admin le corrige los usos con ✎ a menos de 100 se anota `festOtra` en su `yo_*` y vuelve a festejar al llegar; con 🎉 en Celulares (`cel-festejar`) anota `festPend` y le sale la próxima vez que abra la app, sin importar los usos, con "Gracias por tus colaboraciones" y sin el 100 (caso Sanchez: no le salía y no se la podía molestar). Las dos marcas las borra su celular al tocar el botón. El admin no.
  **A los 500 usos, la gran felicitación** (a pedido de Guillermo, 30/12): a pantalla completa, cae una copa, el contador sube de 0 a 500 y ahí explotan los fuegos con
  una lluvia de turnos de la app (con sus colores), "CLUB DE LOS 500" y el agradecimiento (`festejar500`, clases `f500`/`f5-ya`). Una sola vez, igual que los otros (da por vistos los de 100 y 250).
  El admin la ve sin que cuente en ☰ → "👁 Ver el festejo de los 500 usos" (`btnVerFestejo500`, `festejoPrevia`).
- **Restaurar todo al original** (a pedido de Guillermo, 2/12): en Colores, "↺ Restaurar todo al original" (`restaurarTodoColores`) pone
  todos los colores y letras de `COLORES_ORIGINALES` / `LETRAS_ORIGINALES` (los publicados en diciembre 2026) como cambios de ese aparato; después ⬆ Publicar.
- **"Otros" en el cuadro del turno** (solo cajeros, a pedido de Guillermo, 6/12): 10A, 10J, 13D, DV y FC no van entre los turnos de
  siempre sino detrás del botón "Otros ▾" (`OTROS_TURNOS`, `mostrarOtros`; están siempre, aunque el mes no los traiga; se abre solo si el
  turno del día es uno de ellos). 10A, 10J y 13D llevan siempre el color y las letras de C/A (`COMO_CA`: `colorMap`/`textMap` los leen de
  C/A, no se eligen en Colores ni se publican aparte). 13D se dibuja como bloque, igual que C/A. DV y FC conservan su color.
  **Códigos desde la app** (a pedido de Guillermo, 6/12; solo el admin y la División desde la **etapa 3**, `puedeCodigos`): en Colores,
  "＋ Agregar código" (`btnAgregarCod`, `agregarCodigo`: hasta 5 letras/números + color o "Como C/A", que copia el color de ese momento, y
  "Directo" o "En Otros"). Tocando **cualquier** código en Colores, "En el cuadro del turno: Directo / En Otros / Quitado" (`codLugar`,
  `ponerLugar`). Los quitados siguen en Colores tachados para volver a ponerlos; los turnos que ya los tienen no cambian.
  Viaja en los colores publicados como tres listas: `OTROS`, `PRINCIPAL` y `QUITADOS` ("15L,22X"; no hizo falta tocar las reglas); lo que
  no está en ninguna va a su lugar de siempre (`OTROS_TURNOS` → Otros). Vale la del último mes publicado hasta el que se ve
  (`listaCod`, `publicadoEnColores`, `ubicacionCodigos`, `aplicarExtras`): pasa sola al mes siguiente. Siempre con ⬆ Publicar.
- **Cuadro de horas extra por turno** (solo cajeros, a pedido de Guillermo, 6/12): ☰ → "⏱ Horas extra" (admin, `btnHorasExtra`) y en el ☰ de
  la División desde la etapa 3 (`btnHorasDiv`, `puedeCodigos`). Filas = turnos que suman horas (× quita, "＋ Agregar turno" suma con ceros),
  columnas `COLS_HORAS`: LU…DO, FERIADO, JU FERIADO, JU VÍSPERA (`dayKindOf`; un jueves feriado y víspera cuenta como FERIADO). Arranca con
  las reglas de antes (`OT_DEFAULT`: T3, TE, E, E1, X; JU VÍSPERA = día común, todavía no hubo caso). Viaja en los colores publicados como
  `HORAS` (JSON) con ⬆ Publicar y vale para **todos los meses** (`ultimoPublicado`, `tablaHoras`, `horasDe`). "↺ Volver a lo de siempre".
  **Excepciones por fecha** (a pedido de Guillermo, 30/12): `HORAS_EXCEPCION` (en `index.html`, no en el cuadro) da otras horas a un turno en un día puntual
  y manda sobre el cuadro. Hoy: solo el 23/12 y el 30/12/2026, E1 = 4 h y X = 3,5 h.
- **C/A se ve como 14F** (solo cajeros, a pedido de Guillermo, 18/12): en toda la app (grilla, cuadro del turno, Colores, Acordados, ticket,
  almanaque y su imagen) donde decía "C/A" dice "14F". Es solo lo que se ve: los datos siguen guardados como C/A (Firebase, Control VP y
  Programar Cajeros no cambian). Lo hace un MutationObserver que cambia el texto de la página (`verCod` para la imagen del almanaque).
  Antes era al revés: lo que venía como 14F se mostraba como C/A (`CODIGO_REEMPLAZO`, que sigue igual por dentro).
- **Licencia (LIC)**: no lleva texto (solo el color; el selector de turnos sí dice LIC). Los días de
  licencia **oficial** no se pueden cambiar ni pedir (`esLicencia` en `puedeEditar`): solo el admin los puede corregir.
  Si el usuario se puso LIC él mismo (no viene de lo oficial), la puede sacar (caso Sanchez, que se la puso sin querer y quedó trabada).

## Probala (la versión de prueba, otro repositorio)
`Cuadraditos-VP/probala` (cuadraditos-vp.github.io/probala/) es esta app con un Firebase de mentira y compañeros inventados,
para que la prueben otros sectores (anónima: sin el nombre del dueño). Se arma desde acá con `node armar.js ../CAJEROS`
(en ese repo): **después de cambiar Cajeros, conviene volver a armarla y publicarla**. Lo único que sale de la demo va al
Firebase de Cajeros: `probala_visitas` y `probala_quiero` (sin nombres); el admin lo ve en ☰ → **📊 Probala** (`btnProbala`,
a pedido de Guillermo, 6/12). Reglas: `REGLAS-FIREBASE-PROBALA.md`.

## Programar Cajeros (otra app, otro repositorio)
La app para **armar** la programación está en su propio repositorio, `Cuadraditos-VP/porogramar-cajeros`
(cuadraditos-vp.github.io/porogramar-cajeros/). A pedido de Guillermo **no se mezcla con este repositorio**: los cambios
de esa app van allá. Acá solo quedó `programar/index.html`, que redirige a la dirección nueva, y `programar/sw.js`, que se
borra solo. Usa el mismo Firebase (colecciones `progr_*`) y lee `turnos_cajeros`/`cajeros`: si se cambia cómo se guardan
los turnos, avisar que también hay que tocar esa app.

## Diferencias con la gemela (jefes)
- En cajeros el admin sube el mes entero con ↑ JSON (va a `turnos_cajeros` y al padrón); sus cambios de
  turnos sueltos van con ⬆ Publicar (también a `turnos_cajeros`), y los colores/feriados/letras con ⬆ Publicar
  a la colección `cajeros`.
  Cada mes nuevo: Guillermo pasa el PDF, se arma el JSON y él lo sube con ↑ JSON (no a GitHub).
- Colección de CJ: `cj_cajeros` (en jefes es `cj`). Hay `server.js` para correr la app en local.
- **Control VP**: dos apps leen de acá: `Cuadraditos-VP/Control-VP` (la de jefes en el celular, a la que apunta
  el link de la invitación) y `Cuadraditos-VP/ControlVP-completo` (la de cabina en la PC). Las dos leen `turnos_cajeros`,
  `propios_cajeros` y los feriados. Cada dispositivo se autoriza una vez con una invitación que el admin manda
  desde Celulares → "Invitar a Control VP" (`invitados_cajeros` con `app: "controlvp"`, link a Control VP con
  `?inv=`; en iPhone se escribe el código con el botón 🔗). Control VP entra por REST como anónimo propio y se
  registra en `yo_cajeros` como `inv-<código>`. Si se cambia cómo se guardan los turnos o los propios, avisar
  que también hay que tocar las dos Control VP.

## Detalles técnicos útiles
- **Ahorro de lecturas de Firebase** (a pedido de Guillermo, la app crece): `pedidos_*` y `propios_*` se leen solo de los meses que importan (`mesesALeer`: el anterior, el de hoy, el siguiente y el que se está mirando; consulta `where("mes", "in", …)`). Al elegir otro mes se vuelve a pedir con ese mes (`revisarMesesLeidos`, desde `setMonthGlobals`); no se publica la fila propia de un mes hasta tener lo suyo de Firebase (`mesCargado` en `syncPropios`). La recarga automática no se hace con la app guardada (`document.hidden`). **Desde el 8/12 ya no recarga cada 20 min "por las dudas"**: cada 5 min trae la página de GitHub (no gasta lecturas de Firebase), la compara con la del arranque (`huellaPagina`, `revisarVersion`) y recarga (`recargaAutomatica`) solo si cambió; si hay una ventana abierta o está guardada, reintenta cada minuto. **Desde el 8/12 los `propios_*` los lee cada usuario solo del mes de hoy y el que mira** (`mesesPropALeer`; el admin, los 4). Todo pedido/propio tiene que llevar `mes`.
- Firebase: Firestore + Auth (anónimo para los celulares, Google para el admin). Admin =
  guillermo.nemaric@gmail.com. Las reglas viven en la consola de Firebase (no en el repo);
  `REGLAS-FIREBASE-*.md` tiene los bloques que se agregaron.
- `sw.js`: primero intenta internet y si no hay, usa la copia guardada (no hace falta cambiar
  la versión de la caché para publicar).
  La página se guarda con una sola llave (`…/index.html`, entre por `/` o `/index.html`) y se pide sin la copia del navegador
  (`cache: "no-cache"`): antes, con mala señal, el iPhone abría una copia vieja (caso "no tiene permiso para publicar" con la clave).
  Ese cartel solo sale si recién se tocó entrar con Google (`sessionStorage` `probandoGoogle`).
- Al escribir en Firestore, actualizar solo los campos propios (ej. `respuestas.<legajo>`)
  para que dos celulares que escriben a la vez no se pisen.

## Historias / videos de promoción (a pedido de Guillermo)
- Formato: video vertical 1080×1920 (estado de WhatsApp / historia de Instagram), unos 30 s, escenas cortas con textos grandes.
- Audio: el que usa siempre ("Cocotec", tema propio de Guillermo); él lo manda en el chat. **No subirlo al repo** (es público). Se probó
  ponerlo en el saludo de Feliz 2027 y decidió que no (26/12): queda para Instagram. El tema da la vuelta solo (34 compases de 4, 68 s): en loop va entero, sin fade.
- **Despedida** (idea de Guillermo, 26/12): el día que la app deje de usarse, hacer una despedida con títulos y agradecimientos, con Cocotec en estéreo y buena calidad.
- **Colores: menos azul y amarillo** (lo pidió con todo). Fondo oscuro neutro (grafito), acentos naranja (`#ea580c`),
  verde y violeta. Nada de emojis amarillos (caritas, manitos, ⚡).
- Nunca nombres ni datos reales: "un compañero", turnos de ejemplo.
- Se arma en HTML con animaciones y se graba cuadro por cuadro con Playwright + ffmpeg (no va al repo).
