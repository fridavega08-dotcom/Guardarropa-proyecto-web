/**
 * SmartWardrobe AI - Módulo de Validaciones Dinámicas en Tiempo Real (Unidad 3)
 * Manipulación del DOM y control de eventos (input, keyup, change, blur, submit, click)
 */

document.addEventListener('DOMContentLoaded', () => {
    // Inicializar formulario de registro si existe en la página actual
    const registroForm = document.getElementById('registroForm');
    if (registroForm) {
        inicializarValidacionesRegistro(registroForm);
    }

    // Inicializar formulario de login si existe en la página actual
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        inicializarValidacionesLogin(loginForm);
    }

    // Inicializar formulario de recuperación de contraseña si existe
    const recuperarForm = document.getElementById('recuperarForm');
    if (recuperarForm) {
        inicializarValidacionesRecuperar(recuperarForm);
    }

    // Inicializar botones para mostrar/ocultar contraseña
    inicializarTogglePassword();
});

/* ==========================================================================
   UTILIDADES PARA MANIPULACIÓN DEL DOM (ERRORES Y ÉXITO VISUAL)
   ========================================================================== */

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

/**
 * Muestra el error visual en el DOM: pinta borde rojo y crea/actualiza mensaje.
 * @param {HTMLElement} input - Campo de entrada a marcar.
 * @param {string} mensaje - Texto explicativo del error.
 */
function mostrarError(input, mensaje) {
    if (!input) return;
    input.classList.add('invalido');
    input.classList.remove('valido');

    let contenedor = input.closest('.form-group');
    if (!contenedor) contenedor = input.parentElement;

    let errorMsg = contenedor.querySelector('.error-msg');
    if (!errorMsg) {
        errorMsg = document.createElement('span');
        errorMsg.className = 'error-msg';
        contenedor.appendChild(errorMsg);
    }
    errorMsg.innerHTML = `⚠️ ${mensaje}`;
    errorMsg.style.display = 'flex';
}

/**
 * Limpia el error y marca el campo como válido: borde verde y oculta mensaje.
 * @param {HTMLElement} input - Campo de entrada validado.
 */
function mostrarExito(input) {
    if (!input) return;
    input.classList.remove('invalido');
    input.classList.add('valido');

    let contenedor = input.closest('.form-group');
    if (!contenedor) contenedor = input.parentElement;

    let errorMsg = contenedor.querySelector('.error-msg');
    if (errorMsg) {
        errorMsg.style.display = 'none';
    }
}

/* ==========================================================================
   GESTIÓN MULTI-USUARIO (SOPORTE SIMULTÁNEO PARA CUENTAS DE HOMBRE Y MUJER)
   ========================================================================== */

/**
 * Obtiene el mapa de usuarios registrados en el sistema { [email]: usuario }
 */
// Definición estricta y protegida de catálogos base por género
const PRENDAS_FEMENINAS_FRIDA_DEF = [
    // Superiores
    { id: 101, nombre: "Top con tirantes lunares", categoria: "Superior" },
    { id: 102, nombre: "Blusa de manga larga naranja", categoria: "Superior" },
    { id: 103, nombre: "Blusa de seda marfil", categoria: "Superior" },
    { id: 104, nombre: "Blusa de seda rosa", categoria: "Superior" },
    { id: 105, nombre: "Blusa manga corta negra", categoria: "Superior" },
    { id: 106, nombre: "Camisa blanca formal", categoria: "Superior" },
    { id: 107, nombre: "Top deportivo rosa", categoria: "Superior" },
    { id: 108, nombre: "Top deportivo transpirable dry-fit", categoria: "Superior" },
    { id: 109, nombre: "Sudadera crewneck felpa", categoria: "Superior" },
    { id: 110, nombre: "Vestido casual camisero", categoria: "Superior" },
    { id: 111, nombre: "Vestido corto linea a rose gold", categoria: "Superior" },
    { id: 112, nombre: "Vestido corto satinado negro", categoria: "Superior" },

    // Inferiores
    { id: 113, nombre: "Minifalda tableada negra", categoria: "Inferior" },
    { id: 114, nombre: "Pantalón de vestir negro", categoria: "Inferior" },
    { id: 115, nombre: "Pantalón de vestir gris oxford", categoria: "Inferior" },
    { id: 116, nombre: "Jeans azul clásico corte recto", categoria: "Inferior" },
    { id: 117, nombre: "Falda midi tableada", categoria: "Inferior" },
    { id: 118, nombre: "Licra deportiva de compresión", categoria: "Inferior" },
    { id: 119, nombre: "Short deportivo rojo", categoria: "Inferior" },
    { id: 120, nombre: "Pants cómodos de descanso", categoria: "Inferior" },
    { id: 121, nombre: "Pants joggers de algodón gris", categoria: "Inferior" },

    // Calzado
    { id: 122, nombre: "Zapatos de tacón stiletto negros", categoria: "Calzado" },
    { id: 123, nombre: "Tacones stiletto de animal print", categoria: "Calzado" },
    { id: 124, nombre: "Tenis casuales retro blancos", categoria: "Calzado" },
    { id: 125, nombre: "Tenis deportivos running amortiguados", categoria: "Calzado" },
    { id: 126, nombre: "Pantuflas de descanso acolchadas", categoria: "Calzado" },

    // Abrigos
    { id: 127, nombre: "Chaleco blazer rosa", categoria: "Abrigo" },
    { id: 128, nombre: "Chamarra de mezclilla oversize", categoria: "Abrigo" },
    { id: 129, nombre: "Chamarra crop de mezclilla", categoria: "Abrigo" },
    { id: 130, nombre: "Gabardina ejecutiva impermeable", categoria: "Abrigo" },
    { id: 131, nombre: "Chamarra rompevientos deportiva", categoria: "Abrigo" },
    { id: 132, nombre: "Bata afelpada de descanso", categoria: "Abrigo" },

    // Accesorios
    { id: 133, nombre: "Bolsa de mano café claro", categoria: "Accesorio" },
    { id: 134, nombre: "Barrel bag café obscuro", categoria: "Accesorio" },
    { id: 135, nombre: "Collar dorado elegante y aretes", categoria: "Accesorio" },
    { id: 136, nombre: "Lentes de sol marco dorado", categoria: "Accesorio" },
    { id: 137, nombre: "Gorra deportiva transpirable", categoria: "Accesorio" },
    { id: 138, nombre: "Antifaz satinado de relajación", categoria: "Accesorio" }
];

