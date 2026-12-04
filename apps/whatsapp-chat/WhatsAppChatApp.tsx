import React from 'react';
import prisma from '@/lib/database/prisma';
import { parseWhatsAppConfig } from './types';
import WhatsAppChatForm from './WhatsAppChatForm';

export default async function WhatsAppChatApp({ storeId }: { storeId: string }) {
  const installed = await prisma.installedApp.findUnique({
    where: { storeId_appSlug: { storeId, appSlug: 'whatsapp-chat' } },
    select: { configJson: true },
  });

  const initialConfig = parseWhatsAppConfig(installed?.configJson);

  return <WhatsAppChatForm initialConfig={initialConfig} />;
}
