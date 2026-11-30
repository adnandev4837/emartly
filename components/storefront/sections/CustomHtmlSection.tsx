'use client';

import React, { useEffect, useRef } from 'react';

interface CustomHtmlProps {
  settings: {
    heading?: string;
    code?: string;
    html?: string;
    containerWidth?: string;
    paddingY?: string;
    customCss?: string;
    customJs?: string;
  };
}

export default function CustomHtmlSection({ settings }: CustomHtmlProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rawHtml = settings.code || settings.html || '';
  const containerWidth = settings.containerWidth || 'max-w-7xl';
  const paddingY = settings.paddingY || 'py-12';

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Reset container HTML
    container.innerHTML = rawHtml;

    // Extract all <script> elements and re-insert them so the browser executes them
    const scripts = Array.from(container.querySelectorAll('script'));
    scripts.forEach((oldScript) => {
      const newScript = document.createElement('script');
      Array.from(oldScript.attributes).forEach((attr) => {
        newScript.setAttribute(attr.name, attr.value);
      });
      newScript.appendChild(document.createTextNode(oldScript.innerHTML));
      oldScript.parentNode?.replaceChild(newScript, oldScript);
    });

    // Execute separate customJs if provided
    if (settings.customJs && settings.customJs.trim()) {
      try {
        const extraScript = document.createElement('script');
        extraScript.appendChild(document.createTextNode(settings.customJs));
        container.appendChild(extraScript);
      } catch (err) {
        console.error('Error executing custom JavaScript:', err);
      }
    }
  }, [rawHtml, settings.customJs]);

  if (!rawHtml && !settings.heading && !settings.customJs) return null;

  return (
    <section className={`w-full ${paddingY} relative`}>
      {/* Optional custom CSS injected in a style element */}
      {settings.customCss && settings.customCss.trim() && (
        <style dangerouslySetInnerHTML={{ __html: settings.customCss }} />
      )}

      <div className={`${containerWidth === 'w-full' ? 'w-full' : `${containerWidth} mx-auto px-4 sm:px-6 lg:px-8`}`}>
        {settings.heading && (
          <h2 className="text-xl sm:text-2xl font-serif text-gray-900 mb-6 text-center">
            {settings.heading}
          </h2>
        )}
        <div ref={containerRef} className="w-full overflow-hidden" />
      </div>
    </section>
  );
}
