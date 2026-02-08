import { Link, useLocation } from 'react-router-dom'

export default function Navigation() {
  const location = useLocation()
  
  const links = [
    { path: '/', label: 'Upload' },
    { path: '/judges', label: 'Judges' },
    { path: '/queue', label: 'Queue' },
    { path: '/results', label: 'Results' }
  ]
  
  return (
    <nav style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '60px',
      borderBottom: '1px solid #E0E0E0',
      backgroundColor: '#ffffff',
      zIndex: 1000
    }}>
      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px'
      }}>
        {/* Logo */}
        <div style={{
          fontSize: '16px',
          fontWeight: 500,
          color: '#000000',
          letterSpacing: '0.5px'
        }}>
          AI JUDGE
        </div>
        
        {/* Navigation Links */}
        <div style={{ display: 'flex', gap: '32px' }}>
          {links.map(({ path, label }) => {
            const isActive = location.pathname === path
            return (
              <Link
                key={path}
                to={path}
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: isActive ? '#000000' : '#666666',
                  textDecoration: 'none',
                  borderBottom: isActive ? '2px solid #000000' : 'none',
                  paddingBottom: '2px',
                  transition: 'color 0.2s'
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.color = '#000000'
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.color = '#666666'
                }}
              >
                {label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}