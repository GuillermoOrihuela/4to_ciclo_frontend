const galleryItems = [
  { title: 'Jardines terapeuticos', tone: 'tone-green' },
  { title: 'Sala de actividades', tone: 'tone-sand' },
  { title: 'Comedor principal', tone: 'tone-blue' },
  { title: 'Habitaciones privadas', tone: 'tone-clay' },
  { title: 'Area de fisioterapia', tone: 'tone-green' },
  { title: 'Patio central', tone: 'tone-blue' },
]

export function GalleryPage() {
  return (
    <section className="page gallery-page">
      <header className="page-heading fade-up">
        <p className="kicker">Galerias</p>
        <h1>Conoce nuestros espacios</h1>
        <p>
          Ambientes disenados para promover seguridad, calma y una convivencia activa.
        </p>
      </header>

      <section className="gallery-grid">
        {galleryItems.map((item) => (
          <article className={`gallery-card ${item.tone} fade-up`} key={item.title}>
            <span>{item.title}</span>
          </article>
        ))}
      </section>
    </section>
  )
}
