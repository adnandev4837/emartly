export interface LegalPageTemplate {
  key: string;
  title: string;
  handle: string;
  template: 'default' | 'contact' | 'about' | 'policy';
  content: string;
}

export function getShopifyLegalTemplates(
  storeName = 'Our Store',
  storeEmail = 'support@example.com',
  storePhone = '',
  storeAddress = ''
): LegalPageTemplate[] {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return [
    {
      key: 'privacy-policy',
      title: 'Privacy Policy',
      handle: 'privacy-policy',
      template: 'policy',
      content: `<p><em>Last updated: ${today}</em></p>
<p><strong>${storeName}</strong> operates this store and website, including all related information, content, features, tools, products and services, in order to provide you, the customer, with a curated shopping experience (the &ldquo;Services&rdquo;). This Privacy Policy describes how we collect, use, and disclose your personal information when you visit, use, or make a purchase or other transaction using the Services or otherwise communicate with us.</p>
<p>Please read this Privacy Policy carefully. By using and accessing any of the Services, you acknowledge that you have read this Privacy Policy and understand the collection, use, and disclosure of your information as described in this Privacy Policy.</p>
<h3>1. Personal Information We Collect</h3>
<p>When you visit or make a purchase from the Site, we collect information necessary to process and fulfill your orders, including your name, billing address, shipping address, payment details, email address, and phone number, as well as device and browsing information.</p>
<h3>2. How We Use Your Information</h3>
<p>We use your personal information to provide and improve our Services, process payments, arrange shipping and fulfillment, communicate with you about your orders, screen for potential risk or fraud, and—when in line with your preferences—provide product updates or offers.</p>
<h3>3. Sharing Personal Information</h3>
<p>We share your personal information with trusted service providers (such as payment gateways and shipping carriers) strictly to fulfill our contracts with you and operate the store.</p>
<h3>4. Your Rights &amp; Contact</h3>
<p>If you have questions or would like to access, correct, or delete your personal information, please contact us at <a href="mailto:${storeEmail}">${storeEmail}</a>.</p>`,
    },
    {
      key: 'refund-policy',
      title: 'Refund Policy',
      handle: 'refund-policy',
      template: 'policy',
      content: `<p><em>Last updated: ${today}</em></p>
<p>We have a <strong>30-day return policy</strong>, which means you have 30 days after receiving your item to request a return.</p>
<h3>1. Eligibility for Returns</h3>
<p>To be eligible for a return, your item must be in the same condition that you received it, unworn or unused, with tags, and in its original packaging. You will also need the receipt or proof of purchase.</p>
<h3>2. How to Start a Return</h3>
<p>To start a return, contact us at <a href="mailto:${storeEmail}">${storeEmail}</a>. If your return is accepted, we will send you return shipping instructions. Items sent back to us without first requesting a return will not be accepted.</p>
<h3>3. Damages and Issues</h3>
<p>Please inspect your order upon reception and contact us immediately if the item is defective, damaged, or if you receive the wrong item, so that we can evaluate the issue and make it right.</p>
<h3>4. Exchanges &amp; Refunds</h3>
<p>We will notify you once we have received and inspected your return, and let you know if the refund was approved. If approved, you will be automatically refunded on your original payment method within 10 business days.</p>`,
    },
    {
      key: 'terms-of-service',
      title: 'Terms of Service',
      handle: 'terms-of-service',
      template: 'policy',
      content: `<p><em>Last updated: ${today}</em></p>
<p>Welcome to <strong>${storeName}</strong>. Throughout the site, the terms &ldquo;we&rdquo;, &ldquo;us&rdquo; and &ldquo;our&rdquo; refer to ${storeName}. By visiting our site and/or purchasing something from us, you engage in our &ldquo;Service&rdquo; and agree to be bound by the following terms and conditions.</p>
<h3>1. Online Store Terms</h3>
<p>By agreeing to these Terms of Service, you represent that you are at least the age of majority in your state or province of residence. You may not use our products for any illegal or unauthorized purpose.</p>
<h3>2. Products, Pricing &amp; Availability</h3>
<p>Prices for our products are subject to change without notice. We reserve the right at any time to modify or discontinue the Service (or any part or content thereof) without notice at any time.</p>
<h3>3. Accuracy of Billing &amp; Account Information</h3>
<p>We reserve the right to refuse any order you place with us. You agree to provide current, complete, and accurate purchase and account information for all purchases made at our store.</p>
<h3>4. Contact Information</h3>
<p>Questions about the Terms of Service should be sent to us at <a href="mailto:${storeEmail}">${storeEmail}</a>.</p>`,
    },
    {
      key: 'shipping-policy',
      title: 'Shipping Policy',
      handle: 'shipping-policy',
      template: 'policy',
      content: `<p><em>Last updated: ${today}</em></p>
<p>Thank you for visiting and shopping at <strong>${storeName}</strong>. Following are the terms and conditions that constitute our Shipping Policy.</p>
<h3>1. Processing Time</h3>
<p>All orders are processed within 1–2 business days. Orders are not shipped or delivered on weekends or holidays.</p>
<h3>2. Shipping Rates &amp; Delivery Estimates</h3>
<p>Shipping charges for your order will be calculated and displayed at checkout. Standard delivery typically takes 3–7 business days depending on your location.</p>
<h3>3. Shipment Confirmation &amp; Order Tracking</h3>
<p>You will receive a shipment confirmation email once your order has shipped containing your tracking number(s).</p>
<h3>4. Support</h3>
<p>If you have any questions regarding your shipment, please reach out to us at <a href="mailto:${storeEmail}">${storeEmail}</a>.</p>`,
    },
    {
      key: 'contact-information',
      title: 'Contact Information',
      handle: 'contact-information',
      template: 'policy',
      content: `<p><em>Last updated: ${today}</em></p>
<p>If you have questions about your order, our products, or store policies, you can reach <strong>${storeName}</strong> using the details below:</p>
<ul>
  <li><strong>Store Name:</strong> ${storeName}</li>
  <li><strong>Email:</strong> <a href="mailto:${storeEmail}">${storeEmail}</a></li>
  ${storePhone ? `<li><strong>Phone:</strong> ${storePhone}</li>` : ''}
  ${storeAddress ? `<li><strong>Address:</strong> ${storeAddress}</li>` : ''}
</ul>
<p>Our customer support team typically responds within 1 business day.</p>`,
    },
  ];
}

export function getPageStarterTemplates(
  storeName = 'Our Store',
  storeEmail = 'support@example.com'
): LegalPageTemplate[] {
  return [
    ...getShopifyLegalTemplates(storeName, storeEmail),
    {
      key: 'about',
      title: 'About Us',
      handle: 'about-us',
      template: 'about',
      content: `<h2>About ${storeName}</h2>
<p>Welcome to <strong>${storeName}</strong>. We are dedicated to delivering thoughtfully crafted products with exceptional quality and customer care.</p>
<h3>Our Mission</h3>
<p>Share your brand story, craftsmanship, and what sets your store apart.</p>`,
    },
    {
      key: 'contact',
      title: 'Contact Us',
      handle: 'contact',
      template: 'contact',
      content: `<h2>Contact ${storeName}</h2>
<p>Have a question about an order or our products? Our support team is here to help.</p>
<p><strong>Email:</strong> <a href="mailto:${storeEmail}">${storeEmail}</a></p>
<p><strong>Support Hours:</strong> Monday – Friday, 9:00 AM – 6:00 PM</p>`,
    },
  ];
}
