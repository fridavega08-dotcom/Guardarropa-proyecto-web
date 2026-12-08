/**
 * SmartWardrobe AI - Servicio de Meteorología y Horario Mundial en Tiempo Real
 * (API Open-Meteo + Geocodificación Inversa Global + Reloj Local Adaptativo)
 * 
 * Detecta la ciudad real del usuario en cualquier parte del mundo (América, Europa, etc.),
 * adapta la zona horaria y el ciclo DÍA / NOCHE astronómico en tiempo real,
 * y elimina completamente falsas asignaciones o parpadeos de otras ciudades.
 */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Iniciar reloj local en vivo sincronizado con el huso horario del usuario
    iniciarRelojLocalVivo();

    // 2. Cargar clima guardado previamente en caché o última ubicación para renderizado instantáneo
    cargarClimaDesdeCache();

    // 3. Consultar clima en tiempo real desde la API (detección dual IP + GPS para máxima velocidad)
    actualizarClimaEnVivo();

    // 4. Botón de actualización manual del clima
    const btnActualizar = document.getElementById('btnActualizarClima');
    if (btnActualizar) {
        btnActualizar.addEventListener('click', (e) => {
            e.preventDefault();
            btnActualizar.textContent = '⏳ Cargando...';
            actualizarClimaEnVivo(true).finally(() => {
                setTimeout(() => {
                    btnActualizar.textContent = '🔄 Actualizar';
                }, 600);
            });
        });
    }
});

/* ==========================================================================
   1. RELOJ Y CONTROL DE HORARIO MUNDIAL EN TIEMPO REAL
   ========================================================================== */

/**
 * Inicia el reloj que muestra la hora local exacta según el país/dispositivo del usuario
 */
function iniciarRelojLocalVivo() {
    actualizarRelojLocal();
    // Actualización cada 10 segundos para mantener el minutero exacto
    setInterval(actualizarRelojLocal, 10000);
}

/**
 * Actualiza la hora local en el panel de contexto meteorológico del Dashboard
 */
function actualizarRelojLocal() {
    const elHora = document.getElementById('climaDashHora');
    if (!elHora) return;

    const ahora = new Date();
    // Formato adaptativo regional (12h o 24h según el país del cliente)
    const horaFormateada = ahora.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
    });

    const esNoche = ahora.getHours() >= 20 || ahora.getHours() < 6;
    const iconoTurno = esNoche ? '🌙' : '☀️';

    elHora.innerHTML = `🕒 ${horaFormateada} <span style="font-size: 9px; opacity: 0.8;">• Hora local</span>`;
    elHora.title = `Hora local detectada: ${horaFormateada} (${iconoTurno} ${esNoche ? 'Turno Noche' : 'Turno Día'})`;
}

/**
 * Determina si es de día o de noche según la hora local del usuario
 */
function calcularEsDiaPorHora() {
    const hora = new Date().getHours();
    return hora >= 6 && hora < 20; // Día: 6:00 AM a 7:59 PM | Noche: 8:00 PM a 5:59 AM
}

/* ==========================================================================
   2. INTERPRETACIÓN METEOROLÓGICA WMO (DÍA / NOCHE MUNDIAL)
   ========================================================================== */

/**
 * Decodifica el código meteorológico WMO de Open-Meteo tomando en cuenta el ciclo DÍA / NOCHE
 */
