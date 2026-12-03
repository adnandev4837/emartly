import React from 'react';
import prisma from '@/lib/database/prisma';
import { parseWhatsAppConfig } from './types';
import WhatsAppChatForm from './WhatsAppChatForm';

export default async function WhatsAppChatApp() {
  const installed = await prisma.installedApp.findUnique({
    where: { appSlug: 'whatsapp-chat' },
    select: { configJson: true },
  });

  const initialConfig = parseWhatsAppConfig(installed?.configJson);

  return <WhatsAppChatForm initialConfig={initialConfig} />;
}
