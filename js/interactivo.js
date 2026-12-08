/**
 * SmartWardrobe AI - Módulo de Interactividad y Probador Virtual (Unidad 3)
 * Cumple con:
 * 1. Event Listeners para clics (click), cambios de campo (change / input) y teclas (keyup).
 * 2. Manipulación de nodos del DOM: agregar y eliminar prendas con persistencia en localStorage.
 * 3. PROBADOR VIRTUAL: Silueta gráfica base (Top y Licra / Short) que invita a tomarse/subir su foto real.
 * 4. COMBINACIONES INTELIGENTES: Algoritmo de afinidad semántica por COMPROMISO y CLIMA (incluye Accesorios y Abrigos).
 *    Si es Descanso -> Loungewear/Confort (NUNCA traje formal).
 *    Si es Oficina -> Formal ejecutivo.
 *    Si es Gimnasio -> Deportivo.
 *    Si es Frío/Lluvia -> Incluye Abrigo y Calzado cerrado obligatoriamente.
 * 5. RECOMENDACIÓN DE ESTILO DINÁMICA: Sincronizada en tiempo real con el clima, compromiso y clóset.
 * 6. Dimensiones 100% responsivas sin recortes en ningún dispositivo.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicializar Gestor de Clóset (Prendas en localStorage y listas del DOM)
    inicializarGestorCloset();

    // 2. Inicializar Foto Base del Usuario (Silueta / Foto Real en Top y Licra o Short)
    inicializarFotoBaseUsuario();

    // 3. Inicializar Probador Virtual Dinámico
    inicializarProbadorVirtual();

    // 4. Inicializar Control de Compromisos y Recomendación de Estilo Inteligente
    inicializarCompromisosYEstilo();

    // 5. Inicializar Toggles de Secciones y Alertas
    inicializarTogglesSecciones();

    // 6. Inicializar Asistente y Modal de Soporte Técnico en Tiempo Real
    inicializarSoporteInteractivo();

    // 7. Perfil de Usuario
    inicializarPerfilUsuario();

    // 8. Inicializar los 3 Modos del Probador (Ahora, Planificar para más al rato, Manual)
    inicializarTresModosProbador();

    // 9. Sincronizar sesión y prendas REALES desde la base de datos MariaDB (aislamiento total por usuario)
    sincronizarClosetDesdeServidorBD();
});

/* ==========================================================================
   UTILIDAD: DETECCIÓN DE GÉNERO POR NOMBRE O PREFERENCIA
   ========================================================================== */
function detectarGeneroUsuario() {
    // 1. Revisar si existe preferencia explícita activa en smartwardrobe_genero
    const prefGuardada = localStorage.getItem('smartwardrobe_genero');
    if (prefGuardada && (prefGuardada === 'hombre' || prefGuardada === 'mujer')) {
        return prefGuardada;
    }

    // 2. Si la sesión activa corresponde a Frida (femenina), forzar silueta de mujer
    const emailActivo = (localStorage.getItem('smartwardrobe_usuario_activo') || localStorage.getItem('smartwardrobe_email') || '').toLowerCase();
    if (emailActivo.includes('frida') || emailActivo === 'fridavega08@gmail.com') {
        return 'mujer';
    }

    // 3. Revisar en smartwardrobe_usuarios
    try {
        const raw = localStorage.getItem('smartwardrobe_usuarios');
        if (raw) {
            const usuarios = JSON.parse(raw);
            if (usuarios[emailActivo] && (usuarios[emailActivo].genero === 'hombre' || usuarios[emailActivo].genero === 'mujer')) {
                return usuarios[emailActivo].genero;
            }
        }
    } catch (e) {}

    const nombreCompleto = localStorage.getItem('smartwardrobe_nombre') || '';
    if (!nombreCompleto) return 'mujer';

    const primerNombre = nombreCompleto.trim().split(' ')[0].toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const nombresFemeninos = [
        'frida', 'ana', 'maria', 'sofia', 'citlali', 'valeria', 'daniela', 'paola',
        'camila', 'andrea', 'fernanda', 'mariana', 'lucia', 'carla', 'diana', 'laura',
        'patricia', 'elena', 'monica', 'gabriela', 'alejandra', 'citlally', 'citlalli',
        'xochitl', 'itzel', 'guadalupe', 'carmen', 'rosa', 'isabel', 'natalia', 'ximena'
    ];

    const nombresMasculinos = [
        'juan', 'carlos', 'pedro', 'luis', 'jose', 'jorge', 'miguel', 'david',
        'alejandro', 'fernando', 'manuel', 'roberto', 'ricardo', 'daniel', 'eduardo',
        'diego', 'javier', 'mario', 'angel', 'hector', 'sergio', 'raul', 'antonio'
    ];

    if (nombresFemeninos.includes(primerNombre)) return 'mujer';
    if (nombresMasculinos.includes(primerNombre)) return 'hombre';

    if (primerNombre.endsWith('a') && primerNombre !== 'luca') return 'mujer';
    if (primerNombre.endsWith('o') || primerNombre.endsWith('r') || primerNombre.endsWith('s')) return 'hombre';

    return 'mujer';
}

/* ==========================================================================
   CATÁLOGOS SEPARADOS POR GÉNERO (GARANTÍA 100% DE INDEPENDENCIA)
   ========================================================================== */
const FAVORITOS_FEMENINOS_FRIDA = [
    {
        titulo: "Look Universitario Elegante / Tailored (Opción #3 de 3 • Colección #4)",
        detalle: "Top con tirantes lunares + Pantalon de vestir negro",
        detalleCompleto: "Top con tirantes lunares + Pantalon de vestir negro + Zapatos de tacón stiletto negros + Chaleco blazer rosa + Antifaz satinado de relajación",
        compromiso: "clases",
        firma: "topcontiranteslunares|pantalondevestirnegro|zapatosdetaconstilettonegros|chalecoblazerrosa|antifazsatinadoderelajacion"
    },
    {
        titulo: "Look Universitario Clásico / Formal (Opción #2 de 3 • Colección #1)",
        detalle: "Blusa de manga larga naranja + Pantalon de vestir negro",
        detalleCompleto: "Blusa de manga larga naranja + Pantalon de vestir negro + Zapatos de tacón stiletto negros + Chaleco blazer rosa + Antifaz satinado de relajación",
        compromiso: "clases",
        firma: "blusademangalarganaranja|pantalondevestirnegro|zapatosdetaconstilettonegros|chalecoblazerrosa|antifazsatinadoderelajacion"
    }
];

/* ==========================================================================
   1. GESTOR DE CLÓSET: PRENDAS EN BASE DE DATOS Y LOCALSTORAGE POR USUARIO
   ========================================================================== */

function sincronizarDatosConUsuarioActivo(tipo, valor) {
    try {
        const emailActivo = localStorage.getItem('smartwardrobe_usuario_activo') || localStorage.getItem('smartwardrobe_email');
        if (!emailActivo) return;
        const raw = localStorage.getItem('smartwardrobe_usuarios');
        if (!raw) return;
        const usuarios = JSON.parse(raw);
        const k = emailActivo.toLowerCase();
        if (usuarios[k]) {
            if (tipo === 'prendas') usuarios[k].prendas = valor;
            if (tipo === 'favoritos') usuarios[k].favoritos = valor;
            if (tipo === 'foto') usuarios[k].fotoBase = valor;
            localStorage.setItem('smartwardrobe_usuarios', JSON.stringify(usuarios));
        }
    } catch (e) {}
}

function obtenerClavePrendasPorGenero() {
    const emailActivo = (localStorage.getItem('smartwardrobe_usuario_activo') || localStorage.getItem('smartwardrobe_email') || '').toLowerCase().trim();
    if (emailActivo) {
        return `smartwardrobe_prendas_usr_${emailActivo}`;
    }
    const gen = detectarGeneroUsuario();
    return (gen === 'hombre') ? 'smartwardrobe_prendas_hombre' : 'smartwardrobe_prendas_mujer';
}

function obtenerClaveFavoritosPorGenero() {
    const emailActivo = (localStorage.getItem('smartwardrobe_usuario_activo') || localStorage.getItem('smartwardrobe_email') || '').toLowerCase().trim();
    if (emailActivo) {
        return `smartwardrobe_favoritos_usr_${emailActivo}`;
    }
    const gen = detectarGeneroUsuario();
    return (gen === 'hombre') ? 'smartwardrobe_favoritos_hombre' : 'smartwardrobe_favoritos_mujer';
}

function obtenerPrendasGuardadas() {
    const clave = obtenerClavePrendasPorGenero();

    const data = localStorage.getItem(clave);
    if (data !== null) {
        try {
            const arr = JSON.parse(data);
            if (Array.isArray(arr)) {
                return arr;
            }
        } catch (e) {}
    }

    return [];
}

/**
 * Sincroniza sesión activa y prendas REALES del usuario desde MariaDB (db_sistema_u4)
 * Garantiza que cada usuario (hombre o mujer) vea ÚNICAMENTE sus propias prendas guardadas
 * y que nunca aparezcan prendas ficticias ni de otros usuarios.
 */
async function sincronizarClosetDesdeServidorBD() {
    try {
        const resAuth = await fetch('backend/auth.php?accion=estado', { credentials: 'same-origin' });
        if (!resAuth.ok) return;
        const authData = await resAuth.json();
        if (!authData || !authData.autenticado || !authData.usuario) return;

        const usr = authData.usuario;
        const emailNorm = (usr.email || '').toLowerCase().trim();
        const generoReal = (String(usr.genero || 'mujer').toLowerCase() === 'hombre') ? 'hombre' : 'mujer';

        localStorage.setItem('smartwardrobe_usuario_activo', emailNorm);
        localStorage.setItem('smartwardrobe_usuario_id', String(usr.id));
        localStorage.setItem('smartwardrobe_nombre', usr.nombre || 'Usuario');
        localStorage.setItem('smartwardrobe_email', usr.email || '');
        localStorage.setItem('smartwardrobe_genero', generoReal);
        localStorage.setItem('smartwardrobe_rol', usr.rol || 'cliente');

        const userNameSpan = document.getElementById('userNameSpan');
        if (userNameSpan && usr.nombre) {
            userNameSpan.textContent = usr.nombre.split(' ')[0];
        }

        // Consultar las prendas EXCLUSIVAS de este usuario en MariaDB
        const resLista = await fetch('backend/api_crud.php?accion=listar&modo=usuario', { credentials: 'same-origin' });
        if (!resLista.ok) return;
        const listaData = await resLista.json();
        if (listaData && listaData.exito && Array.isArray(listaData.datos)) {
            const prendasBD = listaData.datos.map(p => ({
                id: Number(p.id),
                nombre: p.nombre,
                categoria: p.categoria || 'Superior',
                descripcion: p.descripcion || '',
                precio: Number(p.precio || 0),
                stock: Number(p.stock || 1),
                genero: p.genero || (generoReal === 'hombre' ? 'Hombre' : 'Mujer')
            }));

            const claveUsr = obtenerClavePrendasPorGenero();
            localStorage.setItem(claveUsr, JSON.stringify(prendasBD));
            localStorage.setItem('smartwardrobe_prendas', JSON.stringify(prendasBD));
            sincronizarDatosConUsuarioActivo('prendas', prendasBD);

            // Re-renderizar toda la interfaz con los datos reales de MariaDB
            if (typeof window.recargarPrendasEnDOM === 'function') {
                window.recargarPrendasEnDOM();
            }
            if (typeof renderizarListaFavoritos === 'function') {
                renderizarListaFavoritos();
            }
            window.dispatchEvent(new CustomEvent('smartwardrobe_actualizacion_total'));
        }
    } catch (e) {
        console.warn('Sincronización inicial con BD en segundo plano:', e);
    }
}

function guardarPrendasGuardadas(prendas) {
    const clave = obtenerClavePrendasPorGenero();
    localStorage.setItem(clave, JSON.stringify(prendas));
    localStorage.setItem('smartwardrobe_prendas', JSON.stringify(prendas));
    sincronizarDatosConUsuarioActivo('prendas', prendas);
}

function inicializarGestorCloset() {
    const inputPrenda = document.getElementById('inputPrenda');
    const selectCategoria = document.getElementById('selectCategoria');
    const btnAgregar = document.getElementById('btnAgregarPrenda');
    const listaPrendas = document.getElementById('listaPrendas');
    const contadorPrendas = document.getElementById('contadorPrendas');
    const busquedaPrenda = document.getElementById('busquedaPrenda');
    const filterButtons = document.querySelectorAll('.btn-filtro');

    if (!listaPrendas) return;

    const iconosPorCategoria = {
        'Superior': '👕',
        'Inferior': '👖',
        'Calzado': '👟',
        'Abrigo': '🧥',
        'Accesorio': '💍'
    };

    const actualizarContador = () => {
        if (!contadorPrendas) return;
        const total = listaPrendas.querySelectorAll('.item-prenda:not(.oculto)').length;
        contadorPrendas.textContent = `${total} prenda${total !== 1 ? 's' : ''}`;
    };

    const renderizarPrendaEnDOM = (prenda, alInicio = true) => {
        const icono = iconosPorCategoria[prenda.categoria] || '👗';
        const li = document.createElement('li');
        li.className = 'item-prenda';
        li.dataset.categoria = prenda.categoria.toLowerCase();
        li.dataset.id = prenda.id;

        li.innerHTML = `
            <div class="item-prenda-info">
                <span class="badge-tag">${icono} ${prenda.categoria}</span>
                <span><strong>${escapeHTML(prenda.nombre)}</strong></span>
            </div>
            <button class="btn-eliminar-prenda" title="Eliminar del clóset" aria-label="Eliminar ${escapeHTML(prenda.nombre)}">
                🗑️
            </button>
        `;

        if (alInicio) {
            listaPrendas.prepend(li);
        } else {
            listaPrendas.appendChild(li);
        }
    };

    const cargarPrendasIniciales = () => {
        listaPrendas.innerHTML = '';
        const prendas = obtenerPrendasGuardadas();
        if (prendas.length === 0) {
            listaPrendas.innerHTML = `<li class="empty-state">Tu clóset está vacío. ¡Agrega tus prendas arriba!</li>`;
        } else {
            prendas.forEach(p => renderizarPrendaEnDOM(p, false));
        }
        actualizarContador();
    };

    window.recargarPrendasEnDOM = cargarPrendasIniciales;

    const mostrarAvisoErrorPrenda = (mensaje) => {
        if (!inputPrenda) return;
        inputPrenda.focus();
        inputPrenda.classList.add('invalido');
        setTimeout(() => inputPrenda.classList.remove('invalido'), 2500);

        const msgEl = document.getElementById('errorPrendaMsg');
        if (msgEl) {
            msgEl.textContent = mensaje;
            msgEl.classList.remove('oculto');
            setTimeout(() => msgEl.classList.add('oculto'), 4000);
        }
    };

    if (inputPrenda) {
        inputPrenda.addEventListener('input', () => {
            const msgEl = document.getElementById('errorPrendaMsg');
            if (msgEl) msgEl.classList.add('oculto');
            inputPrenda.classList.remove('invalido');
        });
    }

    const agregarPrenda = async () => {
        if (!inputPrenda) return;
        const nombre = inputPrenda.value.trim();
        const categoria = selectCategoria ? selectCategoria.value : 'Superior';
        const generoActual = detectarGeneroUsuario();

        // 1. Caso Incorrecto: campo vacío o con solo espacios ("   ")
        if (!nombre) {
            mostrarAvisoErrorPrenda('⚠️ El nombre no puede estar vacío ni contener solo espacios.');
            return;
        }

        // 2. Caso Incorrecto: solo caracteres especiales o símbolos sin sentido ("###", "...", "$$$") o sin letras coherentes
        const tieneLetras = /[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(nombre);
        const esSoloSimbolos = /^[^a-zA-ZáéíóúÁÉÍÓÚñÑ0-9]+$/.test(nombre);
        if (!tieneLetras || esSoloSimbolos || nombre.length < 3) {
            mostrarAvisoErrorPrenda('⚠️ Nombre inválido. No se permiten solo caracteres especiales ("###"). Sigue la fórmula (ej. "Blusa manga corta negra").');
            return;
        }

        // 3. Validación de Género: Para hombres no se permiten vestidos, faldas ni tops
        if (generoActual === 'hombre') {
            const nLower = nombre.toLowerCase();
            const esIncompatibleHombre = (
                nLower.includes('vestido') ||
                nLower.includes('falda') ||
                /\btops?\b/i.test(nLower) ||
                nLower.includes('crop') ||
                nLower.includes('blusa') ||
                nLower.includes('corset')
            );
            if (esIncompatibleHombre) {
                mostrarAvisoErrorPrenda('⚠️ Para hombres no se usan vestidos, faldas ni tops. Usa playeras, camisas o sudaderas.');
                return;
            }
        }

        const generoTextoBD = (generoActual === 'hombre') ? 'Hombre' : 'Mujer';
        const precioEstimado = (typeof calcularPrecioPrendaIndividual === 'function')
            ? calcularPrecioPrendaIndividual(nombre, categoria)
            : 350.00;

        let idFinal = Date.now();
        try {
            const resp = await fetch('backend/api_crud.php?accion=crear', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    modo: 'usuario',
                    nombre: nombre,
                    categoria: categoria,
                    descripcion: `${nombre} registrada en el guardarropa`,
                    precio: precioEstimado,
                    stock: 1,
                    genero: generoTextoBD
                })
            });
            if (resp.ok) {
                const resJson = await resp.json();
                if (resJson && resJson.exito && resJson.id) {
                    idFinal = Number(resJson.id);
                }
            }
        } catch (err) {
            console.warn('No se pudo insertar en BD inmediatamente:', err);
        }

        const nuevaPrenda = {
            id: idFinal,
            nombre: nombre,
            categoria: categoria,
            precio: precioEstimado,
            stock: 1,
            genero: generoTextoBD
        };

        const prendas = obtenerPrendasGuardadas();
        prendas.unshift(nuevaPrenda);
        guardarPrendasGuardadas(prendas);

        const emptyState = listaPrendas.querySelector('.empty-state');
        if (emptyState) emptyState.remove();

        renderizarPrendaEnDOM(nuevaPrenda, true);

        inputPrenda.value = '';
        inputPrenda.focus();
        actualizarContador();

        // ⚡ Notificar actualización inmediata
        window.dispatchEvent(new CustomEvent('smartwardrobe_actualizacion_total'));
    };

    if (btnAgregar) {
        btnAgregar.addEventListener('click', (e) => {
            e.preventDefault();
            agregarPrenda();
        });
    }

    if (inputPrenda) {
        inputPrenda.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                agregarPrenda();
            }
        });
    }

    listaPrendas.addEventListener('click', async (e) => {
        const btnEliminar = e.target.closest('.btn-eliminar-prenda');
        if (btnEliminar) {
            const item = btnEliminar.closest('.item-prenda');
            if (item) {
                const idRaw = item.dataset.id;
                const idPrenda = Number(idRaw);
                const nombrePrendaDOM = (item.querySelector('strong')?.textContent || '').trim();

                // 1. Eliminar también en la Base de Datos MariaDB (db_sistema_u4.prendas)
                if (!isNaN(idPrenda) && idPrenda > 0) {
                    try {
                        await fetch('backend/api_crud.php?accion=eliminar', {
                            method: 'POST',
                            credentials: 'same-origin',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: idPrenda, modo: 'usuario' })
                        });
                    } catch (err) {
                        console.warn('Aviso al eliminar en BD:', err);
                    }
                }

                // 2. Eliminar de localStorage comparando de forma segura por ID o nombre
                let prendas = obtenerPrendasGuardadas();
                const antes = prendas.length;
                prendas = prendas.filter(p => String(p.id) !== String(idRaw));
                if (prendas.length === antes && nombrePrendaDOM) {
                    let yaEliminada = false;
                    prendas = prendas.filter(p => {
                        if (!yaEliminada && (p.nombre || '').trim().toLowerCase() === nombrePrendaDOM.toLowerCase()) {
                            yaEliminada = true;
                            return false;
                        }
                        return true;
                    });
                }
                guardarPrendasGuardadas(prendas);

                item.style.opacity = '0';
                item.style.transform = 'translateX(20px)';
                setTimeout(() => {
                    item.remove();
                    actualizarContador();
                    if (listaPrendas.querySelectorAll('.item-prenda').length === 0) {
                        listaPrendas.innerHTML = `<li class="empty-state">Tu clóset está vacío. ¡Agrega tu primera prenda arriba!</li>`;
                    }
                    window.dispatchEvent(new CustomEvent('smartwardrobe_actualizacion_total'));
                }, 180);
            }
        }
    });

    const btnVaciar = document.getElementById('btnVaciarCloset');
    if (btnVaciar) {
        btnVaciar.addEventListener('click', async () => {
            if (confirm('¿Deseas vaciar todo tu clóset para agregar tus prendas y accesorios desde cero?')) {
                const actuales = obtenerPrendasGuardadas();
                for (const p of actuales) {
                    const idNum = Number(p.id);
                    if (!isNaN(idNum) && idNum > 0) {
                        try {
                            await fetch('backend/api_crud.php?accion=eliminar', {
                                method: 'POST',
                                credentials: 'same-origin',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ id: idNum, modo: 'usuario' })
                            });
                        } catch (err) {}
                    }
                }
                guardarPrendasGuardadas([]);
                guardarFavoritosStorage([]);
                cargarPrendasIniciales();
                actualizarTodoElProbador();
                if (typeof renderizarListaFavoritos === 'function') {
                    renderizarListaFavoritos();
                }
                window.dispatchEvent(new CustomEvent('smartwardrobe_actualizacion_total'));
                mostrarNotificacionProbador('🗑️ Clóset vaciado. Tu probador virtual está limpio y listo para tus prendas.');
            }
        });
    }

    if (busquedaPrenda) {
        const filtrarEnVivo = () => {
            const query = busquedaPrenda.value.trim().toLowerCase();
            const items = listaPrendas.querySelectorAll('.item-prenda');

            items.forEach(item => {
                const texto = item.textContent.toLowerCase();
                if (texto.includes(query)) {
                    item.classList.remove('oculto');
                } else {
                    item.classList.add('oculto');
                }
            });
            actualizarContador();
        };

        busquedaPrenda.addEventListener('input', filtrarEnVivo);
        busquedaPrenda.addEventListener('keyup', filtrarEnVivo);
    }

    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filtro = btn.dataset.filtro.toLowerCase();
            const items = listaPrendas.querySelectorAll('.item-prenda');

            items.forEach(item => {
                const categoriaItem = (item.dataset.categoria || '').toLowerCase();
                if (filtro === 'todos' || categoriaItem === filtro) {
                    item.classList.remove('oculto');
                } else {
                    item.classList.add('oculto');
                }
            });
            actualizarContador();
        });
    });

    cargarPrendasIniciales();

    // Actualizar dinámicamente el placeholder de la fórmula según la categoría seleccionada
    const inPrenda = document.getElementById('inputPrenda');

    function actualizarPlaceholderFormula() {
        if (!selectCategoria || !inPrenda) return;
        const genero = detectarGeneroUsuario();
        const placeholdersPorCategoria = (genero === 'hombre') ? {
            'Superior': 'Fórmula: [Camisa, Playera, Sudadera, Pijama] + [Corte/Estilo] + [Color]',
            'Inferior': 'Fórmula: [Pantalón de vestir, Jeans, Pants, Joggers, Pijama, Short] + [Color]',
            'Calzado': 'Fórmula: [Tenis, Mocasines, Oxford, Pantuflas, Chanclas] + [Color]',
            'Abrigo': 'Fórmula: [Saco, Blazer, Chamarra, Sudadera, Bata de descanso] + [Color]',
            'Accesorio': 'Fórmula: [Reloj, Mochila, Portafolio, Lentes, Gorra, Antifaz] + [Color]'
        } : {
            'Superior': 'Fórmula: [Blusa, Playera, Top, Camisa, Sudadera, Pijama] + [Corte] + [Color]',
            'Inferior': 'Fórmula: [Falda, Pantalón sastre, Jeans, Pants, Pijama, Short] + [Color]',
            'Calzado': 'Fórmula: [Tacones, Tenis, Sandalias, Botas, Pantuflas, Chanclas] + [Color]',
            'Abrigo': 'Fórmula: [Blazer, Abrigo, Saco, Chamarra, Sudadera, Cardigan, Bata] + [Color]',
            'Accesorio': 'Fórmula: [Bolso, Collar, Aretes, Reloj, Lentes, Antifaz] + [Color]'
        };
        inPrenda.placeholder = placeholdersPorCategoria[selectCategoria.value] || 'Fórmula: [Tipo de Prenda] + [Corte o Detalle] + [Color o Material]';
    }

    window.actualizarEjemplosFormula = actualizarPlaceholderFormula;

    if (selectCategoria) {
        selectCategoria.addEventListener('change', actualizarPlaceholderFormula);
    }
    actualizarPlaceholderFormula();
}

/* ==========================================================================
   2. FOTO BASE DEL USUARIO (SILUETA GRÁFICA / FOTO REAL EN TOP/LICRA O SHORT)
   ========================================================================== */
let streamCamaraGlobal = null;

function inicializarFotoBaseUsuario() {
    const imgOutfitUser = document.getElementById('imgOutfitUser');
    const contenedorAvatarBase = document.getElementById('contenedorAvatarBase') || document.getElementById('contenedorSiluetaBase');
    const imgAvatarBase = document.getElementById('imgAvatarBase');
    const badgeSiluetaGuia = document.getElementById('badgeSiluetaGuia');
    const btnAbrirCamara = document.getElementById('btnAbrirCamaraBase');
    const btnSubirFoto = document.getElementById('btnSubirFotoBase');
    const btnRestaurarFoto = document.getElementById('btnRestaurarFotoBase');
    const inputArchivo = document.getElementById('inputFotoBaseArchivo');
    const modalCamara = document.getElementById('modalCamara');
    const btnCerrarCamara = document.getElementById('btnCerrarModalCamara');
    const btnCancelarCamara = document.getElementById('btnCancelarCamara');
    const btnDispararCamara = document.getElementById('btnDispararCamara');
    const videoCamara = document.getElementById('videoCamaraEnVivo');
    const canvasCaptura = document.getElementById('canvasCapturaFoto');

    // 1. Aplicar estado visual: Avatar Ilustrado Real (Hombre o Mujer) o Foto Real del Usuario
    const aplicarFotoBase = () => {
        const fotoGuardada = localStorage.getItem('smartwardrobe_foto_perfil_base');
        const genero = detectarGeneroUsuario();

        if (fotoGuardada) {
            // Usuario subió su foto real
            if (imgOutfitUser) {
                imgOutfitUser.src = fotoGuardada;
                imgOutfitUser.classList.remove('oculto');
            }
            if (contenedorAvatarBase) {
                contenedorAvatarBase.classList.add('oculto');
            }
            if (badgeSiluetaGuia) {
                badgeSiluetaGuia.textContent = "✅ Tu Foto Base Calibrada • Proyectando prendas sobre ti";
            }
        } else {
            // Mostrar avatar ilustrado según género del usuario
            if (imgOutfitUser) {
                imgOutfitUser.classList.add('oculto');
            }
            if (contenedorAvatarBase) {
                contenedorAvatarBase.classList.remove('oculto');
            }
            if (imgAvatarBase) {
                if (genero === 'hombre') {
                    imgAvatarBase.src = 'assets/images/avatar-hombre.png';
                    imgAvatarBase.alt = 'Avatar Base Masculino (Short)';
                } else {
                    imgAvatarBase.src = 'assets/images/avatar-mujer.png';
                    imgAvatarBase.alt = 'Avatar Base Femenino (Top y Licra)';
                }
            }
            if (badgeSiluetaGuia) {
                badgeSiluetaGuia.textContent = (genero === 'hombre')
                    ? '👤 Avatar Base Masculino (Short) • Sube o tómate tu foto'
                    : '👤 Avatar Base Femenino (Top y Licra) • Sube o tómate tu foto';
            }
        }
    };
    aplicarFotoBase();

    // 2. Subida de foto mediante archivo local
    if (btnSubirFoto && inputArchivo) {
        btnSubirFoto.addEventListener('click', () => inputArchivo.click());
        inputArchivo.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const dataUrl = event.target.result;
                    localStorage.setItem('smartwardrobe_foto_perfil_base', dataUrl);
                    sincronizarDatosConUsuarioActivo('foto', dataUrl);
                    aplicarFotoBase();
                    alert('📸 ¡Foto base calibrada con éxito!\nAhora el probador virtual proyectará tus prendas sobre tu propia silueta.');
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // 3. Restaurar avatar base según género
    if (btnRestaurarFoto) {
        btnRestaurarFoto.addEventListener('click', () => {
            localStorage.removeItem('smartwardrobe_foto_perfil_base');
            sincronizarDatosConUsuarioActivo('foto', null);
            aplicarFotoBase();
            alert('🔄 Avatar base restaurado con éxito al modelo con top y licra / short.');
        });
    }

    // 3.1 Alternar género entre Masculino y Femenino para pruebas directas en el probador
    const btnAlternarGenero = document.getElementById('btnAlternarGenero');
    if (btnAlternarGenero) {
        const actualizarTextoBoton = () => {
            const gen = detectarGeneroUsuario();
            btnAlternarGenero.innerHTML = gen === 'hombre'
                ? '👔 Estilo: Hombre (Cambiar a 👗)'
                : '👗 Estilo: Mujer (Cambiar a 👔)';

            // Sincronizar texto de la opción en el selector (Amigos vs Amigas)
            const optAmigas = document.querySelector('#selectCompromiso option[value="amigas"]');
            if (optAmigas) {
                optAmigas.textContent = gen === 'hombre'
                    ? '👥 Salida con Amigos / Plan Casual'
                    : '☕ Comida con Amigas / Salida Casual';
            }
        };
        actualizarTextoBoton();

        btnAlternarGenero.addEventListener('click', () => {
            const genActual = detectarGeneroUsuario();
            const nuevoGen = genActual === 'hombre' ? 'mujer' : 'hombre';
            localStorage.setItem('smartwardrobe_genero', nuevoGen);

            // Sincronizar cuenta activa según el nuevo género
            if (nuevoGen === 'mujer') {
                localStorage.setItem('smartwardrobe_usuario_activo', 'fridavega08@gmail.com');
                localStorage.setItem('smartwardrobe_email', 'fridavega08@gmail.com');
                localStorage.setItem('smartwardrobe_nombre', 'Frida Vega');
            } else {
                let maleEmail = 'usuario_hombre@smartwardrobe.com';
                let maleNombre = 'Usuario Masculino';
                try {
                    const rawUsrs = localStorage.getItem('smartwardrobe_usuarios');
                    if (rawUsrs) {
                        const usrs = JSON.parse(rawUsrs);
                        const usrH = Object.values(usrs).find(u => u.genero === 'hombre');
                        if (usrH) {
                            maleEmail = usrH.email;
                            maleNombre = usrH.nombre;
                        }
                    }
                } catch (e) {}
                localStorage.setItem('smartwardrobe_usuario_activo', maleEmail);
                localStorage.setItem('smartwardrobe_email', maleEmail);
                localStorage.setItem('smartwardrobe_nombre', maleNombre);
            }

            // Actualizar nombre visible en el header
            const userNameSpan = document.getElementById('userNameSpan');
            const nuevoNombre = localStorage.getItem('smartwardrobe_nombre');
            if (userNameSpan && nuevoNombre) {
                userNameSpan.textContent = nuevoNombre.split(' ')[0];
            }

            // Cargar y sincronizar prendas y favoritos del nuevo género
            const prendasNuevo = obtenerPrendasGuardadas();
            localStorage.setItem('smartwardrobe_prendas', JSON.stringify(prendasNuevo));

            const favsNuevo = obtenerFavoritosStorage();
            localStorage.setItem('smartwardrobe_favoritos', JSON.stringify(favsNuevo));

            actualizarTextoBoton();
            aplicarFotoBase();

            // Re-renderizar listas del DOM de inmediato
            if (typeof window.recargarPrendasEnDOM === 'function') {
                window.recargarPrendasEnDOM();
            }
            if (typeof renderizarListaFavoritos === 'function') {
                renderizarListaFavoritos();
            }

            // Actualizar probador virtual, recomendaciones y fórmulas
            actualizarTodoElProbador();
            if (typeof actualizarRecomendacionEstilo === 'function') {
                actualizarRecomendacionEstilo();
            }
            if (typeof window.actualizarEjemplosFormula === 'function') {
                window.actualizarEjemplosFormula();
            }
            mostrarNotificacionProbador(`✨ Estilo y guardarropa cambiados a versión ${nuevoGen === 'hombre' ? 'Masculina 👔' : 'Femenina 👗'}`);
        });
    }

    // 4. Modal y cámara web
    const detenerCamara = () => {
        if (streamCamaraGlobal) {
            streamCamaraGlobal.getTracks().forEach(t => t.stop());
            streamCamaraGlobal = null;
        }
        if (modalCamara) modalCamara.classList.add('oculto');
    };

    if (btnAbrirCamara && modalCamara) {
        btnAbrirCamara.addEventListener('click', async () => {
            modalCamara.classList.remove('oculto');
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                try {
                    streamCamaraGlobal = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } }
                    });
                    if (videoCamara) {
                        videoCamara.srcObject = streamCamaraGlobal;
                        videoCamara.play();
                    }
                } catch (err) {
                    console.warn("Acceso a cámara no disponible, usando selector de archivo.");
                    alert("No se pudo iniciar la cámara web (permiso denegado o no disponible). Te abriremos el selector de fotos.");
                    detenerCamara();
                    if (inputArchivo) inputArchivo.click();
                }
            } else {
                alert("Tu navegador no soporta captura de cámara directa. Puedes subir tu foto.");
                detenerCamara();
                if (inputArchivo) inputArchivo.click();
            }
        });
    }

    if (btnCerrarCamara) btnCerrarCamara.addEventListener('click', detenerCamara);
    if (btnCancelarCamara) btnCancelarCamara.addEventListener('click', detenerCamara);

    if (btnDispararCamara && canvasCaptura && videoCamara) {
        btnDispararCamara.addEventListener('click', () => {
            if (!videoCamara.videoWidth) {
                alert("La cámara aún se está iniciando, espera un segundo.");
                return;
            }
            canvasCaptura.width = videoCamara.videoWidth;
            canvasCaptura.height = videoCamara.videoHeight;
            const ctx = canvasCaptura.getContext('2d');
            ctx.drawImage(videoCamara, 0, 0, canvasCaptura.width, canvasCaptura.height);

            const dataUrl = canvasCaptura.toDataURL('image/jpeg', 0.88);
            localStorage.setItem('smartwardrobe_foto_perfil_base', dataUrl);
            sincronizarDatosConUsuarioActivo('foto', dataUrl);
            aplicarFotoBase();

            detenerCamara();
            alert('📸 ¡Foto capturada exitosamente! Tu probador virtual ha sido calibrado.');
        });
    }
}

/* ==========================================================================
   3. ALGORITMO INTELIGENTE: PUNTUACIÓN Y AFINIDAD (CLIMA + COMPROMISO)
   ========================================================================== */

/**
 * Detecta si una prenda es exclusivamente deportiva, de entrenamiento o loungewear/cómoda.
 * Se utiliza para excluirlas estrictamente de salidas, cenas y oficina.
 */
function esPrendaDeportivaOComoda(nombre) {
    if (!nombre) return false;
    const n = normalizarTextoClave(nombre);
    // Prendas de abrigo estructuradas o de moda urbana (biker jacket, chamarras de mezclilla, cazadoras, crop) NO son de gimnasio
    if (n.includes('chamarra') || n.includes('chaqueta') || n.includes('biker jacket') || n.includes('cuero') || n.includes('vinipiel') || n.includes('mezclilla') || n.includes('denim') || n.includes('crop') || n.includes('abrigo') || n.includes('blazer') || n.includes('saco') || n.includes('chaleco')) {
        if (!n.includes('deportiv') && !n.includes('rompevientos') && !n.includes('dry') && !n.includes('running') && !n.includes('gym')) {
            return false;
        }
    }
    const keywords = [
        'deportiv', 'licra', 'lycra', 'leggin', 'legin', 'mallon', 'mayon',
        'running', 'dry-fit', 'dry fit', 'gym', 'atlet', 'fitness', 'training',
        'biker short', 'short biker', 'compresion', 'short deportivo',
        'pants deportivo', 'panst', 'pants', 'jogger', 'joger', 'chandal',
        'hoodie', 'hoddie', 'sudadera', 'pijama', 'pantufla', 'pantunfla',
        'bata afelpada', 'antifaz', 'rompevientos', 'afelpada', 'confort',
        'descanso', 'flojo', 'scrunchie'
    ];
    return keywords.some(k => n.includes(k));
}

/**
 * Calcula la afinidad de una prenda respecto al compromiso y al clima actual.
 * Aplica reglas estrictas de exclusión (salidas, cena y oficina excluyen 100% lo deportivo y cómodo).
 */
