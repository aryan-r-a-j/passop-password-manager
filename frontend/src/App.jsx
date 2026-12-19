import { useCallback, useEffect, useState } from 'react'
import { ToastContainer, Bounce, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import './App.css'
import Navbar from './components/Navbar'
import Manager from './components/Manager'
import AuthForm from './components/AuthForm'
import Footer from './components/Footer'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '')
const TOKEN_KEY = 'passop_token'
const USER_KEY = 'passop_user'

function loadStoredAuth() {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const rawUser = localStorage.getItem(USER_KEY)
    if (!token || !rawUser) return { token: null, user: null }
    return { token, user: JSON.parse(rawUser) }
  } catch {
    return { token: null, user: null }
  }
}

function App() {
  const [auth, setAuth] = useState(loadStoredAuth)

  const handleAuthSuccess = ({ token, user }) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    setAuth({ token, user })
  }

  const handleLogout = useCallback((reason) => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setAuth({ token: null, user: null })
    if (typeof reason === 'string' && reason) {
      toast.info(reason)
    }
  }, [])

  useEffect(() => {
    if (!auth.token) return
    let cancelled = false

    fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
      .then((res) => {
        if (!cancelled && res.status === 401) {
          handleLogout('Session expired. Please log in again.')
        }
      })
      .catch(() => {
        // Keep session when server is temporarily unreachable or waking up
      })

    return () => {
      cancelled = true
    }
  }, [auth.token, handleLogout])

  return (
    <div className="min-h-screen flex flex-col">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-slate-50 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-size-[14px_24px]">
        <div className="m-auto h-77.5 w-77.5 rounded-full bg-indigo-400 opacity-20 blur-[100px]" />
      </div>

      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
        transition={Bounce}
      />

      <Navbar user={auth.user} onLogout={() => handleLogout('Logged out')} />

      <main className="flex-1 flex flex-col">
        {auth.token ? (
          <Manager
            apiUrl={API_URL}
            token={auth.token}
            onAuthError={handleLogout}
          />
        ) : (
          <AuthForm apiUrl={API_URL} onAuthSuccess={handleAuthSuccess} />
        )}
      </main>

      <Footer />
    </div>
  )
}

export default App
