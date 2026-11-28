// Fondo tipo IA: auroras del tono de la pestaña y del naranja que derivan lento, con grano encima.
// Va detrás de todo (fixed, -z-10) y no recibe toques. Las clases están en app/globals.css.
export function Aurora() {
  return (
    <div aria-hidden className="grano pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora absolute inset-0">
        <span className="a1" />
        <span className="a2" />
        <span className="a3" />
      </div>
    </div>
  );
}
