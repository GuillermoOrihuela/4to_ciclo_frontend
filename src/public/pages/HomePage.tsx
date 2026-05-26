const highlights = [
  {
    title: 'Atencion Medica Permanente',
    detail: 'Supervision de enfermeria y control de signos durante todo el dia.',
  },
  {
    title: 'Bienestar Emocional',
    detail: 'Acompanamiento psicologico y espacios de escucha para cada residente.',
  },
  {
    title: 'Vida Activa',
    detail: 'Programas recreativos, gimnasia suave y talleres de estimulacion cognitiva.',
  },
]

export function HomePage() {
  return (
    <section className="page home-page">
      <article className="hero-card fade-up">
        <div className="hero-copy">
          <p className="kicker">Casa de Reposo Integral</p>
          <h1>Un hogar tranquilo donde cada adulto mayor vive con dignidad y alegria.</h1>
          <p className="hero-text">
            En Serena combinamos cuidado profesional, acompanamiento humano y espacios
            pensados para el bienestar fisico, emocional y social de nuestros residentes.
          </p>

          <button className="hero-button" type="button">
            Conocer servicios
          </button>
        </div>
      </article>

      <section className="info-grid">
        {highlights.map((item) => (
          <article className="info-card fade-up" key={item.title}>
            <h2>{item.title}</h2>
            <p>{item.detail}</p>
          </article>
        ))}
      </section>
    </section>
  )
}
