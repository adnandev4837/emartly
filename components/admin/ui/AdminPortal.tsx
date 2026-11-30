'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export interface AdminPortalProps {
  children: React.ReactNode;
}

export function AdminPortal({ children }: AdminPortalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!mounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(children, document.body);
}

export default AdminPortal;
