import { Outlet } from 'react-router-dom'
import { PublicFooter } from '../components/PublicFooter'
import { PublicMenu } from '../components/PublicMenu'

export function PublicLayout() {
  return (
    <div className="public-layout">
      <PublicMenu />
      <main className="public-content">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}