const FAVORITOS_FEMENINOS_FRIDA_DEF = [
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

const PRENDAS_MASCULINAS_DEFECTO_DEF = [
    { id: 201, nombre: "Camisa de vestir blanca cuello italiano", categoria: "Superior" },
    { id: 202, nombre: "Playera básica negra cuello redondo", categoria: "Superior" },
    { id: 203, nombre: "Pantalón de vestir corte recto gris oxford", categoria: "Inferior" },
    { id: 204, nombre: "Jeans azul clásico corte recto", categoria: "Inferior" },
    { id: 205, nombre: "Saco blazer sastre azul marino", categoria: "Abrigo" },
    { id: 206, nombre: "Zapatos formales Oxford de piel café", categoria: "Calzado" },
    { id: 207, nombre: "Pants cómodos de descanso gris jaspe", categoria: "Inferior" },
    { id: 208, nombre: "Pantuflas de descanso acolchadas", categoria: "Calzado" },
    { id: 209, nombre: "Bata afelpada de descanso", categoria: "Abrigo" },
    { id: 210, nombre: "Reloj formal metálico", categoria: "Accesorio" }
];

const FAVORITOS_MASCULINOS_DEFECTO_DEF = [
    {
        titulo: "Look Ejecutivo Formal con Saco Sastre & Oxford",
        detalle: "Saco blazer sastre azul marino + Pantalón de vestir corte recto gris oxford",
        detalleCompleto: "Camisa de vestir blanca cuello italiano + Pantalón de vestir corte recto gris oxford + Zapatos formales Oxford de piel café + Saco blazer sastre azul marino + Reloj formal metálico",
        compromiso: "oficina",
        firma: "camisadevestirblancacuelloitaliano|pantalondevestircorterectogrisoxford|zapatosformalesoxforddepielcafe|sacoblazersastreazulmarino|relojformalmetalico"
    }
];

function obtenerUsuariosRegistrados() {
    try {
        const raw = localStorage.getItem('smartwardrobe_usuarios');
        let usuarios = raw ? JSON.parse(raw) : {};

        // Migración retrocompatible: si existe un usuario previo en claves planas
        const emailLegacy = localStorage.getItem('smartwardrobe_email');
        const passLegacy = localStorage.getItem('smartwardrobe_password');
        const nombreLegacy = localStorage.getItem('smartwardrobe_nombre');
        const generoLegacy = localStorage.getItem('smartwardrobe_genero');

        if (emailLegacy && passLegacy && !usuarios[emailLegacy.toLowerCase()]) {
            usuarios[emailLegacy.toLowerCase()] = {
                nombre: nombreLegacy || 'Usuario',
                email: emailLegacy,
                password: passLegacy,
                genero: generoLegacy || 'mujer',
                prendas: JSON.parse(localStorage.getItem('smartwardrobe_prendas') || '[]'),
                favoritos: JSON.parse(localStorage.getItem('smartwardrobe_favoritos') || '[]'),
                fotoBase: localStorage.getItem('smartwardrobe_foto_perfil_base') || null
            };
        }

        // Cuenta principal de Frida Vega (100% protegida con prendas femeninas exclusivas)
        const emailFrida = 'fridavega08@gmail.com';
        if (usuarios[emailFrida]) {
            // Solo filtrar prendas masculinas si por error previo se hubieran mezclado
            if (Array.isArray(usuarios[emailFrida].prendas) && usuarios[emailFrida].prendas.length > 0) {
                usuarios[emailFrida].prendas = usuarios[emailFrida].prendas.filter(p => {
                    const n = (p.nombre || '').toLowerCase();
                    return !n.includes('oxford') && !n.includes('cuello italiano') && !n.includes('saco blazer sastre');
                });
                const tieneChamarra = usuarios[emailFrida].prendas.some(p => (p.nombre || '').toLowerCase().includes('chamarra de mezclilla'));
                if (!tieneChamarra) {
                    usuarios[emailFrida].prendas.push({ id: 111, nombre: "Chamarra de mezclilla oversize", categoria: "Abrigo" });
                }
            } else {
                usuarios[emailFrida].prendas = [...PRENDAS_FEMENINAS_FRIDA_DEF];
            }
            if (!Array.isArray(usuarios[emailFrida].favoritos) || usuarios[emailFrida].favoritos.length === 0) {
                usuarios[emailFrida].favoritos = [...FAVORITOS_FEMENINOS_FRIDA_DEF];
            }
            usuarios[emailFrida].nombre = 'Frida Vega';
            usuarios[emailFrida].genero = 'mujer';
        } else {
            usuarios[emailFrida] = {
                nombre: 'Frida Vega',
                email: emailFrida,
                password: 'Password123',
                genero: 'mujer',
                prendas: [...PRENDAS_FEMENINAS_FRIDA_DEF],
                favoritos: [...FAVORITOS_FEMENINOS_FRIDA_DEF],
                fotoBase: null
            };
        }

        // Aliases garantizados para la cuenta de Frida
        usuarios['frida.vega@itq.edu.mx'] = usuarios[emailFrida];
        usuarios['frida@ejemplo.com'] = usuarios[emailFrida];

        // Cuenta base masculina garantizada
        const emailHombreDef = 'usuario_hombre@smartwardrobe.com';
        if (!usuarios[emailHombreDef]) {
            usuarios[emailHombreDef] = {
                nombre: 'Usuario Masculino',
                email: emailHombreDef,
                password: 'Password123',
                genero: 'hombre',
                prendas: PRENDAS_MASCULINAS_DEFECTO_DEF,
                favoritos: FAVORITOS_MASCULINOS_DEFECTO_DEF,
                fotoBase: null
            };
        }

        // Sanitización rigurosa de cuentas masculinas (sin inyectar ropa ficticia a usuarios reales)
        Object.keys(usuarios).forEach(k => {
            const u = usuarios[k];
            if (u.genero === 'hombre') {
                if (u.prendas && Array.isArray(u.prendas)) {
                    u.prendas = u.prendas.filter(p => {
                        const n = (p.nombre || '').toLowerCase();
                        return !n.includes('falda') && !n.includes('vestido') && !n.includes('top con tirantes') && !n.includes('stiletto');
                    });
                } else {
                    u.prendas = (k === emailHombreDef) ? [...PRENDAS_MASCULINAS_DEFECTO_DEF] : [];
                }
                if (!Array.isArray(u.favoritos)) {
                    u.favoritos = (k === emailHombreDef) ? [...FAVORITOS_MASCULINOS_DEFECTO_DEF] : [];
                } else {
                    u.favoritos = u.favoritos.filter(f => !(f.titulo || '').toLowerCase().includes('lunares'));
                }
            }
        });

        localStorage.setItem('smartwardrobe_usuarios', JSON.stringify(usuarios));
        return usuarios;
    } catch (e) {
        return {};
    }
}

/**
 * Guarda un usuario en el almacén multi-usuario y activa su sesión
 */
function guardarUsuarioYActivarSesion(usuario) {
    const usuarios = obtenerUsuariosRegistrados();
    const emailKey = usuario.email.toLowerCase();

    if (usuarios[emailKey]) {
        usuario.prendas = (usuario.prendas && Array.isArray(usuario.prendas)) ? usuario.prendas : (usuarios[emailKey].prendas || []);
        usuario.favoritos = (usuario.favoritos && Array.isArray(usuario.favoritos)) ? usuario.favoritos : (usuarios[emailKey].favoritos || []);
        usuario.fotoBase = usuario.fotoBase || usuarios[emailKey].fotoBase || null;
    } else {
        usuario.prendas = (usuario.prendas && Array.isArray(usuario.prendas)) ? usuario.prendas : [];
        usuario.favoritos = (usuario.favoritos && Array.isArray(usuario.favoritos)) ? usuario.favoritos : [];
        usuario.fotoBase = usuario.fotoBase || null;
    }

    usuarios[emailKey] = usuario;
    localStorage.setItem('smartwardrobe_usuarios', JSON.stringify(usuarios));
    activarSesionUsuario(usuario);
}

/**
 * Carga en localStorage los datos exclusivos del usuario activo
 */
function activarSesionUsuario(usuario) {
    const emailNorm = (usuario.email || '').toLowerCase().trim();
    localStorage.setItem('smartwardrobe_usuario_activo', emailNorm);
    localStorage.setItem('smartwardrobe_nombre', usuario.nombre || 'Usuario');
    localStorage.setItem('smartwardrobe_email', usuario.email || '');
    if (usuario.password) localStorage.setItem('smartwardrobe_password', usuario.password);
    localStorage.setItem('smartwardrobe_genero', usuario.genero || 'mujer');
    localStorage.setItem('smartwardrobe_rol', usuario.rol || 'cliente');
    if (usuario.id) localStorage.setItem('smartwardrobe_usuario_id', String(usuario.id));
    localStorage.setItem('smartwardrobe_registrado', 'true');

    const clavePrendasUsuario = `smartwardrobe_prendas_usr_${emailNorm}`;
    const claveFavsUsuario = `smartwardrobe_favoritos_usr_${emailNorm}`;
    const clavePrendas = (usuario.genero === 'hombre') ? 'smartwardrobe_prendas_hombre' : 'smartwardrobe_prendas_mujer';
    const claveFavs = (usuario.genero === 'hombre') ? 'smartwardrobe_favoritos_hombre' : 'smartwardrobe_favoritos_mujer';

    // Cargar ÚNICAMENTE las prendas y favoritos reales del usuario (sin mezclar con cuentas anteriores)
    const prendas = Array.isArray(usuario.prendas) ? usuario.prendas : [];
    const favoritos = Array.isArray(usuario.favoritos) ? usuario.favoritos : [];

    localStorage.setItem(clavePrendasUsuario, JSON.stringify(prendas));
    localStorage.setItem(clavePrendas, JSON.stringify(prendas));
    localStorage.setItem('smartwardrobe_prendas', JSON.stringify(prendas));

    localStorage.setItem(claveFavsUsuario, JSON.stringify(favoritos));
    localStorage.setItem(claveFavs, JSON.stringify(favoritos));
    localStorage.setItem('smartwardrobe_favoritos', JSON.stringify(favoritos));

    if (usuario.fotoBase) {
        localStorage.setItem('smartwardrobe_foto_perfil_base', usuario.fotoBase);
    } else {
        localStorage.removeItem('smartwardrobe_foto_perfil_base');
    }
}

/* ==========================================================================
   VALIDACIONES DEL FORMULARIO DE REGISTRO
   ========================================================================== */
function inicializarValidacionesRegistro(form) {
    const inputNombre = document.getElementById('nombre');
    const inputEmail = document.getElementById('email');
    const inputPassword = document.getElementById('password');
    const inputConfirmPass = document.getElementById('confirm_password');
    const inputTelefono = document.getElementById('telefono');
    const inputNacimiento = document.getElementById('Nacimiento');
    const checkTerminos = document.getElementById('terminos');

    // 1. Validación de Nombre Completo
    if (inputNombre) {
        const validarNombre = () => {
            const val = inputNombre.value.trim();
            if (!val) {
                mostrarError(inputNombre, "El nombre completo es obligatorio.");
                return false;
            } else if (val.length < 3) {
                mostrarError(inputNombre, "El nombre debe tener al menos 3 caracteres.");
                return false;
            } else {
                mostrarExito(inputNombre);
                return true;
            }
        };

        inputNombre.addEventListener('input', validarNombre);
        inputNombre.addEventListener('blur', validarNombre);
    }

    // 2. Validación de Correo Electrónico en Tiempo Real
    if (inputEmail) {
        const validarEmail = () => {
            const val = inputEmail.value.trim();
            const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]{3,}\.(com|org|net|edu|gob|mil|info|biz|io|mx)$/i;

            if (!val) {
                mostrarError(inputEmail, "El correo electrónico es obligatorio.");
                return false;
            }

            // Validar que no contenga espacios ni puntos dobles
            if (val.includes(" ") || val.includes("..")) {
                mostrarError(inputEmail, "El correo no puede contener espacios ni puntos consecutivos.");
                return false;
            }

            // Detección de dominio incompleto durante la escritura (keyup/input)
            const partes = val.split('@');
            if (partes.length === 2) {
                const subPartes = partes[1].split('.');
                const extension = subPartes[subPartes.length - 1].toLowerCase();
                if (extension === 'co' || extension === 'cm') {
                    mostrarError(inputEmail, "Dominio incompleto: escribe el dominio completo (ej. .com o .co.mx).");
                    return false;
                }
            }

            if (!regex.test(val)) {
                mostrarError(inputEmail, "Formato inválido. Ejemplo: usuario@dominio.com");
                return false;
            }

            mostrarExito(inputEmail);
            return true;
        };

        inputEmail.addEventListener('input', validarEmail);
        inputEmail.addEventListener('keyup', validarEmail);
        inputEmail.addEventListener('blur', validarEmail);
    }

    // 3. Validación de Contraseña con Directivas de Seguridad
    if (inputPassword) {
        const validarPassword = () => {
            const val = inputPassword.value;
            // Directivas: mínimo 8 caracteres, al menos 1 letra y 1 número
            const tieneLetra = /[a-zA-Z]/.test(val);
            const tieneNumero = /[0-9]/.test(val);

            if (!val) {
                mostrarError(inputPassword, "La contraseña es obligatoria.");
                return false;
            } else if (val.length < 8) {
                mostrarError(inputPassword, `Faltan caracteres: ${val.length}/8 mínimo requeridos.`);
                return false;
            } else if (!tieneLetra || !tieneNumero) {
                mostrarError(inputPassword, "Directiva de seguridad: debe combinar letras y números.");
                return false;
            } else {
                mostrarExito(inputPassword);
                // Si ya escribió en confirmar contraseña, revalidarlo
                if (inputConfirmPass && inputConfirmPass.value) {
                    validarConfirmacion();
                }
                return true;
            }
        };

        inputPassword.addEventListener('input', validarPassword);
        inputPassword.addEventListener('keyup', validarPassword);
        inputPassword.addEventListener('blur', validarPassword);
    }

    // 4. Validación de Confirmación de Contraseña
    const validarConfirmacion = () => {
        if (!inputConfirmPass || !inputPassword) return false;
        const pass = inputPassword.value;
        const confirmVal = inputConfirmPass.value;

        if (!confirmVal) {
            mostrarError(inputConfirmPass, "Debes confirmar tu contraseña.");
            return false;
        } else if (confirmVal !== pass) {
            mostrarError(inputConfirmPass, "Las contraseñas no coinciden.");
            return false;
        } else {
            mostrarExito(inputConfirmPass);
            return true;
        }
    };

    if (inputConfirmPass) {
        inputConfirmPass.addEventListener('input', validarConfirmacion);
        inputConfirmPass.addEventListener('keyup', validarConfirmacion);
        inputConfirmPass.addEventListener('blur', validarConfirmacion);
    }

    // 5. Validación de Teléfono (10 dígitos exactos)
    if (inputTelefono) {
        const validarTelefono = () => {
            const val = inputTelefono.value.trim();
            const regexTel = /^\d{10}$/;

            if (!val) {
                mostrarError(inputTelefono, "El número telefónico es obligatorio.");
                return false;
            } else if (!regexTel.test(val)) {
                mostrarError(inputTelefono, `Ingresa exactamente 10 dígitos numéricos (${val.length}/10).`);
                return false;
            } else {
                mostrarExito(inputTelefono);
                return true;
            }
        };

        inputTelefono.addEventListener('input', validarTelefono);
        inputTelefono.addEventListener('keyup', validarTelefono);
        inputTelefono.addEventListener('blur', validarTelefono);
    }

    // 6. Validación de Fecha de Nacimiento (Mayor de 18 años)
    if (inputNacimiento) {
        const validarNacimiento = () => {
            const val = inputNacimiento.value;
            if (!val) {
                mostrarError(inputNacimiento, "La fecha de nacimiento es obligatoria.");
                return false;
            }

            const fechaNac = new Date(val);
            const hoy = new Date();
            let edad = hoy.getFullYear() - fechaNac.getFullYear();
            const m = hoy.getMonth() - fechaNac.getMonth();
            if (m < 0 || (m === 0 && hoy.getDate() < fechaNac.getDate())) {
                edad--;
            }

            if (isNaN(edad) || edad < 18) {
                mostrarError(inputNacimiento, "Debes ser mayor de edad (+18 años) para registrarte.");
                return false;
            } else if (edad > 110) {
                mostrarError(inputNacimiento, "Por favor ingresa un año de nacimiento válido.");
                return false;
            } else {
                mostrarExito(inputNacimiento);
                return true;
            }
        };

        inputNacimiento.addEventListener('change', validarNacimiento);
        inputNacimiento.addEventListener('blur', validarNacimiento);
    }

    // 7. Validación de Casilla de Términos y Condiciones
    if (checkTerminos) {
        const validarTerminos = () => {
            let contenedor = checkTerminos.closest('.form-group');
            let termError = contenedor.querySelector('.error-msg');
            if (!termError) {
                termError = document.createElement('span');
                termError.className = 'error-msg';
                contenedor.appendChild(termError);
            }

            if (!checkTerminos.checked) {
                termError.innerHTML = "⚠️ Debes aceptar los términos y condiciones obligatoriamente.";
                termError.style.display = 'flex';
                return false;
            } else {
                termError.style.display = 'none';
                return true;
            }
        };

        checkTerminos.addEventListener('change', validarTerminos);
    }

    // 8. Evento Submit del Formulario de Registro
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        // Ejecutar todas las validaciones
        const esNombreOk = inputNombre ? inputNombre.dispatchEvent(new Event('input')) : true;
        const esEmailOk = inputEmail ? inputEmail.dispatchEvent(new Event('input')) : true;
        const esPassOk = inputPassword ? inputPassword.dispatchEvent(new Event('input')) : true;
        const esConfirmOk = inputConfirmPass ? inputConfirmPass.dispatchEvent(new Event('input')) : true;
        const esTelOk = inputTelefono ? inputTelefono.dispatchEvent(new Event('input')) : true;
        const esNacOk = inputNacimiento ? inputNacimiento.dispatchEvent(new Event('change')) : true;
        const esTerminosOk = checkTerminos ? checkTerminos.checked : true;

        if (!checkTerminos.checked) {
            checkTerminos.dispatchEvent(new Event('change'));
        }

        // Verificar si existen elementos con clase 'invalido'
        const hayErrores = form.querySelectorAll('.invalido').length > 0 || !checkTerminos.checked;

        if (hayErrores) {
            alert("Por favor corrige los campos marcados en rojo antes de continuar.");
            return;
        }

        // Guardar usuario en localStorage
        const selectGenero = document.getElementById('genero');
        const generoElegido = selectGenero ? selectGenero.value : 'auto';

        let generoFinal = generoElegido;
        if (generoElegido === 'auto') {
            const primerNombre = inputNombre.value.trim().split(' ')[0].toLowerCase()
                .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

            const nombresFemeninos = [
                'frida', 'ana', 'maria', 'sofia', 'citlali', 'valeria', 'daniela', 'paola',
                'camila', 'andrea', 'fernanda', 'mariana', 'lucia', 'carla', 'diana', 'laura',
                'patricia', 'elena', 'monica', 'gabriela', 'alejandra', 'citlally', 'citlalli',
                'xochitl', 'itzel', 'guadalupe', 'carmen', 'rosa', 'isabel', 'natalia', 'ximena',
                'claudia', 'beatriz', 'vanessa', 'lorena', 'alicia', 'rocio', 'adriana'
            ];
            const nombresMasculinos = [
                'juan', 'carlos', 'pedro', 'luis', 'jose', 'jorge', 'miguel', 'david',
                'alejandro', 'fernando', 'manuel', 'roberto', 'ricardo', 'daniel', 'eduardo',
                'diego', 'javier', 'mario', 'angel', 'hector', 'sergio', 'raul', 'antonio',
                'rodrigo', 'alberto', 'arturo', 'victor', 'hugo', 'pablo', 'enrique', 'emilio'
            ];

            if (nombresFemeninos.includes(primerNombre)) {
                generoFinal = 'mujer';
            } else if (nombresMasculinos.includes(primerNombre)) {
                generoFinal = 'hombre';
            } else if (primerNombre.endsWith('a') && primerNombre !== 'luca') {
                generoFinal = 'mujer';
            } else if (primerNombre.endsWith('o') || primerNombre.endsWith('r') || primerNombre.endsWith('s')) {
                generoFinal = 'hombre';
            } else {
                generoFinal = 'mujer';
            }
        }

        const nuevoUsuario = {
            nombre: inputNombre.value.trim(),
            email: inputEmail.value.trim(),
            password: inputPassword.value,
            genero: generoFinal,
            telefono: inputTelefono ? inputTelefono.value.trim() : '',
            nacimiento: inputNacimiento ? inputNacimiento.value : '',
            prendas: [],
            favoritos: [],
            fotoBase: null
        };

        // Enviar al Backend con Hashing BCRYPT (Unidad 4 - Práctica 2)
        const payloadRegistro = {
            nombre: nuevoUsuario.nombre,
            email: nuevoUsuario.email,
            password: nuevoUsuario.password,
            confirm_password: inputConfirmPass ? inputConfirmPass.value : nuevoUsuario.password,
            genero: nuevoUsuario.genero,
            telefono: nuevoUsuario.telefono,
            nacimiento: nuevoUsuario.nacimiento
        };

        fetch('backend/auth.php?accion=registro', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payloadRegistro)
        })
        .then(res => res.json())
        .then(data => {
            const alertaRegistro = document.getElementById('alertaRegistro');
            if (data.exito) {
                guardarUsuarioYActivarSesion({
                    ...nuevoUsuario,
                    id: data.usuario ? data.usuario.id : Date.now()
                });
                alert(`✨ ¡Registro Exitoso en Servidor y Base de Datos (BCRYPT)! Bienvenido(a) ${nuevoUsuario.nombre}.`);
                window.location.href = 'dashboard.html';
            } else {
                if (alertaRegistro) {
                    alertaRegistro.style.display = 'block';
                    alertaRegistro.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
                    alertaRegistro.style.border = '1px solid #ef4444';
                    alertaRegistro.style.color = '#dc2626';
                    alertaRegistro.innerHTML = `⚠️ <strong>Validación del Servidor:</strong> ${escapeHTML(data.mensaje)}`;
                } else {
                    alert(`Validación del Servidor: ${data.mensaje}`);
                }
            }
        })
        .catch(err => {
            console.warn("Backend no disponible de forma directa, usando almacenamiento local:", err);
            guardarUsuarioYActivarSesion(nuevoUsuario);
            alert(`✨ ¡Registro exitoso! Bienvenido(a) ${nuevoUsuario.nombre}.`);
            window.location.href = 'dashboard.html';
        });
    });
}

