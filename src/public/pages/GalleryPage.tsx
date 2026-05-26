import galeria1 from '../../assets/images/galeria 1.png'
import galeria2 from '../../assets/images/galeria 2.png'
import galeria3 from '../../assets/images/galeria 3.png'
import galeria4 from '../../assets/images/galeria 4.png'
import galeria5 from '../../assets/images/galeria 5.png'
import galeria6 from '../../assets/images/galeria 6.png'

const galleryItems = [
  {
    title: 'Recepción / Ingreso',
    image: galeria1,
  },
  {
    title: 'Comedor principal',
    image: galeria2,
  },
  {
    title: 'Sala de fisioterapia',
    image: galeria3,
  },
  {
    title: 'jardín terapéutico',
    image: galeria4,
  },
  {
    title: 'Habitación',
    image: galeria5,
  },
  {
    title: 'Area de lectura',
    image: galeria6,
  },
]

export function GalleryPage() {
  return (
    <section className="page gallery-page">
      <header className="page-heading fade-up">
        <p className="kicker">Galerias</p>

        <h1>Conoce nuestros espacios</h1>

        <p className="gallery-subtitle">
          Ambientes disenados para promover seguridad, calma y una convivencia activa.
        </p>
      </header>

      <section className="gallery-grid">
        {galleryItems.map((item) => (
          <article className="gallery-card fade-up" key={item.title}>
            <div className="gallery-image-wrapper">
              <img
                src={item.image}
                alt={item.title}
                className="gallery-image"
                loading="lazy"
              />

              <div className="gallery-overlay">
                <span>{item.title}</span>
              </div>
            </div>
          </article>
        ))}
      </section>
    </section>
  )
}
