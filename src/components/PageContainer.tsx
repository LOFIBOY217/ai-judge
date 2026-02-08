import type { ReactNode } from 'react'

interface PageContainerProps {
  children: ReactNode
}

export default function PageContainer({ children }: PageContainerProps) {
  return (
    <div style={{
      paddingTop: '60px', // Navbar height
      minHeight: '100vh',
      backgroundColor: '#ffffff'
    }}>
      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        padding: '60px 24px'
      }}>
        {children}
      </div>
    </div>
  )
}