/* ==========================================================================
   VALIDACIONES DEL FORMULARIO DE INICIO DE SESIÓN (MULTI-USUARIO)
   ========================================================================== */
function inicializarValidacionesLogin(form) {
    const inputEmail = document.getElementById('email');
    const inputPassword = document.getElementById('password');

    // Prellenar con fridavega08@gmail.com o último usuario si el campo está vacío
    const usuarioActivo = localStorage.getItem('smartwardrobe_usuario_activo') || localStorage.getItem('smartwardrobe_email') || 'fridavega08@gmail.com';
    if (usuarioActivo && inputEmail && !inputEmail.value) {
        inputEmail.value = usuarioActivo;
        mostrarExito(inputEmail);
    }

    // Validación de email al escribir
    if (inputEmail) {
        const validarEmail = () => {
            const val = inputEmail.value.trim();
            const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]{3,}\.[a-zA-Z]{2,4}$/;
            if (!val) {
                mostrarError(inputEmail, "El correo electrónico es obligatorio.");
                return false;
            } else if (!regex.test(val)) {
                mostrarError(inputEmail, "Formato de correo no válido.");
                return false;
            } else {
                mostrarExito(inputEmail);
                return true;
            }
        };

        inputEmail.addEventListener('input', validarEmail);
        inputEmail.addEventListener('blur', validarEmail);
    }

    // Validación de password al escribir
    if (inputPassword) {
        const validarPass = () => {
            const val = inputPassword.value;
            if (!val) {
                mostrarError(inputPassword, "La contraseña es obligatoria.");
                return false;
            } else if (val.length < 8) {
                mostrarError(inputPassword, "Mínimo 8 caracteres requeridos.");
                return false;
            } else {
                mostrarExito(inputPassword);
                return true;
            }
        };

        inputPassword.addEventListener('input', validarPass);
        inputPassword.addEventListener('blur', validarPass);
    }

    // Envío del Login Multi-Usuario con Validación Dual y Sesión en Servidor
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const emailVal = inputEmail ? inputEmail.value.trim() : '';
        const passVal = inputPassword ? inputPassword.value : '';

        // 1. Validación en el Cliente (Frontend)
        let clienteValido = true;
        const regexEmail = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]{3,}\.[a-zA-Z]{2,4}$/;

        if (!emailVal || !regexEmail.test(emailVal)) {
            mostrarError(inputEmail, "Ingresa un formato de correo electrónico válido.");
            clienteValido = false;
        }

        if (!passVal || passVal.length < 8) {
            mostrarError(inputPassword, "La contraseña debe tener mínimo 8 caracteres.");
            clienteValido = false;
        }

        if (!clienteValido) {
            return;
        }

        const emailKey = emailVal.toLowerCase();
        const alertaSesion = document.getElementById('alertaSesion');

        // 2. Validación en el Servidor (Backend con BCRYPT y session_start)
        fetch('backend/auth.php?accion=login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailVal, password: passVal })
        })
        .then(res => res.json())
        .then(data => {
            if (data.exito) {
                mostrarExito(inputEmail);
                mostrarExito(inputPassword);

                // Sincronizar usuario activo en localStorage (sin asignar prendas ajenas ni de Frida a otros usuarios)
                const esCuentaFrida = (emailKey === 'fridavega08@gmail.com');
                const usuarios = obtenerUsuariosRegistrados();
                const existente = usuarios[emailKey];
                let usuarioActivar = {
                    id: data.usuario.id,
                    nombre: data.usuario.nombre,
                    email: data.usuario.email,
                    genero: data.usuario.genero || (existente ? existente.genero : 'mujer'),
                    rol: data.usuario.rol || 'cliente',
                    prendas: esCuentaFrida ? (existente?.prendas || [...PRENDAS_FEMENINAS_FRIDA_DEF]) : [],
                    favoritos: esCuentaFrida ? (existente?.favoritos || [...FAVORITOS_FEMENINOS_FRIDA_DEF]) : (Array.isArray(existente?.favoritos) ? existente.favoritos : []),
                    fotoBase: existente?.fotoBase || null,
                    password: passVal
                };
                usuarios[emailKey] = usuarioActivar;
                localStorage.setItem('smartwardrobe_usuarios', JSON.stringify(usuarios));
                activarSesionUsuario(usuarioActivar);

                alert(`✨ ¡Inicio de sesión exitoso en el Servidor! Bienvenido(a) de nuevo, ${data.usuario.nombre}.`);
                window.location.href = 'dashboard.html';
            } else {
                mostrarError(inputPassword, data.mensaje || "Credenciales incorrectas.");
                if (alertaSesion) {
                    alertaSesion.style.display = 'block';
                    alertaSesion.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
                    alertaSesion.style.border = '1px solid #ef4444';
                    alertaSesion.style.color = '#dc2626';
                    alertaSesion.innerHTML = `⚠️ <strong>Error de Autenticación:</strong> ${escapeHTML(data.mensaje)}`;
                } else {
                    alert(`Error de Autenticación: ${data.mensaje}`);
                }
            }
        })
        .catch(err => {
            console.warn("Backend no disponible de forma directa, recurriendo a verificación local:", err);
            const usuarios = obtenerUsuariosRegistrados();
            const usuarioEncontrado = usuarios[emailKey];

            if (!usuarioEncontrado) {
                mostrarError(inputEmail, "No existe una cuenta registrada con este correo.");
                alert(`No se encontró cuenta con el correo "${emailVal}".`);
                return;
            }

            if (passVal !== usuarioEncontrado.password) {
                mostrarError(inputPassword, "Contraseña incorrecta.");
                alert("La contraseña ingresada no coincide con la cuenta.");
                return;
            }

            activarSesionUsuario(usuarioEncontrado);
            mostrarExito(inputEmail);
            mostrarExito(inputPassword);
            alert(`✨ ¡Inicio de sesión exitoso! Bienvenido(a) de nuevo, ${usuarioEncontrado.nombre}.`);
            window.location.href = 'dashboard.html';
        });
    });
}

