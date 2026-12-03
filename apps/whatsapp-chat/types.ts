export type WhatsAppButtonVariant = 'circle' | 'pill' | 'agent';
export type WhatsAppPosition = 'bottom-right' | 'bottom-left';

export interface WhatsAppChatConfig {
  enabled: boolean;
  phoneNumber: string;
  enablePrefilledMessage: boolean;
  prefilledMessage: string;
  variant: WhatsAppButtonVariant;
  buttonText: string;
  agentImageUrl: string;
  showTooltipBubble: boolean;
  tooltipText: string;
  showBadgeDot: boolean;
  position: WhatsAppPosition;
  offsetX: number;
  offsetY: number;
  showOnMobile: boolean;
  showOnDesktop: boolean;
  zIndex: number;
}

export const DEFAULT_WHATSAPP_CONFIG: WhatsAppChatConfig = {
  enabled: true,
  phoneNumber: '',
  enablePrefilledMessage: true,
  prefilledMessage: 'Hey there, I have a question!',
  variant: 'circle',
  buttonText: 'Chat with us',
  agentImageUrl: '',
  showTooltipBubble: false,
  tooltipText: 'Need help?',
  showBadgeDot: false,
  position: 'bottom-right',
  offsetX: 20,
  offsetY: 20,
  showOnMobile: true,
  showOnDesktop: true,
  zIndex: 50,
};

export function parseWhatsAppConfig(raw?: string | null): WhatsAppChatConfig {
  if (!raw) return { ...DEFAULT_WHATSAPP_CONFIG };
  try {
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_WHATSAPP_CONFIG,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_WHATSAPP_CONFIG };
  }
}
