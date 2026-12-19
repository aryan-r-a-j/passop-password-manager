import React from 'react'

const Navbar = ({ user, onLogout }) => {
    return (
        <nav className='bg-slate-900 text-white'>
            <div className="mycontainer flex justify-between items-center py-3 min-h-14 gap-3">
                <div className="logo font-bold text-white text-2xl shrink-0">
                    <span className="text-indigo-400">&lt;</span>
                    <span>Pass</span>
                    <span className="text-indigo-400">OP/&gt;</span>
                </div>

                <div className='flex items-center gap-3 flex-wrap justify-end'>
                    {user && (
                        <>
                            <span className='hidden sm:inline text-sm text-slate-300'>
                                Hi, <span className='font-medium text-white'>{user.name}</span>
                            </span>
                            <button
                                type="button"
                                onClick={onLogout}
                                className='text-sm bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 rounded-full px-3.5 py-1.5 cursor-pointer transition-colors'
                            >
                                Logout
                            </button>
                        </>
                    )}

                    <a
                        href="https://github.com/aryan-r-a-j/passop-password-manager"
                        target="_blank"
                        rel="noreferrer"
                        className="text-white bg-indigo-600 hover:bg-indigo-500 rounded-full flex items-center ring-white/80 ring-1 pr-3 pl-1 py-0.5 transition-colors"
                    >
                        <img className="invert w-8 p-1" src="/icons/github.svg" alt="github logo" />
                        <span className="font-bold text-sm px-1">GitHub</span>
                    </a>
                </div>
            </div>
        </nav>
    )
}

export default Navbar
