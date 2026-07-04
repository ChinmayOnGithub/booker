'use client';

import React from 'react';
import { Wizard } from '../components/Wizard';
import { Book, CheckCircle, Shield } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex-1 bg-gray-50 flex flex-col min-h-screen text-gray-900 font-sans">
      {/* Premium Header */}
      <header className="border-b border-gray-150 bg-white sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
          <div className="flex items-center space-x-2.5">
            <div className="bg-black text-white p-2 rounded-lg">
              <Book className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-gray-900">KDP Interior</span>
              <span className="font-medium text-gray-500 text-xs ml-1.5 bg-gray-100 px-2 py-0.5 rounded-full uppercase">PoC MVP</span>
            </div>
          </div>
          <div className="flex items-center space-x-6 text-xs font-semibold text-gray-500">
            <span className="flex items-center"><Shield className="w-3.5 h-3.5 mr-1 text-green-500" /> Browser-Only</span>
            <span className="flex items-center"><CheckCircle className="w-3.5 h-3.5 mr-1 text-green-500" /> KDP Compliant</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Intro Hero Section */}
        <div className="mb-10 text-left max-w-3xl">
          <h1 className="text-3xl font-extrabold text-gray-950 tracking-tight sm:text-4xl">
            Kindle Direct Publishing Interior Generator
          </h1>
          <p className="mt-2 text-md text-gray-600 leading-relaxed">
            Configure KDP-compliant gutters, page numbering, custom layouts, and content details in real time.
            Generate print-ready vector PDF files instantly in your browser with zero server uploads.
          </p>
        </div>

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
