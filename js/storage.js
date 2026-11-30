// Única puerta a localStorage. Todo va envuelto en try/catch: localStorage puede
// estar lleno, bloqueado (modo privado) o tener texto que no es JSON.
const CLAVE = 'mi-setlist';

export function guardar(datos) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
    return true;
  } catch (error) {
    console.warn('No se pudo guardar en localStorage:', error);
    return false;
  }
}

// Devuelve los datos guardados (objeto plano) o null si no hay nada que leer.
export function cargar() {
  try {
    const texto = localStorage.getItem(CLAVE);
    return texto ? JSON.parse(texto) : null;
  } catch (error) {
    console.warn('Los datos guardados no se pudieron leer:', error);
    return null;
  }
}
