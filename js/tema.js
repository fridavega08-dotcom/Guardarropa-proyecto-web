/**
 * SmartWardrobe AI - Módulo de Gestión de Tema Dinámico
 * Controla el cambio de temas (Dorado / Rosa) con persistencia en localStorage.
 */

// Función principal para cambiar y persistir el tema
function cambiarTemaGlobal(tema) {
    if (!tema) return;
    document.documentElement.setAttribute('data-theme', tema);
    localStorage.setItem('smartwardrobe_tema', tema);

    // Sincronizar cualquier selector presente en la página
    const selectores = document.querySelectorAll('#themeSelector, .theme-selector');
    selectores.forEach(sel => {
        if (sel.value !== tema) {
            sel.value = tema;
        }
    });
}

// Inicialización automática al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
    const temaGuardado = localStorage.getItem('smartwardrobe_tema') || 'dorado';
    document.documentElement.setAttribute('data-theme', temaGuardado);

    const selectores = document.querySelectorAll('#themeSelector, .theme-selector');
    selectores.forEach(sel => {
        sel.value = temaGuardado;
        // Asignar escucha de evento 'change' sin atributos inline en HTML
        sel.addEventListener('change', (e) => {
            cambiarTemaGlobal(e.target.value);
        });
    });
});

