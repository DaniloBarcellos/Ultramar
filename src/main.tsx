import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'react-loading-skeleton/dist/skeleton.css'
import './index.css'
import App from './App.tsx'
import { AppSkeletonTheme } from './components/ArtworkSkeletons'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppSkeletonTheme>
      <App />
    </AppSkeletonTheme>
  </StrictMode>,
)
