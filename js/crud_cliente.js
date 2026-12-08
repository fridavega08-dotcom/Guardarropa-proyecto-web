/**
 * ============================================================================
 * CLIENTE INTERACTIVO Y SINCRONIZADOR CRUD CON ROLES (ADMIN Y USUARIO)
 * Archivo: js/crud_cliente.js
 * Base de Datos: db_sistema_u4 | Tablas: prendas, usuarios
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
    const URL_API_PHP = 'backend/api_crud.php';
    const URL_AUTH_PHP = 'backend/auth.php';

    // Referencias a nodos del DOM
    const formCrud = document.getElementById('formCrudPrenda');
    const selectPrendaExistente = document.getElementById('selectPrendaExistenteEditar');
    const inputId = document.getElementById('inputIdRegistro');
    const inputNombre = document.getElementById('inputNombre');
    const inputCategoria = document.getElementById('inputCategoria');
    const inputGenero = document.getElementById('inputGenero');
    const inputDescripcion = document.getElementById('inputDescripcion');
    const inputPrecio = document.getElementById('inputPrecio');
    const inputStock = document.getElementById('inputStock');
    const btnSubmit = document.getElementById('btnSubmitCrud');
    const tituloFormulario = document.getElementById('tituloFormularioCrud');
    const bannerModoEdicion = document.getElementById('bannerModoEdicion');
    const textoModoEdicion = document.getElementById('textoModoEdicion');
    const btnCancelarEdicion = document.getElementById('btnCancelarEdicion');

    const tbodyPrendas = document.getElementById('tbodyPrendasCrud');
    const tbodyRawDB = document.getElementById('tbodyRawDatabase');
    const dbMonitorBox = document.getElementById('dbMonitorBox');
    const inputBusqueda = document.getElementById('inputBusquedaCrud');
    const consolaSQL = document.getElementById('consolaUltimaSentencia');

    const alertaCrud = document.getElementById('alertaCrud');
    const alertaCrudTexto = document.getElementById('alertaCrudTexto');
    const btnCerrarAlerta = document.getElementById('btnCerrarAlerta');

    const statTotalPrendas = document.getElementById('statTotalPrendas');
    const statTotalStock = document.getElementById('statTotalStock');
    const statValorTotal = document.getElementById('statValorTotal');
    const labelStatPrendas = document.getElementById('labelStatPrendas');

    // Elementos de Control de Roles (Visibles SOLO para Administrador)
    const barraRolesCrud = document.getElementById('barraRolesCrud');
    const badgeEstadoBD = document.getElementById('badgeEstadoBD');
    const leyendaPrivacidadTexto = document.getElementById('leyendaPrivacidadTexto');
    const btnRolUsuario = document.getElementById('btnRolUsuario');
    const btnRolAdmin = document.getElementById('btnRolAdmin');
    const iconoTabAdmin = document.getElementById('iconoTabAdmin');
    const textoTabAdmin = document.getElementById('textoTabAdmin');
    const bloqueoAccesoAdmin = document.getElementById('bloqueoAccesoAdmin');
    const textoBloqueoAdmin = document.getElementById('textoBloqueoAdmin');
    const btnVolverAMiCrud = document.getElementById('btnVolverAMiCrud');
    const contenidoCrudPrincipal = document.getElementById('contenidoCrudPrincipal');
    const panelAdminUsuarios = document.getElementById('panelAdminUsuarios');
    const gridUsuariosAdmin = document.getElementById('gridUsuariosAdmin');
    const badgeTotalUsuariosAdmin = document.getElementById('badgeTotalUsuariosAdmin');
    const grupoUsuarioDestinoAdmin = document.getElementById('grupoUsuarioDestinoAdmin');
    const selectUsuarioDestinoAdmin = document.getElementById('selectUsuarioDestinoAdmin');
    const thPropietario = document.getElementById('thPropietario');
    const tituloPrincipalCrud = document.getElementById('tituloPrincipalCrud');
    const tituloTablaCrud = document.getElementById('tituloTablaCrud');
    const badgeUsuarioRol = document.getElementById('badgeUsuarioRol');

    const sidebarNombreUsuario = document.getElementById('sidebarNombreUsuario');
    const sidebarRolUsuario = document.getElementById('sidebarRolUsuario');
    const sidebarEmailUsuario = document.getElementById('sidebarEmailUsuario');

    // Estado de sesión y vista actual
    let usuarioActivo = null;
    let esAdmin = false;
    let modoActual = 'usuario'; // 'usuario' | 'admin'
    let usuarioFiltroAdmin = 0; // 0 = todos, >0 = usuario específico
    let listaUsuariosCache = [];
    let registrosActualesCache = [];

    const escaparHTML = (texto) => {
        const div = document.createElement('div');
        div.textContent = texto ?? '';
        return div.innerHTML;
    };

    const mostrarNotificacion = (mensaje, tipo = 'exito') => {
        if (!alertaCrud || !alertaCrudTexto) return;
        alertaCrud.className = `alert-crud ${tipo}`;
        alertaCrudTexto.textContent = (tipo === 'exito' ? '✅ ' : '⚠️ ') + mensaje;
        alertaCrud.classList.remove('oculto');
    };

    if (btnCerrarAlerta) {
        btnCerrarAlerta.addEventListener('click', () => {
            alertaCrud.classList.add('oculto');
        });
    }

    // 1. Verificar sesión formal en el servidor PHP antes de cargar nada
    const verificarSesionYArrancar = async () => {
        try {
            const resp = await fetch(`${URL_AUTH_PHP}?accion=estado`, { credentials: 'same-origin' });
            const data = await resp.json();

            if (!data || !data.autenticado || !data.usuario) {
                window.location.href = 'login.html?error=acceso_denegado&mensaje=' + encodeURIComponent('Debes iniciar sesión para acceder a tu inventario.');
                return;
            }

            usuarioActivo = data.usuario;
            esAdmin = (String(usuarioActivo.rol || '').toLowerCase() === 'admin');

            // Pintar datos de sesión y rol en Sidebar y Header
            if (sidebarNombreUsuario) sidebarNombreUsuario.textContent = usuarioActivo.nombre;
            if (sidebarRolUsuario) sidebarRolUsuario.innerHTML = `Rol: <strong>${esAdmin ? '👑 Administrador' : '👤 Usuario'}</strong>`;
            if (sidebarEmailUsuario) sidebarEmailUsuario.textContent = usuarioActivo.email;

            if (badgeUsuarioRol) {
                badgeUsuarioRol.textContent = `${esAdmin ? '👑 Admin: ' : '👤 Usuario: '}${usuarioActivo.nombre}`;
            }

            // Mostrar barra de roles y badge de BD EXCLUSIVAMENTE al Administrador
            if (esAdmin) {
                barraRolesCrud?.classList.remove('oculto');
                badgeEstadoBD?.classList.remove('oculto');
                if (iconoTabAdmin) iconoTabAdmin.textContent = '👑';
                if (textoTabAdmin) textoTabAdmin.textContent = 'Panel de Administrador';
                if (btnRolAdmin) btnRolAdmin.classList.remove('locked');
                if (leyendaPrivacidadTexto) {
                    leyendaPrivacidadTexto.innerHTML = `<strong>🔐 Privacidad y Control de Roles:</strong><br>En <strong>Panel de Usuario</strong> gestionas tus propias prendas, y en <strong>Panel de Administrador</strong> puedes revisar el inventario individual de cada usuario registrado.`;
                }
            } else {
                barraRolesCrud?.classList.add('oculto');
                badgeEstadoBD?.classList.add('oculto');
                if (leyendaPrivacidadTexto) {
                    leyendaPrivacidadTexto.innerHTML = `<strong>🔐 Privacidad de tu Guardarropa:</strong><br>Tu inventario es completamente privado: solo tú puedes ver, agregar, editar y eliminar tus propias prendas.`;
                }
                if (textoBloqueoAdmin) {
                    textoBloqueoAdmin.innerHTML = `Hola <strong>${escaparHTML(usuarioActivo.nombre)}</strong>, tu cuenta tiene rol de <strong>Usuario (cliente)</strong>.<br>No tienes permisos para acceder al Panel de Administrador ni visualizar el inventario de otros usuarios. Esta sección es exclusiva de la administradora del sistema (<strong>Frida Vega</strong>).`;
                }
            }

            // Ajustar género por defecto en el formulario
            if (inputGenero && usuarioActivo.genero) {
                inputGenero.value = (String(usuarioActivo.genero).toLowerCase() === 'hombre') ? 'Hombre' : 'Mujer';
            }

            // Arrancar en Panel de Usuario por defecto (o Admin si URL tiene ?vista=admin)
            const params = new URLSearchParams(window.location.search);
            const vistaInicial = (params.get('vista') === 'admin') ? 'admin' : 'usuario';
            await cambiarModoRol(vistaInicial);
        } catch (err) {
            mostrarNotificacion('No se pudo verificar tu sesión con el servidor PHP.', 'error');
        }
    };

    // 2. Cambiar entre Panel de Usuario (Solo Mi CRUD) y Panel de Administrador
    const cambiarModoRol = async (nuevoModo) => {
        modoActual = nuevoModo;
        salirModoEdicion();

        if (nuevoModo === 'admin') {
            btnRolAdmin?.classList.add('active');
            btnRolUsuario?.classList.remove('active');

            // Si NO es administrador: bloquear acceso y consultar al servidor para confirmar 403
            if (!esAdmin) {
                contenidoCrudPrincipal?.classList.add('oculto');
                bloqueoAccesoAdmin?.classList.remove('oculto');
                if (tituloPrincipalCrud) tituloPrincipalCrud.textContent = '🔒 Panel de Administrador (Acceso Restringido)';

                // Petición real al backend que responde 403 Forbidden
                try {
                    const resp = await fetch(`${URL_API_PHP}?accion=listar_usuarios&modo=admin`, { credentials: 'same-origin' });
                    const data = await resp.json();
                    if (data && data.mensaje) {
                        mostrarNotificacion(data.mensaje, 'error');
                    }
                } catch (e) {}
                return;
            }

            // SÍ es administrador (Frida Vega)
            bloqueoAccesoAdmin?.classList.add('oculto');
            contenidoCrudPrincipal?.classList.remove('oculto');
            panelAdminUsuarios?.classList.remove('oculto');
            grupoUsuarioDestinoAdmin?.classList.remove('oculto');
            thPropietario?.classList.remove('oculto');
            dbMonitorBox?.classList.remove('oculto');

            if (tituloPrincipalCrud) tituloPrincipalCrud.textContent = '👑 Panel de Administrador';

            await cargarUsuariosParaAdmin();
            await cargarRegistros(inputBusqueda ? inputBusqueda.value : '');
        } else {
            // Modo Usuario: SOLO SUS PROPIAS PRENDAS (sin monitor técnico de BD)
            btnRolUsuario?.classList.add('active');
            btnRolAdmin?.classList.remove('active');
            bloqueoAccesoAdmin?.classList.add('oculto');
            contenidoCrudPrincipal?.classList.remove('oculto');
            panelAdminUsuarios?.classList.add('oculto');
            grupoUsuarioDestinoAdmin?.classList.add('oculto');
            thPropietario?.classList.add('oculto');
            dbMonitorBox?.classList.add('oculto');
            alertaCrud?.classList.add('oculto');

            if (tituloPrincipalCrud) tituloPrincipalCrud.textContent = `👤 Mi Inventario — ${usuarioActivo?.nombre || 'Usuario'}`;
            if (tituloTablaCrud) tituloTablaCrud.innerHTML = `📋 Mis Prendas Guardadas — <strong>${escaparHTML(usuarioActivo?.nombre || 'Usuario')}</strong>`;
            if (labelStatPrendas) labelStatPrendas.textContent = 'Mis Prendas';

            await cargarRegistros(inputBusqueda ? inputBusqueda.value : '');
        }
    };

    // 3. Cargar lista de usuarios registrados (exclusivo de Administrador)
    const cargarUsuariosParaAdmin = async () => {
        if (!esAdmin) return;
        try {
            const resp = await fetch(`${URL_API_PHP}?accion=listar_usuarios&modo=admin`, { credentials: 'same-origin' });
            const json = await resp.json();
            if (!json || !json.exito || !Array.isArray(json.usuarios)) return;

            listaUsuariosCache = json.usuarios;
            if (badgeTotalUsuariosAdmin) {
                badgeTotalUsuariosAdmin.textContent = `👑 Total Usuarios: ${listaUsuariosCache.length}`;
            }

            // Poblar selector de usuario destino en el formulario
            if (selectUsuarioDestinoAdmin) {
                const selActual = usuarioFiltroAdmin > 0 ? usuarioFiltroAdmin : (usuarioActivo?.id || 1);
                selectUsuarioDestinoAdmin.innerHTML = listaUsuariosCache.map(u => `
                    <option value="${Number(u.id)}" ${Number(u.id) === Number(selActual) ? 'selected' : ''}>
                        ${escaparHTML(u.nombre)} (${escaparHTML(u.email)})
                    </option>
                `).join('');
            }

            // Renderizar tarjetas seleccionables de cada usuario
            if (gridUsuariosAdmin) {
                let html = `
                    <button type="button" class="admin-user-pill ${usuarioFiltroAdmin === 0 ? 'selected' : ''}" data-uid="0">
                        <div style="font-weight: 800; font-size: 13.5px;">🌐 Todos los Usuarios</div>
                        <div style="font-size: 11.5px; color: var(--color-texto-secundario); margin-top: 2px;">Vista general completa del sistema</div>
                    </button>
                `;

                html += listaUsuariosCache.map(u => {
                    const isAdm = String(u.rol).toLowerCase() === 'admin';
                    return `
                        <button type="button" class="admin-user-pill ${Number(usuarioFiltroAdmin) === Number(u.id) ? 'selected' : ''}" data-uid="${Number(u.id)}">
                            <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                                <strong style="font-size: 13.5px;">${isAdm ? '👑 ' : '👤 '}${escaparHTML(u.nombre)}</strong>
                                <span class="badge-owner ${isAdm ? 'admin' : ''}">${isAdm ? 'Admin' : 'Usuario'}</span>
                            </div>
                            <div style="font-size: 11px; color: var(--color-texto-secundario); margin-top: 3px;">${escaparHTML(u.email)}</div>
                            <div style="font-size: 11.5px; font-weight: 700; color: #047857; margin-top: 6px;">
                                👗 ${Number(u.total_prendas)} prendas • 📦 ${Number(u.total_stock)} u. • $${Number(u.valor_total).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                        </button>
                    `;
                }).join('');

                gridUsuariosAdmin.innerHTML = html;
            }
        } catch (err) {
            mostrarNotificacion('Error al consultar la lista de usuarios.', 'error');
        }
    };

    if (gridUsuariosAdmin) {
        gridUsuariosAdmin.addEventListener('click', async (e) => {
            const pill = e.target.closest('.admin-user-pill');
            if (!pill) return;
            usuarioFiltroAdmin = Number(pill.dataset.uid || 0);
            await cargarUsuariosParaAdmin();
            await cargarRegistros(inputBusqueda ? inputBusqueda.value : '');
        });
    }

    // 4. Consultar registros desde la API PHP respetando el rol y usuario seleccionado
    const cargarRegistros = async (filtro = '') => {
        if (!usuarioActivo) return;
        let registros = [];

        const params = new URLSearchParams({
            accion: 'listar',
            modo: modoActual,
            q: filtro
        });
        if (modoActual === 'admin' && esAdmin && usuarioFiltroAdmin > 0) {
            params.set('usuario_id', String(usuarioFiltroAdmin));
        }

        try {
            const resp = await fetch(`${URL_API_PHP}?${params.toString()}`, { credentials: 'same-origin' });
            const json = await resp.json();

            if (resp.status === 401) {
                window.location.href = 'login.html?error=acceso_denegado';
                return;
            }
            if (resp.status === 403 || (json && json.acceso_denegado)) {
                mostrarNotificacion(json.mensaje || 'Acceso denegado.', 'error');
                return;
            }

            if (json && json.exito && Array.isArray(json.datos)) {
                registros = json.datos;
            }
        } catch (e) {
            mostrarNotificacion('Error de conexión con el servidor PHP.', 'error');
        }

        // Actualizar encabezados según usuario filtrado en modo Admin
        if (modoActual === 'admin' && esAdmin) {
            const usrSel = listaUsuariosCache.find(u => Number(u.id) === Number(usuarioFiltroAdmin));
            if (usrSel) {
                if (tituloTablaCrud) tituloTablaCrud.innerHTML = `📋 Inventario de: <strong>${escaparHTML(usrSel.nombre)}</strong> (${escaparHTML(usrSel.email)})`;
                if (labelStatPrendas) labelStatPrendas.textContent = `Prendas de ${usrSel.nombre}`;
            } else {
                if (tituloTablaCrud) tituloTablaCrud.innerHTML = `📋 Inventario Global de Todos los Usuarios`;
                if (labelStatPrendas) labelStatPrendas.textContent = 'Registros Totales';
            }
        }

        if (consolaSQL) {
            if (modoActual === 'admin' && esAdmin) {
                consolaSQL.textContent = usuarioFiltroAdmin > 0
                    ? `SQL Ejecutado (Admin) > SELECT * FROM db_sistema_u4.prendas WHERE usuario_id = ${usuarioFiltroAdmin} ORDER BY id DESC;`
                    : `SQL Ejecutado (Admin Global) > SELECT p.*, u.nombre FROM db_sistema_u4.prendas p LEFT JOIN usuarios u ON p.usuario_id = u.id ORDER BY p.id DESC;`;
            } else {
                consolaSQL.textContent = `SQL Ejecutado (Usuario #${usuarioActivo.id}) > SELECT * FROM db_sistema_u4.prendas WHERE usuario_id = ${usuarioActivo.id} ORDER BY id DESC;`;
            }
        }

        registros.sort((a, b) => Number(b.id) - Number(a.id));
        renderizarTablasYEstadisticas(registros);
    };

    const renderizarTablasYEstadisticas = (registros) => {
        registrosActualesCache = [...registros];

        // Poblar el selector rápido de prendas existentes con numeración limpia (#1, #2, #3...)
        const totalRegs = registros.length;
        if (selectPrendaExistente) {
            const valorActualSel = inputId ? String(inputId.value || '') : '';
            const iconosCat = { Superior: '👕', Inferior: '👖', Calzado: '👟', Abrigo: '🧥', Accesorio: '💍' };
            let opcionesHtml = `<option value="">➕ Registrar una prenda nueva</option>`;
            registros.forEach((r, idx) => {
                const numLista = totalRegs - idx;
                const ic = iconosCat[r.categoria] || '👗';
                const extraDueño = (modoActual === 'admin' && esAdmin && r.propietario_nombre) ? ` [${r.propietario_nombre}]` : '';
                opcionesHtml += `<option value="${Number(r.id)}">#${numLista} ${ic} ${escaparHTML(r.nombre)}${escaparHTML(extraDueño)} — $${Number(r.precio).toFixed(2)} (${Number(r.stock)} u.)</option>`;
            });
            selectPrendaExistente.innerHTML = opcionesHtml;
            if (valorActualSel && registros.some(r => String(r.id) === valorActualSel)) {
                selectPrendaExistente.value = valorActualSel;
            }
        }

        const mostrarColPropietario = (modoActual === 'admin' && esAdmin);
        let sumaStock = 0;
        let sumaValor = 0;
        registros.forEach(r => {
            sumaStock += Number(r.stock || 0);
            sumaValor += Number(r.precio || 0) * Number(r.stock || 0);
        });

        if (statTotalPrendas) statTotalPrendas.textContent = `${registros.length} prendas`;
        if (statTotalStock) statTotalStock.textContent = `${sumaStock} unidades`;
        if (statValorTotal) statValorTotal.textContent = `$${sumaValor.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN`;

        if (tbodyPrendas) {
            if (registros.length === 0) {
                tbodyPrendas.innerHTML = `
                    <tr>
                        <td colspan="${mostrarColPropietario ? 9 : 8}" style="text-align: center; padding: 26px; color: var(--color-texto-secundario);">
                            ${mostrarColPropietario
                                ? 'Este usuario aún no ha registrado prendas en su inventario.'
                                : 'Aún no tienes prendas registradas en tu inventario personal. ¡Usa el formulario de la izquierda para agregar la primera!'}
                        </td>
                    </tr>
                `;
            } else {
                tbodyPrendas.innerHTML = registros.map((fila, idx) => {
                    const numVisible = totalRegs - idx;
                    const esPropietarioAdmin = String(fila.propietario_rol || '').toLowerCase() === 'admin';
                    const colPropietario = mostrarColPropietario
                        ? `<td><span class="badge-owner ${esPropietarioAdmin ? 'admin' : ''}">${esPropietarioAdmin ? '👑 ' : '👤 '}${escaparHTML(fila.propietario_nombre || 'Usuario')}</span></td>`
                        : '';
                    return `
                        <tr>
                            <td><strong>#${numVisible}</strong></td>
                            ${colPropietario}
                            <td>
                                <strong>${escaparHTML(fila.nombre)}</strong>
                                <div style="font-size: 11px; color: var(--color-texto-secundario);">
                                    Perfil: ${escaparHTML(fila.genero || 'Mujer')}
                                </div>
                            </td>
                            <td><span class="badge-cat">${escaparHTML(fila.categoria)}</span></td>
                            <td style="max-width: 240px; line-height: 1.35;">${escaparHTML(fila.descripcion)}</td>
                            <td><strong>$${Number(fila.precio).toFixed(2)}</strong></td>
                            <td>${Number(fila.stock)} u.</td>
                            <td style="font-size: 12px; color: var(--color-texto-secundario);">${escaparHTML(fila.fecha_creacion)}</td>
                            <td>
                                <div class="acciones-cell">
                                    <button type="button" class="btn-crud-edit" data-accion="editar" data-id="${Number(fila.id)}">
                                        ✏️ Editar
                                    </button>
                                    <button type="button" class="btn-crud-delete" data-accion="eliminar" data-id="${Number(fila.id)}" data-nombre="${escaparHTML(fila.nombre)}">
                                        🗑️ Eliminar
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
            }
        }

        if (tbodyRawDB) {
            const ordenAsc = [...registros].sort((a, b) => Number(a.id) - Number(b.id));
            tbodyRawDB.innerHTML = ordenAsc.map(fila => `
                <tr>
                    <td style="color: #FBBF24; font-weight: 700;">${Number(fila.id)}</td>
                    <td style="color: #A78BFA; font-weight: 700;">${Number(fila.usuario_id || 1)}</td>
                    <td>${escaparHTML(fila.nombre)}</td>
                    <td><span style="color: #34D399;">'${escaparHTML(fila.categoria)}'</span></td>
                    <td>${escaparHTML(fila.descripcion)}</td>
                    <td style="color: #60A5FA;">${Number(fila.precio).toFixed(2)}</td>
                    <td style="color: #F472B6;">${Number(fila.stock)}</td>
                    <td>'${escaparHTML(fila.genero || 'Mujer')}'</td>
                    <td style="color: #94A3B8;">${escaparHTML(fila.fecha_creacion)}</td>
                </tr>
            `).join('');
        }
    };

    const activarModoEdicion = (registro) => {
        inputId.value = registro.id;
        if (selectPrendaExistente) selectPrendaExistente.value = String(registro.id);
        inputNombre.value = registro.nombre;
        inputCategoria.value = registro.categoria;
        inputGenero.value = registro.genero || 'Mujer';
        inputDescripcion.value = registro.descripcion;
        inputPrecio.value = Number(registro.precio).toFixed(2);
        inputStock.value = registro.stock;

        tituloFormulario.textContent = `✏️ Modificando: ${registro.nombre}`;
        textoModoEdicion.textContent = `Editando prenda: ${registro.nombre}`;
        bannerModoEdicion.classList.remove('oculto');
        btnSubmit.textContent = `💾 Guardar Cambios`;
        inputNombre.focus();
    };

    const salirModoEdicion = () => {
        if (!formCrud) return;
        formCrud.reset();
        inputId.value = '';
        if (selectPrendaExistente) selectPrendaExistente.value = '';
        inputPrecio.value = '450.00';
        inputStock.value = '1';
        if (inputGenero && usuarioActivo?.genero) {
            inputGenero.value = (String(usuarioActivo.genero).toLowerCase() === 'hombre') ? 'Hombre' : 'Mujer';
        }
        tituloFormulario.textContent = '🛠️ Gestionar Prenda (Modificar o Registrar)';
        bannerModoEdicion.classList.add('oculto');
        btnSubmit.textContent = '➕ Insertar Registro';
    };

    if (selectPrendaExistente) {
        selectPrendaExistente.addEventListener('change', () => {
            const idSel = selectPrendaExistente.value;
            if (!idSel) {
                salirModoEdicion();
                return;
            }
            const encontrada = registrosActualesCache.find(r => String(r.id) === String(idSel));
            if (encontrada) {
                activarModoEdicion(encontrada);
            }
        });
    }

    if (btnCancelarEdicion) {
        btnCancelarEdicion.addEventListener('click', salirModoEdicion);
    }

    // Eventos de pestañas de Roles
    if (btnRolUsuario) {
        btnRolUsuario.addEventListener('click', () => cambiarModoRol('usuario'));
    }
    if (btnRolAdmin) {
        btnRolAdmin.addEventListener('click', () => cambiarModoRol('admin'));
    }
    if (btnVolverAMiCrud) {
        btnVolverAMiCrud.addEventListener('click', () => cambiarModoRol('usuario'));
    }

    // Envío del formulario: Create o Update
    if (formCrud) {
        formCrud.addEventListener('submit', async (e) => {
            e.preventDefault();

            const idEdicion = inputId.value.trim();
            const datos = {
                modo: modoActual,
                id: idEdicion ? Number(idEdicion) : undefined,
                nombre: inputNombre.value.trim(),
                categoria: inputCategoria.value,
                genero: inputGenero.value,
                descripcion: inputDescripcion.value.trim(),
                precio: parseFloat(inputPrecio.value) || 0,
                stock: parseInt(inputStock.value, 10) || 1
            };

            if (modoActual === 'admin' && esAdmin && selectUsuarioDestinoAdmin && !idEdicion) {
                datos.usuario_id = Number(selectUsuarioDestinoAdmin.value);
            }

            if (!datos.nombre || !datos.descripcion) {
                mostrarNotificacion('Por favor completa todos los campos obligatorios.', 'error');
                return;
            }

            const accion = idEdicion === '' ? 'crear' : 'actualizar';
            try {
                const resp = await fetch(`${URL_API_PHP}?accion=${accion}`, {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
                const res = await resp.json();
                mostrarNotificacion(res.mensaje, res.exito ? 'exito' : 'error');
            } catch (err) {
                mostrarNotificacion('Error al conectar con la base de datos.', 'error');
            }

            salirModoEdicion();
            if (modoActual === 'admin' && esAdmin) {
                await cargarUsuariosParaAdmin();
            }
            await cargarRegistros(inputBusqueda ? inputBusqueda.value : '');
        });
    }

    // Delegación de eventos en la tabla (Editar / Eliminar)
    if (tbodyPrendas) {
        tbodyPrendas.addEventListener('click', async (e) => {
            const btnEditar = e.target.closest('button[data-accion="editar"]');
            const btnEliminar = e.target.closest('button[data-accion="eliminar"]');

            if (btnEditar) {
                const idBuscar = Number(btnEditar.dataset.id);
                try {
                    const resp = await fetch(`${URL_API_PHP}?accion=obtener&modo=${modoActual}&id=${idBuscar}`, { credentials: 'same-origin' });
                    const json = await resp.json();
                    if (json.exito && json.datos) {
                        activarModoEdicion(json.datos);
                    } else {
                        mostrarNotificacion(json.mensaje || 'No tienes permiso para editar este registro.', 'error');
                    }
                } catch (err) {}
            }

            if (btnEliminar) {
                const idEliminar = Number(btnEliminar.dataset.id);
                const nombrePrenda = btnEliminar.dataset.nombre || '';
                const confirmado = confirm(`⚠️ Confirmación de Eliminación\n\n¿Estás seguro(a) de que deseas eliminar permanentemente "${nombrePrenda}" de tu inventario?`);
                if (!confirmado) return;

                try {
                    const resp = await fetch(`${URL_API_PHP}?accion=eliminar`, {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: idEliminar, modo: modoActual })
                    });
                    const res = await resp.json();
                    mostrarNotificacion(res.mensaje, res.exito ? 'exito' : 'error');
                } catch (err) {
                    mostrarNotificacion('Error al eliminar en la base de datos.', 'error');
                }

                if (Number(inputId.value) === idEliminar) {
                    salirModoEdicion();
                }

                if (modoActual === 'admin' && esAdmin) {
                    await cargarUsuariosParaAdmin();
                }
                await cargarRegistros(inputBusqueda ? inputBusqueda.value : '');
            }
        });
    }

    if (inputBusqueda) {
        inputBusqueda.addEventListener('input', () => {
            cargarRegistros(inputBusqueda.value);
        });
    }

    // Iniciar verificando sesión y rol
    verificarSesionYArrancar();
});
