import blog1 from '../../assets/images/blog 1.png'
import blog2 from '../../assets/images/blog 2.png'
import blog3 from '../../assets/images/blog 3.png'
import blog4 from '../../assets/images/blog 4.png'

const stories = [
  {
    title: 'La historia de Don Ricardo y su taller de lectura',
    date: '07 marzo 2026',
    excerpt:
      'Don Ricardo encontro en el club de lectura un espacio para compartir recuerdos y fortalecer su memoria con actividades semanales.',
    category: 'Bienestar cognitivo',
    image: blog2,
  },
  {
    title: 'Como Dona Julia recupero su movilidad en 3 meses',
    date: '28 febrero 2026',
    excerpt:
      'Con fisioterapia personalizada y acompanamiento diario, Dona Julia mejoro su equilibrio y ahora participa en caminatas grupales.',
    category: 'Rehabilitacion',
    image: blog1,
  },
  {
    title: 'Un cumpleanos que unio a tres generaciones',
    date: '15 febrero 2026',
    excerpt:
      'Celebramos junto a familiares y residentes una jornada llena de musica, fotos y mensajes de gratitud que emocionaron a todos.',
    category: 'Comunidad',
    image: blog4,
  },
  {
    title: 'Huerto terapeutico: sembrar para sanar',
    date: '05 febrero 2026',
    excerpt:
      'El nuevo huerto se convirtio en una actividad favorita para trabajar motricidad fina, paciencia y trabajo en equipo.',
    category: 'Actividades',
    image: blog3,
  },
]

export function BlogPage() {
  return (
    <section className="page blog-page">
      <header className="page-heading fade-up">
        <p className="kicker">Blog e historias</p>

        <h1>Historias de vida, progreso y acompanamiento</h1>

        <p className="blog-subtitle">
          Compartimos experiencias reales de nuestros residentes, familias y equipo de
          cuidado para inspirar confianza y cercania.
        </p>
      </header>

      <section className="blog-grid">
        {stories.map((story) => (
          <article className="blog-card fade-up" key={story.title}>
            <div className="blog-image-wrapper">
              <img
                src={story.image}
                alt={story.title}
                className="blog-image"
                loading="lazy"
              />
            </div>

            <div className="blog-content">
              <p className="blog-meta">
                <span>{story.category}</span>
                <span>{story.date}</span>
              </p>

              <h2>{story.title}</h2>

              <p>{story.excerpt}</p>

              <button className="blog-link" type="button">
                Leer historia
              </button>
            </div>
          </article>
        ))}
      </section>
    </section>
  )
}