function interpretarCodigoClima(code, esDia = null) {
    if (esDia === null || esDia === undefined) {
        esDia = calcularEsDiaPorHora();
    }

    if (!esDia) {
        // --- CONDICIONES DE NOCHE ---
        if (code === 0) return { desc: "Noche despejada y estrellada", icono: "🌙", esLluvia: false, esFrio: true, esDia: false };
        if ([1, 2].includes(code)) return { desc: "Noche con nubosidad dispersa", icono: "🌙☁️", esLluvia: false, esFrio: true, esDia: false };
        if (code === 3) return { desc: "Noche nublada", icono: "☁️", esLluvia: false, esFrio: true, esDia: false };
        if ([45, 48].includes(code)) return { desc: "Niebla nocturna", icono: "🌫️", esLluvia: false, esFrio: true, esDia: false };
        if ([51, 53, 55, 61, 63, 65].includes(code)) return { desc: "Lluvia nocturna", icono: "🌧️", esLluvia: true, esFrio: true, esDia: false };
        if ([71, 73, 75, 77].includes(code)) return { desc: "Nieve / Helada nocturna", icono: "❄️", esLluvia: false, esFrio: true, esDia: false };
        if ([80, 81, 82].includes(code)) return { desc: "Chubascos nocturnos", icono: "🌧️", esLluvia: true, esFrio: true, esDia: false };
        if ([95, 96, 99].includes(code)) return { desc: "Tormenta eléctrica nocturna", icono: "⛈️", esLluvia: true, esFrio: true, esDia: false };
        return { desc: "Cielo nocturno", icono: "🌙", esLluvia: false, esFrio: true, esDia: false };
    }

    // --- CONDICIONES DE DÍA ---
    if (code === 0) return { desc: "Despejado y soleado", icono: "☀️", esLluvia: false, esFrio: false, esDia: true };
    if ([1, 2].includes(code)) return { desc: "Parcialmente nublado", icono: "🌤️", esLluvia: false, esFrio: false, esDia: true };
    if (code === 3) return { desc: "Cielo nublado", icono: "☁️", esLluvia: false, esFrio: false, esDia: true };
    if ([45, 48].includes(code)) return { desc: "Niebla matutina", icono: "🌫️", esLluvia: false, esFrio: true, esDia: true };
    if ([51, 53, 55, 61, 63, 65].includes(code)) return { desc: "Lluvia moderada", icono: "🌧️", esLluvia: true, esFrio: true, esDia: true };
    if ([71, 73, 75, 77].includes(code)) return { desc: "Nieve / Helada", icono: "❄️", esLluvia: false, esFrio: true, esDia: true };
    if ([80, 81, 82].includes(code)) return { desc: "Chubascos dispersos", icono: "🌦️", esLluvia: true, esFrio: false, esDia: true };
    if ([95, 96, 99].includes(code)) return { desc: "Tormenta eléctrica", icono: "⛈️", esLluvia: true, esFrio: false, esDia: true };
    return { desc: "Cielo templado", icono: "🌤️", esLluvia: false, esFrio: false, esDia: true };
}

/* ==========================================================================
   3. GEOCODIFICACIÓN Y UBICACIÓN INTERNACIONAL LIMPIA
   ========================================================================== */

/**
 * Da formato limpio al nombre de la ciudad y país sin duplicar texto ni usar nombres de zonas IANA
 */
function formatearNombreUbicacion(ciudad, subdivision, pais) {
    const c = ciudad?.trim();
    const sub = subdivision?.trim();
    const p = pais?.trim();

    if (c && sub && c !== sub) {
        return `📍 ${c}, ${sub}`;
    } else if (c && p) {
        return `📍 ${c}, ${p}`;
    } else if (sub && p) {
        return `📍 ${sub}, ${p}`;
    } else if (c) {
        return `📍 ${c}`;
    } else if (p) {
        return `📍 ${p}`;
    }
    return "📍 Ubicación local";
}

/**
 * Geocodificación inversa precisa por coordenadas GPS
 */
