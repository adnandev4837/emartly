import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/database/prisma';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import ContactForm from '@/components/storefront/ContactForm';
import { ChevronRight, Mail, Phone, MapPin } from 'lucide-react';

export const revalidate = 0;

export default async function CMSPage(
  props: {
    params: Promise<{ slug: string; handle: string }>;
  }
) {
  const params = await props.params;
  const storeId = await resolveStorefrontStoreId();
  const page = await prisma.page.findUnique({
    where: { storeId_handle: { storeId, handle: params.handle } },
  });

  if (!page || !page.isPublished) {
    notFound();
  }

  const isContact = page.template === 'contact' || page.handle === 'contact';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Breadcrumbs */}
      <nav className="flex items-center space-x-2 text-xs text-gray-400 mb-8">
        <Link href={`/${params.slug}`} className="hover:text-gray-900 transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gray-900 font-medium truncate">{page.title}</span>
      </nav>

      {/* Page Title */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h1 className="text-3xl sm:text-5xl font-serif font-light text-gray-900 leading-tight">
          {page.title}
        </h1>
      </div>

      {/* Main Content */}
      <div
        className="prose prose-lg text-gray-600 font-light leading-relaxed mx-auto max-w-none mb-12"
        dangerouslySetInnerHTML={{ __html: page.content }}
      />

      {/* If Contact Page, show interactive form and studio information */}
      {isContact && (
        <div className="pt-10 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-900">
              Direct Inquiries
            </h3>
            <div className="space-y-4 text-sm text-gray-600">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-gray-900 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900">AURA Studio Headquarters</p>
                  <p>452 Broadway, Floor 4, SoHo</p>
                  <p>New York, NY 10013, USA</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-gray-900 flex-shrink-0" />
                <span>+1 (800) 892-2872 (Mon–Fri 9am–6pm EST)</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-gray-900 flex-shrink-0" />
                <span>concierge@auraandco.store</span>
              </div>
            </div>
          </div>

          <ContactForm />
        </div>
      )}
    </div>
  );
}
