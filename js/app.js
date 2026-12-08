/**
 * SmartWardrobe AI - Script Principal de la Aplicación (app.js)
 * Orquestador global y punto de enlace de la práctica de Programación Web.
 */

console.log("👗 SmartWardrobe AI cargado exitosamente.");

// Detección estricta de sesión activa del servidor (PHP Session) para mostrar botón en Inicio al lado de Iniciar Sesión
document.addEventListener('DOMContentLoaded', () => {
    const itemSesion = document.getElementById('itemSesionActivaNav');
    const txtUsuario = document.getElementById('txtSesionUsuarioNav');
    if (!itemSesion) return;

    fetch('backend/auth.php?accion=estado')
        .then(res => res.json())
        .then(data => {
            // ÚNICAMENTE si el servidor confirma sesión PHP activa y válida
            if (data && data.autenticado === true && data.usuario) {
                const nombreCorto = (data.usuario.nombre || 'Usuario').split(' ')[0];
                if (txtUsuario) txtUsuario.textContent = `Hola, ${nombreCorto}`;
                itemSesion.style.display = 'inline-block';
            } else {
                itemSesion.style.display = 'none';
            }
        })
        .catch(() => {
            itemSesion.style.display = 'none';
        });
});

