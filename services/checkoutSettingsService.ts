import prisma from '@/lib/database/prisma';

export const checkoutSettingsService = {
  async getSettings(storeId: string) {
    let settings = await prisma.checkoutCustomization.findUnique({
      where: { storeId },
    });

    if (!settings) {
      settings = await prisma.checkoutCustomization.create({
        data: {
          storeId,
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

  async updateSettings(storeId: string, data: any) {
    const existing = await this.getSettings(storeId);
    return prisma.checkoutCustomization.update({
      where: { id: existing.id },
      data,
    });
  },
};
