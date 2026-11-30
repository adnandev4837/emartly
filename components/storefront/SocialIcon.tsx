'use client';

import React from 'react';
import {
  Instagram,
  Twitter,
  Facebook,
  Youtube,
  Linkedin,
  Github,
  MessageCircle,
  Send,
  MessageSquare,
  Music2,
  Globe,
} from 'lucide-react';

export interface SocialPlatformOption {
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SOCIAL_PLATFORMS: SocialPlatformOption[] = [
  { value: 'instagram', label: 'Instagram', icon: Instagram },
  { value: 'twitter', label: 'Twitter / X', icon: Twitter },
  { value: 'facebook', label: 'Facebook', icon: Facebook },
  { value: 'youtube', label: 'YouTube', icon: Youtube },
  { value: 'tiktok', label: 'TikTok', icon: Music2 },
  { value: 'linkedin', label: 'LinkedIn', icon: Linkedin },
  { value: 'github', label: 'GitHub', icon: Github },
  { value: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { value: 'telegram', label: 'Telegram', icon: Send },
  { value: 'discord', label: 'Discord', icon: MessageSquare },
  { value: 'website', label: 'Website / Other', icon: Globe },
];

export function getSocialIconComponent(platform: string): React.ComponentType<{ className?: string }> {
  const match = SOCIAL_PLATFORMS.find(
    (p) => p.value.toLowerCase() === (platform || '').toLowerCase()
  );
  return match ? match.icon : Globe;
}

interface SocialIconProps {
  platform: string;
  className?: string;
}

export default function SocialIcon({ platform, className = 'w-4 h-4' }: SocialIconProps) {
  const IconComponent = getSocialIconComponent(platform);
  return <IconComponent className={className} />;
}
