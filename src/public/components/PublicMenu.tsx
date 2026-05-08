import { useState } from 'react'
import { NavLink } from 'react-router-dom'

export function PublicMenu() {
  const [open, setOpen] = useState(false)

  const closeMenu = () => setOpen(false)

  return (
    <header className="public-menu">
      <div className="public-menu__inner">
        <NavLink className="public-menu__brand" onClick={closeMenu} to="/">
           SGDP
        </NavLink>

        <button
          aria-expanded={open}
          aria-label="Abrir menu"
          className="public-menu__toggle"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`public-menu__nav ${open ? 'is-open' : ''}`}>
          <NavLink onClick={closeMenu} to="/">
            Inicio
          </NavLink>
          <NavLink onClick={closeMenu} to="/servicios">
            Nuestros servicios
          </NavLink>
          <NavLink onClick={closeMenu} to="/galerias">
            Galerias
          </NavLink>
          <NavLink onClick={closeMenu} to="/blog">
            Blog
          </NavLink>
          <NavLink className="public-menu__login" onClick={closeMenu} to="/gestion/login">
            Ingreso gestion
          </NavLink>
        </nav>
      </div>
    </header>
  )
}
