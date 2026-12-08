import { QueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { createRoutes } from '@/routes'

export function App() {
  const router = useMemo(() => {
    const qc = new QueryClient()
    return createBrowserRouter(createRoutes(qc))
  }, [])

  return <RouterProvider router={router} />
}

export default App
