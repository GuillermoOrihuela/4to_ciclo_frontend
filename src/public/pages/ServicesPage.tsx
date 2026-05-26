import enfermeroIcon from '../../assets/icons/enfermero.png'
import nutritionIcon from '../../assets/icons/nutrition.png'
import fisioterapiaIcon from '../../assets/icons/Fisioterapia.png'
import terapiaIcon from '../../assets/icons/Terapia.png'
import familiaIcon from '../../assets/icons/familia.png'
import soporteEmocionalIcon from '../../assets/icons/Soporte emocional.png'

const services = [
  {
    name: 'Cuidados de enfermeria',
    description:
      'Control de medicacion, monitoreo diario y asistencia personalizada las 24 horas.',
    icon: enfermeroIcon,
  },
  {
    name: 'Nutricion especializada',
    description:
      'Planes alimenticios supervisados por profesionales para cada condicion clinica.',
    icon: nutritionIcon,
  },
  {
    name: 'Fisioterapia y movilidad',
    description:
      'Rutinas de rehabilitacion para mantener la autonomia y prevenir el deterioro fisico.',
    icon: fisioterapiaIcon,
  },
  {
    name: 'Terapia ocupacional',
    description:
      'Actividades creativas y ejercicios cognitivos para fortalecer memoria y atencion.',
    icon: terapiaIcon,
  },
  {
    name: 'Acompanamiento familiar',
    description:
      'Reportes semanales y reuniones de seguimiento para una comunicacion cercana.',
    icon: familiaIcon,
  },
  {
    name: 'Soporte espiritual y emocional',
    description:
      'Espacios de calma, escucha activa y dinamicas de integracion grupal.',
    icon: soporteEmocionalIcon,
  },
]

export function ServicesPage() {
  return (
    <section className="page services-page">
      <header className="page-heading fade-up">
        <p className="kicker">Nuestros servicios</p>
        <h1>Atencion completa para cada etapa del cuidado</h1>
        <p className="page-subtitle">
          Un enfoque humano, profesional y cercano para acompañar el bienestar fisico,
          emocional y familiar de cada residente.
        </p>
      </header>

      <section className="services-grid">
        {services.map((service) => (
          <article className="service-card fade-up" key={service.name}>
            <div className="service-icon-wrap">
              <img
                src={service.icon}
                alt={service.name}
                className="service-icon"
                loading="lazy"
              />
            </div>

            <h2>{service.name}</h2>
            <p>{service.description}</p>
          </article>
        ))}
      </section>
    </section>
  )
}