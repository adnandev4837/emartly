import prisma from '@/lib/database/prisma';

export const checkoutSettingsService = {
  async getSettings() {
    let settings = await prisma.checkoutCustomization.findUnique({
      where: { id: 'default-checkout-settings' },
    });

    if (!settings) {
      settings = await prisma.checkoutCustomization.create({
        data: {
          id: 'default-checkout-settings',
          storeLogoUrl: '/uploads/emartly-logo.png',
          logoWidth: 48,
          logoAlignment: 'left',
          backgroundColor: '#F9FAFB',
          contentBackground: '#FFFFFF',
          accentColor: '#0F172A',
          buttonColor: '#0F172A',
          buttonTextColor: '#FFFFFF',
          requirePhone: false,
          requireCompany: false,
          requireAddress2: false,
          enableOrderNotes: true,
          enableDiscountCodes: true,
          enableTermsCheck: false,
          termsText: 'I agree to the store terms and return policies.',
        },
      });
    }

    return settings;
  },

  async updateSettings(data: any) {
    return prisma.checkoutCustomization.upsert({
      where: { id: 'default-checkout-settings' },
      update: data,
      create: {
        id: 'default-checkout-settings',
        ...data,
      },
    });
  },
};
