import type { ComponentProps, MouseEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

/** Tautan ke profil wilayah yang mengingat alamat dan posisi gulir daftar asal saat ditekan. */
export function RegionLink({ to, ...props }: Omit<ComponentProps<typeof Link>, 'to' | 'state' | 'onClick'> & { to: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const returnTo = `${location.pathname}${location.search}`
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(to, { state: { returnTo, scrollY: window.scrollY } })
  }
  return <Link {...props} to={to} state={{ returnTo }} onClick={open} />
}