function puntuarPrenda(nombre, categoria, compromiso, temp, esLluvia, genero) {
    let score = 0;
    const n = nombre.toLowerCase();

    // Regla de Género Estricta: Hombres CERO vestidos, faldas, tops ni prendas femeninas
    if (genero === 'hombre') {
        const esFemenina = (
            n.includes('vestido') ||
            n.includes('falda') ||
            /\btops?\b/i.test(n) ||
            n.includes('crop') ||
            n.includes('blusa') ||
            n.includes('corset') ||
            n.includes('stiletto') ||
            n.includes('tacon') ||
            n.includes('tacón') ||
            n.includes('tacones') ||
            n.includes('zapatillas') ||
            n.includes('bolsa de mano') ||
            n.includes('clutch') ||
            n.includes('scrunchie') ||
            n.includes('diadema')
        );
        if (esFemenina) {
            return -400;
        }
    } else if (genero === 'mujer') {
        if (n.includes('corbata') || n.includes('esmoquin masculino')) {
            return -400;
        }
    }

    // Regla de Oro: En salidas, cena y oficina, EXCLUIR 100% prendas deportivas y loungewear
    if (compromiso === 'oficina' || compromiso === 'cena' || compromiso === 'amigas') {
        if (esPrendaDeportivaOComoda(n)) {
            return -300;
        }
    }

    // 1. Afinidades y Exclusiones Estrictas por Compromiso
    if (compromiso === 'descanso') {
        if (n.includes('sudadera') || n.includes('pants') || n.includes('jogger') || n.includes('pijama') || n.includes('pantuflas') || n.includes('hoodie') || n.includes('oversize') || n.includes('algodon') || n.includes('comodo') || n.includes('flojo')) score += 60;
        if (n.includes('licra') || n.includes('short') || n.includes('scrunchie') || n.includes('playera') || n.includes('bata')) score += 30;
        if (n.includes('saco') || n.includes('blazer') || n.includes('sastre') || n.includes('tacon') || n.includes('stiletto') || n.includes('zapatillas') || n.includes('vestir') || n.includes('formal') || n.includes('ejecutivo') || n.includes('corbata') || n.includes('tote') || n.includes('vinipiel') || n.includes('vestido') || n.includes('falda')) score -= 200;
    } else if (compromiso === 'oficina') {
        if (n.includes('saco') || n.includes('blazer') || n.includes('sastre') || n.includes('vestir') || n.includes('formal') || n.includes('ejecutivo') || n.includes('camisa') || n.includes('tacon') || n.includes('stiletto') || n.includes('oxford') || n.includes('mocasines') || n.includes('tote') || n.includes('portafolio')) score += 60;
        if (n.includes('seda') || n.includes('blusa') || n.includes('recto') || n.includes('reloj') || n.includes('abrigo') || n.includes('trenca') || n.includes('falda lapiz')) score += 25;
    } else if (compromiso === 'gimnasio') {
        const esDeportivo = (n.includes('deportiv') || n.includes('licra') || n.includes('running') || n.includes('gym') || n.includes('dry') || n.includes('atlet') || n.includes('short deportivo') || n.includes('compresion') || n.includes('rompevientos') || n.includes('sudadera') || n.includes('gorra') || n.includes('botella'));
        if (categoria === 'Calzado') {
            const esCalzadoGym = (n.includes('running') || n.includes('cross-training') || n.includes('atlet') || (n.includes('tenis') && !n.includes('retro') && !n.includes('lona') && !n.includes('urbano')));
            if (esCalzadoGym) score += 60;
            else score -= 200;
        } else if (esDeportivo) {
            score += 50;
        } else {
            score -= 200;
        }
    } else if (compromiso === 'cena') {
        if (n.includes('seda') || n.includes('satin') || n.includes('vestido') || n.includes('tacon') || n.includes('stiletto') || n.includes('zapatillas') || n.includes('elegante') || n.includes('noche') || n.includes('collar') || n.includes('plisada') || n.includes('blazer') || n.includes('clutch') || n.includes('esmoquin') || n.includes('oxford') || n.includes('charol')) score += 60;
        if (n.includes('saco') || n.includes('abrigo') || n.includes('trenca') || n.includes('bolsa de mano') || n.includes('crop')) score += 30;
    } else if (compromiso === 'amigas') {
        if (n.includes('jeans') || n.includes('top') || n.includes('seda') || n.includes('chaleco') || n.includes('vinipiel') || n.includes('tenis') || n.includes('blazer') || n.includes('chamarra') || n.includes('crop') || n.includes('lentes') || n.includes('chic') || n.includes('casual') || n.includes('sobrecamisa') || n.includes('chino')) score += 50;
        if (n.includes('blusa') || n.includes('vestido') || n.includes('barrel') || n.includes('bolsa de mano') || n.includes('stiletto') || n.includes('falda')) score += 35;
    } else if (compromiso === 'clases') {
        if (n.includes('sudadera') || n.includes('pants') || n.includes('vestido') || n.includes('blazer') || n.includes('jeans') || n.includes('denim') || n.includes('tenis') || n.includes('playera') || n.includes('casual') || n.includes('chamarra') || n.includes('crop') || n.includes('mochila') || n.includes('barrel') || n.includes('trenca')) score += 50;
        if (n.includes('gorra') || n.includes('lentes') || n.includes('chino') || n.includes('cargo') || n.includes('mocasines') || n.includes('top deportivo') || n.includes('falda')) score += 30;
        if (n.includes('pijama') || n.includes('pantufla') || n.includes('gala')) score -= 200;
    }

    // 2. Moduladores por Clima
    if (temp <= 16) {
        if (categoria === 'Abrigo') score += 30;
        if (n.includes('abrigo') || n.includes('termico') || n.includes('trenca') || n.includes('chamarra') || n.includes('sueter') || n.includes('bufanda') || n.includes('cerrado') || n.includes('bota')) score += 25;
        if (n.includes('corto') || n.includes('sandalia') || n.includes('tirantes')) score -= 25;
    } else if (temp >= 23) {
        if (n.includes('fresco') || n.includes('top') || n.includes('playera') || n.includes('lentes') || n.includes('corto') || n.includes('sandalia') || n.includes('algodon')) score += 20;
        if (n.includes('abrigo') || n.includes('termico') || n.includes('bufanda') || n.includes('lana')) score -= 40;
    }

    if (esLluvia) {
        if (n.includes('chamarra') || n.includes('abrigo') || n.includes('trenca') || n.includes('cerrado') || n.includes('botas')) score += 25;
        if (n.includes('sandalia') || n.includes('tela fina')) score -= 30;
    }

    return score;
}

/* ==========================================================================
   4. ARQUETIPOS DE ESTILO CURADOS & VALIDACIÓN DE COHERENCIA ARMONIOSA
   ========================================================================== */

/**
 * Plantillas estilísticas curadas por diseñadores para MUJER.
 * Coherencia estricta:
 * - Si lleva vestido, es de una sola pieza (NUNCA lleva falda ni pantalón).
 * - Si lleva falda, se combina con blusa, top o chamarra crop (NUNCA con vestido).
 * - Para Universidad: opción urbana (pants + sudadera + top deportivo) y opciones chic (chamarra crop con falda, blazers, vestidos).
 * - Para Salidas, Cena y Oficina: 100% libre de ropa deportiva y pijamas.
 */
const TEMPLATES_ESTILOS_MUJER = {
    oficina: [
        {
            titulo: "Look Ejecutivo con Blazer Sastre & Falda Lápiz",
            superior: "Blusa de seda marfil cuello en V",
            inferior: "Falda lápiz ejecutiva sastre",
            calzado: "Zapatos formales de tacón nude",
            abrigo: "Saco blazer sastre estructurado",
            accesorio: "Bolso tote ejecutivo de piel",
            slots: { superior: 'blusa_formal', inferior: 'falda_formal', calzado: 'calzado_ejecutivo', abrigo: 'abrigo_formal', accesorio: 'bolso_ejecutivo' }
        },
        {
            titulo: "Look Monocromático Ejecutivo de Liderazgo",
            superior: "Blazer estructurado negro elegante",
            inferior: "Pantalón de vestir corte recto beige",
            calzado: "Stilettos formales de punta fina",
            abrigo: "Trenca negro",
            accesorio: "Bolsa de mano cafe claro",
            slots: { superior: 'blazer_formal', inferior: 'pantalon_formal', calzado: 'calzado_ejecutivo', abrigo: 'abrigo_formal', accesorio: 'bolso_ejecutivo' }
        },
        {
            titulo: "Look Smart Business con Camisa Ejecutiva",
            superior: "Camisa ejecutiva de corte recto blanca",
            inferior: "Pantalón palazzo sastre azul marino",
            calzado: "Mocasines ejecutivos de piel",
            abrigo: "Gabardina ejecutiva impermeable",
            accesorio: "Bolso tote ejecutivo de piel",
            slots: { superior: 'camisa_formal', inferior: 'pantalon_formal', calzado: 'calzado_ejecutivo', abrigo: 'abrigo_formal', accesorio: 'bolso_ejecutivo' }
        }
    ],
    cena: [
        {
            titulo: "Look Romántico & Sexy con Top Satinado de Seda & Falda",
            superior: "Top satinado de seda marfil",
            inferior: "Falda midi plisada satinada",
            calzado: "Zapatos stilettos de tacón noche",
            abrigo: "Abrigo largo térmico paño camel",
            accesorio: "Collar dorado elegante y aretes",
            slots: { superior: 'top_gala', inferior: 'falda_gala', calzado: 'calzado_gala', abrigo: 'abrigo_gala', accesorio: 'accesorio_gala' }
        },
        {
            titulo: "Look Sexy & Sofisticado con Chamarra Crop Biker & Satín",
            superior: "Top satinado de seda negro",
            inferior: "Falda midi plisada satinada",
            calzado: "Zapatos stilettos de tacón noche",
            abrigo: "Chamarra crop biker de cuero sintético",
            accesorio: "Bolso clutch de fiesta",
            slots: { superior: 'top_gala', inferior: 'falda_gala', calzado: 'calzado_gala', abrigo: 'chamarra_crop_chic', accesorio: 'accesorio_gala' }
        },
        {
            titulo: "Look Vestido Largo Satinado Romántico de Gala",
            superior: "Vestido elegante de noche satinado",
            inferior: "No requiere (Vestido completo de gala)",
            calzado: "Zapatos stilettos de tacón noche",
            abrigo: "Abrigo largo térmico paño camel",
            accesorio: "Bolso clutch de fiesta",
            slots: { superior: 'vestido_gala', inferior: 'vestido_cuerpo_entero', calzado: 'calzado_gala', abrigo: 'abrigo_gala', accesorio: 'accesorio_gala' }
        },
        {
            titulo: "Look Esmoquin Femenino Formal & Elegante de Noche",
            superior: "Blazer de terciopelo noche con solapa",
            inferior: "Pantalón palazzo fluido de gala",
            calzado: "Zapatillas de tiras finas con brillo",
            abrigo: "Estola elegante de noche",
            accesorio: "Bolsa de mano clutch de fiesta",
            slots: { superior: 'blazer_gala', inferior: 'pantalon_gala', calzado: 'calzado_gala', abrigo: 'abrigo_gala', accesorio: 'accesorio_gala' }
        }
    ],
    amigas: [
        {
            titulo: "Look Chic con Chamarra Crop & Falda",
            superior: "Blusa blanca de algodón con cuello V",
            inferior: "Falda midi tableada beige",
            calzado: "Tenis casuales retro",
            abrigo: "Chamarra crop de mezclilla corta",
            accesorio: "Bolsa de mano cafe claro",
            slots: { superior: 'blusa_chic', inferior: 'falda_chic', calzado: 'calzado_chic', abrigo: 'chamarra_crop_chic', accesorio: 'bolso_chic' }
        },
        {
            titulo: "Look Street Chic con Chaleco de Vinipiel & Jeans",
            superior: "Chaleco de vinipiel cafe",
            inferior: "Jeans azul clásico corte recto",
            calzado: "Tenis casuales retro",
            abrigo: "Chamarra crop biker de cuero sintético",
            accesorio: "Barrel bag cafe obscuro",
            slots: { superior: 'chaleco_o_top', inferior: 'denim', calzado: 'calzado_chic', abrigo: 'chamarra_crop_chic', accesorio: 'bolso_chic' }
        },
        {
            titulo: "Look Casual Chic con Blazer Militar & Denim",
            superior: "Blazer verde militar",
            inferior: "Jeans azul denim corte relaxed",
            calzado: "Tenis casuales retro",
            abrigo: "Trenca negro",
            accesorio: "Bolsa de mano cafe claro",
            slots: { superior: 'blazer_chic', inferior: 'denim', calzado: 'calzado_chic', abrigo: 'abrigo_chic', accesorio: 'bolso_chic' }
        },
        {
            titulo: "Look Vestido Camisero Casual de Lino",
            superior: "Vestido camisero casual de lino",
            inferior: "Cinto trenzado café a la cintura",
            calzado: "Mules bajos de cuero suave",
            abrigo: "Cardigan de punto fino suave",
            accesorio: "Lentes de sol marco dorado",
            slots: { superior: 'vestido_casual', inferior: 'vestido_cuerpo_entero', calzado: 'calzado_chic', abrigo: 'abrigo_chic', accesorio: 'bolso_chic' }
        }
    ],
    clases: [
        {
            titulo: "Look Universitario Casual",
            superior: "Playera básica blanca de algodón suave",
            inferior: "Jeans vaqueros azul denim corte relaxed",
            calzado: "Tenis urbanos blancos de lona",
            abrigo: "Chamarra de mezclilla ligera clásica",
            accesorio: "Mochila ergonómica universitaria",
            slots: { superior: 'casual_playera', inferior: 'casual_jeans', calzado: 'tenis_casual', abrigo: 'abrigo_casual', accesorio: 'bolso_campus' }
        },
        {
            titulo: "Look Universitario Clásico / Formal",
            superior: "Camisa blanca de vestir estructurada",
            inferior: "Pantalón sastre recto negro de líneas limpias",
            calzado: "Zapatos mocasines de vestir negros de piel",
            abrigo: "Blazer sastre clásico azul marino",
            accesorio: "Bolso tote estructurado negro",
            slots: { superior: 'clasico_camisa', inferior: 'clasico_pantalon', calzado: 'clasico_calzado', abrigo: 'clasico_blazer', accesorio: 'clasico_bolso' }
        },
        {
            titulo: "Look Universitario Romántico",
            superior: "Blusa suave con volantes o lazo rosa pastel",
            inferior: "Falda fluida con movimiento lila o vestido",
            calzado: "Zapatillas bailarinas o botines suaves",
            abrigo: "Cárdigan de punto fino suave",
            accesorio: "Collar y aretes dorados delicados",
            slots: { superior: 'romantico_blusa', inferior: 'romantico_falda', calzado: 'romantico_calzado', abrigo: 'romantico_abrigo', accesorio: 'romantico_joyeria' }
        },
        {
            titulo: "Look Universitario Deportivo / Athleisure",
            superior: "Sudadera crewneck chic con top deportivo",
            inferior: "Pants joggers de algodón gris o chándal",
            calzado: "Tenis deportivos sneakers modernos",
            abrigo: "Chamarra rompevientos deportiva ligera",
            accesorio: "Mochila ergonómica universitaria",
            slots: { superior: 'athleisure_top', inferior: 'athleisure_pants', calzado: 'athleisure_tenis', abrigo: 'athleisure_abrigo', accesorio: 'athleisure_mochila' }
        },
        {
            titulo: "Look Universitario Preppy",
            superior: "Playera polo con suéter de punto en V",
            inferior: "Minifalda tableada de tablas azul marino",
            calzado: "Mocasines colegiales de piel penny loafers",
            abrigo: "Blazer colegial estructurado",
            accesorio: "Bolso satchel de cuero universitario",
            slots: { superior: 'preppy_polo_sueter', inferior: 'preppy_falda_tabla', calzado: 'preppy_mocasines', abrigo: 'preppy_blazer', accesorio: 'preppy_satchel' }
        },
        {
            titulo: "Look Universitario Elegante / Tailored",
            superior: "Chaleco blazer sastre bien definido",
            inferior: "Pantalón con pinzas sastre estructurado gris",
            calzado: "Mocasines estructurados o botines sastre",
            abrigo: "Blazer sastre estructurado con hombreras",
            accesorio: "Bolso maletín con anillos dorados",
            slots: { superior: 'tailored_chaleco_camisa', inferior: 'tailored_pantalon_pinzas', calzado: 'tailored_calzado', abrigo: 'tailored_blazer', accesorio: 'tailored_accesorio' }
        }
    ],
    gimnasio: [
        {
            titulo: "Look Deportivo Running & Alto Rendimiento",
            superior: "Top deportivo transpirable dry-fit",
            inferior: "Licra deportiva de compresión",
            calzado: "Tenis deportivos running amortiguados",
            abrigo: "Chamarra rompevientos deportiva",
            accesorio: "Gorra deportiva transpirable",
            slots: { superior: 'deportivo', inferior: 'deportivo', calzado: 'running', abrigo: 'deportivo', accesorio: 'deportivo' }
        },
        {
            titulo: "Look Fitness Biker & Calentamiento",
            superior: "Camiseta técnica de secado rápido",
            inferior: "Biker shorts deportivos elásticos",
            calzado: "Tenis cross-training de alta tracción",
            abrigo: "Sudadera deportiva de calentamiento",
            accesorio: "Banda elástica deportiva para cabello",
            slots: { superior: 'deportivo', inferior: 'deportivo', calzado: 'running', abrigo: 'deportivo', accesorio: 'deportivo' }
        },
        {
            titulo: "Look Training con Pants Deportivos & Hoodie",
            superior: "Top deportivo ajustado transpirable",
            inferior: "Pants deportivos de entrenamiento",
            calzado: "Tenis deportivos running amortiguados",
            abrigo: "Sudadera deportiva con capucha hoodie",
            accesorio: "Mochila deportiva y termo de agua",
            slots: { superior: 'deportivo', inferior: 'deportivo', calzado: 'running', abrigo: 'deportivo', accesorio: 'deportivo' }
        }
    ],
    descanso: [
        {
            titulo: "Look Pijama Algodón de Máximo Confort",
            superior: "Camisa de pijama de algodón suave",
            inferior: "Pantalón de pijama suave con elástico",
            calzado: "Pantuflas de descanso acolchadas",
            abrigo: "Bata afelpada de descanso",
            accesorio: "Antifaz satinado de relajación",
            slots: { superior: 'pijama_confort', inferior: 'pijama_confort', calzado: 'confort', abrigo: 'confort', accesorio: 'confort' }
        },
        {
            titulo: "Look Loungewear Sudadera Oversize & Joggers",
            superior: "Sudadera oversize suave hoodie",
            inferior: "Pants joggers de algodón gris",
            calzado: "Pantuflas de descanso acolchadas",
            abrigo: "Cardigan oversize envolvente",
            accesorio: "Scrunchie de seda para cabello",
            slots: { superior: 'loungewear', inferior: 'loungewear', calzado: 'confort', abrigo: 'confort', accesorio: 'confort' }
        },
        {
            titulo: "Look Relax en Casa con Pants & Chanclas Cómodas",
            superior: "Playera holgada de algodón suave",
            inferior: "Pants cómodos de descanso con elástico",
            calzado: "Chanclas de descanso acolchadas",
            abrigo: "Bata afelpada de descanso",
            accesorio: "Diadema suave de toalla para descanso",
            slots: { superior: 'loungewear', inferior: 'loungewear', calzado: 'confort', abrigo: 'confort', accesorio: 'confort' }
        }
    ]
};

/**
 * Plantillas estilísticas curadas por diseñadores para HOMBRE.
 */
const TEMPLATES_ESTILOS_HOMBRE = {
    oficina: [
        {
            titulo: "Look Ejecutivo Formal con Saco Sastre & Oxford",
            superior: "Saco blazer sastre azul marino",
            inferior: "Pantalón de vestir corte recto gris oxford",
            calzado: "Zapatos formales Oxford de piel café",
            abrigo: "Gabardina ejecutiva impermeable",
            accesorio: "Portafolio ejecutivo de piel",
            slots: { superior: 'blazer_formal_h', inferior: 'pantalon_formal_h', calzado: 'oxford_formal_h', abrigo: 'abrigo_formal_h', accesorio: 'maletin_formal_h' }
        },
        {
            titulo: "Look Smart Business con Camisa Ejecutiva & Mocasines",
            superior: "Camisa de vestir blanca cuello italiano",
            inferior: "Pantalón sastre formal negro",
            calzado: "Mocasines ejecutivos de piel",
            abrigo: "Blazer estructurado negro",
            accesorio: "Reloj formal metálico",
            slots: { superior: 'camisa_formal_h', inferior: 'pantalon_formal_h', calzado: 'oxford_formal_h', abrigo: 'abrigo_formal_h', accesorio: 'reloj_formal_h' }
        },
        {
            titulo: "Look Ejecutivo Moderno con Abrigo Sastre",
            superior: "Camisa ejecutiva celeste corte recto",
            inferior: "Pantalón de vestir sastre beige",
            calzado: "Zapatos derby formales oscuros",
            abrigo: "Abrigo largo de paño sastre camel",
            accesorio: "Portafolio ejecutivo de piel",
            slots: { superior: 'camisa_formal_h', inferior: 'pantalon_formal_h', calzado: 'oxford_formal_h', abrigo: 'abrigo_formal_h', accesorio: 'maletin_formal_h' }
        }
    ],
    cena: [
        {
            titulo: "Look Gala Black Tie con Esmoquin & Charol",
            superior: "Camisa de botones oculta blanca de vestir",
            inferior: "Pantalón sastre formal negro recto",
            calzado: "Zapatos derby de piel lustrada charol",
            abrigo: "Saco esmoquin solapa de satín negro",
            accesorio: "Reloj elegante clásico de pulsera",
            slots: { superior: 'camisa_gala_h', inferior: 'pantalon_gala_h', calzado: 'calzado_gala_h', abrigo: 'saco_gala_h', accesorio: 'reloj_gala_h' }
        },
        {
            titulo: "Look Noche Elegante con Camisa de Satín Negra",
            superior: "Camisa de vestir negra de satín",
            inferior: "Pantalón sastre formal negro",
            calzado: "Zapatos derby de piel lustrada",
            abrigo: "Blazer de terciopelo noche solapa satín",
            accesorio: "Reloj formal metálico de noche",
            slots: { superior: 'camisa_gala_h', inferior: 'pantalon_gala_h', calzado: 'calzado_gala_h', abrigo: 'saco_gala_h', accesorio: 'reloj_gala_h' }
        },
        {
            titulo: "Look Cena Sofisticada con Cuello de Tortuga & Paño",
            superior: "Suéter fino cuello de tortuga negro",
            inferior: "Pantalón de vestir corte recto gris oxford",
            calzado: "Mocasines formales de cuero negro",
            abrigo: "Abrigo largo térmico paño camel",
            accesorio: "Reloj clásico de vestir",
            slots: { superior: 'sueter_gala_h', inferior: 'pantalon_gala_h', calzado: 'calzado_gala_h', abrigo: 'abrigo_gala_h', accesorio: 'reloj_gala_h' }
        }
    ],
    amigas: [
        {
            titulo: "Look Street Casual con Chamarra de Cuero & Denim",
            superior: "Playera básica cuello redondo blanca",
            inferior: "Jeans azul clásico corte recto",
            calzado: "Tenis urbanos blancos de piel",
            abrigo: "Chamarra de cuero sintético biker",
            accesorio: "Lentes de sol marco negro",
            slots: { superior: 'playera_casual_h', inferior: 'denim_h', calzado: 'tenis_casual_h', abrigo: 'chamarra_cuero_h', accesorio: 'lentes_h' }
        },
        {
            titulo: "Look Smart Casual con Chino & Sobrecamisa",
            superior: "Camisa casual de mezclilla o lino",
            inferior: "Pantalón chino beige cómodo",
            calzado: "Tenis casuales retro de piel",
            abrigo: "Sobrecamisa de franela a cuadros",
            accesorio: "Reloj casual de pulsera",
            slots: { superior: 'camisa_casual_h', inferior: 'chino_h', calzado: 'tenis_casual_h', abrigo: 'sobrecamisa_h', accesorio: 'reloj_casual_h' }
        },
        {
            titulo: "Look Casual Urbano con Chamarra Bomber",
            superior: "Playera de algodón negra cuello redondo",
            inferior: "Jeans azul deslavado relaxed",
            calzado: "Tenis urbanos de lona negros",
            abrigo: "Chamarra bomber casual universitaria",
            accesorio: "Lentes de sol marco negro",
            slots: { superior: 'playera_casual_h', inferior: 'denim_h', calzado: 'tenis_casual_h', abrigo: 'bomber_h', accesorio: 'lentes_h' }
        }
    ],
    clases: [
        {
            titulo: "Look Universitario Casual",
            superior: "Playera básica de algodón suave",
            inferior: "Jeans vaqueros azul denim corte regular",
            calzado: "Tenis urbanos blancos de piel",
            abrigo: "Chamarra de mezclilla ligera clásica",
            accesorio: "Mochila ergonómica universitaria",
            slots: { superior: 'casual_playera_h', inferior: 'casual_jeans_h', calzado: 'tenis_casual_h', abrigo: 'abrigo_casual_h', accesorio: 'mochila_h' }
        },
        {
            titulo: "Look Universitario Clásico / Formal",
            superior: "Camisa de vestir blanca de cuello estructurado",
            inferior: "Pantalón de vestir sastre recto gris oxford",
            calzado: "Zapatos oxford de vestir negros de piel",
            abrigo: "Blazer sastre clásico azul marino",
            accesorio: "Maletín portafolio de piel y reloj formal",
            slots: { superior: 'clasico_camisa_h', inferior: 'clasico_pantalon_h', calzado: 'clasico_calzado_h', abrigo: 'clasico_blazer_h', accesorio: 'clasico_accesorio_h' }
        },
        {
            titulo: "Look Universitario Romántico",
            superior: "Camisa de lino suave en tono claro o marfil",
            inferior: "Pantalón chino beige claro",
            calzado: "Mocasines de gamuza suave café",
            abrigo: "Suéter de punto fino cuello V en tono pastel",
            accesorio: "Reloj clásico con correa de piel clara",
            slots: { superior: 'romantico_camisa_h', inferior: 'romantico_chino_h', calzado: 'romantico_calzado_h', abrigo: 'romantico_sueter_h', accesorio: 'romantico_reloj_h' }
        },
        {
            titulo: "Look Universitario Deportivo / Athleisure",
            superior: "Sudadera deportiva hoodie de algodón",
            inferior: "Pants joggers deportivos grises o chándal",
            calzado: "Tenis deportivos running modernos",
            abrigo: "Chamarra rompevientos deportiva ligera",
            accesorio: "Mochila deportiva universitaria",
            slots: { superior: 'athleisure_top_h', inferior: 'athleisure_pants_h', calzado: 'athleisure_tenis_h', abrigo: 'athleisure_abrigo_h', accesorio: 'athleisure_mochila_h' }
        },
        {
            titulo: "Look Universitario Preppy",
            superior: "Playera tipo polo con suéter de grecas en V",
            inferior: "Pantalón chino beige de corte limpio",
            calzado: "Mocasines de piel penny loafers",
            abrigo: "Blazer náutico azul marino",
            accesorio: "Mochila satchel y reloj con correa",
            slots: { superior: 'preppy_polo_h', inferior: 'preppy_chino_h', calzado: 'preppy_mocasines_h', abrigo: 'preppy_blazer_h', accesorio: 'preppy_accesorio_h' }
        },
        {
            titulo: "Look Universitario Elegante / Tailored",
            superior: "Chaleco sastre de traje con camisa estructurada",
            inferior: "Pantalón con pinzas sastre gris plomo",
            calzado: "Zapatos derby de vestir pulidos",
            abrigo: "Blazer sastre estructurado con solapa clásica",
            accesorio: "Portafolio de piel negro y reloj formal",
            slots: { superior: 'tailored_chaleco_h', inferior: 'tailored_pantalon_pinzas_h', calzado: 'tailored_calzado_h', abrigo: 'tailored_blazer_h', accesorio: 'tailored_accesorio_h' }
        }
    ],
    gimnasio: [
        {
            titulo: "Look Deportivo Running & Alto Rendimiento",
            superior: "Playera deportiva dry-fit transpirable",
            inferior: "Short deportivo con licra interna",
            calzado: "Tenis deportivos running amortiguados",
            abrigo: "Chamarra rompevientos deportiva",
            accesorio: "Gorra deportiva transpirable",
            slots: { superior: 'deportivo_h', inferior: 'deportivo_h', calzado: 'running_h', abrigo: 'deportivo_h', accesorio: 'deportivo_h' }
        },
        {
            titulo: "Look Training & Fuerza en Gimnasio",
            superior: "Tank top deportivo de compresión",
            inferior: "Pants deportivos slim fit",
            calzado: "Calzado atlético de entrenamiento",
            abrigo: "Sudadera deportiva de calentamiento",
            accesorio: "Botella térmica deportiva y toalla",
            slots: { superior: 'deportivo_h', inferior: 'deportivo_h', calzado: 'running_h', abrigo: 'deportivo_h', accesorio: 'deportivo_h' }
        },
        {
            titulo: "Look Training con Pants Deportivos & Hoodie",
            superior: "Playera deportiva dry-fit cuello redondo",
            inferior: "Pants deportivos de entrenamiento",
            calzado: "Tenis deportivos running amortiguados",
            abrigo: "Sudadera deportiva con capucha hoodie",
            accesorio: "Mochila deportiva y botella térmica",
            slots: { superior: 'deportivo_h', inferior: 'deportivo_h', calzado: 'running_h', abrigo: 'deportivo_h', accesorio: 'deportivo_h' }
        }
    ],
    descanso: [
        {
            titulo: "Look Pijama Algodón de Máximo Confort",
            superior: "Camisa de pijama de algodón suave",
            inferior: "Pantalón de pijama suave con jareta",
            calzado: "Pantuflas de descanso acolchadas",
            abrigo: "Bata afelpada de descanso",
            accesorio: "Antifaz satinado de relajación",
            slots: { superior: 'pijama_confort', inferior: 'pijama_confort', calzado: 'confort', abrigo: 'confort', accesorio: 'confort' }
        },
        {
            titulo: "Look Loungewear Sudadera Hoodie & Joggers",
            superior: "Sudadera hoodie gris afelpada",
            inferior: "Pants joggers de algodón negro",
            calzado: "Pantuflas de descanso acolchadas",
            abrigo: "Cardigan suave de descanso",
            accesorio: "Taza térmica de infusión relajante",
            slots: { superior: 'loungewear', inferior: 'loungewear', calzado: 'confort', abrigo: 'confort', accesorio: 'confort' }
        },
        {
            titulo: "Look Relax en Casa con Pants & Chanclas Confort",
            superior: "Playera básica de algodón suave",
            inferior: "Pants cómodos de descanso gris jaspe",
            calzado: "Chanclas de descanso acolchadas",
            abrigo: "Bata afelpada de descanso",
            accesorio: "Antifaz satinado de relajación",
            slots: { superior: 'loungewear', inferior: 'loungewear', calzado: 'confort', abrigo: 'confort', accesorio: 'confort' }
        }
    ]
};

function obtenerTemplatesPorEvento(compromiso, genero) {
    const catalogo = (genero === 'hombre') ? TEMPLATES_ESTILOS_HOMBRE : TEMPLATES_ESTILOS_MUJER;
    return catalogo[compromiso] || catalogo['oficina'] || [];
}

/**
 * Validador de compatibilidad de ranura (Slot Matcher)
 * Verifica si una prenda del usuario puede ocupar una ranura específica del arquetipo.
 */
