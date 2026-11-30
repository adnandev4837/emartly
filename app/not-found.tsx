import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <span className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-2">
        Error 404
      </span>
      <h1 className="text-4xl sm:text-5xl font-serif text-gray-900 font-light mb-4">
        Object or Page Not Found
      </h1>
      <p className="text-sm text-gray-500 max-w-md mb-8">
        The destination you are seeking may have moved, been archived, or is temporarily unavailable.
      </p>
      <Link
        href="/"
        className="px-8 py-3.5 bg-gray-900 text-white rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors"
      >
        Return to Storefront
      </Link>
    </div>
  );
}
