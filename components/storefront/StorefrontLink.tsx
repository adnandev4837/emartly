'use client';

import React from 'react';
import Link, { type LinkProps } from 'next/link';
import { useStorefrontHref } from '@/components/storefront/StorefrontRouteContext';

type StorefrontLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> &
  LinkProps & {
    href: string;
    children?: React.ReactNode;
  };

export default function StorefrontLink({ href, ...rest }: StorefrontLinkProps) {
  const buildHref = useStorefrontHref();
  return <Link href={buildHref(href)} {...rest} />;
}