function esPrendaCompatibleConSlot(nombre, categoria, slotTipo, compromiso, genero) {
    if (!nombre) return false;
    const n = normalizarTextoClave(nombre);
    const cat = (categoria || '').toLowerCase();
    slotTipo = String(slotTipo || 'general');

    // Filtro por Género Estricto: Hombres CERO vestidos, faldas, tops ni prendas femeninas
    if (genero === 'hombre') {
        const esFemenina = (
            n.includes('vestido') ||
            n.includes('falda') ||
            /\btops?\b/i.test(n) ||
            n.includes('crop') ||
            n.includes('blusa') ||
            n.includes('corset') ||
            n.includes('stiletto') ||
            n.includes('tacon') ||
            n.includes('zapatilla') ||
            n.includes('bolsa de mano') ||
            n.includes('clutch') ||
            n.includes('scrunchie') ||
            n.includes('diadema') ||
            n.includes('minifalda')
        );
        if (esFemenina) {
            return false;
        }
    } else if (genero === 'mujer') {
        if (n.includes('corbata') || n.includes('esmoquin masculino') || n.includes('cuello italiano')) {
            return false;
        }
    }

    // 0. Ranuras y compatibilidad de Accesorios & Joyería en el Probador Virtual
    if (cat === 'accesorio' || slotTipo === 'accesorio' || slotTipo.startsWith('accesorio') || slotTipo.startsWith('bolso') || slotTipo.startsWith('mochila') || slotTipo.startsWith('reloj') || slotTipo.startsWith('maletin')) {
        return esAccesorioCompatibleConEvento(nombre, compromiso, genero);
    }

    // Regla de Oro: En salidas (amigas), cena y oficina, EXCLUIR 100% deportivo y cómodo
    if (compromiso === 'oficina' || compromiso === 'cena' || compromiso === 'amigas') {
        if (esPrendaDeportivaOComoda(n)) {
            return false;
        }
    }

    // Pijamas, pantuflas y batas afelpadas: EXCLUSIVAS de Día de Descanso
    if (n.includes('pijama') || n.includes('pantufla') || n.includes('pantunfla') || n.includes('bata afelpada') || n.includes('antifaz')) {
        return compromiso === 'descanso';
    }

    // =========================================================================
    // REGLAS ESTRICTAS POR SECCIÓN (APLICA TANTO A slotTipo === 'general' COMO A TEMPLATES)
    // =========================================================================

    // 1. 🏋️‍♀️ GIMNASIO: 100% ROPA DEPORTIVA ("PURA DEPORTIVA") PARA MUJER Y HOMBRE
    if (compromiso === 'gimnasio') {
        // Bloqueo absoluto de mezclilla, cuero, vinipiel, crop urbano, blazers, sacos, vestidos, faldas, tacones, camisas, abrigos formales
        if (
            n.includes('mezclilla') || n.includes('denim') || n.includes('vaquer') ||
            n.includes('cuero') || n.includes('vinipiel') || n.includes('biker jacket') ||
            n.includes('cazadora') || n.includes('chamarra corte crop') || n.includes('chamarra de mezclilla') ||
            n.includes('blazer') || n.includes('saco') || n.includes('sastre') ||
            n.includes('gabardina') || n.includes('trenca') || n.includes('trench') ||
            n.includes('abrigo') || n.includes('chaleco') || n.includes('cardigan') ||
            n.includes('sobrecamisa') || n.includes('esmoquin') || n.includes('formal') ||
            n.includes('vestir') || n.includes('vestido') || n.includes('falda') ||
            n.includes('jeans') || n.includes('palazzo') || n.includes('blusa') ||
            /\bcamisas?\b/i.test(n) || n.includes('corset') || n.includes('seda') ||
            n.includes('satin') || n.includes('encaje') || n.includes('lunar') ||
            n.includes('tacon') || n.includes('stiletto') || n.includes('plataforma') ||
            n.includes('mocas') || n.includes('oxford') || n.includes('derby') ||
            n.includes('bota') || n.includes('botin') || n.includes('chancla') ||
            n.includes('sandalia') || n.includes('pijama') || n.includes('pantufla')
        ) {
            return false;
        }

        if (cat === 'superior') {
            return (
                n.includes('deportiv') || n.includes('gym') || n.includes('running') ||
                n.includes('dry') || n.includes('fitness') || n.includes('training') ||
                n.includes('atlet') || n.includes('entrena') || n.includes('licra') ||
                n.includes('lycra') || n.includes('compresion') || n.includes('tank') ||
                n.includes('playera') || n.includes('camiseta') || n.includes('sudadera') ||
                n.includes('hoodie') || n.includes('hoddie') ||
                (/\btops?\b/i.test(n) && !n.includes('gala') && !n.includes('fiesta'))
            );
        }
        if (cat === 'inferior') {
            return (
                n.includes('licra') || n.includes('lycra') || n.includes('leggin') ||
                n.includes('legin') || n.includes('mallon') || n.includes('mayon') ||
                n.includes('malla') || n.includes('short') || n.includes('shor') ||
                n.includes('biker') || n.includes('pants') || n.includes('panst') ||
                n.includes('jogger') || n.includes('joger') || n.includes('chandal') ||
                n.includes('compresion') || n.includes('ciclista') || n.includes('capri') ||
                n.includes('deportiv') || n.includes('gym') || n.includes('running') ||
                n.includes('fitness') || n.includes('atlet') || n.includes('entrena') ||
                n.includes('training') || n.includes('yoga') || n.includes('elastico') ||
                n.includes('algodon')
            );
        }
        if (cat === 'calzado') {
            return (
                n.includes('tenis') || n.includes('sneaker') || n.includes('running') ||
                n.includes('cross-training') || n.includes('training') || n.includes('atlet') ||
                n.includes('deportiv') || n.includes('gym') || n.includes('fitness')
            );
        }
        if (cat === 'abrigo') {
            // En Gimnasio SOLO rompevientos, sudaderas, hoodies o chamarras explícitamente deportivas/running
            if (n.includes('crop') && !n.includes('deportiv') && !n.includes('gym') && !n.includes('running')) {
                return false;
            }
            return (
                n.includes('rompevientos') || n.includes('sudadera') || n.includes('hoodie') ||
                n.includes('hoddie') || n.includes('chamarra deportiva') || n.includes('chaqueta deportiva') ||
                n.includes('chamarra running') || n.includes('chamarra gym') || n.includes('chamarra ligera') ||
                ((n.includes('chamarra') || n.includes('chaqueta')) && (n.includes('deportiv') || n.includes('running') || n.includes('gym') || n.includes('dry') || n.includes('training') || n.includes('fitness') || n.includes('atlet')))
            );
        }
        if (cat === 'accesorio') {
            return esAccesorioCompatibleConEvento(nombre, 'gimnasio', genero);
        }
        return false;
    }

    // 2. 🛋️ DÍA DE DESCANSO: 100% ROPA CÓMODA / PIJAMAS / LOUNGEWEAR
    if (compromiso === 'descanso') {
        if (
            n.includes('blazer') || n.includes('saco') || n.includes('sastre') ||
            n.includes('formal') || n.includes('stiletto') || n.includes('tacon') ||
            n.includes('plataforma') || n.includes('oxford') || n.includes('derby') ||
            n.includes('mocas') || n.includes('bota') || n.includes('botin') ||
            n.includes('tenis') || n.includes('sneaker') || n.includes('running') ||
            n.includes('zapato') || n.includes('corbata') || n.includes('esmoquin') ||
            n.includes('jeans') || n.includes('denim') || n.includes('mezclilla') ||
            n.includes('vinipiel') || n.includes('cuero') || n.includes('vestido') ||
            n.includes('falda') || n.includes('camisa') || n.includes('blusa') ||
            n.includes('chaleco') || n.includes('gabardina') || n.includes('trenca') ||
            n.includes('abrigo') || n.includes('vestir') || n.includes('corset')
        ) {
            return false;
        }

        if (cat === 'calzado') {
            return (
                n.includes('pantufla') || n.includes('pantunfla') || n.includes('chancla') ||
                n.includes('sandalia') || n.includes('crocs') || n.includes('calceta') ||
                n.includes('descanso') || n.includes('slipper') || n.includes('comod') ||
                n.includes('acolchad')
            );
        }
        if (cat === 'superior') {
            return (
                n.includes('pijama') || n.includes('sudadera') || n.includes('hoodie') ||
                n.includes('hoddie') || n.includes('playera') || n.includes('camiseta') ||
                n.includes('algodon') || n.includes('suave') || n.includes('bata') ||
                n.includes('oversize') || n.includes('descanso') || n.includes('confort') ||
                n.includes('comod') || n.includes('holgad') || n.includes('top de algodon')
            );
        }
        if (cat === 'inferior') {
            return (
                n.includes('pijama') || n.includes('pants') || n.includes('panst') ||
                n.includes('jogger') || n.includes('joger') || n.includes('short') ||
                n.includes('shor') || n.includes('licra') || n.includes('lycra') ||
                n.includes('leggin') || n.includes('mallon') || n.includes('chandal') ||
                n.includes('algodon') || n.includes('descanso') || n.includes('comod') ||
                n.includes('holgad')
            );
        }
        if (cat === 'abrigo') {
            return (
                n.includes('bata') || n.includes('sudadera') || n.includes('hoodie') ||
                n.includes('hoddie') || n.includes('sueter') || n.includes('cardigan') ||
                n.includes('afelpad') || n.includes('suave') || n.includes('comod') ||
                n.includes('descanso') || n.includes('pijama')
            );
        }
        if (cat === 'accesorio') {
            return esAccesorioCompatibleConEvento(nombre, 'descanso', genero);
        }
        return false;
    }

    // 3. 💼 OFICINA / TRABAJO: EJECUTIVO, FORMAL Y ELEGANTE (Cero crop, cero mezclilla, cero tenis, cero mochila)
    if (compromiso === 'oficina') {
        if (
            esPrendaDeportivaOComoda(n) || n.includes('short') || n.includes('bermuda') ||
            n.includes('chancla') || n.includes('crop') || n.includes('mezclilla') ||
            n.includes('denim') || n.includes('jeans') || n.includes('vaquer') ||
            n.includes('minifalda') || n.includes('biker') || n.includes('tenis') ||
            n.includes('sneaker') || n.includes('sudadera') || n.includes('hoodie') ||
            n.includes('playera') || n.includes('camiseta') || n.includes('mochila') ||
            n.includes('gorra') || n.includes('corset') || n.includes('animal print')
        ) {
            // Nota: tacones stiletto animal print sí pueden usarse como acento ejecutivo si es calzado formal, pero revisamos abajo por categoría
            if (!(cat === 'calzado' && (n.includes('stiletto') || n.includes('tacon')))) {
                return false;
            }
        }

        if (slotTipo === 'general') {
            if (cat === 'superior') {
                return (
                    n.includes('blusa') || n.includes('camisa') || n.includes('blazer') ||
                    n.includes('saco') || n.includes('sastre') || n.includes('cuello') ||
                    n.includes('seda') || n.includes('chaleco blazer') || n.includes('chaleco sastre') ||
                    n.includes('sueter fino')
                ) && !n.includes('crop') && !n.includes('mezclilla');
            }
            if (cat === 'inferior') {
                return (
                    n.includes('pantalon') || n.includes('sastre') || n.includes('vestir') ||
                    n.includes('recto') || n.includes('pinzas') || n.includes('chino') ||
                    n.includes('palazzo') || n.includes('acampanad') ||
                    (genero === 'mujer' && n.includes('falda') && !n.includes('minifalda'))
                ) && !n.includes('pants') && !n.includes('panst') && !n.includes('jogger') && !n.includes('short') && !n.includes('jeans') && !n.includes('mezclilla');
            }
            if (cat === 'calzado') {
                return (
                    n.includes('oxford') || n.includes('derby') || n.includes('mocas') ||
                    n.includes('formal') || n.includes('vestir') || n.includes('zapato') ||
                    n.includes('botin') ||
                    (genero === 'mujer' && (n.includes('stiletto') || n.includes('tacon') || n.includes('zapatilla') || n.includes('plataforma')))
                ) && !n.includes('tenis') && !n.includes('sneaker') && !n.includes('pantufla') && !n.includes('chancla');
            }
            if (cat === 'abrigo') {
                return (
                    n.includes('saco') || n.includes('blazer') || n.includes('sastre') ||
                    n.includes('gabardina') || n.includes('trench') || n.includes('trenca') ||
                    n.includes('abrigo') || n.includes('chaleco blazer') || n.includes('chaleco sastre') ||
                    n.includes('chaleco') || n.includes('cardigan') || n.includes('sueter')
                ) && !n.includes('mezclilla') && !n.includes('crop') && !n.includes('sudadera') && !n.includes('hoodie') && !n.includes('biker');
            }
            return true;
        }

        if (slotTipo === 'blazer_formal' || slotTipo === 'blazer_formal_h') return (n.includes('blazer') || n.includes('saco') || n.includes('sastre') || n.includes('chaleco blazer') || n.includes('camisa') || n.includes('blusa')) && !n.includes('crop');
        if (slotTipo === 'blusa_formal') return (n.includes('blusa') || n.includes('camisa') || n.includes('seda') || n.includes('blazer')) && !n.includes('crop');
        if (slotTipo === 'camisa_formal' || slotTipo === 'camisa_formal_h') return (n.includes('camisa') || n.includes('cuello') || n.includes('saco') || n.includes('blazer')) && !n.includes('crop');
        if (slotTipo === 'pantalon_formal' || slotTipo === 'pantalon_formal_h') return (n.includes('pantalon') || n.includes('sastre') || n.includes('vestir') || n.includes('palazzo') || n.includes('recto') || n.includes('pinzas') || n.includes('acampanad')) && !n.includes('falda') && !n.includes('jeans') && !n.includes('pants');
        if (slotTipo === 'falda_formal') return n.includes('falda') && !n.includes('pantalon') && !n.includes('vestido');
        if (slotTipo === 'calzado_ejecutivo') return (n.includes('stiletto') || n.includes('tacon') || n.includes('mocas') || n.includes('zapatilla') || n.includes('plataforma') || n.includes('botin')) && !n.includes('tenis');
        if (slotTipo === 'oxford_formal_h') return (n.includes('oxford') || n.includes('derby') || n.includes('mocas') || n.includes('formal') || n.includes('vestir')) && !n.includes('tacon') && !n.includes('tenis');
        if (slotTipo === 'abrigo_formal' || slotTipo === 'abrigo_formal_h') return (n.includes('trenca') || n.includes('gabardina') || n.includes('blazer') || n.includes('saco') || n.includes('abrigo') || n.includes('chaleco')) && !n.includes('mezclilla') && !n.includes('crop') && !n.includes('sudadera');
        return false;
    }

    // 4. 🍸 CENA ELEGANTE / NOCHE: FORMAL, ELEGANTE, ROMÁNTICO Y SEXY
    if (compromiso === 'cena') {
        if (
            esPrendaDeportivaOComoda(n) || n.includes('short') || n.includes('bermuda') ||
            n.includes('chancla') || n.includes('mezclilla') || n.includes('denim') ||
            n.includes('jeans') || n.includes('vaquer') || n.includes('tenis') ||
            n.includes('sneaker') || n.includes('sudadera') || n.includes('hoodie') ||
            n.includes('playera') || n.includes('camiseta') || n.includes('mochila') ||
            n.includes('gorra') || n.includes('pijama') || n.includes('pantufla')
        ) {
            return false;
        }

        if (slotTipo === 'general') {
            if (cat === 'superior') {
                return (
                    n.includes('vestido') || n.includes('top') || n.includes('blusa') ||
                    n.includes('camisa') || n.includes('seda') || n.includes('satin') ||
                    n.includes('corset') || n.includes('encaje') || n.includes('gala') ||
                    n.includes('blazer') || n.includes('saco') || n.includes('esmoquin') ||
                    n.includes('chaleco')
                ) && !n.includes('deportiv') && !n.includes('mezclilla');
            }
            if (cat === 'inferior') {
                return (
                    n.includes('pantalon') || n.includes('sastre') || n.includes('vestir') ||
                    n.includes('formal') || n.includes('palazzo') || n.includes('satin') ||
                    n.includes('acampanad') ||
                    (genero === 'mujer' && n.includes('falda'))
                ) && !n.includes('pants') && !n.includes('panst') && !n.includes('jogger') && !n.includes('jeans') && !n.includes('mezclilla');
            }
            if (cat === 'calzado') {
                return (
                    n.includes('oxford') || n.includes('derby') || n.includes('charol') ||
                    n.includes('mocas') || n.includes('formal') || n.includes('vestir') ||
                    (genero === 'mujer' && (n.includes('stiletto') || n.includes('tacon') || n.includes('zapatilla') || n.includes('plataforma') || n.includes('botin')))
                ) && !n.includes('tenis') && !n.includes('pantufla');
            }
            if (cat === 'abrigo') {
                return (
                    n.includes('saco') || n.includes('blazer') || n.includes('esmoquin') ||
                    n.includes('gabardina') || n.includes('abrigo') || n.includes('trenca') ||
                    n.includes('terciopelo') || n.includes('chaleco blazer') ||
                    ((n.includes('chamarra') || n.includes('biker')) && (n.includes('cuero') || n.includes('vinipiel') || n.includes('negra') || n.includes('negro')))
                ) && !n.includes('mezclilla') && !n.includes('denim') && !n.includes('sudadera');
            }
            return true;
        }

        if (slotTipo === 'vestido_cuerpo_entero') return false;
        if (slotTipo === 'vestido_gala') return n.includes('vestido');
        if (slotTipo === 'top_gala') return (n.includes('top') || n.includes('blusa') || n.includes('seda') || n.includes('satin') || n.includes('corset') || n.includes('encaje') || n.includes('gala') || n.includes('lunar') || n.includes('tirantes')) && !n.includes('vestido') && !n.includes('deportiv');
        if (slotTipo === 'blazer_gala' || slotTipo === 'saco_gala_h') return (n.includes('blazer') || n.includes('saco') || n.includes('esmoquin') || n.includes('terciopelo') || n.includes('chaleco') || n.includes('blusa') || n.includes('camisa')) && !n.includes('vestido');
        if (slotTipo === 'pantalon_gala' || slotTipo === 'pantalon_gala_h') return (n.includes('pantalon') || n.includes('palazzo') || n.includes('satin') || n.includes('sastre') || n.includes('vestir') || n.includes('formal') || n.includes('acampanad')) && !n.includes('falda') && !n.includes('jeans') && !n.includes('pants');
        if (slotTipo === 'falda_gala') return n.includes('falda') && !n.includes('pantalon') && !n.includes('vestido');
        if (slotTipo === 'camisa_gala_h') return (n.includes('camisa') || n.includes('satin') || n.includes('botones') || n.includes('esmoquin') || n.includes('cuello')) && !n.includes('mezclilla');
        if (slotTipo === 'calzado_gala') return (n.includes('stiletto') || n.includes('tacon') || n.includes('zapatilla') || n.includes('plataforma') || n.includes('destalonado')) && !n.includes('tenis');
        if (slotTipo === 'calzado_gala_h') return (n.includes('derby') || n.includes('oxford') || n.includes('charol') || n.includes('mocas') || n.includes('formal') || n.includes('vestir')) && !n.includes('tenis');
        if (slotTipo === 'chamarra_crop_chic') return (n.includes('chamarra') || n.includes('biker') || n.includes('blazer') || n.includes('abrigo') || n.includes('chaleco')) && !n.includes('mezclilla') && !n.includes('sudadera');
        if (slotTipo === 'abrigo_gala' || slotTipo === 'abrigo_gala_h') return (n.includes('trenca') || n.includes('abrigo') || n.includes('gabardina') || n.includes('blazer') || n.includes('saco') || n.includes('esmoquin') || n.includes('chaleco') || n.includes('estola')) && !n.includes('mezclilla') && !n.includes('sudadera');
        return false;
    }

    // 5. ☕ COMIDA CON AMIGAS / 👥 SALIDA CON AMIGOS: CASUAL CHIC, MODERNO Y VERSÁTIL
    if (compromiso === 'amigas') {
        if (
            esPrendaDeportivaOComoda(n) || n.includes('pijama') || n.includes('pantufla') ||
            n.includes('chancla') || n.includes('esmoquin') || n.includes('bata')
        ) {
            return false;
        }

        if (slotTipo === 'general') {
            if (cat === 'superior') {
                return (
                    n.includes('blusa') || n.includes('top') || n.includes('chaleco') ||
                    n.includes('camisa') || n.includes('playera') || n.includes('camiseta') ||
                    n.includes('polo') || n.includes('sueter') || n.includes('blazer') ||
                    (genero === 'mujer' && n.includes('vestido') && !n.includes('gala'))
                ) && !n.includes('deportiv') && !n.includes('gym');
            }
            if (cat === 'inferior') {
                return (
                    n.includes('jeans') || n.includes('denim') || n.includes('mezclilla') ||
                    n.includes('pantalon') || n.includes('acampanad') || n.includes('flare') ||
                    n.includes('chino') || n.includes('recto') || n.includes('palazzo') ||
                    (genero === 'mujer' && n.includes('falda'))
                ) && !n.includes('pants') && !n.includes('panst') && !n.includes('jogger') && !n.includes('licra') && !n.includes('short deportivo');
            }
            if (cat === 'calzado') {
                return (
                    n.includes('tenis') || n.includes('sneaker') || n.includes('mocas') ||
                    n.includes('botin') || n.includes('bota') || n.includes('casual') ||
                    n.includes('derby') ||
                    (genero === 'mujer' && (n.includes('stiletto') || n.includes('tacon') || n.includes('plataforma') || n.includes('mules') || n.includes('zapatilla')))
                ) && !n.includes('running') && !n.includes('pantufla') && !n.includes('chancla');
            }
            if (cat === 'abrigo') {
                return (
                    n.includes('chamarra') || n.includes('crop') || n.includes('mezclilla') ||
                    n.includes('bomber') || n.includes('biker') || n.includes('cuero') ||
                    n.includes('sobrecamisa') || n.includes('blazer') || n.includes('saco') ||
                    n.includes('cardigan') || n.includes('sueter') || n.includes('trenca') ||
                    n.includes('gabardina') || n.includes('cazadora') || n.includes('abrigo') ||
                    n.includes('chaleco')
                ) && !n.includes('rompevientos') && !n.includes('bata');
            }
            return true;
        }

        if (slotTipo === 'chaleco_o_top') return (n.includes('chaleco') || n.includes('top') || n.includes('blusa') || n.includes('camisa') || n.includes('vinipiel')) && !n.includes('vestido');
        if (slotTipo === 'blazer_chic') return (n.includes('blazer') || n.includes('saco') || n.includes('chaleco') || n.includes('blusa') || n.includes('camisa')) && !n.includes('vestido');
        if (slotTipo === 'blusa_chic') return (n.includes('blusa') || n.includes('top') || n.includes('camisa') || n.includes('seda')) && !n.includes('vestido');
        if (slotTipo === 'playera_casual_h') return (n.includes('playera') || n.includes('camiseta') || n.includes('polo') || n.includes('camisa')) && !n.includes('deportiv');
        if (slotTipo === 'camisa_casual_h') return (n.includes('camisa') || n.includes('lino') || n.includes('mezclilla') || n.includes('polo') || n.includes('playera'));
        if (slotTipo === 'denim') return (n.includes('jeans') || n.includes('denim') || n.includes('mezclilla') || n.includes('pantalon') || n.includes('acampanad') || n.includes('flare') || n.includes('chino')) && !n.includes('falda') && !n.includes('pants');
        if (slotTipo === 'falda_chic') return n.includes('falda') && !n.includes('pantalon') && !n.includes('vestido');
        if (slotTipo === 'calzado_chic') return (n.includes('tenis') || n.includes('stiletto') || n.includes('tacon') || n.includes('plataforma') || n.includes('botin') || n.includes('bota') || n.includes('mules') || n.includes('mocas') || n.includes('casual')) && !n.includes('running') && !n.includes('pantufla');
        if (slotTipo === 'chamarra_crop_chic') return (n.includes('crop') || n.includes('chamarra') || n.includes('mezclilla') || n.includes('biker') || n.includes('cazadora') || n.includes('chaleco'));
        if (slotTipo === 'abrigo_chic' || slotTipo === 'chamarra_cuero_h' || slotTipo === 'sobrecamisa_h' || slotTipo === 'bomber_h') return (n.includes('trenca') || n.includes('gabardina') || n.includes('chamarra') || n.includes('cardigan') || n.includes('biker') || n.includes('cuero') || n.includes('sobrecamisa') || n.includes('blazer') || n.includes('saco') || n.includes('abrigo') || n.includes('chaleco'));
        return false;
    }

    // 6. 📚 CLASES / UNIVERSIDAD: 6 ESTILOS CURADOS (Casual, Clásico/Formal, Romántico, Deportivo/Athleisure, Preppy, Elegante/Tailored)
    if (compromiso === 'clases') {
        if (n.includes('esmoquin') || n.includes('vestido largo de gala') || n.includes('pijama') || n.includes('pantufla') || n.includes('chancla') || n.includes('bata')) {
            return false;
        }

        if (slotTipo === 'general') {
            if (cat === 'superior') {
                return (
                    n.includes('playera') || n.includes('camiseta') || n.includes('camisa') ||
                    n.includes('blusa') || n.includes('top') || n.includes('polo') ||
                    n.includes('sudadera') || n.includes('hoodie') || n.includes('sueter') ||
                    n.includes('chaleco') || n.includes('blazer') ||
                    (genero === 'mujer' && n.includes('vestido') && !n.includes('gala'))
                );
            }
            if (cat === 'inferior') {
                return (
                    n.includes('jeans') || n.includes('denim') || n.includes('mezclilla') ||
                    n.includes('pantalon') || n.includes('acampanad') || n.includes('chino') ||
                    n.includes('sastre') || n.includes('vestir') || n.includes('recto') ||
                    n.includes('pinzas') || n.includes('jogger') || n.includes('joger') ||
                    n.includes('pants') || n.includes('panst') || n.includes('licra') ||
                    n.includes('leggin') ||
                    (genero === 'mujer' && n.includes('falda'))
                );
            }
            if (cat === 'calzado') {
                return (
                    n.includes('tenis') || n.includes('sneaker') || n.includes('mocas') ||
                    n.includes('oxford') || n.includes('derby') || n.includes('bota') ||
                    n.includes('botin') || n.includes('casual') ||
                    (genero === 'mujer' && (n.includes('stiletto') || n.includes('tacon') || n.includes('plataforma') || n.includes('zapatilla') || n.includes('bailarina')))
                ) && !n.includes('pantufla') && !n.includes('chancla');
            }
            if (cat === 'abrigo') {
                return (
                    n.includes('chamarra') || n.includes('sudadera') || n.includes('hoodie') ||
                    n.includes('sueter') || n.includes('cardigan') || n.includes('bomber') ||
                    n.includes('cazadora') || n.includes('mezclilla') || n.includes('crop') ||
                    n.includes('blazer') || n.includes('saco') || n.includes('chaleco') ||
                    n.includes('trenca') || n.includes('gabardina') || n.includes('abrigo') ||
                    n.includes('sobrecamisa') || n.includes('rompevientos')
                );
            }
            return true;
        }

        // Estilo 1: Casual (Vaqueros/Jeans/Acampanado, Camisetas/Blusas/Camisas casuales, Tenis, Chamarra mezclilla/crop)
        if (slotTipo === 'casual_playera' || slotTipo === 'casual_playera_h') {
            return (n.includes('playera') || n.includes('camiseta') || n.includes('basica') || n.includes('algodon') || n.includes('top') || n.includes('blusa') || n.includes('camisa crop') || n.includes('polo')) && !n.includes('vestido') && !n.includes('gala');
        }
        if (slotTipo === 'casual_jeans' || slotTipo === 'casual_jeans_h') {
            return (n.includes('jeans') || n.includes('vaquer') || n.includes('denim') || n.includes('mezclilla') || n.includes('acampanad') || n.includes('pantalon')) && !n.includes('falda') && !n.includes('pants') && !n.includes('panst') && !n.includes('vestir');
        }
        if (slotTipo === 'tenis_casual' || slotTipo === 'tenis_casual_h') {
            return (n.includes('tenis') || n.includes('sneaker') || n.includes('zapatilla deportiva') || n.includes('casual') || n.includes('retro')) && !n.includes('stiletto') && !n.includes('tacon') && !n.includes('pantufla');
        }
        if (slotTipo === 'abrigo_casual' || slotTipo === 'abrigo_casual_h') {
            return (n.includes('mezclilla') || n.includes('chamarra') || n.includes('crop') || n.includes('cardigan') || n.includes('sudadera') || n.includes('cazadora') || n.includes('sobrecamisa')) && !n.includes('trenca') && !n.includes('gala');
        }

        // Estilo 2: Clásico / Formal (Líneas limpias, cortes rectos, camisas/blusas, pantalón vestir/sastre, zapatos formales/tacones, blazer/abrigo)
        if (slotTipo === 'clasico_camisa' || slotTipo === 'clasico_camisa_h') {
            return (n.includes('camisa') || n.includes('blusa') || n.includes('cuello') || n.includes('botones') || n.includes('seda')) && !n.includes('playera') && !n.includes('deportiv') && !n.includes('vestido') && !n.includes('crop');
        }
        if (slotTipo === 'clasico_pantalon' || slotTipo === 'clasico_pantalon_h') {
            return (n.includes('sastre') || n.includes('vestir') || n.includes('recto') || n.includes('formal') || n.includes('pantalon') || n.includes('palazzo')) && !n.includes('pants') && !n.includes('panst') && !n.includes('jeans') && !n.includes('mezclilla') && !n.includes('falda');
        }
        if (slotTipo === 'clasico_calzado' || slotTipo === 'clasico_calzado_h') {
            return (n.includes('oxford') || n.includes('derby') || n.includes('mocas') || n.includes('vestir') || n.includes('zapato') || n.includes('formal') || (genero === 'mujer' && (n.includes('tacon') || n.includes('stiletto') || n.includes('plataforma')))) && !n.includes('tenis') && !n.includes('pantufla');
        }
        if (slotTipo === 'clasico_blazer' || slotTipo === 'clasico_blazer_h') {
            return (n.includes('blazer') || n.includes('saco') || n.includes('gabardina') || n.includes('trenca') || n.includes('abrigo') || n.includes('chaleco blazer') || n.includes('traje')) && !n.includes('bomber') && !n.includes('sudadera') && !n.includes('mezclilla');
        }

        // Estilo 3: Romántico (Colores suaves, encajes, lazos, volantes, florales, lunares, faldas/vestidos/chinos suaves, cárdigan/chaleco rosa)
        if (slotTipo === 'romantico_blusa' || slotTipo === 'romantico_camisa_h') {
            return (n.includes('volante') || n.includes('lazo') || n.includes('encaje') || n.includes('bordad') || n.includes('floral') || n.includes('lunar') || n.includes('rosa') || n.includes('lila') || n.includes('pastel') || n.includes('seda') || n.includes('blusa') || n.includes('top con tirantes') || n.includes('lino') || n.includes('camisa')) && !n.includes('deportiv') && !n.includes('vestido');
        }
        if (slotTipo === 'romantico_falda' || slotTipo === 'romantico_chino_h') {
            return (n.includes('falda') || n.includes('fluida') || n.includes('plisada') || n.includes('tableada') || n.includes('movimiento') || n.includes('vuelo') || n.includes('chino') || n.includes('pantalon')) && !n.includes('pants') && !n.includes('panst') && !n.includes('licra') && !n.includes('vestido');
        }
        if (slotTipo === 'romantico_calzado' || slotTipo === 'romantico_calzado_h') {
            return (n.includes('bailarina') || n.includes('mocas') || n.includes('botin') || n.includes('suave') || n.includes('zapatilla') || n.includes('tacon') || n.includes('stiletto') || n.includes('plataforma') || n.includes('tenis casual')) && !n.includes('running') && !n.includes('pantufla');
        }
        if (slotTipo === 'romantico_abrigo' || slotTipo === 'romantico_sueter_h') {
            return (n.includes('cardigan') || n.includes('sueter') || n.includes('punto') || n.includes('suave') || n.includes('chaleco blazer rosa') || n.includes('chaleco') || n.includes('abrigo')) && !n.includes('rompevientos') && !n.includes('mezclilla');
        }

        // Estilo 4: Deportivo / Athleisure (Chándales/pants/joggers/licras, sudaderas/tops deportivos y tenis chic; CERO CINTURÓN, CERO TACONES, CERO BLAZER)
        if (slotTipo === 'athleisure_top' || slotTipo === 'athleisure_top_h') {
            return (n.includes('sudadera') || n.includes('hoodie') || n.includes('hoddie') || n.includes('crewneck') || n.includes('top deportivo') || n.includes('playera') || n.includes('camiseta') || n.includes('deportiv') || n.includes('chandal') || (/\btops?\b/i.test(n) && !n.includes('seda') && !n.includes('gala'))) && !n.includes('blazer') && !n.includes('vinipiel') && !n.includes('vestido') && !n.includes('camisa');
        }
        if (slotTipo === 'athleisure_pants' || slotTipo === 'athleisure_pants_h') {
            return (n.includes('pants') || n.includes('panst') || n.includes('jogger') || n.includes('joger') || n.includes('chandal') || n.includes('licra') || n.includes('lycra') || n.includes('leggin') || n.includes('mallon') || n.includes('deportiv')) && !n.includes('vestir') && !n.includes('sastre') && !n.includes('falda') && !n.includes('jeans');
        }
        if (slotTipo === 'athleisure_tenis' || slotTipo === 'athleisure_tenis_h') {
            return (n.includes('tenis') || n.includes('sneaker') || n.includes('running') || n.includes('deportiv')) && !n.includes('stiletto') && !n.includes('tacon') && !n.includes('plataforma') && !n.includes('oxford') && !n.includes('pantufla');
        }
        if (slotTipo === 'athleisure_abrigo' || slotTipo === 'athleisure_abrigo_h') {
            return (n.includes('rompevientos') || n.includes('sudadera') || n.includes('hoodie') || n.includes('bomber') || n.includes('chamarra deportiva')) && !n.includes('trenca') && !n.includes('blazer') && !n.includes('abrigo') && !n.includes('mezclilla');
        }

        // Estilo 5: Preppy (Polos, suéteres, camisas de cuello, faldas de tablas/minifalda tableada o chinos, mocasines/tenis, blazer/chaleco)
        if (slotTipo === 'preppy_polo_sueter' || slotTipo === 'preppy_polo_h') {
            return (n.includes('polo') || n.includes('camisa') || n.includes('blusa') || n.includes('sueter') || n.includes('cuello') || n.includes('chaleco')) && !n.includes('sudadera') && !n.includes('vestido') && !n.includes('deportiv');
        }
        if (slotTipo === 'preppy_falda_tabla' || slotTipo === 'preppy_chino_h') {
            return (n.includes('tableada') || n.includes('tablas') || n.includes('plisada') || n.includes('falda') || n.includes('chino') || n.includes('pantalon de vestir') || n.includes('sastre')) && !n.includes('pants') && !n.includes('panst') && !n.includes('jogger') && !n.includes('licra');
        }
        if (slotTipo === 'preppy_mocasines' || slotTipo === 'preppy_mocasines_h') {
            return (n.includes('mocas') || n.includes('loafer') || n.includes('nautico') || n.includes('oxford') || n.includes('tenis') || n.includes('tacon') || n.includes('plataforma')) && !n.includes('running') && !n.includes('pantufla');
        }
        if (slotTipo === 'preppy_blazer' || slotTipo === 'preppy_blazer_h') {
            return (n.includes('blazer') || n.includes('chaleco') || n.includes('sueter') || n.includes('cardigan') || n.includes('saco') || n.includes('abrigo')) && !n.includes('rompevientos') && !n.includes('sudadera');
        }

        // Estilo 6: Elegante / Tailored (Blazers estructurados, pantalones con pinzas/sastre/vestir, chalecos definidos, calzado formal/tacones)
        if (slotTipo === 'tailored_chaleco_camisa' || slotTipo === 'tailored_chaleco_h') {
            return (n.includes('chaleco') || n.includes('blazer') || n.includes('camisa') || n.includes('sastre') || n.includes('blusa') || n.includes('top con tirantes')) && !n.includes('playera') && !n.includes('sudadera') && !n.includes('vestido') && !n.includes('deportiv');
        }
        if (slotTipo === 'tailored_pantalon_pinzas' || slotTipo === 'tailored_pantalon_pinzas_h') {
            return (n.includes('pinzas') || n.includes('sastre') || n.includes('vestir') || n.includes('estructurado') || n.includes('recto') || n.includes('tiro alto') || n.includes('pantalon') || n.includes('acampanad')) && !n.includes('pants') && !n.includes('panst') && !n.includes('jogger') && !n.includes('licra') && !n.includes('jeans') && !n.includes('falda');
        }
        if (slotTipo === 'tailored_calzado' || slotTipo === 'tailored_calzado_h') {
            return (n.includes('mocas') || n.includes('oxford') || n.includes('derby') || n.includes('botin') || n.includes('stiletto') || n.includes('tacon') || n.includes('plataforma') || n.includes('formal')) && !n.includes('tenis') && !n.includes('pantufla');
        }
        if (slotTipo === 'tailored_blazer' || slotTipo === 'tailored_blazer_h') {
            return (n.includes('blazer') || n.includes('saco') || n.includes('chaleco') || n.includes('sastre') || n.includes('abrigo') || n.includes('gabardina') || n.includes('trenca')) && !n.includes('sudadera') && !n.includes('bomber') && !n.includes('mezclilla');
        }

        return false;
    }

    return true;
}

/**
 * Validador de Coherencia Cruzada de Outfits
 * Detecta y bloquea cualquier combinación antiestética en cada sección.
 */
function esOutfitCoherente(combo, compromiso, genero) {
    const sup = normalizarTextoClave(combo.superior || '');
    const inf = normalizarTextoClave(combo.inferior || '');
    const calz = normalizarTextoClave(combo.calzado || '');
    const abr = normalizarTextoClave(combo.abrigo || '');
    const acc = normalizarTextoClave(combo.accesorio || '');

    // 0. Regla Estricta para Hombres: CERO vestidos, faldas, tops ni prendas femeninas
    if (genero === 'hombre') {
        const esIncompatibleHombre = (
            sup.includes('vestido') || sup.includes('falda') || /\btops?\b/i.test(sup) || sup.includes('crop') || sup.includes('blusa') || sup.includes('corset') ||
            inf.includes('falda') || inf.includes('vestido') || inf.includes('minifalda') ||
            calz.includes('stiletto') || calz.includes('tacon') || calz.includes('zapatilla') ||
            acc.includes('bolsa de mano') || acc.includes('clutch') || acc.includes('scrunchie') || acc.includes('diadema')
        );
        if (esIncompatibleHombre) return false;
    }

    // 1. Regla Vestido: Jamás con falda ni pantalón ni short ni licra ni pants
    if (sup.includes('vestido')) {
        if (inf && (inf.includes('falda') || inf.includes('pantalon') ||
            inf.includes('jeans') || inf.includes('denim') || inf.includes('short') ||
            inf.includes('licra') || inf.includes('lycra') || inf.includes('leggin') ||
            inf.includes('pants') || inf.includes('panst') || inf.includes('jogger'))) {
            return false;
        }
    }

    // 2. Regla Falda: Jamás con vestido ni pants ni sudadera deportiva
    if (inf.includes('falda')) {
        if (sup.includes('vestido') || sup.includes('pants') || sup.includes('panst') || sup.includes('jogger') || sup.includes('sudadera deportiva')) {
            return false;
        }
    }

    // 3. Chamarra Crop: No sobre vestidos largos de gala ni pijamas ni en oficina ni en gimnasio
    if (abr.includes('crop')) {
        if (sup.includes('vestido largo') || inf.includes('pijama') || compromiso === 'oficina' || compromiso === 'gimnasio' || compromiso === 'descanso') {
            return false;
        }
    }

    // 4. Incoherencia en Oficina, Cena y Salidas con Amigas: CERO deportivo o cómodo
    if (compromiso === 'oficina' || compromiso === 'cena' || compromiso === 'amigas') {
        if (esPrendaDeportivaOComoda(sup) || esPrendaDeportivaOComoda(inf) || esPrendaDeportivaOComoda(calz) ||
            (abr && esPrendaDeportivaOComoda(abr)) || (acc && esPrendaDeportivaOComoda(acc))) {
            return false;
        }
    }

    const esSupFormal = (sup.includes('blazer') || sup.includes('saco') || sup.includes('sastre') || sup.includes('formal') || sup.includes('esmoquin') || sup.includes('chaleco'));
    const esInfDeportiva = (inf.includes('short deportivo') || inf.includes('biker') || inf.includes('licra') || inf.includes('lycra') || inf.includes('leggin') || inf.includes('mallon') || inf.includes('running') || inf.includes('dry') || inf.includes('pants') || inf.includes('panst') || inf.includes('jogger') || inf.includes('joger') || inf.includes('chandal') || inf.includes('deportiv'));
    const esCalzTacon = (calz.includes('stiletto') || calz.includes('tacon') || calz.includes('zapatilla') || calz.includes('plataforma'));

    // 5. Incoherencia: Formal arriba con deportivo abajo
    if (esSupFormal && esInfDeportiva) return false;

    // 6. Incoherencia: Tacones o zapatos de vestir con deportivo abajo
    if ((esCalzTacon || calz.includes('oxford') || calz.includes('derby') || calz.includes('mocas')) && esInfDeportiva) return false;

    // 7. Incoherencia: Pants deportivos, joggers, chándal o licras NUNCA llevan cinto, ni blazer, ni abrigo formal, ni bolsa de mano
    if (esInfDeportiva) {
        if (acc.includes('cinto') || acc.includes('cinturon') || acc.includes('bolsa de mano') || acc.includes('clutch') || acc.includes('portafolio') || acc.includes('maletin')) {
            return false;
        }
        if (abr && (abr.includes('trenca') || abr.includes('gabardina') || abr.includes('blazer') || abr.includes('saco') || abr.includes('abrigo') || abr.includes('chaleco') || abr.includes('mezclilla'))) {
            return false;
        }
    }

    // 8. 🏋️‍♀️ GIMNASIO: PURA ROPA DEPORTIVA (Cero mezclilla, cero crop urbano, cero abrigos, cero tacones, cero bolsas de mano)
    if (compromiso === 'gimnasio') {
        if (esSupFormal || sup.includes('vinipiel') || sup.includes('cuero') || sup.includes('mezclilla') || sup.includes('denim') || sup.includes('seda') || /\bcamisas?\b/i.test(sup) || sup.includes('vestido') || sup.includes('blusa') || sup.includes('corset') || sup.includes('lunar')) return false;
        if (inf.includes('falda') || inf.includes('jeans') || inf.includes('mezclilla') || inf.includes('denim') || inf.includes('sastre') || inf.includes('vestir') || inf.includes('palazzo') || inf.includes('acampanad') || inf.includes('chino')) return false;
        if (calz && (esCalzTacon || calz.includes('mocas') || calz.includes('sandalia') || calz.includes('chancla') || calz.includes('pantufla') || calz.includes('oxford') || calz.includes('derby') || calz.includes('bota') || calz.includes('botin') || calz.includes('formal') || calz.includes('vestir'))) return false;
        if (abr && (abr.includes('mezclilla') || abr.includes('denim') || abr.includes('crop') || abr.includes('blazer') || abr.includes('saco') || abr.includes('gabardina') || abr.includes('trenca') || abr.includes('abrigo') || abr.includes('chaleco') || abr.includes('cardigan') || abr.includes('cuero') || abr.includes('vinipiel') || abr.includes('biker') || abr.includes('cazadora') || abr.includes('sobrecamisa') || abr.includes('bata'))) return false;
        if (acc && (acc.includes('bolsa') || acc.includes('tote') || acc.includes('barrel') || acc.includes('clutch') || acc.includes('portafolio') || acc.includes('maletin') || acc.includes('cinto') || acc.includes('cinturon') || acc.includes('collar') || acc.includes('arete') || acc.includes('anillo') || acc.includes('lentes') || acc.includes('antifaz'))) return false;
    }

    // 9. 🛋️ DÍA DE DESCANSO: ROPA EXCLUSIVAMENTE CÓMODA (Cero zapatos de calle, cero tacones, cero tenis, cero mezclilla, cero bolsos)
    if (compromiso === 'descanso') {
        if (calz) {
            const esCalzadoDescanso = (calz.includes('pantufla') || calz.includes('pantunfla') || calz.includes('chancla') || calz.includes('sandalia') || calz.includes('crocs') || calz.includes('calceta') || calz.includes('descanso') || calz.includes('slipper') || calz.includes('comod') || calz.includes('acolchad'));
            if (!esCalzadoDescanso) return false;
            if (esCalzTacon || calz.includes('tenis') || calz.includes('sneaker') || calz.includes('bota') || calz.includes('botin') || calz.includes('oxford') || calz.includes('mocas') || calz.includes('derby') || calz.includes('zapato')) return false;
        }
        if (sup && (esSupFormal || sup.includes('vestido') || sup.includes('vinipiel') || sup.includes('cuero') || sup.includes('mezclilla') || sup.includes('seda') || sup.includes('corset') || sup.includes('camisa') || sup.includes('blusa') || sup.includes('blazer') || sup.includes('saco') || sup.includes('chaleco'))) return false;
        if (inf && (inf.includes('falda') || inf.includes('jeans') || inf.includes('denim') || inf.includes('mezclilla') || inf.includes('sastre') || inf.includes('vestir') || inf.includes('pinzas') || inf.includes('palazzo') || inf.includes('acampanad'))) return false;
        if (abr && (abr.includes('blazer') || abr.includes('saco') || abr.includes('gabardina') || abr.includes('trenca') || abr.includes('abrigo') || abr.includes('chaleco') || abr.includes('biker') || abr.includes('cuero') || abr.includes('vinipiel') || abr.includes('mezclilla') || abr.includes('crop'))) return false;
        if (acc && (acc.includes('bols') || acc.includes('mochila') || acc.includes('tote') || acc.includes('barrel') || acc.includes('clutch') || acc.includes('cartera') || acc.includes('maletin') || acc.includes('portafolio') || acc.includes('cinto') || acc.includes('cinturon') || acc.includes('lentes'))) return false;
    }

    // 10. 💼 OFICINA: FORMAL Y EJECUTIVO (Cero crop, cero mezclilla, cero mochila, cero tenis)
    if (compromiso === 'oficina') {
        if (sup.includes('crop') || sup.includes('mezclilla') || sup.includes('denim') || sup.includes('playera') || sup.includes('sudadera')) return false;
        if (inf.includes('jeans') || inf.includes('mezclilla') || inf.includes('denim') || inf.includes('minifalda') || inf.includes('short')) return false;
        if (calz && (calz.includes('tenis') || calz.includes('sneaker') || calz.includes('pantufla') || calz.includes('chancla'))) return false;
        if (abr && (abr.includes('mezclilla') || abr.includes('denim') || abr.includes('crop') || abr.includes('sudadera') || abr.includes('hoodie') || abr.includes('biker'))) return false;
        if (acc && (acc.includes('mochila') || acc.includes('gorra') || acc.includes('antifaz') || acc.includes('scrunchie') || acc.includes('termo') || acc.includes('botella'))) return false;
    }

    // 11. 🍸 CENA ELEGANTE: FORMAL, ROMÁNTICO Y SEXY (Cero mezclilla, cero tenis, cero mochila, cero lentes de sol)
    if (compromiso === 'cena') {
        if (sup.includes('mezclilla') || sup.includes('denim') || sup.includes('playera') || sup.includes('sudadera')) return false;
        if (inf.includes('jeans') || inf.includes('mezclilla') || inf.includes('denim') || inf.includes('short')) return false;
        if (calz && (calz.includes('tenis') || calz.includes('sneaker') || calz.includes('pantufla') || calz.includes('chancla'))) return false;
        if (abr && (abr.includes('mezclilla') || abr.includes('denim') || abr.includes('sudadera') || abr.includes('hoodie') || abr.includes('rompevientos'))) return false;
        if (acc && (acc.includes('mochila') || acc.includes('gorra') || acc.includes('lentes') || acc.includes('antifaz') || acc.includes('termo') || acc.includes('botella'))) return false;
    }

    return true;
}

