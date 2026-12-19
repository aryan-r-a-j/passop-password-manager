import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { v4 as uuidv4 } from 'uuid'

function formatExternalUrl(rawSite) {
    const trimmed = (rawSite || '').trim()
    if (!trimmed) return '#'
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '#'
    if (/^https?:\/\//i.test(trimmed)) return trimmed
    return `https://${trimmed}`
}

const Manager = ({ apiUrl, token, onAuthError }) => {
    const [form, setForm] = useState({ site: '', username: '', password: '' })
    const [editingId, setEditingId] = useState(null)
    const [passwordArray, setPasswordArray] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [showFormPassword, setShowFormPassword] = useState(false)
    const [visiblePasswordIds, setVisiblePasswordIds] = useState({})

    const apiFetch = useCallback(async (endpoint, options = {}) => {
        const res = await fetch(`${apiUrl}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
                ...(options.headers || {}),
            },
        })

        const data = await res.json().catch(() => ({}))
        if (res.status === 401) {
            onAuthError('Session expired. Please log in again.')
            throw new Error(data.error || 'Unauthorized')
        }
        if (!res.ok) {
            throw new Error(data.error || 'Request failed')
        }
        return data
    }, [apiUrl, token, onAuthError])

    useEffect(() => {
        let ignore = false

        const loadPasswords = async () => {
            setLoading(true)
            try {
                const data = await apiFetch('/api/passwords')
                if (!ignore) {
                    setPasswordArray(Array.isArray(data) ? data : [])
                }
            } catch (err) {
                if (!ignore && err.message !== 'Unauthorized') {
                    toast.error(err.message || 'Failed to load passwords')
                }
            } finally {
                if (!ignore) {
                    setLoading(false)
                }
            }
        }

        loadPasswords()
        return () => {
            ignore = true
        }
    }, [apiFetch])

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    const resetForm = () => {
        setForm({ site: '', username: '', password: '' })
        setEditingId(null)
        setShowFormPassword(false)
    }

    const savePassword = async (e) => {
        e.preventDefault()

        const site = form.site.trim()
        const username = form.username.trim()
        const password = form.password

        if (!site || !username || !password) {
            toast.error('Please fill in site, username, and password.')
            return
        }

        setSaving(true)
        try {
            if (editingId) {
                const data = await apiFetch(`/api/passwords/${editingId}`, {
                    method: 'PUT',
                    body: JSON.stringify({ site, username, password }),
                })
                setPasswordArray((prev) =>
                    prev.map((item) => (item.id === editingId ? data.item : item))
                )
                toast.success('Password updated!')
            } else {
                const id = uuidv4()
                const data = await apiFetch('/api/passwords', {
                    method: 'POST',
                    body: JSON.stringify({ id, site, username, password }),
                })
                setPasswordArray((prev) => [data.item, ...prev])
                toast.success('Password saved!')
            }
            resetForm()
        } catch (err) {
            if (err.message !== 'Unauthorized') {
                toast.error(err.message || 'Could not save password.')
            }
        } finally {
            setSaving(false)
        }
    }

    const editPassword = (item) => {
        setForm({ site: item.site, username: item.username, password: item.password })
        setEditingId(item.id)
        setShowFormPassword(false)
    }

    const deletePassword = async (id) => {
        const confirmed = window.confirm('Do you really want to delete this password?')
        if (!confirmed) return

        try {
            await apiFetch(`/api/passwords/${id}`, { method: 'DELETE' })
            setPasswordArray((prev) => prev.filter((item) => item.id !== id))
            if (editingId === id) {
                resetForm()
            }
            toast.success('Password deleted!')
        } catch (err) {
            if (err.message !== 'Unauthorized') {
                toast.error(err.message || 'Could not delete password.')
            }
        }
    }

    const copyText = async (text, label = 'Value') => {
        try {
            await navigator.clipboard.writeText(text)
            toast.success(`${label} copied to clipboard!`)
        } catch {
            toast.error('Clipboard permission denied.')
        }
    }

    const toggleRowPassword = (id) => {
        setVisiblePasswordIds((prev) => ({ ...prev, [id]: !prev[id] }))
    }

    const filteredPasswords = useMemo(() => {
        const q = searchQuery.trim().toLowerCase()
        if (!q) return passwordArray
        return passwordArray.filter(
            (item) =>
                item.site.toLowerCase().includes(q) ||
                item.username.toLowerCase().includes(q)
        )
    }, [passwordArray, searchQuery])

    return (
        <div className="mycontainer py-8 md:py-12 w-full">
            <h1 className='text-4xl font-bold text-center'>
                <span className="text-indigo-600">&lt;</span>
                <span>Pass</span>
                <span className="text-indigo-600">OP/&gt;</span>
            </h1>
            <p className='text-slate-600 text-lg text-center'>Your Encrypted Password Manager</p>

            <form onSubmit={savePassword} className="text-black flex flex-col p-4 gap-5 items-center mt-2">
                <input
                    value={form.site}
                    onChange={handleChange}
                    className="rounded-full border border-indigo-400 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full px-4 py-1.5"
                    placeholder="Enter Website URL (e.g. github.com)"
                    type="text"
                    name="site"
                    id="site"
                />

                <div className="flex flex-col md:flex-row w-full justify-between gap-4">
                    <input
                        value={form.username}
                        onChange={handleChange}
                        className="rounded-full border border-indigo-400 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full px-4 py-1.5"
                        placeholder="Enter Username or Email"
                        type="text"
                        name="username"
                        id="username"
                    />
                    <div className="relative w-full md:w-1/2">
                        <input
                            value={form.password}
                            onChange={handleChange}
                            className="rounded-full border border-indigo-400 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full px-4 py-1.5 pr-10"
                            placeholder="Enter Password"
                            type={showFormPassword ? 'text' : 'password'}
                            name="password"
                            id="password"
                        />
                        <button
                            type="button"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1"
                            onClick={() => setShowFormPassword((prev) => !prev)}
                            aria-label={showFormPassword ? 'Hide password' : 'Show password'}
                        >
                            <img
                                width={22}
                                src={showFormPassword ? '/icons/eye.png' : '/icons/eyecross.png'}
                                alt={showFormPassword ? 'Hide password' : 'Show password'}
                            />
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="submit"
                        disabled={saving}
                        className='flex justify-center items-center bg-indigo-400 hover:bg-indigo-300 disabled:opacity-60 border border-indigo-900 text-slate-950 font-medium cursor-pointer rounded-full px-8 py-2 w-fit gap-2 transition-colors'
                    >
                        <lord-icon
                            src="https://cdn.lordicon.com/efxgwrkc.json"
                            trigger="hover"
                        >
                        </lord-icon>
                        {saving ? 'Saving...' : (editingId ? 'Update Password' : 'Save Password')}
                    </button>

                    {editingId && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className='rounded-full border border-slate-400 bg-white hover:bg-slate-100 text-slate-700 font-medium px-5 py-2 cursor-pointer transition-colors'
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <div className="passwords mt-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4">
                    <h2 className='font-bold text-2xl text-slate-900'>
                        Your Passwords {passwordArray.length > 0 && <span className='text-base font-normal text-slate-500'>({filteredPasswords.length})</span>}
                    </h2>
                    <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by site or username..."
                        className="rounded-full border border-indigo-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 px-4 py-1.5 text-sm w-full sm:w-64"
                    />
                </div>

                {loading && (
                    <div className="text-center py-8 text-slate-600 bg-white/80 rounded-xl border border-indigo-100">
                        Loading your encrypted vault...
                    </div>
                )}

                {!loading && passwordArray.length === 0 && (
                    <div className="text-center py-8 text-slate-600 bg-white/80 rounded-xl border border-indigo-100">
                        No passwords saved yet. Add your first credential above!
                    </div>
                )}

                {!loading && passwordArray.length > 0 && filteredPasswords.length === 0 && (
                    <div className="text-center py-8 text-slate-600 bg-white/80 rounded-xl border border-indigo-100">
                        No entries match &ldquo;{searchQuery}&rdquo;.
                    </div>
                )}

                {!loading && filteredPasswords.length > 0 && (
                    <div className="overflow-x-auto rounded-xl shadow-sm border border-indigo-200 mb-10">
                        <table className="table-auto w-full text-sm sm:text-base">
                            <thead className='bg-indigo-900 text-white'>
                                <tr>
                                    <th className='py-2.5 px-3'>Site</th>
                                    <th className='py-2.5 px-3'>Username</th>
                                    <th className='py-2.5 px-3'>Password</th>
                                    <th className="py-2.5 px-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody className='bg-indigo-50'>
                                {filteredPasswords.map((item) => {
                                    const isVisible = Boolean(visiblePasswordIds[item.id])
                                    return (
                                        <tr key={item.id} className='hover:bg-indigo-100/70 transition-colors'>
                                            <td className='py-2.5 px-3 border border-white text-center'>
                                                <div className='flex items-center justify-center gap-1.5'>
                                                    <a
                                                        href={formatExternalUrl(item.site)}
                                                        target='_blank'
                                                        rel='noreferrer'
                                                        className='text-indigo-800 hover:underline max-w-44 truncate'
                                                        title={item.site}
                                                    >
                                                        {item.site}
                                                    </a>
                                                    <button
                                                        type="button"
                                                        className='cursor-pointer p-1 shrink-0'
                                                        onClick={() => copyText(item.site, 'Site')}
                                                        aria-label="Copy site"
                                                        title="Copy site"
                                                    >
                                                        <img className="w-4 h-4" src="/icons/copy.png" alt="copy" />
                                                    </button>
                                                </div>
                                            </td>
                                            <td className='py-2.5 px-3 border border-white text-center'>
                                                <div className='flex items-center justify-center gap-1.5'>
                                                    <span className='max-w-44 truncate' title={item.username}>{item.username}</span>
                                                    <button
                                                        type="button"
                                                        className='cursor-pointer p-1 shrink-0'
                                                        onClick={() => copyText(item.username, 'Username')}
                                                        aria-label="Copy username"
                                                        title="Copy username"
                                                    >
                                                        <img className="w-4 h-4" src="/icons/copy.png" alt="copy" />
                                                    </button>
                                                </div>
                                            </td>
                                            <td className='py-2.5 px-3 border border-white text-center'>
                                                <div className='flex items-center justify-center gap-1.5'>
                                                    <span className='font-mono text-sm max-w-36 truncate'>
                                                        {isVisible ? item.password : '•'.repeat(Math.min(item.password?.length || 8, 12))}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className='cursor-pointer p-1 shrink-0'
                                                        onClick={() => toggleRowPassword(item.id)}
                                                        aria-label={isVisible ? 'Hide password' : 'Show password'}
                                                        title={isVisible ? 'Hide password' : 'Show password'}
                                                    >
                                                        <img
                                                            className="w-4 h-4"
                                                            src={isVisible ? '/icons/eye.png' : '/icons/eyecross.png'}
                                                            alt={isVisible ? 'Hide' : 'Show'}
                                                        />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className='cursor-pointer p-1 shrink-0'
                                                        onClick={() => copyText(item.password, 'Password')}
                                                        aria-label="Copy password"
                                                        title="Copy password"
                                                    >
                                                        <img className="w-4 h-4" src="/icons/copy.png" alt="copy" />
                                                    </button>
                                                </div>
                                            </td>
                                            <td className='py-2.5 px-3 border border-white text-center whitespace-nowrap'>
                                                <button
                                                    type="button"
                                                    className="cursor-pointer mx-1 align-middle"
                                                    onClick={() => editPassword(item)}
                                                    aria-label="Edit password"
                                                    title="Edit"
                                                >
                                                    <lord-icon
                                                        src="https://cdn.lordicon.com/exymduqj.json"
                                                        trigger="hover"
                                                        style={{ width: '25px', height: '25px' }}>
                                                    </lord-icon>
                                                </button>
                                                <button
                                                    type="button"
                                                    className="cursor-pointer mx-1 align-middle"
                                                    onClick={() => deletePassword(item.id)}
                                                    aria-label="Delete password"
                                                    title="Delete"
                                                >
                                                    <lord-icon
                                                        src="https://cdn.lordicon.com/xyfswyxf.json"
                                                        trigger="hover"
                                                        style={{ width: '25px', height: '25px' }}>
                                                    </lord-icon>
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Manager
