import React, { useState } from 'react'
import { toast } from 'react-toastify'

const AuthForm = ({ apiUrl, onAuthSuccess }) => {
    const [mode, setMode] = useState('login')
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const isRegister = mode === 'register'

    const handleModeSwitch = (nextMode) => {
        setMode(nextMode)
        setError('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        const trimmedEmail = email.trim()
        const trimmedName = name.trim()

        if (isRegister && trimmedName.length < 2) {
            setError('Name must be at least 2 characters long.')
            return
        }
        if (!trimmedEmail || !password) {
            setError('Please enter your email and password.')
            return
        }
        if (isRegister && password.length < 6) {
            setError('Password must be at least 6 characters long.')
            return
        }

        setSubmitting(true)
        try {
            const payload = isRegister
                ? { name: trimmedName, email: trimmedEmail, password }
                : { email: trimmedEmail, password }

            const res = await fetch(`${apiUrl}/api/auth/${mode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })

            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                setError(data.error || 'Authentication failed.')
                return
            }

            toast.success(isRegister ? 'Account created!' : 'Logged in!')
            onAuthSuccess(data)
        } catch {
            setError('Unable to reach the server. Please wait a few seconds and try again.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="mycontainer w-full py-6 sm:py-10 flex-1 flex items-center justify-center">
            <div className="w-full max-w-md bg-white/95 border border-indigo-200 rounded-2xl shadow-lg p-7 sm:p-9">
                <div className="text-center mb-6">
                    <h1 className="text-3xl font-bold text-slate-900">
                        <span className="text-indigo-600">&lt;</span>
                        <span>Pass</span>
                        <span className="text-indigo-600">OP/&gt;</span>
                    </h1>
                    <p className="text-slate-600 text-sm mt-1.5">
                        {isRegister ? 'Create your account to secure your passwords' : 'Sign in to access your password vault'}
                    </p>
                </div>

                <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-full mb-6">
                    <button
                        type="button"
                        onClick={() => handleModeSwitch('login')}
                        className={`py-2 rounded-full text-sm font-medium cursor-pointer transition-colors ${!isRegister ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                        Log In
                    </button>
                    <button
                        type="button"
                        onClick={() => handleModeSwitch('register')}
                        className={`py-2 rounded-full text-sm font-medium cursor-pointer transition-colors ${isRegister ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                        Sign Up
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    {isRegister && (
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="auth-name">
                                Name
                            </label>
                            <input
                                id="auth-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Enter your name"
                                className="rounded-full border border-indigo-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full px-4 py-2.5 text-sm"
                                autoComplete="name"
                            />
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="auth-email">
                            Email
                        </label>
                        <input
                            id="auth-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="rounded-full border border-indigo-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full px-4 py-2.5 text-sm"
                            autoComplete="email"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="auth-password">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="auth-password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
                                className="rounded-full border border-indigo-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full px-4 py-2.5 pr-11 text-sm"
                                autoComplete={isRegister ? 'new-password' : 'current-password'}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                <img
                                    width={20}
                                    src={showPassword ? '/icons/eye.png' : '/icons/eyecross.png'}
                                    alt={showPassword ? 'Hide password' : 'Show password'}
                                />
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold rounded-full py-2.5 px-6 text-sm cursor-pointer transition-colors"
                    >
                        {submitting
                            ? (isRegister ? 'Creating account...' : 'Signing in...')
                            : (isRegister ? 'Create Account' : 'Log In')}
                    </button>
                </form>
            </div>
        </div>
    )
}

export default AuthForm
