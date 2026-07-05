'use client';

import React from 'react';
import { Wizard } from '../components/Wizard';
import { Book, CheckCircle, Shield } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex-1 bg-gray-50 flex flex-col min-h-screen text-gray-900 font-sans">
      {/* Premium Header */}
      <header className="border-b border-gray-150 bg-white sticky top-0 z-50 shadow-sm py-2">
        <div className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="bg-black text-white p-2.5 rounded-lg">
              <Book className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center">
                <h1 className="font-extrabold text-base md:text-lg tracking-tight text-gray-900">Kindle Direct Publishing Interior Generator</h1>
                <span className="font-bold text-gray-500 text-[9px] ml-2 bg-gray-100 px-2 py-0.5 rounded-full uppercase tracking-wider hidden sm:inline-block">PoC MVP</span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 hidden md:block">Configure KDP-compliant gutters, layouts, and typography. Generate print-ready PDFs instantly.</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 text-xs font-semibold text-gray-500 hidden lg:flex">
            <span className="flex items-center"><Shield className="w-3.5 h-3.5 mr-1 text-green-500" /> Browser-Only</span>
            <span className="flex items-center"><CheckCircle className="w-3.5 h-3.5 mr-1 text-green-500" /> KDP Compliant</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full mx-auto p-0 flex flex-col h-[calc(100vh-64px)]">
        {/* Wizard Mount */}
        <Wizard />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-150 py-6 mt-16 text-center text-xs text-gray-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center space-y-2 sm:space-y-0">
          <span>&copy; {new Date().getFullYear()} KDP Interior Generator PoC. No rights reserved.</span>
          <div className="flex space-x-4">
            <span className="hover:text-gray-600 transition-colors">Offline Capable</span>
            <span>&middot;</span>
            <span className="hover:text-gray-600 transition-colors">Client-Side jsPDF Engine</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