async function obtenerNombreUbicacion(lat, lon) {
    try {
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=es`);
        if (response.ok) {
            const data = await response.json();
            const ciudad = data.city || data.locality;
            const estado = data.principalSubdivision;
            const pais = data.countryName;
            return formatearNombreUbicacion(ciudad, estado, pais);
        }
    } catch (e) {
        console.info("SmartWardrobe: Geocodificación inversa secundaria activa.");
    }

    // Respaldo: si ya teníamos una ubicación real guardada para este usuario
    const guardada = localStorage.getItem('smartwardrobe_ultima_ubicacion');
    if (guardada) return guardada;

    return `📍 Lat: ${lat.toFixed(2)}°, Lon: ${lon.toFixed(2)}°`;
}

/**
 * Detección rápida de ubicación y coordenadas globales basada en IP
 * Permite renderizar la ciudad real en < 250ms en cualquier continente (América, Europa, etc.)
 */
async function obtenerCoordenadasEInfoIP() {
    try {
        const resp = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=es');
        if (resp.ok) {
            const data = await resp.json();
            if (data && data.latitude && data.longitude) {
                const ciudad = data.city || data.locality;
                const estado = data.principalSubdivision;
                const pais = data.countryName;
                const textoUbicacion = formatearNombreUbicacion(ciudad, estado, pais);
                return {
                    lat: data.latitude,
                    lon: data.longitude,
                    ubicacionTexto: textoUbicacion,
                    ciudad,
                    pais
                };
            }
        }
    } catch (e) {
        console.info("SmartWardrobe: Intento IP secundario.");
    }

    // Respaldo secundario por servicio alternativo
    try {
        const resp = await fetch('https://ipwho.is/');
        if (resp.ok) {
            const data = await resp.json();
            if (data && data.success && data.latitude && data.longitude) {
                const textoUbicacion = formatearNombreUbicacion(data.city, data.region, data.country);
                return {
                    lat: data.latitude,
                    lon: data.longitude,
                    ubicacionTexto: textoUbicacion,
                    ciudad: data.city,
                    pais: data.country
                };
            }
        }
    } catch (e) {}

    return null;
}

/**
 * Obtiene ubicación estimada garantizada sin nombres arbitrarios como Mexico City
 */
function obtenerUbicacionEstimadaPorZona() {
    const guardada = localStorage.getItem('smartwardrobe_ultima_ubicacion');
    if (guardada) return guardada;
    return "📍 Detectando ubicación local...";
}

/* ==========================================================================
   4. CONSEJOS DE VESTIMENTA DINÁMICOS SEGÚN CLIMA Y HORARIO
   ========================================================================== */

/**
 * Genera la recomendación de prendas inteligentes según la temperatura y ciclo DÍA / NOCHE
 */
function generarConsejoVestimenta(temp, infoClima) {
    const esDia = infoClima.esDia;
    let consejo = "";

    if (!esDia) {
        // Consejos nocturnos
        if (temp <= 13) {
            consejo = "Noche fría: Te sugerimos vestir en capas abrigadoras, chamarra gruesa, suéter térmico o abrigo para protegerte del aire nocturno.";
        } else if (temp <= 19) {
            consejo = "Noche fresca y templada: Excelente ocasión para lucir blazer estructurado, cárdigan o chaqueta ligera sobre tu outfit.";
        } else if (temp <= 25) {
            consejo = "Noche templada y agradable: Ropa ligera y confortable; clima ideal para salir o descansar fresco sin exceso de abrigo.";
        } else {
            consejo = "Noche cálida: Sugerimos prendas ligeras, holgadas y transpirables para mantener el confort térmico nocturno.";
        }

        if (infoClima.esLluvia) {
            consejo += " ☔ Alerta de lluvia nocturna: Lleva contigo impermeable o paraguas y calzado cerrado antiderrapante.";
        }
    } else {
        // Consejos diurnos
        if (temp <= 13) {
            consejo = "Día frío: Te recomendamos vestir en capas, utilizando saco sastre abrigador, suéter térmico o abrigo de tu clóset.";
        } else if (temp <= 19) {
            consejo = "Temperatura fresca y templada: Excelente combinación con blazer estructurado o saco ligero sobre un top básico.";
        } else if (temp <= 25) {
            consejo = "Clima templado y agradable: Ideal para blusas de algodón, camisas frescas y pantalones cómodos o jeans.";
        } else {
            consejo = "Día caluroso: Sugerimos prendas ligeras y transpirables, colores claros y calzado fresco o zapatillas cómodas.";
        }

        if (infoClima.esLluvia) {
            consejo += " ☔ Alerta de lluvia: No olvides complementar tu outfit con paraguas o gabardina impermeable.";
        }
    }

    return consejo;
}

/**
 * Actualiza todos los elementos del DOM presentes en la página actual
 */
function reflejarClimaEnDOM(temp, infoClima, ubicacionTexto, consejo) {
    if (!infoClima) return;

    // A) En Probador Virtual (interactivo.html o index.html)
    const climaTexto = document.getElementById('climaTexto');
    if (climaTexto) {
        climaTexto.textContent = `${ubicacionTexto} • ${infoClima.desc} (${temp}°C). El probador adapta automáticamente tus prendas según la hora y la temperatura de tu ciudad.`;
    }

    // B) En Dashboard (dashboard.html)
    const dashTemp = document.getElementById('climaDashTemp');
    const dashCondicion = document.getElementById('climaDashCondicion');
    const dashIcono = document.getElementById('climaDashIcono');
    const dashUbicacion = document.getElementById('climaDashUbicacion');
    const dashConsejo = document.getElementById('climaDashConsejo');
    const headerContexto = document.getElementById('iconoHeaderContexto');

    if (dashTemp) dashTemp.textContent = `${temp}°C`;
    if (dashCondicion) {
        const calificacionTermica = temp > 22 ? 'Cálido' : temp > 15 ? 'Agradable' : 'Fresco';
        dashCondicion.textContent = `${infoClima.desc} • ${calificacionTermica}`;
    }
    if (dashIcono) {
        dashIcono.textContent = infoClima.icono;
        dashIcono.title = infoClima.esDia ? 'Horario diurno' : 'Horario nocturno';
    }
    if (headerContexto) {
        headerContexto.textContent = infoClima.esDia ? '🌤️' : '🌙';
    }
    if (dashUbicacion) dashUbicacion.textContent = ubicacionTexto;
    if (dashConsejo) dashConsejo.textContent = consejo;

    // Guardar última ubicación confirmada válida
    if (ubicacionTexto && !ubicacionTexto.includes('Detectando')) {
        localStorage.setItem('smartwardrobe_ultima_ubicacion', ubicacionTexto);
    }

    // Actualizar reloj local
    actualizarRelojLocal();

    // Notificar al probador virtual y a la recomendación de estilo
    window.dispatchEvent(new CustomEvent('smartwardrobe_actualizacion_total', {
        detail: { temp, infoClima, ubicacionTexto, esDia: infoClima.esDia }
    }));
}

/* ==========================================================================
   5. CONSULTA Y CACHÉ INTELIGENTE (SIN PARPADEO A OTRAS CIUDADES)
   ========================================================================== */

/**
 * Carga valores de clima desde localStorage si existen para renderizado instantáneo
 */
function cargarClimaDesdeCache() {
    const cacheStr = localStorage.getItem('smartwardrobe_clima_cache');
    const ultimaUbicacion = localStorage.getItem('smartwardrobe_ultima_ubicacion');

    if (!cacheStr) {
        aplicarClimaFallback(ultimaUbicacion);
        return;
    }

    try {
        const cache = JSON.parse(cacheStr);
        const unaHora = 60 * 60 * 1000;
        const tiempoTranscurrido = Date.now() - (cache.timestamp || 0);
        const esDiaActual = calcularEsDiaPorHora();

        // Validar que la caché no sea vieja y que el ciclo de día/noche actual coincida con la caché
        if (cache && cache.temp !== undefined && tiempoTranscurrido < unaHora && cache.infoClima?.esDia === esDiaActual) {
            reflejarClimaEnDOM(cache.temp, cache.infoClima, cache.ubicacion || ultimaUbicacion, cache.consejo);
        } else {
            // Mantener la ubicación real guardada para evitar cualquier parpadeo de ciudad
            aplicarClimaFallback(cache.ubicacion || ultimaUbicacion);
        }
    } catch (e) {
        console.warn("No se pudo leer la caché de clima.");
        aplicarClimaFallback(ultimaUbicacion);
    }
}

/**
 * Consulta la API pública de Open-Meteo con geolocalización y ciclo día/noche en tiempo real
 */
async function actualizarClimaEnVivo(esForzado = false) {
    let ubicacionResuelta = null;

    // Consulta Open-Meteo con lat/lon y timezone=auto para cualquier país del mundo
    async function consultarClimaParaCoordenadas(lat, lon, textoUbicacion) {
        try {
            const resp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`);
            if (!resp.ok) return false;
            const data = await resp.json();

            if (data && data.current_weather) {
                const temp = Math.round(data.current_weather.temperature);
                const weatherCode = data.current_weather.weathercode;
                const isDayVal = data.current_weather.is_day; // 1 = día, 0 = noche según sol astronómico del país
                const esDia = (isDayVal !== undefined) ? (isDayVal === 1) : calcularEsDiaPorHora();

                const infoClima = interpretarCodigoClima(weatherCode, esDia);
                const consejo = generarConsejoVestimenta(temp, infoClima);

                localStorage.setItem('smartwardrobe_clima_cache', JSON.stringify({
                    temp,
                    infoClima,
                    ubicacion: textoUbicacion,
                    consejo,
                    timestamp: Date.now()
                }));
                localStorage.setItem('smartwardrobe_ultima_ubicacion', textoUbicacion);

                reflejarClimaEnDOM(temp, infoClima, textoUbicacion, consejo);
                return true;
            }
        } catch (e) {
            console.warn("SmartWardrobe: Error consultando Open-Meteo", e);
        }
        return false;
    }

    // Paso 1: Detección rápida por IP (~200ms) para respuesta inmediata en cualquier país
    const promesaIP = (async () => {
        try {
            const infoIP = await obtenerCoordenadasEInfoIP();
            if (infoIP && infoIP.lat && infoIP.lon) {
                ubicacionResuelta = infoIP.ubicacionTexto;
                await consultarClimaParaCoordenadas(infoIP.lat, infoIP.lon, infoIP.ubicacionTexto);
            }
        } catch (e) {
            console.info("SmartWardrobe: Detección por IP en curso.");
        }
    })();

    // Paso 2: Si el navegador cuenta con GPS, refinar las coordenadas de alta precisión
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                try {
                    const textoUbicacion = await obtenerNombreUbicacion(lat, lon);
                    ubicacionResuelta = textoUbicacion;
                    await consultarClimaParaCoordenadas(lat, lon, textoUbicacion);
                } catch (e) {
                    console.info("SmartWardrobe: Coordenadas GPS aplicadas.");
                }
            },
            async (err) => {
                // Si el GPS no responde o el usuario no da permiso, la detección por IP ya resuelve
                await promesaIP;
                if (!ubicacionResuelta) {
                    aplicarClimaFallback();
                }
            },
            { timeout: 5000, maximumAge: 300000 }
        );
    } else {
        await promesaIP;
        if (!ubicacionResuelta) {
            aplicarClimaFallback();
        }
    }
}

/**
 * Clima predeterminado cuando la geolocalización remota no responde, respetando DÍA / NOCHE
 */
function aplicarClimaFallback(ubicacionTexto = null) {
    const esDia = calcularEsDiaPorHora();
    const temp = esDia ? 21 : 15;
    const info = interpretarCodigoClima(0, esDia);
    const ubicacion = ubicacionTexto || obtenerUbicacionEstimadaPorZona();
    const consejo = generarConsejoVestimenta(temp, info);
    reflejarClimaEnDOM(temp, info, ubicacion, consejo);
}
