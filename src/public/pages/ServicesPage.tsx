const services = [
  {
    name: 'Cuidados de enfermeria',
    description:
      'Control de medicacion, monitoreo diario y asistencia personalizada las 24 horas.',
  },
  {
    name: 'Nutricion especializada',
    description:
      'Planes alimenticios supervisados por profesionales para cada condicion clinica.',
  },
  {
    name: 'Fisioterapia y movilidad',
    description:
      'Rutinas de rehabilitacion para mantener la autonomia y prevenir el deterioro fisico.',
  },
  {
    name: 'Terapia ocupacional',
    description:
      'Actividades creativas y ejercicios cognitivos para fortalecer memoria y atencion.',
  },
  {
    name: 'Acompanamiento familiar',
    description:
      'Reportes semanales y reuniones de seguimiento para una comunicacion cercana.',
  },
  {
    name: 'Soporte espiritual y emocional',
    description:
      'Espacios de calma, escucha activa y dinamicas de integracion grupal.',
  },
]

export function ServicesPage() {
  return (
    <section className="page services-page">
      <header className="page-heading fade-up">
        <p className="kicker">Nuestros servicios</p>
        <h1>Atencion completa para cada etapa del cuidado</h1>
      </header>

      <section className="services-grid">
        {services.map((service) => (
          <article className="service-card fade-up" key={service.name}>
            <h2>{service.name}</h2>
            <p>{service.description}</p>
          </article>
        ))}
      </section>
    </section>
  )
}
