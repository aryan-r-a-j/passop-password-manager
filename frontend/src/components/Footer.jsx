import React from 'react'

const Footer = () => {
    return (
        <footer className='bg-slate-900 text-white flex flex-col justify-center items-center w-full py-3 mt-auto'>
            <div className="logo font-bold text-white text-2xl">
                <span className="text-indigo-400">&lt;</span>
                <span>Pass</span>
                <span className="text-indigo-400">OP/&gt;</span>
            </div>
            <div className='flex justify-center items-center text-sm text-slate-300 mt-0.5'>
                Created with <img className='w-5 mx-1.5' src="/icons/heart.png" alt="heart" /> by Aryan Raj
            </div>
        </footer>
    )
}

export default Footer
