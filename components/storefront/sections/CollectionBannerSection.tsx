import React from 'react';

interface CollectionBannerProps {
  settings: {
    showDescription?: boolean;
    showImage?: boolean;
    overlayOpacity?: number;
    textAlignment?: 'left' | 'center';
  };
  collection?: {
    title: string;
    description?: string | null;
    image?: string | null;
  };
}

export default function CollectionBannerSection({
  settings,
  collection: contextCollection,
}: CollectionBannerProps) {
  const collection = contextCollection || {
    title: 'Objects of Intention',
    description: 'Explore our complete catalog of tactile homeware, precision horology, and architectural accessories.',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1920&q=80',
  };

  const alignClass = settings.textAlignment === 'left' ? 'text-left items-start' : 'text-center items-center';
  const hasImage = settings.showImage !== false && !!collection.image;
  const overlayDarkness = (Number(settings.overlayOpacity) || 20) / 100;

  return (
    <section className={`relative w-full ${hasImage ? 'min-h-[260px] py-16' : 'py-12 border-b border-gray-100'} bg-gray-50 flex items-center justify-center overflow-hidden`}>
      {hasImage && (
        <>
          <img
            src={collection.image!}
            alt={collection.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black" style={{ opacity: overlayDarkness }} />
        </>
      )}

      <div className={`relative z-10 max-w-4xl mx-auto px-4 flex flex-col ${alignClass}`}>
        <h1 className={`text-3xl sm:text-5xl font-serif font-normal ${hasImage ? 'text-white drop-shadow-md' : 'text-gray-900'}`}>
          {collection.title}
        </h1>
        {settings.showDescription !== false && collection.description && (
          <p className={`mt-3 text-xs sm:text-sm max-w-2xl font-light leading-relaxed ${hasImage ? 'text-gray-100 drop-shadow-sm' : 'text-gray-600'}`}>
            {collection.description}
          </p>
        )}
      </div>
    </section>
  );
}