/**
 * Validador de compatibilidad de accesorios y joyería según la ocasión.
 */
function esAccesorioCompatibleConEvento(nombre, compromiso, genero) {
    if (!nombre) return false;
    const n = normalizarTextoClave(nombre);

    // Regla de Género: Hombres no usan bolsas de mano, clutches, totes femeninos, scrunchies ni diademas
    if (genero === 'hombre') {
        if (n.includes('bolsa de mano') || n.includes('clutch') || n.includes('tote') || n.includes('barrel') || n.includes('scrunchie') || n.includes('diadema')) {
            return false;
        }
    }

    // Antifaz es exclusivo de Día de Descanso
    if (n.includes('antifaz')) {
        return compromiso === 'descanso';
    }

    if (compromiso === 'gimnasio') {
        // En gimnasio: exclusivamente accesorios deportivos (mochila, gorra, reloj deportivo/smartwatch, termo/botella, banda); CERO bolsas de mano, lentes de sol, joyería o cintos
        if (n.includes('bolsa') || n.includes('tote') || n.includes('barrel') || n.includes('clutch') || n.includes('portafolio') || n.includes('maletin') || n.includes('cinto') || n.includes('cinturon') || n.includes('lentes') || n.includes('collar') || n.includes('arete') || n.includes('anillo') || n.includes('antifaz')) {
            return false;
        }
        return n.includes('mochila') || n.includes('gorra') || n.includes('reloj') || n.includes('smartwatch') ||
            n.includes('termo') || n.includes('botella') || n.includes('banda') || n.includes('toalla') || n.includes('deportiv');
    }

    if (compromiso === 'descanso') {
        // En descanso: confort puro (scrunchie, antifaz, diadema, calcetas suaves, toalla)
        if (n.includes('bols') || n.includes('mochila') || n.includes('tote') || n.includes('barrel') || n.includes('clutch') || n.includes('portafolio') || n.includes('maletin') || n.includes('cinto') || n.includes('cinturon') || n.includes('lentes')) {
            return false;
        }
        return n.includes('antifaz') || n.includes('scrunchie') || n.includes('diadema') || n.includes('calceta') || n.includes('toalla') || n.includes('descanso') || n.includes('relajacion');
    }

    if (compromiso === 'cena') {
        // En cena elegante: clutches, bolsas de mano, joyería elegante y reloj fino (CERO mochilas, gorras, lentes de sol, termos, scrunchies)
        if (n.includes('mochila') || n.includes('gorra') || n.includes('termo') || n.includes('botella') || n.includes('lentes') || n.includes('scrunchie') || n.includes('antifaz') || n.includes('deportiv')) return false;
        return true;
    }

    if (compromiso === 'oficina') {
        // En oficina: totes, portafolios, maletines, bolsas de mano, reloj y joyería ejecutiva (CERO mochilas, gorras, termos, scrunchies, antifaz)
        if (n.includes('mochila') || n.includes('termo') || n.includes('gorra') || n.includes('botella') || n.includes('scrunchie') || n.includes('antifaz') || n.includes('deportiv')) return false;
        return true;
    }

    if (compromiso === 'amigas') {
        if (n.includes('termo') || n.includes('botella') || n.includes('antifaz') || n.includes('deportiv') || n.includes('portafolio')) return false;
        return true;
    }

    // Clases / Universidad: acepta mochilas, bolsos, lentes, reloj y joyería (excepto antifaz)
    return !n.includes('antifaz');
}

/**
 * Detecta si un accesorio es un bolso, mochila, portafolio o contenedor.
 */
function esBolsoOContenedor(nombre) {
    if (!nombre) return false;
    const n = normalizarTextoClave(nombre);
    return n.includes('bols') || n.includes('tote') || n.includes('clutch') ||
        n.includes('mochila') || n.includes('portafolio') || n.includes('cartera') ||
        n.includes('barrel') || n.includes('crossbody') || n.includes('maletin');
}

/**
 * Detecta si un accesorio es joyería, reloj, lentes o adorno fino.
 */
function esJoyeriaOComplemento(nombre) {
    if (!nombre) return false;
    const n = normalizarTextoClave(nombre);
    return n.includes('collar') || n.includes('anillo') || n.includes('pulsera') ||
        n.includes('brazalete') || n.includes('arete') || n.includes('pendiente') ||
        n.includes('cadena') || n.includes('dije') || n.includes('reloj') ||
        n.includes('lente') || n.includes('mancuernilla') || n.includes('cinto') ||
        n.includes('cinturon') || n.includes('scrunchie') || n.includes('diadema') ||
        n.includes('joya') || n.includes('dorad') || n.includes('plata');
}

/**
 * Coordina accesorios de forma inteligente usando EXCLUSIVAMENTE prendas del clóset del usuario.
 */
function coordinarAccesoriosCloset(templateAcc, prendasUsuario, compromiso, indiceLote, genero, prendaInferior) {
    const infNorm = normalizarTextoClave(prendaInferior || '');
    const esInfDeportiva = infNorm.includes('pants') || infNorm.includes('panst') || infNorm.includes('jogger') || infNorm.includes('joger') || infNorm.includes('licra') || infNorm.includes('lycra') || infNorm.includes('leggin') || infNorm.includes('mallon') || infNorm.includes('chandal') || infNorm.includes('deportiv') || infNorm.includes('short');

    const accesoriosUsuario = (prendasUsuario || []).filter(u => {
        if ((u.categoria || '').toLowerCase() !== 'accesorio') return false;
        if (!esAccesorioCompatibleConEvento(u.nombre, compromiso, genero)) return false;
        const uNorm = normalizarTextoClave(u.nombre);
        // Si viste pants deportivos, jogger, short o licra, EXCLUIR ESTRICTAMENTE cinturones, cintos, bolsas de mano y lentes de sol en estilo deportivo
        if (esInfDeportiva && (uNorm.includes('cinto') || uNorm.includes('cinturon') || uNorm.includes('bolsa de mano') || uNorm.includes('clutch') || uNorm.includes('portafolio'))) {
            return false;
        }
        return true;
    });

    if (accesoriosUsuario.length === 0) {
        return null;
    }

    const bolsos = accesoriosUsuario.filter(u => esBolsoOContenedor(u.nombre));
    const joyeria = accesoriosUsuario.filter(u => esJoyeriaOComplemento(u.nombre));

    // En gimnasio o estilo athleisure con prenda inferior deportiva, no mezclar mochila con lentes de sol de paseo o joyería formal
    if (compromiso === 'gimnasio' || esInfDeportiva) {
        return accesoriosUsuario[indiceLote % accesoriosUsuario.length].nombre;
    }

    // Si el usuario tiene bolsos y joyería compatibles con la sección, coordinar ambos armónicamente
    if (bolsos.length > 0 && joyeria.length > 0) {
        const b = bolsos[indiceLote % bolsos.length].nombre;
        const j = joyeria[indiceLote % joyeria.length].nombre;
        const bNorm = normalizarTextoClave(b);
        if (bNorm.includes('anillo') || bNorm.includes('collar') || bNorm.includes('joya') || bNorm.includes('pulsera') || bNorm.includes('lente')) {
            return b;
        }
        return `${b} con ${j}`;
    }

    if (bolsos.length > 0) {
        return bolsos[indiceLote % bolsos.length].nombre;
    }

    if (joyeria.length > 0) {
        if (joyeria.length > 1) {
            const j1 = joyeria[indiceLote % joyeria.length].nombre;
            const j2 = joyeria[(indiceLote + 1) % joyeria.length].nombre;
            if (j1 !== j2) return `${j1} y ${j2}`;
            return j1;
        }
        return joyeria[0].nombre;
    }

    return accesoriosUsuario[indiceLote % accesoriosUsuario.length].nombre;
}

/**
 * GENERADOR INTELIGENTE DE OUTFITS POR SECCIÓN Y ESTILO (FEMENINO Y MASCULINO)
 * - Si el clóset está vacío (`prendasUsuario.length === 0`), devuelve `null` (cero outfits creados).
 * - Si el usuario tiene prendas en su clóset, construye los outfits respetando estrictamente
 *   las reglas de cada sección (Gimnasio 100% deportivo, Descanso 100% cómodo, Oficina formal ejecutivo,
 *   Cena elegante/romántica/sexy, Salida con Amigos/Amigas casual chic, y los 6 estilos de Universidad).
 * - GARANTÍA DE PRENDA INFERIOR: Jamás deja al avatar sin prenda inferior (`inferior: null`) a menos que lleve un vestido de cuerpo entero.
 * - GARANTÍA DE COHERENCIA: Jamás pone una chamarra de mezclilla, crop urbano o abrigo formal en el Gimnasio ni en Día de Descanso.
 */
function generarOutfitDesdeCloset(prendasUsuario, compromiso, indiceLote, genero) {
    if (!Array.isArray(prendasUsuario) || prendasUsuario.length === 0) {
        return null;
    }

    const templates = obtenerTemplatesPorEvento(compromiso, genero);
    if (!templates || templates.length === 0) {
        return null;
    }

    const tpl = templates[indiceLote % templates.length];
    const slots = tpl.slots || {};
    const slotSup = slots.superior || 'general';
    const slotInf = slots.inferior || 'general';
    const slotCalz = slots.calzado || 'general';
    const slotAbr = slots.abrigo || 'general';
    const slotAcc = slots.accesorio || 'general';
    const rotacion = Math.floor(indiceLote / templates.length) + indiceLote;

    // Listas por categoría del clóset del usuario
    const supCloset = prendasUsuario.filter(u => (u.categoria || '').toLowerCase() === 'superior');
    const infCloset = prendasUsuario.filter(u => (u.categoria || '').toLowerCase() === 'inferior');
    const calzCloset = prendasUsuario.filter(u => (u.categoria || '').toLowerCase() === 'calzado');
    const abrCloset = prendasUsuario.filter(u => (u.categoria || '').toLowerCase() === 'abrigo');
    const accCloset = prendasUsuario.filter(u => (u.categoria || '').toLowerCase() === 'accesorio');

    // REGLA ESTRICTA: JAMÁS inventar prendas que el usuario no tenga guardadas en su clóset.
    // 1. SELECCIÓN DE PRENDA SUPERIOR (Solo prendas reales del usuario)
    let candSup = supCloset.filter(u =>
        esPrendaCompatibleConSlot(u.nombre, u.categoria, slotSup, compromiso, genero)
    );
    if (candSup.length === 0) {
        candSup = supCloset.filter(u =>
            esPrendaCompatibleConSlot(u.nombre, u.categoria, 'general', compromiso, genero)
        );
    }
    // Si tiene prendas superiores en su clóset pero ninguna coincide con el filtro estricto del evento,
    // usar una de SUS PROPIAS prendas superiores en vez de inventar ropa que no posee.
    if (candSup.length === 0 && supCloset.length > 0) {
        candSup = [...supCloset];
    }

    const tplPideVestido = (slotInf === 'vestido_cuerpo_entero' || slotSup === 'vestido_gala' || slotSup === 'vestido_casual');
    if (!tplPideVestido) {
        const sinVestidos = candSup.filter(u => !normalizarTextoClave(u.nombre).includes('vestido'));
        if (sinVestidos.length > 0) {
            candSup = sinVestidos;
        }
    } else if (genero === 'mujer') {
        const soloVestidos = candSup.filter(u => normalizarTextoClave(u.nombre).includes('vestido'));
        if (soloVestidos.length > 0) {
            candSup = soloVestidos;
        }
    }

    let superior = candSup.length > 0
        ? candSup[rotacion % candSup.length].nombre
        : null;

    const esVestido = Boolean(superior) && (genero === 'mujer') && normalizarTextoClave(superior).includes('vestido');

    // 2. SELECCIÓN DE PRENDA INFERIOR (Solo prendas reales del usuario; null si no ha registrado ninguna)
    let inferior = null;
    if (!esVestido && infCloset.length > 0) {
        let candInf = infCloset.filter(u =>
            esPrendaCompatibleConSlot(u.nombre, u.categoria, slotInf, compromiso, genero) &&
            esOutfitCoherente({ superior: superior || '', inferior: u.nombre }, compromiso, genero)
        );
        if (candInf.length === 0) {
            candInf = infCloset.filter(u =>
                esPrendaCompatibleConSlot(u.nombre, u.categoria, 'general', compromiso, genero) &&
                esOutfitCoherente({ superior: superior || '', inferior: u.nombre }, compromiso, genero)
            );
        }
        if (candInf.length === 0 && (compromiso === 'gimnasio' || compromiso === 'descanso')) {
            candInf = infCloset.filter(u => {
                const nInf = normalizarTextoClave(u.nombre);
                if (genero === 'hombre' && nInf.includes('falda')) return false;
                return esPrendaDeportivaOComoda(u.nombre) && !nInf.includes('falda') && !nInf.includes('vestir') && !nInf.includes('jeans') && !nInf.includes('mezclilla');
            });
        }
        if (candInf.length === 0) {
            candInf = [...infCloset];
        }
        if (candInf.length > 0) {
            inferior = candInf[(rotacion + indiceLote) % candInf.length].nombre;
        }
    }

    // 3. SELECCIÓN DE CALZADO (Solo calzado real del usuario; null si no ha registrado ninguno)
    let calzado = null;
    if (calzCloset.length > 0) {
        let candCalz = calzCloset.filter(u =>
            esPrendaCompatibleConSlot(u.nombre, u.categoria, slotCalz, compromiso, genero) &&
            esOutfitCoherente({ superior: superior || '', inferior: inferior || '', calzado: u.nombre }, compromiso, genero)
        );
        if (candCalz.length === 0) {
            candCalz = calzCloset.filter(u =>
                esPrendaCompatibleConSlot(u.nombre, u.categoria, 'general', compromiso, genero) &&
                esOutfitCoherente({ superior: superior || '', inferior: inferior || '', calzado: u.nombre }, compromiso, genero)
            );
        }
        if (candCalz.length === 0) {
            candCalz = [...calzCloset];
        }
        if (candCalz.length > 0) {
            calzado = candCalz[rotacion % candCalz.length].nombre;
        }
    }

    // 4. SELECCIÓN DE ABRIGO / TERCERA PIEZA (Solo abrigos reales del usuario; null si no tiene)
    let abrigo = null;
    let candAbr = abrCloset.filter(u =>
        esPrendaCompatibleConSlot(u.nombre, u.categoria, slotAbr, compromiso, genero) &&
        esOutfitCoherente({ superior: superior || '', inferior: inferior || '', calzado: calzado || '', abrigo: u.nombre }, compromiso, genero)
    );
    if (candAbr.length === 0) {
        candAbr = abrCloset.filter(u =>
            esPrendaCompatibleConSlot(u.nombre, u.categoria, 'general', compromiso, genero) &&
            esOutfitCoherente({ superior: superior || '', inferior: inferior || '', calzado: calzado || '', abrigo: u.nombre }, compromiso, genero)
        );
    }
    // También revisar si el usuario registró una tercera pieza compatible en "Superior" distinta de la prenda base
    if (candAbr.length === 0) {
        candAbr = supCloset.filter(u => {
            if (u.nombre === superior) return false;
            const nLow = normalizarTextoClave(u.nombre);
            const esTerceraPieza = nLow.includes('sudadera') || nLow.includes('hoodie') || nLow.includes('rompevientos') ||
                nLow.includes('blazer') || nLow.includes('saco') || nLow.includes('chamarra') ||
                nLow.includes('cardigan') || nLow.includes('gabardina') || nLow.includes('trenca') ||
                nLow.includes('abrigo') || nLow.includes('chaleco') || nLow.includes('bata');
            if (!esTerceraPieza) return false;
            return esPrendaCompatibleConSlot(u.nombre, 'Abrigo', 'general', compromiso, genero) &&
                esOutfitCoherente({ superior: superior || '', inferior: inferior || '', calzado: calzado || '', abrigo: u.nombre }, compromiso, genero);
        });
    }
    if (candAbr.length === 0 && abrCloset.length > 0 && compromiso !== 'gimnasio' && compromiso !== 'descanso') {
        candAbr = [...abrCloset];
    }
    if (candAbr.length > 0) {
        abrigo = candAbr[rotacion % candAbr.length].nombre;
    }

    // 5. SELECCIÓN DE ACCESORIOS (Solo accesorios reales del usuario; null si no tiene)
    let accesorio = null;
    if (accCloset.length > 0) {
        accesorio = coordinarAccesoriosCloset(slotAcc, accCloset, compromiso, rotacion, genero, inferior);
        if (!accesorio) {
            accesorio = accCloset[rotacion % accCloset.length].nombre;
        }
    }

    // Si no se pudo armar ni una sola prenda real, devolver null
    if (!superior && !inferior && !calzado && !abrigo && !accesorio) {
        return null;
    }

    return {
        titulo: tpl.titulo,
        superior: superior,
        inferior: inferior,
        calzado: calzado,
        abrigo: abrigo,
        accesorio: accesorio,
        totalPares: Math.max(1, candSup.length * Math.max(1, infCloset.length))
    };
}

/* ==========================================================================
   MOTOR VECTORIAL DE PROBADOR VIRTUAL (PRENDAS SVG SUPERPUESTAS EN EL AVATAR)
   Dibuja dinámicamente las prendas reales del usuario adaptadas al cuerpo del avatar.
   ========================================================================== */

/**
 * Detecta y extrae la paleta cromática de una prenda a partir de su fórmula o descripción.
 * Soporta la fórmula: [Tipo] + [Corte/Detalle] + [Color/Material].
 */
/**
 * Detecta y extrae la paleta cromática de una prenda a partir de su fórmula o descripción.
 * Soporta la fórmula: [Tipo] + [Corte/Detalle] + [Color/Material].
 * Maneja concordancia de género gramatical en español (ej. negra/negro, blanca/blanco, roja/rojo).
 */