/* ==========================================================================
   VALIDACIONES DEL FORMULARIO DE RECUPERACIÓN DE CONTRASEÑA
   ========================================================================== */
function inicializarValidacionesRecuperar(form) {
    const inputEmail = document.getElementById('recuperarEmail');
    const btnVerificar = document.getElementById('btnVerificarCuenta');
    const seccionNueva = document.getElementById('seccionNuevaPassword');
    const msgLocalizada = document.getElementById('msgCuentaLocalizada');
    const inputNuevaPass = document.getElementById('nuevaPassword');
    const inputConfirmPass = document.getElementById('confirmarNuevaPassword');

    const verificarCorreoRegistrado = () => {
        if (!inputEmail) return false;
        const val = inputEmail.value.trim();
        const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]{3,}\.[a-zA-Z]{2,4}$/;

        if (!val) {
            mostrarError(inputEmail, "El correo electrónico es obligatorio.");
            if (seccionNueva) seccionNueva.classList.add('oculto');
            return false;
        } else if (!regex.test(val)) {
            mostrarError(inputEmail, "Formato de correo no válido.");
            if (seccionNueva) seccionNueva.classList.add('oculto');
            return false;
        }

        const usuarios = obtenerUsuariosRegistrados();
        const emailKey = val.toLowerCase();
        const usuarioEncontrado = usuarios[emailKey];

        if (!usuarioEncontrado) {
            mostrarError(inputEmail, "No existe ninguna cuenta registrada con este correo.");
            if (seccionNueva) seccionNueva.classList.add('oculto');
            return false;
        }

        mostrarExito(inputEmail);
        if (seccionNueva) {
            seccionNueva.classList.remove('oculto');
            if (msgLocalizada) {
                msgLocalizada.innerHTML = `✓ Cuenta verificada para <strong>${escapeHTML(usuarioEncontrado.nombre)}</strong> (${usuarioEncontrado.genero === 'hombre' ? 'Hombre' : 'Mujer'}). Ingresa tu nueva contraseña:`;
            }
            if (inputNuevaPass) inputNuevaPass.focus();
        }
        return true;
    };

    if (inputEmail) {
        inputEmail.addEventListener('input', () => {
            // Si el correo cambia, ocultar el paso de contraseña hasta volver a verificar
            if (seccionNueva && !seccionNueva.classList.contains('oculto')) {
                seccionNueva.classList.add('oculto');
            }
        });
        inputEmail.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                verificarCorreoRegistrado();
            }
        });
    }

    if (btnVerificar) {
        btnVerificar.addEventListener('click', (e) => {
            e.preventDefault();
            verificarCorreoRegistrado();
        });
    }

    // Validar nueva contraseña
    if (inputNuevaPass) {
        const validarNuevaPass = () => {
            const val = inputNuevaPass.value;
            const tieneLetra = /[a-zA-Z]/.test(val);
            const tieneNumero = /[0-9]/.test(val);

            if (!val) {
                mostrarError(inputNuevaPass, "La nueva contraseña es obligatoria.");
                return false;
            } else if (val.length < 8) {
                mostrarError(inputNuevaPass, `Mínimo 8 caracteres requeridos (${val.length}/8).`);
                return false;
            } else if (!tieneLetra || !tieneNumero) {
                mostrarError(inputNuevaPass, "Directiva: Debe combinar letras y números.");
                return false;
            } else {
                mostrarExito(inputNuevaPass);
                if (inputConfirmPass && inputConfirmPass.value) {
                    validarConfirmacion();
                }
                return true;
            }
        };

        inputNuevaPass.addEventListener('input', validarNuevaPass);
        inputNuevaPass.addEventListener('keyup', validarNuevaPass);
        inputNuevaPass.addEventListener('blur', validarNuevaPass);
    }

    // Validar confirmación de nueva contraseña
    const validarConfirmacion = () => {
        if (!inputConfirmPass || !inputNuevaPass) return false;
        const pass = inputNuevaPass.value;
        const confirmVal = inputConfirmPass.value;

        if (!confirmVal) {
            mostrarError(inputConfirmPass, "Debes confirmar la nueva contraseña.");
            return false;
        } else if (confirmVal !== pass) {
            mostrarError(inputConfirmPass, "Las contraseñas no coinciden.");
            return false;
        } else {
            mostrarExito(inputConfirmPass);
            return true;
        }
    };

    if (inputConfirmPass) {
        inputConfirmPass.addEventListener('input', validarConfirmacion);
        inputConfirmPass.addEventListener('keyup', validarConfirmacion);
        inputConfirmPass.addEventListener('blur', validarConfirmacion);
    }

    // Guardar restablecimiento
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const correoValido = verificarCorreoRegistrado();
        if (!correoValido) return;

        const passVal = inputNuevaPass ? inputNuevaPass.value : '';
        const confirmVal = inputConfirmPass ? inputConfirmPass.value : '';

        const tieneLetra = /[a-zA-Z]/.test(passVal);
        const tieneNumero = /[0-9]/.test(passVal);

        if (!passVal || passVal.length < 8 || !tieneLetra || !tieneNumero) {
            mostrarError(inputNuevaPass, "Directiva: Mínimo 8 caracteres combinando letras y números.");
            return;
        }

        if (passVal !== confirmVal) {
            mostrarError(inputConfirmPass, "Las contraseñas no coinciden.");
            return;
        }

        // Actualizar contraseña en el almacén multi-usuario y en clave de sesión
        const usuarios = obtenerUsuariosRegistrados();
        const emailKey = inputEmail.value.trim().toLowerCase();
        if (usuarios[emailKey]) {
            usuarios[emailKey].password = passVal;
            localStorage.setItem('smartwardrobe_usuarios', JSON.stringify(usuarios));
            if ((localStorage.getItem('smartwardrobe_usuario_activo') || '').toLowerCase() === emailKey) {
                localStorage.setItem('smartwardrobe_password', passVal);
            }
        } else {
            localStorage.setItem('smartwardrobe_password', passVal);
        }

        alert('✨ ¡Contraseña restablecida exitosamente!\n\nAhora puedes iniciar sesión con tu nueva clave.');
        window.location.href = 'login.html';
    });
}

/* ==========================================================================
   TOGGLE DE VISIBILIDAD DE CONTRASEÑA (ICONO OJO SVG EN DOM)
   ========================================================================== */
function inicializarTogglePassword() {
    const eyeBtns = document.querySelectorAll('.toggle-password-btn, [id^="eye-"]');
    
    const svgOjoAbierto = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
    const svgOjoCerrado = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;

    eyeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const contenedor = btn.closest('.input-icon-wrapper') || btn.closest('.form-group');
            const input = contenedor ? contenedor.querySelector('input') : null;
            if (!input) return;

            if (input.type === 'password') {
                input.type = 'text';
                btn.innerHTML = svgOjoAbierto;
                btn.setAttribute('title', 'Ocultar contraseña');
            } else {
                input.type = 'password';
                btn.innerHTML = svgOjoCerrado;
                btn.setAttribute('title', 'Mostrar contraseña');
            }
        });
    });
}

