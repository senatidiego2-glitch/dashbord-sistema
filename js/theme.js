/**
 * Gestor de Temas (Claro/Oscuro) para el Dashboard
 */
document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('theme-toggle');
    const htmlElement = document.documentElement;
    
    // Función para aplicar el tema
    const applyTheme = (theme) => {
        htmlElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        
        if (themeToggle) {
            themeToggle.innerHTML = theme === 'light' 
                ? '<i class="fa-solid fa-moon"></i>' 
                : '<i class="fa-solid fa-sun"></i>';
            themeToggle.title = theme === 'light' ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro';
        }
        
        // Actualizar colores de Chart.js si existe
        if (typeof Chart !== 'undefined') {
            Chart.defaults.color = theme === 'light' ? '#64748b' : '#94a3b8';
            // Opcionalmente refrescar todos los gráficos existentes
            Chart.instances && Object.values(Chart.instances).forEach(chart => {
                if (chart.options.scales) {
                    if (chart.options.scales.x) chart.options.scales.x.ticks.color = Chart.defaults.color;
                    if (chart.options.scales.y) chart.options.scales.y.ticks.color = Chart.defaults.color;
                }
                chart.update();
            });
        }

        // Disparar evento personalizado
        window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme } }));
    };

    // Cargar tema guardado o preferencia del sistema
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    const defaultTheme = savedTheme || (systemPrefersLight ? 'light' : 'dark');
    
    applyTheme(defaultTheme);

    // Listener para el botón
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const newTheme = htmlElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            applyTheme(newTheme);
        });
    }
});