function normalizarTextoClave(txt) {
    return (txt || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function obtenerPaletaColor(nombre, categoria) {
    const n = normalizarTextoClave(nombre);

    // 1. Estampados y Texturas Especiales
    if (n.includes('animal print') || n.includes('leopardo') || n.includes('cebra') || n.includes('tigre') || n.includes('serpiente')) {
        return { id: 'animalprint', isPattern: true, patternId: 'patronAnimalPrint', grad: ['#D97706', '#B45309', '#78350F'], stroke: '#451A03', accent: '#FEF08A' };
    }
    if (n.includes('lunar') || n.includes('puntos') || n.includes('polka')) {
        return { id: 'lunares', isPattern: true, patternId: 'patronLunares', grad: ['#FFFFFF', '#F8FAFC', '#E2E8F0'], stroke: '#0F172A', accent: '#38BDF8' };
    }
    if (n.includes('rose gold') || n.includes('oro rosa')) {
        return { id: 'rosegold', grad: ['#F8D7DA', '#D48C96', '#B76E79'], stroke: '#9E5B65', accent: '#FFF0F5' };
    }
    if (n.includes('mezclilla') || n.includes('denim') || n.includes('vaquero') || n.includes('vaquera')) {
        return { id: 'denim', grad: ['#5B86AD', '#456B8D', '#2D4D6B'], stroke: '#1E3A5F', accent: '#CBD5E1' };
    }

    // 2. Rosas Específicos (Barbie, Fucsia/Fiusha, Rosa Pastel, Rosa Clásico)
    if (n.includes('rosa barbie') || n.includes('barbie') || n.includes('hot pink')) {
        return { id: 'rosabarbie', grad: ['#FF69B4', '#FF1493', '#E0007A'], stroke: '#AD005F', accent: '#FFCCE5' };
    }
    if (n.includes('fiusa') || n.includes('fiusha') || n.includes('fucsia') || n.includes('fuchsia') || n.includes('magenta')) {
        return { id: 'fucsia', grad: ['#FF1493', '#D81B60', '#C2185B'], stroke: '#880E4F', accent: '#FF80AB' };
    }
    if (n.includes('palo de rosa') || n.includes('rosa pastel') || n.includes('baby pink') || n.includes('blush')) {
        return { id: 'rosapastel', grad: ['#FCE4EC', '#F8BBD0', '#F48FB1'], stroke: '#C2185B', accent: '#FFF0F5' };
    }
    if (n.includes('rosa') || n.includes('rosado') || n.includes('rosada') || n.includes('rosad') || n.includes('pink')) {
        return { id: 'rosa', grad: ['#F48FB1', '#EC407A', '#D81B60'], stroke: '#AD1457', accent: '#FCE4EC' };
    }

    // 3. Rojos y Derivados (Vino, Borgoña, Tinto, Rojo puro)
    if (n.includes('vino') || n.includes('tinto') || n.includes('tinta') || n.includes('burgundy') || n.includes('granate') || n.includes('borgona') || n.includes('borgoña') || n.includes('marsala')) {
        return { id: 'vino', grad: ['#881337', '#701A2F', '#4C0519'], stroke: '#31000E', accent: '#BE123C' };
    }
    if (n.includes('rojo') || n.includes('roja') || n.includes('rojos') || n.includes('rojas') || n.includes('carmesi') || n.includes('escarlata') || n.includes('rubi') || n.includes('carmin') || n.includes('red')) {
        return { id: 'rojo', grad: ['#EF4444', '#DC2626', '#B91C1C'], stroke: '#7F1D1D', accent: '#FCA5A5' };
    }

    // 4. Naranjas, Terracotas, Corales y Salmones (Naranja VÍVIDO y radiante, ¡NUNCA café!)
    if (n.includes('terracota') || n.includes('teja') || n.includes('oxido')) {
        return { id: 'terracota', grad: ['#E07A5F', '#C85A32', '#9C3D10'], stroke: '#782806', accent: '#F4A261' };
    }
    if (n.includes('coral') || n.includes('salmon') || n.includes('durazno') || n.includes('peach')) {
        return { id: 'coral', grad: ['#FB7185', '#F43F5E', '#E11D48'], stroke: '#9F1239', accent: '#FECDD3' };
    }
    if (n.includes('naranja') || n.includes('anaranjad') || n.includes('mandarina') || n.includes('orange') || n.includes('calabaza')) {
        return { id: 'naranja', grad: ['#FFA333', '#FF6B00', '#FF5100'], stroke: '#D94800', accent: '#FFE4CC' };
    }

    // 5. Amarillos y Mostazas
    if (n.includes('mostaza') || n.includes('ambar')) {
        return { id: 'mostaza', grad: ['#F59E0B', '#D97706', '#B45309'], stroke: '#78350F', accent: '#FDE68A' };
    }
    if (n.includes('amarillo') || n.includes('amarilla') || n.includes('amarill') || n.includes('canario') || n.includes('limon') || n.includes('yellow')) {
        return { id: 'amarillo', grad: ['#FFF066', '#FACC15', '#EAB308'], stroke: '#A16207', accent: '#FEF9C3' };
    }

    // 6. Azules (Marino, Celeste, Turquesa, Rey / Clásico)
    if (n.includes('azul marino') || n.includes('azul marina') || n.includes('marino') || n.includes('marina') || n.includes('navy') || n.includes('medianoche')) {
        return { id: 'marino', grad: ['#334155', '#1E293B', '#0F172A'], stroke: '#020617', accent: '#64748B' };
    }
    if (n.includes('celeste') || n.includes('cielo') || n.includes('baby blue') || n.includes('azul claro')) {
        return { id: 'celeste', grad: ['#BAE6FD', '#7DD3FC', '#38BDF8'], stroke: '#0284C7', accent: '#F0F9FF' };
    }
    if (n.includes('turquesa') || n.includes('cian') || n.includes('cyan') || n.includes('aqua') || n.includes('aguamarina')) {
        return { id: 'turquesa', grad: ['#5EEAD4', '#2DD4BF', '#0D9488'], stroke: '#115E59', accent: '#CCFBF1' };
    }
    if (n.includes('azul rey') || n.includes('cobalto') || n.includes('electrico') || n.includes('azul') || n.includes('azules') || n.includes('blue')) {
        return { id: 'azul', grad: ['#60A5FA', '#3B82F6', '#1D4ED8'], stroke: '#1E40AF', accent: '#BFDBFE' };
    }

    // 7. Verdes (Militar, Menta, Esmeralda, Verde General)
    if (n.includes('verde militar') || n.includes('olivo') || n.includes('army') || n.includes('militar')) {
        return { id: 'verdemilitar', grad: ['#61744A', '#4D5D3A', '#39462B'], stroke: '#28321E', accent: '#A3B18A' };
    }
    if (n.includes('menta') || n.includes('mint') || n.includes('pistache') || n.includes('pistacho') || n.includes('verde agua') || n.includes('lima')) {
        return { id: 'menta', grad: ['#A7F3D0', '#6EE7B7', '#34D399'], stroke: '#059669', accent: '#ECFDF5' };
    }
    if (n.includes('esmeralda') || n.includes('jade') || n.includes('bosque') || n.includes('pino') || n.includes('musgo')) {
        return { id: 'esmeralda', grad: ['#10B981', '#059669', '#047857'], stroke: '#064E3B', accent: '#A7F3D0' };
    }
    if (n.includes('verde') || n.includes('verdes') || n.includes('green')) {
        return { id: 'verde', grad: ['#4ADE80', '#22C55E', '#15803D'], stroke: '#14532D', accent: '#BBF7D0' };
    }

    // 8. Morados, Lilas, Violetas, Lavandas
    if (n.includes('lila') || n.includes('lavanda') || n.includes('malva')) {
        return { id: 'lila', grad: ['#E9D5FF', '#D8B4FE', '#C084FC'], stroke: '#7E22CE', accent: '#FAF5FF' };
    }
    if (n.includes('morado') || n.includes('morada') || n.includes('morados') || n.includes('moradas') || n.includes('violeta') || n.includes('purpura') || n.includes('ciruela') || n.includes('berenjena')) {
        return { id: 'morado', grad: ['#D8B4FE', '#A855F7', '#7E22CE'], stroke: '#581C87', accent: '#F3E8FF' };
    }

    // 9. Cafés, Marrones, Camel, Chocolates
    if (n.includes('camel') || n.includes('caramelo') || n.includes('miel')) {
        return { id: 'camel', grad: ['#D7A86E', '#C68B45', '#A56A28'], stroke: '#7F4F19', accent: '#F5E6CA' };
    }
    if (n.includes('chocolate') || n.includes('cacao') || n.includes('moca') || n.includes('mocha')) {
        return { id: 'chocolate', grad: ['#4E342E', '#3E2723', '#271713'], stroke: '#1B0000', accent: '#6D4C41' };
    }
    if (n.includes('cafe') || n.includes('marron') || n.includes('castan') || n.includes('vinipiel') || n.includes('canela') || n.includes('cuero') || n.includes('tabaco') || n.includes('avellana') || n.includes('brown')) {
        return { id: 'cafe', grad: ['#795548', '#5D4037', '#4E342E'], stroke: '#3E2723', accent: '#A1887F' };
    }

    // 10. Neutros Suaves: Caqui, Beige, Nude, Arena
    if (n.includes('caqui') || n.includes('khaki') || n.includes('tan')) {
        return { id: 'caqui', grad: ['#D3C4A5', '#C3B091', '#A8926D'], stroke: '#756345', accent: '#EFE8DA' };
    }
    if (n.includes('beige') || n.includes('nude') || n.includes('aren') || n.includes('champagne') || n.includes('champana') || n.includes('vainilla')) {
        return { id: 'beige', grad: ['#F5E6D3', '#E6CEB1', '#CBB08C'], stroke: '#967954', accent: '#FAF5EE' };
    }

    // 11. Blancos y Claros
    if (n.includes('blanco') || n.includes('blanca') || n.includes('blanc') || n.includes('marfil') || n.includes('crema') || n.includes('hueso') || n.includes('perla') || n.includes('nieve') || n.includes('white') || n.includes('ivory')) {
        return { id: 'blanco', grad: ['#FFFFFF', '#F8F9FA', '#E2E8F0'], stroke: '#CBD5E1', accent: '#94A3B8' };
    }

    // 12. Negros y Oscuros
    if (n.includes('negro') || n.includes('negra') || n.includes('negr') || n.includes('azabache') || n.includes('carbon') || n.includes('onix') || n.includes('obscur') || n.includes('oscur') || n.includes('black') || n.includes('noir')) {
        return { id: 'negro', grad: ['#27272A', '#18181B', '#09090B'], stroke: '#000000', accent: '#3F3F46' };
    }

    // 13. Grises
    if (n.includes('gris') || n.includes('grises') || n.includes('oxford') || n.includes('plomo') || n.includes('ploma') || n.includes('ceniza') || n.includes('antracita') || n.includes('acero') || n.includes('humo') || n.includes('grey') || n.includes('gray')) {
        return { id: 'gris', grad: ['#94A3B8', '#64748B', '#475569'], stroke: '#334155', accent: '#CBD5E1' };
    }

    // 14. Metálicos (Dorado, Plateado)
    if (n.includes('dorado') || n.includes('dorada') || n.includes('dorad') || n.includes('oro') || n.includes('gold')) {
        return { id: 'dorado', grad: ['#FDE047', '#EAB308', '#CA8A04'], stroke: '#854D0E', accent: '#FEF08A' };
    }
    if (n.includes('plateado') || n.includes('plateada') || n.includes('platead') || n.includes('plata') || n.includes('silver')) {
        return { id: 'plata', grad: ['#E2E8F0', '#CBD5E1', '#94A3B8'], stroke: '#475569', accent: '#F8FAFC' };
    }

    if (categoria === 'Calzado') {
        return { id: 'calz-def', grad: ['#FFFFFF', '#E2E8F0', '#CBD5E1'], stroke: '#94A3B8', accent: '#64748B' };
    }
    if (categoria === 'Accesorio') {
        return { id: 'dorado', grad: ['#FDE047', '#EAB308', '#CA8A04'], stroke: '#854D0E', accent: '#FEF08A' };
    }
    return { id: 'default', grad: ['#475569', '#334155', '#1E293B'], stroke: '#0F172A', accent: '#64748B' };
}

function generarSVGCalzado(nombre, esHombre, paleta) {
    if (!nombre || !paleta) return '';
    const n = normalizarTextoClave(nombre);
    const fill = paleta.isPattern ? `url(#${paleta.patternId})` : `url(#gradAvatarCalz)`;
    const s = paleta.stroke;
    const acc = paleta.accent;

    if (!esHombre) {
        // 1. Pantuflas de Descanso (Acolchadas, confortables y esponjosas para estar en casa)
        if (n.includes('pantufla') || n.includes('pantunfla') || n.includes('slipper') || n.includes('descanso')) {
            return `
              <g id="capaCalzado" filter="url(#svgAvatarShadow)">
                <!-- Pantufla Izquierda Acolchada -->
                <path d="M 57 292 C 55 298, 55 306, 56 310 C 58 312, 70 312, 73 310 C 74 306, 73 298, 71 292 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
                <ellipse cx="64" cy="292" rx="7" ry="2.6" fill="${acc}" stroke="${s}" stroke-width="0.7"/>
                <circle cx="64" cy="297" r="1.8" fill="${acc}"/>

                <!-- Pantufla Derecha Acolchada -->
                <path d="M 77 292 C 75 298, 74 306, 75 310 C 77 312, 89 312, 92 310 C 93 306, 92 298, 90 292 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
                <ellipse cx="83" cy="292" rx="7" ry="2.6" fill="${acc}" stroke="${s}" stroke-width="0.7"/>
                <circle cx="83" cy="297" r="1.8" fill="${acc}"/>
              </g>
            `;
        }

        // 2. Chanclas de Descanso / Sandalias Acolchadas / Crocs
        if (n.includes('chancla') || n.includes('sandalia') || n.includes('crocs') || n.includes('slide')) {
            return `
              <g id="capaCalzado" filter="url(#svgAvatarShadow)">
                <!-- Chancla Izquierda: Plantilla anatómica y tira de confort -->
                <ellipse cx="64" cy="309" rx="8.5" ry="3.2" fill="${acc}" stroke="${s}" stroke-width="0.8"/>
                <path d="M 58 296 C 58 293, 71 293, 71 296 L 72 304 C 71 306, 58 306, 57 304 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>

                <!-- Chancla Derecha: Plantilla anatómica y tira de confort -->
                <ellipse cx="83" cy="309" rx="8.5" ry="3.2" fill="${acc}" stroke="${s}" stroke-width="0.8"/>
                <path d="M 76 296 C 76 293, 89 293, 89 296 L 90 304 C 89 306, 76 306, 75 304 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
              </g>
            `;
        }

        // 3. Stilettos / Tacones Finos (Diseño escotado, punta estilizada y tacón de aguja elegante)
        if (n.includes('stiletto') || n.includes('tacon') || n.includes('tacón') || n.includes('zapatilla')) {
            return `
              <g id="capaCalzado" filter="url(#svgAvatarShadow)">
                <!-- Zapato Izquierdo (Stiletto fino y escotado) -->
                <path d="M 61 294 C 59 300, 56 306, 56 310 C 58 312, 69 312, 72 308 C 73 303, 72 296, 70 294 C 67 298, 64 298, 61 294 Z" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
                <line x1="71" y1="299" x2="71" y2="311" stroke="${s}" stroke-width="1.3"/>
                <circle cx="71" cy="311" r="0.8" fill="${acc}"/>

                <!-- Zapato Derecho (Stiletto fino y escotado) -->
                <path d="M 76 294 C 74 296, 74 303, 75 308 C 77 312, 88 312, 91 310 C 91 306, 88 300, 86 294 C 83 298, 79 298, 76 294 Z" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
                <line x1="76" y1="299" x2="76" y2="311" stroke="${s}" stroke-width="1.3"/>
                <circle cx="76" cy="311" r="0.8" fill="${acc}"/>
              </g>
            `;
        }

        // 4. Botas y Botines Femeninos
        if (n.includes('bota') || n.includes('botin')) {
            return `
              <g id="capaCalzado" filter="url(#svgAvatarShadow)">
                <path d="M 59 262 L 72 262 L 73 310 C 69 312, 56 312, 56 309 L 58 262 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
                <path d="M 74 262 L 87 262 L 89 309 C 89 312, 76 312, 73 310 L 74 262 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
                <line x1="56" y1="309" x2="73" y2="309" stroke="${acc}" stroke-width="1.2"/>
                <line x1="74" y1="309" x2="90" y2="309" stroke="${acc}" stroke-width="1.2"/>
              </g>
            `;
        }

        // 5. Tenis Casuales / Deportivos Femeninos
        return `
          <g id="capaCalzado" filter="url(#svgAvatarShadow)">
            <path d="M 58 288 C 57 296, 56 304, 56 309 C 56 312, 69 313, 73 311 C 74 306, 73 297, 71 288 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
            <path d="M 56 309 Q 65 312 73 309" fill="none" stroke="${acc}" stroke-width="1.4"/>
            <path d="M 61 294 L 69 297 M 60 299 L 68 302" stroke="${s}" stroke-width="0.7"/>

            <path d="M 77 288 C 75 297, 74 306, 75 311 C 79 313, 92 312, 92 309 C 92 304, 90 296, 89 288 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
            <path d="M 75 309 Q 83 312 92 309" fill="none" stroke="${acc}" stroke-width="1.4"/>
            <path d="M 87 294 L 79 297 M 88 299 L 80 302" stroke="${s}" stroke-width="0.7"/>
          </g>
        `;
    } else {
        // 1. Pantuflas de Descanso Masculinas
        if (n.includes('pantufla') || n.includes('pantunfla') || n.includes('slipper') || n.includes('descanso')) {
            return `
              <g id="capaCalzado" filter="url(#svgAvatarShadow)">
                <path d="M 63 296 C 61 302, 61 312, 62 319 C 64 322, 80 322, 83 319 C 83 312, 82 302, 80 296 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <ellipse cx="72" cy="296" rx="9" ry="3" fill="${acc}" stroke="${s}" stroke-width="0.8"/>

                <path d="M 88 296 C 86 302, 86 312, 87 319 C 89 322, 105 322, 106 319 C 107 312, 107 302, 105 296 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <ellipse cx="97" cy="296" rx="9" ry="3" fill="${acc}" stroke="${s}" stroke-width="0.8"/>
              </g>
            `;
        }

        // 2. Chanclas de Descanso / Sandalias Masculinas
        if (n.includes('chancla') || n.includes('sandalia') || n.includes('crocs') || n.includes('slide')) {
            return `
              <g id="capaCalzado" filter="url(#svgAvatarShadow)">
                <ellipse cx="72" cy="318" rx="10.5" ry="3.5" fill="${acc}" stroke="${s}" stroke-width="0.9"/>
                <path d="M 64 302 C 64 299, 81 299, 81 302 L 82 312 C 81 314, 64 314, 63 312 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>

                <ellipse cx="97" cy="318" rx="10.5" ry="3.5" fill="${acc}" stroke="${s}" stroke-width="0.9"/>
                <path d="M 89 302 C 89 299, 106 299, 106 302 L 107 312 C 106 314, 89 314, 88 312 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
              </g>
            `;
        }

        // 3. Zapatos de Vestir Oxford / Mocasines Masculinos
        if (n.includes('oxford') || n.includes('derby') || n.includes('formal') || n.includes('mocas')) {
            return `
              <g id="capaCalzado" filter="url(#svgAvatarShadow)">
                <path d="M 64 294 C 62 300, 62 312, 63 320 C 64 322, 80 322, 83 319 C 83 313, 82 301, 80 294 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 63 318 Q 72 321 82 318" stroke="${acc}" stroke-width="1.3"/>
                <path d="M 89 294 C 87 300, 86 313, 86 319 C 89 322, 105 322, 106 320 C 107 312, 107 301, 105 294 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 87 318 Q 97 321 106 318" stroke="${acc}" stroke-width="1.3"/>
              </g>
            `;
        }

        // 4. Tenis Deportivos / Casuales Masculinos
        return `
          <g id="capaCalzado" filter="url(#svgAvatarShadow)">
            <path d="M 63 294 C 61 300, 61 310, 62 320 C 64 322, 80 322, 83 319 C 83 312, 82 300, 80 294 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
            <path d="M 62 318 Q 72 321 82 318" stroke="${acc}" stroke-width="1.6"/>
            <path d="M 67 298 L 77 302 M 66 304 L 76 308" stroke="${s}" stroke-width="0.8"/>

            <path d="M 89 294 C 87 300, 86 312, 86 319 C 89 322, 105 322, 106 320 C 107 310, 107 300, 105 294 Z" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
            <path d="M 87 318 Q 97 321 106 318" stroke="${acc}" stroke-width="1.6"/>
            <path d="M 101 298 L 91 302 M 102 304 L 92 308" stroke="${s}" stroke-width="0.8"/>
          </g>
        `;
    }
}

function generarSVGInferior(nombre, esHombre, paleta) {
    if (!nombre || !paleta) return '';
    const n = normalizarTextoClave(nombre);
    const fill = paleta.isPattern ? `url(#${paleta.patternId})` : `url(#gradAvatarInf)`;
    const s = paleta.stroke;
    const acc = paleta.accent;

    if (!esHombre) {
        if (n.includes('falda')) {
            // Regla estricta: si dice falda, minifalda o falda corta es CORTA (y=180).
            // Solo si explícitamente incluye 'larga' o 'maxi' es larga (y=265).
            // Solo si incluye 'midi' y NO dice 'mini' es midi (y=228).
            // Regla estricta: falda, minifalda o falda corta es CORTA (hemY=175, bien arriba de la rodilla)
            // Solo si explícitamente dice 'larga' o 'maxi' es larga hasta los tobillos (hemY=268)
            // Solo si dice 'midi' y NO dice 'mini' es midi a las rodillas (hemY=222)
            const esLarga = n.includes('larga') || n.includes('maxi') || n.includes('gala');
            const esMidi = n.includes('midi') && !n.includes('mini');
            const hemY = esLarga ? 268 : (esMidi ? 222 : 175);
            const hemXLeft = esLarga ? 40 : (esMidi ? 44 : 42);
            const hemXRight = esLarga ? 108 : (esMidi ? 104 : 106);
            const esTableada = n.includes('tableada') || n.includes('plisada') || n.includes('pliegue');

            let lineasPliegues = '';
            if (esTableada) {
                lineasPliegues = `
                  <line x1="58" y1="128" x2="54" y2="${hemY}" stroke="${s}" stroke-width="0.8" opacity="0.6"/>
                  <line x1="66" y1="127" x2="64" y2="${hemY}" stroke="${s}" stroke-width="0.8" opacity="0.6"/>
                  <line x1="74" y1="127" x2="74" y2="${hemY}" stroke="${s}" stroke-width="0.8" opacity="0.6"/>
                  <line x1="82" y1="127" x2="84" y2="${hemY}" stroke="${s}" stroke-width="0.8" opacity="0.6"/>
                  <line x1="90" y1="128" x2="94" y2="${hemY}" stroke="${s}" stroke-width="0.8" opacity="0.6"/>
                `;
            }

            return `
              <g id="capaInferior" filter="url(#svgAvatarShadow)">
                <path d="M 54 126 L 94 126 C 98 140, 102 158, ${hemXRight} ${hemY} L ${hemXLeft} ${hemY} C 46 158, 50 140, 54 126 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 54 126 Q 74 130 94 126" fill="none" stroke="${acc}" stroke-width="0.8"/>
                ${lineasPliegues}
              </g>
            `;
        }
        if (n.includes('short') || n.includes('shor') || n.includes('bermuda') || n.includes('biker') || n.includes('ciclista')) {
            return `
              <g id="capaInferior" filter="url(#svgAvatarShadow)">
                <path d="M 54 126 L 94 126 C 97 145, 98 165, 98 176 L 77 176 L 74 165 L 71 176 L 50 176 C 50 165, 51 145, 54 126 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 54 126 Q 74 130 94 126" fill="none" stroke="${acc}" stroke-width="0.8"/>
              </g>
            `;
        }
        // Pantalón o Jeans Acampanados / Flare (Diseño estilizado con vuelo desde la rodilla)
        const esAcampanado = n.includes('acampanad') || n.includes('campana') || n.includes('flare') || n.includes('bootcut') || n.includes('pata de elefante') || n.includes('wide leg') || n.includes('palazzo');
        if (esAcampanado) {
            const stitchColor = acc || '#D4AF37';
            return `
              <g id="capaInferior" filter="url(#svgAvatarShadow)">
                <!-- Silueta Principal de Pantalón Acampanado / Bell-bottom Flare -->
                <path d="M 54 126 
                         C 50 145, 50 160, 52 178 
                         C 54 195, 56 215, 57 230 
                         C 55 252, 47 275, 43 296 
                         Q 61 299, 78 296 
                         C 74 275, 71 252, 69 230 
                         C 70 215, 72 195, 74 175 
                         C 76 195, 78 215, 79 230 
                         C 77 252, 74 275, 70 296 
                         Q 87 299, 105 296 
                         C 101 275, 93 252, 91 230 
                         C 92 215, 94 195, 96 178 
                         C 98 160, 98 145, 94 126 Z" 
                      fill="${fill}" stroke="${s}" stroke-width="1.1"/>

                <!-- Pretina con pespunte y trabillas -->
                <path d="M 54 126 Q 74 130 94 126 L 94 133 Q 74 137 54 133 Z" fill="rgba(0,0,0,0.06)" stroke="${s}" stroke-width="0.8"/>
                <line x1="60" y1="126" x2="60" y2="133" stroke="${stitchColor}" stroke-width="1"/>
                <line x1="70" y1="127" x2="70" y2="134" stroke="${stitchColor}" stroke-width="1"/>
                <line x1="78" y1="127" x2="78" y2="134" stroke="${stitchColor}" stroke-width="1"/>
                <line x1="88" y1="126" x2="88" y2="133" stroke="${stitchColor}" stroke-width="1"/>

                <!-- Botón de remache metálico y bragueta de mezclilla -->
                <circle cx="74" cy="130" r="1.6" fill="${stitchColor}" stroke="#8A6B1A" stroke-width="0.4"/>
                <path d="M 74 133 L 74 152 Q 79 157 74 162" fill="none" stroke="${stitchColor}" stroke-width="0.9" stroke-dasharray="2,1"/>

                <!-- Bolsillos curvos frontales estilo denim con remaches -->
                <path d="M 56 133 Q 66 135 68 147" fill="none" stroke="${stitchColor}" stroke-width="0.9" stroke-dasharray="2,1"/>
                <circle cx="56" cy="134" r="0.8" fill="${stitchColor}"/>
                <circle cx="68" cy="147" r="0.8" fill="${stitchColor}"/>
                <line x1="61" y1="134" x2="66" y2="134.5" stroke="${stitchColor}" stroke-width="0.7"/>

                <path d="M 92 133 Q 82 135 80 147" fill="none" stroke="${stitchColor}" stroke-width="0.9" stroke-dasharray="2,1"/>
                <circle cx="92" cy="134" r="0.8" fill="${stitchColor}"/>
                <circle cx="80" cy="147" r="0.8" fill="${stitchColor}"/>

                <!-- Desvanecido / deslavado central en muslos y espinillas -->
                <path d="M 63 180 C 62 210, 61 240, 60 294" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2.5" stroke-linecap="round"/>
                <path d="M 85 180 C 86 210, 87 240, 88 294" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2.5" stroke-linecap="round"/>

                <!-- Costuras de vuelo acampanado exterior -->
                <path d="M 57 230 C 55 252, 47 275, 43 296" fill="none" stroke="${stitchColor}" stroke-width="0.8" stroke-dasharray="2.5,1.5"/>
                <path d="M 91 230 C 93 252, 101 275, 105 296" fill="none" stroke="${stitchColor}" stroke-width="0.8" stroke-dasharray="2.5,1.5"/>

                <!-- Dobladillo curvo sobre el calzado -->
                <path d="M 44 293 Q 61 296, 77 293" fill="none" stroke="${stitchColor}" stroke-width="0.9" stroke-dasharray="2,1"/>
                <path d="M 71 293 Q 87 296, 104 293" fill="none" stroke="${stitchColor}" stroke-width="0.9" stroke-dasharray="2,1"/>
              </g>
            `;
        }

        // Pantalones rectos, licras, leggings o jeans clásicos
        return `
          <g id="capaInferior" filter="url(#svgAvatarShadow)">
            <path d="M 54 126 L 94 126 C 97 145, 98 165, 96 178 L 90 286 L 76 286 L 74 175 L 72 286 L 58 286 L 52 178 C 50 165, 51 145, 54 126 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
            <path d="M 54 126 Q 74 130 94 126" fill="none" stroke="${acc}" stroke-width="0.7"/>
            <line x1="74" y1="126" x2="74" y2="175" stroke="${s}" stroke-width="0.8"/>
          </g>
        `;
    } else {
        if (n.includes('short') || n.includes('shor') || n.includes('bermuda') || n.includes('biker')) {
            return `
              <g id="capaInferior" filter="url(#svgAvatarShadow)">
                <path d="M 60 144 L 112 144 C 114 165, 115 185, 114 205 L 90 205 L 86 182 L 82 205 L 58 205 C 57 185, 58 165, 60 144 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 60 147 L 112 147" stroke="${acc}" stroke-width="0.7" stroke-dasharray="2,1"/>
              </g>
            `;
        }
        if (n.includes('acampanad') || n.includes('campana') || n.includes('flare') || n.includes('bootcut')) {
            const stitchColor = acc || '#D4AF37';
            return `
              <g id="capaInferior" filter="url(#svgAvatarShadow)">
                <path d="M 60 144 L 112 144 C 114 165, 115 185, 114 205 L 111 230 C 112 255, 118 280, 120 296 L 93 296 C 92 275, 90 255, 88 230 C 87 215, 87 200, 86 182 C 85 200, 85 215, 84 230 C 82 255, 80 275, 79 296 L 52 296 C 54 280, 60 255, 61 230 L 58 205 C 57 185, 58 165, 60 144 Z" fill="${fill}" stroke="${s}" stroke-width="1.1"/>
                <path d="M 60 148 L 112 148" stroke="${stitchColor}" stroke-width="0.8" stroke-dasharray="2,1"/>
                <line x1="86" y1="148" x2="86" y2="182" stroke="${s}" stroke-width="0.9"/>
                <path d="M 61 230 C 60 255, 54 280, 52 296" fill="none" stroke="${stitchColor}" stroke-width="0.8" stroke-dasharray="2.5,1.5"/>
                <path d="M 111 230 C 112 255, 118 280, 120 296" fill="none" stroke="${stitchColor}" stroke-width="0.8" stroke-dasharray="2.5,1.5"/>
              </g>
            `;
        }
        if (n.includes('pants') || n.includes('panst') || n.includes('jogger') || n.includes('joger') || n.includes('pijama') || n.includes('chandal') || n.includes('descanso')) {
            return `
              <g id="capaInferior" filter="url(#svgAvatarShadow)">
                <path d="M 59 143 L 113 143 L 113 149 L 59 149 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <line x1="59" y1="146" x2="113" y2="146" stroke="${acc}" stroke-width="0.8" stroke-dasharray="2,1"/>
                <circle cx="83" cy="146" r="1" fill="${s}"/>
                <circle cx="89" cy="146" r="1" fill="${s}"/>
                <path d="M 83 146 Q 81 154 83 158 M 89 146 Q 91 154 89 158" fill="none" stroke="${s}" stroke-width="1.2"/>
                <path d="M 59 149 L 113 149 C 114 168, 115 185, 114 195 L 107 290 L 92 290 L 86 182 L 80 290 L 65 290 L 58 195 C 57 185, 58 168, 59 149 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <rect x="65" y="290" width="15" height="5" rx="1.5" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <rect x="92" y="290" width="15" height="5" rx="1.5" fill="${fill}" stroke="${s}" stroke-width="1"/>
                <line x1="86" y1="149" x2="86" y2="182" stroke="${s}" stroke-width="0.9"/>
              </g>
            `;
        }
        return `
          <g id="capaInferior" filter="url(#svgAvatarShadow)">
            <path d="M 60 144 L 112 144 C 113 162, 114 180, 114 192 L 109 295 L 91 295 L 86 182 L 81 295 L 63 295 L 58 192 C 58 180, 59 162, 60 144 Z" fill="${fill}" stroke="${s}" stroke-width="1"/>
            <path d="M 60 147 L 112 147" stroke="${acc}" stroke-width="0.7" stroke-dasharray="2,1"/>
            <line x1="86" y1="144" x2="86" y2="182" stroke="${s}" stroke-width="0.9"/>
          </g>
        `;
    }
}

function generarSVGSuperior(nombre, esHombre, paleta) {
    if (!nombre || !paleta) return '';
    const n = normalizarTextoClave(nombre);
    const fill = paleta.isPattern ? `url(#${paleta.patternId})` : `url(#gradAvatarSup)`;
    const s = paleta.stroke;
    const acc = paleta.accent;

    if (!esHombre) {
        if (n.includes('vestido')) {
            const esLargo = n.includes('largo') || n.includes('maxi') || n.includes('gala');
            const esMidi = n.includes('midi') && !n.includes('mini');
            const hemY = esLargo ? 268 : (esMidi ? 230 : 185);
            const hemXLeft = esLargo ? 32 : (esMidi ? 34 : 38);
            const hemXRight = esLargo ? 116 : (esMidi ? 114 : 110);

            return `
              <g id="capaSuperior" filter="url(#svgAvatarShadow)">
                <path d="M 64 63 C 65 72, 53 74, 53 92 C 53 108, 54 124, 54 126 C 54 130, ${hemXLeft + 4} ${hemY - 12}, ${hemXLeft} ${hemY} C 55 ${hemY + 4}, 93 ${hemY + 4}, ${hemXRight} ${hemY} C ${hemXRight - 4} ${hemY - 12}, 94 130, 94 126 C 94 124, 95 108, 95 92 C 95 74, 83 72, 84 63 C 79 67, 69 67, 64 63 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 64 63 Q 74 74 84 63" fill="none" stroke="${s}" stroke-width="1.2"/>
                <path d="M 54 126 Q 74 130 94 126" fill="none" stroke="${acc}" stroke-width="0.8" opacity="0.7"/>
              </g>
            `;
        }

        if (n.includes('crop') || n.includes('top deportivo')) {
            return `
              <g id="capaSuperior" filter="url(#svgAvatarShadow)">
                <path d="M 64 63 C 65 72, 53 74, 53 92 C 53 106, 54 114, 54 118 L 94 118 C 94 114, 95 106, 95 92 C 95 74, 83 72, 84 63 C 79 67, 69 67, 64 63 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 64 63 Q 74 73 84 63" fill="none" stroke="${s}" stroke-width="1.1"/>
                <line x1="54" y1="118" x2="94" y2="118" stroke="${acc}" stroke-width="0.8"/>
              </g>
            `;
        }

        // Blusa, playera, camisa o suéter con mangas coordinadas
        let mangasHtml = '';
        const esMangaCorta = n.includes('manga corta') || n.includes('corta') || n.includes('playera') || n.includes('camiseta');
        const esMangaLarga = n.includes('manga larga') || n.includes('camisa') || n.includes('sudadera') || n.includes('sueter');

        if (esMangaCorta) {
            mangasHtml = `
              <path d="M 46 65 L 36 96 L 49 101 L 52 76 Z" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
              <path d="M 102 65 L 112 96 L 99 101 L 96 76 Z" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
            `;
        } else if (esMangaLarga) {
            mangasHtml = `
              <path d="M 46 65 L 33 146 L 45 145 L 52 82 Z" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
              <path d="M 102 65 L 115 146 L 103 145 L 96 82 Z" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
            `;
        }

        return `
          <g id="capaSuperior" filter="url(#svgAvatarShadow)">
            ${mangasHtml}
            <path d="M 64 63 C 65 72, 52 74, 52 106 C 52 118, 54 126, 54 138 L 94 138 C 94 126, 96 118, 96 106 C 96 74, 83 70, 84 63 C 79 67, 69 67, 64 63 Z"
                  fill="${fill}" stroke="${s}" stroke-width="1"/>
            <path d="M 64 63 Q 74 73 84 63" fill="none" stroke="${s}" stroke-width="1.1"/>
            <path d="M 54 138 Q 74 141 94 138" fill="none" stroke="${acc}" stroke-width="0.7"/>
          </g>
        `;
    } else {
        if (n.includes('camisa') || n.includes('cuello') || n.includes('formal')) {
            return `
              <g id="capaSuperior" filter="url(#svgAvatarShadow)">
                <path d="M 76 54 L 54 62 C 46 72, 40 92, 40 106 L 50 108 C 53 94, 55 80, 60 76 L 60 148 L 112 148 L 112 76 C 117 80, 119 94, 122 108 L 132 106 C 132 92, 126 72, 118 62 L 96 54 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <polygon points="76,54 86,66 74,68 70,58" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
                <polygon points="96,54 86,66 98,68 102,58" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
                <line x1="86" y1="66" x2="86" y2="148" stroke="${acc}" stroke-width="1"/>
                <circle cx="86" cy="80" r="1" fill="${s}"/>
                <circle cx="86" cy="100" r="1" fill="${s}"/>
                <circle cx="86" cy="120" r="1" fill="${s}"/>
                <circle cx="86" cy="140" r="1" fill="${s}"/>
              </g>
            `;
        }
        if (n.includes('sudadera') || n.includes('hoodie') || n.includes('sueter') || n.includes('suéter') || n.includes('pijama') || n.includes('bata')) {
            const tieneCapucha = n.includes('hoodie') || n.includes('capucha');
            return `
              <g id="capaSuperior" filter="url(#svgAvatarShadow)">
                <path d="M 76 54 L 52 61 C 42 74, 34 100, 32 138 L 42 140 C 44 115, 48 90, 58 76 L 58 150 L 114 150 L 114 76 C 124 90, 128 115, 130 140 L 140 138 C 138 100, 130 74, 120 61 L 96 54 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 76 54 Q 86 64 96 54" fill="none" stroke="${s}" stroke-width="1.2"/>
                ${tieneCapucha ? `
                <path d="M 72 56 Q 64 45 74 38 Q 86 35 98 38 Q 108 45 100 56" fill="none" stroke="${s}" stroke-width="1" stroke-dasharray="2,1"/>
                <path d="M 83 60 L 83 74 M 89 60 L 89 74" stroke="${acc}" stroke-width="1.2"/>
                ` : ''}
                <path d="M 68 150 L 72 132 L 100 132 L 104 150 Z" fill="${fill}" stroke="${s}" stroke-width="0.8" opacity="0.85"/>
                <rect x="58" y="146" width="56" height="5" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
              </g>
            `;
        }
        return `
          <g id="capaSuperior" filter="url(#svgAvatarShadow)">
            <path d="M 76 54 L 54 62 C 46 72, 40 92, 40 106 L 50 108 C 53 94, 55 80, 60 76 L 60 148 L 112 148 L 112 76 C 117 80, 119 94, 122 108 L 132 106 C 132 92, 126 72, 118 62 L 96 54 Z"
                  fill="${fill}" stroke="${s}" stroke-width="1"/>
            <path d="M 76 54 Q 86 64 96 54" fill="none" stroke="${s}" stroke-width="1.2"/>
            <path d="M 60 148 L 112 148" stroke="${acc}" stroke-width="0.8"/>
          </g>
        `;
    }
}

function generarSVGAbrigo(nombre, supNombre, esHombre, paleta) {
    if (!nombre || !paleta) return '';
    const n = normalizarTextoClave(nombre);
    const fill = paleta.isPattern ? `url(#${paleta.patternId})` : `url(#gradAvatarAbr)`;
    const s = paleta.stroke;
    const acc = paleta.accent;

    if (!esHombre) {
        // CHALECO: Prenda sin mangas ajustada al torso con solapas y centro abierto
        if (n.includes('chaleco')) {
            return `
              <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
                <!-- Lado Izquierdo del Chaleco (Sin mangas, silueta abierta) -->
                <path d="M 64 62 L 46 64 C 48 82, 51 98, 52 110 L 53 140 L 68 140 L 68 85 L 64 62 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <!-- Lado Derecho del Chaleco (Sin mangas, silueta abierta) -->
                <path d="M 84 62 L 102 64 C 100 82, 97 98, 96 110 L 95 140 L 80 140 L 80 85 L 84 62 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <!-- Solapa Izquierda -->
                <polygon points="64,62 72,92 64,92 56,72" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
                <!-- Solapa Derecha -->
                <polygon points="84,62 76,92 84,92 92,72" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
              </g>
            `;
        }

        // CROP JACKET / CHAMARRA CORTA / BIKER
        if (n.includes('crop') || n.includes('cazadora') || n.includes('biker') || n.includes('corta')) {
            return `
              <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
                <path d="M 64 63 L 42 67 C 37 78, 33 98, 34 126 L 44 124 C 44 105, 47 85, 52 82 L 53 124 L 62 123 L 64 63 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 84 63 L 106 67 C 111 78, 115 98, 114 126 L 104 124 C 104 105, 101 85, 96 82 L 95 124 L 86 123 L 84 63 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 64 63 L 57 74 L 63 80" fill="none" stroke="${acc}" stroke-width="0.8"/>
                <path d="M 84 63 L 91 74 L 85 80" fill="none" stroke="${acc}" stroke-width="0.8"/>
                <path d="M 44 121 L 34 123" stroke="${acc}" stroke-width="0.6" stroke-dasharray="1.5,1"/>
                <path d="M 104 121 L 114 123" stroke="${acc}" stroke-width="0.6" stroke-dasharray="1.5,1"/>
              </g>
            `;
        }

        // GABARDINA / TRENCH / TRENCA
        if (n.includes('gabardina') || n.includes('trench') || n.includes('trenca')) {
            return `
              <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
                <path d="M 64 62 L 40 66 C 35 78, 31 105, 32 152 L 44 150 C 45 125, 48 98, 52 88 L 52 225 L 96 225 L 96 88 C 100 98, 103 125, 104 150 L 116 152 C 117 105, 113 78, 108 66 L 84 62 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 64 62 L 74 105 L 58 105" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
                <path d="M 84 62 L 74 105 L 90 105" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
                <rect x="50" y="126" width="48" height="6" fill="${fill}" stroke="${acc}" stroke-width="0.8"/>
              </g>
            `;
        }

        // BLAZER SASTRE / SACO (Silueta estructurada abierta al centro: deja visible la blusa y el escote)
        if (n.includes('blazer') || n.includes('saco')) {
            return `
              <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
                <!-- Lado y Manga Izquierda del Blazer -->
                <path d="M 64 62 L 42 66 C 37 76, 33 96, 34 142 L 46 142 C 46 120, 50 100, 53 92 L 54 146 L 66 146 L 68 98 L 64 62 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <!-- Solapa con muesca izquierda -->
                <polygon points="64,62 73,92 65,94 58,74" fill="${fill}" stroke="${s}" stroke-width="0.8"/>

                <!-- Lado y Manga Derecha del Blazer -->
                <path d="M 84 62 L 106 66 C 111 76, 115 96, 114 142 L 102 142 C 102 120, 98 100, 95 92 L 94 146 L 82 146 L 80 98 L 84 62 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <!-- Solapa con muesca derecha -->
                <polygon points="84,62 75,92 83,94 90,74" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
              </g>
            `;
        }

        // ABRIGO GENERAL
        return `
          <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
            <path d="M 64 62 L 38 66 C 34 78, 31 102, 32 144 L 44 142 C 45 120, 48 98, 52 88 L 52 148 L 96 148 L 96 88 C 100 98, 103 120, 104 142 L 116 144 C 117 102, 114 78, 110 66 L 84 62 Z"
                  fill="${fill}" stroke="${s}" stroke-width="1"/>
          </g>
        `;
    } else {
        // BLAZER SASTRE / SACO FORMAL MASCULINO (Estructurado con solapas abiertas y botón)
        if (n.includes('blazer') || n.includes('saco')) {
            return `
              <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
                <path d="M 72 54 L 44 62 C 38 74, 34 102, 34 160 L 48 158 C 49 130, 54 102, 60 90 L 60 152 L 76 152 L 80 100 L 72 54 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <polygon points="72,54 82,92 72,94 64,72" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
                <path d="M 100 54 L 128 62 C 134 74, 138 102, 138 160 L 124 158 C 123 130, 118 102, 112 90 L 112 152 L 96 152 L 92 100 L 100 54 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <polygon points="100,54 90,92 100,94 108,72" fill="${fill}" stroke="${s}" stroke-width="0.9"/>
                <circle cx="86" cy="116" r="1.5" fill="${acc}" stroke="${s}" stroke-width="0.7"/>
              </g>
            `;
        }
        if (n.includes('chaleco')) {
            return `
              <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
                <path d="M 74 54 L 56 60 C 58 76, 60 92, 60 106 L 60 148 L 78 148 L 78 82 L 74 54 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <path d="M 98 54 L 116 60 C 114 76, 112 92, 112 106 L 112 148 L 94 148 L 94 82 L 98 54 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
              </g>
            `;
        }
        if (n.includes('gabardina') || n.includes('abrigo')) {
            return `
              <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
                <path d="M 72 54 L 42 62 C 36 74, 32 105, 33 162 L 45 160 C 46 130, 50 100, 56 88 L 56 230 L 116 230 L 116 88 C 122 100, 126 130, 127 160 L 139 162 C 140 105, 136 74, 130 62 L 100 54 Z"
                      fill="${fill}" stroke="${s}" stroke-width="1"/>
                <rect x="54" y="146" width="64" height="6" fill="${fill}" stroke="${acc}" stroke-width="0.8"/>
              </g>
            `;
        }
        return `
          <g id="capaAbrigo" filter="url(#svgAvatarShadow)">
            <path d="M 72 54 L 44 62 C 38 74, 34 102, 34 160 L 46 158 C 47 130, 52 102, 58 90 L 58 152 L 114 152 L 114 90 C 120 102, 125 130, 126 158 L 138 160 C 138 102, 134 74, 128 62 L 100 54 Z"
                  fill="${fill}" stroke="${s}" stroke-width="1"/>
            <line x1="86" y1="58" x2="86" y2="152" stroke="${acc}" stroke-width="1"/>
          </g>
        `;
    }
}

function generarSVGAccesorio(nombre, esHombre, paleta) {
    if (!nombre || !paleta) return '';
    const n = normalizarTextoClave(nombre);
    const fill = paleta.isPattern ? `url(#${paleta.patternId})` : `url(#gradAvatarAcc)`;
    const s = paleta.stroke;
    const acc = paleta.accent;

    let svgParts = [];

    // 1. Collares / Cadenas / Dijes / Gargantillas
    if (n.includes('collar') || n.includes('cadena') || n.includes('dije') || n.includes('gargantilla')) {
        if (!esHombre) {
            svgParts.push(`
              <!-- Collar / Dije Femenino -->
              <path d="M 66 64 Q 74 76 82 64" fill="none" stroke="${s}" stroke-width="1.3"/>
              <circle cx="74" cy="76" r="1.8" fill="${fill}" stroke="${s}" stroke-width="0.7"/>
              <circle cx="74" cy="76" r="0.7" fill="#FFFFFF"/>
            `);
        } else {
            svgParts.push(`
              <!-- Cadena / Dije Masculino -->
              <path d="M 76 56 Q 86 68 96 56" fill="none" stroke="${s}" stroke-width="1.5"/>
              <circle cx="86" cy="68" r="2.0" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
            `);
        }
    }

    // 2. Aretes / Pendientes / Arracadas / Broqueles
    if (n.includes('arete') || n.includes('pendiente') || n.includes('arracada') || n.includes('broquel')) {
        if (!esHombre) {
            svgParts.push(`
              <!-- Aretes Femeninos (Ambas orejas) -->
              <circle cx="61" cy="41" r="1.3" fill="${fill}" stroke="${s}" stroke-width="0.5"/>
              <line x1="61" y1="41" x2="61" y2="44.5" stroke="${s}" stroke-width="0.8"/>
              <circle cx="61" cy="45" r="1.1" fill="${fill}" stroke="${s}" stroke-width="0.4"/>

              <circle cx="87" cy="41" r="1.3" fill="${fill}" stroke="${s}" stroke-width="0.5"/>
              <line x1="87" y1="41" x2="87" y2="44.5" stroke="${s}" stroke-width="0.8"/>
              <circle cx="87" cy="45" r="1.1" fill="${fill}" stroke="${s}" stroke-width="0.4"/>
            `);
        } else {
            svgParts.push(`
              <!-- Broquel Masculino (Oreja izquierda) -->
              <circle cx="72" cy="34" r="1.2" fill="${fill}" stroke="${s}" stroke-width="0.5"/>
            `);
        }
    }

    // 3. Anillos
    if (n.includes('anillo')) {
        if (!esHombre) {
            svgParts.push(`
              <!-- Anillos en manos -->
              <ellipse cx="34" cy="180" rx="1.6" ry="1.0" fill="${fill}" stroke="${s}" stroke-width="0.6"/>
              <ellipse cx="114" cy="180" rx="1.6" ry="1.0" fill="${fill}" stroke="${s}" stroke-width="0.6"/>
            `);
        } else {
            svgParts.push(`
              <ellipse cx="40" cy="190" rx="1.8" ry="1.2" fill="${fill}" stroke="${s}" stroke-width="0.6"/>
            `);
        }
    }

    // 4. Pulseras / Brazaletes
    if (n.includes('pulsera') || n.includes('brazalete') || n.includes('esclava')) {
        if (!esHombre) {
            svgParts.push(`
              <!-- Pulseras en muñecas -->
              <ellipse cx="34" cy="167" rx="2.6" ry="1.2" fill="none" stroke="${s}" stroke-width="1.3"/>
              <circle cx="35" cy="167" r="0.8" fill="${acc}"/>
              <ellipse cx="114" cy="167" rx="2.6" ry="1.2" fill="none" stroke="${s}" stroke-width="1.3"/>
              <circle cx="115" cy="167" r="0.8" fill="${acc}"/>
            `);
        } else {
            svgParts.push(`
              <ellipse cx="40" cy="176" rx="3.0" ry="1.4" fill="none" stroke="${s}" stroke-width="1.5"/>
            `);
        }
    }

    // 5. Cinto / Cinturón
    if (n.includes('cinto') || n.includes('cinturon')) {
        if (!esHombre) {
            svgParts.push(`
              <!-- Cinto a la cintura -->
              <rect x="54" y="124" width="40" height="4.5" rx="1" fill="#78350F" stroke="#451A03" stroke-width="0.6"/>
              <rect x="71" y="123.5" width="6" height="5.5" rx="1" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
            `);
        } else {
            svgParts.push(`
              <rect x="60" y="142" width="52" height="5.0" rx="1" fill="#78350F" stroke="#451A03" stroke-width="0.6"/>
              <rect x="83" y="141.5" width="7" height="6.0" rx="1" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
            `);
        }
    }

    // 6. Bolso / Cartera / Clutch / Tote / Barrel / Crossbody
    if (n.includes('bols') || n.includes('tote') || n.includes('crossbody') || n.includes('clutch') || n.includes('barrel')) {
        if (!esHombre) {
            svgParts.push(`
              <!-- Bolso de mano estilizado con paleta real -->
              <path d="M 28 152 C 28 138, 34 138, 34 152" fill="none" stroke="${s}" stroke-width="1.4"/>
              <rect x="20" y="152" width="20" height="26" rx="3" fill="${fill}" stroke="${s}" stroke-width="1"/>
              <circle cx="30" cy="162" r="1.5" fill="${acc}" stroke="${s}" stroke-width="0.6"/>
            `);
        }
    } else if (n.includes('portafolio') || n.includes('maletin')) {
        svgParts.push(`
          <rect x="22" y="166" width="18" height="34" rx="2" fill="${fill}" stroke="${s}" stroke-width="1"/>
          <line x1="22" y1="182" x2="40" y2="182" stroke="${acc}" stroke-width="1"/>
          <path d="M 28 166 C 28 158, 34 158, 34 166" fill="none" stroke="${s}" stroke-width="1.2"/>
        `);
    }

    // 7. Mochila
    if (n.includes('mochila')) {
        const xC = esHombre ? 86 : 74;
        svgParts.push(`
          <!-- Tirantes de mochila universitaria -->
          <path d="M ${xC - 18} 66 L ${xC - 16} 120" stroke="#334155" stroke-width="2.6" opacity="0.85"/>
          <path d="M ${xC + 18} 66 L ${xC + 16} 120" stroke="#334155" stroke-width="2.6" opacity="0.85"/>
        `);
    }

    // 8. Reloj
    if (n.includes('reloj')) {
        const xW = esHombre ? 38 : 33;
        const yW = esHombre ? 175 : 167;
        svgParts.push(`
          <!-- Reloj de pulso -->
          <rect x="${xW - 2.5}" y="${yW - 2.5}" width="5" height="5" rx="1" fill="${fill}" stroke="${s}" stroke-width="0.8"/>
          <circle cx="${xW}" cy="${yW}" r="1.4" fill="#FFFFFF"/>
        `);
    }

    // 9. Lentes / Gafas
    if (n.includes('lente') || n.includes('gafa')) {
        const xG = esHombre ? 86 : 74;
        svgParts.push(`
          <!-- Lentes de sol estilizados -->
          <rect x="${xG - 9}" y="37" width="8" height="5" rx="1" fill="rgba(15,23,42,0.85)" stroke="#000000" stroke-width="0.6"/>
          <rect x="${xG + 1}" y="37" width="8" height="5" rx="1" fill="rgba(15,23,42,0.85)" stroke="#000000" stroke-width="0.6"/>
          <line x1="${xG - 1}" y1="39" x2="${xG + 1}" y2="39" stroke="#000000" stroke-width="0.8"/>
        `);
    }

    if (svgParts.length === 0) return '';
    return `<g id="capaAccesorio" filter="url(#svgAvatarShadow)">${svgParts.join('')}</g>`;
}

/**
 * ============================================================================
 * MOTOR DE VALORACIÓN ECONÓMICA DE PRENDAS Y OUTFITS (REQUISITO 2)
 * ============================================================================
 */
function calcularPrecioPrendaIndividual(nombrePrenda, categoriaFallback = 'Superior') {
    if (!nombrePrenda) return 0;
    const prendas = obtenerPrendasGuardadas();
    const limpia = (nombrePrenda || '').toLowerCase().trim();

    // 1. Coincidencia directa en las prendas guardadas por el usuario
    const encontrada = prendas.find(p => (p.nombre || '').toLowerCase().trim() === limpia);
    if (encontrada && typeof encontrada.precio === 'number' && encontrada.precio > 0) {
        return encontrada.precio;
    }

    // 2. Precios asignados según corte, categoría y prenda de catálogo
    if (limpia.includes('esmoquin') || limpia.includes('traje')) return 980.00;
    if (limpia.includes('vestido corto') || limpia.includes('vestido camisero') || limpia.includes('vestido')) return 890.00;
    if (limpia.includes('gabardina') || limpia.includes('abrigo') || limpia.includes('chamarra')) return 850.00;
    if (limpia.includes('blazer') || limpia.includes('saco') || limpia.includes('chaleco')) return 750.00;
    if (limpia.includes('pantalon') || limpia.includes('pantalón') || limpia.includes('jeans')) return 690.00;
    if (limpia.includes('stiletto') || limpia.includes('tacon') || limpia.includes('tacón') || limpia.includes('derby') || limpia.includes('oxford')) return 890.00;
    if (limpia.includes('tenis') || limpia.includes('sneaker') || limpia.includes('bota')) return 650.00;
    if (limpia.includes('falda') || limpia.includes('short') || limpia.includes('jogger') || limpia.includes('pants')) return 490.00;
    if (limpia.includes('camisa') || limpia.includes('blusa') || limpia.includes('sudadera')) return 450.00;
    if (limpia.includes('top') || limpia.includes('playera') || limpia.includes('licra') || limpia.includes('polo')) return 350.00;
    if (limpia.includes('pantuflas') || limpia.includes('sandalia')) return 350.00;
    if (limpia.includes('bolsa') || limpia.includes('barrel') || limpia.includes('tote') || limpia.includes('maletin')) return 490.00;
    if (limpia.includes('collar') || limpia.includes('reloj') || limpia.includes('lentes') || limpia.includes('joyeria')) return 350.00;
    if (limpia.includes('gorra') || limpia.includes('antifaz') || limpia.includes('cinturon')) return 250.00;

    return 350.00;
}

function calcularCostoOutfitTotal(c) {
    if (!c) return { total: 0, items: [], cantidad: 0 };
    let total = 0;
    const items = [];

    if (c.superior) {
        const p = calcularPrecioPrendaIndividual(c.superior, 'Superior');
        total += p;
        items.push({ nombre: c.superior, cat: 'Superior', icono: (c.superior.toLowerCase().includes('vestido') ? '👗' : '👕'), precio: p });
    }
    const esVestido = (c.superior || '').toLowerCase().includes('vestido');
    if (!esVestido && c.inferior) {
        const p = calcularPrecioPrendaIndividual(c.inferior, 'Inferior');
        total += p;
        items.push({ nombre: c.inferior, cat: 'Inferior', icono: '👖', precio: p });
    }
    if (c.calzado) {
        const p = calcularPrecioPrendaIndividual(c.calzado, 'Calzado');
        total += p;
        items.push({ nombre: c.calzado, cat: 'Calzado', icono: '👟', precio: p });
    }
    if (c.abrigo) {
        const p = calcularPrecioPrendaIndividual(c.abrigo, 'Abrigo');
        total += p;
        items.push({ nombre: c.abrigo, cat: 'Abrigo', icono: '🧥', precio: p });
    }
    if (c.accesorio) {
        const p = calcularPrecioPrendaIndividual(c.accesorio, 'Accesorio');
        total += p;
        items.push({ nombre: c.accesorio, cat: 'Accesorio', icono: '💍', precio: p });
    }

    return { total, items, cantidad: items.length };
}

/**
 * Genera el marcado vectorial SVG completo para renderizar prendas sobre el avatar
 * (Reutilizable tanto para el probador principal como para las miniaturas en Favoritos - Requisito 4)
 */
function generarSvgPrendasHtmlCompleto(c, genero, uniqueSuffix = '') {
    if (!c || (!c.superior && !c.inferior && !c.calzado && !c.abrigo && !c.accesorio)) {
        return '';
    }

    const esHombre = genero === 'hombre';
    const pSup = c.superior ? obtenerPaletaColor(c.superior, 'Superior') : null;
    const pInf = c.inferior ? obtenerPaletaColor(c.inferior, 'Inferior') : null;
    const pCalz = c.calzado ? obtenerPaletaColor(c.calzado, 'Calzado') : null;
    const pAbr = c.abrigo ? obtenerPaletaColor(c.abrigo, 'Abrigo') : null;
    const pAcc = c.accesorio ? obtenerPaletaColor(c.accesorio, 'Accesorio') : null;

    let defsHtml = `
      <defs>
        <filter id="svgAvatarShadow${uniqueSuffix}" x="-12%" y="-12%" width="124%" height="124%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" flood-opacity="0.32" />
        </filter>
        <pattern id="patronAnimalPrint${uniqueSuffix}" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#D97706"/>
          <ellipse cx="2" cy="3" rx="1.5" ry="1.2" fill="#451A03"/>
          <ellipse cx="6" cy="6" rx="1.8" ry="1.2" fill="#451A03"/>
          <circle cx="2" cy="7" r="0.8" fill="#1C1917"/>
          <circle cx="6" cy="2" r="0.7" fill="#1C1917"/>
        </pattern>
        <pattern id="patronLunares${uniqueSuffix}" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#FFFFFF"/>
          <circle cx="2.5" cy="2.5" r="1.3" fill="#1E293B"/>
          <circle cx="7.5" cy="7.5" r="1.3" fill="#1E293B"/>
        </pattern>
    `;

    if (pSup) {
        defsHtml += `
          <linearGradient id="gradAvatarSup${uniqueSuffix}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${pSup.grad[0]}" />
            <stop offset="50%" stop-color="${pSup.grad[1]}" />
            <stop offset="100%" stop-color="${pSup.grad[2]}" />
          </linearGradient>
        `;
    }
    if (pInf) {
        defsHtml += `
          <linearGradient id="gradAvatarInf${uniqueSuffix}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${pInf.grad[0]}" />
            <stop offset="50%" stop-color="${pInf.grad[1]}" />
            <stop offset="100%" stop-color="${pInf.grad[2]}" />
          </linearGradient>
        `;
    }
    if (pCalz) {
        defsHtml += `
          <linearGradient id="gradAvatarCalz${uniqueSuffix}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="${pCalz.grad[0]}" />
            <stop offset="50%" stop-color="${pCalz.grad[1]}" />
            <stop offset="100%" stop-color="${pCalz.grad[2]}" />
          </linearGradient>
        `;
    }
    if (pAbr) {
        defsHtml += `
          <linearGradient id="gradAvatarAbr${uniqueSuffix}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${pAbr.grad[0]}" />
            <stop offset="50%" stop-color="${pAbr.grad[1]}" />
            <stop offset="100%" stop-color="${pAbr.grad[2]}" />
          </linearGradient>
        `;
    }
    if (pAcc) {
        defsHtml += `
          <linearGradient id="gradAvatarAcc${uniqueSuffix}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${pAcc.grad[0]}" />
            <stop offset="50%" stop-color="${pAcc.grad[1]}" />
            <stop offset="100%" stop-color="${pAcc.grad[2]}" />
          </linearGradient>
        `;
    }
    defsHtml += `</defs>`;

    let capasHtml = '';

    // Capa 1: Calzado en pies
    if (c.calzado && pCalz) {
        capasHtml += generarSVGCalzado(c.calzado, esHombre, pCalz);
    }

    // Capa 2: Prenda Inferior (solo si no es vestido de cuerpo entero)
    const esVestido = (c.superior || '').toLowerCase().includes('vestido');
    if (!esVestido && c.inferior && pInf) {
        capasHtml += generarSVGInferior(c.inferior, esHombre, pInf);
    }

    // Capa 3: Prenda Superior (o Vestido de una pieza)
    if (c.superior && pSup) {
        capasHtml += generarSVGSuperior(c.superior, esHombre, pSup);
    }

    // Capa 4: Abrigo / Capa (Superpuesta sobre el torso/vestido)
    if (c.abrigo && pAbr) {
        capasHtml += generarSVGAbrigo(c.abrigo, c.superior, esHombre, pAbr);
    }

    // Capa 5: Accesorio / Joyería
    if (c.accesorio && pAcc) {
        capasHtml += generarSVGAccesorio(c.accesorio, esHombre, pAcc);
    }

    if (uniqueSuffix) {
        capasHtml = capasHtml.replace(/url\(#gradAvatarSup\)/g, `url(#gradAvatarSup${uniqueSuffix})`)
                             .replace(/url\(#gradAvatarInf\)/g, `url(#gradAvatarInf${uniqueSuffix})`)
                             .replace(/url\(#gradAvatarCalz\)/g, `url(#gradAvatarCalz${uniqueSuffix})`)
                             .replace(/url\(#gradAvatarAbr\)/g, `url(#gradAvatarAbr${uniqueSuffix})`)
                             .replace(/url\(#gradAvatarAcc\)/g, `url(#gradAvatarAcc${uniqueSuffix})`)
                             .replace(/url\(#svgAvatarShadow\)/g, `url(#svgAvatarShadow${uniqueSuffix})`)
                             .replace(/url\(#patronAnimalPrint\)/g, `url(#patronAnimalPrint${uniqueSuffix})`)
                             .replace(/url\(#patronLunares\)/g, `url(#patronLunares${uniqueSuffix})`);
    }

    return defsHtml + capasHtml;
}

function renderizarPrendasVisualesEnAvatar(c, genero) {
    const svg = document.getElementById('svgPrendasAvatar');
    if (!svg) return;

    if (!c || (!c.superior && !c.inferior && !c.calzado && !c.abrigo && !c.accesorio)) {
        svg.innerHTML = '';
        return;
    }

    const esHombre = genero === 'hombre';
    svg.setAttribute('viewBox', esHombre ? '0 0 166 328' : '0 0 156 322');
    const stageBox = document.getElementById('avatarStageBox');
    if (stageBox) {
        stageBox.style.aspectRatio = esHombre ? '166 / 328' : '156 / 322';
        stageBox.style.maxHeight = esHombre ? '328px' : '322px';
    }

    svg.innerHTML = generarSvgPrendasHtmlCompleto(c, genero, '');
}

/**
 * Actualiza la representación visual del AVATAR en el DOM
 * Sincroniza el avatar ilustrado (hombre o mujer) según el usuario y el género,
 * y superpone de forma realista las prendas generadas en SVG.
 */
function actualizarSiluetaVisual(compromiso, c, genero, tempActual, esLluvia) {
    const contenedorAvatarBase = document.getElementById('contenedorAvatarBase');
    const imgAvatarBase = document.getElementById('imgAvatarBase');
    const imgOutfitUser = document.getElementById('imgOutfitUser');
    const badgeSiluetaGuia = document.getElementById('badgeSiluetaGuia');
    const fotoGuardada = localStorage.getItem('smartwardrobe_foto_perfil_base');

    if (fotoGuardada) {
        if (imgOutfitUser) {
            imgOutfitUser.src = fotoGuardada;
            imgOutfitUser.classList.remove('oculto');
        }
        if (contenedorAvatarBase) {
            contenedorAvatarBase.classList.add('oculto');
        }
        if (badgeSiluetaGuia) {
            badgeSiluetaGuia.textContent = "✅ Tu Foto Base Calibrada • Proyectando prendas sobre ti";
        }
    } else {
        if (imgOutfitUser) {
            imgOutfitUser.classList.add('oculto');
        }
        if (contenedorAvatarBase) {
            contenedorAvatarBase.classList.remove('oculto');
        }
        const stageBox = document.getElementById('avatarStageBox');
        if (stageBox) {
            stageBox.style.aspectRatio = (genero === 'hombre') ? '166 / 328' : '156 / 322';
            stageBox.style.maxHeight = (genero === 'hombre') ? '328px' : '322px';
        }
        if (imgAvatarBase) {
            if (genero === 'hombre') {
                imgAvatarBase.src = 'assets/images/avatar-hombre.png';
                imgAvatarBase.alt = 'Avatar Base Masculino (Short)';
            } else {
                imgAvatarBase.src = 'assets/images/avatar-mujer.png';
                imgAvatarBase.alt = 'Avatar Base Femenino (Top y Licra)';
            }
        }
        if (badgeSiluetaGuia) {
            badgeSiluetaGuia.textContent = (genero === 'hombre')
                ? '👤 Avatar Base Masculino (Short) • Sube tu foto para vestirte'
                : '👤 Avatar Base Femenino (Top y Licra) • Sube tu foto para vestirte';
        }
    }

    // Renderizar prendas vectoriales realistas directamente sobre el avatar
    renderizarPrendasVisualesEnAvatar(c, genero);
}

let combinacionesActivas = [];
let indiceOutfitActual = 0;
let loteOutfitsActual = 0;
let toastTimeoutGlobal = null;

function mostrarNotificacionProbador(mensaje) {
    const toast = document.getElementById('toastProbador');
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.remove('oculto');
    toast.style.opacity = '1';
    clearTimeout(toastTimeoutGlobal);
    toastTimeoutGlobal = setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.classList.add('oculto'), 300);
    }, 2800);
}

function actualizarTodoElProbador() {
    const prendas = obtenerPrendasGuardadas();

    // ⚡ SECCIÓN 1: PARA AHORA (En este momento: hora real del reloj y clima en vivo)
    const fechaAhora = new Date();
    const horaActual = fechaAhora.getHours();
    const minutosActual = String(fechaAhora.getMinutes()).padStart(2, '0');
    const horaValor = `${String(horaActual).padStart(2, '0')}:${minutosActual}`;
    const esNocheCalculada = (horaActual < 6 || horaActual >= 20);

    const tempActual = parseInt(document.getElementById('climaDashTemp')?.textContent) || 18;
    const condicionTexto = document.getElementById('climaDashCondicion')?.textContent || 'Despejado';
    const esLluvia = condicionTexto.toLowerCase().includes('lluvia') || condicionTexto.toLowerCase().includes('chubasco');

    const selectCompromiso = document.getElementById('selectCompromiso');
    const compromiso = selectCompromiso ? selectCompromiso.value : 'oficina';
    const genero = detectarGeneroUsuario();

    const pinTextSup = document.getElementById('pinTextSuperior');
    const pinTextInf = document.getElementById('pinTextInferior');
    const pinTextCalz = document.getElementById('pinTextCalzado');
    const pinTextAbrigo = document.getElementById('pinTextAbrigo') || document.getElementById('pinTextExtra');
    const pinTextAccesorio = document.getElementById('pinTextAccesorio');
    const hudBadge = document.getElementById('hudBadgeClimaEvento');

    const listaOutfitActual = document.getElementById('listaOutfitActual');
    const outfitTituloLook = document.getElementById('outfitTituloLook');
    const outfitJustificacion = document.getElementById('outfitJustificacion');
    const badgeOutfitGenerado = document.getElementById('badgeOutfitGenerado');
    const btnLike = document.getElementById('btnLikeOutfit');

    // Estado cuando el usuario no tiene prendas registradas o vació su clóset:
    // El avatar se muestra completamente SIN ROPA (base limpia en top y licra / short),
    // con todos los pines ocultos, cero combinaciones generadas y mensaje de clóset vacío.
    if (!prendas || prendas.length === 0) {
        combinacionesActivas = [];
        indiceOutfitActual = 0;
        actualizarSiluetaVisual(compromiso, null, genero, tempActual, esLluvia);

        if (pinTextSup && pinTextSup.parentElement) pinTextSup.parentElement.classList.add('oculto');
        if (pinTextInf && pinTextInf.parentElement) pinTextInf.parentElement.classList.add('oculto');
        if (pinTextCalz && pinTextCalz.parentElement) pinTextCalz.parentElement.classList.add('oculto');
        if (pinTextAbrigo && pinTextAbrigo.parentElement) pinTextAbrigo.parentElement.classList.add('oculto');
        if (pinTextAccesorio && pinTextAccesorio.parentElement) pinTextAccesorio.parentElement.classList.add('oculto');

        const numPropuestaSpan = document.getElementById('numPropuestaActual');
        const lblLoteSpan = document.getElementById('lblLoteActual');
        if (numPropuestaSpan) numPropuestaSpan.textContent = `(0/0)`;
        if (lblLoteSpan) lblLoteSpan.textContent = `Sin outfits (Clóset vacío)`;

        if (hudBadge) {
            hudBadge.textContent = `${tempActual}°C • Clóset Vacío`;
        }
        if (outfitTituloLook) {
            outfitTituloLook.innerHTML = (genero === 'hombre')
                ? '✨ Probador Virtual Masculino (Clóset Vacío)'
                : '✨ Probador Virtual Femenino (Clóset Vacío)';
        }
        if (badgeOutfitGenerado) {
            badgeOutfitGenerado.textContent = '✨ Clóset Vacío';
        }
        if (outfitJustificacion) {
            outfitJustificacion.innerHTML = `Tu avatar se muestra actualmente <strong>sin ropa</strong> porque tu guardarropa está vacío. No se inventa ninguna prenda. Agrega tus prendas y accesorios en el gestor inferior para generar combinaciones basadas exclusivamente en tu ropa real.`;
        }
        if (listaOutfitActual) {
            listaOutfitActual.innerHTML = `<li><em>Tu guardarropa está vacío. ¡Registra tus prendas abajo para vestir a tu avatar con tu propia ropa!</em></li>`;
        }
        actualizarEstadoBotonLike();
        return;
    }

    // Sincronizar el texto del selector de compromiso según género (Amigos vs Amigas)
    const optAmigasEl = selectCompromiso ? selectCompromiso.querySelector('option[value="amigas"]') : null;
    if (optAmigasEl) {
        optAmigasEl.textContent = genero === 'hombre'
            ? '👥 Salida con Amigos / Plan Casual'
            : '☕ Comida con Amigas / Salida Casual';
    }

    const nombresCompromisos = {
        'oficina': { nombre: 'Oficina / Trabajo', estilo: 'Look Profesional Estructurado', icono: '💼' },
        'clases': { nombre: 'Clases / Universidad', estilo: 'Look Smart & Casual Campus', icono: '📚' },
        'amigas': { nombre: genero === 'hombre' ? 'Salida con Amigos' : 'Comida con Amigas', estilo: genero === 'hombre' ? 'Look Casual Urbano Dinámico' : 'Look Casual Chic Dinámico', icono: genero === 'hombre' ? '👥' : '☕' },
        'gimnasio': { nombre: 'Entrenamiento / Gimnasio', estilo: 'Look Deportivo Transpirable', icono: '🏋️' },
        'cena': { nombre: 'Cena Elegante / Noche', estilo: 'Look Sofisticado de Gala', icono: '🍸' },
        'descanso': { nombre: 'Día de Descanso / En Casa', estilo: 'Look de Confort & Pijamas', icono: '🛋️' }
    };

    const infoEvento = nombresCompromisos[compromiso] || { nombre: 'Día a Día', estilo: 'Estilo Personal', icono: '✨' };

    // ⚡ Generar combinaciones basadas en el clóset del usuario y los estilos de cada sección
    combinacionesActivas = [];
    const totalVariantesPorLote = 3;

    for (let i = 0; i < totalVariantesPorLote; i++) {
        const combo = generarOutfitDesdeCloset(prendas, compromiso, loteOutfitsActual * totalVariantesPorLote + i, genero);
        if (combo) {
            combinacionesActivas.push({
                titulo: `${infoEvento.icono} ${combo.titulo} (Opción #${i + 1} de ${totalVariantesPorLote} • Colección #${loteOutfitsActual + 1})`,
                evento: infoEvento.nombre,
                iconoEvento: infoEvento.icono,
                superior: combo.superior,
                inferior: combo.inferior,
                calzado: combo.calzado,
                abrigo: combo.abrigo,
                accesorio: combo.accesorio,
                clima: `${tempActual}°C`,
                lote: loteOutfitsActual + 1,
                numOpcion: i + 1
            });
        }
    }

    // Si el usuario tiene prendas en su clóset pero NINGUNA es compatible con este compromiso
    if (combinacionesActivas.length === 0) {
        actualizarSiluetaVisual(compromiso, null, genero, tempActual, esLluvia);

        if (pinTextSup && pinTextSup.parentElement) pinTextSup.parentElement.classList.add('oculto');
        if (pinTextInf && pinTextInf.parentElement) pinTextInf.parentElement.classList.add('oculto');
        if (pinTextCalz && pinTextCalz.parentElement) pinTextCalz.parentElement.classList.add('oculto');
        if (pinTextAbrigo && pinTextAbrigo.parentElement) pinTextAbrigo.parentElement.classList.add('oculto');
        if (pinTextAccesorio && pinTextAccesorio.parentElement) pinTextAccesorio.parentElement.classList.add('oculto');

        if (hudBadge) {
            hudBadge.textContent = `${tempActual}°C • ${infoEvento.nombre}`;
        }
        if (outfitTituloLook) {
            outfitTituloLook.innerHTML = `⚠️ Sin prendas para ${escapeHTML(infoEvento.nombre)}`;
        }
        if (badgeOutfitGenerado) {
            badgeOutfitGenerado.textContent = `✨ Filtro: ${infoEvento.nombre}`;
        }
        if (outfitJustificacion) {
            outfitJustificacion.innerHTML = `No tienes prendas registradas en tu clóset compatibles con <strong>${escapeHTML(infoEvento.nombre)}</strong>. Agrega prendas para esta ocasión en el gestor inferior para armar combinaciones con tu ropa real.`;
        }
        if (listaOutfitActual) {
            listaOutfitActual.innerHTML = `<li><em>No tienes prendas registradas en tu clóset compatibles con esta ocasión. ¡Agrega tu ropa en el gestor de abajo!</em></li>`;
        }
        actualizarEstadoBotonLike();
        return;
    }

    if (indiceOutfitActual >= combinacionesActivas.length) {
        indiceOutfitActual = 0;
    }

    // Actualizar badges e indicadores de lote en la interfaz
    const numPropuestaSpan = document.getElementById('numPropuestaActual');
    const lblLoteSpan = document.getElementById('lblLoteActual');
    if (numPropuestaSpan) {
        numPropuestaSpan.textContent = `(${indiceOutfitActual + 1}/${combinacionesActivas.length})`;
    }
    if (lblLoteSpan) {
        lblLoteSpan.textContent = `Opción ${indiceOutfitActual + 1} de ${combinacionesActivas.length} (Colección #${loteOutfitsActual + 1})`;
    }

    const c = combinacionesActivas[indiceOutfitActual];

    // 1. Actualizar la Silueta Visual Interactiva (Gráfica SVG)
    actualizarSiluetaVisual(compromiso, c, genero, tempActual, esLluvia);

    // 2. Pines Holográficos sobre la Silueta / Foto (Solo visibles si la prenda existe en el outfit)
    if (pinTextSup) {
        if (c.superior) {
            pinTextSup.parentElement.classList.remove('oculto');
            pinTextSup.textContent = c.superior;
            const iconSup = pinTextSup.parentElement.querySelector('span:first-child');
            if (iconSup) {
                const supLower = (c.superior || '').toLowerCase();
                if (supLower.includes('vestido')) iconSup.textContent = '👗';
                else if (supLower.includes('sudadera') || supLower.includes('hoodie')) iconSup.textContent = '🧥';
                else if (supLower.includes('blazer') || supLower.includes('saco') || supLower.includes('traje')) iconSup.textContent = '👔';
                else if (supLower.includes('blusa') || supLower.includes('top')) iconSup.textContent = '👚';
                else iconSup.textContent = '👕';
            }
        } else {
            pinTextSup.parentElement.classList.add('oculto');
        }
    }

    if (pinTextInf) {
        const supLower = (c.superior || '').toLowerCase();
        const esVestido = supLower.includes('vestido');
        if (esVestido || !c.inferior) {
            // Si viste vestido de cuerpo entero o no tiene prenda inferior, OCULTAR el pin
            pinTextInf.parentElement.classList.add('oculto');
        } else {
            pinTextInf.parentElement.classList.remove('oculto');
            pinTextInf.textContent = c.inferior;
            const iconInf = pinTextInf.parentElement.querySelector('span:first-child');
            if (iconInf) {
                const infLower = (c.inferior || '').toLowerCase();
                if (infLower.includes('falda')) iconInf.textContent = '👗';
                else if (infLower.includes('short') || infLower.includes('bermuda')) iconInf.textContent = '🩳';
                else iconInf.textContent = '👖';
            }
        }
    }

    if (pinTextCalz) {
        if (c.calzado) {
            pinTextCalz.parentElement.classList.remove('oculto');
            pinTextCalz.textContent = c.calzado;
            const iconCalz = pinTextCalz.parentElement.querySelector('span:first-child');
            if (iconCalz) {
                const calzLower = (c.calzado || '').toLowerCase();
                if (calzLower.includes('tenis') || calzLower.includes('sneaker') || calzLower.includes('deportiv')) iconCalz.textContent = '👟';
                else if (calzLower.includes('pantufl') || calzLower.includes('sandalia') || calzLower.includes('chancla')) iconCalz.textContent = '🩴';
                else if (calzLower.includes('bota')) iconCalz.textContent = '👢';
                else if (calzLower.includes('mocas') || calzLower.includes('oxford') || genero === 'hombre') iconCalz.textContent = '👞';
                else iconCalz.textContent = '👠';
            }
        } else {
            pinTextCalz.parentElement.classList.add('oculto');
        }
    }

    // Pin Abrigo / Capa (Oculto si el usuario no tiene abrigo en su look)
    if (pinTextAbrigo) {
        if (c.abrigo) {
            pinTextAbrigo.textContent = c.abrigo;
            pinTextAbrigo.parentElement.classList.remove('oculto');
            const iconAbrigo = pinTextAbrigo.parentElement.querySelector('span:first-child');
            if (iconAbrigo) {
                const abLower = (c.abrigo || '').toLowerCase();
                if (abLower.includes('gabardina') || abLower.includes('trench')) iconAbrigo.textContent = '🧥';
                else if (abLower.includes('chamarra crop') || abLower.includes('crop')) iconAbrigo.textContent = '✨';
                else if (abLower.includes('sudadera') || abLower.includes('hoodie')) iconAbrigo.textContent = '🎽';
                else if (abLower.includes('blazer') || abLower.includes('saco')) iconAbrigo.textContent = '👔';
                else if (abLower.includes('cardigan') || abLower.includes('sueter') || abLower.includes('suéter')) iconAbrigo.textContent = '🧶';
                else iconAbrigo.textContent = '🧥';
            }
        } else {
            pinTextAbrigo.parentElement.classList.add('oculto');
        }
    }

    // Pin Accesorio / Joyería (Oculto si el usuario no tiene accesorios en su look)
    if (pinTextAccesorio) {
        if (c.accesorio) {
            pinTextAccesorio.textContent = c.accesorio;
            pinTextAccesorio.parentElement.classList.remove('oculto');
            const iconAcc = pinTextAccesorio.parentElement.querySelector('span:first-child');
            if (iconAcc) {
                const accLower = (c.accesorio || '').toLowerCase();
                if (accLower.includes('reloj')) iconAcc.textContent = '⌚';
                else if (accLower.includes('lente') || accLower.includes('gafa')) iconAcc.textContent = '🕶️';
                else if (accLower.includes('gorra') || accLower.includes('gorro') || accLower.includes('sombrero')) iconAcc.textContent = '🧢';
                else if (accLower.includes('bols') || accLower.includes('mochila') || accLower.includes('maletín') || accLower.includes('tote') || accLower.includes('crossbody')) iconAcc.textContent = '👜';
                else iconAcc.textContent = '💍';
            }
        } else {
            pinTextAccesorio.parentElement.classList.add('oculto');
        }
    }

    const iconoClimaActual = esNocheCalculada ? '🌙' : '🌤️';
    const esNoche = esNocheCalculada;

    if (hudBadge) {
        hudBadge.textContent = `${iconoClimaActual} ${c.clima} • ${c.iconoEvento} ${c.evento}`;
    }

    // 3. Textos y Lista del Outfit en el DOM
    if (outfitTituloLook) {
        outfitTituloLook.innerHTML = escapeHTML(c.titulo);
    }

    if (badgeOutfitGenerado) {
        badgeOutfitGenerado.textContent = `✨ Filtro: ${c.evento}`;
    }

    if (outfitJustificacion) {
        let razon = "";
        if (compromiso === 'descanso') {
            razon = esNoche
                ? `Combinación de máximo confort nocturno para relajarte y dormir a <strong>${c.clima}</strong>. Telas suaves de algodón y pantuflas acolchadas para un descanso reparador.`
                : `Combinación de máxima comodidad y relajación para estar en casa a <strong>${c.clima}</strong>. Telas suaves y calzado acolchado para un descanso reparador sin rigidez.`;
        } else if (compromiso === 'oficina') {
            razon = esNoche
                ? `Outfit ejecutivo estructurado con blazer abrigador para tu cierre de jornada laboral a <strong>${c.clima}</strong>.`
                : `Outfit formal y estructurado diseñado para proyectar autoridad en tu trabajo a <strong>${c.clima}</strong>. Tonos ejecutivos y calzado formal a juego.`;
        } else if (compromiso === 'gimnasio') {
            razon = esNoche
                ? `Combinación deportiva de alto rendimiento para tu entrenamiento nocturno a <strong>${c.clima}</strong>. Ropa transpirable con capa exterior para el trayecto.`
                : `Combinación deportiva dry-fit de alto rendimiento para entrenar a <strong>${c.clima}</strong>. Transpirabilidad y soporte muscular óptimos.`;
        } else if (compromiso === 'cena') {
            razon = `Look refinado y sofisticado para evento nocturno (${c.clima}). Toques satinados y joyería para destacar con elegancia bajo iluminación tenue.`;
        } else if (compromiso === 'amigas') {
            razon = esNoche
                ? (genero === 'hombre'
                    ? `Look casual moderno nocturno, versátil y dinámico para disfrutar de tu salida nocturna con amigos a <strong>${c.clima}</strong>.`
                    : `Look casual chic nocturno, versátil y fotogénico para disfrutar de tu salida nocturna con amigas a <strong>${c.clima}</strong>.`)
                : (genero === 'hombre'
                    ? `Look casual moderno, versátil y cómodo para disfrutar de tu salida o reunión con amigos a <strong>${c.clima}</strong>.`
                    : `Look casual chic, versátil y fotogénico para disfrutar de tu comida o salida con amigas a <strong>${c.clima}</strong>.`);
        } else {
            const titLower = (c.titulo || '').toLowerCase();
            if (titLower.includes('casual')) {
                razon = `Estilo Casual: Prioriza tu comodidad y el día a día en el campus a <strong>${c.clima}</strong>, combinando vaqueros (jeans), camisetas básicas y zapatillas deportivas.`;
            } else if (titLower.includes('clasico') || titLower.includes('clásico') || titLower.includes('formal')) {
                razon = `Estilo Clásico / Formal: Líneas limpias, cortes rectos y paleta neutra (negro, gris, beige, marino) para presentaciones académicas a <strong>${c.clima}</strong>.`;
            } else if (titLower.includes('romantico') || titLower.includes('romántico')) {
                razon = `Estilo Romántico: Tonos suaves, siluetas delicadas y telas de gran movimiento para un look universitario fresco y estilizado a <strong>${c.clima}</strong>.`;
            } else if (titLower.includes('athleisure') || titLower.includes('deportivo')) {
                razon = `Estilo Deportivo / Athleisure: Fusión de prendas de ejercicio con ropa de diario, chándal, sudadera y zapatillas chic a <strong>${c.clima}</strong>.`;
            } else if (titLower.includes('preppy')) {
                razon = `Estilo Preppy: Inspirado en la élite universitaria estadounidense, coordinando polos, mocasines, camisas de cuello y faldas de tablas a <strong>${c.clima}</strong>.`;
            } else if (titLower.includes('tailored') || titLower.includes('elegante')) {
                razon = `Estilo Elegante / Tailored: Sastrería visible con blazers estructurados, pantalones con pinzas y chalecos bien definidos a <strong>${c.clima}</strong>.`;
            } else {
                razon = esNoche
                    ? `Combinación práctica y cómoda para tus clases y trayecto nocturno a <strong>${c.clima}</strong>.`
                    : `Combinación práctica y cómoda para tu jornada académica y desplazamientos en el campus a <strong>${c.clima}</strong>.`;
            }
        }

        if (esLluvia) {
            razon += ` <em>(Prendas complementadas con capa exterior contra la lluvia prevista hoy)</em>.`;
        }
        outfitJustificacion.innerHTML = razon;
    }

    if (listaOutfitActual) {
        listaOutfitActual.style.opacity = '0';
        setTimeout(() => {
            const esVestido = (c.superior || '').toLowerCase().includes('vestido');
            let html = '';
            const precioSup = c.superior ? calcularPrecioPrendaIndividual(c.superior, 'Superior') : 0;
            const precioInf = c.inferior ? calcularPrecioPrendaIndividual(c.inferior, 'Inferior') : 0;
            const precioCalz = c.calzado ? calcularPrecioPrendaIndividual(c.calzado, 'Calzado') : 0;
            const precioAbrigo = c.abrigo ? calcularPrecioPrendaIndividual(c.abrigo, 'Abrigo') : 0;
            const precioAcc = c.accesorio ? calcularPrecioPrendaIndividual(c.accesorio, 'Accesorio') : 0;
            const totalOutfitHoy = precioSup + precioInf + precioCalz + precioAbrigo + precioAcc;

            if (esVestido) {
                html += `<li>• <strong>👗 Vestido (Cuerpo Entero):</strong> ${escapeHTML(c.superior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioSup.toFixed(2)} MXN</span></li>`;
                if (c.inferior) {
                    html += `<li>• <strong>💍 Detalle / Cintura:</strong> ${escapeHTML(c.inferior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioInf.toFixed(2)} MXN</span></li>`;
                }
            } else {
                if (c.superior) {
                    html += `<li>• <strong>👕 Prenda Superior:</strong> ${escapeHTML(c.superior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioSup.toFixed(2)} MXN</span></li>`;
                }
                if (c.inferior) {
                    html += `<li>• <strong>👖 Prenda Inferior:</strong> ${escapeHTML(c.inferior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioInf.toFixed(2)} MXN</span></li>`;
                }
            }
            if (c.calzado) {
                html += `<li>• <strong>👟 Calzado:</strong> ${escapeHTML(c.calzado)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioCalz.toFixed(2)} MXN</span></li>`;
            } else {
                html += `<li>• <strong>👟 Calzado:</strong> <em>Sin calzado registrado en tu clóset</em></li>`;
            }
            if (c.abrigo) {
                html += `<li>• <strong>🧥 Abrigo / Capa:</strong> ${escapeHTML(c.abrigo)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioAbrigo.toFixed(2)} MXN</span> ${tempActual <= 16 ? '(Recomendado por temperatura fresca)' : ''}</li>`;
            } else {
                html += `<li>• <strong>🧥 Abrigo / Capa:</strong> <em>Sin abrigo registrado (opcional según el clima)</em></li>`;
            }
            if (c.accesorio) {
                html += `<li>• <strong>💍 Accesorio(s) & Joyería:</strong> ${escapeHTML(c.accesorio)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioAcc.toFixed(2)} MXN</span></li>`;
            } else {
                html += `<li>• <strong>💍 Accesorio(s):</strong> <em>Sin accesorios registrados en tu clóset</em></li>`;
            }
            if (!html) {
                html = `<li><em>No hay prendas seleccionadas para este compromiso en tu clóset.</em></li>`;
            }
            listaOutfitActual.innerHTML = html;
            listaOutfitActual.style.opacity = '1';

            // Actualizar Tarjeta de Costo Total del Outfit del Día (Requisito 2)
            const lblTotal = document.getElementById('lblPrecioTotalOutfit');
            if (lblTotal) {
                lblTotal.textContent = `$${totalOutfitHoy.toFixed(2)} MXN`;
            }
            const lblDesglose = document.getElementById('lblDesglosePrendasCosto');
            if (lblDesglose) {
                const numPrendas = [c.superior, c.inferior, c.calzado, c.abrigo, c.accesorio].filter(Boolean).length;
                lblDesglose.textContent = `Calculado con las ${numPrendas} prendas del look sugerido para las ${horaValor} hrs`;
            }
        }, 120);
    }

    // 4. Estado del botón Me Gusta sincronizado con Favoritos en localStorage
    actualizarEstadoBotonLike();
}

/**
 * ==========================================================================
 * SISTEMA PERSISTENTE DE OUTFITS FAVORITOS (LOCALSTORAGE + DETALLE COMPLETO)
 * ==========================================================================
 */
function formatearDetalleOutfitCompleto(c) {
    if (!c) return '';
    const partes = [];
    const supLower = (c.superior || '').toLowerCase();
    const esVestido = supLower.includes('vestido');

    if (esVestido) {
        if (c.superior) partes.push(`👗 ${c.superior}`);
        if (c.inferior) partes.push(`💍 ${c.inferior}`);
    } else {
        if (c.superior) {
            const icon = (supLower.includes('blusa') || supLower.includes('top')) ? '👚' : ((supLower.includes('camisa') || supLower.includes('traje')) ? '👔' : '👕');
            partes.push(`${icon} ${c.superior}`);
        }
        if (c.inferior) {
            const infLower = (c.inferior || '').toLowerCase();
            const icon = infLower.includes('falda') ? '👗' : ((infLower.includes('short') || infLower.includes('bermuda')) ? '🩳' : '👖');
            partes.push(`${icon} ${c.inferior}`);
        }
    }

    if (c.calzado) {
        const calzLower = (c.calzado || '').toLowerCase();
        const icon = (calzLower.includes('tacon') || calzLower.includes('tacón') || calzLower.includes('stiletto') || calzLower.includes('zapatilla')) ? '👠' : (calzLower.includes('bota') ? '👢' : ((calzLower.includes('mocas') || calzLower.includes('oxford')) ? '👞' : '👟'));
        partes.push(`${icon} ${c.calzado}`);
    }

    if (c.abrigo) {
        const abLower = (c.abrigo || '').toLowerCase();
        const icon = (abLower.includes('blazer') || abLower.includes('saco')) ? '👔' : ((abLower.includes('chaleco') || abLower.includes('crop')) ? '✨' : '🧥');
        partes.push(`${icon} ${c.abrigo}`);
    }

    if (c.accesorio) {
        const accLower = (c.accesorio || '').toLowerCase();
        const icon = (accLower.includes('bols') || accLower.includes('mochila') || accLower.includes('tote') || accLower.includes('cartera')) ? '👜' : (accLower.includes('reloj') ? '⌚' : ((accLower.includes('lente') || accLower.includes('gafa')) ? '🕶️' : '💍'));
        partes.push(`${icon} ${c.accesorio}`);
    }

    return partes.join(' • ');
}

function generarFirmaOutfit(c) {
    if (!c) return '';
    const norm = (s) => (s || '').trim().toLowerCase();
    return `${norm(c.titulo)}|${norm(c.superior)}|${norm(c.inferior)}|${norm(c.calzado)}|${norm(c.abrigo)}|${norm(c.accesorio)}`;
}

function obtenerFavoritosStorage() {
    try {
        const clave = obtenerClaveFavoritosPorGenero();
        const raw = localStorage.getItem(clave);
        if (raw !== null) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) {
                return arr;
            }
        }
        // Solo la cuenta inicial de Frida conserva sus favoritos semilla si nunca se guardaron;
        // cualquier otro usuario (hombre o mujer) inicia con 0 favoritos ficticios.
        const emailActivo = (localStorage.getItem('smartwardrobe_usuario_activo') || '').toLowerCase();
        const favsBase = (emailActivo === 'fridavega08@gmail.com') ? [...FAVORITOS_FEMENINOS_FRIDA] : [];
        localStorage.setItem(clave, JSON.stringify(favsBase));
        localStorage.setItem('smartwardrobe_favoritos', JSON.stringify(favsBase));
        return favsBase;
    } catch (e) {
        return [];
    }
}

function guardarFavoritosStorage(favoritos) {
    try {
        const clave = obtenerClaveFavoritosPorGenero();
        localStorage.setItem(clave, JSON.stringify(favoritos));
        localStorage.setItem('smartwardrobe_favoritos', JSON.stringify(favoritos));
        sincronizarDatosConUsuarioActivo('favoritos', favoritos);
    } catch (e) {
        console.error('Error al guardar favoritos en localStorage:', e);
    }
}

function esOutfitFavorito(c) {
    if (!c) return false;
    const firma = generarFirmaOutfit(c);
    const favs = obtenerFavoritosStorage();
    return favs.some(f => f.firma === firma);
}

function actualizarEstadoBotonLike() {
    const btnLike = document.getElementById('btnLikeOutfit');
    if (!btnLike) return;
    const c = combinacionesActivas[indiceOutfitActual];
    if (!c || (!c.superior && !c.inferior)) {
        btnLike.classList.remove('btn-liked');
        btnLike.innerHTML = `❤️ Me gusta`;
        return;
    }
    if (esOutfitFavorito(c)) {
        btnLike.classList.add('btn-liked');
        btnLike.innerHTML = `💖 ¡Guardado en Favoritos!`;
    } else {
        btnLike.classList.remove('btn-liked');
        btnLike.innerHTML = `❤️ Me gusta`;
    }
}

function renderizarListaFavoritos() {
    const listaFavoritos = document.getElementById('listaFavoritos');
    if (!listaFavoritos) return;
    const favs = obtenerFavoritosStorage();
    if (!favs || favs.length === 0) {
        listaFavoritos.innerHTML = `<li class="empty-state" style="padding: 24px; text-align: center; color: var(--texto-secundario); font-style: italic;">Aún no has guardado outfits favoritos. ¡Arma tu combinación y haz clic en "❤️ Me gusta" o "Guardar en Favoritos"!</li>`;
        return;
    }

    const genero = detectarGeneroUsuario();
    const esHombre = (genero === 'hombre');
    const siluetaBaseImg = esHombre ? 'assets/images/avatar-hombre.png' : 'assets/images/avatar-mujer.png';
    const viewBoxMini = esHombre ? '0 0 166 328' : '0 0 156 322';
    listaFavoritos.innerHTML = '';

    favs.forEach((fav, index) => {
        const itemFav = document.createElement('li');
        itemFav.className = 'item-favorito';

        const infoCosto = calcularCostoOutfitTotal(fav);
        const costoTotalNum = (infoCosto && typeof infoCosto.total === 'number') ? infoCosto.total : (Number(infoCosto) || 0);
        const svgPrendasHtml = generarSvgPrendasHtmlCompleto(fav, genero, '_fav_' + index);

        // Armar desglose de prendas
        const sup = fav.superior ? `👕 <strong>Superior:</strong> ${escapeHTML(fav.superior)}` : '';
        const inf = fav.inferior ? `👖 <strong>Inferior:</strong> ${escapeHTML(fav.inferior)}` : '';
        const calz = fav.calzado ? `👟 <strong>Calzado:</strong> ${escapeHTML(fav.calzado)}` : '';
        const abr = fav.abrigo ? `🧥 <strong>Abrigo:</strong> ${escapeHTML(fav.abrigo)}` : '';
        const acc = fav.accesorio ? `💍 <strong>Accesorio:</strong> ${escapeHTML(fav.accesorio)}` : '';
        const piezas = [sup, inf, calz, abr, acc].filter(Boolean).join(' • ');

        itemFav.innerHTML = `
            <div class="fav-miniatura-box" title="Vista previa de tu avatar con este outfit">
                <img src="${siluetaBaseImg}" alt="Avatar Base" class="fav-mini-avatar-img">
                <svg class="fav-mini-svg" viewBox="${viewBoxMini}" preserveAspectRatio="none">
                    ${svgPrendasHtml}
                </svg>
            </div>
            <div class="fav-info-wrapper">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
                    <h5 style="margin: 0; font-size: 14.5px; color: var(--texto-principal); font-weight: 700;">
                        ${escapeHTML(fav.titulo || 'Outfit Favorito')}
                    </h5>
                    <span class="badge-costo-fav" style="background: rgba(16, 185, 129, 0.12); color: #047857; font-weight: 800; font-size: 12px; padding: 2px 9px; border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.3);">
                        💰 Valor: $${costoTotalNum.toFixed(2)} MXN
                    </span>
                </div>
                <p style="margin: 6px 0 10px 0; font-size: 12px; color: var(--texto-cuerpo); line-height: 1.45;">
                    ${piezas || '<em>Sin prendas detalladas</em>'}
                </p>
                <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                    <button type="button" class="fav-btn-probar" style="background: linear-gradient(135deg, #10b981, #059669); color: white; border: none; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(16, 185, 129, 0.25);" title="Cargar este look en el probador virtual para ver cómo te queda">
                        🪞 Cargar en el Probador
                    </button>
                    ${fav.compromiso ? `<span style="font-size: 11px; color: var(--texto-secundario);">📅 Para: ${escapeHTML(fav.compromiso)}</span>` : ''}
                </div>
            </div>
            <button class="btn-eliminar-prenda" title="Quitar de favoritos" aria-label="Eliminar favorito" style="margin-left: 8px;">✕</button>
        `;

        // Botón Cargar en el Probador
        const btnProbar = itemFav.querySelector('.fav-btn-probar');
        if (btnProbar) {
            btnProbar.addEventListener('click', (e) => {
                e.stopPropagation();
                cargarOutfitEnEspejoPrincipal(fav);
            });
        }

        // Botón Eliminar
        itemFav.querySelector('.btn-eliminar-prenda').addEventListener('click', (e) => {
            e.stopPropagation();
            eliminarFavorito(index);
        });

        listaFavoritos.appendChild(itemFav);
    });
}

function cargarOutfitEnEspejoPrincipal(fav) {
    if (!fav) return;

    // 1. Activar la pestaña 1 (Para Ahora) para visualizar el probador principal
    const tabAhora = document.getElementById('tabModoAhora');
    const tabPlan = document.getElementById('tabModoPlanificar');
    const tabManual = document.getElementById('tabModoManual');
    const panelAuto = document.getElementById('panelOutfitAuto');
    const panelPlan = document.getElementById('panelOutfitPlanificar');
    const panelManual = document.getElementById('panelOutfitManual');

    if (tabAhora && panelAuto) {
        tabAhora.classList.add('active');
        if (tabPlan) tabPlan.classList.remove('active');
        if (tabManual) tabManual.classList.remove('active');
        panelAuto.classList.remove('oculto');
        if (panelPlan) panelPlan.classList.add('oculto');
        if (panelManual) panelManual.classList.add('oculto');
    }

    const selectCompromiso = document.getElementById('selectCompromiso');
    const genero = detectarGeneroUsuario();
    const tempActual = parseInt(document.getElementById('climaDashTemp')?.textContent) || 18;
    const compromiso = selectCompromiso ? selectCompromiso.value : 'oficina';
    const condicionTexto = document.getElementById('climaDashCondicion')?.textContent || 'Despejado';
    const esLluvia = condicionTexto.toLowerCase().includes('lluvia') || condicionTexto.toLowerCase().includes('chubasco');

    // 2. Vestir avatar visualmente
    actualizarSiluetaVisual(compromiso, fav, genero, tempActual, esLluvia);

    // 3. Actualizar pines
    const pinTextSup = document.getElementById('pinTextSuperior');
    const pinTextInf = document.getElementById('pinTextInferior');
    const pinTextCalz = document.getElementById('pinTextCalzado');
    const pinTextAbrigo = document.getElementById('pinTextAbrigo') || document.getElementById('pinTextExtra');
    const pinTextAccesorio = document.getElementById('pinTextAccesorio');

    if (pinTextSup) {
        if (fav.superior) {
            pinTextSup.parentElement.classList.remove('oculto');
            pinTextSup.textContent = fav.superior;
        } else {
            pinTextSup.parentElement.classList.add('oculto');
        }
    }
    if (pinTextInf) {
        if (fav.inferior) {
            pinTextInf.parentElement.classList.remove('oculto');
            pinTextInf.textContent = fav.inferior;
        } else {
            pinTextInf.parentElement.classList.add('oculto');
        }
    }
    if (pinTextCalz) {
        if (fav.calzado) {
            pinTextCalz.parentElement.classList.remove('oculto');
            pinTextCalz.textContent = fav.calzado;
        } else {
            pinTextCalz.parentElement.classList.add('oculto');
        }
    }
    if (pinTextAbrigo) {
        if (fav.abrigo) {
            pinTextAbrigo.parentElement.classList.remove('oculto');
            pinTextAbrigo.textContent = fav.abrigo;
        } else {
            pinTextAbrigo.parentElement.classList.add('oculto');
        }
    }
    if (pinTextAccesorio) {
        if (fav.accesorio) {
            pinTextAccesorio.parentElement.classList.remove('oculto');
            pinTextAccesorio.textContent = fav.accesorio;
        } else {
            pinTextAccesorio.parentElement.classList.add('oculto');
        }
    }

    // 4. Título y Justificación
    const outfitTituloLook = document.getElementById('outfitTituloLook');
    if (outfitTituloLook) outfitTituloLook.innerHTML = `✨ Look Favorito: ${escapeHTML(fav.titulo)}`;
    const badgeOutfit = document.getElementById('badgeOutfitGenerado');
    if (badgeOutfit) badgeOutfit.textContent = `💖 Outfit Favorito`;

    const outfitJustificacion = document.getElementById('outfitJustificacion');
    if (outfitJustificacion) {
        outfitJustificacion.innerHTML = `Visualizando tu combinación favorita guardada <strong>"${escapeHTML(fav.titulo)}"</strong> sobre tu avatar en el probador virtual.`;
    }

    // 5. Actualizar lista de prendas y costo
    const listaOutfitActual = document.getElementById('listaOutfitActual');
    if (listaOutfitActual) {
        const precioSup = fav.superior ? calcularPrecioPrendaIndividual(fav.superior, 'Superior') : 0;
        const precioInf = fav.inferior ? calcularPrecioPrendaIndividual(fav.inferior, 'Inferior') : 0;
        const precioCalz = fav.calzado ? calcularPrecioPrendaIndividual(fav.calzado, 'Calzado') : 0;
        const precioAbrigo = fav.abrigo ? calcularPrecioPrendaIndividual(fav.abrigo, 'Abrigo') : 0;
        const precioAcc = fav.accesorio ? calcularPrecioPrendaIndividual(fav.accesorio, 'Accesorio') : 0;
        const total = precioSup + precioInf + precioCalz + precioAbrigo + precioAcc;

        let html = '';
        if (fav.superior) html += `<li>• <strong>👕 Superior:</strong> ${escapeHTML(fav.superior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioSup.toFixed(2)} MXN</span></li>`;
        if (fav.inferior) html += `<li>• <strong>👖 Inferior:</strong> ${escapeHTML(fav.inferior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioInf.toFixed(2)} MXN</span></li>`;
        if (fav.calzado) html += `<li>• <strong>👟 Calzado:</strong> ${escapeHTML(fav.calzado)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioCalz.toFixed(2)} MXN</span></li>`;
        if (fav.abrigo) html += `<li>• <strong>🧥 Abrigo:</strong> ${escapeHTML(fav.abrigo)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioAbrigo.toFixed(2)} MXN</span></li>`;
        if (fav.accesorio) html += `<li>• <strong>💍 Accesorio:</strong> ${escapeHTML(fav.accesorio)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${precioAcc.toFixed(2)} MXN</span></li>`;
        listaOutfitActual.innerHTML = html;

        const lblTotal = document.getElementById('lblPrecioTotalOutfit');
        if (lblTotal) lblTotal.textContent = `$${total.toFixed(2)} MXN`;
        const lblDesglose = document.getElementById('lblDesglosePrendasCosto');
        if (lblDesglose) lblDesglose.textContent = `Costo total de las prendas de tu look favorito`;
    }

    // 6. Scroll suave hasta el probador virtual
    const probador = document.getElementById('outfits-section') || document.querySelector('.probador-container');
    if (probador) {
        probador.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    mostrarNotificacionProbador(`🪞 ¡Outfit favorito "${fav.titulo}" cargado en el probador!`);
}

function eliminarFavorito(index) {
    const favs = obtenerFavoritosStorage();
    if (index >= 0 && index < favs.length) {
        favs.splice(index, 1);
        guardarFavoritosStorage(favs);
        renderizarListaFavoritos();
        actualizarEstadoBotonLike();
        mostrarNotificacionProbador('🗑️ Outfit eliminado de tus favoritos.');
    }
}

function inicializarProbadorVirtual() {
    const btnLike = document.getElementById('btnLikeOutfit');
    const btnNext = document.getElementById('btnNextOutfit');
    const btnRegenerar = document.getElementById('btnRegenerarOutfits');

    // Cargar y pintar favoritos existentes desde localStorage
    renderizarListaFavoritos();

    // A) Rotar a la siguiente propuesta dentro del lote actual (1/3 -> 2/3 -> 3/3)
    if (btnNext) {
        btnNext.addEventListener('click', () => {
            if (combinacionesActivas.length <= 1) {
                mostrarNotificacionProbador('💡 Agrega más prendas a tu clóset para generar más combinaciones.');
                return;
            }
            if (indiceOutfitActual < combinacionesActivas.length - 1) {
                indiceOutfitActual++;
                actualizarTodoElProbador();
            } else {
                loteOutfitsActual++;
                indiceOutfitActual = 0;
                actualizarTodoElProbador();
                mostrarNotificacionProbador('🔄 ¡Avanzando a una nueva colección de outfits!');
            }
        });
    }

    // B) Botón específico para recargar y generar 3 opciones completamente nuevas
    if (btnRegenerar) {
        btnRegenerar.addEventListener('click', () => {
            loteOutfitsActual++;
            indiceOutfitActual = 0;
            actualizarTodoElProbador();
            mostrarNotificacionProbador('✨ ¡Se generaron 3 outfits completamente nuevos basados en tu clóset!');
        });
    }

    // C) Guardar / Quitar en Favoritos con persistencia y todos los componentes (superior, inferior, calzado, abrigo, accesorio)
    if (btnLike) {
        btnLike.addEventListener('click', () => {
            const c = combinacionesActivas[indiceOutfitActual];
            if (!c || (!c.superior && !c.inferior)) {
                mostrarNotificacionProbador('⚠️ Agrega prendas a tu clóset para generar y guardar outfits.');
                return;
            }

            const favs = obtenerFavoritosStorage();
            const firma = generarFirmaOutfit(c);
            const idxExistente = favs.findIndex(f => f.firma === firma);

            if (idxExistente >= 0) {
                // Ya estaba en favoritos: lo quitamos
                favs.splice(idxExistente, 1);
                guardarFavoritosStorage(favs);
                renderizarListaFavoritos();
                actualizarEstadoBotonLike();
                mostrarNotificacionProbador('🤍 Outfit quitado de tus favoritos.');
            } else {
                // Nuevo favorito: agregamos con todos los componentes
                const detalle = formatearDetalleOutfitCompleto(c);
                favs.unshift({
                    id: 'fav-' + Date.now(),
                    firma: firma,
                    titulo: c.titulo,
                    detalleCompleto: detalle,
                    superior: c.superior || '',
                    inferior: c.inferior || '',
                    calzado: c.calzado || '',
                    abrigo: c.abrigo || '',
                    accesorio: c.accesorio || '',
                    compromiso: c.evento || '',
                    fecha: new Date().toISOString()
                });
                guardarFavoritosStorage(favs);
                renderizarListaFavoritos();
                actualizarEstadoBotonLike();
                mostrarNotificacionProbador('💖 ¡Outfit completo guardado en tus favoritos!');
            }
        });
    }

    // Escuchar eventos globales
    window.addEventListener('smartwardrobe_actualizacion_total', () => {
        actualizarTodoElProbador();
    });

    // Carga inicial
    actualizarTodoElProbador();
}

/* ==========================================================================
   5. CONTROL DE COMPROMISOS Y RECOMENDACIÓN DE ESTILO INTELIGENTE
   ========================================================================== */
function inicializarCompromisosYEstilo() {
    const selectCompromiso = document.getElementById('selectCompromiso');
    const textoRecomendacion = document.getElementById('recomendacionEstiloTexto');
    const tagClima = document.getElementById('tagEstiloClima');
    const tagCompromiso = document.getElementById('tagEstiloCompromiso');

    const actualizarRecomendacionEstilo = () => {
        if (!textoRecomendacion) return;

        const prendasGuardadas = obtenerPrendasGuardadas();
        const genero = detectarGeneroUsuario();

        // Si el usuario no tiene prendas guardadas en su clóset:
        if (!prendasGuardadas || prendasGuardadas.length === 0) {
            textoRecomendacion.innerHTML = `Tu guardarropa está vacío. Registra tus prendas en el panel inferior para recibir sugerencias basadas exclusivamente en tu ropa real.`;
            if (tagCompromiso) tagCompromiso.textContent = "Clóset Vacío";
            return;
        }

        const tempTexto = document.getElementById('climaDashTemp')?.textContent || '18°C';
        const temp = parseInt(tempTexto) || 18;
        const condicion = document.getElementById('climaDashCondicion')?.textContent || 'Despejado';
        const compromiso = selectCompromiso ? selectCompromiso.value : 'oficina';

        // Si tiene prendas pero ninguna compatible con el compromiso actual:
        const prendasCompatibles = prendasGuardadas.filter(u =>
            esPrendaCompatibleConSlot(u.nombre, u.categoria, 'general', compromiso, genero)
        );
        if (prendasCompatibles.length === 0) {
            textoRecomendacion.innerHTML = `No tienes prendas registradas en tu clóset compatibles con esta ocasión. Agrega ropa adecuada para este compromiso en el gestor inferior para armar recomendaciones con tu ropa real.`;
            if (tagCompromiso) tagCompromiso.textContent = compromiso;
            return;
        }
        const iconoClimaActual = document.getElementById('climaDashIcono')?.textContent?.trim() || (new Date().getHours() >= 6 && new Date().getHours() < 20 ? '🌤️' : '🌙');
        const esNoche = iconoClimaActual.includes('🌙') || new Date().getHours() < 6 || new Date().getHours() >= 20;

        let texto = "";
        let nombreCompromiso = "";

        switch (compromiso) {
            case 'descanso':
                nombreCompromiso = esNoche ? "🛋️ Descanso Nocturno" : "🛋️ Día de Descanso";
                texto = esNoche
                    ? `Para tu <strong>Descanso Nocturno en Casa</strong> (${temp}°C, ${condicion}), la regla de oro es el confort total. La IA eliminó cualquier prenda rígida o formal y vistió tu silueta con prendas suaves de algodón, sudadera holgada y calzado acolchado para un sueño reparador.`
                    : `Para tu <strong>Día de Descanso en Casa</strong> (${temp}°C, ${condicion}), la regla de oro es el confort total. La IA eliminó cualquier prenda rígida o formal y vistió tu silueta con prendas holgadas de algodón, sudadera y calzado acolchado para que descanses libremente.`;
                break;
            case 'oficina':
                nombreCompromiso = esNoche ? "💼 Oficina (Turno Nocturno)" : "💼 Oficina / Trabajo";
                if (esNoche) {
                    texto = `Para tu turno o cierre nocturno de <strong>Oficina</strong> (${temp}°C), el conjunto ejecutivo incorpora blazer sastre o saco abrigador para protegerte del descenso térmico nocturno manteniendo autoridad.`;
                } else if (temp <= 16) {
                    texto = `Para tu jornada de <strong>Oficina</strong> con clima fresco (${temp}°C), la IA estructuró un conjunto ejecutivo que proyecta liderazgo. El blazer sastre y pantalón formal te brindan presencia y protección ante espacios con aire acondicionado.`;
                } else {
                    texto = `Para tu compromiso de <strong>Oficina</strong> (${temp}°C templado), las telas ligeras y cortes rectos de tu clóset equilibran sobriedad y frescura ejecutiva durante todo el día.`;
                }
                break;
            case 'clases':
                nombreCompromiso = esNoche ? "📚 Clases (Turno Vespertino/Nocturno)" : "📚 Clases / Universidad";
                texto = esNoche
                    ? `Para tus <strong>Clases en turno tarde/noche</strong> (${temp}°C), priorizamos comodidad urbana con una chamarra o suéter para el trayecto nocturno de regreso a casa.`
                    : `Para asistir a <strong>Clases</strong> (${temp}°C), priorizamos movilidad y practicidad. Combinar jeans y tenis urbanos con una prenda superior versátil te permite desplazarte cómodamente entre aulas sin descuidar tu imagen personal.`;
                break;
            case 'amigas':
                nombreCompromiso = esNoche
                    ? (genero === 'hombre' ? "🍻 Salida Nocturna con Amigos" : "🍸 Salida Nocturna con Amigas")
                    : (genero === 'hombre' ? "👥 Salida con Amigos" : "☕ Comida con Amigas");
                texto = esNoche
                    ? (genero === 'hombre'
                        ? `Para tu <strong>Salida Nocturna con Amigos</strong> (${temp}°C), te sugerimos un look casual versátil con playera básica, jeans y chamarra en capas para disfrutar la noche con comodidad y estilo.`
                        : `Para tu <strong>Salida Nocturna con Amigas</strong> (${temp}°C), te sugerimos un look casual chic deslumbrante con top elegante, jeans y chaqueta en capas para lucir fantástica toda la noche.`)
                    : (genero === 'hombre'
                        ? `Para tu <strong>Salida con Amigos</strong> (${temp}°C), el objetivo es un estilo casual impecable. Una camisa casual o polo combinada con jeans o pantalones chinos y tenis te darán un look fresco y cómodo.`
                        : `Para tu <strong>Salida con Amigas</strong> (${temp}°C), el objetivo es un estilo casual chic impecable. Una blusa fresca combinada con jeans y accesorios resalta tu personalidad en un ambiente distendido y fotogénico.`);
                break;
            case 'gimnasio':
                nombreCompromiso = esNoche ? "🏋️‍♀️ Entrenamiento Nocturno" : "🏋️‍♀️ Gimnasio / Deporte";
                texto = esNoche
                    ? `Para tu <strong>Entrenamiento Nocturno</strong> (${temp}°C), la IA seleccionó prendas deportivas transpirables con una capa exterior térmica para protegerte al salir del gimnasio.`
                    : `Para tu <strong>Entrenamiento</strong>, la IA seleccionó prendas deportivas elásticas con tecnología transpirable y tenis de soporte para maximizar tu rendimiento y evitar sobrecalentamiento.`;
                break;
            case 'cena':
                nombreCompromiso = "🍸 Cena Elegante / Noche";
                texto = `Para tu <strong>Cena o Evento Nocturno</strong> (${temp}°C), recomendamos sofisticación. El look incorpora texturas finas (seda/satín) y joyería que destacan con distinción bajo iluminación tenue.`;
                break;
        }

        if (condicion.toLowerCase().includes('lluvia') || condicion.toLowerCase().includes('chubasco')) {
            texto += `<br><br>☔ <strong>Alerta de Lluvia:</strong> Se detectan precipitaciones. El sistema ha priorizado calzado cerrado y una capa exterior para protegerte.`;
        }

        textoRecomendacion.style.opacity = '0';
        setTimeout(() => {
            textoRecomendacion.innerHTML = texto;
            textoRecomendacion.style.opacity = '1';

            if (tagClima) tagClima.textContent = `${iconoClimaActual} ${temp}°C ${temp > 22 ? 'Cálido' : temp > 15 ? 'Templado' : 'Fresco'}`;
            if (tagCompromiso) tagCompromiso.textContent = nombreCompromiso;
        }, 120);
    };

    // ⚡ EVENTO CHANGE CLAVE: AL CAMBIAR COMPROMISO SE RECALCULA TODO EN TIEMPO REAL
    if (selectCompromiso) {
        selectCompromiso.addEventListener('change', () => {
            loteOutfitsActual = 0;  // Reiniciar a la primera colección del nuevo compromiso
            indiceOutfitActual = 0; // Reiniciar índice para mostrar la mejor combinación del nuevo evento
            actualizarTodoElProbador();
            actualizarRecomendacionEstilo();
        });
    }

    window.addEventListener('smartwardrobe_actualizacion_total', () => {
        actualizarRecomendacionEstilo();
    });

    setTimeout(actualizarRecomendacionEstilo, 350);
}

/* ==========================================================================
   6. TOGGLES: OCULTAR O MOSTRAR SECCIONES (CLASES CSS DINÁMICAS)
   ========================================================================== */
function inicializarTogglesSecciones() {
    const btnToggleFiltros = document.getElementById('btnToggleFiltros');
    const panelFiltros = document.getElementById('panelFiltros');

    if (btnToggleFiltros && panelFiltros) {
        btnToggleFiltros.addEventListener('click', () => {
            const estaOculto = panelFiltros.classList.toggle('oculto');
            btnToggleFiltros.textContent = estaOculto ? '⚙️ Mostrar Filtros' : '⚙️ Ocultar Filtros';
        });
    }

    const botonesCerrarAlerta = document.querySelectorAll('.btn-cerrar-alerta');
    botonesCerrarAlerta.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const alertCard = btn.closest('.card-box, .alert-box');
            if (alertCard) {
                alertCard.style.opacity = '0';
                alertCard.style.transform = 'scale(0.95)';
                setTimeout(() => alertCard.remove(), 200);
            }
        });
    });
}

/* ==========================================================================
   7. MODAL Y ASISTENTE DE SOPORTE TÉCNICO INTERACTIVO EN TIEMPO REAL
   ========================================================================== */
function inicializarSoporteInteractivo() {
    const btnContactar = document.getElementById('btnContactarAsesor');
    const modalSoporte = document.getElementById('modalSoporte');
    const btnCerrarModal = document.getElementById('btnCerrarModalSoporte');
    const formChat = document.getElementById('formSoporteChat');
    const inputMensaje = document.getElementById('inputSoporteMensaje');
    const selectCategoria = document.getElementById('soporteCategoria');
    const chatContainer = document.getElementById('soporteChatContainer');

    if (!modalSoporte) return;

    if (btnContactar) {
        btnContactar.addEventListener('click', () => {
            modalSoporte.classList.remove('oculto');
            if (inputMensaje) inputMensaje.focus();
        });
    }

    if (btnCerrarModal) {
        btnCerrarModal.addEventListener('click', () => {
            modalSoporte.classList.add('oculto');
        });
    }

    modalSoporte.addEventListener('click', (e) => {
        if (e.target === modalSoporte) {
            modalSoporte.classList.add('oculto');
        }
    });

    if (formChat) {
        // Memoria conversacional de Sofía para dar seguimiento natural y nunca repetir la misma respuesta
        const contextoSofia = {
            ocasion: null,
            compromisoClave: 'amigas',
            momento: null,
            climaMencionado: null,
            varianteIdx: 0,
            ultimaRespuesta: '',
            turnos: 0,
            ultimoTema: null
        };

        const normalizarTexto = (txt) => (txt || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');

        const elegirSinRepetir = (lista) => {
            if (!lista || lista.length === 0) return '';
            const filtradas = lista.filter(x => x !== contextoSofia.ultimaRespuesta);
            const pool = filtradas.length > 0 ? filtradas : lista;
            return pool[Math.floor(Math.random() * pool.length)];
        };

        // Genera una sugerencia real usando las prendas del usuario (para mujer y hombre)
        const armarIdeaConClosetReal = (compromisoKey, etiquetaEvento, momentoTexto, climaExtra) => {
            const prendas = obtenerPrendasGuardadas();
            const genero = detectarGeneroUsuario();
            const esHombre = (genero === 'hombre');
            const tempVivo = parseInt(document.getElementById('climaDashTemp')?.textContent) || 20;

            let combo = null;
            if (prendas && prendas.length > 0 && typeof generarOutfitDesdeCloset === 'function') {
                combo = generarOutfitDesdeCloset(prendas, compromisoKey, contextoSofia.varianteIdx, genero);
                contextoSofia.varianteIdx++;
            }

            let consejoMomento = '';
            if (momentoTexto === 'tarde') {
                consejoMomento = 'Como es por la tarde, conviene una base fresca pero llevando una capa ligera por si refresca al caer el sol.';
            } else if (momentoTexto === 'noche' || momentoTexto === 'madrugada') {
                consejoMomento = 'Al ser de noche, te recomiendo sumar un abrigo o blazer que eleve el look y te proteja del fresco nocturno.';
            } else if (momentoTexto === 'mañana') {
                consejoMomento = 'Por la mañana suele estar fresco al inicio y templar después; vestir por capas te dará mucha comodidad.';
            }

            if (climaExtra === 'frio') {
                consejoMomento = 'Como comentas que hará frío, prioriza prendas de manga larga y una capa abrigadora encima.';
            } else if (climaExtra === 'calor') {
                consejoMomento = 'Para el calor, busca telas ligeras y evita capas pesadas para mantenerte súper cómoda(o).';
            } else if (climaExtra === 'lluvia') {
                consejoMomento = 'Si hay lluvia, evita telas muy delicadas en el calzado y lleva una gabardina o chamarra ligera.';
            }

            if (combo && (combo.superior || combo.inferior)) {
                const infoCosto = typeof calcularCostoOutfitTotal === 'function' ? calcularCostoOutfitTotal(combo) : { total: 0 };
                const totalPrecio = (infoCosto && typeof infoCosto.total === 'number') ? infoCosto.total : 0;
                const partes = [];
                if (combo.superior) partes.push(`• <strong>Superior:</strong> ${escapeHTML(combo.superior)}`);
                if (combo.inferior && !(combo.superior || '').toLowerCase().includes('vestido')) {
                    partes.push(`• <strong>Inferior:</strong> ${escapeHTML(combo.inferior)}`);
                }
                if (combo.calzado) partes.push(`• <strong>Calzado:</strong> ${escapeHTML(combo.calzado)}`);
                if (combo.abrigo && climaExtra !== 'calor') partes.push(`• <strong>Capa / Abrigo:</strong> ${escapeHTML(combo.abrigo)}`);
                if (combo.accesorio) partes.push(`• <strong>Accesorio:</strong> ${escapeHTML(combo.accesorio)}`);

                const intros = [
                    `✨ ¡Claro! Pensando en <strong>${escapeHTML(etiquetaEvento)}</strong>${momentoTexto ? ` (${momentoTexto})` : ''}, revisé tu clóset real y te propongo esta idea:`,
                    `👗 ¡Me encanta ese plan! Para <strong>${escapeHTML(etiquetaEvento)}</strong>${momentoTexto ? ` por la ${momentoTexto}` : ''}, esta combinación de tus propias prendas se vería increíble:`,
                    `💡 ¡Aquí tienes otra propuesta distinta usando tu propia ropa para <strong>${escapeHTML(etiquetaEvento)}</strong>:`
                ];
                const intro = intros[(contextoSofia.varianteIdx - 1) % intros.length];

                return `${intro}<br><br>${partes.join('<br>')}${totalPrecio > 0 ? `<br><span style="font-size:11.5px; color:#047857; font-weight:700;">💰 Valor estimado del look: $${totalPrecio.toFixed(2)} MXN</span>` : ''}${consejoMomento ? `<br><br>🌤️ ${consejoMomento}` : ''}<br><br>¿Te gusta este estilo o prefieres que te dé <strong>otra opción</strong> (más formal, más casual o cambiando alguna prenda)?`;
            }

            // Si el usuario aún no tiene prendas registradas en su clóset
            if (esHombre) {
                return `✨ Para <strong>${escapeHTML(etiquetaEvento)}</strong>${momentoTexto ? ` (${momentoTexto})` : ''}, te sugiero una camisa casual o polo limpia, pantalón chino o jeans oscuros sin rotos, tenis blancos o zapatos derby y un reloj clásico. ${consejoMomento} <br><br>💡 <em>Tip:</em> Si registras tus prendas en <strong>Mi Inventario</strong> o abajo en tu clóset, puedo armarte ideas con tu ropa real.`;
            }
            return `✨ Para <strong>${escapeHTML(etiquetaEvento)}</strong>${momentoTexto ? ` (${momentoTexto})` : ''}, una combinación ganadora es una blusa fluida o top lindo con pantalón de tiro alto o falda midi, un blazer ligero por si refresca, calzado cómodo estilizado y joyería sutil. ${consejoMomento} <br><br>💡 <em>Tip:</em> Si quieres, dime qué colores prefieres o si lo buscas más romántico, casual o elegante.`;
        };

        // Motor conversacional libre y contextual de Sofía
        const generarRespuestaSofia = (mensajeOriginal, categoriaSel) => {
            contextoSofia.turnos++;
            const txt = normalizarTexto(mensajeOriginal);
            const nombreUsuario = (localStorage.getItem('smartwardrobe_nombre') || '').split(' ')[0] || 'hola';
            const genero = detectarGeneroUsuario();
            const esHombre = (genero === 'hombre');
            const prendas = obtenerPrendasGuardadas();

            // 1. Detectar momento del día y clima mencionados en el mensaje
            let momentoDetectado = null;
            if (/\b(tarde|vespertin|3\s*pm|4\s*pm|5\s*pm|6\s*pm|14:|15:|16:|17:|18:)\b/.test(txt)) momentoDetectado = 'tarde';
            else if (/\b(noche|nocturn|cena|velada|8\s*pm|9\s*pm|10\s*pm|20:|21:|22:)\b/.test(txt)) momentoDetectado = 'noche';
            else if (/\b(manana|temprano|desayuno|almuerzo|8\s*am|9\s*am|10\s*am|11\s*am)\b/.test(txt)) momentoDetectado = 'mañana';
            else if (/\b(madrugada)\b/.test(txt)) momentoDetectado = 'madrugada';
            if (momentoDetectado) contextoSofia.momento = momentoDetectado;

            let climaDetectado = null;
            if (/\b(frio|helad|fresco|aire|viento)\b/.test(txt)) climaDetectado = 'frio';
            else if (/\b(calor|sol|solead|caluros|bochorno)\b/.test(txt)) climaDetectado = 'calor';
            else if (/\b(lluvia|lloviendo|llover|chubasco|tormenta)\b/.test(txt)) climaDetectado = 'lluvia';
            if (climaDetectado) contextoSofia.climaMencionado = climaDetectado;

            // 2. Detectar ocasión / evento en el mensaje libre
            const mapaOcasiones = [
                { regex: /\b(cita|novio|novia|date|romantic|crush|pareja|salir con alguien)\b/, key: 'amigas', label: 'tu cita' },
                { regex: /\b(boda|graduacion|xv|quince|gala|fiesta|antro|cumple|evento elegante|cena elegante|coctel)\b/, key: 'cena', label: 'ese evento especial / noche' },
                { regex: /\b(cena|cenar|restaurante)\b/, key: 'cena', label: 'tu cena' },
                { regex: /\b(entrevista|trabajo|oficina|junta|reunion|exposicion|presentacion|ejecutiv|formal)\b/, key: 'oficina', label: 'tu compromiso formal / trabajo' },
                { regex: /\b(clases|escuela|universidad|uni|itq|campus|facultad)\b/, key: 'clases', label: 'tus clases en la universidad' },
                { regex: /\b(amiga|amigas|amigo|amigos|cafe|comida|cine|plaza|paseo|salir|salida|casual)\b/, key: 'amigas', label: esHombre ? 'tu salida casual con amigos' : 'tu salida casual' },
                { regex: /\b(gym|gimnasio|entrenar|correr|deporte|ejercicio|yoga|caminar)\b/, key: 'gimnasio', label: 'tu entrenamiento' },
                { regex: /\b(casa|descanso|descansar|pijama|pelis|relajar|flojera)\b/, key: 'descanso', label: 'tu día de descanso en casa' }
            ];

            let ocasionEncontrada = null;
            for (const item of mapaOcasiones) {
                if (item.regex.test(txt)) {
                    ocasionEncontrada = item;
                    break;
                }
            }

            if (ocasionEncontrada) {
                contextoSofia.ocasion = ocasionEncontrada.label;
                contextoSofia.compromisoClave = ocasionEncontrada.key;
                contextoSofia.ultimoTema = 'outfit';
                return armarIdeaConClosetReal(
                    ocasionEncontrada.key,
                    ocasionEncontrada.label,
                    contextoSofia.momento,
                    climaDetectado
                );
            }

            // 3. Seguimiento natural: "dame una idea", "otra opción", "no me gustó", "más formal", "más cómodo", "qué me pongo"
            const pideOtraIdea = /\b(dame una idea|una idea|otra idea|otra opcion|otro outfit|otra combinacion|mas ideas|dame otro|no me convence|no me gusta|que me pongo|no se que ponerme|ayudame a vestir|sugiereme|recomiendame)\b/.test(txt);
            if (pideOtraIdea) {
                let comp = contextoSofia.compromisoClave || 'amigas';
                let etiq = contextoSofia.ocasion || 'tu día';
                if (/\b(elegante|arreglad|sofisticad)\b/.test(txt)) { comp = 'cena'; etiq = contextoSofia.ocasion ? `${contextoSofia.ocasion} (versión más elegante)` : 'un look más elegante'; }
                else if (/\b(comod|relajad|sencill)\b/.test(txt)) { comp = 'clases'; etiq = contextoSofia.ocasion ? `${contextoSofia.ocasion} (versión más cómoda)` : 'un look cómodo y casual'; }
                contextoSofia.ultimoTema = 'outfit';
                return armarIdeaConClosetReal(comp, etiq, contextoSofia.momento, contextoSofia.climaMencionado);
            }

            // 4. Preguntas de combinación de COLORES
            const coloresGuia = {
                'negro': 'El <strong>negro</strong> es el comodín absoluto: combina increíble con blanco, beige, camel, rojo, rosa pastel, mezclilla o tonos metálicos (dorado/plateado).',
                'blanco': 'El <strong>blanco</strong> ilumina cualquier look: llévalo con jeans, negro, beige, azul marino, verde olivo o tonos pastel como rosa y lila.',
                'beige': 'El <strong>beige / crema</strong> se ve muy elegante con blanco, café chocolate, negro, mezclilla azul claro, verde militar o accesorios dorados.',
                'rosa': 'El <strong>rosa</strong> luce divino con blanco, beige, gris claro, mezclilla, negro (para contraste chic) o vino.',
                'rojo': 'El <strong>rojo</strong> resalta muchísimo con negro, blanco, mezclilla oscura, beige o tonos neutros para que sea el protagonista.',
                'azul': 'El <strong>azul</strong> armoniza perfecto con blanco, beige, gris, camel, negro e incluso toques suaves de coral o rosa.',
                'verde': 'El <strong>verde</strong> queda increíble con beige, blanco, negro, mezclilla y tonos tierra o dorados.',
                'naranja': 'El <strong>naranja</strong> vibra súper lindo con mezclilla, blanco, negro, beige o camel para equilibrar el look.',
                'cafe': 'El <strong>café / chocolate</strong> es tendencia con crema, blanco, mezclilla, verde olivo y joyería dorada.',
                'gris': 'El <strong>gris</strong> se ve moderno con negro, blanco, rosa palo, azul marino o vino.',
                'amarillo': 'El <strong>amarillo</strong> combina genial con mezclilla, blanco, azul marino o tonos neutros.',
                'morado': 'El <strong>morado / lila</strong> luce hermoso con blanco, negro, gris claro, mezclilla y plateado.'
            };
            for (const [color, consejo] of Object.entries(coloresGuia)) {
                if (new RegExp(`\\b${color}\\b`).test(txt)) {
                    const coincidencias = prendas.filter(p => normalizarTexto(p.nombre).includes(color)).slice(0, 3);
                    const extraCloset = coincidencias.length > 0
                        ? `<br><br>🧥 En tu clóset tienes prendas en ese tono como: <strong>${coincidencias.map(p => escapeHTML(p.nombre)).join(', ')}</strong>. ¿Quieres que te arme una idea completa con alguna de ellas?`
                        : `<br><br>¿Qué tipo de prenda en tono <strong>${color}</strong> quieres combinar hoy (superior, pantalón, vestido o zapatos)?`;
                    return `🎨 ${consejo}${extraCloset}`;
                }
            }

            // 5. Preguntas sobre una PRENDA ESPECÍFICA (vestido, falda, jeans, blazer, tenis, tacones, camisa, zapatos, accesorios)
            const prendasPalabras = ['vestido', 'falda', 'jeans', 'mezclilla', 'pantalon', 'blazer', 'saco', 'chamarra', 'sudadera', 'tenis', 'tacones', 'stiletto', 'botas', 'camisa', 'blusa', 'top', 'short', 'accesorio', 'bolsa', 'joyeria', 'reloj'];
            const prendaMencionada = prendasPalabras.find(p => txt.includes(p));
            if (prendaMencionada) {
                const enCloset = prendas.filter(p => normalizarTexto(p.nombre).includes(prendaMencionada)).slice(0, 3);
                const listaEnCloset = enCloset.length > 0
                    ? `Vi que en tu clóset tienes: <strong>${enCloset.map(p => escapeHTML(p.nombre)).join(', ')}</strong>.`
                    : `Puedes registrar tus prendas tipo <strong>${prendaMencionada}</strong> en tu inventario para verlas en el probador.`;

                if (['tenis', 'tacones', 'stiletto', 'botas'].includes(prendaMencionada)) {
                    return `👟 ¡Gran punto! El calzado define todo el estilo del outfit. ${listaEnCloset} Si buscas comodidad para caminar, ve con tenis limpios o botines; si quieres estilizar más la silueta para una cita o cena, unos tacones o calzado formal elevan el look al instante. ¿Para qué ocasión lo vas a usar?`;
                }
                if (['accesorio', 'bolsa', 'joyeria', 'reloj'].includes(prendaMencionada)) {
                    return `💍 Los accesorios hacen toda la diferencia: si tu ropa ya tiene estampados o colores llamativos, usa joyería minimalista; si tu outfit es en tonos neutros (negro, blanco, beige), una bolsa protagónica, collar o reloj elegante lo levanta muchísimo. ${listaEnCloset}`;
                }
                return `✨ Para lucir súper bien con <strong>${prendaMencionada}</strong>, equilibra las proporciones (si una prenda es holgada, combínala con otra más entallada) y coordina máximo 2 o 3 colores principales. ${listaEnCloset} ¿Quieres que te arme un outfit completo usando esa prenda?`;
            }

            // 6. Dudas sobre FUNCIONES DE LA APP (probador, foto, cámara, manual, hora, favoritos, inventario, roles, precios)
            if (/\b(foto|camara|silueta|avatar|probador|espejo|licra|short)\b/.test(txt)) {
                return `📸 <strong>Sobre el Probador Virtual:</strong> Puedes usar el avatar base o subir tu foto real con los botones <em>"📸 Tomarme Foto"</em> o <em>"📁 Subir mi Foto"</em> (de cuerpo entero, con buena luz). También puedes alternar entre silueta femenina y masculina con <em>"👗/👔 Cambiar Género"</em>. ¿Tuviste algún detalle al subir tu foto?`;
            }
            if (/\b(manual|escoger|elegir mis prendas|armar yo)\b/.test(txt)) {
                return `🎨 ¡Sí! En el Probador Virtual haz clic en la pestaña <strong>"🎨 3. Armar Manualmente (Mis prendas)"</strong>. Ahí puedes seleccionar tú misma(o) cada prenda (Superior, Inferior, Calzado, Abrigo y Accesorio), ver cómo queda en el avatar en tiempo real, ver el costo total y guardarlo en Favoritos.`;
            }
            if (/\b(hora|planificar|mas al rato|mas tarde|despues|noche|clima)\b/.test(txt)) {
                return `🕒 Si tu plan es para más tarde, entra a la pestaña <strong>"🕒 2. Planificar (Para más al rato / Hora)"</strong> en el Probador Virtual. Ahí eliges el compromiso y la hora exacta, y el sistema ajusta el clima previsto para ese horario y te genera outfits ideales automáticamente.`;
            }
            if (/\b(favorito|favoritos|guardar|me gusta)\b/.test(txt)) {
                return `💖 Para guardar cualquier look que te guste, pulsa <strong>"❤️ Me gusta"</strong> (en modo automático o planificar) o <strong>"❤️ Guardar en Favoritos"</strong> (en modo manual). Aparecerá abajo con su imagen en miniatura, valor total y el botón <strong>"🪞 Cargar en el Probador"</strong>.`;
            }
            if (/\b(inventario|crud|precio|costo|vender|ahorro|stock|unidades|agregar|borrar|editar)\b/.test(txt)) {
                return `💰 En la sección <strong>"🗄️ Mi Inventario"</strong> del menú izquierdo puedes registrar tus prendas con su precio y unidades (stock) para evitar doble gasto y ahorrar. Con <strong>✏️ Editar</strong> puedes anotar si está <em>en lavado</em> o cambiar su precio si deseas venderla. Además, en el probador verás el <strong>Costo Total del Outfit de Hoy</strong> automáticamente.`;
            }
            if (/\b(admin|administrador|rol|permiso|acceso denegado|cuenta|contrasena|password|sesion|privacidad|seguridad)\b/.test(txt)) {
                return `🔐 Tu cuenta está protegida con sesión segura en el servidor y contraseña encriptada. En <strong>Mi Inventario</strong> cada usuario solo ve sus propias prendas en el <em>Panel de Usuario</em>, mientras que el <em>Panel de Administrador</em> es exclusivo de la administradora del sistema.`;
            }
            if (/\b(error|falla|no carga|no funciona|bug|problema|roto|lento|trabado)\b/.test(txt)) {
                const ticketNum = Math.floor(1000 + Math.random() * 9000);
                return `🛠️ Siento que hayas tenido ese inconveniente. Ya registré tu reporte con el folio <strong>#SW-${ticketNum}</strong>. Mientras lo revisamos, te recomiendo recargar la página con <strong>Ctrl + F5</strong> y verificar que tu sesión esté activa. Cuéntame exactamente qué pantalla te dio el fallo para orientarte mejor.`;
            }

            // 7. Saludos, agradecimientos y conversación abierta
            if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal|holi)\b/.test(txt)) {
                return elegirSinRepetir([
                    `👋 ¡Hola${nombreUsuario !== 'hola' ? `, ${escapeHTML(nombreUsuario)}` : ''}! Soy Sofía, tu asesora de estilo y soporte. Cuéntame con total libertad: ¿tienes algún plan hoy, quieres ideas de outfits con tu ropa o necesitas ayuda con alguna función de la página?`,
                    `✨ ¡Qué gusto saludarte! Dime qué plan tienes en mente (cita, clases, trabajo, fiesta, colores que quieras combinar) o pregúntame cualquier duda y te ayudo al momento.`
                ]);
            }
            if (/\b(gracias|muchas gracias|te agradezco|genial|perfecto|me encanto|me gusto|excelente|super|vale|ok|okey)\b/.test(txt)) {
                return elegirSinRepetir([
                    `💖 ¡Con muchísimo gusto! Si quieres probar otra combinación, cambiar el estilo o preguntar sobre algún color o prenda en específico, aquí sigo para ayudarte.`,
                    `✨ ¡Me alegra muchísimo haberte ayudado! Cuando necesites otra idea para cualquier ocasión o clima, solo escríbeme.`
                ]);
            }
            if (/\b(que puedes hacer|como funcionas|ayuda|ayudame|opciones)\b/.test(txt)) {
                return `🌟 ¡Puedo ayudarte con lo que necesites! Por ejemplo:<br>• <strong>Ideas de outfits reales</strong> con tu clóset (ej. <em>"qué me pongo para una cita por la tarde"</em> o <em>"dame otra opción más elegante"</em>).<br>• <strong>Combinación de colores y prendas</strong> (ej. <em>"con qué combino algo beige"</em>).<br>• <strong>Guía de la app</strong> (Probador Virtual, Modo Manual, Planificar por hora, Inventario y Roles).<br><br>¿Por dónde te gustaría empezar?`;
            }

            // 8. Si escribió algo libre sin palabra clave exacta: responder con empatía citando su consulta y usando la categoría solo como apoyo secundario
            if (categoriaSel === 'estilo' || categoriaSel === 'libre') {
                return elegirSinRepetir([
                    `✨ Entiendo lo que buscas sobre <em>"${escapeHTML(mensajeOriginal)}"</em>. Si me cuentas un poco más —por ejemplo, para qué ocasión es, a qué hora será o qué prenda/color quieres usar— puedo armarte una combinación personalizada directamente con la ropa de tu clóset. ¿Quieres que te proponga una idea ahora mismo?`,
                    `👗 ¡Claro que te ayudo con eso! Para darte la mejor recomendación sobre <em>"${escapeHTML(mensajeOriginal)}"</em>, dime si prefieres un estilo <strong>casual, elegante o cómodo</strong> y en qué momento del día lo usarás, ¡y te armo el look completo!`
                ]);
            }
            if (categoriaSel === 'probador') {
                return `📸 Respecto a tu consulta (<em>"${escapeHTML(mensajeOriginal)}"</em>): en el Probador Virtual puedes ver cómo lucen tus prendas sobre el avatar o sobre tu propia foto base, alternar entre mujer y hombre, y elegir entre modo <strong>Ahora</strong>, <strong>Planificar por hora</strong> o <strong>Manual</strong>. ¿Qué parte específica quieres que te explique?`;
            }
            if (categoriaSel === 'closet') {
                return `🧥 Sobre <em>"${escapeHTML(mensajeOriginal)}"</em>: puedes agregar nuevas prendas desde el panel inferior del Dashboard o administrar cantidades, precios y estados (en lavado / para venta) desde <strong>Mi Inventario</strong>. ¿Buscas organizar alguna categoría en particular?`;
            }
            if (categoriaSel === 'tecnico') {
                const ticketNum = Math.floor(1000 + Math.random() * 9000);
                return `🛠️ Recibí tu comentario (<em>"${escapeHTML(mensajeOriginal)}"</em>) bajo el ticket <strong>#SW-${ticketNum}</strong>. Si notas algo extraño en pantalla, dime en qué botón o sección ocurrió para darte la solución exacta.`;
            }
            return `💬 Recibí tu mensaje sobre <em>"${escapeHTML(mensajeOriginal)}"</em>. Cuéntame un poco más de detalle sobre lo que necesitas (un outfit para algún evento, combinar colores, usar el inventario o resolver una duda técnica) y con gusto te doy una respuesta personalizada.`;
        };

        formChat.addEventListener('submit', (e) => {
            e.preventDefault();
            const mensaje = inputMensaje.value.trim();
            const categoria = selectCategoria ? selectCategoria.value : 'libre';

            if (!mensaje) return;

            const userBubble = document.createElement('div');
            userBubble.className = 'chat-msg chat-msg-user';
            userBubble.innerHTML = `
                <p>${escapeHTML(mensaje)}</p>
                <span class="chat-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            `;
            chatContainer.appendChild(userBubble);
            inputMensaje.value = '';
            chatContainer.scrollTop = chatContainer.scrollHeight;

            const typingBubble = document.createElement('div');
            typingBubble.className = 'chat-msg chat-msg-bot';
            typingBubble.id = 'botTyping';
            typingBubble.innerHTML = `<p><em>Sofía está escribiendo...</em></p>`;
            chatContainer.appendChild(typingBubble);
            chatContainer.scrollTop = chatContainer.scrollHeight;

            setTimeout(() => {
                const typing = document.getElementById('botTyping');
                if (typing) typing.remove();

                const respuestaBot = generarRespuestaSofia(mensaje, categoria);
                contextoSofia.ultimaRespuesta = respuestaBot;

                const botBubble = document.createElement('div');
                botBubble.className = 'chat-msg chat-msg-bot';
                botBubble.innerHTML = `
                    <p>${respuestaBot}</p>
                    <span class="chat-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                `;
                chatContainer.appendChild(botBubble);
                chatContainer.scrollTop = chatContainer.scrollHeight;
            }, 550);
        });
    }
}

/* ==========================================================================
   8. PERFIL DE USUARIO DINÁMICO
   ========================================================================== */
function inicializarPerfilUsuario() {
    const profileBtn = document.getElementById('profileBtn');
    const userNameSpan = document.getElementById('userNameSpan');
    const nombreGuardado = localStorage.getItem('smartwardrobe_nombre');

    if (userNameSpan && nombreGuardado) {
        userNameSpan.textContent = nombreGuardado.split(' ')[0];
    }

    if (profileBtn) {
        profileBtn.addEventListener('click', () => {
            const nombre = localStorage.getItem('smartwardrobe_nombre') || 'Usuario SmartWardrobe';
            const email = localStorage.getItem('smartwardrobe_email') || 'correo@ejemplo.com';
            const genero = detectarGeneroUsuario();
            alert(`👤 Sesión Activa\n\nNombre: ${nombre}\nCorreo: ${email}\nModalidad: Probador Virtual (${genero === 'hombre' ? 'Silueta Masculina' : 'Silueta Femenina'})\nEstado: Sistema Sincronizado`);
        });
    }
}

/* ==========================================================================
   9. TRES MODOS DE OUTFIT (AHORA, PLANIFICAR PARA MÁS AL RATO, ARMADO MANUAL)
   ========================================================================== */
let modoProbadorActivo = 'ahora'; // 'ahora', 'planificar', 'manual'
let combinacionesPlanificadas = [];
let indicePlanificadoActual = 0;
let lotePlanificadoActual = 0;

function actualizarModoPlanificar() {
    const prendas = obtenerPrendasGuardadas();
    const genero = detectarGeneroUsuario();

    const planComp = document.getElementById('planSelectCompromiso')?.value || 'cena';
    const planHoraInput = document.getElementById('planInputHora');
    let horaVal = planHoraInput ? planHoraInput.value : '21:00';
    let horaNum = parseInt((horaVal || '21:00').split(':')[0], 10);
    if (isNaN(horaNum)) horaNum = 21;

    let delta = 0;
    let momento = 'Noche';
    let icono = '🌙';
    let detalleMomento = 'Noche templada/fresca, ideal para capas elegantes';

    if (horaNum >= 0 && horaNum < 6) {
        delta = -5;
        momento = 'Madrugada';
        icono = '🌌';
        detalleMomento = 'Madrugada fría, imprescindible capa exterior térmica';
    } else if (horaNum >= 6 && horaNum < 12) {
        delta = -1;
        momento = 'Mañana';
        icono = '🌅';
        detalleMomento = 'Mañana fresca con luz natural';
    } else if (horaNum >= 12 && horaNum < 19) {
        delta = +3;
        momento = 'Tarde';
        icono = '☀️';
        detalleMomento = 'Tarde cálida, prendas frescas recomendadas';
    } else {
        delta = -3;
        momento = 'Noche';
        icono = '🌙';
        detalleMomento = 'Noche fresca, ideal para capas elegantes';
    }

    const badgeMomento = document.getElementById('planBadgeMomentoDia');
    if (badgeMomento) badgeMomento.textContent = `${icono} ${momento} (${horaVal})`;

    const tempBase = parseInt(document.getElementById('climaDashTemp')?.textContent) || 18;
    const tempPlan = Math.max(5, tempBase + delta);

    const avisoEl = document.getElementById('planAvisoClima');
    if (avisoEl) {
        avisoEl.innerHTML = `<span>${icono} Clima Previsto a las <strong>${horaVal} hrs</strong>: ~<strong>${tempPlan}°C</strong> (${detalleMomento}).</span>`;
    }

    const nombresCompromisos = {
        'oficina': { nombre: 'Oficina / Trabajo', icono: '💼' },
        'clases': { nombre: 'Clases / Universidad', icono: '📚' },
        'amigas': { nombre: genero === 'hombre' ? 'Salida con Amigos' : 'Salida con Amigas', icono: genero === 'hombre' ? '👥' : '☕' },
        'gimnasio': { nombre: 'Entrenamiento / Gimnasio', icono: '🏋️' },
        'cena': { nombre: 'Cena Elegante / Noche', icono: '🍸' },
        'descanso': { nombre: 'Día de Descanso / En Casa', icono: '🛋️' }
    };
    const infoEvento = nombresCompromisos[planComp] || { nombre: 'Evento Especial', icono: '✨' };

    combinacionesPlanificadas = [];
    const totalVariantes = 3;
    for (let i = 0; i < totalVariantes; i++) {
        const combo = generarOutfitDesdeCloset(prendas, planComp, lotePlanificadoActual * totalVariantes + i, genero);
        if (combo) {
            combinacionesPlanificadas.push({
                titulo: `${infoEvento.icono} ${combo.titulo} (Programado para las ${horaVal} hrs)`,
                evento: infoEvento.nombre,
                iconoEvento: infoEvento.icono,
                superior: combo.superior,
                inferior: combo.inferior,
                calzado: combo.calzado,
                abrigo: combo.abrigo,
                accesorio: combo.accesorio,
                clima: `${tempPlan}°C`,
                horaProgramada: horaVal
            });
        }
    }

    const planTitulo = document.getElementById('planTituloLook');
    const planJust = document.getElementById('planJustificacion');
    const planLista = document.getElementById('planListaOutfit');
    const numSpan = document.getElementById('numPropuestaActualPlan');

    if (combinacionesPlanificadas.length === 0) {
        if (planTitulo) planTitulo.innerHTML = `⚠️ Sin prendas para ${infoEvento.nombre}`;
        if (planJust) planJust.innerHTML = `No tienes prendas en tu clóset compatibles con <strong>${escapeHTML(infoEvento.nombre)}</strong> para planificar. Agrega prendas en el inventario inferior.`;
        if (planLista) planLista.innerHTML = `<li><em>No hay prendas compatibles para este horario en tu clóset.</em></li>`;
        return;
    }

    if (indicePlanificadoActual >= combinacionesPlanificadas.length) {
        indicePlanificadoActual = 0;
    }

    if (numSpan) numSpan.textContent = `(${indicePlanificadoActual + 1}/${combinacionesPlanificadas.length})`;

    const c = combinacionesPlanificadas[indicePlanificadoActual];

    // 1. Vestir avatar en el espejo
    actualizarSiluetaVisual(planComp, c, genero, tempPlan, false);

    // 2. Actualizar pines holográficos
    const pinSup = document.getElementById('pinTextSuperior');
    const pinInf = document.getElementById('pinTextInferior');
    const pinCalz = document.getElementById('pinTextCalzado');
    const pinAbr = document.getElementById('pinTextAbrigo') || document.getElementById('pinTextExtra');
    const pinAcc = document.getElementById('pinTextAccesorio');

    if (pinSup) {
        if (c.superior) { pinSup.parentElement.classList.remove('oculto'); pinSup.textContent = c.superior; }
        else { pinSup.parentElement.classList.add('oculto'); }
    }
    if (pinInf) {
        if (c.inferior) { pinInf.parentElement.classList.remove('oculto'); pinInf.textContent = c.inferior; }
        else { pinInf.parentElement.classList.add('oculto'); }
    }
    if (pinCalz) {
        if (c.calzado) { pinCalz.parentElement.classList.remove('oculto'); pinCalz.textContent = c.calzado; }
        else { pinCalz.parentElement.classList.add('oculto'); }
    }
    if (pinAbr) {
        if (c.abrigo) { pinAbr.parentElement.classList.remove('oculto'); pinAbr.textContent = c.abrigo; }
        else { pinAbr.parentElement.classList.add('oculto'); }
    }
    if (pinAcc) {
        if (c.accesorio) { pinAcc.parentElement.classList.remove('oculto'); pinAcc.textContent = c.accesorio; }
        else { pinAcc.parentElement.classList.add('oculto'); }
    }

    // 3. Textos y lista con desglose de precios
    if (planTitulo) planTitulo.innerHTML = escapeHTML(c.titulo);
    if (planJust) {
        planJust.innerHTML = `Outfit inteligente proyectado para tu evento de <strong>${escapeHTML(infoEvento.nombre)}</strong> a las <strong>${horaVal} hrs</strong>. Se prevé un clima de <strong>${tempPlan}°C</strong> (${detalleMomento}).`;
    }

    const pSup = c.superior ? calcularPrecioPrendaIndividual(c.superior, 'Superior') : 0;
    const pInf = c.inferior ? calcularPrecioPrendaIndividual(c.inferior, 'Inferior') : 0;
    const pCalz = c.calzado ? calcularPrecioPrendaIndividual(c.calzado, 'Calzado') : 0;
    const pAbr = c.abrigo ? calcularPrecioPrendaIndividual(c.abrigo, 'Abrigo') : 0;
    const pAcc = c.accesorio ? calcularPrecioPrendaIndividual(c.accesorio, 'Accesorio') : 0;
    const totalPlan = pSup + pInf + pCalz + pAbr + pAcc;

    if (planLista) {
        const esVestido = (c.superior || '').toLowerCase().includes('vestido');
        let html = '';
        if (esVestido) {
            html += `<li>• <strong>👗 Vestido:</strong> ${escapeHTML(c.superior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${pSup.toFixed(2)} MXN</span></li>`;
        } else {
            if (c.superior) html += `<li>• <strong>👕 Superior:</strong> ${escapeHTML(c.superior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${pSup.toFixed(2)} MXN</span></li>`;
            if (c.inferior) html += `<li>• <strong>👖 Inferior:</strong> ${escapeHTML(c.inferior)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${pInf.toFixed(2)} MXN</span></li>`;
        }
        if (c.calzado) html += `<li>• <strong>👟 Calzado:</strong> ${escapeHTML(c.calzado)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${pCalz.toFixed(2)} MXN</span></li>`;
        if (c.abrigo) html += `<li>• <strong>🧥 Abrigo:</strong> ${escapeHTML(c.abrigo)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${pAbr.toFixed(2)} MXN</span></li>`;
        if (c.accesorio) html += `<li>• <strong>💍 Accesorio:</strong> ${escapeHTML(c.accesorio)} <span style="display:inline-block; margin-left:6px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 8px; border-radius:10px; font-size:12px;">$${pAcc.toFixed(2)} MXN</span></li>`;
        planLista.innerHTML = html;
    }

    // 4. Actualizar tarjeta de costo total
    const lblTotal = document.getElementById('lblPrecioTotalOutfit');
    if (lblTotal) lblTotal.textContent = `$${totalPlan.toFixed(2)} MXN`;
    const lblDesglose = document.getElementById('lblDesglosePrendasCosto');
    if (lblDesglose) {
        const num = [c.superior, c.inferior, c.calzado, c.abrigo, c.accesorio].filter(Boolean).length;
        lblDesglose.textContent = `Calculado con las ${num} prendas del look programado para las ${horaVal} hrs`;
    }
}

function inicializarTresModosProbador() {
    const tabAhora = document.getElementById('tabModoAhora');
    const tabPlan = document.getElementById('tabModoPlanificar');
    const tabManual = document.getElementById('tabModoManual');

    const panelAuto = document.getElementById('panelOutfitAuto');
    const panelPlan = document.getElementById('panelOutfitPlanificar');
    const panelManual = document.getElementById('panelOutfitManual');

    const selSuperior = document.getElementById('manualSelectSuperior');
    const selInferior = document.getElementById('manualSelectInferior');
    const selCalzado = document.getElementById('manualSelectCalzado');
    const selAbrigo = document.getElementById('manualSelectAbrigo');
    const selAccesorio = document.getElementById('manualSelectAccesorio');
    const btnGuardarManual = document.getElementById('btnGuardarOutfitManual');
    const filaInferior = document.getElementById('filaManualInferior');

    const planComp = document.getElementById('planSelectCompromiso');
    const planHora = document.getElementById('planInputHora');
    const planPreset = document.getElementById('planPresetHora');
    const btnLikePlan = document.getElementById('btnLikeOutfitPlan');
    const btnNextPlan = document.getElementById('btnNextOutfitPlan');
    const btnRegenPlan = document.getElementById('btnRegenerarOutfitsPlan');

    // Manejo de tabs
    if (tabAhora && panelAuto) {
        tabAhora.addEventListener('click', () => {
            modoProbadorActivo = 'ahora';
            tabAhora.classList.add('active');
            if (tabPlan) tabPlan.classList.remove('active');
            if (tabManual) tabManual.classList.remove('active');

            panelAuto.classList.remove('oculto');
            if (panelPlan) panelPlan.classList.add('oculto');
            if (panelManual) panelManual.classList.add('oculto');

            actualizarTodoElProbador();
        });
    }

    if (tabPlan && panelPlan) {
        tabPlan.addEventListener('click', () => {
            modoProbadorActivo = 'planificar';
            tabPlan.classList.add('active');
            if (tabAhora) tabAhora.classList.remove('active');
            if (tabManual) tabManual.classList.remove('active');

            panelPlan.classList.remove('oculto');
            if (panelAuto) panelAuto.classList.add('oculto');
            if (panelManual) panelManual.classList.add('oculto');

            actualizarModoPlanificar();
        });
    }

    if (tabManual && panelManual) {
        tabManual.addEventListener('click', () => {
            modoProbadorActivo = 'manual';
            tabManual.classList.add('active');
            if (tabAhora) tabAhora.classList.remove('active');
            if (tabPlan) tabPlan.classList.remove('active');

            panelManual.classList.remove('oculto');
            if (panelAuto) panelAuto.classList.add('oculto');
            if (panelPlan) panelPlan.classList.add('oculto');

            poblarSelectoresManuales();
            actualizarArmadoManual();
        });
    }

    // Eventos de Sección 2 (Planificar)
    if (planComp) planComp.addEventListener('change', () => { lotePlanificadoActual = 0; indicePlanificadoActual = 0; actualizarModoPlanificar(); });
    if (planHora) {
        planHora.addEventListener('change', () => {
            if (planPreset) {
                const optMatch = Array.from(planPreset.options).find(o => o.value === planHora.value);
                if (optMatch) planPreset.value = optMatch.value;
            }
            actualizarModoPlanificar();
        });
    }
    if (planPreset) {
        planPreset.addEventListener('change', () => {
            if (planHora) {
                planHora.value = planPreset.value;
                actualizarModoPlanificar();
            }
        });
    }
    if (btnNextPlan) {
        btnNextPlan.addEventListener('click', () => {
            if (combinacionesPlanificadas.length <= 1) return;
            if (indicePlanificadoActual < combinacionesPlanificadas.length - 1) {
                indicePlanificadoActual++;
            } else {
                lotePlanificadoActual++;
                indicePlanificadoActual = 0;
            }
            actualizarModoPlanificar();
        });
    }
    if (btnRegenPlan) {
        btnRegenPlan.addEventListener('click', () => {
            lotePlanificadoActual++;
            indicePlanificadoActual = 0;
            actualizarModoPlanificar();
            mostrarNotificacionProbador('✨ Nuevos outfits generados para esa hora.');
        });
    }
    if (btnLikePlan) {
        btnLikePlan.addEventListener('click', () => {
            const c = combinacionesPlanificadas[indicePlanificadoActual];
            if (!c) return;
            const favs = obtenerFavoritosStorage();
            const nuevoFav = {
                id: 'fav-plan-' + Date.now(),
                firma: generarFirmaOutfit(c),
                titulo: c.titulo,
                detalleCompleto: formatearDetalleOutfitCompleto(c),
                superior: c.superior || '',
                inferior: c.inferior || '',
                calzado: c.calzado || '',
                abrigo: c.abrigo || '',
                accesorio: c.accesorio || '',
                compromiso: c.evento + ' (' + (c.horaProgramada || 'Hora programada') + ')',
                fecha: new Date().toISOString()
            };
            favs.unshift(nuevoFav);
            guardarFavoritosStorage(favs);
            renderizarListaFavoritos();
            mostrarNotificacionProbador('💖 ¡Outfit programado guardado en favoritos!');
        });
    }

    // Eventos de Sección 3 (Manual)
    const poblarSelectoresManuales = () => {
        const prendas = obtenerPrendasGuardadas();
        const genero = detectarGeneroUsuario();

        const llenarSelect = (selectEl, categoria, permitirVacio = false, etiquetaVacio = 'Ninguno') => {
            if (!selectEl) return;
            const valorActual = selectEl.value;
            selectEl.innerHTML = '';
            if (permitirVacio) {
                const optNone = document.createElement('option');
                optNone.value = '';
                optNone.textContent = `✨ (${etiquetaVacio})`;
                optNone.dataset.precio = '0';
                selectEl.appendChild(optNone);
            }

            const filtradas = prendas.filter(p => {
                if (p.categoria !== categoria) return false;
                const genPrenda = (p.genero || 'mujer').toLowerCase();
                return genPrenda === 'unisex' || genPrenda === genero;
            });

            if (filtradas.length === 0 && !permitirVacio) {
                const optEmpty = document.createElement('option');
                optEmpty.value = '';
                optEmpty.textContent = `(Sin prendas de ${categoria} en tu clóset)`;
                optEmpty.dataset.precio = '0';
                selectEl.appendChild(optEmpty);
                return;
            }

            filtradas.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.nombre;
                const precio = calcularPrecioPrendaIndividual(p.nombre, categoria);
                opt.textContent = `${p.nombre} — $${precio.toFixed(2)} MXN`;
                opt.dataset.precio = precio;
                selectEl.appendChild(opt);
            });

            if (valorActual && Array.from(selectEl.options).some(o => o.value === valorActual)) {
                selectEl.value = valorActual;
            }
        };

        llenarSelect(selSuperior, 'Superior', false);
        llenarSelect(selInferior, 'Inferior', false);
        llenarSelect(selCalzado, 'Calzado', false);
        llenarSelect(selAbrigo, 'Abrigo', true, 'Sin abrigo');
        llenarSelect(selAccesorio, 'Accesorio', true, 'Sin accesorios');
    };

    const actualizarArmadoManual = () => {
        const supNombre = selSuperior ? selSuperior.value : '';
        const infNombre = selInferior ? selInferior.value : '';
        const calzNombre = selCalzado ? selCalzado.value : '';
        const abrNombre = selAbrigo ? selAbrigo.value : '';
        const accNombre = selAccesorio ? selAccesorio.value : '';

        const esVestido = supNombre.toLowerCase().includes('vestido');
        if (filaInferior) {
            filaInferior.style.display = esVestido ? 'none' : 'block';
        }

        const pSup = supNombre ? calcularPrecioPrendaIndividual(supNombre, 'Superior') : 0;
        const pInf = (!esVestido && infNombre) ? calcularPrecioPrendaIndividual(infNombre, 'Inferior') : 0;
        const pCalz = calzNombre ? calcularPrecioPrendaIndividual(calzNombre, 'Calzado') : 0;
        const pAbr = abrNombre ? calcularPrecioPrendaIndividual(abrNombre, 'Abrigo') : 0;
        const pAcc = accNombre ? calcularPrecioPrendaIndividual(accNombre, 'Accesorio') : 0;

        const lblPSup = document.getElementById('manualPrecioSuperior');
        const lblPInf = document.getElementById('manualPrecioInferior');
        const lblPCalz = document.getElementById('manualPrecioCalzado');
        const lblPAbr = document.getElementById('manualPrecioAbrigo');
        const lblPAcc = document.getElementById('manualPrecioAccesorio');

        if (lblPSup) lblPSup.textContent = `$${pSup.toFixed(2)}`;
        if (lblPInf) lblPInf.textContent = esVestido ? 'N/A' : `$${pInf.toFixed(2)}`;
        if (lblPCalz) lblPCalz.textContent = `$${pCalz.toFixed(2)}`;
        if (lblPAbr) lblPAbr.textContent = `$${pAbr.toFixed(2)}`;
        if (lblPAcc) lblPAcc.textContent = `$${pAcc.toFixed(2)}`;

        const totalManual = pSup + pInf + pCalz + pAbr + pAcc;

        const lblTotal = document.getElementById('lblPrecioTotalOutfit');
        if (lblTotal) lblTotal.textContent = `$${totalManual.toFixed(2)} MXN`;
        const lblDesglose = document.getElementById('lblDesglosePrendasCosto');
        if (lblDesglose) {
            const num = [supNombre, (!esVestido && infNombre), calzNombre, abrNombre, accNombre].filter(Boolean).length;
            lblDesglose.textContent = `Armado manual con ${num} prendas escogidas por ti`;
        }

        const selectCompromiso = document.getElementById('selectCompromiso');
        const compromiso = selectCompromiso ? selectCompromiso.value : 'oficina';
        const genero = detectarGeneroUsuario();
        const tempActual = parseInt(document.getElementById('climaDashTemp')?.textContent) || 18;
        const condicionTexto = document.getElementById('climaDashCondicion')?.textContent || 'Despejado';
        const esLluvia = condicionTexto.toLowerCase().includes('lluvia') || condicionTexto.toLowerCase().includes('chubasco');

        const comboManual = {
            titulo: '🎨 Mi Outfit Personalizado',
            evento: compromiso,
            superior: supNombre,
            inferior: esVestido ? '' : infNombre,
            calzado: calzNombre,
            abrigo: abrNombre,
            accesorio: accNombre,
            clima: `${tempActual}°C`
        };

        actualizarSiluetaVisual(compromiso, comboManual, genero, tempActual, esLluvia);

        const pinSup = document.getElementById('pinTextSuperior');
        const pinInf = document.getElementById('pinTextInferior');
        const pinCalz = document.getElementById('pinTextCalzado');
        const pinAbr = document.getElementById('pinTextAbrigo') || document.getElementById('pinTextExtra');
        const pinAcc = document.getElementById('pinTextAccesorio');

        if (pinSup) {
            if (supNombre) { pinSup.parentElement.classList.remove('oculto'); pinSup.textContent = supNombre; }
            else { pinSup.parentElement.classList.add('oculto'); }
        }
        if (pinInf) {
            if (!esVestido && infNombre) { pinInf.parentElement.classList.remove('oculto'); pinInf.textContent = infNombre; }
            else { pinInf.parentElement.classList.add('oculto'); }
        }
        if (pinCalz) {
            if (calzNombre) { pinCalz.parentElement.classList.remove('oculto'); pinCalz.textContent = calzNombre; }
            else { pinCalz.parentElement.classList.add('oculto'); }
        }
        if (pinAbr) {
            if (abrNombre) { pinAbr.parentElement.classList.remove('oculto'); pinAbr.textContent = abrNombre; }
            else { pinAbr.parentElement.classList.add('oculto'); }
        }
        if (pinAcc) {
            if (accNombre) { pinAcc.parentElement.classList.remove('oculto'); pinAcc.textContent = accNombre; }
            else { pinAcc.parentElement.classList.add('oculto'); }
        }
    };

    [selSuperior, selInferior, selCalzado, selAbrigo, selAccesorio].forEach(sel => {
        if (sel) sel.addEventListener('change', actualizarArmadoManual);
    });

    if (btnGuardarManual) {
        btnGuardarManual.addEventListener('click', () => {
            const supNombre = selSuperior ? selSuperior.value : '';
            const infNombre = selInferior ? selInferior.value : '';
            const calzNombre = selCalzado ? selCalzado.value : '';
            const abrNombre = selAbrigo ? selAbrigo.value : '';
            const accNombre = selAccesorio ? selAccesorio.value : '';

            if (!supNombre && !infNombre) {
                mostrarNotificacionProbador('⚠️ Selecciona al menos una prenda para guardar tu outfit.');
                return;
            }

            const favs = obtenerFavoritosStorage();
            const esVestido = supNombre.toLowerCase().includes('vestido');
            const comboManual = {
                titulo: `🎨 Outfit Creado por Mí (${new Date().toLocaleDateString()})`,
                superior: supNombre,
                inferior: esVestido ? '' : infNombre,
                calzado: calzNombre,
                abrigo: abrNombre,
                accesorio: accNombre
            };

            const detalle = formatearDetalleOutfitCompleto(comboManual);
            const nuevoFav = {
                id: 'fav-manual-' + Date.now(),
                firma: generarFirmaOutfit(comboManual),
                titulo: comboManual.titulo,
                detalleCompleto: detalle,
                superior: comboManual.superior,
                inferior: comboManual.inferior,
                calzado: comboManual.calzado,
                abrigo: comboManual.abrigo,
                accesorio: comboManual.accesorio,
                compromiso: 'Armado Manual',
                fecha: new Date().toISOString()
            };

            favs.unshift(nuevoFav);
            guardarFavoritosStorage(favs);
            renderizarListaFavoritos();
            mostrarNotificacionProbador('💖 ¡Tu outfit personalizado se guardó con éxito en Favoritos!');
        });
    }

    window.addEventListener('smartwardrobe_actualizacion_total', () => {
        poblarSelectoresManuales();
    });
}

/**
 * Escapa caracteres HTML para prevenir inyección XSS en manipulación del DOM
 */
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g,
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
